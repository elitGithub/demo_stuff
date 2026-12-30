import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { PlayerOverrules } from '../src/engine/PlayerOverrules.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SpeakerLabel } from '../src/engine/SpeakerLabel.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { WorldStateSlice } from '../src/engine/WorldStateSlice.mjs';
import { FormatRepair } from '../src/openrouter/FormatRepair.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { BookPassService } from '../src/scribe/BookPassService.mjs';
import { CardFiling } from '../src/scribe/CardFiling.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeAnalyzer } from '../src/scribe/ScribeAnalyzer.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeIntakeAdapter } from '../src/scribe/ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeOperationFilter } from '../src/scribe/ScribeOperationFilter.mjs';
import { ScribeRepairFeedback } from '../src/scribe/ScribeRepairFeedback.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { ScribeText } from '../src/scribe/ScribeText.mjs';
import { ScribeWorldStateBridge } from '../src/scribe/ScribeWorldStateBridge.mjs';
import { WorldStateRoster } from '../src/scribe/WorldStateRoster.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FindingStatus } from '../src/store/enums/FindingStatus.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { HistoryMessageText } from './support/HistoryMessageText.mjs';

const FinishReason = Object.freeze({ Stop: 'stop', Length: 'length' });
const MuseFixtures = Object.freeze({
  MemoryDb: ':memory:',
  ExpectedPrefix: '@: ',
  ThreadId: 'T1',
  ThreadText: 'Signal fire on the headland',
  AtPrefixReply: '<suggestion>@: Lanterns flicker along the quay.</suggestion>',
  AtPrefixExpected: '@: Lanterns flicker along the quay.',
  AtNarratorReply: '<suggestion>@Narrator: A distant bell tolls twice.</suggestion>',
  AtNarratorExpected: '@: A distant bell tolls twice.',
  PlainReply: '<suggestion>Footsteps echo outside the gate.</suggestion>',
  PlainExpected: '@: Footsteps echo outside the gate.',
  EmptyAtReply: '<suggestion>@:   </suggestion>',
  EmptySuggestionPattern: /invalid suggestion format/i,
});

/**
 * @param {Array<string | {text: string, finishReason: string} | ((payload: object) => string | {text: string, finishReason: string})>} responses
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: OpenRouterClient, calls: Array<object>}}
 * @throws {TypeError | RangeError}
 */
function createFakeClient(responses, { store = null } = {}) {
  const queue = [...responses];
  const calls = [];
  const client = new OpenRouterClient({
    /**
     * @returns {string}
     */
    apiKeyProvider: () => 'sk-test-fake-scribe-key',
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
      const parsedBody = JSON.parse(init.body);
      calls.push(parsedBody);
      const responder = queue.shift();
      if (responder === undefined) {
        throw new Error('Unexpected OpenRouter call with empty scripted queue.');
      }
      const reply = typeof responder === 'function' ? responder(parsedBody) : responder;
      const text = typeof reply === 'string' ? reply : reply.text;
      const finishReason = typeof reply === 'string' ? FinishReason.Stop : reply.finishReason;
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: text }, finish_reason: finishReason }],
          usage: { prompt_tokens: 120, completion_tokens: 45, cost: 0.0012 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    },
  });
  return { client, calls };
}

/**
 * @param {{scribeModel?: string, pedantModel?: string, museModel?: string}} [options]
 * @returns {{store: SqliteStore, campaign: object, rowan: object, mara: object, vesper: object, corin: object}}
 * @throws {Error}
 */
function createSeededCampaign({
  scribeModel = 'openai/gpt-4.1-mini',
  pedantModel = scribeModel,
  museModel = scribeModel,
} = {}) {
  const store = new SqliteStore(':memory:');
  store.updateSettings({
    models: {
      director: 'openai/gpt-4.1-mini',
      composer: 'openai/gpt-4.1',
      main: 'openai/gpt-4.1',
      recurring: 'openai/gpt-4.1-mini',
      scribe: scribeModel,
      pedant: pedantModel,
      muse: museModel,
    },
  });

  const campaign = store.createCampaign({
    title: 'Harbor Watch',
    premise: 'A quiet port town hiding contraband vaults.',
    styleNotes: 'Grounded low fantasy.',
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Night',
      location: 'Lantern Bedroom',
      sceneType: SceneType.Private,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  const rowan = store.createCharacter(campaign.id, {
    slug: 'rowan',
    scribeSubjectId: 'S1',
    name: 'Rowan',
    aliases: ['Watchman Rowan'],
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
  });
  const mara = store.createCharacter(campaign.id, {
    slug: 'mara',
    scribeSubjectId: 'S2',
    name: 'Mara',
    aliases: ['Lady Mara'],
    isPlayer: false,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Rose,
  });
  const vesper = store.createCharacter(campaign.id, {
    slug: 'vesper',
    scribeSubjectId: 'S3',
    name: 'Vesper',
    aliases: ['Clerk Vesper'],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Teal,
  });
  const corin = store.createCharacter(campaign.id, {
    slug: 'corin',
    scribeSubjectId: 'S4',
    name: 'Corin',
    aliases: [],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Amber,
  });

  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: rowan.id,
    sceneState: {
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Night',
      location: 'Lantern Bedroom',
      sceneType: SceneType.Private,
      presentIds: [rowan.id, mara.id],
      remoteIds: [vesper.id],
      offscreenNotes: { corin: 'Asleep at the barracks' },
      activeWalkOns: [],
    },
  });

  return { store, campaign: updatedCampaign, rowan, mara, vesper, corin };
}

describe('Surgical Scribe core extraction', () => {
  it('preserves Operator seeded subjects, aliases, public/hidden facts, and threads at position 0 with empty turns and alongside seq >= 1', () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);

    const firstSync = ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: null,
      name: 'Rowan',
      aliases: ['Watchman Rowan'],
      kind: ScribeCategory.SubjectKinds.Character,
    });
    assert.equal(firstSync.subjectId, 'S1');
    assert.equal(firstSync.changed, true);
    state = ScribeReplay.run(log, []);

    const idempotentSync = ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: 'S1',
      name: 'Rowan',
      aliases: ['Watchman Rowan'],
      kind: ScribeCategory.SubjectKinds.Character,
    });
    assert.equal(idempotentSync.changed, false);

    const secondSync = ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: null,
      name: 'Mara',
      aliases: ['Lady Mara'],
      kind: ScribeCategory.SubjectKinds.Character,
    });
    assert.equal(secondSync.subjectId, 'S2');
    state = ScribeReplay.run(log, []);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: 'S1',
      category: 'eyes',
      target: null,
      text: 'grey',
      hidden: false,
      cite: null,
      position: 0,
    });
    state = ScribeReplay.run(log, []);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: 'S2',
      category: 'background',
      target: null,
      text: 'smuggled royal seals out of the citadel',
      hidden: true,
      cite: null,
      position: 0,
    });

    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Operator,
      origin: ScribeLogCore.Origin.Operator,
      messageIds: [],
      operations: [
        {
          type: ScribeAnswer.Type.ThreadOpen,
          thread: `T${log.nextThread}`,
          text: 'Who tipped off the harbor patrol?',
          cite: null,
          position: 0,
        },
      ],
      withdrawn: false,
    });
    log.nextThread += 1;
    log.nextSequence += 1;
    log.revision += 1;

    const emptyTurnsState = ScribeReplay.run(log, []);
    assert.equal(emptyTurnsState.subjects.length, 2);
    assert.deepEqual(emptyTurnsState.subjects[0].aka, ['Watchman Rowan']);
    assert.equal(emptyTurnsState.facts.length, 2);
    assert.equal(emptyTurnsState.facts[0].position, 0);
    assert.equal(emptyTurnsState.facts[0].origin, ScribeLogCore.Origin.Operator);
    assert.equal(emptyTurnsState.threads.length, 1);
    assert.equal(emptyTurnsState.threads[0].position, 0);
    assert.equal(emptyTurnsState.threads[0].cite, null);

    const publicFact = emptyTurnsState.facts[0];
    const hiddenFact = emptyTurnsState.facts[1];
    assert.equal(ScribeKnowledge.knows(emptyTurnsState, 'S1', publicFact), true);
    assert.equal(ScribeKnowledge.knows(emptyTurnsState, 'S2', publicFact), true);
    assert.equal(ScribeKnowledge.knows(emptyTurnsState, 'S1', hiddenFact), false);
    assert.equal(ScribeKnowledge.knows(emptyTurnsState, 'S2', hiddenFact), true);

    ScribeLogCore.syncCharacterSubject(log, emptyTurnsState, {
      subjectId: 'S1',
      name: 'Rowan Hale',
      aliases: ['Ser Rowan'],
      kind: ScribeCategory.SubjectKinds.Character,
    });
    const renamedState = ScribeReplay.run(log, []);
    const rowanAfterRename = renamedState.subjects.find((subject) => subject.id === 'S1');
    assert.equal(rowanAfterRename.label, 'Rowan Hale');
    assert.deepEqual(rowanAfterRename.aka, ['Ser Rowan']);

    const turnOneId = 'turn-1';
    const turnTwoId = 'turn-2';
    const intake = ScribeIntakeAdapter.fromTurns([
      {
        id: turnOneId,
        seq: 1,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: 'Rowan checks the shutter.',
        sceneNumber: 1,
        witnessIds: ['char-1'],
        sceneStateAfter: null,
        beats: [
          {
            seq: 1,
            speakerType: SpeakerType.Player,
            characterId: 'char-1',
            speakerName: 'Rowan Hale',
            text: 'Rowan checks the shutter.',
            witnessIds: ['char-1'],
          },
        ],
      },
      {
        id: turnTwoId,
        seq: 2,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: 'Mara nods quietly.',
        sceneNumber: 1,
        witnessIds: ['char-1', 'char-2'],
        sceneStateAfter: null,
        beats: [
          {
            seq: 1,
            speakerType: SpeakerType.Character,
            characterId: 'char-2',
            speakerName: 'Mara',
            text: 'The lock holds.',
            witnessIds: ['char-1', 'char-2'],
          },
        ],
      },
    ]);

    ScribeLogCore.append(
      log,
      renamedState,
      [
        {
          type: ScribeAnswer.Type.Fact,
          label: 'Mara',
          category: 'trait',
          target: null,
          text: 'checks every door twice',
          position: 2,
          hidden: false,
        },
      ],
      { messages: intake.messages, origin: ScribeLogCore.Origin.Story },
    );

    const mixedState = ScribeReplay.run(log, [turnOneId, turnTwoId]);
    assert.equal(mixedState.facts.length, 3);
    assert.equal(mixedState.facts[0].position, 0);
    assert.equal(mixedState.facts[1].position, 0);
    assert.equal(mixedState.facts[2].position, 2);
    assert.equal(mixedState.threads[0].position, 0);
  });

  it('rejects unordered turns and normalizes text utilities strictly', () => {
    assert.equal(ScribeText.normaliseName('The "Rowan-san"'), 'rowan');
    assert.deepEqual(ScribeText.words('Grey armour colour'), ['gray', 'armor', 'color']);
    assert.equal(ScribeText.resembles('Mirella', 'Mirela'), true);
    assert.equal(ScribeText.bytes('hello'), 5);

    const parsedCategory = ScribeCategory.parse('relation to Mara');
    assert.equal(parsedCategory.category, 'relation');
    assert.equal(parsedCategory.target, 'Mara');

    assert.throws(() => {
      ScribeIntakeAdapter.fromTurns([
        { id: 't2', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Second', sceneNumber: 1, beats: [] },
        { id: 't1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'First', sceneNumber: 1, beats: [] },
      ]);
    }, /oldest first/i);
  });
});

describe('ScribeService synthesis, knowledge packets, updates, tell preview/commit, and dirty repair', () => {
  it('propagates private-scene facts to present and remote characters while hiding them from absent characters, and filters threads/relationships', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, vesper, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: 'S1',
        category: 'role',
        target: null,
        text: 'harbor watchman',
        hidden: false,
        cite: null,
        position: 0,
      });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          {
            type: ScribeAnswer.Type.ThreadOpen,
            thread: `T${log.nextThread}`,
            text: 'Public harbor blockade order',
            cite: null,
            position: 0,
          },
        ],
        withdrawn: false,
      });
      log.nextThread += 1;
      log.nextSequence += 1;
      log.revision += 1;
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: 'I pull the cedar box from beneath the floorboards.',
          sceneNumber: 1,
          witnessIds: [rowan.id, mara.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: 'I pull the cedar box from beneath the floorboards.',
          witnessIds: [rowan.id, mara.id, vesper.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: 'Mara gasps as Vesper listens through the vent.',
          sceneNumber: 1,
          witnessIds: [rowan.id, mara.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: 'You kept the brass key under the floorboards all winter.',
            witnessIds: [rowan.id, mara.id, vesper.id],
          },
          {
            speakerType: SpeakerType.Character,
            characterId: vesper.id,
            speakerName: vesper.name,
            text: 'I can hear you both clearly through the grate.',
            witnessIds: [rowan.id, mara.id, vesper.id],
          },
        ],
        nextSceneState: campaign.sceneState,
      });

      const { client } = createFakeClient([
        [
          '=== SCENES',
          'Day 99 | #1-#2 | Hallucinated Tavern | public | present: Corin | Fake scene that must be ignored',
          '=== FACTS',
          'Rowan | belonging | hides a brass key under the bedroom floorboards | scene | #2',
          'Mara | relation to Rowan | trusts him with the vault secret | #2',
          'Mara | relation to Corin | distrusts his patrols | #2',
          '=== THREADS',
          'OPEN | Move the cedar box before dawn | #2',
        ].join('\n'),
      ], { store });

      store.setCampaignWorldStateMigratedAt(campaign.id, null);
      const scribeService = new ScribeService({ store, client });
      const updateResult = await scribeService.updateMemory({ campaignId: campaign.id });
      assert.equal(updateResult.updated, true);
      assert.equal(updateResult.scenesAdded, 1);

      const loaded = scribeService.loadState(campaign.id);
      assert.equal(loaded.state.scenes.length, 1);
      assert.equal(loaded.state.scenes[0].place, 'Lantern Bedroom');
      assert.equal(loaded.state.scenes[0].reach, ScribeAnswer.Reach.Public);
      assert.equal(loaded.state.scenes[0].present.some((entry) => entry.subject === vesper.scribeSubjectId), true);
      assert.equal(loaded.state.scenes[0].present.some((entry) => entry.subject === corin.scribeSubjectId), false);

      const brassKeyFact = loaded.state.facts.find((fact) => fact.text.includes('brass key'));
      assert.ok(brassKeyFact);
      assert.equal(brassKeyFact.hidden, false);
      assert.equal(ScribeKnowledge.knows(loaded.state, rowan.scribeSubjectId, brassKeyFact), true);
      assert.equal(ScribeKnowledge.knows(loaded.state, mara.scribeSubjectId, brassKeyFact), true);
      assert.equal(ScribeKnowledge.knows(loaded.state, vesper.scribeSubjectId, brassKeyFact), true);
      assert.equal(ScribeKnowledge.knows(loaded.state, corin.scribeSubjectId, brassKeyFact), false);

      const turnsById = new Map(loaded.turns.map((turn) => [turn.id, turn]));
      const maraPacket = scribeService.characterKnowledgePacket({
        state: loaded.state,
        character: mara,
        presentCharacters: [rowan, mara, vesper],
        turnsById,
      });
      assert.equal(maraPacket.knownFacts.some((fact) => fact.id === brassKeyFact.id), true);
      assert.equal(maraPacket.relationships.some((fact) => fact.target === rowan.scribeSubjectId), true);
      assert.equal(maraPacket.relationships.some((fact) => fact.target === corin.scribeSubjectId), false);
      assert.equal(maraPacket.visibleThreads.length, 2);
      assert.equal(maraPacket.rulings.some((fact) => fact.text === 'harbor watchman'), true);

      const corinPacket = scribeService.characterKnowledgePacket({
        state: loaded.state,
        character: corin,
        presentCharacters: [corin],
        turnsById,
      });
      assert.equal(corinPacket.knownFacts.some((fact) => fact.id === brassKeyFact.id), false);
      assert.equal(corinPacket.visibleThreads.length, 1);
      assert.equal(corinPacket.visibleThreads[0].position, 0);
      assert.equal(pairOne.assistantTurn.seq, 2);
    } finally {
      store.close();
    }
  });

  it('tracks mid-scene arrivals and departures with exact from/until bounds in synthesizeSceneOperations', () => {
    const { store, rowan, mara, vesper } = createSeededCampaign();
    try {
      const scribeService = new ScribeService({ store });
      const chars = new Map([
        [rowan.id, rowan],
        [mara.id, mara],
        [vesper.id, vesper],
      ]);

      const ops = scribeService.synthesizeSceneOperations([
        {
          id: 't1',
          seq: 1,
          role: TurnRole.User,
          sceneNumber: 1,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: { presentIds: [rowan.id, mara.id], remoteIds: [] },
          sceneStateAfter: {
            sceneNumber: 1,
            day: 1,
            timeLabel: 'Morning',
            location: 'Courtyard',
            sceneType: SceneType.Public,
            presentIds: [rowan.id, mara.id, vesper.id],
            remoteIds: [],
          },
        },
        {
          id: 't2',
          seq: 2,
          role: TurnRole.Assistant,
          sceneNumber: 1,
          witnessIds: [rowan.id, mara.id, vesper.id],
          sceneStateBefore: { presentIds: [rowan.id, mara.id], remoteIds: [] },
          sceneStateAfter: {
            sceneNumber: 1,
            day: 1,
            timeLabel: 'Morning',
            location: 'Courtyard',
            sceneType: SceneType.Public,
            presentIds: [rowan.id, mara.id, vesper.id],
            remoteIds: [],
          },
        },
        {
          id: 't3',
          seq: 3,
          role: TurnRole.Assistant,
          sceneNumber: 1,
          witnessIds: [rowan.id, vesper.id],
          sceneStateBefore: { presentIds: [rowan.id, mara.id, vesper.id], remoteIds: [] },
          sceneStateAfter: {
            sceneNumber: 1,
            day: 1,
            timeLabel: 'Morning',
            location: 'Courtyard',
            sceneType: SceneType.Public,
            presentIds: [rowan.id],
            remoteIds: [vesper.id],
          },
        },
      ], chars);

      assert.equal(ops.length, 1);
      const scene = ops[0];
      assert.equal(scene.first, 1);
      assert.equal(scene.last, 3);
      assert.equal(scene.reach, ScribeAnswer.Reach.Public);

      const rowanEntry = scene.present.find((entry) => entry.subject === rowan.scribeSubjectId);
      const maraEntry = scene.present.find((entry) => entry.subject === mara.scribeSubjectId);
      const vesperEntry = scene.present.find((entry) => entry.subject === vesper.scribeSubjectId);

      assert.deepEqual({ from: rowanEntry.from, until: rowanEntry.until }, { from: null, until: null });
      assert.deepEqual({ from: maraEntry.from, until: maraEntry.until }, { from: null, until: 2 });
      assert.deepEqual({ from: vesperEntry.from, until: vesperEntry.until }, { from: 2, until: null });
    } finally {
      store.close();
    }
  });

  it('performs one repair retry on unparseable updateMemory output and throws if still unparseable', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Hello Mara.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Hello Mara.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara waves.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Good evening.' }],
        nextSceneState: campaign.sceneState,
      });

      const { client: repairSuccessClient, calls: successCalls } = createFakeClient([
        'I cannot process this without more context.',
        '=== FACTS\nMara | trait | speaks softly at night | #2',
      ], { store });
      const scribeService = new ScribeService({ store, client: repairSuccessClient });
      const result = await scribeService.updateMemory({ campaignId: campaign.id });
      assert.equal(result.updated, true);
      assert.equal(successCalls.length, 2);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'What now?', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'What now?' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Silence.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Wait.' }],
        nextSceneState: campaign.sceneState,
      });

      const { client: brokenClient, calls: failCalls } = createFakeClient([
        'Bad output one.',
        'Still bad output two.',
      ], { store });
      const failingService = new ScribeService({ store, client: brokenClient });
      await assert.rejects(() => failingService.updateMemory({ campaignId: campaign.id }), /repair retry/i);
      assert.equal(failCalls.length, 2);
    } finally {
      store.close();
    }
  });

  it('previews tell instructions without mutating SQLite and commits Notes + Rulings cleanly', async () => {
    const { store, campaign } = createSeededCampaign();
    try {
      const { client } = createFakeClient([
        '=== SUBJECTS\nRowan | character\n=== FACTS\nRowan | hair | copper-red | #1',
      ], { store });
      const scribeService = new ScribeService({ store, client });

      const preview = await scribeService.tellPreview({
        campaignId: campaign.id,
        instruction: 'Rowan has copper-red hair.',
      });
      assert.equal(preview.operations.length, 2);
      assert.equal(preview.refused.length, 0);
      assert.ok(preview.changes.some((line) => line.includes('copper-red')));
      assert.equal(store.getScribeBook(campaign.id), null);

      const committed = scribeService.tellCommit({
        campaignId: campaign.id,
        operations: [
          ...preview.operations,
          {
            type: ScribeLogCore.Ruling.Pin,
            subject: 'S1',
            category: 'hair',
            target: null,
            text: 'copper-red',
            hidden: false,
          },
        ],
      });
      assert.equal(committed.state.facts.some((fact) => fact.text === 'copper-red' && fact.pinned), true);
      assert.notEqual(store.getScribeBook(campaign.id), null);

      const reloaded = scribeService.loadState(campaign.id);
      assert.equal(reloaded.state.facts.some((fact) => fact.text === 'copper-red' && fact.pinned), true);
    } finally {
      store.close();
    }
  });

  it('cleanly withdraws rolled-back turns and repairs edited dirty turns without corrupting earlier turns', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Turn one user.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Turn one user.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara wears a green scarf.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'My green scarf is warm.' }],
        nextSceneState: campaign.sceneState,
      });

      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Turn two user.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Turn two user.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara drops an iron locket.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Oh, my iron locket!' }],
        nextSceneState: campaign.sceneState,
      });

      const { client } = createFakeClient([
        '=== FACTS\nMara | appearance | always wears a green scarf | #2\nMara | background | carries an iron locket | #4\n=== THREADS\nOPEN | Why is the locket engraved? | #4',
        '=== FACTS\nMara | background | carries a silver compass | #4',
      ], { store });

      const scribeService = new ScribeService({ store, client });
      await scribeService.updateMemory({ campaignId: campaign.id });

      let loaded = scribeService.loadState(campaign.id);
      assert.equal(loaded.state.facts.length, 2);
      assert.equal(loaded.state.threads.length, 1);

      store.updateBeatText(campaign.id, pairTwo.assistantTurn.beats[0].id, 'Oh, my silver compass!');
      ScribeLogCore.withdrawSources(loaded.log, new Set([pairTwo.assistantTurn.id]));
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: true,
      });

      loaded = scribeService.loadState(campaign.id);
      assert.equal(loaded.dirty, true);
      assert.equal(loaded.state.facts.some((fact) => fact.text.includes('green scarf')), true);
      assert.equal(loaded.state.facts.some((fact) => fact.text.includes('iron locket')), false);
      assert.equal(loaded.state.threads.length, 0);

      const repaired = await scribeService.updateMemory({ campaignId: campaign.id });
      assert.equal(repaired.updated, true);
      assert.equal(repaired.state.facts.some((fact) => fact.text.includes('green scarf')), true);
      assert.equal(repaired.state.facts.some((fact) => fact.text.includes('silver compass')), true);
      assert.equal(store.getScribeBook(campaign.id).dirty, false);
      assert.equal(pairOne.assistantTurn.seq, 2);
    } finally {
      store.close();
    }
  });
});

describe('PedantService leak detection (non-hidden private scenes & >60k chars) and finding resolution', () => {
  it('flags a non-hidden private-scene fact leaked by an absent speaker even with >60k chars unread, and skips false leaks for knowers', async () => {
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const privatePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Close the bedroom door.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Close the bedroom door.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara whispers her vault code.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'The vault code is seven-four-nine.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      const loadedForAppend = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        loadedForAppend.turns,
        new Map([[rowan.id, rowan], [mara.id, mara], [corin.id, corin]]),
      );
      ScribeLogCore.append(
        loadedForAppend.log,
        loadedForAppend.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'trait',
            target: null,
            text: 'uses vault code seven-four-nine',
            position: 2,
            hidden: false,
            scope: ScribeAnswer.Scope.Scene,
          },
        ],
        { messages: loadedForAppend.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loadedForAppend.log),
        lastTurnSeq: privatePair.assistantTurn.seq,
        dirty: false,
      });

      const longFiller = 'The rain drums steadily against the harbor stones. '.repeat(1400);
      assert.ok(longFiller.length > 65000);
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: longFiller, sceneNumber: 2, witnessIds: [rowan.id, corin.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: longFiller },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Corin glances around.', sceneNumber: 2, witnessIds: [rowan.id, corin.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: corin.id, speakerName: corin.name, text: 'Still quiet.' }],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Midnight',
          location: 'Barracks',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, corin.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const leakPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Any news Corin?', sceneNumber: 2, witnessIds: [rowan.id, mara.id, corin.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Any news Corin?' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Corin speaks up.', sceneNumber: 2, witnessIds: [rowan.id, mara.id, corin.id] },
        assistantBeats: [
          { speakerType: SpeakerType.Character, characterId: corin.id, speakerName: corin.name, text: 'I know Mara uses seven-four-nine on the vault.' },
          { speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'That code is seven-four-nine.' },
        ],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Midnight',
          location: 'Barracks',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      let capturedPedantUserPrompt = '';
      const { client } = createFakeClient([
        (payload) => {
          capturedPedantUserPrompt = payload.messages[1].content;
          return [
            '=== LEAKS',
            'F1 | Corin | I know Mara uses seven-four-nine on the vault.',
            'F1 | Mara | That code is seven-four-nine.',
          ].join('\n');
        },
      ], { store });

      const pedantService = new PedantService({ store, client, scribeService });
      const refreshedState = scribeService.loadState(campaign.id).state;
      assert.equal(pedantService.isRestricted(refreshedState, refreshedState.facts[0]), true);

      const savedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: leakPair.assistantTurn,
      });

      assert.match(capturedPedantUserPrompt, /Corin does not know F1/);
      assert.doesNotMatch(capturedPedantUserPrompt, /\(too long to show\)/);
      assert.equal(savedFindings.length, 1);
      assert.equal(savedFindings[0].kind, FindingKind.SecretLeak);
      assert.equal(savedFindings[0].speakerCharacterId, corin.id);
      assert.equal(savedFindings[0].factId, 'F1');

      const spendCheck = store.getDailySpend(new Date().toISOString().slice(0, 10));
      assert.equal(spendCheck.callCount, 1);
    } finally {
      store.close();
    }
  });

  it('resolves findings via ruled (overriding conflicting story facts), told (only to speaker), and dismissed', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, vesper, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Inspecting Mara.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Inspecting Mara.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara has raven hair and hides a ledger.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'I keep a second ledger.' }],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      let loaded = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        loaded.turns,
        new Map([[rowan.id, rowan], [mara.id, mara], [vesper.id, vesper], [corin.id, corin]]),
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'hair',
            target: null,
            text: 'raven',
            position: 2,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'belonging',
            target: null,
            text: 'keeps a second ledger',
            position: 2,
            hidden: true,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'trait',
            target: null,
            text: 'never drinks tea',
            position: 2,
            hidden: false,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Corin speaks.', sceneNumber: 2, witnessIds: [rowan.id, mara.id, corin.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Corin speaks.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Corin mentions chestnut hair and second ledger.', sceneNumber: 2, witnessIds: [rowan.id, mara.id, corin.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: 'With her chestnut hair, Mara keeps a second ledger and loves tea.',
          },
        ],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Dawn',
          location: 'Pier',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const { client } = createFakeClient([
        [
          '=== CONTRADICTIONS',
          'F1 | Mara | hair | chestnut hair',
          'F3 | Mara | trait | loves tea',
          '=== LEAKS',
          'F2 | Corin | Mara keeps a second ledger',
        ].join('\n'),
      ], { store });

      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });
      assert.equal(findings.length, 3);

      const hairFinding = findings.find((item) => item.factId === 'F1');
      const leakFinding = findings.find((item) => item.factId === 'F2');
      const teaFinding = findings.find((item) => item.factId === 'F3');

      const ruledHair = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: hairFinding.id,
        action: FindingStatus.Ruled,
        replacementText: 'chestnut',
      });
      assert.equal(ruledHair.status, FindingStatus.Ruled);

      loaded = scribeService.loadState(campaign.id);
      const laterPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Still raven?', sceneNumber: 2, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Still raven?' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Story claims raven again.', sceneNumber: 2, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'My raven hair.' }],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Dawn',
          location: 'Pier',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      loaded = scribeService.loadState(campaign.id);
      const unreadAfterConflict = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'hair',
            target: null,
            text: 'raven',
            position: laterPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: unreadAfterConflict, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: laterPair.assistantTurn.seq,
        dirty: false,
      });

      const replayedAfterConflict = scribeService.loadState(campaign.id).state;
      const inForceHair = replayedAfterConflict.facts.filter(
        (fact) => fact.subject === mara.scribeSubjectId && fact.category === 'hair' && fact.status === ScribeReplay.Status.InForce,
      );
      assert.equal(inForceHair.length, 1);
      assert.equal(inForceHair[0].text, 'chestnut');
      assert.equal(inForceHair[0].pinned, true);

      const toldResolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: leakFinding.id,
        action: FindingStatus.Told,
      });
      assert.equal(toldResolved.status, FindingStatus.Told);

      const stateAfterTell = scribeService.loadState(campaign.id).state;
      const ledgerFact = stateAfterTell.facts.find((fact) => fact.id === 'F2');
      assert.equal(ScribeKnowledge.knows(stateAfterTell, corin.scribeSubjectId, ledgerFact), true);
      assert.equal(ScribeKnowledge.knows(stateAfterTell, vesper.scribeSubjectId, ledgerFact), false);

      const dismissedResolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: teaFinding.id,
        action: FindingStatus.Dismissed,
      });
      assert.equal(dismissedResolved.status, FindingStatus.Dismissed);

      const stateBeforeTeaRule = JSON.stringify(scribeService.loadState(campaign.id).log);
      assert.equal(
        scribeService.loadState(campaign.id).state.facts.find((fact) => fact.id === 'F3').status,
        ScribeReplay.Status.InForce,
      );

      const removedFindings = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId: 'F3',
          category: 'trait',
          bookText: 'never drinks tea',
          summary: 'Remove wrong tea fact',
          quote: 'loves tea',
        },
      ]);
      const ruledRemove = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: removedFindings[0].id,
        action: FindingStatus.Ruled,
      });
      assert.equal(ruledRemove.status, FindingStatus.Ruled);
      const stateAfterRemove = scribeService.loadState(campaign.id).state;
      assert.equal(stateAfterRemove.facts.find((fact) => fact.id === 'F3').status, ScribeReplay.Status.Removed);
      assert.ok(stateBeforeTeaRule.length > 0);
    } finally {
      store.close();
    }
  });

  it('catches leaks by a newly added cast character not yet in scribe_books and resolves NameMismatch findings', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Only us in the cellar.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Only us in the cellar.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara hides a sapphire.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'My sapphire is under the cask.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const { client: scribeClient } = createFakeClient([
        '=== FACTS\nMara | background | hides a sapphire under the cellar cask | scene | #2',
      ], { store });
      const scribeService = new ScribeService({ store, client: scribeClient });
      await scribeService.updateMemory({ campaignId: campaign.id });
      assert.equal(firstPair.assistantTurn.seq, 2);

      const brenna = store.createCharacter(campaign.id, {
        slug: 'brenna',
        scribeSubjectId: null,
        name: 'Brenna',
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Plum,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Brenna arrives.', sceneNumber: 2, witnessIds: [rowan.id, brenna.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Brenna arrives.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Brenna mentions Mra and the sapphire.', sceneNumber: 2, witnessIds: [rowan.id, brenna.id] },
        assistantBeats: [
          { speakerType: SpeakerType.Character, characterId: brenna.id, speakerName: brenna.name, text: 'I told Mra about the sapphire under the cask.' },
        ],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Morning',
          location: 'Dock',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, brenna.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      let pedantPrompt = '';
      const { client: pedantClient } = createFakeClient([
        (payload) => {
          pedantPrompt = payload.messages[1].content;
          return [
            '=== LEAKS',
            'F1 | Brenna | the sapphire under the cask',
            '=== MISSPELLINGS',
            'Mra | S2',
          ].join('\n');
        },
      ], { store });

      const pedantService = new PedantService({ store, client: pedantClient, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });

      assert.match(pedantPrompt, /Brenna does not know F1/);
      assert.equal(findings.length, 2);
      const leak = findings.find((item) => item.kind === FindingKind.SecretLeak);
      const mismatch = findings.find((item) => item.kind === FindingKind.NameMismatch);
      assert.equal(leak.speakerCharacterId, brenna.id);
      assert.equal(mismatch.subjectId, 'S2');
      assert.equal(mismatch.quote, 'Mra');

      const ruledMismatch = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: mismatch.id,
        action: FindingStatus.Ruled,
      });
      assert.equal(ruledMismatch.status, FindingStatus.Ruled);
      const reloaded = scribeService.loadState(campaign.id).state;
      assert.equal(reloaded.subjects.find((subject) => subject.id === 'S2').aka.includes('Mra'), true);
    } finally {
      store.close();
    }
  });
});

describe('MuseService thread revival and static codebase invariants', () => {
  it('picks a matching open thread, returns a Narrator-prefixed suggestion without mutating DB, and returns null when none remain', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, { subjectId: rowan.scribeSubjectId, name: rowan.name, aliases: rowan.aliases });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, { subjectId: mara.scribeSubjectId, name: mara.name, aliases: mara.aliases });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          { type: ScribeAnswer.Type.ThreadOpen, thread: 'T1', text: 'Distant harbor storm warning', cite: null, position: 0 },
          { type: ScribeAnswer.Type.ThreadOpen, thread: 'T2', text: 'Mara promised to return the silver seal', cite: null, position: 0 },
        ],
        withdrawn: false,
      });
      log.nextThread = 3;
      log.nextSequence += 1;
      log.revision += 1;
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const { client } = createFakeClient([
        '<suggestion>Narrator: A courier slips a sealed envelope beneath the bedroom door.</suggestion>',
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const museService = new MuseService({ store, client, scribeService });

      const suggestion = await museService.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(suggestion.threadId, 'T2');
      assert.equal(suggestion.threadTitle, 'Mara promised to return the silver seal');
      assert.equal(suggestion.sourceKind, MuseService.Settings.SourceKind.Thread);
      assert.equal(suggestion.text, '@: A courier slips a sealed envelope beneath the bedroom door.');
      assert.equal(store.listTurns(campaign.id).total, 0);

      const emptySuggestion = await museService.suggestDevelopment({
        campaignId: campaign.id,
        excludeThreadIds: ['T1', 'T2'],
      });
      assert.equal(emptySuggestion, null);
    } finally {
      store.close();
    }
  });

  it('strips @: and @Narrator: without double-prefixing and rejects bare @: replies', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: rowan.scribeSubjectId,
        name: rowan.name,
        aliases: rowan.aliases,
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: mara.scribeSubjectId,
        name: mara.name,
        aliases: mara.aliases,
      });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          { type: ScribeAnswer.Type.ThreadOpen, thread: MuseFixtures.ThreadId, text: MuseFixtures.ThreadText, cite: null, position: 0 },
        ],
        withdrawn: false,
      });
      log.nextThread = 2;
      log.nextSequence += 1;
      log.revision += 1;
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const { client } = createFakeClient([
        MuseFixtures.AtPrefixReply,
        MuseFixtures.AtNarratorReply,
        MuseFixtures.PlainReply,
        MuseFixtures.EmptyAtReply,
        MuseFixtures.EmptyAtReply,
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const museService = new MuseService({ store, client, scribeService });

      const fromAt = await museService.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(fromAt.text, MuseFixtures.AtPrefixExpected);

      const fromAtNarrator = await museService.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(fromAtNarrator.text, MuseFixtures.AtNarratorExpected);

      const fromPlain = await museService.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(fromPlain.text, MuseFixtures.PlainExpected);

      await assert.rejects(
        () => museService.suggestDevelopment({ campaignId: campaign.id }),
        MuseFixtures.EmptySuggestionPattern,
      );
    } finally {
      store.close();
    }
  });

  it('contains zero background timers (setInterval/setTimeout) across src/scribe/', () => {
    const timerCheck = Object.freeze({
      ScribeDir: '/var/www/demo_stuff/universe/worlds/src/scribe',
      Extension: '.mjs',
      ExpectedFileCount: 22,
      Encoding: 'utf8',
      TimerPattern: /\bset(?:Interval|Timeout)\b/,
    });
    const scribeDir = path.resolve(timerCheck.ScribeDir);
    const files = fs.readdirSync(scribeDir).filter((fileName) => fileName.endsWith(timerCheck.Extension));
    assert.equal(files.length, timerCheck.ExpectedFileCount);
    for (const fileName of files) {
      const content = fs.readFileSync(path.join(scribeDir, fileName), timerCheck.Encoding);
      assert.equal(timerCheck.TimerPattern.test(content), false, `Timer found in ${fileName}`);
    }
  });

  it('uses SpendStage.Scribe, SpendStage.Pedant, and SpendStage.Muse cleanly', () => {
    assert.equal(SpendStage.Scribe, 'scribe');
    assert.equal(SpendStage.Pedant, 'pedant');
    assert.equal(SpendStage.Muse, 'muse');
  });
});

describe('Task 3 adversarial review regressions', () => {
  it('recovers Scene 1 after boundary turn deletion across Scene 2 and with empty unreadTurns or empty-text turns (Findings 1 & 5)', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Entering the bedroom.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Entering the bedroom.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara locks the door.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'We are alone now.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Check the desk.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Check the desk.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Nothing inside.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Empty.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const { client: initialClient } = createFakeClient(['=== FACTS\nMara | trait | locks doors carefully | #2'], { store });
      const initialService = new ScribeService({ store, client: initialClient });
      await initialService.updateMemory({ campaignId: campaign.id });
      assert.equal(initialService.loadState(campaign.id).state.scenes.length, 1);

      const deleted = store.deleteLastTurnPair(campaign.id);
      assert.equal(deleted.deletedUserTurnId, pairTwo.userTurn.id);
      const afterDeleteLoaded = initialService.loadState(campaign.id);
      ScribeLogCore.withdrawSources(
        afterDeleteLoaded.log,
        new Set([pairTwo.userTurn.id, pairTwo.assistantTurn.id]),
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(afterDeleteLoaded.log),
        lastTurnSeq: pairOne.assistantTurn.seq,
        dirty: true,
      });

      const { client: zeroLlmClient, calls: zeroLlmCalls } = createFakeClient([], { store });
      const recoveryOnlyService = new ScribeService({ store, client: zeroLlmClient });
      const zeroUnreadRecovery = await recoveryOnlyService.updateMemory({ campaignId: campaign.id });
      assert.equal(zeroUnreadRecovery.updated, true);
      assert.equal(zeroUnreadRecovery.scenesAdded, 1);
      assert.equal(zeroLlmCalls.length, 0);
      assert.equal(zeroUnreadRecovery.state.scenes.length, 1);
      assert.equal(zeroUnreadRecovery.state.scenes[0].firstPosition, 1);
      assert.equal(zeroUnreadRecovery.state.scenes[0].lastPosition, 2);

      const stateBeforeSecondDrop = recoveryOnlyService.loadState(campaign.id);
      ScribeLogCore.withdrawSources(stateBeforeSecondDrop.log, new Set([pairOne.assistantTurn.id]));
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(stateBeforeSecondDrop.log),
        lastTurnSeq: pairOne.userTurn.seq,
        dirty: true,
      });
      store.deleteLastTurnPair(campaign.id);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: '', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: '' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Quiet breathing.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Quiet.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Out to the pier.', sceneNumber: 2, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Out to the pier.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Wind blows off the bay.', sceneNumber: 2, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: 'Narrator', text: 'Gulls circle above.' }],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Dawn',
          location: 'Harbor Pier',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const { client: sceneTwoClient } = createFakeClient(['=== FACTS\n(none)'], { store });
      const fullService = new ScribeService({ store, client: sceneTwoClient });
      const res = await fullService.updateMemory({ campaignId: campaign.id });
      assert.equal(res.scenesAdded, 2);
      assert.equal(res.state.scenes.length, 2);
      assert.equal(res.state.scenes[0].firstPosition, 1);
      assert.equal(res.state.scenes[0].lastPosition, 2);
      assert.equal(res.state.scenes[0].reach, ScribeAnswer.Reach.Public);
      assert.equal(res.state.scenes[1].firstPosition, 3);
      assert.equal(res.state.scenes[1].lastPosition, 4);
      assert.equal(res.state.scenes[1].place, 'Harbor Pier');
    } finally {
      store.close();
    }
  });

  it('includes departing assistant-turn beat witnesses in scene spans (Finding 2)', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Speak before you go.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Speak before you go.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara answers and departs.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: 'The ledger key is hidden behind the loose brick.',
            witnessIds: [rowan.id, mara.id],
          },
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Mara slips out into the hallway, leaving Rowan alone.',
            witnessIds: [rowan.id],
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id],
          remoteIds: [],
        },
      });

      const { client } = createFakeClient([
        '=== FACTS\nRowan | background | holds the loose-brick ledger key | #2',
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const updated = await scribeService.updateMemory({ campaignId: campaign.id });
      const keyFact = updated.state.facts.find((fact) => fact.text.includes('loose-brick'));
      assert.ok(keyFact);
      assert.equal(ScribeKnowledge.knows(updated.state, mara.scribeSubjectId, keyFact), true);
    } finally {
      store.close();
    }
  });

  it('links Tell Scribe subjects without duplicates and syncs character name and alias edits in updateMemory (Findings 3 & 10.2)', async () => {
    const store = new SqliteStore(':memory:');
    try {
      store.updateSettings({
        models: {
          director: 'openai/gpt-4.1-mini',
          composer: 'openai/gpt-4.1',
          main: 'openai/gpt-4.1',
          recurring: 'openai/gpt-4.1-mini',
          scribe: 'openai/gpt-4.1-mini',
        },
      });
      const campaign = store.createCampaign({
        title: 'Subject Link Test',
        premise: 'Port watch',
      });
      const rowan = store.createCharacter(campaign.id, {
        slug: 'rowan',
        scribeSubjectId: null,
        name: 'Rowan',
        aliases: ['Watchman Rowan'],
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(campaign.id, {
        playerCharacterId: rowan.id,
        sceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Morning',
          location: 'Gate',
          sceneType: SceneType.Public,
          presentIds: [rowan.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const { client } = createFakeClient([
        '=== SUBJECTS\nRowan | character\n=== FACTS\nRowan | eyes | slate-grey | #1',
      ], { store });
      const scribeService = new ScribeService({ store, client });

      const preview = await scribeService.tellPreview({
        campaignId: campaign.id,
        instruction: 'Rowan has slate-grey eyes.',
      });
      scribeService.tellCommit({ campaignId: campaign.id, operations: preview.operations });

      await scribeService.updateMemory({ campaignId: campaign.id });
      const refreshedChar = store.getCharacter(campaign.id, rowan.id);
      assert.equal(refreshedChar.scribeSubjectId, 'S1');

      let loaded = scribeService.loadState(campaign.id);
      assert.equal(loaded.state.subjects.filter((subject) => subject.mergedInto === null).length, 1);
      assert.equal(loaded.state.subjects[0].aka.includes('Watchman Rowan'), true);

      store.updateCharacter(campaign.id, rowan.id, {
        name: 'Rowan Vance',
        aliases: ['Watchman Rowan', 'Captain Vance'],
      });
      await scribeService.updateMemory({ campaignId: campaign.id });
      loaded = scribeService.loadState(campaign.id);
      assert.equal(loaded.state.subjects[0].label, 'Rowan Vance');
      assert.equal(loaded.state.subjects[0].aka.includes('Captain Vance'), true);
    } finally {
      store.close();
    }
  });

  it('handles PedantService told resolution for scribeSubjectId null characters, enforces finding guardrails, and blocks double resolution (Findings 4, 6, 7, 10.4, 10.5)', async () => {
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Secret room.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Secret room.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara reveals her cipher.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'The cipher is amber-four.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      let loaded = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        loaded.turns,
        new Map([[rowan.id, rowan], [mara.id, mara]]),
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'trait',
            target: null,
            text: 'uses cipher amber-four',
            position: 2,
            hidden: false,
            scope: ScribeAnswer.Scope.Scene,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'appearance',
            target: null,
            text: 'wears a red cloak',
            position: 2,
            hidden: true,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const unlinkedSpeaker = store.createCharacter(campaign.id, {
        slug: 'lyra',
        scribeSubjectId: null,
        name: 'Lyra',
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Indigo,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'On the pier.', sceneNumber: 2, witnessIds: [rowan.id, mara.id, unlinkedSpeaker.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'On the pier.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Multiple speakers.', sceneNumber: 2, witnessIds: [rowan.id, mara.id, unlinkedSpeaker.id] },
        assistantBeats: [
          { speakerType: SpeakerType.Narrator, characterId: null, speakerName: 'Narrator', text: 'Somewhere an absent guard murmurs amber-four.' },
          { speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'My cloak is blue today.' },
          { speakerType: SpeakerType.Character, characterId: unlinkedSpeaker.id, speakerName: unlinkedSpeaker.name, text: 'I heard amber-four earlier.' },
        ],
        nextSceneState: {
          sceneNumber: 2,
          day: 1,
          timeLabel: 'Dawn',
          location: 'Pier',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, unlinkedSpeaker.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const { client: pedantClient } = createFakeClient([
        [
          '=== CONTRADICTIONS',
          'F2 | Mara | appearance | cloak is blue',
          '=== LEAKS',
          'F1 | Corin | amber-four',
          'F1 | Mara | amber-four',
          'F1 | Lyra | amber-four',
        ].join('\n'),
        [
          '=== CONTRADICTIONS',
          'F1 | Mara | trait | red',
        ].join('\n'),
      ], { store });

      const pedantService = new PedantService({ store, client: pedantClient, scribeService });
      const validFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });
      assert.equal(validFindings.length, 1);
      assert.equal(validFindings[0].kind, FindingKind.SecretLeak);
      assert.equal(validFindings[0].speakerCharacterId, unlinkedSpeaker.id);

      const toldResult = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: validFindings[0].id,
        action: FindingStatus.Told,
      });
      assert.equal(toldResult.status, FindingStatus.Told);
      const updatedLyra = store.getCharacter(campaign.id, unlinkedSpeaker.id);
      assert.ok(updatedLyra.scribeSubjectId);
      const stateAfterTell = scribeService.loadState(campaign.id).state;
      const cipherFact = stateAfterTell.facts.find((fact) => fact.id === 'F1');
      assert.equal(ScribeKnowledge.knows(stateAfterTell, updatedLyra.scribeSubjectId, cipherFact), true);
      assert.equal(ScribeKnowledge.knows(stateAfterTell, corin.scribeSubjectId, cipherFact), false);

      assert.throws(() => {
        pedantService.resolveFinding({
          campaignId: campaign.id,
          findingId: validFindings[0].id,
          action: FindingStatus.Dismissed,
        });
      }, /already resolved/i);

      const preWidenLoaded = scribeService.loadState(campaign.id);
      ScribeLogCore.rule(preWidenLoaded.log, preWidenLoaded.state, {
        type: ScribeLogCore.Ruling.Widen,
        fact: 'F1',
        to: ScribeLogCore.Settings.Everyone,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(preWidenLoaded.log),
        lastTurnSeq: preWidenLoaded.lastTurnSeq,
        dirty: false,
      });

      const { client: openClient } = createFakeClient([
        [
          '=== CONTRADICTIONS',
          'F1 | Mara | trait | red',
        ].join('\n'),
      ], { store });
      const disambigPedant = new PedantService({ store, client: openClient, scribeService });
      const explicitFindings = await disambigPedant.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
        beats: [
          {
            speakerType: SpeakerType.Character,
            characterId: unlinkedSpeaker.id,
            speakerName: unlinkedSpeaker.name,
            text: 'The sunset is red tonight.',
          },
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: 'Mara has red ink on her hands.',
          },
        ],
      });
      assert.equal(explicitFindings.length, 1);
      assert.equal(explicitFindings[0].speakerCharacterId, mara.id);
    } finally {
      store.close();
    }
  });

  it('rejects refused tellCommit ops, keeps Tell Scribe threads visible, handles non-live relation rulings, and enforces packet/Muse edge cases (Findings 8, 9, 10)', async () => {
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });

      const privatePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Behind closed doors.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Behind closed doors.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Secret talk.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Corin must not hear.' }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      let loaded = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        loaded.turns,
        new Map([[rowan.id, rowan], [mara.id, mara], [corin.id, corin]]),
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.ThreadOpen,
            text: 'Private thread about Corin',
            subject: corin.scribeSubjectId,
            position: 2,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'relation',
            target: 'Rowan',
            text: 'wary allies',
            position: 2,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'relation',
            target: 'Ghost Stranger',
            text: 'owes a debt',
            position: 2,
            hidden: false,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: privatePair.assistantTurn.seq,
        dirty: false,
      });

      const beforeRefusedJson = store.getScribeBook(campaign.id).bookJson;
      assert.throws(() => {
        scribeService.tellCommit({
          campaignId: campaign.id,
          operations: [
            {
              type: ScribeAnswer.Type.Fact,
              label: 'UnknownSubject',
              category: 'trait',
              target: null,
              text: 'bad citation fact',
              position: 99,
              hidden: false,
            },
          ],
        });
      }, /refused/i);
      assert.equal(store.getScribeBook(campaign.id).bookJson, beforeRefusedJson);

      const committedNoteThread = scribeService.tellCommit({
        campaignId: campaign.id,
        operations: [
          {
            type: ScribeAnswer.Type.ThreadOpen,
            text: 'Operator note: Winter storm approaches the harbor',
            position: 2,
          },
        ],
      });

      const turnsById = new Map(scribeService.loadState(campaign.id).turns.map((turn) => [turn.id, turn]));
      const corinPacket = scribeService.characterKnowledgePacket({
        state: committedNoteThread.state,
        character: corin,
        presentCharacters: [mara, corin],
        turnsById,
      });
      assert.equal(corinPacket.visibleThreads.some((thread) => thread.text.includes('Winter storm')), true);
      assert.equal(corinPacket.visibleThreads.some((thread) => thread.text.includes('Private thread about Corin')), false);

      const ghostCharacter = {
        id: 'ghost-char-id',
        scribeSubjectId: null,
        name: 'Ghost Stranger',
        aliases: [],
      };
      const rowanPacket = scribeService.characterKnowledgePacket({
        state: committedNoteThread.state,
        character: rowan,
        presentCharacters: [rowan, mara],
        turnsById,
      });
      assert.equal(rowanPacket.relationships.some((fact) => fact.text === 'wary allies'), true);

      const unresolvedRelLog = ScribeLogCore.create();
      let relState = ScribeReplay.run(unresolvedRelLog, []);
      ScribeLogCore.syncCharacterSubject(unresolvedRelLog, relState, { subjectId: 'S1', name: 'Mara', aliases: [] });
      relState = ScribeReplay.run(unresolvedRelLog, []);
      const dummyIntake = ScribeIntakeAdapter.fromTurns([
        { id: 'u1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Hi', sceneNumber: 1, beats: [] },
      ]);
      ScribeLogCore.append(
        unresolvedRelLog,
        relState,
        [
          {
            type: ScribeAnswer.Type.Scene,
            day: 1,
            first: 1,
            last: 1,
            place: 'Pier',
            reach: ScribeAnswer.Reach.Public,
            present: [{ subject: 'S1', label: 'Mara', from: null, until: null }],
            summary: 'Day 1 at Pier with Mara',
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: 'Mara',
            category: 'relation',
            target: 'Ghost Stranger',
            text: 'owes Ghost Stranger silver',
            position: 1,
            hidden: false,
          },
        ],
        { messages: dummyIntake.messages, origin: ScribeLogCore.Origin.Story },
      );
      relState = ScribeReplay.run(unresolvedRelLog, ['u1']);
      const ghostPacket = scribeService.characterKnowledgePacket({
        state: relState,
        character: ghostCharacter,
        presentCharacters: [{ id: mara.id, scribeSubjectId: 'S1', name: 'Mara', aliases: [] }],
      });
      assert.equal(ghostPacket.relationships.length, 0);

      const resolvedPacket = scribeService.characterKnowledgePacket({
        state: relState,
        character: { id: 'ghost-char-id', scribeSubjectId: 'S2', name: 'Ghost Stranger', aliases: [] },
        presentCharacters: [{ id: mara.id, scribeSubjectId: 'S1', name: 'Mara', aliases: [] }],
      });
      assert.equal(resolvedPacket.relationships.length, 1);
      assert.equal(resolvedPacket.relationships[0].text, 'owes Ghost Stranger silver');

      const pedantService = new PedantService({ store, scribeService });
      const relFindings = store.insertFindings(campaign.id, privatePair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: 'S2',
          subjectName: 'Mara',
          speakerCharacterId: mara.id,
          factId: 'F1',
          category: 'relation',
          bookText: 'wary allies',
          summary: 'Relation changed',
          quote: 'sworn allies',
        },
      ]);
      const stateBeforeRemoveRel = scribeService.loadState(campaign.id);
      ScribeLogCore.rule(stateBeforeRemoveRel.log, stateBeforeRemoveRel.state, {
        type: ScribeLogCore.Ruling.RemoveFact,
        fact: 'F1',
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(stateBeforeRemoveRel.log),
        lastTurnSeq: stateBeforeRemoveRel.lastTurnSeq,
        dirty: false,
      });

      const ruledRel = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: relFindings[0].id,
        action: FindingStatus.Ruled,
        replacementText: 'sworn allies',
      });
      assert.equal(ruledRel.status, FindingStatus.Ruled);
      assert.equal(
        scribeService.loadState(campaign.id).state.facts.some((fact) => fact.text === 'sworn allies' && fact.status === ScribeReplay.Status.InForce),
        true,
      );

      const missingTargetFindings = store.insertFindings(campaign.id, privatePair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: 'S2',
          subjectName: 'Mara',
          speakerCharacterId: mara.id,
          factId: null,
          category: 'relation',
          bookText: '',
          summary: 'Missing target relation',
          quote: 'enemies',
        },
      ]);
      assert.throws(() => {
        pedantService.resolveFinding({
          campaignId: campaign.id,
          findingId: missingTargetFindings[0].id,
          action: FindingStatus.Ruled,
          replacementText: 'enemies',
        });
      }, /target subject/i);

      assert.equal(MuseService.parseSuggestion('<suggestion>   \n   </suggestion>'), null);
      assert.equal(MuseService.parseSuggestion('<suggestion></suggestion>'), null);
      assert.equal(
        MuseService.parseSuggestion('<suggestion>First line arrives.\nSecond line settles.</suggestion>'),
        'First line arrives.\nSecond line settles.',
      );

      const { client: blankMuseClient } = createFakeClient(
        ['<suggestion>   \n   </suggestion>', '<suggestion>   </suggestion>'],
        { store },
      );
      const museService = new MuseService({ store, client: blankMuseClient, scribeService });
      await assert.rejects(() => museService.suggestDevelopment({ campaignId: campaign.id }), /invalid suggestion format/i);
    } finally {
      store.close();
    }
  });

  it('defers scribeSubjectId DB writes past fallible steps and rejects blank Pedant quotes at parse time', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const lyra = store.createCharacter(campaign.id, {
        slug: 'lyra',
        scribeSubjectId: null,
        name: 'Lyra',
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Meet at the quay.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Meet at the quay.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara never drinks tea and speaks softly.', sceneNumber: 1, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [
          { speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: 'Tea dulls my senses.' },
        ],
        nextSceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Morning',
          location: 'Open Quay',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const httpErrorClient = new OpenRouterClient({
        /**
         * @returns {string}
         */
        apiKeyProvider: () => 'sk-test-fake-scribe-key',
        /**
         * @param {object} spendDto
         * @returns {void}
         * @throws {Error}
         */
        onSpend: (spendDto) => store.recordSpend(spendDto),
        /**
         * @returns {Promise<Response>}
         */
        fetchImpl: async () => {
          return new Response(
            JSON.stringify({ error: { message: 'Unauthorized key' } }),
            { status: 401, headers: { 'content-type': 'application/json' } },
          );
        },
      });
      const httpFailingScribeService = new ScribeService({ store, client: httpErrorClient });
      assert.equal(store.getScribeBook(campaign.id), null);
      await assert.rejects(() => httpFailingScribeService.updateMemory({ campaignId: campaign.id }));
      assert.equal(store.getCharacter(campaign.id, lyra.id).scribeSubjectId, null);
      assert.equal(store.getScribeBook(campaign.id), null);

      const failingClient = new OpenRouterClient({
        /**
         * @returns {string}
         */
        apiKeyProvider: () => 'sk-test-fake-scribe-key',
        /**
         * @param {object} spendDto
         * @returns {void}
         * @throws {Error}
         */
        onSpend: (spendDto) => store.recordSpend(spendDto),
        /**
         * @returns {Promise<Response>}
         */
        fetchImpl: async () => {
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: 'completely unparseable story response' }, finish_reason: 'stop' }],
              usage: { prompt_tokens: 10, completion_tokens: 10, cost: 0.0001 },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        },
      });
      const failingScribeService = new ScribeService({ store, client: failingClient });
      await assert.rejects(
        () => failingScribeService.updateMemory({ campaignId: campaign.id }),
        /unparseable output/i,
      );
      assert.equal(store.getCharacter(campaign.id, lyra.id).scribeSubjectId, null);
      assert.equal(store.getScribeBook(campaign.id), null);

      const { client: okClient } = createFakeClient(
        ['=== FACTS\nMara | trait | never drinks tea | #2'],
        { store },
      );
      const okScribeService = new ScribeService({ store, client: okClient });
      const baseUpdate = await okScribeService.updateMemory({ campaignId: campaign.id });
      const lyraSubjectIdBeforeDelete = store.getCharacter(campaign.id, lyra.id).scribeSubjectId;
      assert.ok(lyraSubjectIdBeforeDelete);
      const publicFact = baseUpdate.state.facts.find((fact) => fact.text === 'never drinks tea');
      assert.ok(publicFact);

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Listen closely.', sceneNumber: 1, witnessIds: [rowan.id, mara.id, lyra.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: 'Listen closely.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Lyra pours tea.', sceneNumber: 1, witnessIds: [rowan.id, mara.id, lyra.id] },
        assistantBeats: [
          { speakerType: SpeakerType.Character, characterId: lyra.id, speakerName: lyra.name, text: 'Mara loves tea and carries salt.' },
        ],
        nextSceneState: {
          sceneNumber: 1,
          day: 1,
          timeLabel: 'Morning',
          location: 'Open Quay',
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, lyra.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const blankQuoteReply = [
        '=== CONTRADICTIONS',
        `${publicFact.id} | Mara | trait |   `,
        `${publicFact.id} | Mara | trait |`,
        '=== LEAKS',
        `${publicFact.id} | Lyra |   `,
        `${publicFact.id} | Lyra |`,
      ].join('\n');
      const { client: blankPedantClient } = createFakeClient(
        [blankQuoteReply, blankQuoteReply],
        { store },
      );
      const blankPedantService = new PedantService({ store, client: blankPedantClient, scribeService: okScribeService });
      const blankQuoteFindings = await blankPedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });
      assert.equal(blankQuoteFindings.length, 0);
      assert.equal(store.listFindings(campaign.id, { limit: 50 }).items.length, 0);

      const unlinkedAfterReset = store.updateCharacter(campaign.id, lyra.id, { scribeSubjectId: null });
      assert.equal(unlinkedAfterReset.scribeSubjectId, null);
      const loadedBeforeTellFail = okScribeService.loadState(campaign.id);
      const tellSafeLog = ScribeLogCore.create();
      let tellSafeState = ScribeReplay.run(tellSafeLog, []);
      for (const castMember of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(tellSafeLog, tellSafeState, {
          subjectId: castMember.scribeSubjectId,
          name: castMember.name,
          aliases: castMember.aliases,
        });
        tellSafeState = ScribeReplay.run(tellSafeLog, []);
      }
      const firstIntakeMessages = loadedBeforeTellFail.messages.filter((message) => {
        return [firstPair.userTurn.id, firstPair.assistantTurn.id].includes(message.id);
      });
      ScribeLogCore.append(
        tellSafeLog,
        tellSafeState,
        [
          {
            type: ScribeAnswer.Type.Scene,
            day: 1,
            first: firstPair.userTurn.seq,
            last: firstPair.assistantTurn.seq,
            place: 'Open Quay',
            reach: ScribeAnswer.Reach.Public,
            present: [{ subject: mara.scribeSubjectId, label: mara.name, from: null, until: null }],
            summary: 'Day 1 at Open Quay',
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: 'trait',
            target: null,
            text: 'never drinks tea',
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: firstIntakeMessages, origin: ScribeLogCore.Origin.Story },
      );
      const beforeFailedTellBookJson = JSON.stringify(tellSafeLog);
      store.saveScribeBook(campaign.id, {
        bookJson: beforeFailedTellBookJson,
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const failedTellFindings = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
        {
          kind: FindingKind.SecretLeak,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: lyra.id,
          factId: 'F1',
          category: 'trait',
          bookText: 'never drinks tea',
          summary: 'Everyone already knows this public trait',
          quote: 'Mara never drinks tea',
        },
      ]);

      assert.throws(() => {
        blankPedantService.resolveFinding({
          campaignId: campaign.id,
          findingId: failedTellFindings[0].id,
          action: FindingStatus.Told,
        });
      }, /already known to everyone/i);

      assert.equal(store.getCharacter(campaign.id, lyra.id).scribeSubjectId, null);
      assert.equal(store.getScribeBook(campaign.id).bookJson, beforeFailedTellBookJson);
      assert.equal(
        store.listFindings(campaign.id, { limit: 50 }).items.find((item) => item.id === failedTellFindings[0].id).status,
        FindingStatus.Open,
      );

      const tellCommitRes = okScribeService.tellCommit({
        campaignId: campaign.id,
        operations: [
          {
            type: ScribeAnswer.Type.Subject,
            label: 'Kestrel',
            kind: ScribeCategory.SubjectKinds.Character,
          },
        ],
      });
      const kestrelSubject = tellCommitRes.state.subjects.find((subject) => subject.label === 'Kestrel');
      assert.ok(kestrelSubject);
      assert.equal(store.getCharacter(campaign.id, lyra.id).scribeSubjectId, null);

      const nonConflictingState = okScribeService.loadState(campaign.id).state;
      assert.equal(
        nonConflictingState.subjects.some((subject) => subject.label === 'Lyra'),
        false,
      );
    } finally {
      store.close();
    }
  });
});

describe('AddFact evidence and the Reported rule for ruled facts', () => {
  /**
   * @returns {{log: object, state: object}}
   * @throws {Error}
   */
  const buildCastLog = () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const name of ['Ilse Marrow', 'Garrick Fenn', 'Odo Brask']) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
    }
    return { log, state };
  };

  const landingRuling = Object.freeze({
    type: ScribeLogCore.Ruling.AddFact,
    subject: 'S1',
    category: 'location',
    target: null,
    text: 'at the ferry landing',
    hidden: false,
    cite: null,
    position: 0,
  });

  it('stores only a valid {attribution, speaker} evidence on AddFact and refuses every other evidence value', () => {
    const { log, state } = buildCastLog();
    const view = ScribeLogCore.view(state);

    const plain = { counters: { nextFact: 1 }, stored: null };
    assert.equal(ScribeLogCore.Rulers.AddFact(landingRuling, view, plain), null);
    assert.equal(Object.hasOwn(plain.stored, 'evidence'), false);

    for (const attribution of ['witnessed', 'claimed', 'inferred', 'promised', 'ruled']) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      const evidence = { attribution, speaker: 'Garrick Fenn' };
      assert.equal(ScribeLogCore.Rulers.AddFact({ ...landingRuling, evidence }, view, outcome), null);
      assert.deepEqual(outcome.stored.evidence, evidence);
      assert.notEqual(outcome.stored.evidence, evidence);
    }

    const refusedEvidence = [
      null,
      [],
      'claimed',
      0,
      {},
      { attribution: 'claimed' },
      { speaker: 'Garrick Fenn' },
      { attribution: 'rumoured', speaker: 'Garrick Fenn' },
      { attribution: 'Claimed', speaker: 'Garrick Fenn' },
      { attribution: 'claimed', speaker: '' },
      { attribution: 'claimed', speaker: '   ' },
      { attribution: 'claimed', speaker: 7 },
      { attribution: 'claimed', speaker: null },
      { attribution: 'claimed', speaker: 'Garrick Fenn', messageId: 'msg-ferry-1' },
      { attribution: 'claimed', speaker: 'Garrick Fenn', quote: 'He waits at the landing.' },
      Object.create({ attribution: 'claimed', speaker: 'Garrick Fenn' }),
    ];
    for (const evidence of refusedEvidence) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(
        ScribeLogCore.Rulers.AddFact({ ...landingRuling, evidence }, view, outcome),
        ScribeLogCore.Settings.InvalidOperation,
        JSON.stringify(evidence),
      );
      assert.equal(outcome.stored, null);
    }

    const entriesBefore = log.entries.length;
    assert.throws(
      () => ScribeLogCore.rule(log, state, { ...landingRuling, evidence: { attribution: 'claimed', speaker: ' ' } }),
      /InvalidOperation/,
    );
    assert.equal(log.entries.length, entriesBefore);
    const entry = ScribeLogCore.rule(log, state, {
      ...landingRuling,
      evidence: { attribution: 'claimed', speaker: 'Garrick Fenn' },
    });
    assert.deepEqual(entry.operations[0].evidence, { attribution: 'claimed', speaker: 'Garrick Fenn' });
    assert.equal(entry.origin, ScribeLogCore.Origin.Operator);
  });

  it('accepts reported only as true or absent, stores it on the operation and refuses every other value', () => {
    const { log, state } = buildCastLog();
    const view = ScribeLogCore.view(state);

    const absent = { counters: { nextFact: 1 }, stored: null };
    assert.equal(ScribeLogCore.Rulers.AddFact(landingRuling, view, absent), null);
    assert.equal(Object.hasOwn(absent.stored, 'reported'), false);

    const accepted = { counters: { nextFact: 1 }, stored: null };
    assert.equal(ScribeLogCore.Rulers.AddFact({ ...landingRuling, reported: true }, view, accepted), null);
    assert.equal(accepted.stored.reported, true);

    for (const reported of [false, 'true', 1, null]) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(
        ScribeLogCore.Rulers.AddFact({ ...landingRuling, reported }, view, outcome),
        ScribeLogCore.Settings.InvalidOperation,
        JSON.stringify(reported),
      );
      assert.equal(outcome.stored, null);
    }

    const entriesBefore = log.entries.length;
    assert.throws(() => ScribeLogCore.rule(log, state, { ...landingRuling, reported: 1 }), /InvalidOperation/);
    assert.equal(log.entries.length, entriesBefore);
  });

  it('files an AddFact as Reported only when reported is true, whatever its evidence says', () => {
    const { log } = buildCastLog();
    const rulings = [
      { subject: 'S1', category: 'location', text: 'at the ferry landing', reported: true, evidence: { attribution: 'claimed', speaker: 'Garrick Fenn' } },
      { subject: 'S2', category: 'role', text: 'harbor pilot', reported: true },
      { subject: 'S3', category: 'status', text: 'sworn to the watch', evidence: { attribution: 'promised', speaker: 'Odo Brask' } },
      { subject: 'S1', category: 'eyes', text: 'grey', evidence: { attribution: 'claimed', speaker: 'Garrick Fenn' } },
      { subject: 'S3', category: 'role', text: 'ferryman' },
    ];
    for (const ruling of rulings) {
      ScribeLogCore.rule(log, ScribeReplay.run(log, []), { ...landingRuling, ...ruling });
    }
    const state = ScribeReplay.run(log, []);
    const labels = ScribeAnalyzer.labels(state);
    /**
     * @param {string} text
     * @returns {object}
     */
    const factNamed = (text) => state.facts.find((fact) => fact.text === text);

    for (const text of ['at the ferry landing', 'harbor pilot']) {
      assert.equal(factNamed(text).status, ScribeReplay.Status.Reported, text);
      assert.equal(ScribeReplay.live(factNamed(text)), false, text);
      assert.equal(factNamed(text).origin, ScribeLogCore.Origin.Operator, text);
    }
    for (const text of ['sworn to the watch', 'grey', 'ferryman']) {
      assert.equal(factNamed(text).status, ScribeReplay.Status.InForce, text);
    }

    assert.deepEqual(factNamed('at the ferry landing').evidence, { attribution: 'claimed', speaker: 'Garrick Fenn' });
    assert.match(ScribeAnalyzer.statement(factNamed('at the ferry landing'), labels), / \[claimed by Garrick Fenn\]$/);
    assert.equal(Object.hasOwn(factNamed('harbor pilot'), 'evidence'), false);
    assert.match(ScribeAnalyzer.statement(factNamed('grey'), labels), / \[claimed by Garrick Fenn\]$/);
    assert.equal(Object.hasOwn(factNamed('ferryman'), 'evidence'), false);
  });

  it('still files Story-origin Moving facts with claimed, inferred or promised evidence as Reported', () => {
    const log = ScribeLogCore.create();
    log.read = { 'msg-1': 1 };
    log.entries = [
      {
        sequence: 1,
        kind: ScribeLogCore.Kind.Update,
        origin: ScribeLogCore.Origin.Story,
        messageIds: ['msg-1'],
        operations: [
          { type: ScribeAnswer.Type.Subject, subject: 'S1', label: 'Ilse Marrow', kind: 'character' },
          ...['claimed', 'witnessed'].map((attribution, index) => ({
            type: ScribeAnswer.Type.Fact,
            fact: `F${index + 1}`,
            subject: 'S1',
            label: 'Ilse Marrow',
            category: 'location',
            target: null,
            targetText: null,
            other: null,
            text: `place ${attribution}`,
            cite: 'msg-1',
            position: 1,
            hidden: false,
            evidence: {
              section: 'FACTS',
              row: index + 1,
              messageNumber: 1,
              messageId: 'msg-1',
              fingerprint: 'fp-msg-1',
              blockNumber: 1,
              speaker: 'Garrick Fenn',
              quote: 'q',
              attribution,
            },
          })),
        ],
        withdrawn: false,
      },
    ];
    const state = ScribeReplay.run(log, [{ id: 'msg-1', sender: 'narrator@ferry.example', contents: [] }]);
    assert.equal(state.facts.find((fact) => fact.text === 'place claimed').status, ScribeReplay.Status.Reported);
    assert.equal(state.facts.find((fact) => fact.text === 'place witnessed').status, ScribeReplay.Status.InForce);
  });
});

describe('AddFact audience for ruled facts', () => {
  /**
   * @returns {{log: object, state: object}}
   * @throws {Error}
   */
  const buildCastLog = () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const name of ['Ilse Marrow', 'Garrick Fenn', 'Odo Brask', 'Pell Dunmore', 'Ruth Quill']) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
    }
    return { log, state };
  };

  const landingRuling = Object.freeze({
    type: ScribeLogCore.Ruling.AddFact,
    subject: 'S1',
    category: 'location',
    target: null,
    text: 'at the ferry landing',
    hidden: false,
    cite: null,
    position: 0,
  });

  /**
   * @param {object} state
   * @returns {object}
   */
  const landing = (state) => state.facts.find((fact) => fact.text === 'at the ferry landing');

  it('stores a copy of a valid audience and refuses every other audience value', () => {
    const { log, state } = buildCastLog();
    const view = ScribeLogCore.view(state);
    const audience = ['S2', 'S3'];

    const accepted = { counters: { nextFact: 1 }, stored: null };
    assert.equal(ScribeLogCore.Rulers.AddFact({ ...landingRuling, audience }, view, accepted), null);
    assert.deepEqual(accepted.stored.audience, audience);
    assert.notEqual(accepted.stored.audience, audience);

    const absent = { counters: { nextFact: 1 }, stored: null };
    assert.equal(ScribeLogCore.Rulers.AddFact(landingRuling, view, absent), null);
    assert.equal(Object.hasOwn(absent.stored, 'audience'), false);

    for (const refused of [[], ['S2', 'S2'], [''], ['  '], ['S2', ' '], ['S99'], ['S2', 7], 'S2', null, {}, 'Everyone']) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(
        ScribeLogCore.Rulers.AddFact({ ...landingRuling, audience: refused }, view, outcome),
        ScribeLogCore.Settings.InvalidOperation,
        JSON.stringify(refused),
      );
      assert.equal(outcome.stored, null);
    }

    const entriesBefore = log.entries.length;
    assert.throws(() => ScribeLogCore.rule(log, state, { ...landingRuling, audience: ['S99'] }), /InvalidOperation/);
    assert.equal(log.entries.length, entriesBefore);

    ScribeLogCore.rule(log, state, { ...landingRuling, audience });
    assert.deepEqual(landing(ScribeReplay.run(log, [])).audience, ['S2', 'S3']);
  });

  it('makes a non-hidden Operator fact with an audience known only to its subject, audience, told and widened subjects', () => {
    const { log, state } = buildCastLog();
    ScribeLogCore.rule(log, state, { ...landingRuling, audience: ['S2'] });
    const fact = landing(ScribeReplay.run(log, []));
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Operator,
      origin: ScribeLogCore.Origin.Operator,
      messageIds: [],
      operations: [{ type: ScribeAnswer.Type.Told, fact: fact.id, subject: 'S3', cite: null, position: 0 }],
      withdrawn: false,
    });
    log.nextSequence += 1;
    log.revision += 1;
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), { type: ScribeLogCore.Ruling.Widen, fact: fact.id, to: ['S4'] });

    const replayed = ScribeReplay.run(log, []);
    const known = ['S1', 'S2', 'S3', 'S4', 'S5'].filter((id) => ScribeKnowledge.knows(replayed, id, landing(replayed)));
    assert.deepEqual(known, ['S1', 'S2', 'S3', 'S4']);
    assert.deepEqual([...ScribeKnowledge.audience(replayed, landing(replayed))].sort(), ['S1', 'S2', 'S3', 'S4']);
  });

  it('lets a widening to Everyone reach all and keeps an Operator fact without an audience known to everyone', () => {
    const { log, state } = buildCastLog();
    ScribeLogCore.rule(log, state, { ...landingRuling, audience: ['S2'] });
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), { ...landingRuling, category: 'role', text: 'harbor pilot' });
    let replayed = ScribeReplay.run(log, []);
    const narrowed = landing(replayed);
    const open = replayed.facts.find((fact) => fact.text === 'harbor pilot');
    assert.equal(ScribeKnowledge.knows(replayed, 'S5', narrowed), false);
    assert.equal(ScribeKnowledge.audience(replayed, open), ScribeKnowledge.Everyone);
    assert.equal(ScribeKnowledge.knows(replayed, 'S5', open), true);

    ScribeLogCore.rule(log, replayed, { type: ScribeLogCore.Ruling.Widen, fact: narrowed.id, to: ScribeKnowledge.Everyone });
    replayed = ScribeReplay.run(log, []);
    assert.equal(ScribeKnowledge.audience(replayed, landing(replayed)), ScribeKnowledge.Everyone);
    for (const id of ['S1', 'S2', 'S3', 'S4', 'S5']) {
      assert.equal(ScribeKnowledge.knows(replayed, id, landing(replayed)), true, id);
    }
  });
});

describe('Exact Widen, Pin audience and audience ids through merges', () => {
  const everyone = ScribeKnowledge.Everyone;

  const baseRuling = Object.freeze({
    type: ScribeLogCore.Ruling.AddFact,
    subject: 'S1',
    category: 'eyes',
    target: null,
    text: 'amber',
    hidden: false,
    cite: null,
    position: 0,
  });

  /**
   * @returns {{log: object, state: object}}
   * @throws {Error}
   */
  const buildCastLog = () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const name of ['Ilse Marrow', 'Garrick Fenn', 'Odo Brask', 'Pell Dunmore', 'Ruth Quill']) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
    }
    return { log, state };
  };

  /**
   * @param {object} log
   * @param {object} operation
   * @returns {object}
   * @throws {Error}
   */
  const rule = (log, operation) => {
    ScribeLogCore.rule(log, ScribeReplay.run(log, []), operation);
    return ScribeReplay.run(log, []);
  };

  /**
   * @param {object} state
   * @param {string} factId
   * @returns {object}
   */
  const factOf = (state, factId) => state.facts.find((fact) => fact.id === factId);

  /**
   * @param {object} state
   * @param {string} factId
   * @returns {string[]}
   */
  const knowers = (state, factId) => {
    return ['S1', 'S2', 'S3', 'S4', 'S5'].filter((id) => ScribeKnowledge.knows(state, id, factOf(state, factId)));
  };

  describe('Widen exact', () => {
    const bold = Object.freeze({ ...baseRuling, category: 'feature', text: 'bold', hidden: true });

    /**
     * @returns {{log: object, state: object}}
     * @throws {Error}
     */
    const buildTwins = () => {
      const { log } = buildCastLog();
      rule(log, bold);
      return { log, state: rule(log, { ...bold, position: 1 }) };
    };

    it('widens only its own fact when exact is true and stores exact on the operation', () => {
      const { log, state } = buildTwins();
      assert.deepEqual([...ScribeKnowledge.audience(state, factOf(state, 'F2'))], ['S1']);
      const widened = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone, exact: true });

      assert.equal(log.entries.at(-1).operations[0].exact, true);
      assert.equal(ScribeKnowledge.audience(widened, factOf(widened, 'F1')), everyone);
      assert.deepEqual([...ScribeKnowledge.audience(widened, factOf(widened, 'F2'))], ['S1']);
      assert.deepEqual(knowers(widened, 'F2'), ['S1']);
    });

    it('lets a Widen without exact spread to the same wording as before and stores no exact key', () => {
      const { log, state } = buildTwins();
      assert.equal(state.facts.length, 2);
      const widened = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone });

      assert.equal(Object.hasOwn(log.entries.at(-1).operations[0], 'exact'), false);
      assert.equal(ScribeKnowledge.audience(widened, factOf(widened, 'F1')), everyone);
      assert.equal(ScribeKnowledge.audience(widened, factOf(widened, 'F2')), everyone);
    });

    it('refuses every exact value other than true and leaves the log unchanged', () => {
      const { log, state } = buildTwins();
      const entriesBefore = log.entries.length;
      for (const refused of [false, 1, 0, 'true', null, {}, []]) {
        const outcome = { counters: { nextFact: 3 }, stored: null };
        assert.equal(
          ScribeLogCore.Rulers.Widen(
            { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone, exact: refused },
            ScribeLogCore.view(state),
            outcome,
          ),
          ScribeLogCore.Settings.InvalidOperation,
          JSON.stringify(refused),
        );
        assert.equal(outcome.stored, null);
        assert.throws(
          () => ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone, exact: refused }),
          /InvalidOperation/,
        );
      }
      assert.equal(log.entries.length, entriesBefore);
    });

    it('keeps an exact Widen to named subjects on its own fact too', () => {
      const { log, state } = buildTwins();
      assert.equal(state.facts.length, 2);
      const widened = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: ['S3'], exact: true });
      assert.deepEqual(knowers(widened, 'F1'), ['S1', 'S3']);
      assert.deepEqual(knowers(widened, 'F2'), ['S1']);
    });

    it('keeps an exact Everyone ruling on its fact when a later named Widen reaches a same-wording fact', () => {
      const { log } = buildTwins();
      rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone, exact: true });
      const told = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F2', to: ['S3'] });

      assert.equal(ScribeKnowledge.audience(told, factOf(told, 'F1')), everyone);
      assert.deepEqual(knowers(told, 'F1'), ['S1', 'S2', 'S3', 'S4', 'S5']);
      assert.deepEqual(knowers(told, 'F2'), ['S1', 'S3']);
    });

    it('lets a later non-exact ruling on the same fact replace the exact one', () => {
      const { log } = buildTwins();
      rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone, exact: true });
      const replaced = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: ['S3'] });

      assert.deepEqual(knowers(replaced, 'F1'), ['S1', 'S3']);
      assert.deepEqual(knowers(replaced, 'F2'), ['S1', 'S3']);
    });

    it('lets a later named Widen on a same-wording fact narrow a plain Everyone ruling as before', () => {
      const { log } = buildTwins();
      rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone });
      const told = rule(log, { type: ScribeLogCore.Ruling.Widen, fact: 'F2', to: ['S3'] });

      assert.deepEqual(knowers(told, 'F1'), ['S1', 'S3']);
      assert.deepEqual(knowers(told, 'F2'), ['S1', 'S3']);
    });

    it('applies a Widen after an edit to its own fact only and leaves a later same-wording fact alone', () => {
      const messages = [{ id: 'msg-edit-1', sender: 'narrator@worlds.example', contents: [] }];
      const log = ScribeLogCore.create();
      log.nextSubject = 2;
      log.nextFact = 2;
      log.nextSequence = 2;
      log.revision = 1;
      log.read = { 'msg-edit-1': 1 };
      log.entries = [{
        sequence: 1,
        kind: ScribeLogCore.Kind.Update,
        origin: ScribeLogCore.Origin.Story,
        messageIds: ['msg-edit-1'],
        operations: [
          { type: ScribeAnswer.Type.Subject, subject: 'S1', label: 'Ayla', kind: 'character' },
          {
            type: ScribeAnswer.Type.Fact,
            fact: 'F1',
            subject: 'S1',
            label: 'Ayla',
            category: 'feature',
            target: null,
            targetText: null,
            other: null,
            text: 'bold',
            cite: 'msg-edit-1',
            position: 1,
            hidden: true,
          },
        ],
        withdrawn: false,
      }];
      /**
       * @param {object} operation
       * @returns {void}
       * @throws {Error}
       */
      const ruleEdited = (operation) => {
        const state = ScribeReplay.run(log, messages, null, null, null, null, messages);
        ScribeLogCore.rule(log, state, operation);
      };
      ruleEdited({
        type: ScribeLogCore.Ruling.EditFact,
        fact: 'F1',
        text: 'brave',
        expected: ScribeLogCore.editExpected(
          ScribeReplay.run(log, messages, null, null, null, null, messages).facts.find((fact) => fact.id === 'F1'),
        ),
      });
      ruleEdited({ type: ScribeLogCore.Ruling.Widen, fact: 'F1', to: everyone });
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Update,
        origin: ScribeLogCore.Origin.Story,
        messageIds: ['msg-edit-1'],
        operations: [{
          type: ScribeAnswer.Type.Fact,
          fact: 'F2',
          subject: 'S1',
          label: 'Ayla',
          category: 'feature',
          target: null,
          targetText: null,
          other: null,
          text: 'brave',
          cite: 'msg-edit-1',
          position: 1,
          hidden: true,
        }],
        withdrawn: false,
      });
      log.nextSequence += 1;
      log.revision += 1;
      log.nextFact = 3;
      const state = ScribeReplay.run(log, messages, null, null, null, null, messages);

      assert.equal(log.entries.some((entry) => entry.operations.some((operation) => operation.editedSource)), true);
      assert.equal(ScribeKnowledge.audience(state, factOf(state, 'F1')), everyone);
      assert.deepEqual([...ScribeKnowledge.audience(state, factOf(state, 'F2'))], ['S1']);
    });
  });

  describe('Pin keeps the audience', () => {
    /**
     * @param {object | undefined} audience
     * @returns {{log: object, state: object}}
     * @throws {Error}
     */
    const buildPinned = (audience) => {
      const { log } = buildCastLog();
      rule(log, { ...baseRuling, ...(audience === undefined ? {} : { audience }) });
      const state = rule(log, {
        type: ScribeLogCore.Ruling.Pin,
        subject: 'S1',
        category: 'eyes',
        target: null,
        text: 'amber',
        hidden: false,
      });
      return { log, state };
    };

    it('copies the audience onto the stored Pin and the pinned original stays as it was', () => {
      const { log, state } = buildPinned(['S1', 'S2']);
      const stored = log.entries.at(-1).operations[0];
      assert.deepEqual(stored.audience, ['S1', 'S2']);
      assert.equal(state.facts.length, 1);
      assert.equal(factOf(state, 'F1').pinned, true);
      assert.deepEqual(knowers(state, 'F1'), ['S1', 'S2']);
    });

    it('carries the audience onto the copy that survives when the original is removed', () => {
      const { log } = buildPinned(['S1', 'S2']);
      const state = rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: 'F1' });
      const copy = state.facts.find((fact) => fact.made);

      assert.equal(copy.pinned, true);
      assert.deepEqual(copy.audience, ['S1', 'S2']);
      assert.deepEqual(knowers(state, copy.id), ['S1', 'S2']);
      assert.equal(ScribeKnowledge.knows(state, 'S3', copy), false);
    });

    it('adds no audience key to the stored Pin or to the copy when the fact had none', () => {
      const { log } = buildPinned(undefined);
      assert.equal(Object.hasOwn(log.entries.at(-1).operations[0], 'audience'), false);
      const state = rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: 'F1' });
      const copy = state.facts.find((fact) => fact.made);

      assert.equal(Object.hasOwn(copy, 'audience'), false);
      assert.equal(ScribeKnowledge.audience(state, copy), everyone);
    });

    it('resolves a copied audience through a merge that comes after the Pin without duplicates', () => {
      const { log } = buildPinned(['S2', 'S4']);
      rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: 'F1' });
      const state = rule(log, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S4' });
      const copy = state.facts.find((fact) => fact.made);

      assert.deepEqual(copy.audience, ['S4']);
      assert.equal(ScribeKnowledge.knows(state, 'S4', copy), true);
      assert.deepEqual(knowers(state, copy.id), ['S1', 'S2', 'S4']);
    });
  });

  describe('audience ids resolve through merges', () => {
    it('lets the survivor know the fact when the merge comes after the AddFact', () => {
      const { log } = buildCastLog();
      rule(log, { ...baseRuling, audience: ['S2'] });
      const state = rule(log, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S4' });

      assert.deepEqual(factOf(state, 'F1').audience, ['S4']);
      assert.equal(ScribeKnowledge.knows(state, 'S4', factOf(state, 'F1')), true);
      assert.deepEqual(knowers(state, 'F1'), ['S1', 'S2', 'S4']);
    });

    it('lets the survivor know the fact when the merge comes before the AddFact', () => {
      const { log } = buildCastLog();
      rule(log, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S4' });
      const state = rule(log, { ...baseRuling, audience: ['S2'] });

      assert.deepEqual(factOf(state, 'F1').audience, ['S4']);
      assert.equal(ScribeKnowledge.knows(state, 'S4', factOf(state, 'F1')), true);
      assert.deepEqual(knowers(state, 'F1'), ['S1', 'S2', 'S4']);
    });

    it('keeps order and drops the duplicate when the audience names both sides of a merge', () => {
      const { log } = buildCastLog();
      rule(log, { ...baseRuling, audience: ['S3', 'S2', 'S4'] });
      const state = rule(log, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S4' });

      assert.deepEqual(factOf(state, 'F1').audience, ['S3', 'S4']);
      assert.deepEqual(knowers(state, 'F1'), ['S1', 'S2', 'S3', 'S4']);
    });
  });
});

describe('Decided AddFact and the latest decision in a slot', () => {
  const storyOrder = Object.freeze([{ id: 'msg-1', position: 1 }]);
  const decidedHair = Object.freeze({
    type: ScribeLogCore.Ruling.AddFact,
    subject: 'S1',
    category: 'hair',
    target: null,
    text: 'red',
    hidden: false,
    cite: null,
    position: 0,
    decided: true,
  });

  /**
   * @returns {{log: object, state: object}}
   * @throws {Error}
   */
  const buildCastLog = () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const name of ['Ilse Marrow', 'Garrick Fenn']) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
    }
    return { log, state };
  };

  /**
   * @param {object} log
   * @param {object} ruling
   * @returns {object}
   * @throws {Error}
   */
  const rule = (log, ruling) => {
    ScribeLogCore.rule(log, ScribeReplay.run(log, storyOrder), ruling);
    return ScribeReplay.run(log, storyOrder);
  };

  /**
   * @param {object} state
   * @param {string} text
   * @returns {object}
   */
  const factNamed = (state, text) => state.facts.find((fact) => fact.text === text);

  const { InForce, Reported, Removed } = ScribeReplay.Status;
  const decidedBuild = Object.freeze({ ...decidedHair, category: 'build' });
  const buildPin = Object.freeze({
    type: ScribeLogCore.Ruling.Pin,
    subject: 'S1',
    category: 'build',
    target: null,
    hidden: false,
  });

  /**
   * @param {object} state
   * @param {string} category
   * @returns {Record<string, string>}
   */
  const statusesIn = (state, category) => {
    return Object.fromEntries(
      state.facts.filter((fact) => fact.subject === 'S1' && fact.category === category).map((fact) => [fact.text, fact.status]),
    );
  };

  /**
   * @param {object} log
   * @param {string} text
   * @returns {object}
   */
  const entryOf = (log, text) => log.entries.find((entry) => entry.operations.some((operation) => operation.text === text));

  /**
   * @param {object} log
   * @param {Record<string, unknown>} fields
   * @returns {void}
   */
  const addStoryFact = (log, fields) => {
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['msg-1'],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: ScribeLogCore.nextFactId(log),
          subject: 'S1',
          label: 'Ilse Marrow',
          target: null,
          targetText: null,
          other: null,
          cite: 'msg-1',
          position: 1,
          hidden: false,
          ...fields,
        },
      ],
      withdrawn: false,
    });
    log.read['msg-1'] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;
  };

  it('stores decided true on a fixed or moving AddFact and nothing when it is absent', () => {
    const { state } = buildCastLog();
    const view = ScribeLogCore.view(state);
    for (const category of ['hair', 'age', 'build', 'location', 'status', 'role']) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(ScribeLogCore.Rulers.AddFact({ ...decidedHair, category }, view, outcome), null, category);
      assert.equal(outcome.stored.decided, true, category);
    }
    const plain = { counters: { nextFact: 1 }, stored: null };
    const { decided, ...undecided } = decidedHair;
    assert.equal(decided, true);
    assert.equal(ScribeLogCore.Rulers.AddFact(undecided, view, plain), null);
    assert.equal(Object.hasOwn(plain.stored, 'decided'), false);
  });

  it('refuses decided unless it is true on a fixed or moving category without reported', () => {
    const { log, state } = buildCastLog();
    const view = ScribeLogCore.view(state);
    const refused = [
      { decided: false },
      { decided: 'yes' },
      { decided: 1 },
      { decided: null },
      { decided: true, category: 'feature' },
      { decided: true, category: 'appearance' },
      { decided: true, category: 'aka' },
      { decided: true, category: 'condition' },
      { decided: true, category: 'scar' },
      { decided: true, category: 'relation', target: 'S2' },
      { decided: true, reported: true },
    ];
    for (const override of refused) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(
        ScribeLogCore.Rulers.AddFact({ ...decidedHair, ...override }, view, outcome),
        ScribeLogCore.Settings.InvalidOperation,
        JSON.stringify(override),
      );
      assert.equal(outcome.stored, null);
    }
    const entriesBefore = log.entries.length;
    assert.throws(() => ScribeLogCore.rule(log, state, { ...decidedHair, decided: 'yes' }), /InvalidOperation/);
    assert.equal(log.entries.length, entriesBefore);
  });

  it('keeps only the latest decided fixed value in force and reports the older one', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    const state = rule(log, { ...decidedHair, text: 'black' });

    assert.equal(factNamed(state, 'black').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'red').status, ScribeReplay.Status.Reported);
    assert.equal(ScribeReplay.live(factNamed(state, 'red')), false);
  });

  it('keeps only the latest decided moving value in force and replaces the older one', () => {
    const { log } = buildCastLog();
    const landing = { ...decidedHair, category: 'location' };
    rule(log, { ...landing, text: 'the harbor' });
    const state = rule(log, { ...landing, text: 'the tower' });

    assert.equal(factNamed(state, 'the tower').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'the harbor').status, ScribeReplay.Status.Replaced);
  });

  it('reports an undecided operator value in the slot and leaves other slots and subjects alone', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedHair;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'brown' });
    rule(log, { ...undecided, text: 'green', category: 'eyes' });
    rule(log, { ...undecided, text: 'grey', subject: 'S2' });
    const state = rule(log, { ...decidedHair, text: 'red' });

    assert.equal(factNamed(state, 'brown').status, ScribeReplay.Status.Reported);
    assert.equal(factNamed(state, 'red').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'green').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'grey').status, ScribeReplay.Status.InForce);
  });

  it('orders an operator edit by the log entry of the edit, against the card entry that came later', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedHair;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'brown' });
    let state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: factNamed(state, 'brown').id,
      text: 'chestnut',
      expected: ScribeLogCore.editExpected(factNamed(state, 'brown')),
    });
    state = ScribeReplay.run(log, []);
    assert.equal(factNamed(state, 'chestnut').status, ScribeReplay.Status.InForce);

    state = rule(log, { ...decidedHair, text: 'red' });
    assert.equal(factNamed(state, 'red').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'chestnut').status, ScribeReplay.Status.Reported);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: factNamed(state, 'red').id,
      text: 'auburn',
      expected: ScribeLogCore.editExpected(factNamed(state, 'red')),
    });
    state = ScribeReplay.run(log, []);
    assert.equal(factNamed(state, 'auburn').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'chestnut').status, ScribeReplay.Status.Reported);

    state = rule(log, { ...decidedHair, text: 'black' });
    assert.equal(factNamed(state, 'black').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'auburn').status, ScribeReplay.Status.Reported);
  });

  it('gives the same statuses when the same log is replayed twice or copied', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...decidedHair, text: 'black' });
    rule(log, { ...decidedHair, text: 'the harbor', category: 'location' });
    rule(log, { ...decidedHair, text: 'the tower', category: 'location' });
    /**
     * @param {object} replayLog
     * @returns {Array<[string, string]>}
     * @throws {TypeError}
     */
    const statuses = (replayLog) => ScribeReplay.run(replayLog, []).facts.map((fact) => [fact.id, fact.status]);

    const first = statuses(log);
    assert.deepEqual(statuses(log), first);
    assert.deepEqual(statuses(structuredClone(log)), first);
    assert.deepEqual(
      first.map(([, status]) => status),
      [
        ScribeReplay.Status.Reported,
        ScribeReplay.Status.InForce,
        ScribeReplay.Status.Replaced,
        ScribeReplay.Status.InForce,
      ],
    );
  });

  it('keeps a model-written Change of a decided fact as a Reported second value and the decided one in force', () => {
    const { log } = buildCastLog();
    const state = rule(log, { ...decidedHair, text: 'red' });
    const decided = factNamed(state, 'red');
    const becomes = ScribeLogCore.nextFactId(log);
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['msg-1'],
      operations: [
        {
          type: ScribeAnswer.Type.Change,
          fact: decided.id,
          becomes,
          subject: 'S1',
          label: 'Ilse Marrow',
          category: 'hair',
          target: null,
          targetText: null,
          other: null,
          text: 'blonde',
          cite: 'msg-1',
          position: 1,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    log.read['msg-1'] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;

    const replayed = ScribeReplay.run(log, [{ id: 'msg-1', position: 1 }]);
    assert.equal(factNamed(replayed, 'red').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(replayed, 'blonde').status, ScribeReplay.Status.Reported);
  });

  const hairPin = Object.freeze({
    type: ScribeLogCore.Ruling.Pin,
    subject: 'S1',
    category: 'hair',
    target: null,
    hidden: false,
  });

  /**
   * @param {object} state
   * @returns {Array<[string, string]>}
   */
  const hairIn = (state) => {
    return state.facts.filter((fact) => fact.category === 'hair').map((fact) => [fact.text, fact.status]);
  };

  it('lets a later decided value win over an older Pin of the same slot', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    const state = rule(log, { ...decidedHair, text: 'white' });

    assert.deepEqual(hairIn(state), [
      ['black', ScribeReplay.Status.Reported],
      ['white', ScribeReplay.Status.InForce],
    ]);
  });

  it('lets a Pin newer than every decided value win over the card value', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'black' });
    const state = rule(log, { ...hairPin, text: 'red' });

    assert.equal(factNamed(state, 'red').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'black').status, ScribeReplay.Status.Reported);
  });

  it('lets a decided value win over an older Pin of another value', () => {
    const { log } = buildCastLog();
    rule(log, { ...hairPin, text: 'red' });
    const state = rule(log, { ...decidedHair, text: 'black' });

    assert.deepEqual(hairIn(state), [
      ['black', ScribeReplay.Status.InForce],
      ['red', ScribeReplay.Status.Reported],
    ]);
  });

  it('keeps the Pin behaviour when the slot holds no decided value', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedHair;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'brown' });
    rule(log, { ...undecided, text: 'grey' });
    const state = rule(log, { ...hairPin, text: 'grey' });

    assert.equal(factNamed(state, 'grey').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'grey').pinned, true);
    assert.equal(factNamed(state, 'brown').status, ScribeReplay.Status.Disputed);
  });

  it('settles the order of an edit against a later subject merge with the edit entry, not the first entry', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...decidedHair, text: 'black', subject: 'S2' });
    let state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: factNamed(state, 'red').id,
      text: 'auburn',
      expected: ScribeLogCore.editExpected(factNamed(state, 'red')),
    });
    state = rule(log, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S1' });

    assert.deepEqual(hairIn(state), [
      ['auburn', ScribeReplay.Status.InForce],
      ['black', ScribeReplay.Status.Reported],
    ]);
  });

  it('keeps the build slot of one form apart from the card build and drops the word-derived dimension', () => {
    const { log } = buildCastLog();
    const build = { ...decidedHair, category: 'build' };
    const { decided, ...undecided } = build;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'dragon form: 60 feet long' });
    rule(log, { ...undecided, text: 'slim and athletic' });
    rule(log, { ...undecided, text: 'tall with curvy figure' });
    const state = rule(log, { ...build, text: 'average height; stocky' });
    const statuses = Object.fromEntries(state.facts.map((fact) => [fact.text, fact.status]));

    assert.deepEqual(statuses, {
      'dragon form: 60 feet long': ScribeReplay.Status.InForce,
      'slim and athletic': ScribeReplay.Status.Reported,
      'tall with curvy figure': ScribeReplay.Status.Reported,
      'average height; stocky': ScribeReplay.Status.InForce,
    });
  });

  it('reports a model-written build with the word tall beside the card build', () => {
    const { log } = buildCastLog();
    const state = rule(log, { ...decidedHair, category: 'build', text: 'slim' });
    const becomes = ScribeLogCore.nextFactId(log);
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['msg-1'],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: becomes,
          subject: 'S1',
          label: 'Ilse Marrow',
          category: 'build',
          target: null,
          targetText: null,
          other: null,
          text: 'She is very tall',
          cite: 'msg-1',
          position: 1,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    log.read['msg-1'] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;

    const replayed = ScribeReplay.run(log, [{ id: 'msg-1', position: 1 }]);
    assert.equal(factNamed(state, 'slim').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(replayed, 'slim').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(replayed, 'She is very tall').status, ScribeReplay.Status.Reported);
  });

  it('accepts exactly the unknown value besides worded text in an AddFact', () => {
    const { state } = buildCastLog();
    const view = ScribeLogCore.view(state);
    for (const [text, expected] of [
      ['?', null],
      ['red', null],
      ['??', ScribeLogCore.Settings.InvalidOperation],
      ['-', ScribeLogCore.Settings.InvalidOperation],
      ['...', ScribeLogCore.Settings.InvalidOperation],
      ['', ScribeLogCore.Settings.InvalidOperation],
    ]) {
      const outcome = { counters: { nextFact: 1 }, stored: null };
      assert.equal(ScribeLogCore.Rulers.AddFact({ ...decidedHair, text }, view, outcome), expected, text);
    }
  });

  it('removes a fact exactly without striking the wording of other facts', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedHair;
    assert.equal(decided, true);
    const feature = { ...undecided, category: 'feature' };
    let state = rule(log, { ...feature, text: 'freckles' });
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.RemoveFact,
      fact: factNamed(state, 'freckles').id,
      exact: true,
    });
    assert.equal(log.entries.at(-1).operations[0].exact, true);
    addStoryFact(log, { category: 'feature', text: 'Freckles' });
    state = ScribeReplay.run(log, storyOrder);
    assert.equal(factNamed(state, 'Freckles').status, ScribeReplay.Status.InForce);
    assert.equal(factNamed(state, 'freckles').status, ScribeReplay.Status.Removed);
    for (const exact of [false, 'yes', 1, null]) {
      assert.throws(
        () => ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'Freckles').id, exact }),
        /InvalidOperation/,
        String(exact),
      );
    }
  });

  it('keeps an older Pin build readable as Reported beside a later card build', () => {
    const { log } = buildCastLog();
    rule(log, { ...buildPin, text: 'slim' });
    const state = rule(log, { ...decidedBuild, text: 'tall; slim' });

    assert.deepEqual(statusesIn(state, 'build'), { 'tall; slim': InForce, slim: Reported });
    assert.equal(factNamed(state, 'slim').made, true);
    assert.equal(factNamed(state, 'slim').pinned, false);
  });

  it('keeps the card build in force beside an older Pin on a word-scoped build and keeps the Pin value readable', () => {
    const { log } = buildCastLog();
    rule(log, { ...buildPin, text: 'very tall' });
    const state = rule(log, { ...decidedBuild, text: 'slim' });

    assert.deepEqual(statusesIn(state, 'build'), { slim: InForce, 'very tall': Reported });
  });

  it('lets a newer Pin take an imported fact of its value as its winner instead of copying it', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'athletic' });
    let state = rule(log, { ...decidedBuild, text: 'tall; slim' });
    assert.deepEqual(statusesIn(state, 'build'), { athletic: Reported, 'tall; slim': InForce });

    state = rule(log, { ...buildPin, text: 'athletic' });
    assert.equal(state.facts.filter((fact) => fact.text === 'athletic').length, 1);
    assert.deepEqual(statusesIn(state, 'build'), { athletic: InForce, 'tall; slim': Reported });
    assert.equal(factNamed(state, 'athletic').pinned, true);
    assert.equal(factNamed(state, 'athletic').made, false);
  });

  it('lets a Pin newer than the card build win and reports the card build', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'tall; slim' });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), { 'tall; slim': Reported, athletic: InForce });
    assert.equal(factNamed(state, 'athletic').pinned, true);
  });

  it('files no second fact for an older Pin whose value an imported fact already holds', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedBuild;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'athletic' });
    rule(log, { ...buildPin, text: 'athletic' });
    const state = rule(log, { ...decidedBuild, text: 'tall; slim' });

    assert.equal(state.facts.filter((fact) => fact.text === 'athletic').length, 1);
    assert.deepEqual(statusesIn(state, 'build'), { athletic: Reported, 'tall; slim': InForce });
  });

  it('orders Pins and card builds of different scoped slots of one build field by their log entries', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    let state = rule(log, { ...buildPin, text: 'very tall' });
    assert.deepEqual(statusesIn(state, 'build'), { slim: Reported, 'very tall': InForce });

    state = rule(log, { ...decidedBuild, text: 'stocky' });
    assert.deepEqual(statusesIn(state, 'build'), { slim: Reported, 'very tall': Reported, stocky: InForce });

    state = rule(log, { ...buildPin, text: 'athletic' });
    assert.deepEqual(statusesIn(state, 'build'), {
      slim: Reported,
      'very tall': Reported,
      stocky: Reported,
      athletic: InForce,
    });
  });

  it('keeps the copy of an older Pin as a Reported value when its winner is removed beside a later card value', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'grey' });
    let state = rule(log, { ...hairPin, text: 'grey' });
    assert.deepEqual(hairIn(state), [['grey', InForce]]);

    state = rule(log, { ...decidedHair, text: 'red' });
    assert.deepEqual(hairIn(state), [['red', InForce], ['grey', Reported]]);

    state = rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'grey').id });
    assert.deepEqual(hairIn(state), [['red', InForce], ['grey', Removed], ['grey', Reported]]);
  });

  it('gives the same statuses for Pins and decided builds when the log is replayed twice or copied', () => {
    const { log } = buildCastLog();
    rule(log, { ...buildPin, text: 'slim' });
    rule(log, { ...decidedBuild, text: 'tall; slim' });
    rule(log, { ...buildPin, text: 'very tall' });
    rule(log, { ...decidedBuild, text: 'stocky' });
    /**
     * @param {object} replayLog
     * @returns {Array<[string, string]>}
     * @throws {TypeError}
     */
    const statuses = (replayLog) => ScribeReplay.run(replayLog, storyOrder).facts.map((fact) => [fact.id, fact.status]);

    const first = statuses(log);
    assert.deepEqual(statuses(log), first);
    assert.deepEqual(statuses(structuredClone(log)), first);
    assert.deepEqual(
      first.map(([, status]) => status).sort(),
      [InForce, Reported, Reported, Reported],
    );
  });

  it('refuses a Pin on a moving category and leaves the decided moving value alone', () => {
    const { log } = buildCastLog();
    const state = rule(log, { ...decidedHair, category: 'location', text: 'the harbor' });

    assert.throws(
      () => ScribeLogCore.rule(log, state, { ...hairPin, category: 'location', text: 'the tower' }),
      /InvalidOperation/,
    );
    assert.equal(factNamed(ScribeReplay.run(log, storyOrder), 'the harbor').status, InForce);
  });

  it('reads the form of a build from its text for decisions and leaves the scope of slot keys as it was', () => {
    const dragon = { category: 'build', text: 'In dragon form she is covered in black scales' };
    assert.deepEqual(ScribeCategory.scope(dragon), {});
    assert.equal(ScribeCategory.derive(dragon).form, 'dragon');
    assert.deepEqual(ScribeCategory.scope({ ...dragon, text: 'In full-dragon form she is huge' }), {});
    assert.equal(ScribeCategory.derive({ ...dragon, text: 'In full-dragon form she is huge' }).form, 'full dragon');
    assert.equal(ScribeCategory.derive({ ...dragon, text: 'In human form or dragon form she is slim' }).form, null);
    assert.equal(ScribeCategory.derive({ category: 'build', text: 'slim' }).form, null);
    assert.deepEqual(ScribeCategory.scope({ category: 'build', text: 'In dragon form she is 60 feet long' }), {
      form: 'dragon',
      dimension: 'length',
    });
    assert.equal(ScribeCategory.derive({ category: 'build', text: 'x', form: ' Human  Form ', dimension: null }).form, 'human form');
  });

  it('reads no form for a decision outside the build category', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'In dragon form she is blonde' });
    const state = rule(log, { ...decidedHair, text: 'red' });

    assert.deepEqual(statusesIn(state, 'hair'), { 'In dragon form she is blonde': Reported, red: InForce });
  });

  it('keeps a form-wise story build in force beside a card build that names no form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'In dragon form she is covered in black scales' });
    const state = rule(log, { ...decidedBuild, text: 'slim' });

    assert.deepEqual(statusesIn(state, 'build'), {
      'In dragon form she is covered in black scales': InForce,
      slim: InForce,
    });
  });

  it('keeps an imported human-form height in force beside a card build without a form', () => {
    const { log } = buildCastLog();
    const { decided, ...undecided } = decidedBuild;
    assert.equal(decided, true);
    rule(log, { ...undecided, text: 'In human form she is 5 ft 6' });
    const state = rule(log, { ...decidedBuild, text: '5\'6"; slim' });

    assert.deepEqual(statusesIn(state, 'build'), { 'In human form she is 5 ft 6': InForce, '5\'6"; slim': InForce });
  });

  it('decides builds of an explicit form and dimension by form, beside a card build and Pins of that form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'covered in black scales', form: 'dragon', dimension: 'length' });
    addStoryFact(log, { category: 'build', text: 'covered in white scales', form: 'dragon' });
    let state = rule(log, { ...decidedBuild, text: 'slim' });
    assert.deepEqual(statusesIn(state, 'build'), {
      'covered in black scales': InForce,
      'covered in white scales': InForce,
      slim: InForce,
    });

    state = rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });
    assert.deepEqual(statusesIn(state, 'build'), {
      'covered in black scales': Reported,
      'covered in white scales': Reported,
      slim: InForce,
      'In dragon form she is winged': InForce,
    });

    state = rule(log, { ...buildPin, text: 'scaled and horned', form: 'dragon' });
    assert.deepEqual(statusesIn(state, 'build'), {
      'covered in black scales': Reported,
      'covered in white scales': Reported,
      slim: InForce,
      'In dragon form she is winged': Reported,
      'scaled and horned': InForce,
    });
  });

  it('removes a story fact next to a decided value with a strike mark and keeps the decided value in force', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'blonde' });
    let state = rule(log, { ...decidedHair, text: 'red' });
    assert.deepEqual(statusesIn(state, 'hair'), { blonde: Reported, red: InForce });

    rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'blonde').id });
    addStoryFact(log, { category: 'hair', text: 'Blonde' });
    state = ScribeReplay.run(log, storyOrder);
    assert.deepEqual(statusesIn(state, 'hair'), { blonde: Removed, Blonde: Removed, red: InForce });
  });

  it('removes a story fact exactly next to a decided value and reports a later one with the same wording', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'blonde' });
    let state = rule(log, { ...decidedHair, text: 'red' });
    rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'blonde').id, exact: true });
    addStoryFact(log, { category: 'hair', text: 'Blonde' });
    state = ScribeReplay.run(log, storyOrder);

    assert.deepEqual(statusesIn(state, 'hair'), { blonde: Removed, Blonde: Reported, red: InForce });
  });

  it('brings the older decided value back when the newest one is removed', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    let state = rule(log, { ...decidedHair, text: 'black' });
    state = rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'black').id, exact: true });

    assert.deepEqual(statusesIn(state, 'hair'), { red: InForce, black: Removed });
  });

  it('reports the refined value of an older story fact beside a card value and keeps an older Pin from copying it', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'brown' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Refine,
      fact: factNamed(ScribeReplay.run(log, storyOrder), 'brown').id,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'chestnut brown',
    });
    rule(log, { ...hairPin, text: 'chestnut brown' });
    const state = rule(log, { ...decidedHair, text: 'red' });

    assert.deepEqual(statusesIn(state, 'hair'), {
      brown: ScribeReplay.Status.Replaced,
      'chestnut brown': Reported,
      red: InForce,
    });
    assert.equal(state.facts.filter((fact) => fact.text === 'chestnut brown').length, 1);
  });

  it('files a story Refine of a decided value as a separate Reported value', () => {
    const { log } = buildCastLog();
    const state = rule(log, { ...decidedHair, text: 'red' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Refine,
      fact: factNamed(state, 'red').id,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'dark red',
    });

    assert.deepEqual(statusesIn(ScribeReplay.run(log, storyOrder), 'hair'), { red: InForce, 'dark red': Reported });
  });

  it('orders a Pin of a merged subject against the survivor decisions by log entry', () => {
    const merge = { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S1' };
    const older = buildCastLog().log;
    rule(older, { ...hairPin, subject: 'S2', text: 'black' });
    rule(older, { ...decidedHair, text: 'red' });
    assert.deepEqual(hairIn(rule(older, merge)), [['red', InForce], ['black', Reported]]);

    const newer = buildCastLog().log;
    rule(newer, { ...decidedHair, text: 'red' });
    rule(newer, { ...hairPin, subject: 'S2', text: 'black' });
    assert.deepEqual(hairIn(rule(newer, merge)), [['red', Reported], ['black', InForce]]);
  });

  it('keeps the decisions of the subject that stays when a decided fact is split away', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    let state = rule(log, { ...decidedHair, text: 'black' });
    state = rule(log, {
      type: ScribeLogCore.Ruling.Split,
      subject: 'S1',
      label: 'Ilse Shade',
      kind: ScribeCategory.SubjectKinds.Character,
      facts: [factNamed(state, 'black').id],
    });
    assert.equal(factNamed(state, 'red').subject, 'S1');
    assert.notEqual(factNamed(state, 'black').subject, 'S1');
    assert.equal(factNamed(state, 'red').status, InForce);
    assert.equal(factNamed(state, 'black').status, InForce);

    state = rule(log, { ...hairPin, text: 'grey' });
    assert.equal(factNamed(state, 'grey').status, InForce);
    assert.equal(factNamed(state, 'red').status, Reported);
    assert.equal(factNamed(state, 'black').status, InForce);
  });

  it('ignores a withdrawn entry and a revoked operation when ordering Pins and decided values', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...decidedHair, text: 'black' });
    let state = rule(log, { ...hairPin, text: 'grey' });
    assert.deepEqual(hairIn(state), [['red', Reported], ['black', Reported], ['grey', InForce]]);

    entryOf(log, 'grey').withdrawn = true;
    state = ScribeReplay.run(log, storyOrder);
    assert.deepEqual(hairIn(state), [['red', Reported], ['black', InForce]]);

    entryOf(log, 'black').operations[0].revoked = true;
    state = ScribeReplay.run(log, storyOrder);
    assert.deepEqual(hairIn(state), [['red', InForce]]);
  });

  it('keeps the card value in force when an edit of a story fact no longer matches its source', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'blonde' });
    const story = factNamed(ScribeReplay.run(log, storyOrder), 'blonde');
    rule(log, { ...decidedHair, text: 'red' });
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Operator,
      origin: ScribeLogCore.Origin.Operator,
      messageIds: [],
      operations: [
        {
          type: ScribeLogCore.Ruling.EditFact,
          fact: story.id,
          before: 'blonde',
          text: 'honey',
          source: {
            fact: story.id,
            cite: 'msg-1',
            subject: 'S1',
            category: 'hair',
            target: null,
            targetText: null,
            book: 'blonde',
            sourcePrint: 'print-old',
          },
        },
      ],
      withdrawn: false,
    });
    log.nextSequence += 1;
    log.revision += 1;
    /**
     * @param {string} print
     * @returns {Array<[string, string]>}
     * @throws {TypeError}
     */
    const hairWith = (print) => hairIn(ScribeReplay.run(log, storyOrder, null, new Map([['msg-1', print]])));

    assert.deepEqual(hairWith('print-old'), [['red', Reported], ['honey', InForce]]);
    assert.deepEqual(hairWith('print-new'), [['red', InForce], ['blonde', Reported]]);
  });

  const dragonScales = 'In dragon form she is covered in black scales';
  const obsidianScales = 'In dragon form she is covered in obsidian scales';

  it('keeps later card builds of another form in force beside a ruled replacement edit and its Pin', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    let state = ScribeReplay.run(log, storyOrder);
    const story = factNamed(state, dragonScales);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: story.id,
      text: obsidianScales,
      expected: ScribeLogCore.editExpected(story),
    });
    state = ScribeReplay.run(log, storyOrder);
    const refreshed = factNamed(state, obsidianScales);
    rule(log, { ...buildPin, ...ScribeCategory.scope(refreshed), text: obsidianScales });
    state = rule(log, { ...decidedBuild, text: 'slim' });
    assert.deepEqual(statusesIn(state, 'build'), { [obsidianScales]: InForce, slim: InForce });

    state = rule(log, { ...decidedBuild, text: 'stocky' });
    assert.deepEqual(statusesIn(state, 'build'), { [obsidianScales]: InForce, slim: Reported, stocky: InForce });
  });

  it('keeps a Pin build of one form and a later card build of another form both in force', () => {
    const { log } = buildCastLog();
    rule(log, { ...buildPin, text: dragonScales });
    let state = rule(log, { ...decidedBuild, text: 'slim' });
    assert.deepEqual(statusesIn(state, 'build'), { [dragonScales]: InForce, slim: InForce });

    const other = buildCastLog().log;
    rule(other, { ...buildPin, text: 'athletic' });
    state = rule(other, { ...decidedBuild, text: 'In human form she is slim' });
    assert.deepEqual(statusesIn(state, 'build'), { athletic: InForce, 'In human form she is slim': InForce });
  });

  it('lets a newer Pin of one form report only the card build of that form and leave other forms alone', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    addStoryFact(log, { category: 'build', text: 'In human form she is slim' });
    addStoryFact(log, { category: 'build', text: 'In full-dragon form she is huge' });
    let state = rule(log, { ...decidedBuild, text: 'slim' });
    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: InForce,
      'In human form she is slim': InForce,
      'In full-dragon form she is huge': InForce,
      slim: InForce,
    });

    state = rule(log, { ...buildPin, text: 'athletic' });
    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: InForce,
      'In human form she is slim': InForce,
      'In full-dragon form she is huge': InForce,
      slim: Reported,
      athletic: InForce,
    });
  });

  it('disputes every build of a slot beside a Pin when no decided value is in the slot', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    addStoryFact(log, { category: 'build', text: 'slim' });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Disputed,
      slim: ScribeReplay.Status.Disputed,
      athletic: InForce,
    });
  });

  it('keeps the decided card hair in force beside a Pin of a story hair filed under another attribute', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black', evidence: { messageId: 'msg-1', attribute: 'hair color' } });
    rule(log, { ...hairPin, text: 'black' });
    rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...decidedHair, text: 'white' });
    const state = rule(log, { ...decidedHair, text: 'green' });

    assert.deepEqual(statusesIn(state, 'hair'), { black: InForce, red: Reported, white: Reported, green: InForce });
  });

  it('keeps a Pin of a hair filed under the same attribute behind the later card hair', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    rule(log, { ...decidedHair, text: 'red' });
    const state = rule(log, { ...decidedHair, text: 'green' });

    assert.deepEqual(statusesIn(state, 'hair'), { black: Reported, red: Reported, green: InForce });
  });

  it('lets only the newest Pin win beside a card build when an older Pin sits in another scoped slot', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...buildPin, text: 'very tall' });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), { slim: Reported, 'very tall': Reported, athletic: InForce });
  });

  it('keeps only the newest of three Pins in force and the older ones readable when two share a scoped slot', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...buildPin, text: 'very tall' });
    rule(log, { ...buildPin, text: 'athletic' });
    const state = rule(log, { ...buildPin, text: 'very tall, and lean' });

    assert.deepEqual(statusesIn(state, 'build'), {
      slim: Reported,
      'very tall': Reported,
      athletic: Reported,
      'very tall, and lean': InForce,
    });
  });

  it('keeps an older Pin of a field beaten by a newer Pin of that field readable as Reported', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'grey' });
    rule(log, { ...hairPin, text: 'red' });
    const state = rule(log, { ...hairPin, text: 'black' });

    assert.deepEqual(statusesIn(state, 'hair'), { grey: Reported, red: Reported, black: InForce });
  });

  it('acts on only the newest Pin of a slot when no decided value is near it', () => {
    const { log } = buildCastLog();
    rule(log, { ...hairPin, text: 'red' });
    const state = rule(log, { ...hairPin, text: 'black' });

    assert.deepEqual(statusesIn(state, 'hair'), { black: InForce });
  });

  it('keeps an Ended story fact Ended and files a copy for a Pin of its value when no decided value is held', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'blonde' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.End,
      fact: factNamed(ScribeReplay.run(log, storyOrder), 'blonde').id,
      reason: 'dyed',
    });
    const state = rule(log, { ...hairPin, text: 'blonde' });

    assert.deepEqual(hairIn(state), [['blonde', ScribeReplay.Status.Ended], ['blonde', InForce]]);
    assert.equal(state.facts.find((fact) => fact.status === InForce).made, true);
  });

  it('keeps the hidden flag of a story fact a public Pin reuses, and the public flag of one a hidden Pin reuses', () => {
    const hiddenLog = buildCastLog().log;
    addStoryFact(hiddenLog, { category: 'hair', text: 'blonde', hidden: true });
    rule(hiddenLog, { ...decidedHair, text: 'red' });
    let state = rule(hiddenLog, { ...hairPin, text: 'blonde', hidden: false });
    assert.deepEqual(statusesIn(state, 'hair'), { blonde: InForce, red: Reported });
    assert.equal(factNamed(state, 'blonde').hidden, true);
    assert.equal(factNamed(state, 'blonde').made, false);

    const publicLog = buildCastLog().log;
    addStoryFact(publicLog, { category: 'hair', text: 'blonde' });
    rule(publicLog, { ...decidedHair, text: 'red' });
    state = rule(publicLog, { ...hairPin, text: 'blonde', hidden: true });
    assert.deepEqual(statusesIn(state, 'hair'), { blonde: InForce, red: Reported });
    assert.equal(factNamed(state, 'blonde').hidden, false);
    assert.equal(factNamed(state, 'blonde').made, false);
  });

  /**
   * @param {object} log
   * @param {string} type
   * @param {object} named
   * @param {string} text
   * @returns {object}
   * @throws {Error}
   */
  const storyRewrite = (log, type, named, text) => {
    addStoryFact(log, { type, fact: named.id, becomes: ScribeLogCore.nextFactId(log), category: 'build', text });
    return ScribeReplay.run(log, storyOrder);
  };

  it('reports a model Change or Refine of a decided form-wise build beside it, with and without form words', () => {
    for (const type of [ScribeAnswer.Type.Change, ScribeAnswer.Type.Refine]) {
      for (const text of ['covered in white scales', 'In dragon form she is covered in white scales']) {
        const { log } = buildCastLog();
        const state = rule(log, { ...decidedBuild, text: dragonScales });
        const replayed = storyRewrite(log, type, factNamed(state, dragonScales), text);

        assert.deepEqual(statusesIn(replayed, 'build'), { [dragonScales]: InForce, [text]: Reported }, `${type}: ${text}`);
      }
    }
  });

  it('keeps the form of an undecided form-wise story build for a form-less model Change or Refine of it', () => {
    for (const type of [ScribeAnswer.Type.Change, ScribeAnswer.Type.Refine]) {
      const { log } = buildCastLog();
      addStoryFact(log, { category: 'build', text: dragonScales });
      rule(log, { ...decidedBuild, text: 'slim' });
      const replayed = storyRewrite(
        log,
        type,
        factNamed(ScribeReplay.run(log, storyOrder), dragonScales),
        'covered in white scales',
      );

      assert.deepEqual(
        statusesIn(replayed, 'build'),
        { [dragonScales]: ScribeReplay.Status.Replaced, 'covered in white scales': InForce, slim: InForce },
        type,
      );
    }
  });

  it('lets a model Change of a decided dragon-form build that names the human form stand in the human form', () => {
    const { log } = buildCastLog();
    const state = rule(log, { ...decidedBuild, text: dragonScales });
    const replayed = storyRewrite(log, ScribeAnswer.Type.Change, factNamed(state, dragonScales), 'In human form she is slim');

    assert.deepEqual(statusesIn(replayed, 'build'), { [dragonScales]: InForce, 'In human form she is slim': InForce });
  });

  it('lets a form-less Pin act on the no-form field when the card build sits in another slot', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    rule(log, { ...decidedBuild, text: 'tall; slim' });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), { [dragonScales]: InForce, 'tall; slim': Reported, athletic: InForce });
  });

  it('keeps the newest Pin of each decision field of one slot beside a card build', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...buildPin, text: dragonScales });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), { slim: Reported, [dragonScales]: InForce, athletic: InForce });
  });

  it('keeps the newest Pin of each decision field of one slot beside a card build in another slot', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'tall; slim' });
    rule(log, { ...buildPin, text: dragonScales });
    const state = rule(log, { ...buildPin, text: 'athletic' });

    assert.deepEqual(statusesIn(state, 'build'), { 'tall; slim': Reported, [dragonScales]: InForce, athletic: InForce });
  });

  const whiteScales = 'covered in white scales';
  const silverScales = 'covered in silver scales';

  /**
   * @returns {{log: object, white: object}}
   * @throws {Error}
   */
  const dragonChangedToWhite = () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    const state = storyRewrite(log, ScribeAnswer.Type.Change, factNamed(ScribeReplay.run(log, storyOrder), dragonScales), whiteScales);
    return { log, white: factNamed(state, whiteScales) };
  };

  it('lets a Pin with a winner that inherited its form reuse the winner and keep the card build in force', () => {
    const { log } = dragonChangedToWhite();
    rule(log, { ...decidedBuild, text: 'slim' });
    const state = rule(log, { ...buildPin, text: whiteScales });

    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [whiteScales]: InForce,
      slim: InForce,
    });
    assert.equal(state.facts.filter((fact) => fact.text === whiteScales).length, 1);
    assert.equal(factNamed(state, whiteScales).pinned, true);
    assert.equal(factNamed(state, whiteScales).made, false);
  });

  it('lets a ruled replacement of a form-inheriting build stand in its form beside later card builds', () => {
    const { log, white } = dragonChangedToWhite();
    rule(log, { ...decidedBuild, text: 'slim' });
    ScribeLogCore.rule(log, ScribeReplay.run(log, storyOrder), {
      type: ScribeLogCore.Ruling.EditFact,
      fact: white.id,
      text: silverScales,
      expected: ScribeLogCore.editExpected(white),
    });
    let state = ScribeReplay.run(log, storyOrder);
    state = rule(log, { ...buildPin, ...ScribeCategory.scope(factNamed(state, silverScales)), text: silverScales });
    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [silverScales]: InForce,
      slim: InForce,
    });
    assert.equal(state.facts.filter((fact) => fact.text === silverScales).length, 1);
    assert.equal(factNamed(state, silverScales).pinned, true);

    state = rule(log, { ...decidedBuild, text: 'stocky' });
    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [silverScales]: InForce,
      slim: Reported,
      stocky: InForce,
    });
  });

  it('leaves a story build of another form alone when a ruled replacement stands without a card value', () => {
    const { log, white } = dragonChangedToWhite();
    addStoryFact(log, { category: 'build', text: 'she is slim' });
    ScribeLogCore.rule(log, ScribeReplay.run(log, storyOrder), {
      type: ScribeLogCore.Ruling.EditFact,
      fact: white.id,
      text: silverScales,
      expected: ScribeLogCore.editExpected(white),
    });
    let state = ScribeReplay.run(log, storyOrder);
    state = rule(log, { ...buildPin, ...ScribeCategory.scope(factNamed(state, silverScales)), text: silverScales });

    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [silverScales]: InForce,
      'she is slim': InForce,
    });
    assert.equal(state.facts.filter((fact) => fact.text === silverScales).length, 1);
    assert.equal(factNamed(state, silverScales).pinned, true);
  });

  it('keeps a build rewritten from an Ended, a Replaced or a split-away build in the form of the old build', () => {
    const ended = buildCastLog().log;
    addStoryFact(ended, { category: 'build', text: dragonScales });
    const dragon = factNamed(ScribeReplay.run(ended, storyOrder), dragonScales);
    addStoryFact(ended, { type: ScribeAnswer.Type.End, fact: dragon.id, reason: 'shed' });
    rule(ended, { ...decidedBuild, text: 'slim' });
    assert.deepEqual(statusesIn(storyRewrite(ended, ScribeAnswer.Type.Change, dragon, whiteScales), 'build'), {
      [dragonScales]: ScribeReplay.Status.Ended,
      [whiteScales]: InForce,
      slim: InForce,
    });

    const { log } = dragonChangedToWhite();
    rule(log, { ...decidedBuild, text: 'slim' });
    const replaced = factNamed(ScribeReplay.run(log, storyOrder), dragonScales);
    assert.deepEqual(statusesIn(storyRewrite(log, ScribeAnswer.Type.Refine, replaced, 'covered in glossy scales'), 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [whiteScales]: InForce,
      'covered in glossy scales': InForce,
      slim: InForce,
    });

    const moved = buildCastLog().log;
    addStoryFact(moved, { category: 'build', text: dragonScales });
    const original = factNamed(ScribeReplay.run(moved, storyOrder), dragonScales);
    rule(moved, {
      type: ScribeLogCore.Ruling.Split,
      subject: 'S1',
      label: 'Ilse Shade',
      kind: ScribeCategory.SubjectKinds.Character,
      facts: [original.id],
    });
    rule(moved, { ...decidedBuild, subject: 'S3', text: 'slim' });
    const movedState = storyRewrite(moved, ScribeAnswer.Type.Change, original, whiteScales);
    assert.deepEqual(
      Object.fromEntries(movedState.facts.filter((fact) => fact.subject === 'S3').map((fact) => [fact.text, fact.status])),
      { [dragonScales]: ScribeReplay.Status.Replaced, [whiteScales]: InForce, slim: InForce },
    );
  });

  it('follows inherited forms through a chain of model Changes', () => {
    const { log, white } = dragonChangedToWhite();
    rule(log, { ...decidedBuild, text: 'slim' });
    const state = storyRewrite(log, ScribeAnswer.Type.Change, white, 'covered in grey scales');

    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [whiteScales]: ScribeReplay.Status.Replaced,
      'covered in grey scales': InForce,
      slim: InForce,
    });
  });

  it('does not let a removed build of the card form narrow a slot for a Pin of another form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'slim' });
    addStoryFact(log, { category: 'build', text: 'In human form she is pale' });
    let state = rule(log, { ...decidedBuild, text: 'tall; slim' });
    rule(log, { type: ScribeLogCore.Ruling.RemoveFact, fact: factNamed(state, 'slim').id });
    state = rule(log, { ...buildPin, text: dragonScales });

    assert.deepEqual(statusesIn(state, 'build'), {
      slim: Removed,
      'In human form she is pale': ScribeReplay.Status.Disputed,
      'tall; slim': InForce,
      [dragonScales]: InForce,
    });
  });

  /**
   * @param {object} state
   * @param {string} subject
   * @param {string} category
   * @returns {Record<string, string>}
   */
  const statusesOf = (state, subject, category) => {
    return Object.fromEntries(
      state.facts.filter((fact) => fact.subject === subject && fact.category === category).map((fact) => [fact.text, fact.status]),
    );
  };

  /**
   * @param {object} log
   * @param {string} id
   * @returns {void}
   * @throws {Error}
   */
  const splitAway = (log, id) => {
    rule(log, {
      type: ScribeLogCore.Ruling.Split,
      subject: 'S1',
      label: 'Ilse Shade',
      kind: ScribeCategory.SubjectKinds.Character,
      facts: [id],
    });
  };

  it('lets a Pin act on its own subject when its winner was split away beside a later card value', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    rule(log, { ...decidedHair, text: 'red' });
    splitAway(log, factNamed(ScribeReplay.run(log, storyOrder), 'black').id);
    const state = ScribeReplay.run(log, storyOrder);

    assert.deepEqual(statusesOf(state, 'S1', 'hair'), { red: InForce, black: Reported });
    assert.deepEqual(statusesOf(state, 'S3', 'hair'), { black: InForce });
  });

  it('files the copy of a confirming Pin on its own subject when the confirmed card fact was split away', () => {
    const { log } = buildCastLog();
    let state = rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...hairPin, text: 'red' });
    splitAway(log, factNamed(state, 'red').id);
    state = ScribeReplay.run(log, storyOrder);

    assert.deepEqual(statusesOf(state, 'S1', 'hair'), { red: InForce });
    assert.equal(state.facts.find((fact) => fact.subject === 'S1' && fact.category === 'hair').pinned, true);
    assert.deepEqual(statusesOf(state, 'S3', 'hair'), { red: InForce });
  });

  it('keeps the copy of a Pin on its own subject and decides the split-away subject by its own card value', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    splitAway(log, factNamed(ScribeReplay.run(log, storyOrder), 'black').id);
    const state = rule(log, { ...decidedHair, subject: 'S3', text: 'grey' });

    assert.deepEqual(statusesOf(state, 'S1', 'hair'), { black: InForce });
    assert.equal(state.facts.find((fact) => fact.subject === 'S1' && fact.category === 'hair').pinned, true);
    assert.deepEqual(statusesOf(state, 'S3', 'hair'), { black: Reported, grey: InForce });
  });

  it('keeps a Pin on a refined winner as the candidate in the refined fact form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'covered in black scales' });
    const first = factNamed(ScribeReplay.run(log, storyOrder), 'covered in black scales');
    rule(log, { ...buildPin, text: 'covered in black scales' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Refine,
      fact: first.id,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'build',
      text: dragonScales,
    });
    const state = rule(log, { ...decidedBuild, text: 'slim' });

    assert.deepEqual(statusesIn(state, 'build'), {
      'covered in black scales': ScribeReplay.Status.Replaced,
      [dragonScales]: InForce,
      slim: InForce,
    });
    assert.equal(factNamed(state, dragonScales).pinned, true);
    assert.equal(state.facts.filter((fact) => fact.category === 'build').length, 3);
  });

  it('keeps a refined winner of a Pin and the card hair both in force when the refinement names an attribute', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black' });
    const first = factNamed(ScribeReplay.run(log, storyOrder), 'black');
    rule(log, { ...hairPin, text: 'black' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Refine,
      fact: first.id,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'jet black',
      evidence: { messageId: 'msg-1', attribute: 'hair color' },
    });
    const state = rule(log, { ...decidedHair, text: 'red' });

    assert.deepEqual(statusesIn(state, 'hair'), { black: ScribeReplay.Status.Replaced, 'jet black': InForce, red: InForce });
    assert.equal(state.facts.filter((fact) => fact.category === 'hair').length, 3);
  });

  it('reuses a Reported form-wise build for a confirming Pin that has no winner, in that build form', () => {
    const { log, white } = dragonChangedToWhite();
    addStoryFact(log, { category: 'build', text: 'In dragon form she is 20 ft long' });
    rule(log, { ...decidedBuild, text: 'slim' });
    const line = factNamed(ScribeReplay.run(log, storyOrder), 'In dragon form she is 20 ft long');
    ScribeLogCore.rule(log, ScribeReplay.run(log, storyOrder), {
      type: ScribeLogCore.Ruling.EditFact,
      fact: line.id,
      text: 'In dragon form she is 25 ft long',
      expected: ScribeLogCore.editExpected(line),
    });
    let state = ScribeReplay.run(log, storyOrder);
    assert.equal(factNamed(state, whiteScales).status, Reported);
    state = rule(log, { ...buildPin, ...ScribeCategory.scope(white), text: whiteScales, hidden: white.hidden });

    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [whiteScales]: InForce,
      'In dragon form she is 25 ft long': Reported,
      slim: InForce,
    });
    assert.equal(state.facts.filter((fact) => fact.text === whiteScales).length, 1);
    assert.equal(factNamed(state, whiteScales).pinned, true);
  });

  it('keeps the form of a build through a ruled replacement edit and lets a later edit that names a form win', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    rule(log, { ...decidedBuild, text: 'slim' });
    const story = factNamed(ScribeReplay.run(log, storyOrder), dragonScales);
    ScribeLogCore.rule(log, ScribeReplay.run(log, storyOrder), {
      type: ScribeLogCore.Ruling.EditFact,
      fact: story.id,
      text: 'covered in obsidian scales',
      expected: ScribeLogCore.editExpected(story),
    });
    let state = ScribeReplay.run(log, storyOrder);
    const edited = factNamed(state, 'covered in obsidian scales');
    state = rule(log, { ...buildPin, ...ScribeCategory.scope(edited), text: 'covered in obsidian scales' });
    assert.deepEqual(statusesIn(state, 'build'), { 'covered in obsidian scales': InForce, slim: InForce });
    assert.equal(state.facts.filter((fact) => fact.text === 'covered in obsidian scales').length, 1);
    assert.equal(factNamed(state, 'covered in obsidian scales').pinned, true);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: story.id,
      text: 'In human form she is slim',
      expected: ScribeLogCore.editExpected(factNamed(state, 'covered in obsidian scales')),
    });
    state = ScribeReplay.run(log, storyOrder);
    assert.equal(factNamed(state, 'In human form she is slim').status, InForce);
    assert.equal(factNamed(state, 'slim').status, InForce);
  });

  /**
   * @param {object} log
   * @param {string} id
   * @param {string} text
   * @returns {void}
   * @throws {Error}
   */
  const editFact = (log, id, text) => {
    const current = ScribeReplay.run(log, storyOrder);
    ScribeLogCore.rule(log, current, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: id,
      text,
      expected: ScribeLogCore.editExpected(current.facts.find((fact) => fact.id === id)),
    });
  };

  it('keeps the form a build had before each edit through a chain of edits', () => {
    const named = buildCastLog().log;
    addStoryFact(named, { category: 'build', text: dragonScales });
    const story = factNamed(ScribeReplay.run(named, storyOrder), dragonScales);
    for (const text of ['In human form she is slim', 'slim', 'lean']) {
      editFact(named, story.id, text);
    }
    const state = rule(named, { ...decidedBuild, text: 'In dragon form she is winged' });
    assert.deepEqual(statusesIn(state, 'build'), { lean: InForce, 'In dragon form she is winged': InForce });

    const { log, white } = dragonChangedToWhite();
    for (const text of ['In human form she is slim', 'slim']) {
      editFact(log, white.id, text);
    }
    assert.deepEqual(
      statusesIn(rule(log, { ...decidedBuild, text: 'In dragon form she is winged' }), 'build'),
      { [dragonScales]: ScribeReplay.Status.Replaced, slim: InForce, 'In dragon form she is winged': InForce },
    );
  });

  it('falls back to the field of the own text of a Pin with no winner when its value sits in two forms', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'covered in black scales' });
    addStoryFact(log, { category: 'build', text: dragonScales });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Change,
      fact: factNamed(ScribeReplay.run(log, storyOrder), dragonScales).id,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'build',
      text: 'covered in black scales',
    });
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });
    const state = rule(log, { ...buildPin, text: 'covered in black scales' });

    assert.deepEqual(
      state.facts.filter((fact) => fact.text === 'covered in black scales').map((fact) => [fact.status, fact.pinned]),
      [[InForce, true], [Reported, false]],
    );
    assert.equal(factNamed(state, 'slim').status, Reported);
    assert.equal(factNamed(state, 'In dragon form she is winged').status, InForce);
  });

  it('lets a Pin compete with decided values of every attribute in its slot, and a Pin ignore the attribute name', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'grey' });
    rule(log, { ...hairPin, text: 'red' });
    addStoryFact(log, { category: 'hair', text: 'black', evidence: { messageId: 'msg-1', attribute: 'hair color' } });
    const state = rule(log, { ...hairPin, text: 'black' });

    assert.deepEqual(statusesIn(state, 'hair'), { grey: Reported, red: Reported, black: InForce });
    assert.equal(factNamed(state, 'black').pinned, true);
    assert.equal(state.facts.filter((fact) => fact.text === 'black').length, 1);
  });

  it('orders a Pin against an edited story fact of another attribute by their log entries', () => {
    /**
     * @param {boolean} pinFirst
     * @returns {object}
     * @throws {Error}
     */
    const edited = (pinFirst) => {
      const { log } = buildCastLog();
      addStoryFact(log, { category: 'hair', text: 'black', evidence: { messageId: 'msg-1', attribute: 'hair color' } });
      /**
       * @returns {void}
       * @throws {Error}
       */
      const edit = () => {
        const current = ScribeReplay.run(log, storyOrder);
        const story = current.facts.find((fact) => fact.category === 'hair' && fact.made === false);
        ScribeLogCore.rule(log, current, {
          type: ScribeLogCore.Ruling.EditFact,
          fact: story.id,
          text: 'brown',
          expected: ScribeLogCore.editExpected(story),
        });
      };
      if (pinFirst) {
        rule(log, { ...hairPin, text: 'red' });
        edit();
      } else {
        edit();
        rule(log, { ...hairPin, text: 'red' });
      }
      return ScribeReplay.run(log, storyOrder);
    };

    const newerPin = edited(false);
    assert.deepEqual(statusesIn(newerPin, 'hair'), { brown: Reported, red: InForce });
    assert.equal(factNamed(newerPin, 'red').pinned, true);
    assert.deepEqual(statusesIn(edited(true), 'hair'), { brown: InForce, red: Reported });
  });

  it('copies the value of a Pin when an Ended or Replaced fact holds it and a decided value is in the field', () => {
    const ended = buildCastLog().log;
    addStoryFact(ended, { category: 'hair', text: 'blonde' });
    rule(ended, { ...decidedHair, text: 'red' });
    addStoryFact(ended, { type: ScribeAnswer.Type.End, fact: factNamed(ScribeReplay.run(ended, storyOrder), 'blonde').id, reason: 'dyed' });
    assert.deepEqual(hairIn(rule(ended, { ...hairPin, text: 'blonde' })), [
      ['red', Reported],
      ['blonde', ScribeReplay.Status.Ended],
      ['blonde', InForce],
    ]);

    const replaced = buildCastLog().log;
    addStoryFact(replaced, { category: 'hair', text: 'blonde' });
    rule(replaced, { ...decidedHair, text: 'red' });
    addStoryFact(replaced, {
      type: ScribeAnswer.Type.Change,
      fact: factNamed(ScribeReplay.run(replaced, storyOrder), 'blonde').id,
      becomes: ScribeLogCore.nextFactId(replaced),
      category: 'hair',
      text: 'platinum',
    });
    const state = rule(replaced, { ...hairPin, text: 'blonde' });
    assert.deepEqual(hairIn(state), [
      ['red', Reported],
      ['blonde', ScribeReplay.Status.Replaced],
      ['platinum', Reported],
      ['blonde', InForce],
    ]);
    assert.equal(state.facts.at(-1).pinned, true);
  });

  it('keeps the older Pin copy of a field without a decided value readable beside a card build of another form', () => {
    const copies = buildCastLog().log;
    rule(copies, { ...decidedBuild, text: 'slim' });
    rule(copies, { ...buildPin, text: dragonScales });
    assert.deepEqual(statusesIn(rule(copies, { ...buildPin, text: 'In dragon form she is covered in red scales' }), 'build'), {
      slim: InForce,
      [dragonScales]: Reported,
      'In dragon form she is covered in red scales': InForce,
    });

    const story = buildCastLog().log;
    addStoryFact(story, { category: 'build', text: dragonScales });
    rule(story, { ...decidedBuild, text: 'slim' });
    rule(story, { ...buildPin, text: dragonScales });
    assert.deepEqual(statusesIn(rule(story, { ...buildPin, text: 'In dragon form she is covered in red scales' }), 'build'), {
      slim: InForce,
      [dragonScales]: ScribeReplay.Status.Disputed,
      'In dragon form she is covered in red scales': InForce,
    });
  });

  /**
   * @param {object} log
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  const idOf = (log, text) => ScribeReplay.run(log, storyOrder).facts.filter((fact) => fact.text === text).at(-1).id;

  /**
   * @param {object} log
   * @param {string} id
   * @param {string} replacement
   * @returns {object}
   * @throws {Error}
   */
  const pedantOn = (log, id, replacement) => {
    const turns = [{ id: 'msg-1', seq: 1 }];
    const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const state = ScribeReplay.run(log, order, null, new Map(), null, null, []);
    const fact = state.facts.find((item) => item.id === id);
    const finding = {
      id: 'P1',
      status: FindingStatus.Open,
      kind: FindingKind.Contradiction,
      subjectId: fact.subject,
      subjectName: 'Ilse',
      speakerCharacterId: null,
      factId: id,
      category: fact.category,
      bookText: fact.text,
      summary: 'x',
      quote: replacement,
    };
    const store = {
      /**
       * @returns {{items: object[], nextCursor: null}}
       */
      listFindings: () => ({ items: [finding], nextCursor: null }),
      /**
       * @returns {void}
       */
      saveScribeBook: () => {},
      /**
       * @param {string} campaignId
       * @param {string} findingId
       * @param {string} resolved
       * @returns {object}
       */
      resolveFinding: (campaignId, findingId, resolved) => ({ ...finding, status: resolved }),
    };
    const scribeService = {
      /**
       * @returns {object}
       */
      loadState: () => ({ log, turns, messages: [], lastTurnSeq: 1, dirty: false, state }),
    };
    new PedantService({ store, scribeService }).resolveFinding({
      campaignId: 'C1',
      findingId: 'P1',
      action: FindingStatus.Ruled,
      replacementText: replacement,
    });
    return ScribeReplay.run(log, storyOrder);
  };

  /**
   * @param {object} log
   * @param {string} named
   * @returns {void}
   * @throws {Error}
   */
  const refineToOtherSubject = (log, named) => {
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['msg-1'],
      operations: [
        {
          type: ScribeAnswer.Type.Refine,
          fact: named,
          becomes: ScribeLogCore.nextFactId(log),
          subject: 'S2',
          label: 'Garrick Fenn',
          changedSubject: true,
          category: 'hair',
          text: 'jet black',
          target: null,
          targetText: null,
          other: null,
          cite: 'msg-1',
          position: 1,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    log.read['msg-1'] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;
  };

  /**
   * @param {object} state
   * @param {string} subject
   * @param {string} category
   * @returns {Array<[string, string, boolean, boolean]>}
   */
  const detailsOf = (state, subject, category) => {
    return state.facts
      .filter((fact) => fact.subject === subject && fact.category === category)
      .map((fact) => [fact.text, fact.status, fact.pinned, fact.made]);
  };

  it('matches a held fact in the subject of its standing fact when a refinement moved it to another subject', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    addStoryFact(log, { category: 'hair', text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    refineToOtherSubject(log, idOf(log, 'black'));
    assert.deepEqual(detailsOf(ScribeReplay.run(log, storyOrder), 'S1', 'hair'), [
      ['red', Reported, false, false],
      ['black', ScribeReplay.Status.Replaced, false, false],
      ['black', InForce, true, true],
    ]);
    assert.deepEqual(detailsOf(ScribeReplay.run(log, storyOrder), 'S2', 'hair'), [['jet black', InForce, false, false]]);

    const state = rule(log, { ...decidedHair, subject: 'S2', text: 'grey' });
    assert.deepEqual(detailsOf(state, 'S2', 'hair'), [['grey', InForce, false, false], ['jet black', Reported, false, false]]);
    assert.equal(detailsOf(state, 'S1', 'hair').at(-1)[1], InForce);
  });

  it('matches a held fact in the subject of its standing fact when nothing is decided on the first subject', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'hair', text: 'black' });
    rule(log, { ...hairPin, text: 'black' });
    refineToOtherSubject(log, idOf(log, 'black'));
    const state = rule(log, { ...decidedHair, subject: 'S2', text: 'grey' });

    assert.deepEqual(detailsOf(state, 'S1', 'hair'), [
      ['black', ScribeReplay.Status.Replaced, false, false],
      ['black', InForce, true, true],
    ]);
    assert.deepEqual(detailsOf(state, 'S2', 'hair'), [['grey', InForce, false, false], ['jet black', Reported, false, false]]);
  });

  it('files the Pin of a ruled replacement that names a form in that form, whatever the old fact form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    for (const text of ['slim', 'In dragon form she is winged', 'In human form she is stocky']) {
      rule(log, { ...decidedBuild, text });
    }
    const state = pedantOn(log, idOf(log, dragonScales), 'In human form she is lean');

    assert.deepEqual(statusesIn(state, 'build'), {
      slim: InForce,
      'In dragon form she is winged': InForce,
      'In human form she is stocky': Reported,
      [dragonScales]: Reported,
      'In human form she is lean': InForce,
    });
    assert.equal(factNamed(state, 'In human form she is lean').pinned, true);
  });

  /**
   * @param {string} replacement
   * @returns {object}
   * @throws {Error}
   */
  const replacedOlderCopy = (replacement) => {
    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...buildPin, text: dragonScales });
    const copy = idOf(log, dragonScales);
    rule(log, { ...buildPin, text: 'In dragon form she is covered in red scales' });
    return pedantOn(log, copy, replacement);
  };

  it('lets the form-keeping replacement Pin of a Reported copy compete with the other Pins of its form', () => {
    for (const replacement of ['covered in obsidian scales', 'In dragon form she is covered in obsidian scales']) {
      const state = replacedOlderCopy(replacement);
      assert.deepEqual(statusesIn(state, 'build'), {
        slim: InForce,
        [dragonScales]: Reported,
        'In dragon form she is covered in red scales': Reported,
        [replacement]: InForce,
      });
      assert.equal(factNamed(state, replacement).pinned, true);
    }

    const { log } = buildCastLog();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...buildPin, text: dragonScales });
    rule(log, { ...buildPin, text: 'In dragon form she is covered in red scales' });
    const control = rule(log, { ...buildPin, text: 'In dragon form she is covered in obsidian scales' });
    assert.deepEqual(
      statusesIn(control, 'build'),
      statusesIn(replacedOlderCopy('In dragon form she is covered in obsidian scales'), 'build'),
    );
  });

  it('places the made copy of a Pin, its edit and the Pins that confirm or replace it in the form of that Pin', () => {
    const obsidian = 'covered in obsidian scales';
    /**
     * @param {object} state
     * @returns {number}
     */
    const count = (state) => state.facts.filter((fact) => fact.text === obsidian).length;
    for (const [card, expected] of [
      ['slim', { slim: InForce, [obsidian]: InForce }],
      ['In dragon form she is winged', { 'In dragon form she is winged': Reported, [obsidian]: InForce }],
    ]) {
      const { log } = buildCastLog();
      rule(log, { ...decidedBuild, text: card });
      rule(log, { ...buildPin, text: dragonScales });
      const replaced = pedantOn(log, idOf(log, dragonScales), obsidian);
      assert.deepEqual(statusesIn(replaced, 'build'), expected, card);
      assert.equal(count(replaced), 1, card);
      assert.equal(factNamed(replaced, obsidian).pinned, true, card);
    }

    const edited = buildCastLog().log;
    rule(edited, { ...decidedBuild, text: 'slim' });
    rule(edited, { ...buildPin, text: dragonScales });
    editFact(edited, idOf(edited, dragonScales), obsidian);
    assert.deepEqual(statusesIn(ScribeReplay.run(edited, storyOrder), 'build'), { slim: InForce, [obsidian]: InForce });
    const confirmed = pedantOn(edited, idOf(edited, obsidian), obsidian);
    assert.deepEqual(statusesIn(confirmed, 'build'), { slim: InForce, [obsidian]: InForce });
    assert.equal(count(confirmed), 1);
    assert.equal(factNamed(confirmed, obsidian).pinned, true);

    const later = buildCastLog().log;
    rule(later, { ...buildPin, text: dragonScales });
    editFact(later, idOf(later, dragonScales), obsidian);
    assert.deepEqual(statusesIn(rule(later, { ...decidedBuild, text: 'slim' }), 'build'), { slim: InForce, [obsidian]: InForce });
  });

  it('places the made copy of a hair Pin replaced by the Pedant as the newest decision with one value', () => {
    const { log } = buildCastLog();
    rule(log, { ...decidedHair, text: 'red' });
    rule(log, { ...hairPin, text: 'black' });
    const state = pedantOn(log, idOf(log, 'black'), 'auburn');

    assert.deepEqual(detailsOf(state, 'S1', 'hair'), [['red', Reported, false, false], ['auburn', InForce, true, true]]);
  });

  it('reports the edited made copy of a Pin that a later card build of the edited form beats', () => {
    const { log } = buildCastLog();
    rule(log, { ...buildPin, text: 'In human form she is lean' });
    editFact(log, idOf(log, 'In human form she is lean'), dragonScales);
    const state = rule(log, { ...decidedBuild, text: dragonScales });

    assert.deepEqual(
      state.facts.filter((fact) => fact.text === dragonScales).map((fact) => [fact.made, fact.status]),
      [[false, InForce], [true, Reported]],
    );
  });

  it('decides an edit that names another form than the scope it carries by the form the edited text names', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'In dragon form she is 20 ft long' });
    rule(log, { ...decidedBuild, text: 'slim' });
    editFact(log, idOf(log, 'In dragon form she is 20 ft long'), 'In human form she is lean');
    const state = rule(log, { ...decidedBuild, text: 'In human form she is stocky' });

    assert.deepEqual(statusesIn(state, 'build'), {
      slim: InForce,
      'In human form she is lean': Reported,
      'In human form she is stocky': InForce,
    });
  });

  it('follows only the edits that replay when it keeps the form of an edit chain', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    const story = idOf(log, dragonScales);
    editFact(log, story, 'In human form she is slim');
    const first = log.entries.at(-1).sequence;
    editFact(log, story, 'slim');
    ScribeLogCore.revoke(log, first);
    const state = rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });

    assert.deepEqual(statusesIn(state, 'build'), { slim: Reported, 'In dragon form she is winged': InForce });
  });

  it('takes the first matching fact of a no-winner Pin only when all matches share one form', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Change,
      fact: idOf(log, dragonScales),
      becomes: ScribeLogCore.nextFactId(log),
      category: 'build',
      text: 'covered in black scales',
    });
    addStoryFact(log, { category: 'build', text: 'covered in black scales' });
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });
    const state = rule(log, { ...buildPin, text: 'covered in black scales' });

    assert.deepEqual(
      state.facts.filter((fact) => fact.text === 'covered in black scales').map((fact) => [fact.status, fact.pinned]),
      [[Reported, false], [InForce, true]],
    );
    assert.equal(factNamed(state, 'In dragon form she is winged').status, InForce);
  });

  it('matches a no-winner Pin with the standing fact of a refined match, not with the refined fact', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: 'covered in black scales' });
    addStoryFact(log, {
      type: ScribeAnswer.Type.Refine,
      fact: idOf(log, 'covered in black scales'),
      becomes: ScribeLogCore.nextFactId(log),
      category: 'build',
      text: dragonScales,
    });
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });
    const state = rule(log, { ...buildPin, text: 'covered in black scales' });

    assert.equal(state.facts.filter((fact) => fact.made).length, 0);
    assert.equal(factNamed(state, dragonScales).status, InForce);
    assert.equal(factNamed(state, dragonScales).pinned, true);
    assert.equal(factNamed(state, 'In dragon form she is winged').status, Reported);
    assert.equal(factNamed(state, 'slim').status, InForce);
  });

  it('files the ruled replacement of an InForce and of a Disputed form-wise build without the old form keeping', () => {
    const { log } = buildCastLog();
    addStoryFact(log, { category: 'build', text: dragonScales });
    rule(log, { ...decidedBuild, text: 'slim' });
    const inForce = pedantOn(log, idOf(log, dragonScales), 'covered in obsidian scales');
    assert.deepEqual(statusesIn(inForce, 'build'), { slim: InForce, 'covered in obsidian scales': InForce });
    const kept = log.entries.at(-1).operations[0];
    assert.equal(Object.hasOwn(kept, 'form'), false);
    assert.equal(kept.winner !== null, true);

    const disputed = buildCastLog().log;
    rule(disputed, { ...decidedBuild, decided: undefined, text: dragonScales });
    rule(disputed, { ...decidedBuild, decided: undefined, text: 'In dragon form she is covered in red scales' });
    rule(disputed, { ...buildPin, text: 'In dragon form she is covered in red scales' });
    rule(disputed, { ...decidedBuild, text: 'slim' });
    assert.equal(factNamed(ScribeReplay.run(disputed, storyOrder), dragonScales).status, ScribeReplay.Status.Disputed);
    const state = pedantOn(disputed, idOf(disputed, dragonScales), 'covered in obsidian scales');
    assert.equal(factNamed(state, 'covered in obsidian scales').status, InForce);
    assert.equal(factNamed(state, 'slim').status, InForce);
  });

  it('files the same-text replacement of a Reported inherited build as a confirming Pin without a duplicate', () => {
    const { log, white } = dragonChangedToWhite();
    rule(log, { ...decidedBuild, text: 'slim' });
    rule(log, { ...decidedBuild, text: 'In dragon form she is winged' });
    const state = pedantOn(log, white.id, whiteScales);

    assert.equal(state.facts.filter((fact) => fact.text === whiteScales).length, 1);
    assert.deepEqual(statusesIn(state, 'build'), {
      [dragonScales]: ScribeReplay.Status.Replaced,
      [whiteScales]: InForce,
      slim: InForce,
      'In dragon form she is winged': Reported,
    });
    assert.equal(Object.hasOwn(log.entries.at(-1).operations[0], 'form'), false);
  });
});

describe('Card filing into the book', () => {
  /**
   * @returns {{store: SqliteStore, campaign: object, rowan: object, mara: object, campaignId: string, service: ScribeService, card: CharacterCard}}
   * @throws {Error}
   */
  const createCardWorld = () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    const service = new ScribeService({ store });
    const loaded = service.loadState(campaign.id);
    ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, { subjectId: 'S2', name: 'Mara' });
    store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(loaded.log), lastTurnSeq: 0 });
    return { store, campaign, rowan, mara, campaignId: campaign.id, service, card: CharacterCard.empty() };
  };

  /**
   * @param {{store: SqliteStore, campaign: object, rowan: object, mara: object, campaignId: string, service: ScribeService}} world
   * @param {ReadonlyArray<object>} operations
   * @returns {void}
   * @throws {Error}
   */
  const addStory = (world, operations) => {
    const sceneNumber = loadBook(world).turns.length + 1;
    const pair = world.store.commitTurnPair({
      campaignId: world.campaignId,
      userTurn: { mode: TurnMode.Normal, rawText: 'Go on.', sceneNumber, witnessIds: [world.rowan.id, world.mara.id] },
      userBeat: { speakerType: SpeakerType.Player, characterId: world.rowan.id, speakerName: world.rowan.name, text: 'Go on.' },
      assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara waits.', sceneNumber, witnessIds: [world.rowan.id, world.mara.id] },
      assistantBeats: [
        { speakerType: SpeakerType.Character, characterId: world.mara.id, speakerName: world.mara.name, text: 'Mara waits.' },
      ],
      nextSceneState: { ...world.campaign.sceneState, sceneNumber },
    });
    changeBook(world, ({ log }) => {
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Update,
        origin: ScribeLogCore.Origin.Story,
        messageIds: [pair.assistantTurn.id],
        operations: operations.map((operation) => ({
          subject: 'S2',
          label: 'Mara',
          target: null,
          targetText: null,
          other: null,
          hidden: false,
          cite: pair.assistantTurn.id,
          position: pair.assistantTurn.seq,
          ...(operation.type === ScribeAnswer.Type.Refine
            ? { becomes: ScribeLogCore.nextFactId(log) }
            : { fact: ScribeLogCore.nextFactId(log) }),
          ...operation,
        })),
        withdrawn: false,
      });
      log.read[pair.assistantTurn.id] = log.nextSequence;
      log.nextSequence += 1;
      log.revision += 1;
    });
  };

  /**
   * @param {{service: ScribeService, campaignId: string, card: CharacterCard}} world
   * @param {Record<string, unknown>} fields
   * @returns {CharacterCard}
   * @throws {Error}
   */
  const saveCard = (world, fields) => {
    const after = CharacterCard.fromObject({ ...world.card.toObject(), ...fields });
    world.card = world.service.fileCardAppearance({
      campaignId: world.campaignId,
      subjectId: 'S2',
      before: world.card,
      after,
    });
    return world.card;
  };

  /**
   * @param {{service: ScribeService, campaignId: string}} world
   * @returns {object}
   * @throws {Error}
   */
  const loadBook = (world) => world.service.loadState(world.campaignId);

  /**
   * @param {{service: ScribeService, store: SqliteStore, campaignId: string}} world
   * @param {(loaded: object) => void} change
   * @returns {void}
   * @throws {Error}
   */
  const changeBook = (world, change) => {
    const loaded = loadBook(world);
    change(loaded);
    world.store.saveScribeBook(world.campaignId, { bookJson: JSON.stringify(loaded.log), lastTurnSeq: 0 });
  };

  /**
   * @param {{service: ScribeService, store: SqliteStore, campaignId: string}} world
   * @param {Record<string, unknown>} fields
   * @returns {void}
   * @throws {Error}
   */
  const addOperatorFact = (world, fields) => {
    changeBook(world, ({ log, state }) => {
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: 'S2',
        target: null,
        hidden: false,
        cite: null,
        position: 0,
        ...fields,
      });
    });
  };

  /**
   * @param {object} state
   * @param {string} category
   * @returns {Array<[string, string]>}
   */
  const factsIn = (state, category) => {
    return state.facts
      .filter((fact) => fact.subject === 'S2' && fact.category === category)
      .map((fact) => [fact.text, fact.status]);
  };

  /**
   * @param {object} log
   * @param {string} type
   * @returns {Array<object>}
   */
  const operationsOf = (log, type) => log.entries.flatMap((entry) => entry.operations).filter((op) => op.type === type);

  const { InForce, Reported, Removed } = ScribeReplay.Status;
  const fullCard = Object.freeze({
    age: '29',
    hair: 'red',
    eyes: 'green',
    height: "5'6",
    body: 'slim',
    face: 'freckled',
    features: 'a scar',
  });

  it('files the seven appearance values as six facts, combines build, and decides only the fixed ones', () => {
    const world = createCardWorld();
    const card = saveCard(world, fullCard);
    const { state, log } = loadBook(world);

    assert.deepEqual(
      state.facts.filter((fact) => fact.subject === 'S2').map((fact) => [fact.category, fact.text, fact.status]),
      [
        ['age', '29', InForce],
        ['hair', 'red', InForce],
        ['eyes', 'green', InForce],
        ['build', "5'6; slim", InForce],
        ['appearance', 'freckled', InForce],
        ['feature', 'a scar', InForce],
      ],
    );
    const added = operationsOf(log, ScribeLogCore.Ruling.AddFact);
    assert.deepEqual(
      added.map((op) => [op.category, op.decided === true, op.position, op.cite, op.hidden, op.target]),
      [
        ['age', true, 0, null, false, null],
        ['hair', true, 0, null, false, null],
        ['eyes', true, 0, null, false, null],
        ['build', true, 0, null, false, null],
        ['appearance', false, 0, null, false, null],
        ['feature', false, 0, null, false, null],
      ],
    );
    assert.deepEqual(card.filedFactIds, {
      face: added.find((op) => op.category === 'appearance').fact,
      features: added.find((op) => op.category === 'feature').fact,
    });
    assert.deepEqual(world.service.bookAppearance({ state, subjectId: 'S2' }), {
      age: '29',
      hair: 'red',
      eyes: 'green',
      build: "5'6; slim",
      face: 'freckled',
      features: 'a scar',
    });
  });

  it('puts the card hair in force over an undecided operator hair and reports the old value', () => {
    const world = createCardWorld();
    addOperatorFact(world, { category: 'hair', text: 'brown' });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['brown', InForce]]);

    saveCard(world, { hair: 'red' });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['brown', Reported], ['red', InForce]]);
  });

  it('files only the changed field on a second save and reports the first card value', () => {
    const world = createCardWorld();
    saveCard(world, fullCard);
    const before = loadBook(world);
    const idsBefore = before.state.facts.map((fact) => fact.id);

    saveCard(world, { hair: 'black' });
    const after = loadBook(world);
    const added = operationsOf(after.log, ScribeLogCore.Ruling.AddFact);
    assert.equal(added.length, 7);
    assert.equal(added.at(-1).category, 'hair');
    assert.equal(after.log.revision, before.log.revision + 1);
    assert.deepEqual(factsIn(after.state, 'hair'), [['red', Reported], ['black', InForce]]);
    assert.deepEqual(after.state.facts.slice(0, idsBefore.length).map((fact) => fact.id), idsBefore);
    for (const category of ['age', 'eyes', 'build', 'appearance', 'feature']) {
      assert.equal(factsIn(after.state, category).length, 1, category);
    }
  });

  it('files nothing when no appearance field changed, whitespace differences and other card fields included', () => {
    const world = createCardWorld();
    saveCard(world, { hair: 'red' });
    const revision = loadBook(world).log.revision;

    saveCard(world, { hair: 'red' });
    saveCard(world, { hair: '  red ' });
    saveCard(world, { traits: 'bold', personalitySummary: 'Quick.' });
    assert.equal(loadBook(world).log.revision, revision);
    assert.equal(operationsOf(loadBook(world).log, ScribeLogCore.Ruling.AddFact).length, 1);
  });

  it('lets a later card save win over an operator edit of the card value, and an earlier edit lose to the card', () => {
    const world = createCardWorld();
    addOperatorFact(world, { category: 'hair', text: 'brown' });
    changeBook(world, ({ log, state }) => {
      const fact = state.facts.find((item) => item.text === 'brown');
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.EditFact,
        fact: fact.id,
        text: 'chestnut',
        expected: ScribeLogCore.editExpected(fact),
      });
    });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['chestnut', InForce]]);

    saveCard(world, { hair: 'red' });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['chestnut', Reported], ['red', InForce]]);

    changeBook(world, ({ log, state }) => {
      const fact = state.facts.find((item) => item.text === 'red');
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.EditFact,
        fact: fact.id,
        text: 'auburn',
        expected: ScribeLogCore.editExpected(fact),
      });
    });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['chestnut', Reported], ['auburn', InForce]]);

    saveCard(world, { hair: 'black' });
    assert.deepEqual(
      factsIn(loadBook(world).state, 'hair'),
      [['chestnut', Reported], ['auburn', Reported], ['black', InForce]],
    );
  });

  it('keeps the card value in force when a model-written Change of the hair comes from the story', () => {
    const world = createCardWorld();
    saveCard(world, { hair: 'red' });
    const { log, state } = loadBook(world);
    const card = state.facts.find((fact) => fact.text === 'red');
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['msg-1'],
      operations: [
        {
          type: ScribeAnswer.Type.Change,
          fact: card.id,
          becomes: ScribeLogCore.nextFactId(log),
          subject: 'S2',
          label: 'Mara',
          category: 'hair',
          target: null,
          targetText: null,
          other: null,
          text: 'blonde',
          cite: 'msg-1',
          position: 1,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    log.read['msg-1'] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;

    const replayed = ScribeReplay.run(log, [{ id: 'msg-1', position: 1 }]);
    assert.deepEqual(factsIn(replayed, 'hair'), [['red', InForce], ['blonde', Reported]]);
    assert.deepEqual(world.service.bookAppearance({ state: replayed, subjectId: 'S2' }), { hair: 'red' });
  });

  it('keeps exactly one card-filed feature when features change twice, and leaves other features alone', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    addOperatorFact(world, { category: 'feature', text: 'a tattoo' });
    saveCard(world, { features: 'a scar; a burn' });
    const second = world.card.filedFactIds.features;
    saveCard(world, { features: 'a burn' });

    const { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'feature'), [
      ['a scar', Removed],
      ['a tattoo', InForce],
      ['a scar; a burn', Removed],
      ['a burn', InForce],
    ]);
    assert.notEqual(world.card.filedFactIds.features, second);
    assert.equal(state.facts.find((fact) => fact.id === world.card.filedFactIds.features).text, 'a burn');
    assert.deepEqual(world.service.bookAppearance({ state, subjectId: 'S2' }), {
      features: 'a tattoo; a burn',
    });
  });

  it('files the new feature without an error when the remembered fact was removed in the Book tab', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    const removed = world.card.filedFactIds.features;
    changeBook(world, ({ log, state }) => {
      ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.RemoveFact, fact: removed });
    });
    const removals = operationsOf(loadBook(world).log, ScribeLogCore.Ruling.RemoveFact).length;

    saveCard(world, { features: 'a burn' });
    const { state, log } = loadBook(world);
    assert.deepEqual(factsIn(state, 'feature'), [['a scar', Removed], ['a burn', InForce]]);
    assert.equal(operationsOf(log, ScribeLogCore.Ruling.RemoveFact).length, removals);
    assert.notEqual(world.card.filedFactIds.features, removed);
    assert.equal(state.facts.find((fact) => fact.id === world.card.filedFactIds.features).text, 'a burn');
  });

  it('removes the remembered feature and its key when features is cleared, and drops a stale key too', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar', face: 'freckled' });
    assert.deepEqual(Object.keys(world.card.filedFactIds).sort(), ['face', 'features']);

    saveCard(world, { features: '' });
    const { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'feature'), [['a scar', Removed]]);
    assert.deepEqual(Object.keys(world.card.filedFactIds), ['face']);
    assert.equal(Object.hasOwn(world.service.bookAppearance({ state, subjectId: 'S2' }), 'features'), false);

    saveCard(world, { face: 'pale' });
    changeBook(world, ({ log, state: current }) => {
      ScribeLogCore.rule(log, current, { type: ScribeLogCore.Ruling.RemoveFact, fact: world.card.filedFactIds.face });
    });
    const revision = loadBook(world).log.revision;
    saveCard(world, { face: '' });
    assert.equal(loadBook(world).log.revision, revision);
    assert.deepEqual(world.card.filedFactIds, {});
  });

  it('files nothing and keeps the book hair when hair is cleared', () => {
    const world = createCardWorld();
    saveCard(world, { hair: 'red', age: '29' });
    const revision = loadBook(world).log.revision;

    saveCard(world, { hair: '' });
    const { state, log } = loadBook(world);
    assert.equal(log.revision, revision);
    assert.deepEqual(factsIn(state, 'hair'), [['red', InForce]]);
    assert.equal(world.card.hair, '');
  });

  it('files the height alone when body is empty, the body alone when height is empty, and nothing when both are empty', () => {
    const world = createCardWorld();
    saveCard(world, { height: "5'6" });
    assert.deepEqual(factsIn(loadBook(world).state, 'build'), [["5'6", InForce]]);

    saveCard(world, { height: '' });
    const revision = loadBook(world).log.revision;
    assert.deepEqual(factsIn(loadBook(world).state, 'build'), [["5'6", InForce]]);
    assert.equal(operationsOf(loadBook(world).log, ScribeLogCore.Ruling.AddFact).length, 1);

    saveCard(world, { body: 'slim' });
    assert.deepEqual(factsIn(loadBook(world).state, 'build'), [["5'6", Reported], ['slim', InForce]]);

    saveCard(world, { height: "5'7" });
    assert.deepEqual(
      factsIn(loadBook(world).state, 'build'),
      [["5'6", Reported], ['slim', Reported], ["5'7; slim", InForce]],
    );
    assert.equal(loadBook(world).log.revision, revision + 2);

    const empty = createCardWorld();
    saveCard(empty, { height: '  ', body: '' });
    assert.equal(operationsOf(loadBook(empty).log, ScribeLogCore.Ruling.AddFact).length, 0);
  });

  it('files a build from its worded parts only and files a bare unknown only when no part has words', () => {
    const { state } = loadBook(createCardWorld());
    for (const [height, body, expected] of [
      ['', '', null],
      ['  ', '\t', null],
      ['', '?', '?'],
      ['?', '?', '?'],
      ['..', '-', '?'],
      ['?', '  ', '?'],
      ['slim', '?', 'slim'],
      ['?', 'slim', 'slim'],
      ['  ', ' slim ', 'slim'],
      ['6 ft', 'slim', '6 ft; slim'],
      ['6 ft?', '?', '6 ft?'],
    ]) {
      const steps = CardFiling.operations({
        state,
        subjectId: 'S2',
        before: CharacterCard.empty(),
        after: CharacterCard.fromObject({ height, body }),
      });
      assert.deepEqual(steps.map((step) => step.operation.text), expected === null ? [] : [expected], `${height}|${body}`);
    }
  });

  it('saves a card with unknown build parts and files them without a bare unknown inside a build', () => {
    const world = createCardWorld();
    saveCard(world, { height: '?', body: '-' });
    assert.deepEqual(factsIn(loadBook(world).state, 'build'), [['?', InForce]]);

    saveCard(world, { body: 'slim' });
    saveCard(world, { height: "5'6\"", body: '?' });
    const { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'build'), [['?', Reported], ['slim', Reported], ["5'6\"", InForce]]);
    assert.equal(world.service.bookAppearance({ state, subjectId: 'S2' }).build, "5'6\"");
  });

  it('builds the filing steps as card-position, public, uncited operator facts with decided only on fixed slots', () => {
    const { state } = loadBook(createCardWorld());
    const steps = CardFiling.operations({
      state,
      subjectId: 'S2',
      before: CharacterCard.empty(),
      after: CharacterCard.fromObject({ hair: ' red ', face: 'pale', height: '6 ft' }),
    });
    const type = ScribeLogCore.Ruling.AddFact;
    assert.deepEqual(steps.map((step) => step.field), ['hair', 'build', 'face']);
    assert.deepEqual(steps.map((step) => step.operation), [
      { type, subject: 'S2', category: 'hair', target: null, text: 'red', hidden: false, cite: null, position: 0, decided: true },
      { type, subject: 'S2', category: 'build', target: null, text: '6 ft', hidden: false, cite: null, position: 0, decided: true },
      { type, subject: 'S2', category: 'appearance', target: null, text: 'pale', hidden: false, cite: null, position: 0 },
    ]);
    assert.deepEqual(CardFiling.changedFields(CharacterCard.empty(), CharacterCard.fromObject({ hair: ' ', eyes: 'x' })), ['eyes']);
  });

  it('refuses a save whose subject is unknown and leaves the stored book as it was', () => {
    const world = createCardWorld();
    const revision = loadBook(world).log.revision;
    assert.throws(
      () => world.service.fileCardAppearance({
        campaignId: world.campaignId,
        subjectId: 'S99',
        before: CharacterCard.empty(),
        after: CharacterCard.fromObject({ hair: 'red', eyes: 'green' }),
      }),
      /Reference/,
    );
    assert.equal(loadBook(world).log.revision, revision);
  });

  it('joins two in-force features with a semicolon and leaves out Reported values in bookAppearance', () => {
    const world = createCardWorld();
    addOperatorFact(world, { category: 'feature', text: 'a scar' });
    addOperatorFact(world, { category: 'feature', text: 'a tattoo' });
    addOperatorFact(world, { category: 'hair', text: 'red', decided: true });
    addOperatorFact(world, { category: 'hair', text: 'black', decided: true });
    const { state } = loadBook(world);

    assert.deepEqual(world.service.bookAppearance({ state, subjectId: 'S2' }), {
      hair: 'black',
      features: 'a scar; a tattoo',
    });
    assert.deepEqual(world.service.bookAppearance({ state, subjectId: 'S4' }), {});
  });

  /**
   * @param {{service: ScribeService, campaignId: string, card: CharacterCard}} world
   * @returns {Readonly<Record<string, string>>}
   * @throws {Error}
   */
  const hintsOf = (world) => {
    return world.service.bookHints({ state: loadBook(world).state, subjectId: 'S2', card: world.card });
  };

  it('gives no hint for a field whose book text is what the saved card files, whatever the unknown combination', () => {
    for (const [height, body] of [['?', 'slim'], ["5'6", '?'], ['?', '?'], ['', 'slim'], ["5'6", ''], ['-', '...'], ['  ', '?']]) {
      const world = createCardWorld();
      saveCard(world, { ...fullCard, height, body });
      assert.deepEqual(hintsOf(world), {}, `${height}|${body}`);
    }
    const world = createCardWorld();
    saveCard(world, { age: '-', hair: '?', eyes: '  green ', face: 'freckled', features: 'a scar; a burn' });
    assert.deepEqual(hintsOf(world), {});
  });

  it('hints the book text of every field the book holds differently from what the saved card files', () => {
    const world = createCardWorld();
    saveCard(world, { ...fullCard, eyes: '?' });
    addOperatorFact(world, { category: 'age', text: '30', decided: true });
    addOperatorFact(world, { category: 'hair', text: 'black', decided: true });
    addOperatorFact(world, { category: 'eyes', text: 'blue', decided: true });
    addOperatorFact(world, { category: 'build', text: 'stocky', decided: true });
    addOperatorFact(world, { category: 'appearance', text: 'a long nose' });
    addOperatorFact(world, { category: 'feature', text: 'a tattoo' });

    assert.deepEqual(hintsOf(world), {
      age: '30',
      hair: 'black',
      eyes: 'blue',
      build: 'stocky',
      face: 'freckled; a long nose',
      features: 'a scar; a tattoo',
    });
  });

  it('leaves out Reported book values and fields the book does not hold when it hints', () => {
    const world = createCardWorld();
    saveCard(world, { hair: 'red', height: 'tall' });
    addOperatorFact(world, { category: 'hair', text: 'black', decided: true });
    addOperatorFact(world, { category: 'hair', text: 'white', decided: true });

    assert.deepEqual(hintsOf(world), { hair: 'white' });
    assert.deepEqual(
      world.service.bookHints({
        state: loadBook(world).state,
        subjectId: 'S2',
        card: CharacterCard.fromObject({ ...world.card.toObject(), eyes: 'green', face: 'pale', age: '5' }),
      }),
      { hair: 'white' },
    );
    assert.deepEqual(
      world.service.bookHints({ state: loadBook(world).state, subjectId: 'S4', card: world.card }),
      {},
    );
  });

  it('puts the card build in force over imported builds even when a word like tall scopes them', () => {
    const world = createCardWorld();
    addOperatorFact(world, { category: 'build', text: 'slim and athletic' });
    addOperatorFact(world, { category: 'build', text: 'tall with curvy figure' });
    saveCard(world, { height: 'average height', body: 'stocky' });

    assert.deepEqual(factsIn(loadBook(world).state, 'build'), [
      ['slim and athletic', Reported],
      ['tall with curvy figure', Reported],
      ['average height; stocky', InForce],
    ]);
  });

  it('keeps only the newer card build in force when the second one contains tall or long', () => {
    const world = createCardWorld();
    saveCard(world, { height: "5'6\"", body: 'slim' });
    saveCard(world, { height: 'tall' });
    let { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'build'), [["5'6\"; slim", Reported], ['tall; slim', InForce]]);
    assert.equal(world.service.bookAppearance({ state, subjectId: 'S2' }).build, 'tall; slim');

    saveCard(world, { body: 'long-legged and lean' });
    ({ state } = loadBook(world));
    assert.deepEqual(factsIn(state, 'build').map(([, status]) => status), [Reported, Reported, InForce]);
    assert.equal(world.service.bookAppearance({ state, subjectId: 'S2' }).build, 'tall; long-legged and lean');
  });

  it('files an unknown card value as the unknown value and keeps it in force', () => {
    const world = createCardWorld();
    saveCard(world, { age: '-', hair: '...', features: '~' });

    const { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'age'), [['?', InForce]]);
    assert.deepEqual(factsIn(state, 'hair'), [['?', InForce]]);
    assert.deepEqual(factsIn(state, 'feature'), [['?', InForce]]);
    assert.deepEqual(world.service.bookAppearance({ state, subjectId: 'S2' }), { age: '?', hair: '?', features: '?' });
    assert.equal(world.card.age, '?');
  });

  it('keeps a story fact with the same wording when the card replaces its own value, now and later', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'freckles' });
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'feature', text: 'Freckles' }]);
    saveCard(world, { features: 'a tattoo' });
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'feature', text: 'freckles' }]);

    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [
      ['freckles', Removed],
      ['a tattoo', InForce],
      ['Freckles', InForce],
      ['freckles', InForce],
    ]);
  });

  it('replaces a card feature the story refined, following the refinement to its current fact', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar on her cheek' });
    addStory(world, [
      {
        type: ScribeAnswer.Type.Refine,
        fact: world.card.filedFactIds.features,
        category: 'feature',
        text: 'a long sword scar on her left cheek',
      },
    ]);
    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [
      ['a scar on her cheek', ScribeReplay.Status.Replaced],
      ['a long sword scar on her left cheek', InForce],
    ]);

    saveCard(world, { features: 'no scars' });
    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [
      ['a scar on her cheek', Removed],
      ['no scars', InForce],
      ['a long sword scar on her left cheek', Removed],
    ]);
    assert.equal(
      loadBook(world).state.facts.find((fact) => fact.id === world.card.filedFactIds.features).text,
      'no scars',
    );
  });

  it('does not file a card list value that a live fact of the subject already holds, and does not adopt it', () => {
    const world = createCardWorld();
    addOperatorFact(world, { category: 'feature', text: 'a scar' });
    saveCard(world, { features: 'a scar' });

    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [['a scar', InForce]]);
    assert.deepEqual(world.card.filedFactIds, {});
    assert.equal(operationsOf(loadBook(world).log, ScribeLogCore.Ruling.AddFact).length, 1);
  });

  it('replaces its own fact with a differently written value of the same wording', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    saveCard(world, { features: 'A SCAR' });

    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [['a scar', Removed], ['A SCAR', InForce]]);
    assert.equal(
      loadBook(world).state.facts.find((fact) => fact.id === world.card.filedFactIds.features).text,
      'A SCAR',
    );
  });

  it('replaces its own fact after the card subject was merged into another subject', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    changeBook(world, ({ log, state }) => {
      ScribeLogCore.syncCharacterSubject(log, state, { subjectId: 'S3', name: 'Vesper' });
    });
    changeBook(world, ({ log, state }) => {
      ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S3' });
    });

    saveCard(world, { features: 'a burn' });
    const { state } = loadBook(world);
    assert.deepEqual(
      state.facts.filter((fact) => fact.category === 'feature').map((fact) => [fact.text, fact.subject, fact.status]),
      [['a scar', 'S3', Removed], ['a burn', 'S3', InForce]],
    );
  });

  it('leaves a remembered fact the story ended as it is and files the new value beside it', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    addStory(world, [{ type: ScribeAnswer.Type.End, fact: world.card.filedFactIds.features, reason: 'healed' }]);
    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [['a scar', ScribeReplay.Status.Ended]]);

    saveCard(world, { features: 'a burn' });
    assert.deepEqual(factsIn(loadBook(world).state, 'feature'), [
      ['a scar', ScribeReplay.Status.Ended],
      ['a burn', InForce],
    ]);
  });

  it('removes a remembered fact only while it still belongs to this subject', () => {
    const world = createCardWorld();
    saveCard(world, { features: 'a scar' });
    const remembered = world.card.filedFactIds.features;
    changeBook(world, ({ log, state }) => {
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.Split,
        subject: 'S2',
        label: 'Mara Shade',
        kind: ScribeCategory.SubjectKinds.Character,
        facts: [remembered],
      });
    });
    assert.notEqual(loadBook(world).state.facts.find((fact) => fact.id === remembered).subject, 'S2');

    saveCard(world, { features: 'a burn' });
    const { state } = loadBook(world);
    const split = state.facts.find((fact) => fact.id === remembered);
    assert.equal(split.status, InForce);
    assert.notEqual(split.subject, 'S2');
    assert.deepEqual(factsIn(state, 'feature'), [['a burn', InForce]]);
  });

  it('shows an unknown fact value as unknown in a Scribe statement and in the Pedant ledger', async () => {
    const world = createCardWorld();
    saveCard(world, { age: '?', hair: 'red' });
    const { state } = loadBook(world);
    const unknownFact = state.facts.find((fact) => fact.category === 'age');
    const statement = ScribeAnalyzer.statement(unknownFact, ScribeAnalyzer.labels(state));
    assert.match(statement, /^age: unknown/);

    const pair = world.store.commitTurnPair({
      campaignId: world.campaignId,
      userTurn: { mode: TurnMode.Normal, rawText: 'Well?', sceneNumber: 1, witnessIds: [world.rowan.id, world.mara.id] },
      userBeat: { speakerType: SpeakerType.Player, characterId: world.rowan.id, speakerName: world.rowan.name, text: 'Well?' },
      assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara nods.', sceneNumber: 1, witnessIds: [world.rowan.id, world.mara.id] },
      assistantBeats: [
        { speakerType: SpeakerType.Character, characterId: world.mara.id, speakerName: world.mara.name, text: 'I am here.' },
      ],
      nextSceneState: world.campaign.sceneState,
    });
    let ledgerPrompt = '';
    const { client } = createFakeClient([
      (payload) => {
        ledgerPrompt = payload.messages[1].content;
        return '=== CONTRADICTIONS\n(none)';
      },
    ], { store: world.store });
    const pedantService = new PedantService({ store: world.store, client, scribeService: world.service });
    await pedantService.checkTurn({ campaignId: world.campaignId, turn: pair.assistantTurn });

    assert.match(ledgerPrompt, /F\d+ \| Mara \| age \| unknown/);
    assert.doesNotMatch(ledgerPrompt, /\| age \| \?/);
  });

  /**
   * @param {{store: SqliteStore, service: ScribeService, campaignId: string, mara: object}} world
   * @param {string} category
   * @param {string} factText
   * @param {string} replacement
   * @returns {void}
   * @throws {Error}
   */
  const ruleReplacement = (world, category, factText, replacement) => {
    const { state, turns } = loadBook(world);
    const fact = state.facts.find((item) => item.text === factText);
    const [finding] = world.store.insertFindings(world.campaignId, turns.at(-1).id, [
      {
        kind: FindingKind.Contradiction,
        subjectId: 'S2',
        subjectName: 'Mara',
        speakerCharacterId: world.mara.id,
        factId: fact.id,
        category,
        bookText: factText,
        summary: 'Changed',
        quote: replacement,
      },
    ]);
    new PedantService({ store: world.store, scribeService: world.service }).resolveFinding({
      campaignId: world.campaignId,
      findingId: finding.id,
      action: FindingStatus.Ruled,
      replacementText: replacement,
    });
  };

  it('makes the ruled replacement of a Reported hair the newest decision and leaves the old facts Reported', () => {
    const world = createCardWorld();
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'hair', text: 'black' }]);
    saveCard(world, { hair: 'red' });
    assert.deepEqual(factsIn(loadBook(world).state, 'hair'), [['red', InForce], ['black', Reported]]);

    ruleReplacement(world, 'hair', 'black', 'auburn');
    const { state } = loadBook(world);
    assert.deepEqual(factsIn(state, 'hair'), [['red', Reported], ['black', Reported], ['auburn', InForce]]);
    assert.equal(state.facts.find((fact) => fact.text === 'auburn').pinned, true);
    assert.equal(operationsOf(loadBook(world).log, ScribeLogCore.Ruling.EditFact).length, 0);
  });

  it('keeps the form of a Reported form-wise build when its ruled replacement is filed', () => {
    const world = createCardWorld();
    const dragon = 'In dragon form she is covered in black scales';
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'build', text: dragon }]);
    saveCard(world, { body: 'slim' });
    saveCard(world, { body: 'In dragon form she is winged' });
    assert.equal(factsIn(loadBook(world).state, 'build').find(([text]) => text === dragon)[1], Reported);

    ruleReplacement(world, 'build', dragon, 'covered in obsidian scales');
    const { state } = loadBook(world);
    assert.deepEqual(Object.fromEntries(factsIn(state, 'build')), {
      slim: InForce,
      'In dragon form she is winged': Reported,
      [dragon]: Reported,
      'covered in obsidian scales': InForce,
    });
    assert.equal(state.facts.find((fact) => fact.text === 'covered in obsidian scales').pinned, true);
  });

  it('describes a model Change of a form-wise build without a line for the inherited form', () => {
    const world = createCardWorld();
    const dragon = 'In dragon form she is covered in black scales';
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'build', text: dragon }]);
    const before = loadBook(world).state;
    addStory(world, [
      {
        type: ScribeAnswer.Type.Change,
        fact: before.facts.find((fact) => fact.text === dragon).id,
        becomes: ScribeLogCore.nextFactId(loadBook(world).log),
        category: 'build',
        text: 'covered in white scales',
      },
    ]);
    const after = loadBook(world).state;
    assert.equal(Object.hasOwn(before, 'inheritedForms'), false);
    assert.equal(Object.hasOwn(after, 'inheritedForms'), true);

    const lines = world.service.describeChanges(before, after);
    assert.equal(lines.some((line) => line.startsWith('Something else')), false);
    assert.equal(lines.length > 0 && lines[0] !== 'Nothing in the book would change.', true);
  });

  it('keeps the form of an inherited build when its ruled replacement of a Reported fact is filed', () => {
    const world = createCardWorld();
    const dragon = 'In dragon form she is covered in black scales';
    addStory(world, [{ type: ScribeAnswer.Type.Fact, category: 'build', text: dragon }]);
    addStory(world, [
      {
        type: ScribeAnswer.Type.Refine,
        fact: loadBook(world).state.facts.find((fact) => fact.text === dragon).id,
        category: 'build',
        text: 'covered in white scales',
      },
    ]);
    saveCard(world, { body: 'In dragon form she is winged' });
    saveCard(world, { body: 'slim' });
    assert.equal(factsIn(loadBook(world).state, 'build').find(([text]) => text === 'covered in white scales')[1], Reported);

    ruleReplacement(world, 'build', 'covered in white scales', 'covered in silver scales');
    const { state } = loadBook(world);
    assert.deepEqual(Object.fromEntries(factsIn(state, 'build')), {
      [dragon]: ScribeReplay.Status.Replaced,
      'covered in white scales': Reported,
      'In dragon form she is winged': Reported,
      slim: InForce,
      'covered in silver scales': InForce,
    });
    assert.equal(state.facts.find((fact) => fact.text === 'covered in silver scales').pinned, true);
  });

  it('turns every text field of a card that has no letter or digit into the unknown value, except speech examples', () => {
    const card = CharacterCard.fromObject({
      age: '-',
      hair: '  ...  ',
      eyes: '',
      body: '   ',
      traits: 'bold',
      scenario: '?',
      speechExamples: ['...', '-'],
    });

    assert.equal(card.age, CharacterCard.Unknown);
    assert.equal(card.hair, CharacterCard.Unknown);
    assert.equal(card.scenario, CharacterCard.Unknown);
    assert.equal(card.eyes, '');
    assert.equal(card.body, '   ');
    assert.equal(card.traits, 'bold');
    assert.deepEqual(card.speechExamples, ['...', '-']);
    assert.equal(CharacterCard.fromObject(card.toObject()).age, '?');
    assert.equal(CharacterCard.requestValue(' ? '), CharacterCard.UnknownLabel);
    assert.equal(CharacterCard.requestValue('?!'), '?!');
  });
});

describe('Player-stated changes and model-written fixed values', () => {
  const Witnessed = 'witnessed';
  const Claimed = 'claimed';
  const { InForce, Reported, Replaced, Ended } = ScribeReplay.Status;
  const turns = Object.freeze([
    { id: 'u1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Her hair is dyed black.', sceneNumber: 1, beats: [] },
    { id: 'a1', seq: 2, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Ilse smiles.', sceneNumber: 1, beats: [] },
    { id: 'n1', seq: 3, role: TurnRole.User, mode: TurnMode.Narrator, rawText: 'Her hair turns white.', sceneNumber: 1, beats: [] },
  ]);
  const intake = ScribeIntakeAdapter.fromTurns(turns, { playerName: 'Rowan' });
  const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
  const fingerprints = new Map(intake.messages.map((message) => [message.id, message.fingerprint]));
  const cardHair = Object.freeze({
    type: ScribeLogCore.Ruling.AddFact,
    subject: 'S1',
    category: 'hair',
    target: null,
    text: 'red',
    hidden: false,
    cite: null,
    position: 0,
    decided: true,
  });

  /**
   * @param {object} log
   * @returns {object}
   * @throws {TypeError}
   */
  const replay = (log) => ScribeReplay.run(log, order, null, fingerprints, null, null, intake.messages);

  /**
   * @returns {object}
   * @throws {Error}
   */
  const buildCastLog = () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const name of ['Ilse Marrow', 'Garrick Fenn']) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name,
        aliases: [],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      state = ScribeReplay.run(log, []);
    }
    return log;
  };

  /**
   * @param {object} log
   * @param {object} ruling
   * @returns {object}
   * @throws {Error}
   */
  const rule = (log, ruling) => {
    ScribeLogCore.rule(log, replay(log), ruling);
    return replay(log);
  };

  /**
   * @param {object} log
   * @param {string} cite
   * @param {string | null} attribution
   * @param {Record<string, unknown>} fields
   * @returns {void}
   */
  const addStory = (log, cite, attribution, fields) => {
    const position = turns.find((turn) => turn.id === cite).seq;
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [cite],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: ScribeLogCore.nextFactId(log),
          subject: 'S1',
          label: 'Ilse Marrow',
          target: null,
          targetText: null,
          other: null,
          cite,
          position,
          hidden: false,
          ...(attribution === null
            ? {}
            : {
                evidence: {
                  messageId: cite,
                  messageNumber: position,
                  fingerprint: fingerprints.get(cite),
                  attribution,
                  speaker: 'Rowan',
                },
              }),
          ...fields,
        },
      ],
      withdrawn: false,
    });
    log.read[cite] = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;
  };

  /**
   * @param {object} state
   * @param {string} category
   * @param {string} [subject]
   * @returns {Record<string, string>}
   */
  const statuses = (state, category, subject = 'S1') => {
    return Object.fromEntries(
      state.facts.filter((fact) => fact.subject === subject && fact.category === category).map((fact) => [fact.text, fact.status]),
    );
  };

  /**
   * @param {object} state
   * @param {string} text
   * @returns {string}
   */
  const idOf = (state, text) => state.facts.filter((fact) => fact.text === text).at(-1).id;

  /**
   * @param {object} log
   * @param {string} text
   * @returns {void}
   * @throws {Error}
   */
  const editFact = (log, text) => {
    const state = replay(log);
    const fact = state.facts.find((item) => item.text === text);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: fact.id,
      text: 'jet black',
      expected: ScribeLogCore.editExpected(fact),
    });
  };

  it('files a player-stated witnessed fixed value as the newest decision and reports the card value', () => {
    const log = buildCastLog();
    rule(log, cardHair);
    addStory(log, 'u1', Witnessed, { category: 'hair', text: 'black' });

    assert.deepEqual(statuses(replay(log), 'hair'), { red: Reported, black: InForce });

    const narrated = buildCastLog();
    rule(narrated, cardHair);
    addStory(narrated, 'n1', Witnessed, { category: 'hair', text: 'white' });
    assert.deepEqual(statuses(replay(narrated), 'hair'), { red: Reported, white: InForce });

    const undecided = buildCastLog();
    addStory(undecided, 'a1', Witnessed, { category: 'hair', text: 'red' });
    addStory(undecided, 'u1', Witnessed, { category: 'hair', text: 'black' });
    assert.deepEqual(statuses(replay(undecided), 'hair'), { red: Reported, black: InForce });
  });

  it('files a player-stated Change of the card value as the newest decision', () => {
    const log = buildCastLog();
    const state = rule(log, cardHair);
    addStory(log, 'u1', Witnessed, {
      type: ScribeAnswer.Type.Change,
      fact: idOf(state, 'red'),
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'black',
    });

    assert.deepEqual(statuses(replay(log), 'hair'), { red: Reported, black: InForce });
  });

  it('settles a player-stated value against a later card save, an edit and a Pin by the log entry of each', () => {
    const later = buildCastLog();
    rule(later, cardHair);
    addStory(later, 'u1', Witnessed, { category: 'hair', text: 'black' });
    rule(later, { ...cardHair, text: 'auburn' });
    assert.deepEqual(statuses(replay(later), 'hair'), { red: Reported, black: Reported, auburn: InForce });

    const edited = buildCastLog();
    rule(edited, cardHair);
    addStory(edited, 'u1', Witnessed, { category: 'hair', text: 'black' });
    editFact(edited, 'black');
    assert.deepEqual(statuses(replay(edited), 'hair'), { red: Reported, 'jet black': InForce });

    const pinned = buildCastLog();
    rule(pinned, cardHair);
    addStory(pinned, 'u1', Witnessed, { category: 'hair', text: 'black' });
    const pin = { type: ScribeLogCore.Ruling.Pin, subject: 'S1', category: 'hair', target: null, hidden: false };
    assert.deepEqual(statuses(rule(pinned, { ...pin, text: 'red' }), 'hair'), { red: InForce, black: Reported });
    assert.deepEqual(statuses(rule(pinned, { ...pin, text: 'black' }), 'hair'), { red: Reported, black: InForce });
  });

  it('decides a fixed value from a player turn whatever its attribution, and keeps a character reply Reported', () => {
    const eyes = buildCastLog();
    rule(eyes, { ...cardHair, category: 'eyes', text: 'green' });
    addStory(eyes, 'u1', Claimed, { category: 'eyes', text: 'blue' });
    assert.deepEqual(statuses(replay(eyes), 'eyes'), { green: Reported, blue: InForce });

    const bare = buildCastLog();
    rule(bare, cardHair);
    addStory(bare, 'u1', null, { category: 'hair', text: 'black' });
    assert.deepEqual(statuses(replay(bare), 'hair'), { red: Reported, black: InForce });

    const reply = buildCastLog();
    rule(reply, cardHair);
    addStory(reply, 'a1', Witnessed, { category: 'hair', text: 'blonde' });
    assert.deepEqual(statuses(replay(reply), 'hair'), { red: InForce, blonde: Reported });
  });

  it('reports the second model-written value of a fixed attribute and enters the first', () => {
    const log = buildCastLog();
    addStory(log, 'a1', Witnessed, { category: 'hair', text: 'red' });
    addStory(log, 'a1', Witnessed, { category: 'hair', text: 'blonde' });
    addStory(log, 'a1', null, { category: 'hair', text: 'black' });
    addStory(log, 'a1', Witnessed, { category: 'eyes', text: 'green' });
    addStory(log, 'a1', Witnessed, { subject: 'S2', label: 'Garrick Fenn', category: 'hair', text: 'grey' });
    const state = replay(log);

    assert.deepEqual(statuses(state, 'hair'), { red: InForce, blonde: Reported, black: Reported });
    assert.deepEqual(statuses(state, 'eyes'), { green: InForce });
    assert.deepEqual(statuses(state, 'hair', 'S2'), { grey: InForce });
  });

  it('lets a fixed value enter again after the first one ended or was refined by the story', () => {
    const log = buildCastLog();
    addStory(log, 'a1', Witnessed, { category: 'eyes', text: 'green' });
    const state = replay(log);
    addStory(log, 'a1', Witnessed, { type: ScribeAnswer.Type.End, fact: idOf(state, 'green'), reason: 'changed' });
    addStory(log, 'a1', Witnessed, { category: 'eyes', text: 'grey' });
    assert.deepEqual(statuses(replay(log), 'eyes'), { green: Ended, grey: InForce });

    const refined = buildCastLog();
    addStory(refined, 'a1', Witnessed, { category: 'hair', text: 'red' });
    addStory(refined, 'a1', Witnessed, {
      type: ScribeAnswer.Type.Refine,
      fact: idOf(replay(refined), 'red'),
      becomes: ScribeLogCore.nextFactId(refined),
      category: 'hair',
      text: 'deep red',
    });
    addStory(refined, 'a1', Witnessed, {
      type: ScribeAnswer.Type.Change,
      fact: idOf(replay(refined), 'deep red'),
      becomes: ScribeLogCore.nextFactId(refined),
      category: 'hair',
      text: 'blonde',
    });
    assert.deepEqual(statuses(replay(refined), 'hair'), { red: Replaced, 'deep red': Replaced, blonde: InForce });
  });

  it('reports a model Change or Refine of a player-stated value and keeps the player value in force', () => {
    const log = buildCastLog();
    rule(log, cardHair);
    addStory(log, 'u1', Witnessed, { category: 'hair', text: 'black' });
    const black = idOf(replay(log), 'black');
    addStory(log, 'a1', Witnessed, {
      type: ScribeAnswer.Type.Change,
      fact: black,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'blonde',
    });
    addStory(log, 'a1', Witnessed, {
      type: ScribeAnswer.Type.Refine,
      fact: black,
      becomes: ScribeLogCore.nextFactId(log),
      category: 'hair',
      text: 'jet black',
    });

    assert.deepEqual(statuses(replay(log), 'hair'), { red: Reported, black: InForce, blonde: Reported, 'jet black': Reported });
  });

  it('keeps forms apart when a player states or a model writes a build', () => {
    const plain = buildCastLog();
    rule(plain, { ...cardHair, category: 'build', text: 'slim' });
    addStory(plain, 'u1', Witnessed, { category: 'build', text: 'tall and stocky' });
    assert.deepEqual(statuses(replay(plain), 'build'), { slim: Reported, 'tall and stocky': InForce });

    const dragon = buildCastLog();
    rule(dragon, { ...cardHair, category: 'build', text: 'slim' });
    addStory(dragon, 'u1', Witnessed, { category: 'build', text: 'In dragon form she is covered in black scales' });
    assert.deepEqual(statuses(replay(dragon), 'build'), {
      slim: InForce,
      'In dragon form she is covered in black scales': InForce,
    });

    const sameForm = buildCastLog();
    rule(sameForm, { ...cardHair, category: 'build', text: 'In dragon form she is huge' });
    addStory(sameForm, 'u1', Witnessed, { category: 'build', text: 'In dragon form she is tiny' });
    addStory(sameForm, 'n1', Witnessed, { category: 'build', text: 'In human form she is slim' });
    assert.deepEqual(statuses(replay(sameForm), 'build'), {
      'In dragon form she is huge': Reported,
      'In dragon form she is tiny': InForce,
      'In human form she is slim': InForce,
    });

    const model = buildCastLog();
    addStory(model, 'a1', Witnessed, { category: 'build', text: 'In dragon form she is huge' });
    addStory(model, 'a1', Witnessed, { category: 'build', text: 'In human form she is slim' });
    addStory(model, 'a1', Witnessed, { category: 'build', text: 'In dragon form she is tiny' });
    assert.deepEqual(statuses(replay(model), 'build'), {
      'In dragon form she is huge': InForce,
      'In human form she is slim': InForce,
      'In dragon form she is tiny': Reported,
    });
  });

  it('lets model-written and player-stated moving values auto-replace prior holders without locking the slot', () => {
    const moves = buildCastLog();
    addStory(moves, 'a1', Witnessed, { category: 'location', text: 'the harbor' });
    addStory(moves, 'a1', Witnessed, { category: 'location', text: 'the tower' });
    assert.deepEqual(statuses(replay(moves), 'location'), { 'the harbor': Replaced, 'the tower': InForce });
    addStory(moves, 'a1', Witnessed, {
      type: ScribeAnswer.Type.Change,
      fact: idOf(replay(moves), 'the tower'),
      becomes: ScribeLogCore.nextFactId(moves),
      category: 'location',
      text: 'the market',
    });
    assert.deepEqual(statuses(replay(moves), 'location'), {
      'the harbor': Replaced,
      'the tower': Replaced,
      'the market': InForce,
    });

    const stated = buildCastLog();
    addStory(stated, 'a1', Witnessed, { category: 'role', text: 'cook' });
    addStory(stated, 'u1', Witnessed, { category: 'role', text: 'guard' });
    assert.deepEqual(statuses(replay(stated), 'role'), { guard: Replaced, cook: InForce });
    addStory(stated, 'a1', Witnessed, { category: 'role', text: 'captain' });
    assert.deepEqual(statuses(replay(stated), 'role'), { guard: Replaced, cook: Replaced, captain: InForce });

    const player = buildCastLog();
    addStory(player, 'u1', null, { category: 'location', text: 'the harbor' });
    addStory(player, 'a1', null, { category: 'location', text: 'the tower' });
    assert.deepEqual(statuses(replay(player), 'location'), { 'the harbor': Replaced, 'the tower': InForce });
  });

  it('files "you are now called Bubba" as an alias only and keeps the subject label', () => {
    const log = buildCastLog();
    rule(log, cardHair);
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: ['u1'],
      operations: [
        {
          type: ScribeAnswer.Type.Alias,
          subject: 'S1',
          name: 'Bubba',
          cite: 'u1',
          position: 1,
          other: null,
          evidence: {
            messageId: 'u1',
            messageNumber: 1,
            fingerprint: fingerprints.get('u1'),
            attribution: Witnessed,
            speaker: 'Rowan',
          },
        },
      ],
      withdrawn: false,
    });
    log.read.u1 = log.nextSequence;
    log.nextSequence += 1;
    log.revision += 1;
    const state = replay(log);
    const subject = state.subjects.find((item) => item.id === 'S1');

    assert.equal(subject.label, 'Ilse Marrow');
    assert.deepEqual(subject.aka, ['Bubba']);
    assert.equal(state.facts.some((fact) => fact.text === 'Bubba'), false);
    assert.deepEqual(statuses(state, 'hair'), { red: InForce });
  });

  it('restores the card value when the player turn is withdrawn and replays the same every time', () => {
    const log = buildCastLog();
    rule(log, cardHair);
    addStory(log, 'u1', Witnessed, { category: 'hair', text: 'black' });
    assert.deepEqual(statuses(replay(log), 'hair'), { red: Reported, black: InForce });
    assert.deepEqual(statuses(replay(JSON.parse(JSON.stringify(log))), 'hair'), { red: Reported, black: InForce });

    ScribeLogCore.withdraw(log, 'u1');
    assert.deepEqual(statuses(replay(log), 'hair'), { red: InForce });
    assert.deepEqual(replay(log).facts, replay(JSON.parse(JSON.stringify(log))).facts);
  });

  it('decides no player statement when the replay is given no messages', () => {
    const log = buildCastLog();
    rule(log, cardHair);
    addStory(log, 'u1', Witnessed, { category: 'hair', text: 'black' });

    assert.deepEqual(statuses(ScribeReplay.run(log, order, null, fingerprints), 'hair'), { red: InForce, black: Reported });
    assert.deepEqual(statuses(ScribeReplay.run(log, order, null, fingerprints, null, null, []), 'hair'), {
      red: InForce,
      black: Reported,
    });
  });

  it('decides a player-stated value on the subject that holds it through a merge and a split', () => {
    const merged = buildCastLog();
    rule(merged, cardHair);
    addStory(merged, 'u1', Witnessed, { subject: 'S2', label: 'Garrick Fenn', category: 'hair', text: 'black' });
    assert.deepEqual(statuses(replay(merged), 'hair'), { red: InForce });
    assert.deepEqual(statuses(replay(merged), 'hair', 'S2'), { black: InForce });
    rule(merged, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S1' });
    assert.deepEqual(statuses(replay(merged), 'hair'), { red: Reported, black: InForce });

    const cardLast = buildCastLog();
    addStory(cardLast, 'u1', Witnessed, { subject: 'S2', label: 'Garrick Fenn', category: 'hair', text: 'black' });
    rule(cardLast, cardHair);
    rule(cardLast, { type: ScribeLogCore.Ruling.Merge, from: 'S2', into: 'S1' });
    assert.deepEqual(statuses(replay(cardLast), 'hair'), { red: InForce, black: Reported });

    const split = buildCastLog();
    rule(split, cardHair);
    addStory(split, 'u1', Witnessed, { category: 'hair', text: 'black' });
    rule(split, {
      type: ScribeLogCore.Ruling.Split,
      subject: 'S1',
      label: 'Ilse Shade',
      kind: ScribeCategory.SubjectKinds.Character,
      facts: [idOf(replay(split), 'black')],
    });
    const shade = replay(split).subjects.find((subject) => subject.label === 'Ilse Shade');
    assert.deepEqual(statuses(replay(split), 'hair'), { red: InForce });
    assert.deepEqual(statuses(replay(split), 'hair', shade.id), { black: InForce });
  });

  it('shows only the player-stated value in the knowledge packet of the character it concerns', () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, state, { ...cardHair, subject: mara.scribeSubjectId });
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });
      const witnessIds = [rowan.id, mara.id];
      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Mara has dyed her hair black.', sceneNumber: 1, witnessIds },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: 'Mara has dyed her hair black.',
          witnessIds,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Mara smiles.', sceneNumber: 1, witnessIds },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: 'Do you like it?',
            witnessIds,
          },
        ],
        nextSceneState: campaign.sceneState,
      });
      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      const userTurn = pair.userTurn;
      const message = loaded.messages.find((item) => item.id === userTurn.id);
      assert.equal(message.role, TurnRole.User);
      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Update,
        origin: ScribeLogCore.Origin.Story,
        messageIds: [userTurn.id],
        operations: [
          {
            type: ScribeAnswer.Type.Fact,
            fact: ScribeLogCore.nextFactId(log),
            subject: mara.scribeSubjectId,
            label: mara.name,
            category: 'hair',
            target: null,
            targetText: null,
            other: null,
            text: 'black',
            cite: userTurn.id,
            position: userTurn.seq,
            hidden: false,
            evidence: {
              messageId: userTurn.id,
              messageNumber: userTurn.seq,
              fingerprint: message.fingerprint,
              attribution: Witnessed,
              speaker: rowan.name,
            },
          },
        ],
        withdrawn: false,
      });
      log.read[userTurn.id] = log.nextSequence;
      log.nextSequence += 1;
      log.revision += 1;
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 1, dirty: false });

      const reloaded = scribeService.loadState(campaign.id);
      const packet = scribeService.characterKnowledgePacket({
        state: reloaded.state,
        character: mara,
        presentCharacters: [rowan, mara],
        turnsById: new Map(reloaded.turns.map((turn) => [turn.id, turn])),
      });
      assert.deepEqual(
        packet.knownFacts.filter((fact) => fact.category === 'hair').map((fact) => fact.text),
        ['black'],
      );
      assert.deepEqual(statuses(reloaded.state, 'hair', mara.scribeSubjectId), { red: Reported, black: InForce });
    } finally {
      store.close();
    }
  });

  it('exposes decidedFacts only when decided facts exist and covers decidedFacts in describeChanges', () => {
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }

      assert.equal(Object.hasOwn(state, 'decidedFacts'), false);

      const userTurn = { id: 'u-dec', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara dyes her hair black.', sceneNumber: 1, beats: [] };
      const assistantTurn = { id: 'a-dec', seq: 2, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Mara laughs.', sceneNumber: 1, beats: [] };
      const intakeLocal = ScribeIntakeAdapter.fromTurns([userTurn, assistantTurn], { playerName: rowan.name });
      const localOrder = [userTurn, assistantTurn].map((turn) => ({ id: turn.id, position: turn.seq }));
      const localFingerprints = new Map(intakeLocal.messages.map((message) => [message.id, message.fingerprint]));

      ScribeLogCore.append(
        log,
        state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: 'trait',
            target: null,
            text: 'clever',
            position: 2,
            hidden: false,
          },
        ],
        { messages: [intakeLocal.messages[1]], origin: ScribeLogCore.Origin.Story },
      );

      const beforeDecided = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(Object.hasOwn(beforeDecided, 'decidedFacts'), false);

      const cardSequence = log.nextSequence;
      ScribeLogCore.rule(log, beforeDecided, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: mara.scribeSubjectId,
        category: 'hair',
        target: null,
        text: 'red',
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });

      const afterCard = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(Object.hasOwn(afterCard, 'decidedFacts'), true);
      assert.equal(Object.isFrozen(afterCard.decidedFacts), true);
      const redFact = afterCard.facts.find((fact) => fact.text === 'red');
      const traitFact = afterCard.facts.find((fact) => fact.text === 'clever');
      assert.equal(afterCard.decidedFacts[redFact.id], cardSequence);
      assert.equal(Object.hasOwn(afterCard.decidedFacts, traitFact.id), false);

      const playerSequence = log.nextSequence;
      ScribeLogCore.append(
        log,
        afterCard,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: 'hair',
            target: null,
            text: 'black',
            position: 1,
            hidden: false,
          },
        ],
        { messages: [intakeLocal.messages[0]], origin: ScribeLogCore.Origin.Story },
      );

      const afterPlayer = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const blackFact = afterPlayer.facts.find((fact) => fact.text === 'black');
      assert.equal(afterPlayer.decidedFacts[redFact.id], cardSequence);
      assert.equal(afterPlayer.decidedFacts[blackFact.id], playerSequence);

      const scribeService = new ScribeService({ store });
      const changeLines = scribeService.describeChanges(beforeDecided, afterPlayer);
      assert.equal(
        changeLines.some((line) => line.startsWith('Something else in the book would change')),
        false,
      );

      ScribeLogCore.withdraw(log, userTurn.id);
      const afterWithdraw = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(Object.hasOwn(afterWithdraw.decidedFacts, blackFact.id), false);
      assert.equal(afterWithdraw.decidedFacts[redFact.id], cardSequence);

      ScribeLogCore.rule(log, afterWithdraw, {
        type: ScribeLogCore.Ruling.RemoveFact,
        fact: redFact.id,
        exact: true,
      });
      const afterRemove = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(Object.hasOwn(afterRemove, 'decidedFacts'), false);
      assert.equal(campaign.id.length > 0, true);
    } finally {
      store.close();
    }
  });

  it('records superseded Pin decisions in decidedFacts and breaks same-batch player ties by position', () => {
    const { store, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }

      const turns = [
        { id: 'u1', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara has black hair.', sceneNumber: 1, beats: [] },
        { id: 'u2', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara dyes hair silver.', sceneNumber: 1, beats: [] },
        { id: 'a1', seq: 3, role: TurnRole.Assistant, mode: TurnMode.Normal, rawText: 'Mara has auburn eyes.', sceneNumber: 1, beats: [] },
        { id: 'u3', seq: 4, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara eyes turn gold.', sceneNumber: 1, beats: [] },
      ];
      const intakeLocal = ScribeIntakeAdapter.fromTurns(turns, { playerName: rowan.name });
      const localOrder = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
      const localFingerprints = new Map(intakeLocal.messages.map((message) => [message.id, message.fingerprint]));

      const pinNullSequence = log.nextSequence;
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: 'hair',
        target: null,
        text: 'crimson',
        hidden: false,
        winner: null,
      });

      const afterPinNull = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const crimsonFact = afterPinNull.facts.find((fact) => fact.text === 'crimson');
      assert.equal(afterPinNull.decidedFacts[crimsonFact.id], pinNullSequence);

      ScribeLogCore.append(
        log,
        afterPinNull,
        [
          { type: ScribeAnswer.Type.Fact, label: mara.name, category: 'hair', target: null, text: 'black', position: 1, hidden: false },
          { type: ScribeAnswer.Type.Fact, label: mara.name, category: 'hair', target: null, text: 'silver', position: 2, hidden: false },
        ],
        { messages: intakeLocal.messages.slice(0, 2), origin: ScribeLogCore.Origin.Story },
      );

      const afterBatch = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const hairStatuses = Object.fromEntries(
        afterBatch.facts.filter((fact) => fact.category === 'hair').map((fact) => [fact.text, fact.status]),
      );
      assert.deepEqual(hairStatuses, {
        crimson: ScribeReplay.Status.Reported,
        black: ScribeReplay.Status.Reported,
        silver: ScribeReplay.Status.InForce,
      });
      assert.equal(afterBatch.decidedFacts[crimsonFact.id], pinNullSequence);

      ScribeLogCore.append(
        log,
        afterBatch,
        [{ type: ScribeAnswer.Type.Fact, label: mara.name, category: 'eyes', target: null, text: 'auburn', position: 3, hidden: false }],
        { messages: [intakeLocal.messages[2]], origin: ScribeLogCore.Origin.Story },
      );
      const withAuburn = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const auburnFact = withAuburn.facts.find((fact) => fact.text === 'auburn');

      const pinExistingSequence = log.nextSequence;
      ScribeLogCore.rule(log, withAuburn, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: 'eyes',
        target: null,
        text: 'auburn',
        hidden: false,
        winner: auburnFact.id,
      });

      const withPinnedExisting = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(withPinnedExisting.decidedFacts[auburnFact.id], pinExistingSequence);

      ScribeLogCore.append(
        log,
        withPinnedExisting,
        [{ type: ScribeAnswer.Type.Fact, label: mara.name, category: 'eyes', target: null, text: 'gold', position: 4, hidden: false }],
        { messages: [intakeLocal.messages[3]], origin: ScribeLogCore.Origin.Story },
      );
      const afterGold = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(afterGold.facts.find((fact) => fact.id === auburnFact.id).status, ScribeReplay.Status.Reported);
      assert.equal(afterGold.decidedFacts[auburnFact.id], pinExistingSequence);
    } finally {
      store.close();
    }
  });

  it('keeps the earliest decided sequence in decidedFacts when an already-decided card fact is re-pinned after a player override', () => {
    const { store, rowan, mara } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }

      const turns = [
        { id: 't-black', seq: 1, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara dyes her hair black.', sceneNumber: 1, beats: [] },
        { id: 't-silver', seq: 2, role: TurnRole.User, mode: TurnMode.Normal, rawText: 'Mara dyes her hair silver.', sceneNumber: 1, beats: [] },
      ];
      const intakeLocal = ScribeIntakeAdapter.fromTurns(turns, { playerName: rowan.name });
      const localOrder = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
      const localFingerprints = new Map(intakeLocal.messages.map((message) => [message.id, message.fingerprint]));

      const cardSequence = log.nextSequence;
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: mara.scribeSubjectId,
        category: ScribeCategory.Names.Hair,
        target: null,
        text: 'red',
        hidden: false,
        cite: null,
        position: 0,
        decided: true,
      });

      const afterCard = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const redFact = afterCard.facts.find((fact) => fact.text === 'red');
      assert.equal(afterCard.decidedFacts[redFact.id], cardSequence);

      const playerSequence = log.nextSequence;
      ScribeLogCore.append(
        log,
        afterCard,
        [{ type: ScribeAnswer.Type.Fact, label: mara.name, category: ScribeCategory.Names.Hair, target: null, text: 'black', position: 1, hidden: false }],
        { messages: [intakeLocal.messages[0]], origin: ScribeLogCore.Origin.Story },
      );

      const afterPlayer = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      const blackFact = afterPlayer.facts.find((fact) => fact.text === 'black');
      assert.equal(afterPlayer.facts.find((fact) => fact.id === redFact.id).status, ScribeReplay.Status.Reported);
      assert.equal(afterPlayer.decidedFacts[blackFact.id], playerSequence);

      const repinSequence = log.nextSequence;
      assert.equal(repinSequence > playerSequence, true);
      ScribeLogCore.rule(log, afterPlayer, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: ScribeCategory.Names.Hair,
        target: null,
        text: 'red',
        hidden: false,
        winner: redFact.id,
      });

      const afterRepin = ScribeReplay.run(log, localOrder, null, localFingerprints, null, null, intakeLocal.messages);
      assert.equal(afterRepin.facts.find((fact) => fact.id === redFact.id).status, ScribeReplay.Status.InForce);
      assert.equal(afterRepin.facts.find((fact) => fact.id === blackFact.id).status, ScribeReplay.Status.Reported);
      assert.equal(afterRepin.decidedFacts[redFact.id], cardSequence);
      assert.equal(afterRepin.decidedFacts[blackFact.id], playerSequence);
    } finally {
      store.close();
    }
  });
});

const BudgetSuite = Object.freeze({
  Model: 'openai/gpt-4.1-mini',
  ReplyReserve: 2222,
  BelowReserveContext: 1000,
  StartingCharsPerToken: 3,
  LoweredCharsPerToken: 2,
  LoweredPromptChars: 2000,
  LoweredPromptTokens: 1000,
  TightFactor: 0.6,
  BodyChars: 1400,
  SmallBodyChars: 100,
  HugeBodyChars: 25000,
  PedantBodyChars: 2000,
  MarkerPrefix: 'TURNMARK-',
  MarkerWidth: 3,
  Filler: 'x',
  FactsHeading: '=== FACTS',
  FactLabel: 'Rowan',
  FactCategory: 'background',
  OutsideCite: 999,
  WiredServices: Object.freeze(['ScribeService', 'PedantService']),
  NarratorShapeLine: '6. Output: Write ONLY the in-scene prose directly',
  KeptTag: 'KEPTROW',
  DiscardedTag: 'DISCARDEDROW',
  Garbage: 'I cannot process this without more context.',
  InvalidHead: 'INVALIDHEAD',
  InvalidTail: 'INVALIDTAIL',
  OversizedInvalidChars: 20000,
  RepairSlackChars: 3000,
  RepairBaseMarginChars: 100,
  PedantNone: '=== CONTRADICTIONS\n(none)',
  PedantTightTurns: 5.5,
  FallbackChars: 20000,
  TinyInputTokens: 50,
  HugeContext: 1000000,
  InvalidCatalogs: Object.freeze([{}, { contextLength: 'wide' }, 'catalog', 42, []]),
  Heading: Object.freeze({
    ...PedantService.Settings.Heading,
    Reply: PedantService.Settings.Heading.ReplyOpen,
  }),
  Empty: '',
  Newline: '\n',
  BlankLine: '\n\n',
  Space: ' ',
  FieldSeparator: ' | ',
  MarkerPad: '0',
  AstralChar: '\u{10400}',
  RoundingBodyChars: 110,
  RoundingRoomTokens: 10,
  RoundingRatioChars: 4600,
  RoundingRatioTokens: 1000,
  SurrogateRoomTokens: 10,
  RepairRoomChars: 60,
  TurnChars: 700,
  ExpectedScribeSettings: Object.freeze({
    MaxBatchTurns: 20,
    MaxOutputTokens: 6500,
    MaxReasoningHeadroom: 8000,
    AbortMessage: ScribeService.Settings.AbortMessage,
    ReadResultStatus: 'read',
    RepairLines: Object.freeze([
      'Your previous response did not follow the required pipe-delimited block format.',
      'Re-output strictly using === SUBJECTS, === NAMES, === FACTS, === CHANGES, === TOLD, === NIGHTS, and === THREADS blocks.',
      'If there are no entries for a section, omit it or write (none). Do not include prose explanations.',
    ]),
    TraitCategory: 'trait',
    QuotedDialogueTraitPattern: /^(?:states|says|said|asks|asked|tells|told|replies|replied|whispers|whispered|mutters|muttered|shouts|shouted|calls|called|remarks|remarked|declares|declared|adds|added|answers|answered|comments|commented)\s+["\u201c'\u2018]/i,
    FactOperationTypes: Object.freeze([ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change, ScribeAnswer.Type.Refine]),
    LabeledOperationTypes: Object.freeze([
      ScribeAnswer.Type.Subject,
      ScribeAnswer.Type.Alias,
      ScribeAnswer.Type.Fact,
      ScribeAnswer.Type.Change,
      ScribeAnswer.Type.Refine,
      ScribeAnswer.Type.End,
      ScribeAnswer.Type.Conceal,
      ScribeAnswer.Type.Told,
    ]),
  }),
  ExpectedPedantSettings: Object.freeze({
    MaxRecentMessages: 20,
    MinRecentMessages: 2,
    RecentMessagesMaxChars: 8000,
    FallbackSinceChars: 20000,
    MaxOutputTokens: 1500,
    MaxReasoningHeadroom: 4000,
    ScratchpadReasoningEfforts: ReasoningEffort.AllValues,
    MentionWindowPrecedingMessages: 3,
    MentionMinPhraseLength: 2,
    MentionMinTokenLength: 4,
    FuzzyMentionMinLength: 5,
    FuzzyMentionMaxDistance: 1,
    CapitalizedTokenPattern: /\p{Lu}[\p{L}\p{N}'’-]*/gu,
    MentionStopTokens: Object.freeze([
      'lord', 'lady', 'captain', 'master', 'mistress', 'high', 'archmage', 'marshal',
      'warden', 'knight', 'princess', 'prince', 'king', 'queen', 'duke', 'duchess',
      'baron', 'sir', 'dame', 'elder', 'steward', 'factor', 'house', 'order', 'guild',
      'clan', 'from', 'with', 'that', 'this', 'into', 'over', 'under', 'near', 'back',
      'here', 'there', 'sergeant', 'corporal', 'lieutenant', 'general', 'guard', 'guards',
      'watchman', 'officer', 'chief', 'doctor', 'brother', 'sister', 'father', 'mother',
      'old', 'young',
    ]),
    MisspellingMinLength: 3,
    KnownNameMaxTokenCount: 4,
    MisspellingMaxDistanceCap: 3,
    MisspellingDistanceRatio: 0.3,
    OuterQuotePairs: Object.freeze([
      Object.freeze(['"', '"']),
      Object.freeze(["'", "'"]),
      Object.freeze(['\u201c', '\u201d']),
      Object.freeze(['\u2018', '\u2019']),
    ]),
    EmptyText: '',
    Space: ' ',
    Zero: 0,
    One: 1,
    MinQuoteWrapLength: 2,
    PossessiveSuffixPattern: /'s$/u,
    TrailingPluralPossessivePattern: /s'$/u,
    TokenSplitPattern: /[\s-]+/u,
    NegationWords: Object.freeze(['not', 'never', 'no', 'without']),
    SingleCloseQuotes: Object.freeze(["'", '\u2019']),
    InWordApostrophePattern: /(?<=[\p{L}\p{N}])['\u2019](?=[\p{L}\p{N}])/gu,
    ReplyApostrophePattern: /[’‘ʼ]/gu,
    RegexEscapePattern: /[.*+?^${}()|[\]\\]/gu,
    RegexEscapeReplacement: '\\$&',
    WordBoundaryPrefix: '(?<![\\p{L}\\p{M}\\p{N}])',
    WordBoundarySuffix: '(?![\\p{L}\\p{M}\\p{N}])',
    WordBoundaryFlags: 'u',
    Heading: Object.freeze({
      Player: 'PLAYER CHARACTER:',
      Roster: 'SUBJECT ROSTER:',
      SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:',
      Ledger: 'LEDGER:',
      Unknown: 'DOES NOT KNOW:',
      Recent: 'RECENT MESSAGES:',
      Since: 'SINCE THE BOOK WAS LAST READ:',
      ReplyOpen: 'REPLY (#',
      ReplyClose: '):',
    }),
    RepairLines: Object.freeze([
      'Your previous response did not follow the required pipe-delimited block format.',
      'Re-output strictly using === CONTRADICTIONS, === LEAKS, and === MISSPELLINGS blocks with pipe-separated rows.',
      'If there are no findings, reply with (none) only. Do not include prose explanations.',
    ]),
  }),
  LargeTurnCount: 300,
  LargeReadTurns: 10,
  KnownContext: 32768,
  TurnsWithTwelveRead: 14,
  ReadTwelve: 12,
  TurnsWithTwentyTwoRead: 24,
  ReadTwentyTwo: 22,
  MaxRecent: 20,
  FewChars: 9,
  MigratedStoryPrompt: ScribeAnalyzer.storyPrompt({
    forbidCategories: ScribeWorldStateBridge.Settings.MigratedForbiddenCategories,
  }),
});
const MarkerPattern = new RegExp(`${BudgetSuite.MarkerPrefix}(\\d+)`, 'gu');

/**
 * @param {string} text
 * @returns {number[]}
 */
function markersIn(text) {
  const found = new Set();
  for (const match of text.matchAll(MarkerPattern)) {
    found.add(Number.parseInt(match[1], 10));
  }
  return [...found].sort((left, right) => left - right);
}

/**
 * @param {number} first
 * @param {number} last
 * @returns {number[]}
 */
function numberRange(first, last) {
  return Array.from({ length: last - first + 1 }, (unusedSlot, index) => first + index);
}

/**
 * @param {number} chars
 * @returns {(turnNumber: number) => number}
 */
function uniformBody(chars) {
  return () => chars;
}

/**
 * @param {{store: SqliteStore, campaign: object, rowan: object, mara: object, firstNumber: number, count: number, bodyCharsFor: (turnNumber: number) => number, blankTurnNumbers?: ReadonlyArray<number>}} options
 * @returns {Array<{id: string, seq: number, role: string}>}
 * @throws {Error}
 */
function importTurnRun({ store, campaign, rowan, mara, firstNumber, count, bodyCharsFor, blankTurnNumbers = [] }) {
  const witnessIds = [rowan.id, mara.id];
  const rows = Array.from({ length: count }, (unusedSlot, index) => {
    const turnNumber = firstNumber + index;
    const isPlayerTurn = turnNumber % 2 === 1;
    const marker = `${BudgetSuite.MarkerPrefix}${String(turnNumber).padStart(BudgetSuite.MarkerWidth, BudgetSuite.MarkerPad)} `;
    const body = blankTurnNumbers.includes(turnNumber)
      ? BudgetSuite.Empty
      : marker + BudgetSuite.Filler.repeat(Math.max(0, bodyCharsFor(turnNumber) - marker.length));
    return {
      role: isPlayerTurn ? TurnRole.User : TurnRole.Assistant,
      mode: TurnMode.Normal,
      rawText: body,
      sceneNumber: 1,
      witnessIds,
      sceneStateBefore: campaign.sceneState,
      sceneStateAfter: campaign.sceneState,
      beats: [
        {
          speakerType: isPlayerTurn ? SpeakerType.Player : SpeakerType.Character,
          characterId: isPlayerTurn ? rowan.id : mara.id,
          speakerName: isPlayerTurn ? rowan.name : mara.name,
          text: body,
          witnessIds,
        },
      ],
    };
  });
  return store.importTurns(campaign.id, rows);
}

/**
 * @param {{store: SqliteStore, campaign: object, characters: ReadonlyArray<object>}} options
 * @returns {void}
 * @throws {Error}
 */
function seedSubjects({ store, campaign, characters }) {
  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, []);
  for (const character of characters) {
    ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: character.scribeSubjectId,
      name: character.name,
      aliases: character.aliases,
      kind: ScribeCategory.SubjectKinds.Character,
    });
    state = ScribeReplay.run(log, []);
  }
  store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: false });
}

/**
 * @param {{store: SqliteStore, campaignId: string, seqs: ReadonlyArray<number>}} options
 * @returns {void}
 * @throws {Error}
 */
function markRead({ store, campaignId, seqs }) {
  const loader = new ScribeService({ store });
  const loaded = loader.loadState(campaignId);
  const readMessages = loaded.messages.filter((message) => seqs.includes(message.position));
  ScribeLogCore.append(loaded.log, loaded.state, [], {
    messages: readMessages,
    origin: ScribeLogCore.Origin.Story,
    sources: new Map(loaded.messages.map((message) => [message.position, message])),
    results: new Map(readMessages.map((message) => [message.position, ScribeService.Settings.ReadResultStatus])),
  });
  store.saveScribeBook(campaignId, {
    bookJson: JSON.stringify(loaded.log),
    lastTurnSeq: Math.max(...seqs),
    dirty: false,
  });
}

/**
 * @param {{replyReserve?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, rowan: object, mara: object, vesper: object, corin: object}}
 * @throws {Error}
 */
function createBudgetCampaign({ replyReserve = BudgetSuite.ReplyReserve } = {}) {
  const seeded = createSeededCampaign({ scribeModel: BudgetSuite.Model });
  seeded.store.updateSettings({ replyReserve });
  return seeded;
}

/**
 * @param {string} tag
 * @returns {(payload: {messages: Array<{content: string}>}) => string}
 */
function factReplyFor(tag) {
  /**
   * @param {{messages: Array<{content: string}>}} payload
   * @returns {string}
   * @throws {TypeError}
   */
  return (payload) => {
    const [firstNumber] = markersIn(payload.messages[1].content);
    return [
      BudgetSuite.FactsHeading,
      [BudgetSuite.FactLabel, BudgetSuite.FactCategory, `${tag} ${firstNumber}`, `#${firstNumber}`].join(BudgetSuite.FieldSeparator),
    ].join(BudgetSuite.Newline);
  };
}

/**
 * @param {string} tag
 * @returns {(payload: {messages: Array<{content: string}>}) => {text: string, finishReason: string}}
 */
function cutOffReplyFor(tag) {
  /**
   * @param {{messages: Array<{content: string}>}} payload
   * @returns {{text: string, finishReason: string}}
   * @throws {TypeError}
   */
  return (payload) => ({ text: factReplyFor(tag)(payload), finishReason: FinishReason.Length });
}

/**
 * @param {{tag: string, observed: Array<{dirty: boolean, lastTurnSeq: number}>, store: SqliteStore, campaignId: string}} options
 * @returns {(payload: {messages: Array<{content: string}>}) => string}
 * @throws {Error}
 */
function recordingReplyFor({ tag, observed, store, campaignId }) {
  const loader = new ScribeService({ store });
  /**
   * @param {{messages: Array<{content: string}>}} payload
   * @returns {string}
   * @throws {Error}
   */
  return (payload) => {
    const { dirty, lastTurnSeq } = loader.loadState(campaignId);
    observed.push({ dirty, lastTurnSeq });
    return factReplyFor(tag)(payload);
  };
}

/**
 * @param {number} count
 * @param {() => string | object | ((payload: object) => string | object)} factory
 * @returns {Array<string | object | ((payload: object) => string | object)>}
 * @throws {Error}
 */
function repeatReply(count, factory) {
  return Array.from({ length: count }, () => factory());
}

/**
 * @param {number | null} contextLength
 * @returns {{contextLength: (modelId: string) => number | null, requested: string[]}}
 */
function createCatalogStub(contextLength) {
  const requested = [];
  return {
    requested,
    /**
     * @param {string} modelId
     * @returns {number | null}
     */
    contextLength(modelId) {
      requested.push(modelId);
      return contextLength;
    },
  };
}

/**
 * @param {{replyReserve: number, chars: number, charsPerToken: number}} options
 * @returns {number}
 */
function contextLengthForChars({ replyReserve, chars, charsPerToken }) {
  return replyReserve + Math.ceil(chars / charsPerToken);
}

/**
 * @param {{call: {messages: Array<{content: string}>}, userText?: string, systemPrompt: string, contextLength: number | null, replyReserve: number, charsPerToken: number}} options
 * @returns {boolean}
 * @throws {RangeError | TypeError}
 */
function requestFits({ call, userText = call.messages[1].content, systemPrompt, contextLength, replyReserve, charsPerToken }) {
  const budget = RequestBudget.create({ contextLength, replyReserve, charsPerToken });
  return budget.fits(budget.estimate(systemPrompt), userText);
}

/**
 * @param {string} batchPrompt
 * @param {string} previousOutput
 * @returns {string}
 * @throws {TypeError}
 */
function repairPromptFor(batchPrompt, previousOutput) {
  return FormatRepair.buildUserPrompt({
    repairInstructions: ScribeService.Settings.RepairLines,
    invalidOutput: previousOutput,
    originalUserPrompt: batchPrompt,
  });
}

/**
 * @param {{turnCount: number, bodyCharsFor: (turnNumber: number) => number}} options
 * @returns {Promise<number>}
 * @throws {Error}
 */
async function probeScribePromptChars({ turnCount, bodyCharsFor }) {
  const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
  try {
    seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
    importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: turnCount, bodyCharsFor });
    const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
    await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });
    return calls[0].messages[1].content.length;
  } finally {
    store.close();
  }
}

/**
 * @param {{store: SqliteStore, campaignId: string}} options
 * @returns {number}
 * @throws {Error}
 */
function readCount({ store, campaignId }) {
  return Object.keys(new ScribeService({ store }).loadState(campaignId).log.read).length;
}

describe('Budget-aware Scribe batching', () => {
  it('rejects an invalid modelCatalog in both services and accepts null or an object with contextLength()', () => {
    const store = new SqliteStore(':memory:');
    try {
      const scribeService = new ScribeService({ store });
      for (const invalidCatalog of BudgetSuite.InvalidCatalogs) {
        assert.throws(() => new ScribeService({ store, modelCatalog: invalidCatalog }), TypeError);
        assert.throws(() => new PedantService({ store, scribeService, modelCatalog: invalidCatalog }), TypeError);
      }
      const validCatalog = createCatalogStub(null);
      assert.doesNotThrow(() => new ScribeService({ store, modelCatalog: null }));
      assert.doesNotThrow(() => new ScribeService({ store, modelCatalog: validCatalog }));
      assert.doesNotThrow(() => new PedantService({ store, scribeService, modelCatalog: null }));
      assert.doesNotThrow(() => new PedantService({ store, scribeService, modelCatalog: validCatalog }));
    } finally {
      store.close();
    }
  });

  it('splits 45 unread turns into batches of 20, 20 and 5, sends the reply cap, persists between batches and totals the result', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 45, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const initial = new ScribeService({ store }).loadState(campaign.id);
      const expectedFirstPrompt = ScribeAnalyzer.input(initial.state, initial.player, initial.messages.slice(0, 20), null, campaign.premise);

      const observed = [];
      const { client, calls } = createFakeClient(repeatReply(3, () => {
        return recordingReplyFor({ tag: BudgetSuite.KeptTag, observed, store, campaignId: campaign.id });
      }));
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(calls.length, 3);
      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [
        numberRange(1, 20),
        numberRange(21, 40),
        numberRange(41, 45),
      ]);
      for (const call of calls) {
        assert.equal(
          call.max_tokens,
          ScribeService.Settings.MaxOutputTokens + Math.min(
            OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
            ScribeService.Settings.MaxReasoningHeadroom,
          ),
        );
        assert.equal(call.messages[0].content, BudgetSuite.MigratedStoryPrompt);
      }
      assert.equal(calls[0].messages[1].content, expectedFirstPrompt);
      assert.deepEqual(observed, [
        { dirty: false, lastTurnSeq: 0 },
        { dirty: true, lastTurnSeq: 20 },
        { dirty: true, lastTurnSeq: 40 },
      ]);

      const saved = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(saved.dirty, false);
      assert.equal(saved.lastTurnSeq, 45);
      assert.equal(Object.keys(saved.log.read).length, 45);
      assert.equal(result.updated, true);
      assert.equal(result.lastTurnSeq, 45);
      assert.equal(result.state.facts.filter((fact) => fact.text.includes(BudgetSuite.KeptTag)).length, 3);
      assert.equal(result.state.scenes.length, 3);
      assert.equal(result.scenesAdded, 3);
      assert.equal(result.operationsAdded, 6);
      assert.equal(Object.isFrozen(result.refused), true);
    } finally {
      store.close();
    }
  });

  it('aggregates refused operations over all batches into one frozen list', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client } = createFakeClient(repeatReply(2, () => {
        /**
         * @param {{messages: Array<{content: string}>}} payload
         * @returns {string}
         * @throws {TypeError}
         */
        return (payload) => {
          const [firstNumber] = markersIn(payload.messages[1].content);
          return [
            BudgetSuite.FactsHeading,
            [BudgetSuite.FactLabel, BudgetSuite.FactCategory, `${BudgetSuite.KeptTag} ${firstNumber}`, `#${BudgetSuite.OutsideCite}`].join(BudgetSuite.FieldSeparator),
          ].join(BudgetSuite.Newline);
        };
      }));
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(result.refused.length, 2);
      assert.equal(Object.isFrozen(result.refused), true);
      assert.deepEqual(
        result.refused.map((entry) => entry.operation.text),
        [`${BudgetSuite.KeptTag} 1`, `${BudgetSuite.KeptTag} 21`],
      );
    } finally {
      store.close();
    }
  });

  it('limits batches only by MaxBatchTurns when the catalog has no context length, and asks the catalog for the Scribe model each batch', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.BodyChars) });
      const catalog = createCatalogStub(null);
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      await new ScribeService({ store, client, modelCatalog: catalog }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content).length), [20, 5]);
      assert.deepEqual(catalog.requested, [BudgetSuite.Model, BudgetSuite.Model]);
    } finally {
      store.close();
    }
  });

  it('keeps the request text of a fully fitting update identical to the unbatched prompt', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 4, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const initial = new ScribeService({ store }).loadState(campaign.id);
      const expectedPrompt = ScribeAnalyzer.input(initial.state, initial.player, initial.messages, null, campaign.premise);
      const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(BudgetSuite.HugeContext) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.equal(calls.length, 1);
      assert.equal(calls[0].messages[0].content, BudgetSuite.MigratedStoryPrompt);
      assert.equal(calls[0].messages[1].content, expectedPrompt);
    } finally {
      store.close();
    }
  });

  it('shrinks batches under a tight context and recomputes the budget when the measured characters per token drop between batches', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      const probeChars = await probeScribePromptChars({ turnCount: 20, bodyCharsFor: uniformBody(BudgetSuite.BodyChars) });
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: Math.floor(BudgetSuite.TightFactor * (BudgetSuite.MigratedStoryPrompt.length + probeChars)),
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 30, bodyCharsFor: uniformBody(BudgetSuite.BodyChars) });

      /**
       * @returns {void}
       * @throws {Error}
       */
      const lowerRatio = () => {
        store.recordSpend({
          campaignId: campaign.id,
          stage: SpendStage.Scribe,
          model: BudgetSuite.Model,
          promptChars: BudgetSuite.LoweredPromptChars,
          promptTokens: BudgetSuite.LoweredPromptTokens,
        });
      };
      const { client, calls } = createFakeClient(repeatReply(30, () => {
        /**
         * @param {{messages: Array<{content: string}>}} payload
         * @returns {string}
         * @throws {Error}
         */
        return (payload) => {
          if (calls.length === 1) {
            lowerRatio();
          }
          return factReplyFor(BudgetSuite.KeptTag)(payload);
        };
      }));
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      const sizes = calls.map((call) => markersIn(call.messages[1].content).length);
      assert.equal(sizes.reduce((total, size) => total + size, 0), 30);
      assert.equal(sizes[0] > 1 && sizes[0] < 20, true);
      assert.equal(sizes[1] < sizes[0], true);
      calls.forEach((call, index) => {
        assert.equal(
          requestFits({
            call,
            systemPrompt: BudgetSuite.MigratedStoryPrompt,
            contextLength,
            replyReserve: ScribeService.Settings.MaxOutputTokens,
            charsPerToken: index === 0 ? BudgetSuite.StartingCharsPerToken : BudgetSuite.LoweredCharsPerToken,
          }),
          true,
        );
        assert.equal(
          call.max_tokens,
          ScribeService.Settings.MaxOutputTokens + Math.min(
            OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
            ScribeService.Settings.MaxReasoningHeadroom,
          ),
        );
      });
      assert.equal(readCount({ store, campaignId: campaign.id }), 30);
    } finally {
      store.close();
    }
  });

  it('throws before any call when one turn cannot fit, including when the context length is not above the reply cap', async () => {
    for (const contextLength of [BudgetSuite.ReplyReserve, BudgetSuite.BelowReserveContext]) {
      const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
      try {
        seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
        importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 2, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
        const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
        await assert.rejects(
          new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
            campaignId: campaign.id,
          }),
          (error) => {
            assert.equal(error instanceof RangeError, true);
            assert.match(error.message, /Scribe prompt for turn #1 exceeds/);
            assert.match(error.message, /> 0 input budget/);
            return true;
          },
        );
        assert.equal(calls.length, 0);
        assert.equal(readCount({ store, campaignId: campaign.id }), 0);
      } finally {
        store.close();
      }
    }
  });

  it('keeps an earlier batch saved when a later single turn cannot fit, and leaves that turn unread', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      const smallChars = await probeScribePromptChars({ turnCount: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: BudgetSuite.MigratedStoryPrompt.length
          + repairPromptFor(BudgetSuite.Filler.repeat(smallChars), BudgetSuite.Empty).length
          + BudgetSuite.RepairBaseMarginChars,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: 1,
        count: 2,
        bodyCharsFor: (turnNumber) => (turnNumber === 1 ? BudgetSuite.SmallBodyChars : BudgetSuite.HugeBodyChars),
      });
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      await assert.rejects(
        new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
          campaignId: campaign.id,
        }),
        /Scribe prompt for turn #2 exceeds/,
      );

      assert.equal(calls.length, 1);
      const saved = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(saved.dirty, true);
      assert.equal(saved.lastTurnSeq, 1);
      assert.equal(Object.keys(saved.log.read).length, 1);
    } finally {
      store.close();
    }
  });

  it('honours upToSeq in the middle of the unread turns and then continues with the rest', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 45, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient(repeatReply(3, () => factReplyFor(BudgetSuite.KeptTag)));
      const service = new ScribeService({ store, client });
      const partial = await service.updateMemory({ campaignId: campaign.id, upToSeq: 30 });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [numberRange(1, 20), numberRange(21, 30)]);
      assert.equal(partial.lastTurnSeq, 30);
      assert.equal(new ScribeService({ store }).loadState(campaign.id).dirty, false);

      await service.updateMemory({ campaignId: campaign.id });
      assert.deepEqual(markersIn(calls[2].messages[1].content), numberRange(31, 45));
      assert.equal(readCount({ store, campaignId: campaign.id }), 45);
    } finally {
      store.close();
    }
  });

  it('batches unread turns that have gaps in seq and gives every turn exactly one scene without overlap', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 30, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      markRead({ store, campaignId: campaign.id, seqs: [1, 2, 11, 12, 29, 30] });
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [
        [...numberRange(3, 10), ...numberRange(13, 24)],
        numberRange(25, 28),
      ]);
      const sortedScenes = [...result.state.scenes].sort((left, right) => left.firstPosition - right.firstPosition);
      assert.equal(sortedScenes.length, 2);
      assert.equal(result.scenesAdded, 2);
      for (let sceneIndex = 1; sceneIndex < sortedScenes.length; sceneIndex += 1) {
        assert.equal(sortedScenes[sceneIndex].firstPosition > sortedScenes[sceneIndex - 1].lastPosition, true);
      }
      for (const seq of numberRange(1, 30)) {
        assert.notEqual(ScribeKnowledge.sceneAt(result.state, seq), null);
      }
      assert.equal(readCount({ store, campaignId: campaign.id }), 30);
    } finally {
      store.close();
    }
  });

  it('stops before the next call when the signal is aborted before the first batch, with nothing read', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 4, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      await assert.rejects(
        new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id, signal: { aborted: true } }),
        (error) => {
          assert.equal(error.name, AbortError.Settings.Name);
          assert.equal(error.message, ScribeService.Settings.AbortMessage);
          return true;
        },
      );
      assert.equal(calls.length, 0);
      assert.equal(readCount({ store, campaignId: campaign.id }), 0);
    } finally {
      store.close();
    }
  });

  it('stops between batches on abort, keeping the saved batch and not calling the model again', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const signal = { aborted: false };
      const originalSave = store.saveScribeBook.bind(store);
      /**
       * @param {string} campaignId
       * @param {{bookJson: string, lastTurnSeq: number, dirty: boolean}} payload
       * @returns {unknown}
       * @throws {Error}
       */
      store.saveScribeBook = (campaignId, payload) => {
        const saved = originalSave(campaignId, payload);
        signal.aborted = true;
        return saved;
      };
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      await assert.rejects(
        new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id, signal }),
        (error) => {
          assert.equal(error.name, AbortError.Settings.Name);
          return true;
        },
      );

      assert.equal(calls.length, 1);
      const saved = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(saved.dirty, true);
      assert.equal(saved.lastTurnSeq, 20);
      assert.equal(Object.keys(saved.log.read).length, 20);
    } finally {
      store.close();
    }
  });

  it('surfaces an abort raised during a call and keeps the earlier batch', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 45, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const signal = { aborted: false };
      const { client, calls } = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        /**
         * @param {{messages: Array<{content: string}>}} payload
         * @returns {string}
         */
        (payload) => {
          signal.aborted = true;
          return factReplyFor(BudgetSuite.KeptTag)(payload);
        },
        factReplyFor(BudgetSuite.KeptTag),
      ]);
      await assert.rejects(
        new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id, signal }),
        (error) => {
          assert.equal(error.name, AbortError.Settings.Name);
          return true;
        },
      );

      assert.equal(calls.length, 2);
      const saved = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(saved.dirty, true);
      assert.equal(saved.lastTurnSeq, 20);
    } finally {
      store.close();
    }
  });

  it('keeps batch 1 when batch 2 fails, leaves batch 2 unread, and a second run finishes with dirty false', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client: failingClient, calls: failingCalls } = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        BudgetSuite.Garbage,
        BudgetSuite.Garbage,
      ]);
      await assert.rejects(
        new ScribeService({ store, client: failingClient }).updateMemory({ campaignId: campaign.id }),
        /repair retry/i,
      );
      assert.equal(failingCalls.length, 3);
      const interrupted = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(interrupted.dirty, true);
      assert.equal(interrupted.lastTurnSeq, 20);
      assert.equal(Object.keys(interrupted.log.read).length, 20);

      const { client: resumeClient, calls: resumeCalls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      const resumed = await new ScribeService({ store, client: resumeClient }).updateMemory({ campaignId: campaign.id });
      assert.deepEqual(markersIn(resumeCalls[0].messages[1].content), numberRange(21, 25));
      assert.equal(resumed.lastTurnSeq, 25);
      assert.equal(new ScribeService({ store }).loadState(campaign.id).dirty, false);
      assert.equal(readCount({ store, campaignId: campaign.id }), 25);
    } finally {
      store.close();
    }
  });

  it('adds the missing scenes of read turns before, inside and after the batches exactly once', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 30, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      markRead({ store, campaignId: campaign.id, seqs: [1, 2, 11, 12, 29, 30] });
      const { client } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      const spans = result.state.scenes
        .map((scene) => [scene.firstPosition, scene.lastPosition])
        .sort((left, right) => left[0] - right[0]);
      assert.deepEqual(spans, [[1, 24], [25, 30]]);
    } finally {
      store.close();
    }
  });
});

describe('Scribe repair retry under the context budget', () => {
  it('sends the repair prompt text unchanged with the reply cap when everything fits', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([BudgetSuite.Garbage, factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(calls.length, 2);
      const expectedScribeTokens = ScribeService.Settings.MaxOutputTokens + Math.min(
        OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
        ScribeService.Settings.MaxReasoningHeadroom,
      );
      assert.equal(calls[0].max_tokens, expectedScribeTokens);
      assert.equal(calls[1].max_tokens, expectedScribeTokens);
      const expectedRepair = [
        ...ScribeRepairFeedback.buildInstructions({
          baseLines: ScribeService.Settings.RepairLines,
          refused: ScribeAnswer.parseStory(BudgetSuite.Garbage).refused,
        }),
        BudgetSuite.Empty,
        FormatRepair.Settings.PreviousOutputHeading,
        BudgetSuite.Garbage,
        BudgetSuite.Empty,
        FormatRepair.Settings.OriginalInputHeading,
        calls[0].messages[1].content,
      ].join(BudgetSuite.Newline);
      assert.equal(calls[1].messages[1].content, expectedRepair);
    } finally {
      store.close();
    }
  });

  it('trims an oversized invalid reply so the repair request fits, and still repairs the batch', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      const promptChars = await probeScribePromptChars({ turnCount: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: BudgetSuite.MigratedStoryPrompt.length + 2 * promptChars + BudgetSuite.RepairBaseMarginChars + BudgetSuite.RepairSlackChars,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const oversizedReply = [
        BudgetSuite.InvalidHead,
        BudgetSuite.Filler.repeat(BudgetSuite.OversizedInvalidChars),
        BudgetSuite.InvalidTail,
      ].join(BudgetSuite.Space);
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([oversizedReply, factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.equal(calls.length, 2);
      const repairContent = calls[1].messages[1].content;
      assert.equal(repairContent.includes(BudgetSuite.InvalidHead), true);
      assert.equal(repairContent.includes(BudgetSuite.InvalidTail), false);
      assert.equal(repairContent.length < oversizedReply.length, true);
      assert.equal(
        requestFits({
          call: calls[1],
          systemPrompt: BudgetSuite.MigratedStoryPrompt,
          contextLength,
          replyReserve: ScribeService.Settings.MaxOutputTokens,
          charsPerToken: BudgetSuite.StartingCharsPerToken,
        }),
        true,
      );
      assert.equal(
        calls[1].max_tokens,
        ScribeService.Settings.MaxOutputTokens + Math.min(
          OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
          ScribeService.Settings.MaxReasoningHeadroom,
        ),
      );
      assert.equal(readCount({ store, campaignId: campaign.id }), 1);
    } finally {
      store.close();
    }
  });

  it('repairs a batch that fills the budget to within a few tokens: the repair call is made, fits, carries the reply cap and every turn ends up read', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      const promptChars = await probeScribePromptChars({ turnCount: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: BudgetSuite.MigratedStoryPrompt.length
          + repairPromptFor(BudgetSuite.Filler.repeat(promptChars), BudgetSuite.Empty).length
          + BudgetSuite.FewChars,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([BudgetSuite.Garbage, factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.equal(calls.length, 2);
      assert.equal(
        calls[1].max_tokens,
        ScribeService.Settings.MaxOutputTokens + Math.min(
          OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
          ScribeService.Settings.MaxReasoningHeadroom,
        ),
      );
      assert.equal(calls[1].messages[1].content.startsWith(ScribeService.Settings.RepairLines[0]), true);
      assert.equal(
        requestFits({
          call: calls[1],
          systemPrompt: BudgetSuite.MigratedStoryPrompt,
          contextLength,
          replyReserve: ScribeService.Settings.MaxOutputTokens,
          charsPerToken: BudgetSuite.StartingCharsPerToken,
        }),
        true,
      );
      assert.equal(readCount({ store, campaignId: campaign.id }), 1);
    } finally {
      store.close();
    }
  });
});

describe('Scribe answers cut off at the reply length cap', () => {
  it('discards a cut-off answer for four turns, halves the batch size for the rest of the run and never raises it again', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 4, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const observed = [];
      const { client, calls } = createFakeClient([
        cutOffReplyFor(BudgetSuite.DiscardedTag),
        recordingReplyFor({ tag: BudgetSuite.KeptTag, observed, store, campaignId: campaign.id }),
        recordingReplyFor({ tag: BudgetSuite.KeptTag, observed, store, campaignId: campaign.id }),
      ]);
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [
        numberRange(1, 4),
        numberRange(1, 2),
        numberRange(3, 4),
      ]);
      assert.deepEqual(observed, [
        { dirty: false, lastTurnSeq: 0 },
        { dirty: true, lastTurnSeq: 2 },
      ]);
      assert.equal(readCount({ store, campaignId: campaign.id }), 4);
      assert.equal(result.lastTurnSeq, 4);
      assert.equal(result.state.facts.some((fact) => fact.text.includes(BudgetSuite.DiscardedTag)), false);
      assert.equal(JSON.stringify(result.log).includes(BudgetSuite.DiscardedTag), false);
      assert.equal(result.state.facts.filter((fact) => fact.text.includes(BudgetSuite.KeptTag)).length, 2);
      assert.equal(result.scenesAdded, 2);
    } finally {
      store.close();
    }
  });

  it('throws a RangeError for a cut-off single turn and keeps the earlier batch saved as dirty', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 21, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        cutOffReplyFor(BudgetSuite.DiscardedTag),
      ]);
      const expectedMessage = `Scribe answer for turn #21 was cut off at the Scribe output cap (${ScribeService.Settings.MaxOutputTokens} tokens) on ${BudgetSuite.Model}.`;
      await assert.rejects(
        new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id }),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(error.message, expectedMessage);
          return true;
        },
      );

      assert.equal(calls.length, 2);
      const saved = new ScribeService({ store }).loadState(campaign.id);
      assert.equal(saved.dirty, true);
      assert.equal(saved.lastTurnSeq, 20);
      assert.equal(Object.keys(saved.log.read).length, 20);
      assert.equal(JSON.stringify(saved.log).includes(BudgetSuite.DiscardedTag), false);
    } finally {
      store.close();
    }
  });

  it('discards a cut-off repair reply and asks the batch again with one turn, saving nothing from either discarded reply', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 2, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([
        BudgetSuite.Garbage,
        cutOffReplyFor(BudgetSuite.DiscardedTag),
        factReplyFor(BudgetSuite.KeptTag),
        factReplyFor(BudgetSuite.KeptTag),
      ]);
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [
        numberRange(1, 2),
        numberRange(1, 2),
        [1],
        [2],
      ]);
      assert.equal(calls[1].messages[1].content.includes(BudgetSuite.Garbage), true);
      assert.equal(calls[2].messages[1].content.includes(BudgetSuite.Garbage), false);
      assert.equal(JSON.stringify(result.log).includes(BudgetSuite.DiscardedTag), false);
      assert.equal(JSON.stringify(result.log).includes(BudgetSuite.Garbage), false);
      assert.equal(readCount({ store, campaignId: campaign.id }), 2);
    } finally {
      store.close();
    }
  });

  it('gives up after five cut-off calls for twenty turns, halving 20, 10, 5, 2 and 1, with nothing read', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 20, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient(repeatReply(5, () => cutOffReplyFor(BudgetSuite.DiscardedTag)));
      await assert.rejects(
        new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id }),
        /Scribe answer for turn #1 was cut off/,
      );

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content).length), [20, 10, 5, 2, 1]);
      assert.equal(readCount({ store, campaignId: campaign.id }), 0);
      assert.equal(new ScribeService({ store }).loadState(campaign.id).dirty, false);
    } finally {
      store.close();
    }
  });
});

describe('Pedant context capping', () => {
  /**
   * @param {{turnCount: number, bodyCharsFor: (turnNumber: number) => number, readSeqs?: ReadonlyArray<number>, blankTurnNumbers?: ReadonlyArray<number>}} options
   * @returns {{store: SqliteStore, campaign: object, scribeService: ScribeService, replyTurn: object}}
   * @throws {Error}
   */
  function createPedantCampaign({ turnCount, bodyCharsFor, readSeqs = [], blankTurnNumbers = [] }) {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
    const imported = importTurnRun({
      store,
      campaign,
      rowan,
      mara,
      firstNumber: 1,
      count: turnCount,
      bodyCharsFor,
      blankTurnNumbers,
    });
    if (readSeqs.length > 0) {
      markRead({ store, campaignId: campaign.id, seqs: readSeqs });
    }
    return {
      store,
      campaign,
      scribeService: new ScribeService({ store }),
      replyTurn: store.getTurn(campaign.id, imported.at(-1).id),
    };
  }

  /**
   * @param {{turnCount: number, bodyCharsFor: (turnNumber: number) => number, modelCatalog?: object | null, readSeqs?: ReadonlyArray<number>, blankTurnNumbers?: ReadonlyArray<number>}} options
   * @returns {Promise<{calls: Array<{max_tokens: number, messages: Array<{content: string}>}>, content: string, messages: readonly object[]}>}
   * @throws {Error}
   */
  async function runPedant({ turnCount, bodyCharsFor, modelCatalog = null, readSeqs = [], blankTurnNumbers = [] }) {
    const { store, campaign, scribeService, replyTurn } = createPedantCampaign({
      turnCount,
      bodyCharsFor,
      readSeqs,
      blankTurnNumbers,
    });
    try {
      const { client, calls } = createFakeClient([BudgetSuite.PedantNone]);
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog });
      await pedantService.checkTurn({ campaignId: campaign.id, turn: replyTurn });
      return { calls, content: calls[0].messages[1].content, messages: scribeService.loadState(campaign.id).messages };
    } finally {
      store.close();
    }
  }

  /**
   * @param {string} content
   * @param {string} heading
   * @param {string} nextHeading
   * @returns {string}
   */
  function sectionOf(content, heading, nextHeading) {
    const start = content.indexOf(heading);
    if (start === -1) {
      return BudgetSuite.Empty;
    }
    return content.slice(start, content.indexOf(nextHeading, start));
  }

  it('keeps the request text of a fully fitting check in the original section order and bodies', async () => {
    const { store, campaign, scribeService, replyTurn } = createPedantCampaign({
      turnCount: 6,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      readSeqs: [1, 2],
    });
    try {
      const { client, calls } = createFakeClient([BudgetSuite.PedantNone]);
      const pedantService = new PedantService({
        store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      });
      await pedantService.checkTurn({ campaignId: campaign.id, turn: replyTurn });

      const { messages, player } = scribeService.loadState(campaign.id);
      const content = calls[0].messages[1].content;
      const tail = [
        ScribeAnalyzer.section(BudgetSuite.Heading.Recent, [ScribeIntakeAdapter.transcript(messages.slice(0, 2))]),
        ScribeAnalyzer.section(BudgetSuite.Heading.Since, [ScribeIntakeAdapter.transcript(messages.slice(2, 5))]),
        ScribeAnalyzer.section(
          `${BudgetSuite.Heading.Reply}6${PedantService.Settings.Heading.ReplyClose}`,
          [ScribeIntakeAdapter.transcript(messages.slice(5))],
        ),
      ].join(BudgetSuite.BlankLine);
      assert.equal(calls[0].messages[0].content, PedantService.buildSystemPrompt({ includeScratchpad: true }));
      assert.equal(content.startsWith(ScribeAnalyzer.section(BudgetSuite.Heading.Player, [player])), true);
      assert.equal(content.endsWith(tail), true);
      const order = [
        BudgetSuite.Heading.Player,
        BudgetSuite.Heading.Roster,
        BudgetSuite.Heading.Ledger,
        BudgetSuite.Heading.Unknown,
        BudgetSuite.Heading.Recent,
        BudgetSuite.Heading.Since,
        BudgetSuite.Heading.Reply,
      ].map((heading) => content.indexOf(heading));
      assert.deepEqual(order, [...order].sort((left, right) => left - right));
      assert.equal(order.includes(-1), false);
      assert.equal(
        calls[0].max_tokens,
        Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens),
      );
    } finally {
      store.close();
    }
  });

  it('caps the since-section to the newest contiguous turns inside the context length and sends the reply cap', async () => {
    const pedantReserve = Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens);
    const pedantPrompt = PedantService.buildSystemPrompt({ includeScratchpad: true });
    const probeShort = await runPedant({ turnCount: 2, bodyCharsFor: uniformBody(BudgetSuite.PedantBodyChars) });
    const probeLong = await runPedant({ turnCount: 4, bodyCharsFor: uniformBody(BudgetSuite.PedantBodyChars) });
    const turnChars = (probeLong.content.length - probeShort.content.length) / 2;
    const mandatoryChars = probeShort.content.length - turnChars;
    const contextLength = contextLengthForChars({
      replyReserve: pedantReserve,
      chars: pedantPrompt.length + mandatoryChars + BudgetSuite.PedantTightTurns * turnChars,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });

    const run = await runPedant({
      turnCount: 52,
      bodyCharsFor: uniformBody(BudgetSuite.PedantBodyChars),
      modelCatalog: createCatalogStub(contextLength),
    });

    const sinceMarkers = markersIn(sectionOf(run.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply));
    assert.deepEqual(sinceMarkers, numberRange(47, 51));
    const extraText = ScribeIntakeAdapter.transcript([run.messages[45]]);
    assert.equal(
      requestFits({
        call: run.calls[0],
        userText: run.content + BudgetSuite.BlankLine + extraText,
        systemPrompt: pedantPrompt,
        contextLength,
        replyReserve: pedantReserve,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      }),
      false,
    );
    assert.equal(
      requestFits({
        call: run.calls[0],
        systemPrompt: pedantPrompt,
        contextLength,
        replyReserve: pedantReserve,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      }),
      true,
    );
    assert.equal(
      run.calls[0].max_tokens,
      pedantReserve,
    );
  });

  it('caps the since-section at 20000 characters when the model has no context length, keeping the newest contiguous turns', async () => {
    const { store, campaign, scribeService, replyTurn } = createPedantCampaign({
      turnCount: 52,
      bodyCharsFor: uniformBody(BudgetSuite.PedantBodyChars),
    });
    try {
      const { client, calls } = createFakeClient([BudgetSuite.PedantNone]);
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog: createCatalogStub(null) });
      await pedantService.checkTurn({ campaignId: campaign.id, turn: replyTurn });

      const earlier = scribeService.loadState(campaign.id).messages.slice(0, 51);
      let expectedCount = 0;
      while (ScribeIntakeAdapter.transcript(earlier.slice(-(expectedCount + 1))).length <= BudgetSuite.FallbackChars) {
        expectedCount += 1;
      }
      const content = calls[0].messages[1].content;
      assert.equal(expectedCount > 1 && expectedCount < 51, true);
      assert.deepEqual(
        markersIn(sectionOf(content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)),
        numberRange(52 - expectedCount, 51),
      );
      assert.equal(content.includes(BudgetSuite.Heading.Recent), false);
      assert.equal(
        calls[0].max_tokens,
        Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens),
      );
    } finally {
      store.close();
    }
  });

  it('throws a RangeError before any call when the mandatory sections alone exceed the context length', async () => {
    const { store, campaign, scribeService, replyTurn } = createPedantCampaign({
      turnCount: 4,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
    });
    try {
      const { client, calls } = createFakeClient([BudgetSuite.PedantNone]);
      const pedantReserve = Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens);
      const pedantService = new PedantService({
        store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(pedantReserve + BudgetSuite.TinyInputTokens),
      });
      await assert.rejects(
        pedantService.checkTurn({ campaignId: campaign.id, turn: replyTurn }),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.match(error.message, /Pedant mandatory prompt exceeds/);
          assert.equal(error.message.includes(BudgetSuite.Model), true);
          return true;
        },
      );
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('never leaves a hole in either section: an oversized turn ends the walk and older small turns are dropped', async () => {
    const run = await runPedant({
      turnCount: 10,
      bodyCharsFor: (turnNumber) => (turnNumber === 4 ? BudgetSuite.HugeBodyChars : BudgetSuite.SmallBodyChars),
      modelCatalog: createCatalogStub(null),
      readSeqs: numberRange(1, 7),
    });

    const recentMarkers = markersIn(sectionOf(run.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since));
    const sinceMarkers = markersIn(sectionOf(run.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply));
    assert.deepEqual(recentMarkers, [5, 6, 7]);
    assert.deepEqual(sinceMarkers, [8, 9]);

    const sinceHole = await runPedant({
      turnCount: 8,
      bodyCharsFor: (turnNumber) => (turnNumber === 4 ? BudgetSuite.HugeBodyChars : BudgetSuite.SmallBodyChars),
      modelCatalog: createCatalogStub(null),
    });
    assert.deepEqual(
      markersIn(sectionOf(sinceHole.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)),
      [5, 6, 7],
    );
  });

  it('enforces the MinRecentMessages floor on known context while keeping only the single newest huge recent message when context length is null', async () => {
    /**
     * @param {number} turnNumber
     * @returns {number}
     */
    const hugeNewest = (turnNumber) => {
      return turnNumber === 3 || turnNumber === 4 ? BudgetSuite.HugeBodyChars : BudgetSuite.SmallBodyChars;
    };
    const unlimited = await runPedant({
      turnCount: 6,
      bodyCharsFor: hugeNewest,
      modelCatalog: null,
      readSeqs: numberRange(1, 4),
    });
    const unlimitedRecent = markersIn(sectionOf(unlimited.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since));
    assert.deepEqual(unlimitedRecent, [4]);
    assert.deepEqual(markersIn(sectionOf(unlimited.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)), [5]);

    const limited = await runPedant({
      turnCount: 6,
      bodyCharsFor: hugeNewest,
      modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      readSeqs: numberRange(1, 4),
    });
    assert.deepEqual(markersIn(sectionOf(limited.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since)), [3, 4]);
  });

  it('keeps system plus user text inside the context length with both sections filled, SINCE taking the room before RECENT', async () => {
    const run = await runPedant({
      turnCount: BudgetSuite.LargeTurnCount,
      bodyCharsFor: uniformBody(BudgetSuite.PedantBodyChars),
      modelCatalog: createCatalogStub(BudgetSuite.KnownContext),
      readSeqs: numberRange(1, BudgetSuite.LargeReadTurns),
    });

    assert.equal(
      requestFits({
        call: run.calls[0],
        systemPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
        contextLength: BudgetSuite.KnownContext,
        replyReserve: Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens),
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      }),
      true,
    );
    const recentMarkers = markersIn(sectionOf(run.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since));
    const sinceMarkers = markersIn(sectionOf(run.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply));
    assert.equal(recentMarkers.length < BudgetSuite.MaxRecent, true);
    assert.equal(sinceMarkers.length > 0, true);
    assert.equal(sinceMarkers.at(-1), BudgetSuite.LargeTurnCount - 1);
    assert.deepEqual(sinceMarkers, numberRange(sinceMarkers[0], BudgetSuite.LargeTurnCount - 1));
  });

  it('omits the RECENT heading when the recent read messages have an empty transcript', async () => {
    const run = await runPedant({
      turnCount: 4,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      modelCatalog: null,
      readSeqs: [1, 2],
      blankTurnNumbers: [1, 2],
    });

    assert.equal(run.content.includes(BudgetSuite.Heading.Recent), false);
    assert.deepEqual(markersIn(sectionOf(run.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)), [3]);
  });

  it('packs the SINCE section at its edges: everything fits, nothing fits, and a single newest message', async () => {
    const everything = await runPedant({
      turnCount: 6,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
    });
    assert.deepEqual(
      markersIn(sectionOf(everything.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)),
      numberRange(1, 5),
    );

    const nothing = await runPedant({
      turnCount: 4,
      bodyCharsFor: (turnNumber) => (turnNumber === 3 ? BudgetSuite.HugeBodyChars : BudgetSuite.SmallBodyChars),
      modelCatalog: null,
    });
    assert.deepEqual(markersIn(sectionOf(nothing.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)), []);

    const single = await runPedant({
      turnCount: 2,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      modelCatalog: null,
    });
    assert.deepEqual(markersIn(sectionOf(single.content, BudgetSuite.Heading.Since, BudgetSuite.Heading.Reply)), [1]);
  });

  it('keeps all twelve small read messages in RECENT and caps twenty-two read messages to the newest twenty', async () => {
    const twelveRun = await runPedant({
      turnCount: BudgetSuite.TurnsWithTwelveRead,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      modelCatalog: null,
      readSeqs: numberRange(1, BudgetSuite.ReadTwelve),
    });

    assert.deepEqual(
      markersIn(sectionOf(twelveRun.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since)),
      numberRange(1, BudgetSuite.ReadTwelve),
    );

    const twentyTwoRun = await runPedant({
      turnCount: BudgetSuite.TurnsWithTwentyTwoRead,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      modelCatalog: null,
      readSeqs: numberRange(1, BudgetSuite.ReadTwentyTwo),
    });

    assert.deepEqual(
      markersIn(sectionOf(twentyTwoRun.content, BudgetSuite.Heading.Recent, BudgetSuite.Heading.Since)),
      numberRange(BudgetSuite.ReadTwentyTwo - BudgetSuite.MaxRecent + 1, BudgetSuite.ReadTwentyTwo),
    );
  });

  it('names the model, the estimate and the input budget in the mandatory-overflow message', async () => {
    const { store, campaign, scribeService, replyTurn } = createPedantCampaign({
      turnCount: 4,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
    });
    try {
      const { client } = createFakeClient([BudgetSuite.PedantNone]);
      const pedantReserve = Math.min(BudgetSuite.ReplyReserve, PedantService.Settings.MaxOutputTokens);
      const pedantService = new PedantService({
        store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(pedantReserve + BudgetSuite.TinyInputTokens),
      });
      await assert.rejects(
        pedantService.checkTurn({ campaignId: campaign.id, turn: replyTurn }),
        (error) => {
          const expectedPattern = new RegExp(
            `^Pedant mandatory prompt exceeds ${BudgetSuite.Model} context limit \\((\\d+) estimated tokens > ${BudgetSuite.TinyInputTokens} input budget\\)\\.$`,
            'u',
          );
          assert.match(error.message, expectedPattern);
          assert.equal(Number.parseInt(error.message.match(expectedPattern)[1], 10) > BudgetSuite.TinyInputTokens, true);
          return true;
        },
      );
    } finally {
      store.close();
    }
  });
});

describe('Scribe fix round: cut-off shapes, state between batches, constants and constructors', () => {
  it('asks a cut-off answer that does not parse again with fewer turns, without a repair call', async () => {
    for (const cutOffText of [BudgetSuite.Garbage, BudgetSuite.Empty]) {
      const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
      try {
        if (cutOffText === BudgetSuite.Empty) {
          store.updateCampaign(campaign.id, {
            sampling: {
              scribe: {
                ...campaign.sampling.scribe,
                reasoning: ReasoningEffort.None,
              },
            },
          });
        }
        seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
        importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 2, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
        const { client, calls } = createFakeClient([
          { text: cutOffText, finishReason: FinishReason.Length },
          factReplyFor(BudgetSuite.KeptTag),
          factReplyFor(BudgetSuite.KeptTag),
        ]);
        await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

        assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [[1, 2], [1], [2]]);
        assert.equal(readCount({ store, campaignId: campaign.id }), 2);
      } finally {
        store.close();
      }
    }
  });

  it('keeps the lowered ceiling after an accepted batch: 40 turns with a cut-off first answer give 20 then four batches of ten', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 40, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient([
        cutOffReplyFor(BudgetSuite.DiscardedTag),
        ...repeatReply(4, () => factReplyFor(BudgetSuite.KeptTag)),
      ]);
      await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content).length), [20, 10, 10, 10, 10]);
      assert.equal(readCount({ store, campaignId: campaign.id }), 40);
    } finally {
      store.close();
    }
  });

  it('builds a later batch from the state left by the earlier one', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(calls[0].messages[1].content.includes(`${BudgetSuite.KeptTag} 1`), false);
      assert.equal(calls[1].messages[1].content.includes(`${BudgetSuite.KeptTag} 1`), true);
    } finally {
      store.close();
    }
  });

  it('reports the highest read turn as lastTurnSeq when later turns were already read', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 30, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      markRead({ store, campaignId: campaign.id, seqs: [...numberRange(1, 24), 29, 30] });
      const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.deepEqual(markersIn(calls[0].messages[1].content), numberRange(25, 28));
      assert.equal(result.lastTurnSeq, 30);
      assert.equal(new ScribeService({ store }).loadState(campaign.id).lastTurnSeq, 30);
    } finally {
      store.close();
    }
  });

  it('writes pending character subject updates once in a two-batch run', async () => {
    const { store, campaign, rowan, mara } = createBudgetCampaign();
    try {
      store.updateCharacter(campaign.id, rowan.id, { scribeSubjectId: null });
      store.updateCharacter(campaign.id, mara.id, { scribeSubjectId: null });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 25, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      let updateCalls = 0;
      const originalUpdate = store.updateCharacter.bind(store);
      /**
       * @param {string} campaignId
       * @param {string} characterId
       * @param {object} patch
       * @returns {object}
       * @throws {Error}
       */
      store.updateCharacter = (campaignId, characterId, patch) => {
        updateCalls += 1;
        return originalUpdate(campaignId, characterId, patch);
      };
      const { client, calls } = createFakeClient(repeatReply(2, () => factReplyFor(BudgetSuite.KeptTag)));
      await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(calls.length, 2);
      assert.equal(updateCalls, 2);
    } finally {
      store.close();
    }
  });

  it('states the exact Scribe prompt-too-large message with the estimate computed from the repair-sized request', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: 1, bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars) });
      const initial = new ScribeService({ store }).loadState(campaign.id);
      const batchPrompt = ScribeAnalyzer.input(initial.state, initial.player, initial.messages, null, campaign.premise);
      const budget = RequestBudget.create({
        contextLength: null,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const usedTokens = budget.estimate(BudgetSuite.MigratedStoryPrompt)
        + budget.estimate(repairPromptFor(batchPrompt, BudgetSuite.Empty));
      const { client } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      await assert.rejects(
        new ScribeService({ store, client, modelCatalog: createCatalogStub(ScribeService.Settings.MaxOutputTokens) }).updateMemory({
          campaignId: campaign.id,
        }),
        (error) => {
          assert.equal(
            error.message,
            `Scribe prompt for turn #1 exceeds ${BudgetSuite.Model} context limit (${usedTokens} estimated tokens > 0 input budget). Switch to a larger-context Scribe model.`,
          );
          return true;
        },
      );
    } finally {
      store.close();
    }
  });

  it('rejects a function carrying a contextLength property and accepts a class instance with a contextLength method', () => {
    const store = new SqliteStore(':memory:');
    try {
      const scribeService = new ScribeService({ store });
      const functionCatalog = Object.assign(() => null, { contextLength: () => null });
      const StubCatalog = class {
        /**
         * @returns {number | null}
         */
        contextLength() {
          return null;
        }
      };
      assert.throws(() => new ScribeService({ store, modelCatalog: functionCatalog }), TypeError);
      assert.throws(() => new PedantService({ store, scribeService, modelCatalog: functionCatalog }), TypeError);
      assert.doesNotThrow(() => new ScribeService({ store, modelCatalog: new StubCatalog() }));
      assert.doesNotThrow(() => new PedantService({ store, scribeService, modelCatalog: new StubCatalog() }));
    } finally {
      store.close();
    }
  });

  it('freezes both Settings objects and pins their values', () => {
    assert.equal(Object.isFrozen(ScribeService.Settings), true);
    assert.equal(Object.isFrozen(ScribeService.Settings.RepairLines), true);
    assert.equal(Object.isFrozen(PedantService.Settings), true);
    assert.equal(Object.isFrozen(PedantService.Settings.Heading), true);
    assert.equal(Object.isFrozen(PedantService.Settings.OuterQuotePairs), true);
    assert.equal(Object.isFrozen(PedantService.Settings.NegationWords), true);
    assert.equal(Object.isFrozen(PedantService.Settings.SingleCloseQuotes), true);
    assert.equal(Object.isFrozen(PedantService.Settings.ScratchpadReasoningEfforts), true);
    assert.deepEqual(ScribeService.Settings, BudgetSuite.ExpectedScribeSettings);
    assert.deepEqual(PedantService.Settings, BudgetSuite.ExpectedPedantSettings);
  });
});

describe('Scribe repair room and trimming edges', () => {
  /**
   * @param {{turnCount: number, bodyChars: number}} options
   * @returns {{store: SqliteStore, campaign: object, loaded: object}}
   * @throws {Error}
   */
  function createRepairFixture({ turnCount, bodyChars }) {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
    importTurnRun({ store, campaign, rowan, mara, firstNumber: 1, count: turnCount, bodyCharsFor: uniformBody(bodyChars) });
    return { store, campaign, loaded: new ScribeService({ store }).loadState(campaign.id) };
  }

  it('leaves room for the repair request of a multi-turn batch: three turns are asked one by one and the repair fits', async () => {
    const { store, campaign, loaded } = createRepairFixture({ turnCount: 3, bodyChars: BudgetSuite.TurnChars });
    try {
      const twoTurnPrompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages.slice(0, 2), null, campaign.premise);
      const oneTurnPrompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages.slice(0, 1), null, campaign.premise);
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: BudgetSuite.MigratedStoryPrompt.length + twoTurnPrompt.length + BudgetSuite.RepairRoomChars,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const budget = RequestBudget.create({
        contextLength,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const systemTokens = budget.estimate(BudgetSuite.MigratedStoryPrompt);
      assert.equal(budget.fits(systemTokens, twoTurnPrompt), true);
      assert.equal(budget.fits(systemTokens, repairPromptFor(twoTurnPrompt, BudgetSuite.Empty)), false);
      assert.equal(budget.fits(systemTokens, repairPromptFor(oneTurnPrompt, BudgetSuite.Empty)), true);

      const { client, calls } = createFakeClient([
        BudgetSuite.Garbage,
        ...repeatReply(3, () => factReplyFor(BudgetSuite.KeptTag)),
      ]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.deepEqual(calls.map((call) => markersIn(call.messages[1].content)), [[1], [1], [2], [3]]);
      assert.equal(calls[1].messages[1].content.startsWith(ScribeService.Settings.RepairLines[0]), true);
      assert.equal(
        requestFits({
          call: calls[1],
          systemPrompt: BudgetSuite.MigratedStoryPrompt,
          contextLength,
          replyReserve: ScribeService.Settings.MaxOutputTokens,
          charsPerToken: BudgetSuite.StartingCharsPerToken,
        }),
        true,
      );
      assert.equal(readCount({ store, campaignId: campaign.id }), 3);
    } finally {
      store.close();
    }
  });

  it('stops before any call when a single turn fits only without the repair header', async () => {
    const { store, campaign, loaded } = createRepairFixture({ turnCount: 1, bodyChars: BudgetSuite.TurnChars });
    try {
      const prompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages, null, campaign.premise);
      const contextLength = contextLengthForChars({
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        chars: BudgetSuite.MigratedStoryPrompt.length + prompt.length + BudgetSuite.RepairRoomChars,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const budget = RequestBudget.create({
        contextLength,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const systemTokens = budget.estimate(BudgetSuite.MigratedStoryPrompt);
      const repairTokens = systemTokens + budget.estimate(repairPromptFor(prompt, BudgetSuite.Empty));
      assert.equal(budget.limitTokens > 0, true);
      assert.equal(systemTokens + budget.estimate(prompt) <= budget.limitTokens, true);
      assert.equal(repairTokens > budget.limitTokens, true);

      const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
      await assert.rejects(
        new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
          campaignId: campaign.id,
        }),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(
            error.message,
            `Scribe prompt for turn #1 exceeds ${BudgetSuite.Model} context limit (${repairTokens} estimated tokens > ${budget.limitTokens} input budget). Switch to a larger-context Scribe model.`,
          );
          return true;
        },
      );
      assert.equal(calls.length, 0);
    } finally {
      store.close();
    }
  });

  it('shortens a trimmed answer that rounding leaves one estimated token over the budget', async () => {
    const { store, campaign, loaded } = createRepairFixture({ turnCount: 1, bodyChars: BudgetSuite.RoundingBodyChars });
    try {
      store.updateCampaign(campaign.id, { premise: BudgetSuite.Empty });
      store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Scribe,
        model: BudgetSuite.Model,
        promptChars: BudgetSuite.RoundingRatioChars,
        promptTokens: BudgetSuite.RoundingRatioTokens,
      });
      const prompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages, null, BudgetSuite.Empty);
      const base = repairPromptFor(prompt, BudgetSuite.Empty);
      const roundingCharsPerToken = BudgetSuite.RoundingRatioChars / BudgetSuite.RoundingRatioTokens;
      const estimator = RequestBudget.create({
        contextLength: null,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken: roundingCharsPerToken,
      });
      const systemTokens = estimator.estimate(BudgetSuite.MigratedStoryPrompt);
      const limitTokens = systemTokens + estimator.estimate(base) + BudgetSuite.RoundingRoomTokens;
      const contextLength = ScribeService.Settings.MaxOutputTokens + limitTokens;
      const roomChars = Math.floor(BudgetSuite.RoundingRoomTokens * roundingCharsPerToken);
      assert.equal(systemTokens + estimator.estimate(base + BudgetSuite.Filler.repeat(roomChars)) > limitTokens, true);

      const { client, calls } = createFakeClient([BudgetSuite.Garbage.repeat(3), factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.equal(calls.length, 2);
      assert.equal(
        requestFits({
          call: calls[1],
          systemPrompt: BudgetSuite.MigratedStoryPrompt,
          contextLength,
          replyReserve: ScribeService.Settings.MaxOutputTokens,
          charsPerToken: roundingCharsPerToken,
        }),
        true,
      );
      assert.equal(readCount({ store, campaignId: campaign.id }), 1);
    } finally {
      store.close();
    }
  });

  it('never cuts a surrogate pair in half when trimming the invalid answer', async () => {
    const { store, campaign, loaded } = createRepairFixture({ turnCount: 1, bodyChars: BudgetSuite.SmallBodyChars });
    try {
      const prompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages, null, campaign.premise);
      const estimator = RequestBudget.create({
        contextLength: null,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const limitTokens = estimator.estimate(BudgetSuite.MigratedStoryPrompt)
        + estimator.estimate(repairPromptFor(prompt, BudgetSuite.Empty))
        + BudgetSuite.SurrogateRoomTokens;
      const contextLength = ScribeService.Settings.MaxOutputTokens + limitTokens;
      const roomChars = BudgetSuite.SurrogateRoomTokens * BudgetSuite.StartingCharsPerToken;
      const answer = BudgetSuite.Filler.repeat(roomChars - 1) + BudgetSuite.AstralChar.repeat(roomChars);
      assert.equal(answer.slice(0, roomChars).isWellFormed(), false);
      const charsPerToken = RequestBudget.charsPerToken({ store, model: BudgetSuite.Model });
      const budget = RequestBudget.create({
        contextLength,
        replyReserve: ScribeService.Settings.MaxOutputTokens,
        charsPerToken,
      });
      const systemTokens = budget.estimate(BudgetSuite.MigratedStoryPrompt);
      const serviceRoomChars = Math.floor(
        (budget.limitTokens - systemTokens - budget.estimate(repairPromptFor(prompt, BudgetSuite.Empty))) * charsPerToken,
      );
      assert.equal(serviceRoomChars, roomChars);
      assert.equal(budget.fits(systemTokens, repairPromptFor(prompt, answer)), false);
      assert.equal(budget.fits(systemTokens, repairPromptFor(prompt, answer.slice(0, roomChars))), true);

      const { client, calls } = createFakeClient([answer, factReplyFor(BudgetSuite.KeptTag)]);
      await new ScribeService({ store, client, modelCatalog: createCatalogStub(contextLength) }).updateMemory({
        campaignId: campaign.id,
      });

      assert.equal(calls.length, 2);
      const repairContent = calls[1].messages[1].content;
      const previousStart = repairContent.indexOf(FormatRepair.Settings.PreviousOutputHeading)
        + FormatRepair.Settings.PreviousOutputHeading.length;
      const previousEnd = repairContent.indexOf(FormatRepair.Settings.OriginalInputHeading);
      assert.equal(repairContent.slice(previousStart, previousEnd).isWellFormed(), true);
      assert.equal(
        requestFits({
          call: calls[1],
          systemPrompt: BudgetSuite.MigratedStoryPrompt,
          contextLength,
          replyReserve: ScribeService.Settings.MaxOutputTokens,
          charsPerToken: BudgetSuite.StartingCharsPerToken,
        }),
        true,
      );
      assert.equal(readCount({ store, campaignId: campaign.id }), 1);
    } finally {
      store.close();
    }
  });
});

describe('Context budget wiring', () => {
  it('passes the active model catalog to both background services in server.mjs', () => {
    const serverSource = fs.readFileSync(new URL('../src/server.mjs', import.meta.url), 'utf8');
    for (const serviceName of BudgetSuite.WiredServices) {
      const construction = new RegExp(`new ${serviceName}\\(\\{[^}]*modelCatalog: activeModelCatalog`, 'u');
      assert.match(serverSource, construction);
    }
  });

  it('keeps the Narrator source on its output-format line', () => {
    const narratorSource = fs.readFileSync(new URL('../src/engine/Narrator.mjs', import.meta.url), 'utf8');
    assert.equal(narratorSource.includes(BudgetSuite.NarratorShapeLine), true);
  });
});

describe('Player narration in the Scribe intake', () => {
  const NarrationSuite = Object.freeze({
    PlayerName: 'Rowan',
    CharacterName: 'Mara',
    PlayerSpeech: 'Rowan checks the shutter.',
    PlayerNarration: 'Her hair turns white.',
    AssistantNarration: 'Rain taps the shutters.',
    CharacterSpeech: 'The lock holds.',
    PlayerCharacterId: 'char-1',
    CharacterId: 'char-2',
    UserTurnId: 'turn-1',
    AssistantTurnId: 'turn-2',
    FirstSeq: 1,
    SecondSeq: 2,
    BeatSeq: 1,
    SceneNumber: 1,
    FirstMessage: 0,
    SecondMessage: 1,
    SecondBlock: 2,
    FirstBlock: 1,
    NarratorLinePrefix: `"${SpeakerType.label(SpeakerType.Narrator)}" is`,
    NextLineOffset: 1,
    NotFound: -1,
    PlayerNarrationExplained: `"${SpeakerLabel.PlayerNarratorName}" lines are the player's own narration.`,
    ReplayLog: Object.freeze([]),
  });

  /**
   * @param {string} speakerType
   * @param {string} speakerName
   * @param {string} text
   * @param {string | null} characterId
   * @returns {{seq: number, speakerType: string, characterId: string | null, speakerName: string, text: string}}
   * @throws {TypeError}
   */
  function narrationBeat(speakerType, speakerName, text, characterId) {
    return { seq: NarrationSuite.BeatSeq, speakerType, characterId, speakerName, text, witnessIds: [] };
  }

  /**
   * @param {{id: string, seq: number, role: string, beats: Array<object>}} turn
   * @returns {object}
   * @throws {TypeError}
   */
  function narrationTurn({ id, seq, role, beats }) {
    return {
      id,
      seq,
      role,
      mode: TurnMode.Normal,
      sceneNumber: NarrationSuite.SceneNumber,
      witnessIds: [],
      sceneStateAfter: null,
      beats,
    };
  }

  it("the Scribe intake marks the player's narration", () => {
    const narratorName = SpeakerType.label(SpeakerType.Narrator);
    const playerSpeechBeat = narrationBeat(
      SpeakerType.Player,
      NarrationSuite.PlayerName,
      NarrationSuite.PlayerSpeech,
      NarrationSuite.PlayerCharacterId,
    );
    const playerNarrationBeat = narrationBeat(SpeakerType.Narrator, narratorName, NarrationSuite.PlayerNarration, null);
    const userNarrationTurn = narrationTurn({
      id: NarrationSuite.UserTurnId,
      seq: NarrationSuite.FirstSeq,
      role: TurnRole.User,
      beats: [playerNarrationBeat],
    });
    const assistantNarrationTurn = narrationTurn({
      id: NarrationSuite.AssistantTurnId,
      seq: NarrationSuite.SecondSeq,
      role: TurnRole.Assistant,
      beats: [playerNarrationBeat],
    });

    const single = ScribeIntakeAdapter.fromTurns([userNarrationTurn, assistantNarrationTurn]);
    assert.equal(
      single.messages[NarrationSuite.FirstMessage].text,
      HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NarrationSuite.PlayerNarration),
    );
    assert.equal(
      single.messages[NarrationSuite.SecondMessage].text,
      HistoryMessageText.speakerLine(SpeakerType.label(SpeakerType.Narrator), NarrationSuite.PlayerNarration),
    );
    assert.equal(
      single.messages[NarrationSuite.FirstMessage].fingerprint,
      single.messages[NarrationSuite.SecondMessage].fingerprint,
    );
    assert.notEqual(
      single.messages[NarrationSuite.FirstMessage].text,
      single.messages[NarrationSuite.SecondMessage].text,
    );

    const playerSpeechTurn = narrationTurn({
      id: NarrationSuite.UserTurnId,
      seq: NarrationSuite.FirstSeq,
      role: TurnRole.User,
      beats: [playerSpeechBeat],
    });
    assert.equal(
      ScribeIntakeAdapter.fromTurns([playerSpeechTurn]).messages[NarrationSuite.FirstMessage].text,
      HistoryMessageText.speakerLine(NarrationSuite.PlayerName + SpeakerLabel.Settings.PlayerSuffix, NarrationSuite.PlayerSpeech),
    );

    const mixedUserTurn = narrationTurn({
      id: NarrationSuite.UserTurnId,
      seq: NarrationSuite.FirstSeq,
      role: TurnRole.User,
      beats: [playerSpeechBeat, playerNarrationBeat],
    });
    const mixedAssistantTurn = narrationTurn({
      id: NarrationSuite.AssistantTurnId,
      seq: NarrationSuite.SecondSeq,
      role: TurnRole.Assistant,
      beats: [
        narrationBeat(SpeakerType.Narrator, narratorName, NarrationSuite.AssistantNarration, null),
        narrationBeat(
          SpeakerType.Character,
          NarrationSuite.CharacterName,
          NarrationSuite.CharacterSpeech,
          NarrationSuite.CharacterId,
        ),
      ],
    });
    const multi = ScribeIntakeAdapter.fromTurns([mixedUserTurn, mixedAssistantTurn], {
      playerName: NarrationSuite.PlayerName,
    });
    const state = ScribeReplay.run(ScribeLogCore.create(), NarrationSuite.ReplayLog);
    const userInput = ScribeAnalyzer.input(state, multi.player, [multi.messages[NarrationSuite.FirstMessage]]);
    const analyzerSettings = ScribeAnalyzer.Settings;
    assert.equal(
      userInput.includes(
        `${analyzerSettings.BlockOpen}${NarrationSuite.SecondBlock}${analyzerSettings.BlockClose}${HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NarrationSuite.PlayerNarration)}`,
      ),
      true,
    );
    const assistantInput = ScribeAnalyzer.input(state, multi.player, [multi.messages[NarrationSuite.SecondMessage]]);
    assert.equal(
      assistantInput.includes(
        `${analyzerSettings.BlockOpen}${NarrationSuite.FirstBlock}${analyzerSettings.BlockClose}${HistoryMessageText.speakerLine(SpeakerType.label(SpeakerType.Narrator), NarrationSuite.AssistantNarration)}`,
      ),
      true,
    );
    assert.equal(
      assistantInput.includes(HistoryMessageText.speakerLine(SpeakerLabel.PlayerNarratorName, NarrationSuite.AssistantNarration)),
      false,
    );
  });

  it("the Analyzer prompt explains the player's narration", () => {
    const promptLines = ScribeAnalyzer.Settings.PromptLines;
    const narratorIndex = promptLines.findIndex((line) => line.startsWith(NarrationSuite.NarratorLinePrefix));
    assert.notEqual(narratorIndex, NarrationSuite.NotFound);
    assert.equal(
      promptLines[narratorIndex + NarrationSuite.NextLineOffset],
      NarrationSuite.PlayerNarrationExplained,
    );
  });
});

describe('Player overrules in the Scribe', () => {
  const OverruleSuite = Object.freeze({
    Quote: '"',
    BlankPremise: '   ',
    TurnCount: 1,
    FirstNumber: 1,
    OnlyCall: 0,
    SystemMessage: 0,
    UserMessage: 1,
    OnlyLine: 1,
    TellInstruction: 'The harbour bell rang twice at dawn.',
  });

  /**
   * @returns {{store: SqliteStore, campaign: object}}
   * @throws {Error}
   */
  function createOverruleFixture() {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
    importTurnRun({
      store,
      campaign,
      rowan,
      mara,
      firstNumber: OverruleSuite.FirstNumber,
      count: OverruleSuite.TurnCount,
      bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
    });
    return { store, campaign };
  }

  /**
   * @param {SqliteStore} store
   * @returns {{service: ScribeService, calls: Array<object>}}
   * @throws {Error}
   */
  function scriptedScribe(store) {
    const { client, calls } = createFakeClient([factReplyFor(BudgetSuite.KeptTag)]);
    return { service: new ScribeService({ store, client }), calls };
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} options
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async function updateOnce({ store, campaign }) {
    const { service, calls } = scriptedScribe(store);
    await service.updateMemory({ campaignId: campaign.id });
    return calls;
  }

  /**
   * @param {{store: SqliteStore, campaign: object}} options
   * @returns {Promise<Array<object>>}
   * @throws {Error}
   */
  async function tellOnce({ store, campaign }) {
    const { service, calls } = scriptedScribe(store);
    await service.tellPreview({ campaignId: campaign.id, instruction: OverruleSuite.TellInstruction });
    return calls;
  }

  /**
   * @param {Array<object>} calls
   * @param {string} prompt
   * @param {string} premise
   * @returns {void}
   * @throws {Error}
   */
  function assertCarriesPremise(calls, prompt, premise) {
    const headings = ScribeAnalyzer.Settings.Headings;
    const system = calls[OverruleSuite.OnlyCall].messages[OverruleSuite.SystemMessage].content;
    const user = calls[OverruleSuite.OnlyCall].messages[OverruleSuite.UserMessage].content;
    const quotedPrefix = `${OverruleSuite.Quote}${PlayerOverrules.Settings.Prefix}${OverruleSuite.Quote}`;
    const premiseSection = ScribeAnalyzer.section(headings.Premise, [premise]);

    assert.equal(system, prompt);
    assert.equal(
      system.split(ScribeAnalyzer.Settings.Newline).filter((line) => line.includes(quotedPrefix)).length,
      OverruleSuite.OnlyLine,
    );
    assert.equal(user.includes(premiseSection), true);
    assert.equal(user.indexOf(headings.Player) < user.indexOf(premiseSection), true);
    assert.equal(user.indexOf(premiseSection) < user.indexOf(headings.Subjects), true);
  }

  /**
   * @param {Array<object>} calls
   * @returns {void}
   * @throws {Error}
   */
  function assertNoPremise(calls) {
    const user = calls[OverruleSuite.OnlyCall].messages[OverruleSuite.UserMessage].content;

    assert.equal(user.includes(ScribeAnalyzer.Settings.Headings.Premise), false);
  }

  it('the Scribe request carries the campaign premise and the overrule instruction', async () => {
    const { store, campaign } = createOverruleFixture();
    try {
      assertCarriesPremise(await updateOnce({ store, campaign }), BudgetSuite.MigratedStoryPrompt, campaign.premise);
    } finally {
      store.close();
    }
  });

  it('a Tell request carries the campaign premise and the overrule instruction', async () => {
    const { store, campaign } = createOverruleFixture();
    try {
      assertCarriesPremise(await tellOnce({ store, campaign }), ScribeAnalyzer.NotesPrompt, campaign.premise);
    } finally {
      store.close();
    }
  });

  it('a blank premise sends no premise section in a Tell request', async () => {
    const { store, campaign } = createOverruleFixture();
    try {
      store.updateCampaign(campaign.id, { premise: OverruleSuite.BlankPremise });
      assertNoPremise(await tellOnce({ store, campaign }));
    } finally {
      store.close();
    }
  });

  it('a blank premise sends no premise section', async () => {
    const { store, campaign } = createOverruleFixture();
    try {
      store.updateCampaign(campaign.id, { premise: OverruleSuite.BlankPremise });
      assertNoPremise(await updateOnce({ store, campaign }));
    } finally {
      store.close();
    }
  });
});

describe('Per-slot sampling forwarding across Scribe, Pedant, Muse, and BrainRoundService', () => {
  const SamplingSuite = Object.freeze({
    MinPKey: 'min_p',
    FrequencyPenaltyKey: 'frequency_penalty',
    PresencePenaltyKey: 'presence_penalty',
    ReasoningKey: 'reasoning',
    Zero: 0,
    FirstIndex: 0,
    SecondIndex: 1,
    LastIndex: -1,
    TwoCalls: 2,
    ThreeCalls: 3,
    FirstTurn: 1,
    SecondTurn: 2,
    SingleCount: 1,
    RoundInitialTurns: SqliteStore.Settings.BrainRoundTurnsMin,
    RoundNextTurnStart: SqliteStore.Settings.BrainRoundTurnsMin + 1,
    RoundExtraTurns: SqliteStore.Settings.BrainRoundTurnsMin + 2,
    SecondRoundStart: 2 * SqliteStore.Settings.BrainRoundTurnsMin + 3,
    BrainModel: 'openai/gpt-4.1',
    ScribeModel: 'openai/gpt-4.1-mini',
    TellInstruction: 'The harbor lantern is broken.',
    TellReply: '=== FACTS\nRowan | trait | carries a brass key\n',
    SummaryReply: '<summary>Mara guarded the harbor ledger.</summary>',
    RoundNoneReply: '<none/>',
    ThreadId: 'T1',
    ThreadText: 'Mara promised to inspect the harbor lock.',
    MuseReply: '<suggestion>@: A watch bell rings near the harbor lock.</suggestion>',
    ScribeCaseOne: Object.freeze({
      temperature: 0,
      minP: 0.07,
      frequencyPenalty: 0.25,
      presencePenalty: -0.15,
      reasoning: ReasoningEffort.Low,
    }),
    ScribeCaseTwo: Object.freeze({
      temperature: 0.25,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: 0,
      reasoning: ReasoningEffort.Default,
    }),
    PedantMuseCaseOne: Object.freeze({
      temperature: 0,
      minP: null,
      frequencyPenalty: 0.2,
      presencePenalty: 0.1,
      reasoning: ReasoningEffort.Minimal,
    }),
    PedantMuseCaseTwo: Object.freeze({
      temperature: 0.15,
      minP: 0,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Default,
    }),
    BrainCaseOne: Object.freeze({
      brainRound: Object.freeze({
        temperature: 0,
        minP: 0.09,
        frequencyPenalty: 0.3,
        presencePenalty: -0.2,
        reasoning: ReasoningEffort.Medium,
      }),
      scribe: Object.freeze({
        temperature: 0.18,
        minP: null,
        frequencyPenalty: 0.05,
        presencePenalty: 0,
        reasoning: ReasoningEffort.None,
      }),
    }),
    BrainCaseTwo: Object.freeze({
      brainRound: Object.freeze({
        temperature: 0.45,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Default,
      }),
      scribe: Object.freeze({
        temperature: 0,
        minP: 0.03,
        frequencyPenalty: -0.1,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
    }),
    EmptyList: Object.freeze([]),
    EmptyTurnSummary: Object.freeze({
      readFromSeq: null,
      readToSeq: null,
      readTurns: 0,
      summarisedTurns: 0,
      skippedTurns: 0,
      droppedTags: 0,
      truncated: false,
      spendId: null,
    }),
  });

  /**
   * @param {object} payload
   * @param {{temperature: number, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}} expectedSampling
   * @returns {void}
   * @throws {Error}
   */
  function assertPayloadSampling(payload, expectedSampling) {
    assert.equal(payload.temperature, expectedSampling.temperature);
    if (expectedSampling.minP === null) {
      assert.equal(Object.hasOwn(payload, SamplingSuite.MinPKey), false);
    } else {
      assert.equal(payload.min_p, expectedSampling.minP);
    }
    if (expectedSampling.frequencyPenalty === null) {
      assert.equal(Object.hasOwn(payload, SamplingSuite.FrequencyPenaltyKey), false);
    } else {
      assert.equal(payload.frequency_penalty, expectedSampling.frequencyPenalty);
    }
    if (expectedSampling.presencePenalty === null) {
      assert.equal(Object.hasOwn(payload, SamplingSuite.PresencePenaltyKey), false);
    } else {
      assert.equal(payload.presence_penalty, expectedSampling.presencePenalty);
    }
    if (expectedSampling.reasoning === ReasoningEffort.Default) {
      assert.equal(Object.hasOwn(payload, SamplingSuite.ReasoningKey), false);
    } else {
      assert.deepEqual(payload.reasoning, { effort: expectedSampling.reasoning, exclude: true });
    }
  }

  it('forwards scribe sampling on ScribeService story, repair retry, and tellPreview calls', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.FirstTurn,
        count: SamplingSuite.SingleCount,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      store.updateCampaign(campaign.id, { sampling: { scribe: SamplingSuite.ScribeCaseOne } });

      const firstBatch = createFakeClient([
        BudgetSuite.Garbage,
        factReplyFor(BudgetSuite.KeptTag),
        SamplingSuite.TellReply,
      ]);
      const firstScribe = new ScribeService({ store, client: firstBatch.client });
      await firstScribe.updateMemory({ campaignId: campaign.id });
      await firstScribe.tellPreview({ campaignId: campaign.id, instruction: SamplingSuite.TellInstruction });

      assert.equal(firstBatch.calls.length, SamplingSuite.ThreeCalls);
      for (const callPayload of firstBatch.calls) {
        assertPayloadSampling(callPayload, SamplingSuite.ScribeCaseOne);
      }

      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.SecondTurn,
        count: SamplingSuite.SingleCount,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      store.updateCampaign(campaign.id, { sampling: { scribe: SamplingSuite.ScribeCaseTwo } });

      const secondBatch = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        SamplingSuite.TellReply,
      ]);
      const secondScribe = new ScribeService({ store, client: secondBatch.client });
      await secondScribe.updateMemory({ campaignId: campaign.id });
      await secondScribe.tellPreview({ campaignId: campaign.id, instruction: SamplingSuite.TellInstruction });

      assert.equal(secondBatch.calls.length, SamplingSuite.TwoCalls);
      for (const callPayload of secondBatch.calls) {
        assertPayloadSampling(callPayload, SamplingSuite.ScribeCaseTwo);
      }
    } finally {
      store.close();
    }
  });

  it('forwards scribe sampling on PedantService and MuseService calls including 0 and null', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      const imported = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.FirstTurn,
        count: SamplingSuite.SecondTurn,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      const loaded = new ScribeService({ store }).loadState(campaign.id);
      loaded.log.entries.push({
        sequence: loaded.log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [...SamplingSuite.EmptyList],
        operations: [
          {
            type: ScribeAnswer.Type.ThreadOpen,
            thread: SamplingSuite.ThreadId,
            text: SamplingSuite.ThreadText,
            cite: null,
            position: SamplingSuite.Zero,
          },
        ],
        withdrawn: false,
      });
      loaded.log.nextThread += SamplingSuite.SingleCount;
      loaded.log.nextSequence += SamplingSuite.SingleCount;
      loaded.log.revision += SamplingSuite.SingleCount;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: SamplingSuite.Zero,
        dirty: false,
      });
      const replyTurn = store.getTurn(campaign.id, imported.at(SamplingSuite.LastIndex).id);

      store.updateCampaign(campaign.id, {
        sampling: {
          scribe: SamplingSuite.PedantMuseCaseOne,
          pedant: SamplingSuite.PedantMuseCaseOne,
          muse: SamplingSuite.PedantMuseCaseOne,
        },
      });
      const firstBatch = createFakeClient([BudgetSuite.PedantNone, SamplingSuite.MuseReply]);
      const firstScribe = new ScribeService({ store });
      await new PedantService({ store, client: firstBatch.client, scribeService: firstScribe }).checkTurn({
        campaignId: campaign.id,
        turn: replyTurn,
      });
      await new MuseService({ store, client: firstBatch.client, scribeService: firstScribe }).suggestDevelopment({
        campaignId: campaign.id,
      });

      assert.equal(firstBatch.calls.length, SamplingSuite.TwoCalls);
      assertPayloadSampling(firstBatch.calls[SamplingSuite.FirstIndex], SamplingSuite.PedantMuseCaseOne);
      assertPayloadSampling(firstBatch.calls[SamplingSuite.SecondIndex], SamplingSuite.PedantMuseCaseOne);

      store.updateCampaign(campaign.id, {
        sampling: {
          scribe: SamplingSuite.PedantMuseCaseTwo,
          pedant: SamplingSuite.PedantMuseCaseTwo,
          muse: SamplingSuite.PedantMuseCaseTwo,
        },
      });
      const secondBatch = createFakeClient([BudgetSuite.PedantNone, SamplingSuite.MuseReply]);
      const secondScribe = new ScribeService({ store });
      await new PedantService({ store, client: secondBatch.client, scribeService: secondScribe }).checkTurn({
        campaignId: campaign.id,
        turn: replyTurn,
      });
      await new MuseService({ store, client: secondBatch.client, scribeService: secondScribe }).suggestDevelopment({
        campaignId: campaign.id,
      });

      assert.equal(secondBatch.calls.length, SamplingSuite.TwoCalls);
      assertPayloadSampling(secondBatch.calls[SamplingSuite.FirstIndex], SamplingSuite.PedantMuseCaseTwo);
      assertPayloadSampling(secondBatch.calls[SamplingSuite.SecondIndex], SamplingSuite.PedantMuseCaseTwo);
    } finally {
      store.close();
    }
  });

  it('forwards brainRound and scribe sampling in BrainRoundService round and summary calls', async () => {
    const { store, campaign, rowan, mara } = createSeededCampaign({ scribeModel: SamplingSuite.ScribeModel });
    try {
      store.updateSettings({
        brainRoundTurns: SamplingSuite.RoundInitialTurns,
      });
      store.updateCampaign(campaign.id, {
        models: {
          brainRound: SamplingSuite.BrainModel,
          scribe: SamplingSuite.ScribeModel,
        },
      });
      const modelAvailability = {
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      };
      const scribeService = new ScribeService({ store });
      const modelCatalog = createCatalogStub(null);

      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.FirstTurn,
        count: SamplingSuite.RoundInitialTurns,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      const initialPlanner = new BrainRoundService({
        store,
        client: createFakeClient(SamplingSuite.EmptyList).client,
        scribeService,
        modelCatalog,
        modelAvailability,
      });
      const initialPlan = initialPlanner.plan({ campaignId: campaign.id, characterIds: [mara.id] });
      const openedRound = store.createBrainRound(campaign.id, initialPlan);
      for (const row of openedRound.rows) {
        store.startBrainRoundCharacter(row.id);
        store.finishBrainRoundCharacter(row.id, {
          ...SamplingSuite.EmptyTurnSummary,
          proposals: SamplingSuite.EmptyList,
        });
      }
      store.endBrainRound(openedRound.round.id, RoundState.Done);

      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.RoundNextTurnStart,
        count: SamplingSuite.RoundExtraTurns,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      store.updateCampaign(campaign.id, { sampling: SamplingSuite.BrainCaseOne });

      const firstClient = createFakeClient([SamplingSuite.SummaryReply, SamplingSuite.RoundNoneReply], { store });
      const firstService = new BrainRoundService({
        store,
        client: firstClient.client,
        scribeService,
        modelCatalog,
        modelAvailability,
      });
      const firstPlan = firstService.plan({ campaignId: campaign.id, characterIds: [mara.id] });
      assert.deepEqual(firstPlan.roundSampling, SamplingSuite.BrainCaseOne.brainRound);
      assert.deepEqual(firstPlan.summarySampling, SamplingSuite.BrainCaseOne.scribe);

      await firstService.run({ campaignId: campaign.id, characterIds: [mara.id] });
      assert.equal(firstClient.calls.length, SamplingSuite.TwoCalls);
      assertPayloadSampling(firstClient.calls[SamplingSuite.FirstIndex], SamplingSuite.BrainCaseOne.scribe);
      assertPayloadSampling(firstClient.calls[SamplingSuite.SecondIndex], SamplingSuite.BrainCaseOne.brainRound);

      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: SamplingSuite.SecondRoundStart,
        count: SamplingSuite.RoundExtraTurns,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      store.updateCampaign(campaign.id, { sampling: SamplingSuite.BrainCaseTwo });

      const secondClient = createFakeClient([SamplingSuite.SummaryReply, SamplingSuite.RoundNoneReply], { store });
      const secondService = new BrainRoundService({
        store,
        client: secondClient.client,
        scribeService,
        modelCatalog,
        modelAvailability,
      });
      const secondPlan = secondService.plan({ campaignId: campaign.id, characterIds: [mara.id] });
      assert.deepEqual(secondPlan.roundSampling, SamplingSuite.BrainCaseTwo.brainRound);
      assert.deepEqual(secondPlan.summarySampling, SamplingSuite.BrainCaseTwo.scribe);

      await secondService.run({ campaignId: campaign.id, characterIds: [mara.id] });
      assert.equal(secondClient.calls.length, SamplingSuite.TwoCalls);
      assertPayloadSampling(secondClient.calls[SamplingSuite.FirstIndex], SamplingSuite.BrainCaseTwo.scribe);
      assertPayloadSampling(secondClient.calls[SamplingSuite.SecondIndex], SamplingSuite.BrainCaseTwo.brainRound);
    } finally {
      store.close();
    }
  });
});

const PER_CAMPAIGN_SCRIBE_SUITE = Object.freeze({
  CampaignBTitle: 'Scribe Beta',
  GlobalModels: Object.freeze({
    director: 'global/dir',
    composer: 'global/comp',
    main: 'global/main',
    recurring: 'global/rec',
    scribe: 'global/scribe',
    pedant: 'global/pedant',
    muse: 'global/muse',
    bookPass: 'global/book-pass',
    brainRound: 'global/brain',
  }),
  CampaignAModels: Object.freeze({
    scribe: 'camp-a/scribe',
    pedant: 'camp-a/pedant',
    muse: 'camp-a/muse',
    brainRound: 'camp-a/brain',
  }),
  CampaignBModels: Object.freeze({
    scribe: 'camp-b/scribe',
    pedant: 'camp-b/pedant',
    muse: 'camp-b/muse',
    brainRound: '',
  }),
  CampaignASampling: Object.freeze({
    scribe: Object.freeze({
      temperature: 0,
      minP: 0.05,
      frequencyPenalty: 0.1,
      presencePenalty: 0.2,
      reasoning: ReasoningEffort.Low,
    }),
    pedant: Object.freeze({
      temperature: 0.12,
      minP: 0.03,
      frequencyPenalty: 0.05,
      presencePenalty: 0.1,
      reasoning: ReasoningEffort.Minimal,
    }),
    muse: Object.freeze({
      temperature: 0.65,
      minP: 0.07,
      frequencyPenalty: 0.12,
      presencePenalty: 0.18,
      reasoning: ReasoningEffort.Minimal,
    }),
    brainRound: Object.freeze({
      temperature: 0.25,
      minP: 0.04,
      frequencyPenalty: -0.15,
      presencePenalty: 0.25,
      reasoning: ReasoningEffort.Medium,
    }),
  }),
  CampaignBSampling: Object.freeze({
    scribe: Object.freeze({
      temperature: 0.45,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    pedant: Object.freeze({
      temperature: 0.35,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.None,
    }),
    muse: Object.freeze({
      temperature: 0.8,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.None,
    }),
    brainRound: Object.freeze({
      temperature: 0.6,
      minP: 0.1,
      frequencyPenalty: 0.3,
      presencePenalty: -0.05,
      reasoning: ReasoningEffort.Default,
    }),
  }),
  RowanSlug: 'rowan-b',
  RowanName: 'Rowan',
  MaraSlug: 'mara-b',
  MaraName: 'Mara',
  TellReply: '=== FACTS\nRowan | trait | carries a bronze key\n',
  PedantNone: '=== CONTRADICTIONS\n',
  MuseReply: '<suggestion>@: A watch bell rings near the pier.</suggestion>',
  TellInstruction: 'The pier lantern flickers.',
  ThreadId: 'T1',
  ThreadText: 'Mara inspects the pier lock.',
  UserText: 'Rowan checks the lock.',
  MinPKey: 'min_p',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  TurnCount: SqliteStore.Settings.BrainRoundTurnsMin,
  ReplyReserve: 3000,
  CharsPerToken: 4,
  EmptyList: Object.freeze([]),
});

describe('Per-campaign models and sampling in ScribeService, PedantService, MuseService, and BrainRoundService', () => {
  it('isolates Campaign A and Campaign B models and sampling across Scribe, Pedant, Muse, and BrainRoundService', async () => {
    const suite = PER_CAMPAIGN_SCRIBE_SUITE;
    const { store, campaign: campA, rowan: rowanA, mara: maraA, vesper: vesperA, corin: corinA } = createSeededCampaign({
      scribeModel: suite.GlobalModels.scribe,
    });
    try {
      store.updateSettings({
        models: suite.GlobalModels,
        brainRoundTurns: suite.TurnCount,
      });
      store.updateCampaign(campA.id, {
        models: suite.CampaignAModels,
        sampling: suite.CampaignASampling,
      });

      const campB = store.createCampaign({
        title: suite.CampaignBTitle,
        models: suite.CampaignBModels,
        sampling: suite.CampaignBSampling,
      });
      const rowanB = store.createCharacter(campB.id, {
        slug: suite.RowanSlug,
        name: suite.RowanName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const maraB = store.createCharacter(campB.id, {
        slug: suite.MaraSlug,
        name: suite.MaraName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      store.updateCampaign(campB.id, { playerCharacterId: rowanB.id });

      seedSubjects({ store, campaign: campA, characters: [rowanA, maraA, vesperA, corinA] });
      seedSubjects({ store, campaign: campB, characters: [rowanB, maraB] });
      const turnsA = importTurnRun({
        store,
        campaign: campA,
        rowan: rowanA,
        mara: maraA,
        firstNumber: suite.One,
        count: suite.Two,
        bodyCharsFor: () => suite.UserText.length,
      });
      const turnsB = importTurnRun({
        store,
        campaign: campB,
        rowan: rowanB,
        mara: maraB,
        firstNumber: suite.One,
        count: suite.Two,
        bodyCharsFor: () => suite.UserText.length,
      });

      for (const targetCampaignId of [campA.id, campB.id]) {
        const loaded = new ScribeService({ store }).loadState(targetCampaignId);
        loaded.log.entries.push({
          sequence: loaded.log.nextSequence,
          kind: ScribeLogCore.Kind.Operator,
          origin: ScribeLogCore.Origin.Operator,
          messageIds: [...suite.EmptyList],
          operations: [
            {
              type: ScribeAnswer.Type.ThreadOpen,
              thread: suite.ThreadId,
              text: suite.ThreadText,
              cite: null,
              position: suite.Zero,
            },
          ],
          withdrawn: false,
        });
        loaded.log.nextThread += suite.One;
        loaded.log.nextSequence += suite.One;
        loaded.log.revision += suite.One;
        store.saveScribeBook(targetCampaignId, {
          bookJson: JSON.stringify(loaded.log),
          lastTurnSeq: suite.Zero,
          dirty: false,
        });
      }

      const batchA = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        suite.TellReply,
        suite.PedantNone,
        suite.MuseReply,
      ]);
      const scribeA = new ScribeService({ store, client: batchA.client });
      await scribeA.updateMemory({ campaignId: campA.id });
      await scribeA.tellPreview({ campaignId: campA.id, instruction: suite.TellInstruction });
      await new PedantService({ store, client: batchA.client, scribeService: scribeA }).checkTurn({
        campaignId: campA.id,
        turn: store.getTurn(campA.id, turnsA[suite.One].id),
      });
      await new MuseService({ store, client: batchA.client, scribeService: scribeA }).suggestDevelopment({
        campaignId: campA.id,
      });

      for (const scribeIndex of [suite.Zero, suite.One]) {
        const callPayload = batchA.calls[scribeIndex];
        assert.equal(callPayload.model, suite.CampaignAModels.scribe);
        assert.equal(callPayload.temperature, suite.CampaignASampling.scribe.temperature);
        assert.equal(callPayload.min_p, suite.CampaignASampling.scribe.minP);
      }
      assert.equal(batchA.calls[suite.Two].model, suite.CampaignAModels.pedant);
      assert.equal(batchA.calls[suite.Two].temperature, suite.CampaignASampling.pedant.temperature);
      assert.equal(batchA.calls[suite.Two].min_p, suite.CampaignASampling.pedant.minP);
      assert.equal(batchA.calls[suite.Three].model, suite.CampaignAModels.muse);
      assert.equal(batchA.calls[suite.Three].temperature, suite.CampaignASampling.muse.temperature);
      assert.equal(batchA.calls[suite.Three].min_p, suite.CampaignASampling.muse.minP);

      const batchB = createFakeClient([
        factReplyFor(BudgetSuite.KeptTag),
        suite.TellReply,
        suite.PedantNone,
        suite.MuseReply,
      ]);
      const scribeB = new ScribeService({ store, client: batchB.client });
      await scribeB.updateMemory({ campaignId: campB.id });
      await scribeB.tellPreview({ campaignId: campB.id, instruction: suite.TellInstruction });
      await new PedantService({ store, client: batchB.client, scribeService: scribeB }).checkTurn({
        campaignId: campB.id,
        turn: store.getTurn(campB.id, turnsB[suite.One].id),
      });
      await new MuseService({ store, client: batchB.client, scribeService: scribeB }).suggestDevelopment({
        campaignId: campB.id,
      });

      for (const scribeIndex of [suite.Zero, suite.One]) {
        const callPayload = batchB.calls[scribeIndex];
        assert.equal(callPayload.model, suite.CampaignBModels.scribe);
        assert.equal(callPayload.temperature, suite.CampaignBSampling.scribe.temperature);
        assert.equal(Object.hasOwn(callPayload, suite.MinPKey), false);
      }
      assert.equal(batchB.calls[suite.Two].model, suite.CampaignBModels.pedant);
      assert.equal(batchB.calls[suite.Two].temperature, suite.CampaignBSampling.pedant.temperature);
      assert.equal(Object.hasOwn(batchB.calls[suite.Two], suite.MinPKey), false);
      assert.equal(batchB.calls[suite.Three].model, suite.CampaignBModels.muse);
      assert.equal(batchB.calls[suite.Three].temperature, suite.CampaignBSampling.muse.temperature);
      assert.equal(Object.hasOwn(batchB.calls[suite.Three], suite.MinPKey), false);

      importTurnRun({
        store,
        campaign: campA,
        rowan: rowanA,
        mara: maraA,
        firstNumber: suite.Three,
        count: suite.TurnCount,
        bodyCharsFor: () => suite.UserText.length,
      });
      const brainService = new BrainRoundService({
        store,
        client: createFakeClient(suite.EmptyList).client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(null),
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage() {
            return null;
          },
        },
      });
      assert.equal(brainService.status(campA.id).modelConfigured, true);
      assert.equal(brainService.status(campB.id).modelConfigured, false);
      const planA = brainService.plan({ campaignId: campA.id, characterIds: [maraA.id] });
      assert.equal(planA.model, suite.CampaignAModels.brainRound);
      assert.equal(planA.scribeModel, suite.CampaignAModels.scribe);
      assert.deepEqual(planA.roundSampling, suite.CampaignASampling.brainRound);
      assert.deepEqual(planA.summarySampling, suite.CampaignASampling.scribe);
    } finally {
      store.close();
    }
  });

  it('keeps synthetic stores without getCampaign() working cleanly in Scribe, Pedant, and Muse', async () => {
    const suite = PER_CAMPAIGN_SCRIBE_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign({
      scribeModel: suite.GlobalModels.scribe,
    });
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      const turns = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.Two,
        bodyCharsFor: () => suite.UserText.length,
      });
      const loaded = new ScribeService({ store }).loadState(campaign.id);
      loaded.log.entries.push({
        sequence: loaded.log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [...suite.EmptyList],
        operations: [
          {
            type: ScribeAnswer.Type.ThreadOpen,
            thread: suite.ThreadId,
            text: suite.ThreadText,
            cite: null,
            position: suite.Zero,
          },
        ],
        withdrawn: false,
      });
      loaded.log.nextThread += suite.One;
      loaded.log.nextSequence += suite.One;
      loaded.log.revision += suite.One;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const syntheticStore = {
        /**
         * @returns {object}
         */
        getSettings() {
          return {
            models: suite.GlobalModels,
            sampling: suite.CampaignASampling,
            replyReserve: suite.ReplyReserve,
          };
        },
        /**
         * @returns {number}
         */
        lowestCharsPerToken() {
          return suite.CharsPerToken;
        },
        /**
         * @returns {number}
         */
        lowestCharsPerTokenOverall() {
          return suite.CharsPerToken;
        },
        /**
         * @param {string} targetCampaignId
         * @returns {object | null}
         */
        getCampaign(targetCampaignId) {
          const found = store.getCampaign(targetCampaignId);
          return found === null
            ? null
            : {
                id: found.id,
                title: found.title,
                premise: found.premise,
                styleNotes: found.styleNotes,
                playerCharacterId: found.playerCharacterId,
                sceneState: found.sceneState,
              };
        },
        /**
         * @param {string} targetCampaignId
         * @param {string} characterId
         * @returns {object | null}
         */
        getCharacter(targetCampaignId, characterId) {
          return store.getCharacter(targetCampaignId, characterId);
        },
        /**
         * @param {string} targetCampaignId
         * @returns {object | null}
         */
        getScribeBook(targetCampaignId) {
          return store.getScribeBook(targetCampaignId);
        },
        /**
         * @param {string} targetCampaignId
         * @param {object} options
         * @returns {object}
         */
        listCharacters(targetCampaignId, options) {
          return store.listCharacters(targetCampaignId, options);
        },
        /**
         * @param {string} targetCampaignId
         * @param {object} options
         * @returns {object}
         */
        listTurns(targetCampaignId, options) {
          return store.listTurns(targetCampaignId, options);
        },
        /**
         * @param {string} targetCampaignId
         * @param {object} payload
         * @returns {object}
         */
        saveScribeBook(targetCampaignId, payload) {
          return store.saveScribeBook(targetCampaignId, payload);
        },
        /**
         * @param {string} targetCampaignId
         * @returns {Array<object>}
         */
        listCampaignHooks(targetCampaignId) {
          return store.listCampaignHooks(targetCampaignId);
        },
        /**
         * @param {string} targetCampaignId
         * @returns {Array<object>}
         */
        listAllEncounterNpcs(targetCampaignId) {
          return store.listAllEncounterNpcs(targetCampaignId);
        },
      };

      const batch = createFakeClient([suite.PedantNone, suite.MuseReply, suite.TellReply]);
      const scribe = new ScribeService({ store: syntheticStore, client: batch.client });
      await new PedantService({ store: syntheticStore, client: batch.client, scribeService: scribe }).checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, turns[suite.One].id),
      });
      await new MuseService({ store: syntheticStore, client: batch.client, scribeService: scribe }).suggestDevelopment({
        campaignId: campaign.id,
      });
      await scribe.tellPreview({ campaignId: campaign.id, instruction: suite.TellInstruction });

      assert.equal(batch.calls[suite.Zero].model, suite.GlobalModels.pedant);
      assert.equal(batch.calls[suite.Zero].temperature, suite.CampaignASampling.pedant.temperature);
      assert.equal(batch.calls[suite.One].model, suite.GlobalModels.muse);
      assert.equal(batch.calls[suite.One].temperature, suite.CampaignASampling.muse.temperature);
      assert.equal(batch.calls[suite.Two].model, suite.GlobalModels.scribe);
      assert.equal(batch.calls[suite.Two].temperature, suite.CampaignASampling.scribe.temperature);
    } finally {
      store.close();
    }
  });
});

const PedantGuardsSuite = Object.freeze({
  Empty: '',
  Newline: '\n',
  Zero: 0,
  One: 1,
  Two: 2,
  PositionTwo: 2,
  ContradictionsHeading: '=== CONTRADICTIONS',
  LeaksHeading: '=== LEAKS',
  MisspellingsHeading: '=== MISSPELLINGS',
  FieldSeparator: ' | ',
  NarratorSpeakerName: 'Narrator',
  HairCategory: 'hair',
  EyesCategory: 'eyes',
  ConditionCategory: 'condition',
  PublicWristFact: 'raw band at her wrist',
  HiddenConditionFact: 'brand scar beneath her left cuff',
  RavenHairFact: 'raven',
  UnknownAgeFact: '?',
  UnknownWord: 'unknown',
  DarkBrownHairFact: 'dark brown hair',
  AgeCategory: 'age',
  SyntheticComparisonQuote: '"raw band at her wrist" vs "freed wrist turns over once, slow, as if testing whether the air would hold it"',
  PlaceholderQuote: 'the words of the reply that say otherwise',
  PlayerOnlyPhrase: 'crimson ribbon in her hair',
  PlayerOnlyTypo: 'ahint',
  SubPhraseEcho: 'brown hair',
  OpposingBlonde: 'blonde hair',
  OpposingNegated: 'not brown hair',
  OpposingLightBrown: 'light brown hair',
  OuterQuotedChestnut: '"chestnut hair"',
  UnwrappedChestnut: 'chestnut hair',
  MultiSpanQuoted: '"chestnut" and "raven"',
  StatusCategory: 'status',
  AppearanceCategory: 'appearance',
  NotMarriedFact: 'not married',
  MarriedQuote: 'married',
  ScarsAttribute: 'scars',
  NoneFactText: 'none',
  ScarsNoneDisplay: 'scars none',
  ListeningTenQuote: 'ten',
  FemaleMaleQuote: 'male',
  ApostropheSingleQuoted: "'Mara's hair is blonde'",
  ApostropheSingleUnwrapped: "Mara's hair is blonde",
  MultiSingleQuoted: "'a' vs 'b'",
  CurlyDoubleBlonde: '\u201cblonde hair\u201d',
  CurlySingleNotBrown: '\u2018not brown hair\u2019',
  SilverHairQuote: 'silver hair',
  FactIdOne: 'F1',
  FactIdTwo: 'F2',
  FactIdThree: 'F3',
  FactIdFour: 'F4',
  SubjectIdTwo: 'S2',
  SubjectIdFive: 'S5',
  SubjectIdSix: 'S6',
  SubjectIdSeven: 'S7',
  SubjectIdEight: 'S8',
  SubjectIdNine: 'S9',
  SubjectIdTen: 'S10',
  SubjectIdEleven: 'S11',
  SubjectIdTwelve: 'S12',
  SubjectIdThirteen: 'S13',
  SubjectIdFourteen: 'S14',
  CharacterSlugs: Object.freeze({
    Collette: 'collette',
    Lize: 'lize',
    Mirra: 'mirra',
    Mira: 'mira',
    James: 'james',
    Frost: 'frost-stormcrown',
    JeanLuc: 'jean-luc',
    Oswin: 'oswin',
    ArchivedOswyn: 'oswyn',
    Jose: 'jose',
    Grae: 'grae',
  }),
  CharacterNames: Object.freeze({
    Collette: 'Collette',
    ColletteHonorific: 'Collette-chan',
    Lize: 'Lize',
    Mirra: 'Mirra',
    Mira: 'Mira',
    James: 'James',
    Frost: 'Frost Stormcrown',
    JeanLuc: 'Jean-Luc',
    OswinLabel: "Oswin (Tamsin's uncle)",
    ArchivedOswyn: 'Oswyn',
    JoseAccented: 'Jos\u00e9',
    Grae: 'Grae',
  }),
  Aliases: Object.freeze({
    ColletteHonorific: Object.freeze(['Collette-chan']),
    Frosty: Object.freeze(['Frosty']),
    Empty: Object.freeze([]),
  }),
  Misspellings: Object.freeze({
    MaraPossessive: "Mara's",
    MaraCurlyPossessive: 'Mara\u2019s',
    JamesPossessive: "James'",
    JamesCurlyPossessive: 'James\u2019',
    StormcrownPossessive: "Stormcrown's",
    FrostPossessive: "Frost's",
    JeanPossessive: "Jean's",
    LucPossessive: "Luc's",
    FrostToken: 'Frost',
    JosePlain: 'Jose',
    GrayAmerican: 'Gray',
    OswynTypo: 'Oswyn',
    Tamsins: 'Tamsins',
    Uncle: 'uncle',
    Ozwin: 'Ozwin',
    ShortAl: 'Al',
    ShortAn: 'an',
    Collete: 'Collete',
    Mira: 'Mira',
    Stormcown: 'Stormcown',
    Luk: 'Luk',
  }),
  UserTurns: Object.freeze({
    SceneOne: 'Checking wrist and hair.',
    SceneTwo: 'Maybe ahint of crimson ribbon in her hair.',
  }),
  AssistantReplies: Object.freeze({
    SceneOneNarrator: 'Mara watches silently.',
    SceneOneSpeech: 'Nothing moves.',
    SceneTwoNarrator: 'Corin speaks about Mara and her dark brown hair.',
    SceneTwoSpeech: 'Mara has blonde hair, not brown hair, light brown hair, and "chestnut hair" alongside "chestnut" and "raven" braids; she looks unknown and raven, while her brand scar beneath her left cuff aches.',
    SceneThreeNarrator: 'Corin addresses the hall.',
    SceneThreeSpeech: "Al said an Collette-chan, Mirra, Mara's, James', Tamsins, uncle, Ozwin, Collete, Mira, Stormcown, and Luk are all here.",
    SceneFourNarrator: 'Mara has silver hair across the doorway.',
    SceneFourSpeech: "Mara was listening as the female guard spoke: Mara's hair is blonde, blonde hair, not brown hair, married with scars none.",
    SceneFiveNarrator: 'Jos\u00e9 wore a grey cloak.',
    SceneFiveSpeech: "Stormcrown's Frost's Jean's Luc's Frost Mara\u2019s James\u2019 Mira Oswyn Frosty Ozwin.",
  }),
  PromptAssertions: Object.freeze({
    RuleOneExclusion: 'mutually exclusive factual impossibility',
    RuleOneNoVs: 'Never write "X" vs "Y" comparisons',
    RuleOneNoPassing: 'passing condition as contradicted',
    RuleTwoEcho: 'Echoing or restating the LEDGER fact is not a contradiction.',
    RuleTwoUnshackling: 'unshackling, standing up, moving, changing posture or mood',
    RuleSixVerbatim: 'appear verbatim in the REPLY',
    RuleSixNoAlias: 'must NOT already appear as any subject name or alias in SUBJECT ROSTER',
    RuleSixTargetId: 'roster ID of the subject whose name was actually misspelled',
  }),
});

describe('PedantService sanity guards', () => {
  /**
   * @returns {{store: SqliteStore, campaign: object, rowan: object, mara: object, vesper: object, corin: object}}
   * @throws {Error}
   */
  function createGuardFixture() {
    const seeded = createSeededCampaign();
    const { store, campaign, rowan, mara, vesper, corin } = seeded;
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const character of [rowan, mara, vesper, corin]) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: character.scribeSubjectId,
        name: character.name,
        aliases: character.aliases,
      });
      state = ScribeReplay.run(log, []);
    }
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: PedantGuardsSuite.Zero,
      dirty: false,
    });
    return seeded;
  }

  /**
   * @param {SqliteStore} store
   * @param {object} campaign
   * @param {Array<object>} characters
   * @param {object} turnPair
   * @param {Array<object>} facts
   * @returns {void}
   * @throws {Error}
   */
  function appendSceneAndFacts(store, campaign, characters, turnPair, facts) {
    const scribeService = new ScribeService({ store });
    const loaded = scribeService.loadState(campaign.id);
    const charMap = new Map(characters.map((character) => [character.id, character]));
    const sceneOps = scribeService.synthesizeSceneOperations(loaded.turns, charMap);
    ScribeLogCore.append(
      loaded.log,
      loaded.state,
      [...sceneOps, ...facts],
      { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
    );
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(loaded.log),
      lastTurnSeq: turnPair.assistantTurn.seq,
      dirty: false,
    });
  }

  it('excludes public Passing conditions from LEDGER and parser while keeping hidden Passing conditions eligible for LEAKS', async () => {
    const { store, campaign, rowan, mara, corin } = createGuardFixture();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneOne,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneOneNarrator,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: PedantGuardsSuite.AssistantReplies.SceneOneSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      appendSceneAndFacts(store, campaign, [rowan, mara, corin], firstPair, [
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.ConditionCategory,
          target: null,
          text: PedantGuardsSuite.PublicWristFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.ConditionCategory,
          target: null,
          text: PedantGuardsSuite.HiddenConditionFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: true,
        },
      ]);

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneTwo,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneTwo,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneTwoNarrator,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: PedantGuardsSuite.AssistantReplies.SceneTwoSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: PedantGuardsSuite.Two,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
        },
      });

      let capturedPrompt = PedantGuardsSuite.Empty;
      const { client } = createFakeClient([
        (payload) => {
          capturedPrompt = payload.messages[PedantGuardsSuite.One].content;
          return [
            PedantGuardsSuite.ContradictionsHeading,
            [
              PedantGuardsSuite.FactIdOne,
              mara.name,
              PedantGuardsSuite.ConditionCategory,
              PedantGuardsSuite.OpposingBlonde,
            ].join(PedantGuardsSuite.FieldSeparator),
            PedantGuardsSuite.LeaksHeading,
            [
              PedantGuardsSuite.FactIdTwo,
              corin.name,
              PedantGuardsSuite.HiddenConditionFact,
            ].join(PedantGuardsSuite.FieldSeparator),
          ].join(PedantGuardsSuite.Newline);
        },
      ], { store });

      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });

      assert.equal(capturedPrompt.includes(PedantGuardsSuite.PublicWristFact), false);
      assert.equal(capturedPrompt.includes(PedantGuardsSuite.HiddenConditionFact), true);
      assert.equal(capturedPrompt.includes(`${corin.name} does not know ${PedantGuardsSuite.FactIdTwo}`), true);
      assert.equal(findings.length, PedantGuardsSuite.One);
      assert.equal(findings[PedantGuardsSuite.Zero].kind, FindingKind.SecretLeak);
      assert.equal(findings[PedantGuardsSuite.Zero].factId, PedantGuardsSuite.FactIdTwo);
      assert.equal(findings[PedantGuardsSuite.Zero].speakerCharacterId, corin.id);
    } finally {
      store.close();
    }
  });

  it('rejects synthetic comparisons, placeholders, player-only quotes, and book echoes while unwrapping outer quotes and accepting real contradictions', async () => {
    const { store, campaign, rowan, mara, corin } = createGuardFixture();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneOne,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneOneNarrator,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: PedantGuardsSuite.AssistantReplies.SceneOneSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      appendSceneAndFacts(store, campaign, [rowan, mara, corin], firstPair, [
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.HairCategory,
          target: null,
          text: PedantGuardsSuite.RavenHairFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.AgeCategory,
          target: null,
          text: PedantGuardsSuite.UnknownAgeFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.EyesCategory,
          target: null,
          text: PedantGuardsSuite.DarkBrownHairFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
      ]);

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneTwo,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneTwo,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneTwoNarrator,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: PedantGuardsSuite.AssistantReplies.SceneTwoSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: PedantGuardsSuite.Two,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
        },
      });

      const { client } = createFakeClient([
        [
          PedantGuardsSuite.ContradictionsHeading,
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.SyntheticComparisonQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.PlaceholderQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.PlayerOnlyPhrase,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.RavenHairFact,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.AgeCategory,
            PedantGuardsSuite.UnknownWord,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdThree,
            mara.name,
            PedantGuardsSuite.EyesCategory,
            PedantGuardsSuite.SubPhraseEcho,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.OuterQuotedChestnut,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.MultiSpanQuoted,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdThree,
            mara.name,
            PedantGuardsSuite.EyesCategory,
            PedantGuardsSuite.OpposingBlonde,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdThree,
            mara.name,
            PedantGuardsSuite.EyesCategory,
            PedantGuardsSuite.OpposingNegated,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdThree,
            mara.name,
            PedantGuardsSuite.EyesCategory,
            PedantGuardsSuite.OpposingLightBrown,
          ].join(PedantGuardsSuite.FieldSeparator),
        ].join(PedantGuardsSuite.Newline),
      ], { store });

      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });

      const quotes = findings.map((item) => item.quote);
      assert.deepEqual(quotes, [
        PedantGuardsSuite.UnwrappedChestnut,
        PedantGuardsSuite.MultiSpanQuoted,
        PedantGuardsSuite.OpposingBlonde,
        PedantGuardsSuite.OpposingNegated,
        PedantGuardsSuite.OpposingLightBrown,
      ]);
      assert.equal(quotes.includes(PedantGuardsSuite.SyntheticComparisonQuote), false);
      assert.equal(quotes.includes(PedantGuardsSuite.PlaceholderQuote), false);
      assert.equal(quotes.includes(PedantGuardsSuite.PlayerOnlyPhrase), false);
      assert.equal(quotes.includes(PedantGuardsSuite.RavenHairFact), false);
      assert.equal(quotes.includes(PedantGuardsSuite.UnknownWord), false);
      assert.equal(quotes.includes(PedantGuardsSuite.SubPhraseEcho), false);
    } finally {
      store.close();
    }
  });

  it('rejects player-only typos, known names/aliases/possessives, short tokens, disambiguator leaks, and wrong targets while accepting genuine misspellings', async () => {
    const { store, campaign, rowan, corin } = createGuardFixture();
    try {
      const collette = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Collette,
        scribeSubjectId: PedantGuardsSuite.SubjectIdFive,
        name: PedantGuardsSuite.CharacterNames.Collette,
        aliases: PedantGuardsSuite.Aliases.ColletteHonorific,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Rose,
      });
      const lize = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Lize,
        scribeSubjectId: PedantGuardsSuite.SubjectIdSix,
        name: PedantGuardsSuite.CharacterNames.Lize,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      });
      const mirra = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Mirra,
        scribeSubjectId: PedantGuardsSuite.SubjectIdSeven,
        name: PedantGuardsSuite.CharacterNames.Mirra,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      const james = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.James,
        scribeSubjectId: PedantGuardsSuite.SubjectIdEight,
        name: PedantGuardsSuite.CharacterNames.James,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      const frost = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Frost,
        scribeSubjectId: PedantGuardsSuite.SubjectIdNine,
        name: PedantGuardsSuite.CharacterNames.Frost,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Indigo,
      });
      const jeanLuc = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.JeanLuc,
        scribeSubjectId: PedantGuardsSuite.SubjectIdTen,
        name: PedantGuardsSuite.CharacterNames.JeanLuc,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Plum,
      });
      const oswin = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Oswin,
        scribeSubjectId: PedantGuardsSuite.SubjectIdEleven,
        name: PedantGuardsSuite.CharacterNames.OswinLabel,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });

      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      for (const character of [collette, lize, mirra, james, frost, jeanLuc, oswin]) {
        ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        loaded.state = ScribeReplay.run(loaded.log, []);
      }
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: PedantGuardsSuite.Zero,
        dirty: false,
      });

      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneTwo,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneTwo,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneThreeNarrator,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: PedantGuardsSuite.AssistantReplies.SceneThreeSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, corin.id, jeanLuc.id],
          remoteIds: [],
        },
      });

      const { client } = createFakeClient([
        [
          PedantGuardsSuite.MisspellingsHeading,
          `${PedantGuardsSuite.PlayerOnlyTypo}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTwo}`,
          `${PedantGuardsSuite.CharacterNames.ColletteHonorific}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdSix}`,
          `${PedantGuardsSuite.CharacterNames.Mirra}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdSeven}`,
          `${PedantGuardsSuite.Misspellings.MaraPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTwo}`,
          `${PedantGuardsSuite.Misspellings.JamesPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEight}`,
          `${PedantGuardsSuite.Misspellings.Tamsins}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.Uncle}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.ShortAl}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.ShortAn}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.Collete}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdSix}`,
          `${PedantGuardsSuite.Misspellings.Ozwin}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.Collete}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdFive}`,
          `${PedantGuardsSuite.Misspellings.Mira}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdSeven}`,
          `${PedantGuardsSuite.Misspellings.Stormcown}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdNine}`,
          `${PedantGuardsSuite.Misspellings.Luk}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTen}`,
        ].join(PedantGuardsSuite.Newline),
      ], { store });

      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnPair.assistantTurn,
      });

      const pairs = findings.map((item) => [item.quote, item.subjectId]);
      assert.deepEqual(pairs, [
        [PedantGuardsSuite.Misspellings.Ozwin, PedantGuardsSuite.SubjectIdEleven],
        [PedantGuardsSuite.Misspellings.Collete, PedantGuardsSuite.SubjectIdFive],
        [PedantGuardsSuite.Misspellings.Mira, PedantGuardsSuite.SubjectIdSeven],
        [PedantGuardsSuite.Misspellings.Stormcown, PedantGuardsSuite.SubjectIdNine],
        [PedantGuardsSuite.Misspellings.Luk, PedantGuardsSuite.SubjectIdTen],
      ]);
    } finally {
      store.close();
    }
  });

  it('tightens PedantService.Prompt Rules 1, 2, and 6', () => {
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleOneExclusion), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleOneNoVs), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleOneNoPassing), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleTwoEcho), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleTwoUnshackling), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleSixVerbatim), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleSixNoAlias), true);
    assert.equal(PedantService.Prompt.includes(PedantGuardsSuite.PromptAssertions.RuleSixTargetId), true);
  });

  it('enforces word boundaries on contractions, handles negated/displayValue facts, unwraps single/curly quotes, and captures Narrator contradictions', async () => {
    const { store, campaign, rowan, mara, corin } = createGuardFixture();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneOne,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneOneNarrator,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: PedantGuardsSuite.AssistantReplies.SceneOneSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      appendSceneAndFacts(store, campaign, [rowan, mara, corin], firstPair, [
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.StatusCategory,
          target: null,
          text: PedantGuardsSuite.NotMarriedFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.HairCategory,
          target: null,
          text: PedantGuardsSuite.DarkBrownHairFact,
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: mara.name,
          category: PedantGuardsSuite.AppearanceCategory,
          target: null,
          text: PedantGuardsSuite.NoneFactText,
          ruledAttribute: PedantGuardsSuite.ScarsAttribute,
          evidence: {
            attribute: PedantGuardsSuite.ScarsAttribute,
            value: PedantGuardsSuite.NoneFactText,
          },
          position: PedantGuardsSuite.PositionTwo,
          hidden: false,
        },
      ]);

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneOne,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneFourNarrator,
          sceneNumber: PedantGuardsSuite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: PedantGuardsSuite.NarratorSpeakerName,
            text: PedantGuardsSuite.AssistantReplies.SceneFourNarrator,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: PedantGuardsSuite.AssistantReplies.SceneFourSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: PedantGuardsSuite.Two,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
        },
      });

      const { client } = createFakeClient([
        [
          PedantGuardsSuite.ContradictionsHeading,
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.ListeningTenQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.FemaleMaleQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdThree,
            mara.name,
            PedantGuardsSuite.AppearanceCategory,
            PedantGuardsSuite.ScarsNoneDisplay,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.MultiSingleQuoted,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdOne,
            mara.name,
            PedantGuardsSuite.StatusCategory,
            PedantGuardsSuite.MarriedQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.ApostropheSingleQuoted,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.CurlyDoubleBlonde,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.CurlySingleNotBrown,
          ].join(PedantGuardsSuite.FieldSeparator),
          [
            PedantGuardsSuite.FactIdTwo,
            mara.name,
            PedantGuardsSuite.HairCategory,
            PedantGuardsSuite.SilverHairQuote,
          ].join(PedantGuardsSuite.FieldSeparator),
        ].join(PedantGuardsSuite.Newline),
      ], { store });

      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });

      const quotes = findings.map((item) => item.quote);
      assert.deepEqual(quotes, [
        PedantGuardsSuite.MarriedQuote,
        PedantGuardsSuite.ApostropheSingleUnwrapped,
        PedantGuardsSuite.OpposingBlonde,
        PedantGuardsSuite.OpposingNegated,
        PedantGuardsSuite.SilverHairQuote,
      ]);
      const narratorFinding = findings.find((item) => item.quote === PedantGuardsSuite.SilverHairQuote);
      assert.equal(narratorFinding.speakerCharacterId, null);
    } finally {
      store.close();
    }
  });

  it('rejects multi-word possessives, exact token against alias, diacritic/British folding hallucinations, cross-subject known names, curly possessives, and archived characters', async () => {
    const { store, campaign, rowan, corin } = createGuardFixture();
    try {
      const frost = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Frost,
        scribeSubjectId: PedantGuardsSuite.SubjectIdNine,
        name: PedantGuardsSuite.CharacterNames.Frost,
        aliases: PedantGuardsSuite.Aliases.Frosty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Indigo,
      });
      const jeanLuc = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.JeanLuc,
        scribeSubjectId: PedantGuardsSuite.SubjectIdTen,
        name: PedantGuardsSuite.CharacterNames.JeanLuc,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Plum,
      });
      const mirra = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Mirra,
        scribeSubjectId: PedantGuardsSuite.SubjectIdSeven,
        name: PedantGuardsSuite.CharacterNames.Mirra,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      const mira = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Mira,
        scribeSubjectId: PedantGuardsSuite.SubjectIdTwelve,
        name: PedantGuardsSuite.CharacterNames.Mira,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Rose,
      });
      const oswin = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Oswin,
        scribeSubjectId: PedantGuardsSuite.SubjectIdEleven,
        name: PedantGuardsSuite.CharacterNames.OswinLabel,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      const james = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.James,
        scribeSubjectId: PedantGuardsSuite.SubjectIdEight,
        name: PedantGuardsSuite.CharacterNames.James,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      const jose = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Jose,
        scribeSubjectId: PedantGuardsSuite.SubjectIdThirteen,
        name: PedantGuardsSuite.CharacterNames.JoseAccented,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      });
      const grae = store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.Grae,
        scribeSubjectId: PedantGuardsSuite.SubjectIdFourteen,
        name: PedantGuardsSuite.CharacterNames.Grae,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Rose,
      });
      store.createCharacter(campaign.id, {
        slug: PedantGuardsSuite.CharacterSlugs.ArchivedOswyn,
        scribeSubjectId: null,
        name: PedantGuardsSuite.CharacterNames.ArchivedOswyn,
        aliases: PedantGuardsSuite.Aliases.Empty,
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
        archived: true,
      });

      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      for (const character of [frost, jeanLuc, mirra, mira, oswin, james, jose, grae]) {
        ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        loaded.state = ScribeReplay.run(loaded.log, []);
      }
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: PedantGuardsSuite.Zero,
        dirty: false,
      });

      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.UserTurns.SceneOne,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: PedantGuardsSuite.UserTurns.SceneOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: PedantGuardsSuite.AssistantReplies.SceneFiveNarrator,
          sceneNumber: PedantGuardsSuite.One,
          witnessIds: [rowan.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: PedantGuardsSuite.NarratorSpeakerName,
            text: PedantGuardsSuite.AssistantReplies.SceneFiveNarrator,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: PedantGuardsSuite.AssistantReplies.SceneFiveSpeech,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, corin.id],
          remoteIds: [],
        },
      });

      const { client } = createFakeClient([
        [
          PedantGuardsSuite.MisspellingsHeading,
          `${PedantGuardsSuite.Misspellings.StormcrownPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdNine}`,
          `${PedantGuardsSuite.Misspellings.FrostPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdNine}`,
          `${PedantGuardsSuite.Misspellings.JeanPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTen}`,
          `${PedantGuardsSuite.Misspellings.LucPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTen}`,
          `${PedantGuardsSuite.Misspellings.FrostToken}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdNine}`,
          `${PedantGuardsSuite.Misspellings.JosePlain}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdThirteen}`,
          `${PedantGuardsSuite.Misspellings.GrayAmerican}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdFourteen}`,
          `${PedantGuardsSuite.Misspellings.Mira}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdSeven}`,
          `${PedantGuardsSuite.Misspellings.MaraCurlyPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdTwo}`,
          `${PedantGuardsSuite.Misspellings.JamesCurlyPossessive}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEight}`,
          `${PedantGuardsSuite.Misspellings.OswynTypo}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
          `${PedantGuardsSuite.Misspellings.Ozwin}${PedantGuardsSuite.FieldSeparator}${PedantGuardsSuite.SubjectIdEleven}`,
        ].join(PedantGuardsSuite.Newline),
      ], { store });

      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnPair.assistantTurn,
      });

      const pairs = findings.map((item) => [item.quote, item.subjectId]);
      assert.deepEqual(pairs, [[PedantGuardsSuite.Misspellings.Ozwin, PedantGuardsSuite.SubjectIdEleven]]);
    } finally {
      store.close();
    }
  });
});

const ScribePromptHygieneSuite = Object.freeze({
  SuiteName: 'ScribeAnalyzer anti-bloat prompt hygiene',
  Tests: Object.freeze({
    StoryPrompt: 'StoryPrompt enforces anti-bloat trait, condition, decision rule, examples, and Rule 2 while dropping permissive wording',
    PlaytestTraitPrompt: 'StoryPrompt includes playtest Right/Wrong trait examples and most-turns-zero-traits rule',
    NotesPrompt: 'NotesPrompt enforces anti-bloat trait and condition constraints while dropping old permissive wording',
    FrozenSettings: 'PromptLines and NotesPromptLines remain frozen settings arrays',
  }),
  StoryRequired: Object.freeze([
    '  trait (a lasting personality habit, taste, fear or preference shown repeatedly or stated as how they always are — never a one-off reaction, single-turn action, offer, threat, haggling line, or quoted speech)',
    '  condition (a material passing state that persists beyond the current exchange: wounds, injuries, illness, bindings or shackles, intoxication, or a notable current outfit — never fleeting expressions, blushes, moods, postures, or poetic surface marks)',
    'Yes: it is a fact. No, it is a material passing state that lasts beyond this exchange: it is a condition. It is a fleeting detail, reaction, or something that happened: omit it from FACTS.',
    '  Mirelle | condition | flushed cheeks, raw mark at her wrist       (fleeting surface detail: omit)',
    '  Isolde | appearance | her cloak slips from one shoulder            (one moment: omit)',
    '  Mirelle | trait | tells Halvard to turn down the post              (one reaction: not a trait)',
    '  Mirelle | trait | quotes three hundred gold for the captive        (one-off dialogue or offer: omit)',
    '  Halvard | relation to Kira | she slapped him                       (an event, not a standing relation)',
    '2. Facts are what stays true: what a storyteller must know to keep this person consistent next scene or next month. Never file quoted dialogue, single-turn actions, haggling, or fleeting visual beats as trait or condition. An event produces a fact only through what it leaves behind: a title, a belonging, a scar, a lasting wound, or a changed relation.',
  ]),
  StoryPlaytestTraitRequired: Object.freeze([
    '  Isolde | trait | refuses to sleep inside stone walls, insisting they trap dead air | #19',
    '  Mirelle | trait | orders the column dismounted and horses led by the bit   (single-turn tactical order: omit)',
    '  Halvard | trait | apologizes for his poor swordsmanship before witnesses   (one-off reaction: omit)',
    '  Isolde | trait | plants her staff between two people to break a standoff   (one-turn scene action: omit)',
    'Most turns add zero trait facts. Record a trait only when a character shows a lasting habit, taboo, or core temperament that still defines them next month.',
  ]),
  StoryForbidden: Object.freeze([
    'flushed cheeks, hair in disarray      (passing: condition)',
    'a mood)',
    'No, it will fade: it is a condition.',
  ]),
  NotesRequired: Object.freeze([
    '  trait (a lasting personality habit, taste, fear or preference — never a one-off reaction, single-turn action, or quoted speech)',
    '  condition (a material passing state that lasts beyond one exchange: wounds, illness, bindings, intoxication, or notable outfit — never fleeting expressions or moods)',
  ]),
  NotesForbidden: Object.freeze([
    '  trait (a lasting habit, taste, fear or preference)',
    '  condition (a passing state that will be gone in days)',
  ]),
});

describe(ScribePromptHygieneSuite.SuiteName, () => {
  /**
   * @param {string} promptText
   * @param {ReadonlyArray<string>} requiredLines
   * @param {ReadonlyArray<string>} forbiddenLines
   * @returns {void}
   * @throws {Error}
   */
  function assertPromptHygiene(promptText, requiredLines, forbiddenLines) {
    for (const requiredLine of requiredLines) {
      assert.equal(promptText.includes(requiredLine), true, requiredLine);
    }
    for (const forbiddenLine of forbiddenLines) {
      assert.equal(promptText.includes(forbiddenLine), false, forbiddenLine);
    }
  }

  it(ScribePromptHygieneSuite.Tests.StoryPrompt, () => {
    assertPromptHygiene(
      ScribeAnalyzer.StoryPrompt,
      ScribePromptHygieneSuite.StoryRequired,
      ScribePromptHygieneSuite.StoryForbidden,
    );
  });

  it(ScribePromptHygieneSuite.Tests.PlaytestTraitPrompt, () => {
    assertPromptHygiene(
      ScribeAnalyzer.StoryPrompt,
      ScribePromptHygieneSuite.StoryPlaytestTraitRequired,
      ScribePromptHygieneSuite.StoryForbidden,
    );
  });

  it(ScribePromptHygieneSuite.Tests.NotesPrompt, () => {
    assertPromptHygiene(
      ScribeAnalyzer.NotesPrompt,
      ScribePromptHygieneSuite.NotesRequired,
      ScribePromptHygieneSuite.NotesForbidden,
    );
  });

  it(ScribePromptHygieneSuite.Tests.FrozenSettings, () => {
    for (const lines of [ScribeAnalyzer.Settings.PromptLines, ScribeAnalyzer.Settings.NotesPromptLines]) {
      assert.equal(Object.isFrozen(lines), true);
    }
  });
});

const PedantDismissAllSuite = Object.freeze({
  SuiteName: 'PedantService dismissAllOpenFindings',
  Tests: Object.freeze({
    DismissesAndTrims: 'dismisses open findings for trimmed campaignId, returns zero on empty, and preserves other states',
    RejectsInvalid: 'rejects empty, whitespace, and non-string campaignId with RangeError',
  }),
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Padding: '  ',
  CampaignTitle: 'Pedant Dismiss Service',
  UserText: 'Check notes.',
  AssistantText: 'Notes stay sealed.',
  NarratorName: 'Narrator',
  Location: 'Archive',
  TimeLabel: 'Dusk',
  SummaryOne: 'First open contradiction.',
  SummaryTwo: 'Second open contradiction.',
  SummaryRuled: 'Already ruled.',
  InvalidCampaignIds: Object.freeze(['', '   ', '\n\t', null, undefined, 99, {}]),
});

describe(PedantDismissAllSuite.SuiteName, () => {
  it(PedantDismissAllSuite.Tests.DismissesAndTrims, () => {
    const suite = PedantDismissAllSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, scribeService });
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserText },
        userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.UserText },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantText },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantText }],
        nextSceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeLabel,
          location: suite.Location,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const inserted = store.insertFindings(campaign.id, pair.assistantTurn.id, [
        { kind: FindingKind.Contradiction, summary: suite.SummaryOne },
        { kind: FindingKind.Contradiction, summary: suite.SummaryTwo },
        { kind: FindingKind.Contradiction, summary: suite.SummaryRuled },
      ]);
      store.resolveFinding(campaign.id, inserted[suite.Two].id, FindingStatus.Ruled);

      const paddedId = `${suite.Padding}${campaign.id}${suite.Padding}`;
      const firstResult = pedantService.dismissAllOpenFindings(paddedId);
      assert.deepEqual(firstResult, { dismissed: suite.Two });
      assert.equal(store.listFindings(campaign.id, { status: FindingStatus.Open }).total, suite.Zero);
      assert.equal(store.listFindings(campaign.id, { status: FindingStatus.Ruled }).total, suite.One);

      const secondResult = pedantService.dismissAllOpenFindings(campaign.id);
      assert.deepEqual(secondResult, { dismissed: suite.Zero });
    } finally {
      store.close();
    }
  });

  it(PedantDismissAllSuite.Tests.RejectsInvalid, () => {
    const suite = PedantDismissAllSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, scribeService });
      for (const badId of suite.InvalidCampaignIds) {
        assert.throws(() => pedantService.dismissAllOpenFindings(badId), RangeError);
      }
    } finally {
      store.close();
    }
  });
});

const SCRIBE_GUARD_LINE_BREAK = '\n';
const SCRIBE_HYGIENE_GUARD_SUITE = Object.freeze({
  SuiteName: 'ScribeService quoted-dialogue trait and fact-ID hard guards',
  Tests: Object.freeze({
    DropsQuotedAndFactIds: 'updateMemory drops quoted-dialogue trait rows and fact-ID subject/alias/target/owner rows while preserving genuine traits and non-trait facts',
    PreservesTellPreview: 'tellPreview preserves manual entries without applying the catchUp story-operation drop guard',
  }),
  Zero: 0,
  One: 1,
  UserTurnOne: 'Rowan asks Mara about the guard.',
  AssistantTurnOne: 'Mara speaks softly near the harbor wall.',
  UserTurnTwo: 'Rowan inspects the crate.',
  AssistantTurnTwo: 'Mara whispers by the lantern.',
  UserTurnThree: 'Rowan checks the rope.',
  AssistantTurnThree: 'Mara leans over the rail.',
  KeptTraitSoftly: 'speaks softly',
  KeptTraitAlways: 'always says "never trust a guard"',
  KeptBackgroundStates: 'states "I was born in Rye."',
  KeptConditionSays: 'says "my ribs still ache"',
  KeptEndedReason: 'left town',
  DroppedTraitStates: 'states "Pay up."',
  DroppedTraitSays: 'says "Leave now."',
  DroppedTraitAsks: "asks 'Where is it?'",
  DroppedTraitCurly: 'states \u201cCurly quote.\u201d',
  BogusFactIdUpper: 'F392',
  BogusFactIdLower: 'f174',
  TellInstruction: 'Mara trait states "manual note".',
  FirstTurnResponse: [
    '=== SUBJECTS',
    'F392 | character',
    '=== NAMES',
    'F392 | Mara | #2',
    'Dockhand | f174 | #2',
    '=== FACTS',
    'Mara | trait | speaks softly | #2',
    'Mara | trait | always says "never trust a guard" | #4',
    'Mara | trait | states "Pay up." | #2',
    'Mara | trait | states \u201cCurly quote.\u201d | #2',
    'Mara | background | states "I was born in Rye." | #2',
    'Mara | condition | says "my ribs still ache" | #2',
    'F392 | role | dockhand | #2',
    'Rowan | relation:F392 | trusts | #2',
  ].join(SCRIBE_GUARD_LINE_BREAK),
  SecondTurnResponse: [
    '=== CHANGES',
    'F1 | Mara | trait | says "Leave now." | #6',
    'F1 | Mara | trait | FULLER: asks \'Where is it?\' | #6',
    'F2 | F392 | role | dockhand watch | #6',
    'F4 | Mara | condition | ENDED: left town | #6',
    '=== TOLD',
    'F1 | F392 | Rowan | #6',
    'F1 | Rowan | f174 | #6',
  ].join(SCRIBE_GUARD_LINE_BREAK),
  TellPreviewResponse: [
    '=== FACTS',
    'Mara | trait | states "manual note" | #1',
  ].join(SCRIBE_GUARD_LINE_BREAK),
});

describe(SCRIBE_HYGIENE_GUARD_SUITE.SuiteName, () => {
  /**
   * @param {SqliteStore} store
   * @param {object} campaign
   * @param {object} rowan
   * @param {object} mara
   * @param {string} userText
   * @param {string} assistantText
   * @returns {void}
   * @throws {Error}
   */
  function commitPairFixture(store, campaign, rowan, mara, userText, assistantText) {
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: userText, sceneNumber: SCRIBE_HYGIENE_GUARD_SUITE.One, witnessIds: [rowan.id, mara.id] },
      userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: userText },
      assistantTurn: { mode: TurnMode.Normal, rawText: assistantText, sceneNumber: SCRIBE_HYGIENE_GUARD_SUITE.One, witnessIds: [rowan.id, mara.id] },
      assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: assistantText }],
      nextSceneState: campaign.sceneState,
    });
  }

  it(SCRIBE_HYGIENE_GUARD_SUITE.Tests.DropsQuotedAndFactIds, async () => {
    const suite = SCRIBE_HYGIENE_GUARD_SUITE;
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      commitPairFixture(store, campaign, rowan, mara, suite.UserTurnOne, suite.AssistantTurnOne);
      commitPairFixture(store, campaign, rowan, mara, suite.UserTurnTwo, suite.AssistantTurnTwo);

      const { client } = createFakeClient([suite.FirstTurnResponse], { store });
      const scribeService = new ScribeService({ store, client });
      await scribeService.updateMemory({ campaignId: campaign.id });

      let loaded = scribeService.loadState(campaign.id);
      const factTextsAfterFirst = loaded.state.facts.map((fact) => fact.text);
      assert.equal(factTextsAfterFirst.includes(suite.KeptTraitSoftly), true);
      assert.equal(factTextsAfterFirst.includes(suite.KeptTraitAlways), true);
      assert.equal(factTextsAfterFirst.includes(suite.KeptBackgroundStates), true);
      assert.equal(factTextsAfterFirst.includes(suite.KeptConditionSays), true);
      assert.equal(factTextsAfterFirst.includes(suite.DroppedTraitStates), false);
      assert.equal(factTextsAfterFirst.includes(suite.DroppedTraitCurly), false);

      const subjectLabels = loaded.state.subjects.map((subject) => subject.label);
      assert.equal(subjectLabels.includes(suite.BogusFactIdUpper), false);
      assert.equal(subjectLabels.includes(suite.BogusFactIdLower), false);
      const allAliases = loaded.state.subjects.flatMap((subject) => subject.aka);
      assert.equal(allAliases.includes(suite.BogusFactIdUpper), false);
      assert.equal(allAliases.includes(suite.BogusFactIdLower), false);

      commitPairFixture(store, campaign, rowan, mara, suite.UserTurnThree, suite.AssistantTurnThree);
      const { client: secondClient } = createFakeClient([suite.SecondTurnResponse], { store });
      const secondService = new ScribeService({ store, client: secondClient });
      await secondService.updateMemory({ campaignId: campaign.id });

      loaded = secondService.loadState(campaign.id);
      const factTextsAfterSecond = loaded.state.facts.map((fact) => fact.text);
      assert.equal(factTextsAfterSecond.includes(suite.DroppedTraitSays), false);
      assert.equal(factTextsAfterSecond.includes(suite.DroppedTraitAsks), false);
      assert.equal(factTextsAfterSecond.includes(suite.KeptTraitSoftly), true);
      const endedFact = loaded.state.facts.find((fact) => fact.text === suite.KeptConditionSays);
      assert.equal(endedFact.ended.reason, suite.KeptEndedReason);
      const toldRows = loaded.log.entries.flatMap((entry) => entry.operations).filter((operation) => operation.type === ScribeAnswer.Type.Told);
      assert.equal(toldRows.length, suite.Zero);
    } finally {
      store.close();
    }
  });

  it(SCRIBE_HYGIENE_GUARD_SUITE.Tests.PreservesTellPreview, async () => {
    const suite = SCRIBE_HYGIENE_GUARD_SUITE;
    const { store, campaign } = createSeededCampaign();
    try {
      const { client } = createFakeClient([suite.TellPreviewResponse], { store });
      const scribeService = new ScribeService({ store, client });
      const preview = await scribeService.tellPreview({
        campaignId: campaign.id,
        instruction: suite.TellInstruction,
      });
      assert.equal(preview.operations.length, suite.One);
      assert.equal(preview.operations[suite.Zero].category, ScribeService.Settings.TraitCategory);
    } finally {
      store.close();
    }
  });
});

const CARD_HIDDEN_FEATURES_SUITE = Object.freeze({
  SuiteName: 'CardFiling hidden features real-flow isolation',
  TestLeakAndSliceIsolation: 'keeps card-filed features in owner StorySlice, hides them from other cast on Turn 1, and triggers PedantService LEAKS on premature mention',
  TestReEditLegacyAndPublicFeatures: 'replaces a tracked legacy public card feature with hidden true while preserving untracked public story features',
  HiddenFeatures: 'hidden rune tattoos under armor',
  OldTrackedFeatures: 'silver wrist brand',
  UpdatedFeatures: 'crimson sigil beneath the collar',
  PublicStoryFeature: 'iron cloak pin',
  UserTurnText: 'Mara steps into the lantern light.',
  CorinLeakLine: 'I see your hidden rune tattoos under armor clearly enough.',
  AssistantRawText: 'Corin speaks softly.',
  PublicStoryAssistantText: 'Mara fastens an iron cloak pin.',
  SituationText: 'Standing watch in the courtyard.',
  LeakFactId: 'F1',
  FeatureCategory: 'feature',
  EmptyText: '',
  Zero: 0,
  One: 1,
  ReplyReserve: 2000,
  CharsPerToken: 3,
  PedantLeakReply: [
    '=== LEAKS',
    'F1 | Corin | I see your hidden rune tattoos under armor clearly enough.',
  ].join('\n'),
  DoesNotKnowPattern: /Corin does not know F1/,
});

describe(CARD_HIDDEN_FEATURES_SUITE.SuiteName, () => {
  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<object>} characters
   * @returns {void}
   * @throws {Error}
   */
  function seedCharacterSubjects(store, campaignId, characters) {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    for (const character of characters) {
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: character.scribeSubjectId,
        name: character.name,
        aliases: character.aliases,
      });
      state = ScribeReplay.run(log, []);
    }
    store.saveScribeBook(campaignId, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: CARD_HIDDEN_FEATURES_SUITE.Zero,
      dirty: false,
    });
  }

  /**
   * @param {{state: object, campaign: object, viewer: {omniscient: boolean, subjectId: string | null, characterId?: string | null}, presentSubjectIds: ReadonlyArray<string>}} options
   * @returns {Readonly<{text: string, tokens: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  function buildViewerSlice({ state, campaign, viewer, presentSubjectIds }) {
    const suite = CARD_HIDDEN_FEATURES_SUITE;
    const unboundedBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: suite.ReplyReserve,
      charsPerToken: suite.CharsPerToken,
    });
    const publicScene = {
      location: campaign.sceneState.location,
      day: campaign.sceneState.day,
      timeLabel: campaign.sceneState.timeLabel,
      sceneType: SceneType.Public,
      situation: suite.SituationText,
    };
    return StorySlice.build({
      state,
      viewer,
      scene: publicScene,
      presentSubjectIds,
      budget: unboundedBudget,
    });
  }

  it(CARD_HIDDEN_FEATURES_SUITE.TestLeakAndSliceIsolation, async () => {
    const suite = CARD_HIDDEN_FEATURES_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign();
    try {
      seedCharacterSubjects(store, campaign.id, [rowan, mara, vesper, corin]);
      const scribeService = new ScribeService({ store });

      const filedCard = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: mara.scribeSubjectId,
        before: mara.card,
        after: CharacterCard.fromObject({ hiddenFeatures: suite.HiddenFeatures }),
      });
      store.updateCharacter(campaign.id, mara.id, { card: filedCard });

      const loaded = scribeService.loadState(campaign.id);
      const presentSubjectIds = [rowan.scribeSubjectId, mara.scribeSubjectId, corin.scribeSubjectId];

      const maraSlice = buildViewerSlice({
        state: loaded.state,
        campaign,
        viewer: { omniscient: false, subjectId: mara.scribeSubjectId, characterId: mara.id },
        presentSubjectIds,
      });
      assert.equal(maraSlice.text.includes(suite.HiddenFeatures), true);

      const corinSlice = buildViewerSlice({
        state: loaded.state,
        campaign,
        viewer: { omniscient: false, subjectId: corin.scribeSubjectId, characterId: corin.id },
        presentSubjectIds,
      });
      assert.equal(corinSlice.text.includes(suite.HiddenFeatures), false);

      const turnOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserTurnText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserTurnText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.AssistantRawText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: suite.CorinLeakLine,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
        },
      });

      let capturedPedantPrompt = suite.EmptyText;
      const { client } = createFakeClient([
        (payload) => {
          capturedPedantPrompt = payload.messages[suite.One].content;
          return suite.PedantLeakReply;
        },
      ], { store });

      const pedantService = new PedantService({ store, client, scribeService });
      assert.equal(pedantService.isRestricted(loaded.state, loaded.state.facts[suite.Zero]), true);

      const savedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnOne.assistantTurn,
      });

      assert.match(capturedPedantPrompt, suite.DoesNotKnowPattern);
      assert.equal(savedFindings.length, suite.One);
      assert.equal(savedFindings[suite.Zero].kind, FindingKind.SecretLeak);
      assert.equal(savedFindings[suite.Zero].speakerCharacterId, corin.id);
      assert.equal(savedFindings[suite.Zero].factId, suite.LeakFactId);
    } finally {
      store.close();
    }
  });

  it(CARD_HIDDEN_FEATURES_SUITE.TestReEditLegacyAndPublicFeatures, () => {
    const suite = CARD_HIDDEN_FEATURES_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign();
    try {
      seedCharacterSubjects(store, campaign.id, [rowan, mara, vesper, corin]);
      const scribeService = new ScribeService({ store });

      const legacyLoaded = scribeService.loadState(campaign.id);
      const legacyEntry = ScribeLogCore.rule(legacyLoaded.log, legacyLoaded.state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: mara.scribeSubjectId,
        category: suite.FeatureCategory,
        target: null,
        text: suite.OldTrackedFeatures,
        hidden: false,
        cite: null,
        position: CardFiling.CardPosition,
      });
      const legacyTrackedFactId = legacyEntry.operations[suite.Zero].fact;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(legacyLoaded.log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const storyPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserTurnText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserTurnText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.PublicStoryAssistantText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: mara.name,
            text: suite.PublicStoryAssistantText,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
        },
      });

      const storyLoaded = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        storyLoaded.turns,
        new Map([
          [rowan.id, rowan],
          [mara.id, mara],
          [corin.id, corin],
        ]),
      );
      ScribeLogCore.append(
        storyLoaded.log,
        storyLoaded.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.FeatureCategory,
            target: null,
            text: suite.PublicStoryFeature,
            position: storyPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: storyLoaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(storyLoaded.log),
        lastTurnSeq: storyPair.assistantTurn.seq,
        dirty: false,
      });

      const beforeCard = CharacterCard.fromObject({
        hiddenFeatures: suite.OldTrackedFeatures,
        filedFactIds: { hiddenFeatures: legacyTrackedFactId },
      });
      const updatedCard = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: mara.scribeSubjectId,
        before: beforeCard,
        after: CharacterCard.fromObject({ hiddenFeatures: suite.UpdatedFeatures }),
      });

      const finalState = scribeService.loadState(campaign.id).state;
      const oldTrackedFact = finalState.facts.find((fact) => fact.id === legacyTrackedFactId);
      const newTrackedFact = finalState.facts.find((fact) => fact.id === updatedCard.filedFactIds.hiddenFeatures);
      const publicStoryFact = finalState.facts.find((fact) => fact.text === suite.PublicStoryFeature);

      assert.equal(oldTrackedFact.status, ScribeReplay.Status.Removed);
      assert.equal(newTrackedFact.status, ScribeReplay.Status.InForce);
      assert.equal(newTrackedFact.hidden, true);
      assert.equal(newTrackedFact.text, suite.UpdatedFeatures);
      assert.equal(publicStoryFact.status, ScribeReplay.Status.InForce);
      assert.equal(publicStoryFact.hidden, false);

      const presentSubjectIds = [rowan.scribeSubjectId, mara.scribeSubjectId, corin.scribeSubjectId];

      const corinSlice = buildViewerSlice({
        state: finalState,
        campaign,
        viewer: { omniscient: false, subjectId: corin.scribeSubjectId, characterId: corin.id },
        presentSubjectIds,
      });
      assert.equal(corinSlice.text.includes(suite.PublicStoryFeature), true);
      assert.equal(corinSlice.text.includes(suite.UpdatedFeatures), false);
      assert.equal(corinSlice.text.includes(suite.OldTrackedFeatures), false);

      const maraSlice = buildViewerSlice({
        state: finalState,
        campaign,
        viewer: { omniscient: false, subjectId: mara.scribeSubjectId, characterId: mara.id },
        presentSubjectIds,
      });
      assert.equal(maraSlice.text.includes(suite.PublicStoryFeature), true);
      assert.equal(maraSlice.text.includes(suite.UpdatedFeatures), true);
    } finally {
      store.close();
    }
  });
});

describe('RP #4 Task 2: Scribe secret premise isolation', () => {
  const SCRIBE_SECRET_SUITE = Object.freeze({
    CampaignId: 'camp-scribe-secret',
    Premise: 'A quiet harbor town bound by smuggling oaths.',
    SecretPremise: 'SCRIBE_SECRET_42: The harbor master secretly forged the quarantine seal.',
    BlankValues: Object.freeze(['', '   ']),
    PlayerAction: 'Rowan checks the harbor bell.',
    NarrationReply: 'Frost settles on the pier planks.',
    TellInstruction: 'Rowan hides a brass cipher key in his boot.',
    StoryAnswer: '=== FACTS\nRowan | trait | keeps a brass cipher key | hidden | #1\n',
    TellAnswer: '=== FACTS\nRowan | belonging | brass cipher key | hidden | #1\n',
    FirstCall: 0,
    SecondCall: 1,
    UserMessageIndex: 1,
    NotePosition: 1,
    SceneOne: 1,
    EmptyProfile: null,
  });

  /**
   * @param {{secretPremise?: string}} [options]
   * @returns {{store: SqliteStore, campaign: object, rowan: object}}
   * @throws {Error}
   */
  function createSecretScribeWorld({ secretPremise = SCRIBE_SECRET_SUITE.SecretPremise } = {}) {
    const { store, campaign, rowan } = createSeededCampaign();
    store.updateCampaign(campaign.id, {
      premise: SCRIBE_SECRET_SUITE.Premise,
      secretPremise,
    });
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: SCRIBE_SECRET_SUITE.PlayerAction,
        sceneNumber: SCRIBE_SECRET_SUITE.SceneOne,
        witnessIds: [rowan.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: rowan.id,
        speakerName: rowan.name,
        text: SCRIBE_SECRET_SUITE.PlayerAction,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: SCRIBE_SECRET_SUITE.NarrationReply,
        sceneNumber: SCRIBE_SECRET_SUITE.SceneOne,
        witnessIds: [rowan.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SCRIBE_SECRET_SUITE.NarrationReply,
        },
      ],
      nextSceneState: {
        ...campaign.sceneState,
        sceneType: SceneType.Public,
        presentIds: [rowan.id],
        remoteIds: [],
      },
    });
    return { store, campaign: store.getCampaign(campaign.id), rowan };
  }

  it('ScribeAnalyzer.input and notesInput include SecretPremise heading when non-empty and omit when blank', () => {
    const { store, campaign } = createSecretScribeWorld();
    try {
      const service = new ScribeService({ store });
      const loaded = service.loadState(campaign.id);
      const headings = ScribeAnalyzer.Settings.Headings;
      const secretSection = ScribeAnalyzer.section(headings.SecretPremise, [SCRIBE_SECRET_SUITE.SecretPremise]);

      const storyUser = ScribeAnalyzer.input(
        loaded.state,
        loaded.player,
        loaded.messages,
        SCRIBE_SECRET_SUITE.EmptyProfile,
        loaded.premise,
        SCRIBE_SECRET_SUITE.SecretPremise,
      );
      assert.equal(storyUser.includes(secretSection), true);
      assert.equal(storyUser.indexOf(headings.Premise) < storyUser.indexOf(secretSection), true);
      assert.equal(storyUser.indexOf(secretSection) < storyUser.indexOf(headings.Subjects), true);

      const notesUser = ScribeAnalyzer.notesInput(
        loaded.state,
        loaded.player,
        [{ text: SCRIBE_SECRET_SUITE.TellInstruction, position: SCRIBE_SECRET_SUITE.NotePosition }],
        loaded.premise,
        SCRIBE_SECRET_SUITE.SecretPremise,
      );
      assert.equal(notesUser.includes(secretSection), true);
      assert.equal(notesUser.indexOf(headings.Premise) < notesUser.indexOf(secretSection), true);
      assert.equal(notesUser.indexOf(secretSection) < notesUser.indexOf(headings.Subjects), true);

      for (const blankSecret of SCRIBE_SECRET_SUITE.BlankValues) {
        const blankStoryUser = ScribeAnalyzer.input(
          loaded.state,
          loaded.player,
          loaded.messages,
          SCRIBE_SECRET_SUITE.EmptyProfile,
          loaded.premise,
          blankSecret,
        );
        const blankNotesUser = ScribeAnalyzer.notesInput(
          loaded.state,
          loaded.player,
          [{ text: SCRIBE_SECRET_SUITE.TellInstruction, position: SCRIBE_SECRET_SUITE.NotePosition }],
          loaded.premise,
          blankSecret,
        );
        assert.equal(blankStoryUser.includes(headings.SecretPremise), false);
        assert.equal(blankNotesUser.includes(headings.SecretPremise), false);
      }
    } finally {
      store.close();
    }
  });

  /**
   * @param {string} secretPremise
   * @returns {Promise<{storyUser: string, tellUser: string}>}
   * @throws {Error}
   */
  async function runUpdateAndTell(secretPremise) {
    const world = createSecretScribeWorld({ secretPremise });
    try {
      const { client, calls } = createFakeClient(
        [SCRIBE_SECRET_SUITE.StoryAnswer, SCRIBE_SECRET_SUITE.TellAnswer],
        { store: world.store },
      );
      const service = new ScribeService({ store: world.store, client });
      await service.updateMemory({ campaignId: world.campaign.id });
      const storyUser = calls[SCRIBE_SECRET_SUITE.FirstCall].messages[SCRIBE_SECRET_SUITE.UserMessageIndex].content;

      await service.tellPreview({
        campaignId: world.campaign.id,
        instruction: SCRIBE_SECRET_SUITE.TellInstruction,
      });
      const tellUser = calls[SCRIBE_SECRET_SUITE.SecondCall].messages[SCRIBE_SECRET_SUITE.UserMessageIndex].content;
      return { storyUser, tellUser };
    } finally {
      world.store.close();
    }
  }

  it('ScribeService.updateMemory and tellPreview forward campaign.secretPremise and omit when blank', async () => {
    const headings = ScribeAnalyzer.Settings.Headings;
    const expectedSection = ScribeAnalyzer.section(headings.SecretPremise, [SCRIBE_SECRET_SUITE.SecretPremise]);

    const populated = await runUpdateAndTell(SCRIBE_SECRET_SUITE.SecretPremise);
    assert.equal(populated.storyUser.includes(expectedSection), true);
    assert.equal(populated.tellUser.includes(expectedSection), true);

    for (const blankSecret of SCRIBE_SECRET_SUITE.BlankValues) {
      const blankResult = await runUpdateAndTell(blankSecret);
      assert.equal(blankResult.storyUser.includes(headings.SecretPremise), false);
      assert.equal(blankResult.tellUser.includes(headings.SecretPremise), false);
    }

    const legacyStore = {
      /**
       * @returns {{id: string, playerCharacterId: null, premise: string}}
       */
      getCampaign() {
        return {
          id: SCRIBE_SECRET_SUITE.CampaignId,
          playerCharacterId: null,
          premise: SCRIBE_SECRET_SUITE.Premise,
        };
      },
      /**
       * @returns {{items: Array<object>, nextCursor: null}}
       */
      listTurns() {
        return { items: [], nextCursor: null };
      },
      /**
       * @returns {null}
       */
      getScribeBook() {
        return null;
      },
    };
    const legacyService = new ScribeService({ store: legacyStore });
    const legacyLoaded = legacyService.loadState(SCRIBE_SECRET_SUITE.CampaignId);
    assert.equal(legacyLoaded.secretPremise, ScribeAnalyzer.Settings.Nothing);
  });
});

const SCRIBE_TASK1_HYGIENE_SUITE = Object.freeze({
  SuiteName: 'Playtest Hygiene Task 1: Scribe/Pedant full replyReserve and ScribeAnswer subject-label guard',
  TestServiceCaps: 'passes full replyReserve for PedantService and ScribeService and reports replyReserve in cutoff errors',
  TestSubjectLabelGuard: 'strips leading fact-ID prefixes, rejects bare fact IDs, and parses parenthesized SUBJECTS cleanly',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  HighReserve: 8000,
  LowReserve: 500,
  TellInstruction: 'Record that Mara keeps a brass compass.',
  TellReply: '=== FACTS\nMara | belonging | keeps a brass compass | #1',
  PedantEmptyReply: '=== CONTRADICTIONS\n(none)',
  GarbageReply: 'Not pipe delimited output.',
  ValidFactReply: '=== FACTS\nMara | trait | stays alert | #1',
  TurnCountOne: 1,
  CorwinName: 'Corwin',
  DanathName: 'Danath',
  GreyhollowName: 'Greyhollow',
  HanaName: 'Hana',
  OswinLabel: "Oswin (Tamsin's uncle)",
  ChangeFactId: 'F12',
  SubjectKindCharacter: 'character',
  SubjectKindPlace: 'place',
  FactCategoryTrait: 'trait',
  SubjectsBlock: 'SUBJECTS',
  NamesBlock: 'NAMES',
  FactsBlock: 'FACTS',
  PrefixCleanInputs: Object.freeze([
    Object.freeze({ input: 'F62 Corwin', expected: 'Corwin' }),
    Object.freeze({ input: 'F62 F63 Corwin', expected: 'Corwin' }),
    Object.freeze({ input: 'f77 Well', expected: 'Well' }),
  ]),
  BareFactInputs: Object.freeze(['F62', 'f220', 'F62   ', 'F62 Narrator']),
  ParenthesizedInput: [
    '=== SUBJECTS',
    'Danath (character)',
    'Greyhollow (Place)',
    'Hana | character',
  ].join('\n'),
  GuardEdgeInput: [
    '=== SUBJECTS',
    'F62 Danath (character)',
    "Oswin (Tamsin's uncle) | character",
    'F62 (character)',
    'Danath (wizard)',
  ].join('\n'),
  ChangesIntactInput: [
    '=== CHANGES',
    'F12 | Corwin | trait | wears a blue cloak | #1',
  ].join('\n'),
  ChangeStatement: 'wears a blue cloak',
  BlockNames: Object.freeze(['FACTS', 'SUBJECTS', 'NAMES']),
});

describe(SCRIBE_TASK1_HYGIENE_SUITE.SuiteName, () => {
  /**
   * @param {string} blockName
   * @param {string} labelField
   * @returns {string}
   */
  function buildBlockRow(blockName, labelField) {
    const suite = SCRIBE_TASK1_HYGIENE_SUITE;
    if (blockName === suite.SubjectsBlock) {
      return `=== ${suite.SubjectsBlock}\n${labelField} | ${suite.SubjectKindCharacter}`;
    }
    if (blockName === suite.NamesBlock) {
      return `=== ${suite.NamesBlock}\n${labelField} | ${suite.CorwinName} | #${suite.One}`;
    }
    return `=== ${suite.FactsBlock}\n${labelField} | ${suite.FactCategoryTrait} | keeps watch | #${suite.One}`;
  }

  it(SCRIBE_TASK1_HYGIENE_SUITE.TestServiceCaps, async () => {
    const suite = SCRIBE_TASK1_HYGIENE_SUITE;
    const minimalHeadroom = OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal];
    const cappedScribeHeadroom = Math.min(minimalHeadroom, ScribeService.Settings.MaxReasoningHeadroom);
    for (const [reserveValue, expectedScribeTokens, expectedPedantTokens] of [
      [
        suite.HighReserve,
        ScribeService.Settings.MaxOutputTokens + cappedScribeHeadroom,
        Math.min(suite.HighReserve, PedantService.Settings.MaxOutputTokens),
      ],
      [
        suite.LowReserve,
        ScribeService.Settings.MaxOutputTokens + cappedScribeHeadroom,
        Math.min(suite.LowReserve, PedantService.Settings.MaxOutputTokens),
      ],
    ]) {
      const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: reserveValue });
      try {
        seedSubjects({ store, campaign, characters: [rowan, mara] });
        importTurnRun({
          store,
          campaign,
          rowan,
          mara,
          firstNumber: suite.One,
          count: suite.Two,
          bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
        });

        const scribeFake = createFakeClient(
          [suite.GarbageReply, suite.ValidFactReply, suite.TellReply],
          { store },
        );
        const scribeService = new ScribeService({ store, client: scribeFake.client });
        await scribeService.updateMemory({ campaignId: campaign.id });
        await scribeService.tellPreview({ campaignId: campaign.id, instruction: suite.TellInstruction });

        assert.equal(scribeFake.calls.length, suite.Three);
        for (const call of scribeFake.calls) {
          assert.equal(call.max_tokens, expectedScribeTokens);
        }

        const loadedState = scribeService.loadState(campaign.id);
        const pedantFake = createFakeClient([suite.PedantEmptyReply], { store });
        const pedantService = new PedantService({ store, client: pedantFake.client, scribeService });
        await pedantService.checkTurn({ campaignId: campaign.id, turn: loadedState.turns.at(-suite.One) });
        assert.equal(pedantFake.calls.length, suite.One);
        assert.equal(pedantFake.calls[suite.Zero].max_tokens, expectedPedantTokens);
      } finally {
        store.close();
      }
    }

    const cutoffWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = cutoffWorld;
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.TurnCountOne,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      const { client } = createFakeClient([cutOffReplyFor(BudgetSuite.DiscardedTag)], { store });
      const scribeService = new ScribeService({ store, client });
      const expectedCutoffMessage = `Scribe answer for turn #1 was cut off at the Scribe output cap (${ScribeService.Settings.MaxOutputTokens} tokens) on ${BudgetSuite.Model}.`;
      await assert.rejects(
        scribeService.updateMemory({ campaignId: campaign.id }),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(error.message, expectedCutoffMessage);
          return true;
        },
      );
    } finally {
      cutoffWorld.store.close();
    }
  });

  it(SCRIBE_TASK1_HYGIENE_SUITE.TestSubjectLabelGuard, () => {
    const suite = SCRIBE_TASK1_HYGIENE_SUITE;

    for (const { input, expected } of suite.PrefixCleanInputs) {
      for (const blockName of suite.BlockNames) {
        const text = buildBlockRow(blockName, input);
        const parsed = ScribeAnswer.parse(text);
        const storyParsed = ScribeAnswer.parseStory(text);
        assert.equal(parsed.refused.length, suite.Zero);
        assert.equal(storyParsed.refused.length, suite.Zero);
        const expectedField = blockName === suite.NamesBlock
          ? parsed.operations[suite.Zero].name
          : parsed.operations[suite.Zero].label;
        assert.equal(expectedField, expected);
        const storyOp = [...storyParsed.rows.values()][suite.Zero];
        const storyField = blockName === suite.NamesBlock ? storyOp.name : storyOp.label;
        assert.equal(storyField, expected);
      }
    }

    for (const badInput of suite.BareFactInputs) {
      for (const blockName of suite.BlockNames) {
        const text = buildBlockRow(blockName, badInput);
        const parsed = ScribeAnswer.parse(text);
        const storyParsed = ScribeAnswer.parseStory(text);
        assert.equal(parsed.operations.length, suite.Zero);
        assert.equal(parsed.refused.length, suite.One);
        assert.equal(parsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Name);
        assert.equal(storyParsed.rows.size, suite.Zero);
        assert.equal(storyParsed.refused.length, suite.One);
        assert.equal(storyParsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Name);
      }
    }

    const parenParsed = ScribeAnswer.parse(suite.ParenthesizedInput);
    const parenStory = ScribeAnswer.parseStory(suite.ParenthesizedInput);
    assert.equal(parenParsed.refused.length, suite.Zero);
    assert.equal(parenStory.refused.length, suite.Zero);
    const expectedSubjects = [
      { type: ScribeAnswer.Type.Subject, label: suite.DanathName, kind: suite.SubjectKindCharacter },
      { type: ScribeAnswer.Type.Subject, label: suite.GreyhollowName, kind: suite.SubjectKindPlace },
      { type: ScribeAnswer.Type.Subject, label: suite.HanaName, kind: suite.SubjectKindCharacter },
    ];
    assert.deepEqual(parenParsed.operations, expectedSubjects);
    assert.deepEqual([...parenStory.rows.values()], expectedSubjects);

    const edgeParsed = ScribeAnswer.parse(suite.GuardEdgeInput);
    assert.equal(edgeParsed.operations.length, suite.Two);
    assert.deepEqual(edgeParsed.operations[suite.Zero], {
      type: ScribeAnswer.Type.Subject,
      label: suite.DanathName,
      kind: suite.SubjectKindCharacter,
    });
    assert.deepEqual(edgeParsed.operations[suite.One], {
      type: ScribeAnswer.Type.Subject,
      label: suite.OswinLabel,
      kind: suite.SubjectKindCharacter,
    });
    assert.equal(edgeParsed.refused.length, suite.Two);
    assert.equal(edgeParsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Name);
    assert.equal(edgeParsed.refused[suite.One].reason, ScribeAnswer.Reason.Shape);

    const edgeStory = ScribeAnswer.parseStory(suite.GuardEdgeInput);
    assert.equal(edgeStory.rows.size, suite.Two);
    assert.equal(edgeStory.refused.length, suite.Two);
    assert.equal(edgeStory.refused[suite.Zero].reason, ScribeAnswer.Reason.Name);
    assert.equal(edgeStory.refused[suite.One].reason, ScribeAnswer.Reason.Shape);

    const changesParsed = ScribeAnswer.parse(suite.ChangesIntactInput);
    assert.equal(changesParsed.refused.length, suite.Zero);
    assert.equal(changesParsed.operations.length, suite.One);
    assert.equal(changesParsed.operations[suite.Zero].fact, suite.ChangeFactId);
    assert.equal(changesParsed.operations[suite.Zero].label, suite.CorwinName);
    assert.equal(changesParsed.operations[suite.Zero].category, suite.FactCategoryTrait);
    assert.equal(changesParsed.operations[suite.Zero].text, suite.ChangeStatement);
  });
});

const RP18_TASK1_PEDANT_SLOT_SUITE = Object.freeze({
  SuiteName: 'RP #18 Task 1: PedantService dedicated pedant slot and sampling isolation',
  TestIndependentSlotAndSampling: 'reads models.pedant and sampling.pedant independently of scribe, rejects blank pedant model, and exposes usesCustomModelProvider()',
  ScribeModel: 'vendor/scribe-only',
  PedantModel: 'vendor/pedant-dedicated',
  CustomProviderModel: 'vendor/pedant-provider',
  EmptyText: '',
  ScribeSampling: Object.freeze({
    temperature: 0.9,
    minP: 0.2,
    frequencyPenalty: 0.4,
    presencePenalty: 0.3,
    reasoning: ReasoningEffort.High,
  }),
  PedantSampling: Object.freeze({
    temperature: 0.15,
    minP: 0.05,
    frequencyPenalty: -0.1,
    presencePenalty: 0.25,
    reasoning: ReasoningEffort.Low,
  }),
  PedantNone: '=== CONTRADICTIONS\n(none)',
  MissingPedantError: 'Pedant model is not configured.',
  FirstTurn: 1,
  TurnCount: 2,
  Zero: 0,
  One: 1,
  LastIndex: -1,
});

describe(RP18_TASK1_PEDANT_SLOT_SUITE.SuiteName, () => {
  it(RP18_TASK1_PEDANT_SLOT_SUITE.TestIndependentSlotAndSampling, async () => {
    const suite = RP18_TASK1_PEDANT_SLOT_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign({
      scribeModel: suite.ScribeModel,
      pedantModel: suite.PedantModel,
    });
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      const imported = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.FirstTurn,
        count: suite.TurnCount,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });
      const replyTurn = store.getTurn(campaign.id, imported.at(suite.LastIndex).id);
      store.updateCampaign(campaign.id, {
        models: {
          scribe: suite.ScribeModel,
          pedant: suite.PedantModel,
        },
        sampling: {
          scribe: suite.ScribeSampling,
          pedant: suite.PedantSampling,
        },
      });

      const scribeService = new ScribeService({ store });
      const firstBatch = createFakeClient([suite.PedantNone]);
      const standardPedant = new PedantService({ store, client: firstBatch.client, scribeService });
      assert.equal(standardPedant.usesCustomModelProvider(), false);
      await standardPedant.checkTurn({ campaignId: campaign.id, turn: replyTurn });

      assert.equal(firstBatch.calls.length, suite.One);
      assert.equal(firstBatch.calls[suite.Zero].model, suite.PedantModel);
      assert.equal(firstBatch.calls[suite.Zero].temperature, suite.PedantSampling.temperature);
      assert.equal(firstBatch.calls[suite.Zero].min_p, suite.PedantSampling.minP);
      assert.equal(firstBatch.calls[suite.Zero].frequency_penalty, suite.PedantSampling.frequencyPenalty);
      assert.equal(firstBatch.calls[suite.Zero].presence_penalty, suite.PedantSampling.presencePenalty);
      assert.deepEqual(firstBatch.calls[suite.Zero].reasoning, {
        effort: suite.PedantSampling.reasoning,
        exclude: true,
      });

      store.updateCampaign(campaign.id, { models: { pedant: suite.EmptyText } });
      await assert.rejects(
        () => standardPedant.checkTurn({ campaignId: campaign.id, turn: replyTurn }),
        new Error(suite.MissingPedantError),
      );

      const providerBatch = createFakeClient([suite.PedantNone]);
      const customProviderPedant = new PedantService({
        store,
        client: providerBatch.client,
        scribeService,
        modelProvider: () => suite.CustomProviderModel,
      });
      assert.equal(customProviderPedant.usesCustomModelProvider(), true);
      await customProviderPedant.checkTurn({ campaignId: campaign.id, turn: replyTurn });
      assert.equal(providerBatch.calls.length, suite.One);
      assert.equal(providerBatch.calls[suite.Zero].model, suite.CustomProviderModel);
    } finally {
      store.close();
    }
  });
});

const LogicStageRefusalSuite = Object.freeze({
  SuiteName: 'Task 3: Logic stage refusal routing across Scribe, Pedant, Muse, and BookPass',
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-logic-refusal',
  StatusOk: 200,
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  FinishStop: 'stop',
  FinishContentFilter: 'content_filter',
  EmptyText: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  PrimaryScribeModel: 'openai/gpt-4.1-mini',
  PrimaryPedantModel: 'openai/gpt-4.1-mini',
  PrimaryMuseModel: 'openai/gpt-4.1-mini',
  PrimaryBookPassModel: 'openai/gpt-4.1-mini',
  LogicFallbackModel: 'deepseek/deepseek-logic-fallback',
  LargeContext: 128000,
  SmallFallbackContext: 12000,
  SmallReplyReserve: 400,
  SmallMuseFallbackContext: 1600,
  FallbackSampling: Object.freeze({
    temperature: 0.25,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.None,
  }),
  CampaignTitle: 'Harbor Watch',
  CampaignPremise: 'A quiet harbor town with shifting merchant loyalties.',
  PlayerName: 'Frost',
  PlayerSlug: 'frost',
  NpcName: 'Lize',
  NpcSlug: 'lize',
  Location: 'Harbor Inn',
  TimeLabel: 'Evening',
  ApiRefusalReason: 'Content policy refusal.',
  InlineRefusal: "I'm sorry, I cannot fulfill this explicit request.",
  MalformedText: 'Here is a narrative summary without any structured blocks or tags.',
  TurnUserText: 'Frost checks the harbor ledger and notes Lize has emerald eyes.',
  TurnAssistantText: 'Lize smiles across the counter, her amber eyes catching the lantern light.',
  ScribeRepairedOutput: '=== FACTS\nLize | eyes | green | #2',
  TellInstruction: 'Lize carries a brass key.',
  TellValidOutput: '=== FACTS\nLize | belonging | carries a brass key | #2',
  PedantRepairedOutput: '=== CONTRADICTIONS\nF1 | Lize | eyes | amber eyes',
  MuseHookText: 'A courier arrives with a sealed guild charter.',
  MuseRepairedSuggestion: '<suggestion>A drenched courier pushes through the inn door carrying a sealed guild charter.</suggestion>',
  MuseExpectedSuggestion: '@: A drenched courier pushes through the inn door carrying a sealed guild charter.',
  MuseRepairedOptions: [
    '<option label="Check the seal">"Hand that charter over before the wax runs," *I say.*</option>',
    '<option label="Stay cautious">*I watch the courier\'s boots and keep my hand near the ledger.*</option>',
    '<option label="Offer warmth">"Dry off by the fire first, then tell us who sent you."</option>',
  ].join('\n'),
  BookPassRepairedOutput: '=== FACTS\nLize | role | harbor quartermaster | #2',
  Usage: Object.freeze({ prompt_tokens: 100, completion_tokens: 30, cost: 0.001 }),
  ReasoningDetailType: 'reasoning.text',
  ReasoningDetailFormat: 'unknown',
  ThinkingFields: Object.freeze({
    reasoning: 'We need answer number only. Need compare 17*23=391, 19*21=399. Larger is 399. They ask "Which is larger... Answer with the number only." So number only 399.',
    provider: 'Sail Research',
    reasoningTokens: 47,
  }),
  PedantLowSampling: Object.freeze({
    temperature: 0.25,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.Low,
  }),
});

describe(LogicStageRefusalSuite.SuiteName, () => {
  const suite = LogicStageRefusalSuite;

  /**
   * @param {ReadonlyArray<{text?: string, content?: string | null, refusal?: string, finishReason?: string, reasoning?: string, provider?: string, reasoningTokens?: number}>} responses
   * @param {{replyLogCalls?: Array<object>}} [options]
   * @returns {{client: OpenRouterClient, calls: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  function createLogicRefusalClient(responses, { replyLogCalls = [] } = {}) {
    const queue = [...responses];
    const calls = [];
    const replyLog = {
      /**
       * @param {object} entry
       * @returns {void}
       */
      append(entry) {
        replyLogCalls.push(entry);
      },
    };
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: {
        delaysMs: [suite.Zero],
        wait: async () => {},
      },
      replyLog,
      fetchImpl: async (url, init) => {
        const body = JSON.parse(init.body);
        const callIndex = calls.length;
        calls.push(body);
        const entry = queue.shift();
        if (entry === undefined) {
          throw new Error(`Unexpected logic client call #${callIndex}.`);
        }
        return new Response(
          JSON.stringify({
            ...(entry.provider !== undefined ? { provider: entry.provider } : {}),
            choices: [
              {
                message: {
                  content: entry.content === undefined ? (entry.text ?? suite.EmptyText) : entry.content,
                  ...(entry.refusal !== undefined ? { refusal: entry.refusal } : {}),
                  ...(entry.reasoning !== undefined
                    ? {
                      reasoning: entry.reasoning,
                      reasoning_details: [{
                        type: suite.ReasoningDetailType,
                        text: entry.reasoning,
                        format: suite.ReasoningDetailFormat,
                        index: suite.Zero,
                      }],
                    }
                    : {}),
                },
                finish_reason: entry.finishReason ?? suite.FinishStop,
              },
            ],
            usage: entry.reasoningTokens !== undefined
              ? { ...suite.Usage, completion_tokens_details: { reasoning_tokens: entry.reasoningTokens } }
              : suite.Usage,
          }),
          { status: suite.StatusOk, headers: { [suite.ContentTypeHeader]: suite.JsonContentType } },
        );
      },
    });
    return { client, calls };
  }

  /**
   * @param {string} refusalPolicy
   * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object, assistantTurn: object}}
   * @throws {Error}
   */
  function createSeededLogicWorld(refusalPolicy) {
    const store = new SqliteStore(suite.MemoryDb);
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      premise: suite.CampaignPremise,
      refusalPolicy,
      sceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        location: suite.Location,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
      },
    });
    const frost = store.createCharacter(campaign.id, {
      name: suite.PlayerName,
      slug: suite.PlayerSlug,
      tier: CharacterTier.Main,
      isPlayer: true,
      avatarToken: AvatarToken.Default,
      card: CharacterCard.empty(),
    });
    const lize = store.createCharacter(campaign.id, {
      name: suite.NpcName,
      slug: suite.NpcSlug,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Default,
      card: CharacterCard.empty(),
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: frost.id,
      models: {
        scribe: suite.PrimaryScribeModel,
        pedant: suite.PrimaryPedantModel,
        muse: suite.PrimaryMuseModel,
        bookPass: suite.PrimaryBookPassModel,
        logicFallback: suite.LogicFallbackModel,
      },
      sampling: {
        logicFallback: suite.FallbackSampling,
      },
      sceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lize.id],
      },
    });
    const committed = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.TurnUserText,
        witnessIds: [frost.id, lize.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: frost.id,
        speakerName: frost.name,
        text: suite.TurnUserText,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: suite.TurnAssistantText,
        witnessIds: [frost.id, lize.id],
      },
      assistantBeats: [{
        speakerType: SpeakerType.Character,
        characterId: lize.id,
        speakerName: lize.name,
        text: suite.TurnAssistantText,
      }],
      nextSceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lize.id],
      },
    });
    return {
      store,
      campaign: store.getCampaign(campaign.id),
      frost,
      lize,
      assistantTurn: committed.assistantTurn,
    };
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @returns {Promise<ScribeService>}
   * @throws {Error}
   */
  async function createScribeServiceWithMemory(store, campaignId) {
    const scribeClient = createLogicRefusalClient([{ text: suite.ScribeRepairedOutput }]).client;
    const scribeService = new ScribeService({ store, client: scribeClient });
    await scribeService.updateMemory({ campaignId });
    return scribeService;
  }

  /**
   * @param {Array<{reasoning?: {exclude: boolean}}>} calls
   * @param {Array<{action: string, reasoning: string | null, reasoningTokens: number | null, provider: string | null}>} replyLogCalls
   * @param {string} expectedAction
   * @returns {void}
   * @throws {Error}
   */
  function assertThinkingLogged(calls, replyLogCalls, expectedAction) {
    const [firstCall] = calls;
    assert.equal(firstCall.reasoning.exclude, false);
    assert.equal(replyLogCalls.length, suite.One);
    const [loggedEntry] = replyLogCalls;
    assert.equal(loggedEntry.action, expectedAction);
    assert.equal(loggedEntry.reasoning, suite.ThinkingFields.reasoning);
    assert.equal(loggedEntry.reasoningTokens, suite.ThinkingFields.reasoningTokens);
    assert.equal(loggedEntry.provider, suite.ThinkingFields.provider);
  }

  it('recovers ScribeService updateMemory and tellPreview through RefusalRouter -> logicFallback -> FormatRepair', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.NonExplicitThenFallback);
    try {
      const { store, campaign } = world;
      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishContentFilter },
        { text: suite.MalformedText, finishReason: suite.FinishStop },
        { text: suite.ScribeRepairedOutput, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishStop },
        { text: suite.TellValidOutput, finishReason: suite.FinishStop },
      ], { replyLogCalls });

      const catalog = {
        /**
         * @param {string} modelId
         * @returns {number}
         */
        contextLength(modelId) {
          return modelId === suite.LogicFallbackModel ? suite.SmallFallbackContext : suite.LargeContext;
        },
      };
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const updated = await scribeService.updateMemory({ campaignId: campaign.id });

      assert.equal(updated.updated, true);
      assert.equal(calls.length, suite.Four);
      assert.equal(calls[suite.Zero].model, suite.PrimaryScribeModel);
      assert.equal(
        calls[suite.Zero].messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicFramingLine),
        true,
      );
      assert.equal(
        calls[suite.One].messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
        true,
      );
      assert.equal(calls[suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Two].temperature, suite.FallbackSampling.temperature);
      assert.equal(calls[suite.Three].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].temperature, suite.FallbackSampling.temperature);
      assert.deepEqual(
        replyLogCalls.map((entry) => entry.action),
        [
          ReplyLogAction.ScribeUpdate,
          ReplyLogAction.RefusalRetryNonExplicit,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.ScribeRepair,
        ],
      );

      const preview = await scribeService.tellPreview({
        campaignId: campaign.id,
        instruction: suite.TellInstruction,
      });
      assert.equal(preview.operations.length, suite.One);
      assert.equal(calls.length, suite.Four + suite.Two);
      assert.equal(
        calls[suite.Four + suite.One].messages[suite.Zero].content.includes(
          ContentGuidance.Settings.LogicNonExplicitRetryLine,
        ),
        true,
      );
    } finally {
      world.store.close();
    }
  });

  it('recovers PedantService checkTurn through RefusalRouter -> logicFallback -> FormatRepair', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.NonExplicitThenFallback);
    try {
      const { store, campaign, assistantTurn } = world;
      const scribeClient = createLogicRefusalClient([{ text: suite.ScribeRepairedOutput }]).client;
      const scribeService = new ScribeService({ store, client: scribeClient });
      await scribeService.updateMemory({ campaignId: campaign.id });

      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishContentFilter },
        { text: suite.MalformedText, finishReason: suite.FinishStop },
        { text: suite.PedantRepairedOutput, finishReason: suite.FinishStop },
      ], { replyLogCalls });

      const catalog = {
        /**
         * @param {string} modelId
         * @returns {number}
         */
        contextLength(modelId) {
          return modelId === suite.LogicFallbackModel ? suite.SmallFallbackContext : suite.LargeContext;
        },
      };
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog: catalog });
      const findings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });

      assert.equal(findings.length, suite.One);
      assert.equal(findings[suite.Zero].kind, FindingKind.Contradiction);
      assert.equal(calls.length, suite.Four);
      assert.equal(calls[suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].temperature, suite.FallbackSampling.temperature);
      assert.deepEqual(
        replyLogCalls.map((entry) => entry.action),
        [
          ReplyLogAction.PedantCheck,
          ReplyLogAction.RefusalRetryNonExplicit,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.PedantRepair,
        ],
      );
    } finally {
      world.store.close();
    }
  });

  it('recovers MuseService suggestDevelopment and suggestPlayerReplies through RefusalRouter -> logicFallback -> FormatRepair', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.NonExplicitThenFallback);
    try {
      const { store, campaign } = world;
      store.updateSettings({ replyReserve: suite.SmallReplyReserve });
      store.createCampaignHook(campaign.id, {
        text: suite.MuseHookText,
        status: HookStatus.Active,
      });

      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishContentFilter },
        { text: suite.MalformedText, finishReason: suite.FinishStop },
        { text: suite.MuseRepairedSuggestion, finishReason: suite.FinishStop },
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishContentFilter },
        { text: suite.MalformedText, finishReason: suite.FinishStop },
        { text: suite.MuseRepairedOptions, finishReason: suite.FinishStop },
      ], { replyLogCalls });

      const catalog = {
        /**
         * @param {string} modelId
         * @returns {number}
         */
        contextLength(modelId) {
          return modelId === suite.LogicFallbackModel ? suite.SmallMuseFallbackContext : suite.LargeContext;
        },
      };
      const scribeService = new ScribeService({ store, client });
      const museService = new MuseService({ store, client, scribeService, modelCatalog: catalog });

      const suggestion = await museService.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(suggestion.text, suite.MuseExpectedSuggestion);
      assert.equal(calls[suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].temperature, suite.FallbackSampling.temperature);

      const replies = await museService.suggestPlayerReplies({ campaignId: campaign.id });
      assert.equal(replies.options.length, suite.Three);
      assert.equal(calls[suite.Four + suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Four + suite.Three].model, suite.LogicFallbackModel);
      assert.deepEqual(
        replyLogCalls.map((entry) => entry.action),
        [
          ReplyLogAction.MuseSuggest,
          ReplyLogAction.RefusalRetryNonExplicit,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.MuseSuggestRepair,
          ReplyLogAction.MuseReplyOptions,
          ReplyLogAction.RefusalRetryNonExplicit,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.MuseReplyOptionsRepair,
        ],
      );
    } finally {
      world.store.close();
    }
  });

  it('loads campaign refusalPolicy in BookPassService.runForScene and routes through logicFallback -> FormatRepair', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.FallbackOnly);
    try {
      const { store, campaign } = world;
      const scribeClient = createLogicRefusalClient([{ text: suite.ScribeRepairedOutput }]).client;
      const scribeService = new ScribeService({ store, client: scribeClient });
      await scribeService.updateMemory({ campaignId: campaign.id });

      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.MalformedText, finishReason: suite.FinishStop },
        { text: suite.BookPassRepairedOutput, finishReason: suite.FinishStop },
      ], { replyLogCalls });

      const catalog = {
        /**
         * @param {string} modelId
         * @returns {number}
         */
        contextLength(modelId) {
          return modelId === suite.LogicFallbackModel ? suite.SmallFallbackContext : suite.LargeContext;
        },
      };
      const bookPassService = new BookPassService({ store, client, scribeService, modelCatalog: catalog });
      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
        force: true,
      });

      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, suite.One);
      assert.equal(calls.length, suite.Three);
      assert.equal(calls[suite.Zero].model, suite.PrimaryBookPassModel);
      assert.equal(calls[suite.One].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.One].temperature, suite.FallbackSampling.temperature);
      assert.equal(calls[suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Two].temperature, suite.FallbackSampling.temperature);
      assert.deepEqual(
        replyLogCalls.map((entry) => entry.action),
        [
          ReplyLogAction.BookPass,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.BookPassRepair,
        ],
      );
    } finally {
      world.store.close();
    }
  });

  it('PedantService.checkTurn asks for its thinking and logs it', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.NonExplicitThenFallback);
    try {
      const { store, campaign, assistantTurn } = world;
      store.updateCampaign(campaign.id, {
        sampling: {
          logicFallback: suite.FallbackSampling,
          pedant: suite.PedantLowSampling,
        },
      });
      const scribeService = await createScribeServiceWithMemory(store, campaign.id);

      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        {
          text: suite.PedantRepairedOutput,
          ...suite.ThinkingFields,
        },
      ], { replyLogCalls });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });

      assertThinkingLogged(calls, replyLogCalls, ReplyLogAction.PedantCheck);
    } finally {
      world.store.close();
    }
  });

  it('BookPassService.runForScene asks for its thinking and logs it', async () => {
    const world = createSeededLogicWorld(RefusalPolicy.FallbackOnly);
    try {
      const { store, campaign } = world;
      const scribeService = await createScribeServiceWithMemory(store, campaign.id);

      const replyLogCalls = [];
      const { client, calls } = createLogicRefusalClient([
        {
          text: suite.BookPassRepairedOutput,
          ...suite.ThinkingFields,
        },
      ], { replyLogCalls });
      const bookPassService = new BookPassService({ store, client, scribeService });
      await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
        force: true,
      });

      assertThinkingLogged(calls, replyLogCalls, ReplyLogAction.BookPass);
    } finally {
      world.store.close();
    }
  });
});

const PEDANT_RESOLVE_GUARANTEES_SUITE = Object.freeze({
  SuiteName: 'PedantService.resolveFinding Told guard and guaranteed Ruled overwrite',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  TurnUserAsk: 'What do we know now?',
  TurnAssistantReply: 'She glanced across the pier.',
  TurnUserSecond: 'And later that night?',
  TurnAssistantSecond: 'A lantern flared on the quay.',
  TimeMorning: 'Morning',
  LocationPier: 'Pier',
  LocationQuay: 'Quay',
  CategoryEyes: 'eyes',
  CategoryBuild: 'build',
  CategoryTrait: 'trait',
  CategoryCondition: 'condition',
  CategoryRelation: 'relation',
  EyesInitial: 'Storm-colored blue-grey',
  EyesFirstOverride: 'storm-grey eyes',
  EyesSecondOverride: 'pale amber eyes',
  EyesConflictStory: 'crimson eyes',
  EyesMadeInitial: 'hazel eyes',
  EyesMadeEdited: 'golden eyes',
  EyesMadeOverride: 'emerald eyes',
  BuildHuman: '6 feet tall in human form',
  BuildHumanLean: 'in human form she is lean',
  BuildHumanWiry: 'wiry',
  BuildHumanRefined: '5 feet 11 inches tall',
  BuildHumanDecided: 'athletic in human form',
  BuildHumanCompeting: '6 feet 2 inches tall in human form',
  BuildDragon: '12 feet long in dragon form',
  BuildBroadBare: 'broad-shouldered',
  BuildFormHuman: 'human',
  BuildFormDragon: 'dragon',
  BuildDimHeight: 'height',
  BuildDimLength: 'length',
  OffBookTargetName: 'Vesper Ghost',
  TraitInitial: 'keeps a hidden ledger',
  TraitOverride: 'carries a weathered ledger',
  ConditionInitial: 'wearing a torn velvet cloak',
  ConditionOverride: 'wearing a fur-lined wool coat',
  ReportedTraitInitial: 'claims to despise smugglers',
  ReportedTraitOverride: 'quietly helps smugglers at midnight',
  RelationTargetVesper: 'Vesper',
  RelationInitial: 'distrusts Vesper on sight',
  RelationOverride: 'relies on Vesper at night',
  SummaryPlaceholder: 'Finding summary',
  QuotePlaceholder: 'quote text',
  NameMismatchQuote: 'Marra',
  ToldKindErrorPattern: /Told resolution is only valid for secret leak findings\./,
});

describe(PEDANT_RESOLVE_GUARANTEES_SUITE.SuiteName, () => {
  it('rejects Told on Contradiction and NameMismatch with RangeError while allowing SecretLeak Told', async () => {
    const suite = PEDANT_RESOLVE_GUARANTEES_SUITE;
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      const initialLoaded = scribeService.loadState(campaign.id);
      for (const character of [rowan, mara, corin]) {
        ScribeLogCore.syncCharacterSubject(initialLoaded.log, initialLoaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        initialLoaded.state = ScribeReplay.run(initialLoaded.log, []);
      }
      ScribeLogCore.append(
        initialLoaded.log,
        initialLoaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryTrait,
            target: null,
            text: suite.TraitInitial,
            position: firstPair.assistantTurn.seq,
            hidden: true,
          },
        ],
        { messages: initialLoaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(initialLoaded.log),
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserSecond,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: suite.TurnAssistantSecond,
          },
        ],
        nextSceneState: {
          sceneNumber: suite.Two,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationPier,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const factId = scribeService.loadState(campaign.id).state.facts[suite.Zero].id;
      const inserted = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId,
          category: suite.CategoryTrait,
          bookText: suite.TraitInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.QuotePlaceholder,
        },
        {
          kind: FindingKind.NameMismatch,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId,
          category: ScribeLogCore.Settings.AkaCategory,
          bookText: mara.name,
          summary: suite.SummaryPlaceholder,
          quote: suite.NameMismatchQuote,
        },
        {
          kind: FindingKind.SecretLeak,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: corin.id,
          factId,
          category: suite.CategoryTrait,
          bookText: suite.TraitInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.QuotePlaceholder,
        },
      ]);

      const pedantService = new PedantService({ store, scribeService });
      for (const disallowedFinding of [inserted[suite.Zero], inserted[suite.One]]) {
        assert.throws(
          () => pedantService.resolveFinding({
            campaignId: campaign.id,
            findingId: disallowedFinding.id,
            action: FindingStatus.Told,
          }),
          (error) => error instanceof RangeError && suite.ToldKindErrorPattern.test(error.message),
        );
        const stillOpen = store.listFindings(campaign.id, { status: FindingStatus.Open }).items
          .find((item) => item.id === disallowedFinding.id);
        assert.notEqual(stillOpen, undefined);
      }

      const secretResult = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.Two].id,
        action: FindingStatus.Told,
      });
      assert.equal(secretResult.status, FindingStatus.Told);
      const afterTell = scribeService.loadState(campaign.id).state;
      const toldFact = ScribeLogCore.lookup(afterTell.facts, factId);
      assert.equal(ScribeKnowledge.knows(afterTell, corin.scribeSubjectId, toldFact), true);
    } finally {
      store.close();
    }
  });

  it('persists Ruled replacements across Fixed, re-pinned Fixed, Moving/Passing, Reported, Build combine-collisions, and off-book relations', async () => {
    const suite = PEDANT_RESOLVE_GUARANTEES_SUITE;
    const { store, campaign, rowan, mara, vesper } = createSeededCampaign();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id, vesper.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      let initialLoaded = scribeService.loadState(campaign.id);
      for (const character of [rowan, mara, vesper]) {
        ScribeLogCore.syncCharacterSubject(initialLoaded.log, initialLoaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        initialLoaded.state = ScribeReplay.run(initialLoaded.log, []);
      }
      ScribeLogCore.append(
        initialLoaded.log,
        initialLoaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryEyes,
            target: null,
            text: suite.EyesInitial,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryBuild,
            target: null,
            text: suite.BuildHuman,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryBuild,
            target: null,
            text: suite.BuildDragon,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryTrait,
            target: null,
            text: suite.TraitInitial,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryCondition,
            target: null,
            text: suite.ConditionInitial,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryRelation,
            target: suite.RelationTargetVesper,
            text: suite.RelationInitial,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: initialLoaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(initialLoaded.log),
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserSecond,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantSecond,
          },
        ],
        nextSceneState: {
          sceneNumber: suite.Two,
          day: suite.One,
          timeLabel: suite.TimeMorning,
          location: suite.LocationQuay,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      let loaded = scribeService.loadState(campaign.id);
      const unreadSecond = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      const humanBuildFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHuman,
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Refine,
            fact: humanBuildFact.id,
            label: mara.name,
            category: suite.CategoryBuild,
            target: null,
            text: suite.BuildHumanRefined,
            position: secondPair.assistantTurn.seq,
          },
        ],
        { messages: unreadSecond, origin: ScribeLogCore.Origin.Story },
      );
      const replayed = ScribeReplay.run(
        loaded.log,
        loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
        null,
        new Map(loaded.messages.map((message) => [message.id, message.fingerprint])),
        null,
        null,
        loaded.messages,
      );
      ScribeLogCore.rule(loaded.log, replayed, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: mara.scribeSubjectId,
        category: suite.CategoryTrait,
        target: null,
        text: suite.ReportedTraitInitial,
        hidden: false,
        cite: null,
        position: suite.Zero,
        reported: true,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: secondPair.assistantTurn.seq,
        dirty: false,
      });

      loaded = scribeService.loadState(campaign.id);
      const eyesOriginalFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryEyes && fact.text === suite.EyesInitial,
      );
      const traitFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryTrait && fact.text === suite.TraitInitial,
      );
      const conditionFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryCondition && fact.text === suite.ConditionInitial,
      );
      const reportedTraitFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryTrait && fact.text === suite.ReportedTraitInitial,
      );
      const dragonBuildFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildDragon,
      );
      const refinedHumanBuildFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHumanRefined,
      );
      const relationFact = loaded.state.facts.find((fact) => fact.category === suite.CategoryRelation);
      assert.equal(reportedTraitFact.status, ScribeReplay.Status.Reported);
      assert.equal(ScribeReplay.decisionForm(loaded.state, refinedHumanBuildFact), suite.BuildFormHuman);

      const pedantService = new PedantService({ store, scribeService });
      const [
        eyesFinding,
        traitFinding,
        conditionFinding,
        reportedTraitFinding,
        reportedDupFinding,
        relationFinding,
        buildSwitchFinding,
      ] = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: eyesOriginalFact.id,
          category: suite.CategoryEyes,
          bookText: suite.EyesInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.EyesFirstOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: traitFact.id,
          category: suite.CategoryTrait,
          bookText: suite.TraitInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.TraitOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: conditionFact.id,
          category: suite.CategoryCondition,
          bookText: suite.ConditionInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.ConditionOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: reportedTraitFact.id,
          category: suite.CategoryTrait,
          bookText: suite.ReportedTraitInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.ReportedTraitOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: reportedTraitFact.id,
          category: suite.CategoryTrait,
          bookText: suite.ReportedTraitInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.ReportedTraitOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: relationFact.id,
          category: suite.CategoryRelation,
          bookText: suite.RelationInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.RelationOverride,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: refinedHumanBuildFact.id,
          category: suite.CategoryBuild,
          bookText: suite.BuildHumanRefined,
          summary: suite.SummaryPlaceholder,
          quote: suite.BuildDragon,
        },
      ]);

      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: eyesFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.EyesFirstOverride,
      });

      const thirdPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.Three,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      loaded = scribeService.loadState(campaign.id);
      const unreadThird = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryEyes,
            target: null,
            text: suite.EyesConflictStory,
            position: thirdPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: unreadThird, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: thirdPair.assistantTurn.seq,
        dirty: false,
      });
      let stateNow = scribeService.loadState(campaign.id).state;
      const eyesAfterConflict = stateNow.facts.filter(
        (fact) => fact.subject === mara.scribeSubjectId && fact.category === suite.CategoryEyes && fact.status === ScribeReplay.Status.InForce,
      );
      assert.equal(eyesAfterConflict.length, suite.One);
      assert.equal(eyesAfterConflict[suite.Zero].text, suite.EyesFirstOverride);
      assert.equal(eyesAfterConflict[suite.Zero].pinned, true);

      const secondEyesFinding = store.insertFindings(campaign.id, thirdPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: eyesAfterConflict[suite.Zero].id,
          category: suite.CategoryEyes,
          bookText: suite.EyesFirstOverride,
          summary: suite.SummaryPlaceholder,
          quote: suite.EyesSecondOverride,
        },
      ])[suite.Zero];
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: secondEyesFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.EyesSecondOverride,
      });
      stateNow = scribeService.loadState(campaign.id).state;
      const eyesAfterSecondPin = stateNow.facts.filter(
        (fact) => fact.subject === mara.scribeSubjectId && fact.category === suite.CategoryEyes && fact.status === ScribeReplay.Status.InForce,
      );
      assert.equal(eyesAfterSecondPin.length, suite.One);
      assert.equal(eyesAfterSecondPin[suite.Zero].text, suite.EyesSecondOverride);
      assert.equal(eyesAfterSecondPin[suite.Zero].pinned, true);

      loaded = scribeService.loadState(campaign.id);
      const madePinFactId = (() => {
        ScribeLogCore.rule(loaded.log, loaded.state, {
          type: ScribeLogCore.Ruling.Pin,
          subject: mara.scribeSubjectId,
          category: suite.CategoryEyes,
          target: null,
          text: suite.EyesMadeInitial,
          hidden: false,
        });
        let tempState = ScribeReplay.run(
          loaded.log,
          loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
          null,
          new Map(loaded.messages.map((message) => [message.id, message.fingerprint])),
          null,
          null,
          loaded.messages,
        );
        const createdPinFact = tempState.facts.find(
          (fact) => fact.category === suite.CategoryEyes && fact.text === suite.EyesMadeInitial && fact.made,
        );
        ScribeLogCore.rule(loaded.log, tempState, {
          type: ScribeLogCore.Ruling.EditFact,
          fact: createdPinFact.id,
          expected: ScribeLogCore.editExpected(createdPinFact, tempState),
          text: suite.EyesMadeEdited,
        });
        return createdPinFact.id;
      })();
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: thirdPair.assistantTurn.seq,
        dirty: false,
      });

      const collideTurnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.Three,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      loaded = scribeService.loadState(campaign.id);
      const unreadCollide = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryEyes,
            target: null,
            text: suite.EyesMadeInitial,
            position: collideTurnPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: unreadCollide, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: collideTurnPair.assistantTurn.seq,
        dirty: false,
      });

      const collideMadeFinding = store.insertFindings(campaign.id, collideTurnPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: madePinFactId,
          category: suite.CategoryEyes,
          bookText: suite.EyesMadeEdited,
          summary: suite.SummaryPlaceholder,
          quote: suite.EyesMadeOverride,
        },
      ])[suite.Zero];
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: collideMadeFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.EyesMadeOverride,
      });
      stateNow = scribeService.loadState(campaign.id).state;
      assert.equal(ScribeLogCore.lookup(stateNow.facts, madePinFactId), undefined);
      const eyesAfterMadeCollide = stateNow.facts.filter(
        (fact) => fact.subject === mara.scribeSubjectId && fact.category === suite.CategoryEyes && fact.status === ScribeReplay.Status.InForce,
      );
      assert.equal(eyesAfterMadeCollide.length, suite.One);
      assert.equal(eyesAfterMadeCollide[suite.Zero].text, suite.EyesMadeOverride);
      assert.equal(eyesAfterMadeCollide[suite.Zero].pinned, true);

      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: traitFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.TraitOverride,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: conditionFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.ConditionOverride,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: reportedTraitFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.ReportedTraitOverride,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: reportedDupFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.ReportedTraitOverride,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: relationFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.RelationOverride,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: buildSwitchFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.BuildDragon,
      });

      stateNow = scribeService.loadState(campaign.id).state;
      assert.equal(
        stateNow.facts.some((fact) => fact.category === suite.CategoryTrait && fact.text === suite.TraitOverride && fact.status === ScribeReplay.Status.InForce),
        true,
      );
      assert.equal(
        stateNow.facts.some((fact) => fact.category === suite.CategoryCondition && fact.text === suite.ConditionOverride && fact.status === ScribeReplay.Status.InForce),
        true,
      );
      const matchingReportedTraits = stateNow.facts.filter(
        (fact) => fact.category === suite.CategoryTrait && fact.text === suite.ReportedTraitOverride && fact.status === ScribeReplay.Status.InForce,
      );
      assert.equal(matchingReportedTraits.length, suite.One);
      assert.equal(
        stateNow.facts.some((fact) => fact.category === suite.CategoryRelation && fact.text === suite.RelationOverride && fact.status === ScribeReplay.Status.InForce),
        true,
      );
      const switchedDragonBuild = stateNow.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildDragon && fact.status === ScribeReplay.Status.InForce && fact.pinned,
      );
      assert.notEqual(switchedDragonBuild, undefined);
      assert.equal(ScribeReplay.decisionForm(stateNow, switchedDragonBuild), suite.BuildFormDragon);
      assert.equal(ScribeCategory.scope(switchedDragonBuild).dimension, suite.BuildDimLength);
      assert.equal(ScribeLogCore.lookup(stateNow.facts, refinedHumanBuildFact.id).status, ScribeReplay.Status.Removed);
      assert.equal(
        stateNow.facts.some((fact) => fact.text === suite.BuildDragon && fact.status === ScribeReplay.Status.Reported),
        false,
      );
      assert.equal(ScribeLogCore.lookup(stateNow.facts, dragonBuildFact.id).status, ScribeReplay.Status.InForce);
    } finally {
      store.close();
    }
  });

  it('exercises real EditFact combine-two-facts collision on a Build fact and preserves inherited form', () => {
    const suite = PEDANT_RESOLVE_GUARANTEES_SUITE;
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      let loaded = scribeService.loadState(campaign.id);
      for (const character of [rowan, mara]) {
        ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        loaded.state = ScribeReplay.run(loaded.log, []);
      }
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryBuild,
            target: null,
            text: suite.BuildHumanLean,
            position: firstPair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: firstPair.assistantTurn.seq,
        dirty: false,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserSecond,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantSecond,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantSecond,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.Two,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      loaded = scribeService.loadState(campaign.id);
      const unreadSecond = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      const baseHumanBuild = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHumanLean,
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Refine,
            fact: baseHumanBuild.id,
            label: mara.name,
            category: suite.CategoryBuild,
            target: null,
            text: suite.BuildHumanWiry,
            position: secondPair.assistantTurn.seq,
          },
        ],
        { messages: unreadSecond, origin: ScribeLogCore.Origin.Story },
      );
      const replayedSecond = ScribeReplay.run(
        loaded.log,
        loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
        null,
        new Map(loaded.messages.map((message) => [message.id, message.fingerprint])),
        null,
        null,
        loaded.messages,
      );
      ScribeLogCore.rule(loaded.log, replayedSecond, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: suite.CategoryBuild,
        target: null,
        text: suite.BuildBroadBare,
        hidden: false,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: secondPair.assistantTurn.seq,
        dirty: false,
      });

      loaded = scribeService.loadState(campaign.id);
      const initialPin = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildBroadBare && fact.made,
      );
      const disputedWiryFact = loaded.state.facts.find(
        (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHumanWiry,
      );
      assert.notEqual(initialPin, undefined);
      assert.equal(disputedWiryFact.status, ScribeReplay.Status.Disputed);
      assert.equal(ScribeReplay.decisionForm(loaded.state, disputedWiryFact), suite.BuildFormHuman);

      const keepFormFinding = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: disputedWiryFact.id,
          category: suite.CategoryBuild,
          bookText: suite.BuildHumanWiry,
          summary: suite.SummaryPlaceholder,
          quote: suite.BuildBroadBare,
        },
      ])[suite.Zero];
      const pedantService = new PedantService({ store, scribeService });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: keepFormFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.BuildBroadBare,
      });
      const stateNow = scribeService.loadState(campaign.id).state;
      assert.equal(ScribeLogCore.lookup(stateNow.facts, disputedWiryFact.id).status, ScribeReplay.Status.Removed);
      const pinnedBareBuild = stateNow.facts.find(
        (fact) =>
          fact.id !== initialPin.id &&
          fact.category === suite.CategoryBuild &&
          fact.text === suite.BuildBroadBare &&
          fact.status === ScribeReplay.Status.InForce &&
          fact.pinned,
      );
      assert.notEqual(pinnedBareBuild, undefined);
      assert.equal(ScribeReplay.decisionForm(stateNow, pinnedBareBuild), suite.BuildFormHuman);
    } finally {
      store.close();
    }
  });

  it('preserves inherited form on Reported Build facts with dimension when overridden with new or matching wording', () => {
    const suite = PEDANT_RESOLVE_GUARANTEES_SUITE;
    for (const replacementText of [suite.BuildBroadBare, suite.BuildHumanRefined]) {
      const { store, campaign, rowan, mara } = createSeededCampaign();
      try {
        const firstPair = store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: suite.TurnUserAsk,
            sceneNumber: suite.One,
            witnessIds: [rowan.id, mara.id],
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.TurnUserAsk,
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: suite.TurnAssistantReply,
            sceneNumber: suite.One,
            witnessIds: [rowan.id, mara.id],
          },
          assistantBeats: [
            {
              speakerType: SpeakerType.Character,
              characterId: mara.id,
              speakerName: mara.name,
              text: suite.TurnAssistantReply,
            },
          ],
          nextSceneState: {
            ...campaign.sceneState,
            presentIds: [rowan.id, mara.id],
            remoteIds: [],
          },
        });
        const scribeService = new ScribeService({ store });
        let loaded = scribeService.loadState(campaign.id);
        for (const character of [rowan, mara]) {
          ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
            subjectId: character.scribeSubjectId,
            name: character.name,
            aliases: character.aliases,
            kind: ScribeCategory.SubjectKinds.Character,
          });
          loaded.state = ScribeReplay.run(loaded.log, []);
        }
        ScribeLogCore.append(
          loaded.log,
          loaded.state,
          [
            {
              type: ScribeAnswer.Type.Fact,
              label: mara.name,
              category: suite.CategoryBuild,
              target: null,
              text: suite.BuildHuman,
              position: firstPair.assistantTurn.seq,
              hidden: false,
            },
          ],
          { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
        );
        const replayedFirst = ScribeReplay.run(
          loaded.log,
          loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
          null,
          new Map(loaded.messages.map((message) => [message.id, message.fingerprint])),
          null,
          null,
          loaded.messages,
        );
        ScribeLogCore.rule(loaded.log, replayedFirst, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: mara.scribeSubjectId,
          category: suite.CategoryBuild,
          target: null,
          text: suite.BuildHumanDecided,
          hidden: false,
          cite: null,
          position: suite.Zero,
          decided: true,
        });
        const replayedAfterDecided = ScribeReplay.run(
          loaded.log,
          loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
          null,
          new Map(loaded.messages.map((message) => [message.id, message.fingerprint])),
          null,
          null,
          loaded.messages,
        );
        ScribeLogCore.rule(loaded.log, replayedAfterDecided, {
          type: ScribeLogCore.Ruling.Pin,
          subject: mara.scribeSubjectId,
          category: suite.CategoryBuild,
          form: suite.BuildFormHuman,
          dimension: suite.BuildDimHeight,
          target: null,
          text: suite.BuildHumanCompeting,
          hidden: false,
        });
        store.saveScribeBook(campaign.id, {
          bookJson: JSON.stringify(loaded.log),
          lastTurnSeq: firstPair.assistantTurn.seq,
          dirty: false,
        });

        const secondPair = store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: suite.TurnUserSecond,
            sceneNumber: suite.Two,
            witnessIds: [rowan.id, mara.id],
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.TurnUserSecond,
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: suite.TurnAssistantSecond,
            sceneNumber: suite.Two,
            witnessIds: [rowan.id, mara.id],
          },
          assistantBeats: [
            {
              speakerType: SpeakerType.Character,
              characterId: mara.id,
              speakerName: mara.name,
              text: suite.TurnAssistantSecond,
            },
          ],
          nextSceneState: {
            ...campaign.sceneState,
            sceneNumber: suite.Two,
            presentIds: [rowan.id, mara.id],
            remoteIds: [],
          },
        });
        loaded = scribeService.loadState(campaign.id);
        const unreadSecond = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
        const originalHuman = loaded.state.facts.find(
          (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHuman,
        );
        ScribeLogCore.append(
          loaded.log,
          loaded.state,
          [
            {
              type: ScribeAnswer.Type.Refine,
              fact: originalHuman.id,
              label: mara.name,
              category: suite.CategoryBuild,
              target: null,
              text: suite.BuildHumanRefined,
              position: secondPair.assistantTurn.seq,
            },
          ],
          { messages: unreadSecond, origin: ScribeLogCore.Origin.Story },
        );
        store.saveScribeBook(campaign.id, {
          bookJson: JSON.stringify(loaded.log),
          lastTurnSeq: secondPair.assistantTurn.seq,
          dirty: false,
        });

        loaded = scribeService.loadState(campaign.id);
        const reportedInherited = loaded.state.facts.find(
          (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHumanRefined,
        );
        assert.equal(reportedInherited.status, ScribeReplay.Status.Reported);
        assert.equal(ScribeReplay.decisionForm(loaded.state, reportedInherited), suite.BuildFormHuman);

        const finding = store.insertFindings(campaign.id, secondPair.assistantTurn.id, [
          {
            kind: FindingKind.Contradiction,
            subjectId: mara.scribeSubjectId,
            subjectName: mara.name,
            speakerCharacterId: mara.id,
            factId: reportedInherited.id,
            category: suite.CategoryBuild,
            bookText: suite.BuildHumanRefined,
            summary: suite.SummaryPlaceholder,
            quote: replacementText,
          },
        ])[suite.Zero];

        const pedantService = new PedantService({ store, scribeService });
        pedantService.resolveFinding({
          campaignId: campaign.id,
          findingId: finding.id,
          action: FindingStatus.Ruled,
          replacementText,
        });

        const stateAfter = scribeService.loadState(campaign.id).state;
        const pinnedWinner = stateAfter.facts.find(
          (fact) => fact.category === suite.CategoryBuild && fact.text === replacementText && fact.status === ScribeReplay.Status.InForce && fact.pinned,
        );
        assert.notEqual(pinnedWinner, undefined);
        assert.equal(ScribeReplay.decisionForm(stateAfter, pinnedWinner), suite.BuildFormHuman);
        const competing = stateAfter.facts.find(
          (fact) => fact.category === suite.CategoryBuild && fact.text === suite.BuildHumanCompeting,
        );
        assert.equal(competing.status, ScribeReplay.Status.Reported);
      } finally {
        store.close();
      }
    }
  });

  it('allows normal EditFact on an off-book relation without throwing missing-target error', () => {
    const suite = PEDANT_RESOLVE_GUARANTEES_SUITE;
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserAsk,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.TurnUserAsk,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.TurnAssistantReply,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });
      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      const unread = loaded.messages.filter((message) => !Object.hasOwn(loaded.log.read, message.id));
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.CategoryRelation,
            target: suite.OffBookTargetName,
            text: suite.RelationInitial,
            position: pair.assistantTurn.seq,
            hidden: false,
          },
        ],
        { messages: unread, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: pair.assistantTurn.seq,
        dirty: false,
      });

      const offBookRelation = scribeService.loadState(campaign.id).state.facts.find(
        (fact) => fact.category === suite.CategoryRelation && fact.target === null,
      );
      assert.notEqual(offBookRelation, undefined);

      const finding = store.insertFindings(campaign.id, pair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: mara.scribeSubjectId,
          subjectName: mara.name,
          speakerCharacterId: mara.id,
          factId: offBookRelation.id,
          category: suite.CategoryRelation,
          bookText: suite.RelationInitial,
          summary: suite.SummaryPlaceholder,
          quote: suite.RelationOverride,
        },
      ])[suite.Zero];

      const pedantService = new PedantService({ store, scribeService });
      const resolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: finding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.RelationOverride,
      });
      assert.equal(resolved.status, FindingStatus.Ruled);
      const reloaded = scribeService.loadState(campaign.id).state;
      assert.equal(
        reloaded.facts.some(
          (fact) => fact.id === offBookRelation.id && fact.text === suite.RelationOverride && fact.status === ScribeReplay.Status.InForce,
        ),
        true,
      );
    } finally {
      store.close();
    }
  });
});

const AKA_HYGIENE_SUITE = Object.freeze({
  SuiteName: 'Aka Replay, ScribeOperationFilter, and ScribeAnalyzer bare-name hygiene',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  TurnOneId: 'aka-turn-1',
  TurnTwoId: 'aka-turn-2',
  TurnThreeId: 'aka-turn-3',
  CharOneId: 'aka-char-1',
  CharTwoId: 'aka-char-2',
  TurnOneText: 'Sir Gareth rode out at dawn.',
  TurnTwoText: 'Frost Stormcrown spoke at noon.',
  TurnThreeText: 'Frost of the North returned at dusk.',
  GarethLabel: 'Gareth (the knight)',
  GarethAliasSir: 'Sir Gareth',
  GarethAliasSameLabel: 'gareth (the knight)',
  GarethChainOne: 'White Wolf',
  GarethChainTwo: 'Silver Wolf',
  GarethChainThree: 'Frost of the North',
  FrostLabel: 'Frost (the wanderer)',
  FrostAliasSameName: '  FROST  ',
  FrostStormcrownPadded: '  Frost Stormcrown  ',
  FrostStormcrownTrimmed: 'Frost Stormcrown',
  FrostStormcrownLower: 'frost stormcrown',
  LordFrost: 'Lord Frost',
  LordFrostSpaced: '  Lord   Frost  ',
  LordFrostQuoted: 'The "Lord Frost"',
  TraitCategory: 'trait',
  AkaUpper: 'AKA',
  AkaPadded: ' aka ',
  TraitInitial: 'keeps a careful ledger',
  TraitLongWithPunctuation: 'keeps a careful ledger, counts every coin; never trusts a harbor official at night',
  TraitChangedLong: 'still keeps a careful ledger, counts every coin; refuses bribes from dockside smugglers',
  TraitRefinedLong: 'keeps an immaculate ciphered ledger, counts every coin; never trusts any harbor official',
  EmptyText: '',
  WhitespaceText: '   ',
  CommaAka: 'Frost Stormcrown, the name he gives strangers',
  SemicolonAka: 'Frost; also Lord Frost',
  SevenWordAka: 'Sir Gareth of the Silver Vale North',
  SixWordTitleAka: 'Sir Gareth of the Silver Vale',
  ExactSixtyCharAka: 'Maximilian Bartholomew Montgomery Fitzwilliam Kensington Van',
  SixtyOneCharAka: 'Maximilian Bartholomew Montgomery Fitzwilliam Kensington Vane',
  UnknownFactId: 'F999',
  MaxAkaLength: 60,
  MaxAkaWords: 6,
  ExpectedAkaPromptLine:
    '  aka (bare alternate name, full name, or nickname ONLY — no commentary, commas, semicolons, or usage notes, and never FULLER-expanded; put when or why they use a name in background or trait)',
});

describe(AKA_HYGIENE_SUITE.SuiteName, () => {
  it('replays only InForce aka facts, keeps Alias mentions, and deduplicates case, spacing, punctuation, and declared label/name', () => {
    const suite = AKA_HYGIENE_SUITE;
    const log = ScribeLogCore.create();
    const initialState = ScribeReplay.run(log, []);
    const intake = ScribeIntakeAdapter.fromTurns([
      {
        id: suite.TurnOneId,
        seq: suite.One,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.TurnOneText,
        sceneNumber: suite.One,
        witnessIds: [suite.CharOneId],
        sceneStateAfter: null,
        beats: [
          {
            seq: suite.One,
            speakerType: SpeakerType.Character,
            characterId: suite.CharOneId,
            speakerName: suite.GarethLabel,
            text: suite.TurnOneText,
            witnessIds: [suite.CharOneId],
          },
        ],
      },
      {
        id: suite.TurnTwoId,
        seq: suite.Two,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.TurnTwoText,
        sceneNumber: suite.One,
        witnessIds: [suite.CharTwoId],
        sceneStateAfter: null,
        beats: [
          {
            seq: suite.One,
            speakerType: SpeakerType.Character,
            characterId: suite.CharTwoId,
            speakerName: suite.FrostLabel,
            text: suite.TurnTwoText,
            witnessIds: [suite.CharTwoId],
          },
        ],
      },
      {
        id: suite.TurnThreeId,
        seq: suite.Three,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.TurnThreeText,
        sceneNumber: suite.One,
        witnessIds: [suite.CharOneId, suite.CharTwoId],
        sceneStateAfter: null,
        beats: [
          {
            seq: suite.One,
            speakerType: SpeakerType.Character,
            characterId: suite.CharOneId,
            speakerName: suite.GarethLabel,
            text: suite.TurnThreeText,
            witnessIds: [suite.CharOneId, suite.CharTwoId],
          },
        ],
      },
    ]);

    const firstAppend = ScribeLogCore.append(
      log,
      initialState,
      [
        {
          type: ScribeAnswer.Type.Subject,
          label: suite.GarethLabel,
          kind: ScribeCategory.SubjectKinds.Character,
        },
        {
          type: ScribeAnswer.Type.Subject,
          label: suite.FrostLabel,
          kind: ScribeCategory.SubjectKinds.Character,
        },
        {
          type: ScribeAnswer.Type.Alias,
          label: suite.GarethLabel,
          name: suite.GarethAliasSir,
          position: suite.One,
        },
        {
          type: ScribeAnswer.Type.Alias,
          label: suite.GarethLabel,
          name: suite.GarethAliasSameLabel,
          position: suite.One,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.GarethLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.GarethChainOne,
          position: suite.One,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.FrostStormcrownPadded,
          position: suite.One,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.LordFrost,
          position: suite.One,
          hidden: false,
        },
      ],
      { messages: intake.messages.slice(suite.Zero, suite.One), origin: ScribeLogCore.Origin.Story },
    );
    assert.equal(firstAppend.refused.length, suite.Zero);

    const order = [suite.TurnOneId, suite.TurnTwoId, suite.TurnThreeId];
    const afterOne = ScribeReplay.run(log, order);
    const garethFirstFact = afterOne.facts.find(
      (fact) => fact.category === ScribeLogCore.Settings.AkaCategory && fact.text === suite.GarethChainOne,
    );
    assert.notEqual(garethFirstFact, undefined);

    const secondAppend = ScribeLogCore.append(
      log,
      afterOne,
      [
        {
          type: ScribeAnswer.Type.Refine,
          fact: garethFirstFact.id,
          label: suite.GarethLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.GarethChainTwo,
          position: suite.Two,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.FrostStormcrownLower,
          position: suite.Two,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.LordFrostSpaced,
          position: suite.Two,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Alias,
          label: suite.FrostLabel,
          name: suite.FrostAliasSameName,
          position: suite.Two,
        },
      ],
      { messages: intake.messages.slice(suite.One, suite.Two), origin: ScribeLogCore.Origin.Story },
    );
    assert.equal(secondAppend.refused.length, suite.Zero);

    const afterTwo = ScribeReplay.run(log, order);
    const garethSecondFact = afterTwo.facts.find(
      (fact) => fact.category === ScribeLogCore.Settings.AkaCategory && fact.text === suite.GarethChainTwo,
    );
    assert.notEqual(garethSecondFact, undefined);

    const thirdAppend = ScribeLogCore.append(
      log,
      afterTwo,
      [
        {
          type: ScribeAnswer.Type.Refine,
          fact: garethSecondFact.id,
          label: suite.GarethLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.GarethChainThree,
          position: suite.Three,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.LordFrostQuoted,
          position: suite.Three,
          hidden: false,
        },
      ],
      { messages: intake.messages.slice(suite.Two, suite.Three), origin: ScribeLogCore.Origin.Story },
    );
    assert.equal(thirdAppend.refused.length, suite.Zero);

    const finalState = ScribeReplay.run(log, order);
    const garethSubject = finalState.subjects.find((subject) => subject.label === suite.GarethLabel);
    const frostSubject = finalState.subjects.find((subject) => subject.label === suite.FrostLabel);

    assert.deepEqual(garethSubject.aka, [suite.GarethAliasSir, suite.GarethChainThree]);
    assert.deepEqual(frostSubject.aka, [suite.FrostStormcrownTrimmed, suite.LordFrost]);
  });

  it('drops aka Refine and bloated or invalid aka/Alias ops while preserving valid aliases and non-aka operations', () => {
    const suite = AKA_HYGIENE_SUITE;
    assert.equal(suite.ExactSixtyCharAka.length, suite.MaxAkaLength);
    assert.equal(suite.SixtyOneCharAka.length, suite.MaxAkaLength + suite.One);
    assert.equal(suite.SixWordTitleAka.trim().split(ScribeOperationFilter.Settings.WordSplitPattern).length, suite.MaxAkaWords);
    assert.equal(suite.SevenWordAka.trim().split(ScribeOperationFilter.Settings.WordSplitPattern).length, suite.MaxAkaWords + suite.One);

    const log = ScribeLogCore.create();
    const initialState = ScribeReplay.run(log, []);
    const intake = ScribeIntakeAdapter.fromTurns([
      {
        id: suite.TurnOneId,
        seq: suite.One,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.TurnOneText,
        sceneNumber: suite.One,
        witnessIds: [suite.CharOneId],
        sceneStateAfter: null,
        beats: [
          {
            seq: suite.One,
            speakerType: SpeakerType.Character,
            characterId: suite.CharOneId,
            speakerName: suite.FrostLabel,
            text: suite.TurnOneText,
            witnessIds: [suite.CharOneId],
          },
        ],
      },
      {
        id: suite.TurnTwoId,
        seq: suite.Two,
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.TurnTwoText,
        sceneNumber: suite.One,
        witnessIds: [suite.CharOneId],
        sceneStateAfter: null,
        beats: [
          {
            seq: suite.One,
            speakerType: SpeakerType.Character,
            characterId: suite.CharOneId,
            speakerName: suite.FrostLabel,
            text: suite.TurnTwoText,
            witnessIds: [suite.CharOneId],
          },
        ],
      },
    ]);

    ScribeLogCore.append(
      log,
      initialState,
      [
        {
          type: ScribeAnswer.Type.Subject,
          label: suite.FrostLabel,
          kind: ScribeCategory.SubjectKinds.Character,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.FrostStormcrownTrimmed,
          position: suite.One,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.FrostLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.TraitInitial,
          position: suite.One,
          hidden: false,
        },
      ],
      { messages: intake.messages.slice(suite.Zero, suite.One), origin: ScribeLogCore.Origin.Story },
    );

    const order = [suite.TurnOneId, suite.TurnTwoId];
    const midState = ScribeReplay.run(log, order);
    const replacedAkaFact = midState.facts.find(
      (fact) => fact.category === ScribeLogCore.Settings.AkaCategory && fact.text === suite.FrostStormcrownTrimmed,
    );
    const traitFact = midState.facts.find((fact) => fact.category === suite.TraitCategory);
    assert.notEqual(replacedAkaFact, undefined);
    assert.notEqual(traitFact, undefined);

    ScribeLogCore.append(
      log,
      midState,
      [
        {
          type: ScribeAnswer.Type.Refine,
          fact: replacedAkaFact.id,
          label: suite.FrostLabel,
          category: ScribeLogCore.Settings.AkaCategory,
          target: null,
          text: suite.LordFrost,
          position: suite.Two,
        },
      ],
      { messages: intake.messages.slice(suite.One, suite.Two), origin: ScribeLogCore.Origin.Story },
    );

    const state = ScribeReplay.run(log, order);
    const inForceAkaFact = state.facts.find(
      (fact) => fact.category === ScribeLogCore.Settings.AkaCategory && fact.status === ScribeReplay.Status.InForce,
    );
    assert.notEqual(inForceAkaFact, undefined);
    const paddedLowerInForceId = ` ${inForceAkaFact.id.toLowerCase()} `;
    const paddedLowerReplacedId = ` ${replacedAkaFact.id.toLowerCase()} `;

    const droppedOperations = [
      {
        type: ScribeAnswer.Type.Refine,
        fact: suite.UnknownFactId,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Refine,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Refine,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Refine,
        fact: paddedLowerInForceId,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Refine,
        fact: paddedLowerReplacedId,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: null,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        category: suite.AkaUpper,
        target: null,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: suite.AkaPadded,
        target: null,
        text: suite.EmptyText,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.WhitespaceText,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: suite.AkaUpper,
        target: null,
        text: suite.CommaAka,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        category: suite.AkaPadded,
        target: null,
        text: suite.SemicolonAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: replacedAkaFact.id,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.CommaAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: paddedLowerReplacedId,
        label: suite.FrostLabel,
        target: null,
        text: suite.SemicolonAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        target: null,
        text: suite.SevenWordAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: paddedLowerInForceId,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.SixtyOneCharAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.SevenWordAka,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.SixtyOneCharAka,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: null,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.WhitespaceText,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.CommaAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.SemicolonAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.SevenWordAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.SixtyOneCharAka,
        position: suite.Two,
      },
    ];

    const keptFromDropped = ScribeOperationFilter.filter({
      operations: droppedOperations,
      state,
      allCharacters: [],
      charactersById: new Map(),
      turns: [],
      messages: [],
    });
    assert.deepEqual(keptFromDropped, []);

    const preservedOperations = [
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: inForceAkaFact.id,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.FrostStormcrownTrimmed,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: paddedLowerInForceId,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: replacedAkaFact.id,
        label: suite.FrostLabel,
        target: null,
        text: suite.LordFrost,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: ScribeLogCore.Settings.AkaCategory,
        target: null,
        text: suite.SixWordTitleAka,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Alias,
        label: suite.FrostLabel,
        name: suite.ExactSixtyCharAka,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Refine,
        fact: traitFact.id,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.TraitRefinedLong,
        position: suite.Two,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.TraitLongWithPunctuation,
        position: suite.Two,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Change,
        fact: traitFact.id,
        label: suite.FrostLabel,
        category: suite.TraitCategory,
        target: null,
        text: suite.TraitChangedLong,
        position: suite.Two,
      },
    ];

    const keptFromPreserved = ScribeOperationFilter.filter({
      operations: preservedOperations,
      state,
      allCharacters: [],
      charactersById: new Map(),
      turns: [],
      messages: [],
    });
    assert.equal(keptFromPreserved.length, preservedOperations.length);
    assert.deepEqual(keptFromPreserved, preservedOperations);
  });

  it('includes the bare-name aka rule in both ScribeAnalyzer.Settings.PromptLines and NotesPromptLines', () => {
    const suite = AKA_HYGIENE_SUITE;
    assert.equal(ScribeAnalyzer.Settings.PromptLines.includes(suite.ExpectedAkaPromptLine), true);
    assert.equal(ScribeAnalyzer.Settings.NotesPromptLines.includes(suite.ExpectedAkaPromptLine), true);
  });
});

const PEDANT_FINDING_SUMMARY_SUITE = Object.freeze({
  SuiteName: 'PedantService concise summaries (Fork 5 Spec §2.1)',
  Number: Object.freeze({
    Zero: 0,
    Two: 2,
    SceneOne: 1,
    SceneTwo: 2,
    Day: 1,
  }),
  Sample: Object.freeze({
    GroupName: 'The Seven Raiders',
    CategoryFeature: 'feature',
    CategorySecret: 'secret',
    FactCloaks: 'wear silver cloaks',
    FactSluice: 'guard the north sluice',
    SetupUserPrompt: 'Rowan checks the harbor ledger.',
    SetupAssistantText: 'Mara notes the seven raiders wear silver cloaks and guard the north sluice.',
    UserPrompt: 'Corin talks about the raiders.',
    AssistantSummary: 'Corin speaks about the raiders.',
    CorinText: 'The Seven Raiders wear crimson cloaks and guard the north sluice.',
    TimeLabel: 'Dusk',
    Location: 'Harbor Gate',
    PedantReply: [
      '=== CONTRADICTIONS',
      'F1 | The Seven Raiders | feature | wear crimson cloaks',
      '=== LEAKS',
      'F2 | Corin | guard the north sluice',
    ].join('\n'),
    ExpectedContraSummary: 'Contradicts The Seven Raiders (feature)',
    ExpectedLeakSummary: 'Corin may have leaked The Seven Raiders (secret)',
    ForbiddenBookStates: 'book states',
    ForbiddenPluralPossessive: '\'s',
  }),
});

describe(PEDANT_FINDING_SUMMARY_SUITE.SuiteName, () => {
  it('stores concise contradiction and secret_leak summaries without repeating bookText or pluralizing subject labels', async () => {
    const suite = PEDANT_FINDING_SUMMARY_SUITE;
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: suite.Number.Zero, dirty: false });

      const setupPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.Sample.SetupUserPrompt,
          sceneNumber: suite.Number.SceneOne,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.Sample.SetupUserPrompt,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.Sample.SetupAssistantText,
          sceneNumber: suite.Number.SceneOne,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.Sample.SetupAssistantText,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id],
          remoteIds: [],
        },
      });

      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      const sceneOps = scribeService.synthesizeSceneOperations(
        loaded.turns,
        new Map([[rowan.id, rowan], [mara.id, mara], [corin.id, corin]]),
      );
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Subject,
            label: suite.Sample.GroupName,
            kind: ScribeCategory.SubjectKinds.Group,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.Sample.GroupName,
            category: suite.Sample.CategoryFeature,
            target: null,
            text: suite.Sample.FactCloaks,
            position: suite.Number.Two,
            hidden: false,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.Sample.GroupName,
            category: suite.Sample.CategorySecret,
            target: null,
            text: suite.Sample.FactSluice,
            position: suite.Number.Two,
            hidden: true,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: setupPair.assistantTurn.seq,
        dirty: false,
      });

      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.Sample.UserPrompt,
          sceneNumber: suite.Number.SceneTwo,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.Sample.UserPrompt,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.Sample.AssistantSummary,
          sceneNumber: suite.Number.SceneTwo,
          witnessIds: [rowan.id, mara.id, corin.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: suite.Sample.CorinText,
          },
        ],
        nextSceneState: {
          sceneNumber: suite.Number.SceneTwo,
          day: suite.Number.Day,
          timeLabel: suite.Sample.TimeLabel,
          location: suite.Sample.Location,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, mara.id, corin.id],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });

      const { client } = createFakeClient([suite.Sample.PedantReply], { store });
      const pedantService = new PedantService({ store, client, scribeService });
      const savedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnPair.assistantTurn,
      });

      assert.equal(savedFindings.length, suite.Number.Two);
      const contradiction = savedFindings.find((item) => item.kind === FindingKind.Contradiction);
      const secretLeak = savedFindings.find((item) => item.kind === FindingKind.SecretLeak);
      assert.notEqual(contradiction, undefined);
      assert.notEqual(secretLeak, undefined);

      assert.equal(contradiction.summary, suite.Sample.ExpectedContraSummary);
      assert.equal(contradiction.summary.includes(suite.Sample.ForbiddenBookStates), false);
      assert.equal(contradiction.summary.includes(suite.Sample.ForbiddenPluralPossessive), false);
      assert.equal(secretLeak.summary, suite.Sample.ExpectedLeakSummary);
      assert.equal(secretLeak.summary.includes(suite.Sample.ForbiddenPluralPossessive), false);
    } finally {
      store.close();
    }
  });
});

const PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE = Object.freeze({
  SuiteName: 'Pedant Scoping, Output Cap & Non-Reasoning Scratchpad (Task 2)',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Seven: 7,
  Eighteen: 18,
  Twenty: 20,
  ShortBodyChars: 120,
  DenseBodyChars: 3000,
  ExtraDenseBodyChars: 5000,
  HighReserve: 8000,
  LowReserve: 500,
  ExpectedCappedReserve: 1500,
  ExpectedMinimalReserve: 4000,
  ExpectedLowPlusReserve: 5500,
  DornSlug: 'dorn',
  DornSubjectId: 'S5',
  DornLabel: 'Lord-Marshal Garrick Dorn',
  DornFuzzyInput: 'Rowan asks if Garrik sent any word from the north gate.',
  AlricSubjectId: 'S6',
  AlricName: 'Alric',
  AlricFactCategory: 'attire',
  AlricFact: 'braided leather belt',
  DownAndLowercaseNearMissReply: 'Mara mutters, "Down in the pit, the ponies waited down by the runnel where garrik and alrik left the crates."',
  LowercaseExactDornReply: 'Mara whispers, "The watchman said dorn rode east at dusk."',
  CapitalizedAlrikReply: 'Mara glances out. "Alrik left a chalk mark on the post."',
  CapitalizedGarrikReply: 'Mara glances out. "Garrik left a chalk mark on the post."',
  DornExactReply: 'Mara glances toward the door. "Dorn never forgets a debt."',
  DornMisspellingTwoEdits: 'Dorran',
  GarrikTypo: 'Garrik',
  DornFactCategory: 'eyes',
  DornPublicFact: 'steel-grey eyes',
  DornSecretCategory: 'secret',
  DornSecretFact: 'forged the harbor seal',
  DornRelationCategory: 'relation',
  DornRelationToMara: 'sworn protector of Mara',
  CaptainLabel: 'Captain Helena',
  CaptainFact: 'lost three fingers at Redwater',
  OswinLabel: "Oswin (Tamsin's uncle)",
  OswinFact: 'retired clockmaker in Oakhaven',
  OswinReply: 'Lord Vane spoke with Captain Vance while Tamsin watched the harbor.',
  OswinPlayerInput: 'Rowan nods toward Tamsin and Lord Vane.',
  NpcHandle: 'alric',
  NpcName: 'Alric Vance',
  NpcFact: 'notched left ear',
  NpcRemoteHandle: 'brenna',
  NpcRemoteName: 'Brenna Holt',
  NpcRemoteFact: 'carries a silver whistle',
  NpcDepartedHandle: 'tomas',
  NpcDepartedName: 'Tomas Krell',
  NpcDepartedFact: 'wore a scarred brass ring',
  PlaceName: 'Lantern Bedroom',
  PlaceCategory: 'setting',
  PlaceFact: 'oak floorboards painted indigo',
  RowanFactCategory: 'hair',
  RowanFact: 'chestnut braid',
  MaraFactCategory: 'eyes',
  MaraFact: 'emerald green',
  VesperFactCategory: 'eyes',
  VesperFact: 'amber hazel',
  CorinFactCategory: 'hair',
  CorinFact: 'silver-streaked black',
  NeutralPlayerText: 'Rowan checks the shutter latch.',
  NeutralReplyText: 'Mara trims the lantern wick in silence.',
  OldMentionPlayerText: 'Rowan recalls hearing Dorn once guarded the eastern bridge.',
  LeakReplyText: 'Mara whispers, "Someone forged the harbor seal last winter."',
  LeakQuote: 'forged the harbor seal',
  MisspellingReplyText: 'Mara shakes her head. "Tell Dorran to stay away."',
  PartialContradictionReply: 'Mara opens her bright blue eyes.',
  PartialContradictionQuote: 'bright blue eyes',
  ContradictionRow: '=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes',
  MisspellingsHeading: '=== MISSPELLINGS',
  LeaksHeading: '=== LEAKS',
  ScratchpadAndContradiction: '<check>\nF1 Mara eyes vs bright blue eyes -> valid\n</check>\n=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes',
  ScratchpadAndNone: '<check>\nChecked all ledger facts; no issues.\n</check>\n(none)',
  ScratchpadKeepDropNoneReply: '<check>\nF1 Mara eyes vs bright eyes -> same subject but not mutually exclusive DROP\nF2 Rowan hair vs chestnut -> restatement DROP\n</check>\n(none)',
  ScratchpadKeepDropContradictionReply: '<check>\nF1 Mara eyes vs bright blue eyes -> same subject, mutually exclusive KEEP\nF2 Mara hair vs silver light -> unrelated DROP\n</check>\n=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes',
  ScratchpadOnlyReply: '<check>\nF1 | Mara | eyes | bright blue eyes\n</check>',
  UnclosedScratchpadReply: '<check>\nChecking facts\n(none)',
  GarbledReply: 'Let me check carefully: Mara has blue eyes.',
  NoneReply: '(none)',
  PromptNoneReply: '=== CONTRADICTIONS\n(none)',
  InlineProseRefusal: "I'm sorry, I cannot fulfill this explicit request.",
  KeepMarker: 'KEEP',
  DropMarker: 'DROP',
  StrictWriteNothingElseLine: 'Write nothing else.',
  RequiredContradictionExampleFragments: Object.freeze([
    'Added detail or hyperbole: LEDGER "Alden | belonging | a broadsword in a worn scabbard" vs REPLY "forty pounds of broadsword leans on it" -> NOT a contradiction.',
    'Restatement or spelling variant: LEDGER "Mirelle | hair | collar-length dark ash-blonde hair" vs REPLY "ash-blond sellsword" -> NOT a contradiction.',
    'Different subject or pronoun: LEDGER "Mirelle | belonging | a broadsword in a worn scabbard" vs REPLY "empty scabbard slapping against his wet knee" (another person) -> NOT a contradiction.',
    'Generic, hypothetical, or rhetorical line: LEDGER "The Marsh Hound | status | dead" vs REPLY "impale a charging rift-beast", or LEDGER "Alden | background | an instructor gave up on him" vs REPLY "who spent ten winters teaching you" -> NOT a contradiction.',
    'Unrelated action vs behavioral habit: LEDGER "Isolde | trait | refuses to sleep inside stone walls" vs REPLY "walked to the hearth and crouched by the stone coping" -> NOT a contradiction.',
    'LEDGER "F12 | Alden | eyes | dark brown eyes" vs REPLY "his pale green eyes narrowed" -> F12 | Alden | eyes | pale green eyes',
  ]),
  SyntheticCampaignId: 'camp-synthetic-pedant',
  SyntheticModel: 'openai/gpt-4.1-mini',
  SyntheticLocation: 'Harbor Pier',
  SyntheticPlayerName: 'Rowan',
  SyntheticTurnId: 'turn-synth-2',
  SyntheticUserTurnId: 'turn-synth-1',
  SyntheticCharacterId: 'char-rowan',
  SyntheticSubjectId: 'S1',
  SyntheticMaraSubjectId: 'S2',
  SyntheticMaraName: 'Mara',
  SyntheticMaraId: 'char-mara',
  CheckTagFragment: '<check>',
  HiddenTag: '(hidden)',
  TimeLabel: 'Night',
  PipeSep: ' | ',
  SamplingTemperature: 0.2,
});

describe(PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE.SuiteName, () => {
  /**
   * @param {string} content
   * @param {string} heading
   * @param {string} nextHeading
   * @returns {string}
   */
  function extractSection(content, heading, nextHeading) {
    const startIndex = content.indexOf(heading);
    if (startIndex === -PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE.One) {
      return BudgetSuite.Empty;
    }
    const endIndex = content.indexOf(nextHeading, startIndex);
    return endIndex === -PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE.One
      ? content.slice(startIndex)
      : content.slice(startIndex, endIndex);
  }

  /**
   * @param {{store: SqliteStore, campaign: object, entries: ReadonlyArray<{subjectId?: string | null, name: string, aliases?: ReadonlyArray<string>, kind?: string, facts: ReadonlyArray<{category: string, text: string, target?: string | null, hidden?: boolean}>}>}} options
   * @returns {Record<string, string>}
   * @throws {Error}
   */
  function seedScopedLedger({ store, campaign, entries }) {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    const subjectIdsByName = {};
    for (const entry of entries) {
      const syncResult = ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: entry.subjectId ?? null,
        name: entry.name,
        aliases: entry.aliases ?? [],
        kind: entry.kind ?? ScribeCategory.SubjectKinds.Character,
      });
      subjectIdsByName[entry.name] = syncResult.subjectId;
      state = ScribeReplay.run(log, []);
    }
    for (const entry of entries) {
      const subjectId = subjectIdsByName[entry.name];
      for (const factSpec of entry.facts) {
        const targetId = factSpec.target ? subjectIdsByName[factSpec.target] ?? null : null;
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: subjectId,
          category: factSpec.category,
          target: targetId,
          text: factSpec.text,
          hidden: factSpec.hidden ?? false,
          cite: null,
          position: suite.Zero,
        });
        state = ScribeReplay.run(log, []);
      }
    }
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: suite.Zero,
      dirty: false,
    });
    return subjectIdsByName;
  }

  it('excludes unmentioned absent subjects from both LEDGER and SUBJECT ROSTER while flagging capitalized 1-edit mentions', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const dorn = store.createCharacter(campaign.id, {
        slug: suite.DornSlug,
        scribeSubjectId: suite.DornSubjectId,
        name: suite.DornLabel,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      const subjectMap = seedScopedLedger({
        store,
        campaign,
        entries: [
          {
            subjectId: rowan.scribeSubjectId,
            name: rowan.name,
            aliases: rowan.aliases,
            facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
          },
          {
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            aliases: mara.aliases,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          },
          {
            subjectId: vesper.scribeSubjectId,
            name: vesper.name,
            aliases: vesper.aliases,
            facts: [{ category: suite.VesperFactCategory, text: suite.VesperFact }],
          },
          {
            subjectId: corin.scribeSubjectId,
            name: corin.name,
            aliases: corin.aliases,
            facts: [{ category: suite.CorinFactCategory, text: suite.CorinFact }],
          },
          {
            subjectId: dorn.scribeSubjectId,
            name: dorn.name,
            facts: [{ category: suite.DornFactCategory, text: suite.DornPublicFact }],
          },
        ],
      });

      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.NeutralPlayerText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.NeutralPlayerText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.MisspellingReplyText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.MisspellingReplyText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.NeutralPlayerText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.NeutralPlayerText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.CapitalizedGarrikReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.CapitalizedGarrikReply,
            witnessIds: [rowan.id, mara.id],
          }],
        },
      ]);

      const dornId = subjectMap[suite.DornLabel];
      const unmentionedAnswer = `${suite.MisspellingsHeading}\n${suite.DornMisspellingTwoEdits}${suite.PipeSep}${dornId}`;
      const garrikAnswer = `${suite.MisspellingsHeading}\n${suite.GarrikTypo}${suite.PipeSep}${dornId}`;
      const { client, calls } = createFakeClient([unmentionedAnswer, garrikAnswer], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const unmentionedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });

      const unmentionedPrompt = calls[suite.Zero].messages[suite.One].content;
      const unmentionedRoster = extractSection(
        unmentionedPrompt,
        PedantService.Settings.Heading.Roster,
        PedantService.Settings.Heading.Ledger,
      );
      const unmentionedLedger = extractSection(
        unmentionedPrompt,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );

      assert.equal(unmentionedRoster.includes(suite.DornLabel), false);
      assert.equal(unmentionedLedger.includes(suite.DornPublicFact), false);
      assert.equal(unmentionedLedger.includes(suite.CorinFact), false);
      assert.equal(unmentionedLedger.includes(suite.RowanFact), true);
      assert.equal(unmentionedLedger.includes(suite.MaraFact), true);
      assert.equal(unmentionedLedger.includes(suite.VesperFact), true);
      assert.equal(unmentionedFindings.length, suite.Zero);

      const garrikFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.Three].id),
      });
      const garrikPrompt = calls[suite.One].messages[suite.One].content;
      const garrikRoster = extractSection(
        garrikPrompt,
        PedantService.Settings.Heading.Roster,
        PedantService.Settings.Heading.Ledger,
      );
      const garrikLedger = extractSection(
        garrikPrompt,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );

      assert.equal(garrikRoster.includes(suite.DornLabel), true);
      assert.equal(garrikLedger.includes(suite.DornPublicFact), true);
      assert.equal(garrikFindings.length, suite.One);
      assert.equal(garrikFindings[suite.Zero].kind, FindingKind.NameMismatch);
    } finally {
      store.close();
    }
  });

  it('includes absent subjects via exact, surname, and 1-edit fuzzy mentions in reply, player input, or previous turn within window, and excludes older mentions', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const mentionCases = [
      {
        turns: [
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.DornExactReply },
        ],
        expectIncluded: true,
      },
      {
        turns: [
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
          { role: TurnRole.User, text: suite.DornFuzzyInput },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
        ],
        expectIncluded: true,
      },
      {
        turns: [
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.DornExactReply },
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
        ],
        expectIncluded: true,
      },
      {
        turns: [
          { role: TurnRole.User, text: suite.OldMentionPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
          { role: TurnRole.User, text: suite.NeutralPlayerText },
          { role: TurnRole.Assistant, text: suite.NeutralReplyText },
        ],
        expectIncluded: false,
      },
    ];

    for (const mentionCase of mentionCases) {
      const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.HighReserve });
      try {
        const dorn = store.createCharacter(campaign.id, {
          slug: suite.DornSlug,
          scribeSubjectId: suite.DornSubjectId,
          name: suite.DornLabel,
          aliases: [],
          isPlayer: false,
          tier: CharacterTier.Recurring,
          avatarToken: AvatarToken.Slate,
        });
        seedScopedLedger({
          store,
          campaign,
          entries: [
            {
              subjectId: rowan.scribeSubjectId,
              name: rowan.name,
              facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
            },
            {
              subjectId: mara.scribeSubjectId,
              name: mara.name,
              facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
            },
            {
              subjectId: dorn.scribeSubjectId,
              name: dorn.name,
              facts: [{ category: suite.DornFactCategory, text: suite.DornPublicFact }],
            },
          ],
        });
        const inserted = store.importTurns(
          campaign.id,
          mentionCase.turns.map((spec) => {
            const isUser = spec.role === TurnRole.User;
            return {
              role: spec.role,
              mode: TurnMode.Normal,
              rawText: spec.text,
              sceneNumber: suite.One,
              witnessIds: [rowan.id, mara.id],
              sceneStateBefore: campaign.sceneState,
              sceneStateAfter: campaign.sceneState,
              beats: [{
                speakerType: isUser ? SpeakerType.Player : SpeakerType.Character,
                characterId: isUser ? rowan.id : mara.id,
                speakerName: isUser ? rowan.name : mara.name,
                text: spec.text,
                witnessIds: [rowan.id, mara.id],
              }],
            };
          }),
        );
        const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
        const scribeService = new ScribeService({ store });
        const pedantService = new PedantService({ store, client, scribeService });
        await pedantService.checkTurn({
          campaignId: campaign.id,
          turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
        });
        const ledgerSection = extractSection(
          calls[suite.Zero].messages[suite.One].content,
          PedantService.Settings.Heading.Ledger,
          PedantService.Settings.Heading.Unknown,
        );
        assert.equal(ledgerSection.includes(suite.DornPublicFact), mentionCase.expectIncluded);
      } finally {
        store.close();
      }
    }
  });

  it('requires capitalized >= 5-char tokens for fuzzy mentions while preserving exact lowercase mentions', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const fuzzyScopingCases = [
      {
        replyText: suite.DownAndLowercaseNearMissReply,
        expectDorn: false,
        expectAlric: false,
      },
      {
        replyText: suite.LowercaseExactDornReply,
        expectDorn: true,
        expectAlric: false,
      },
      {
        replyText: suite.CapitalizedAlrikReply,
        expectDorn: false,
        expectAlric: true,
      },
      {
        replyText: suite.CapitalizedGarrikReply,
        expectDorn: true,
        expectAlric: false,
      },
    ];

    for (const scopingCase of fuzzyScopingCases) {
      const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.HighReserve });
      try {
        const dorn = store.createCharacter(campaign.id, {
          slug: suite.DornSlug,
          scribeSubjectId: suite.DornSubjectId,
          name: suite.DornLabel,
          aliases: [],
          isPlayer: false,
          tier: CharacterTier.Recurring,
          avatarToken: AvatarToken.Slate,
        });
        const alric = store.createCharacter(campaign.id, {
          slug: suite.NpcHandle,
          scribeSubjectId: suite.AlricSubjectId,
          name: suite.AlricName,
          aliases: [],
          isPlayer: false,
          tier: CharacterTier.Recurring,
          avatarToken: AvatarToken.Slate,
        });
        seedScopedLedger({
          store,
          campaign,
          entries: [
            {
              subjectId: rowan.scribeSubjectId,
              name: rowan.name,
              facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
            },
            {
              subjectId: mara.scribeSubjectId,
              name: mara.name,
              facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
            },
            {
              subjectId: dorn.scribeSubjectId,
              name: dorn.name,
              facts: [{ category: suite.DornFactCategory, text: suite.DornPublicFact }],
            },
            {
              subjectId: alric.scribeSubjectId,
              name: alric.name,
              facts: [{ category: suite.AlricFactCategory, text: suite.AlricFact }],
            },
          ],
        });
        const inserted = store.importTurns(campaign.id, [
          {
            role: TurnRole.User,
            mode: TurnMode.Normal,
            rawText: suite.NeutralPlayerText,
            sceneNumber: suite.One,
            witnessIds: [rowan.id, mara.id],
            sceneStateBefore: campaign.sceneState,
            sceneStateAfter: campaign.sceneState,
            beats: [{
              speakerType: SpeakerType.Player,
              characterId: rowan.id,
              speakerName: rowan.name,
              text: suite.NeutralPlayerText,
              witnessIds: [rowan.id, mara.id],
            }],
          },
          {
            role: TurnRole.Assistant,
            mode: TurnMode.Normal,
            rawText: scopingCase.replyText,
            sceneNumber: suite.One,
            witnessIds: [rowan.id, mara.id],
            sceneStateBefore: campaign.sceneState,
            sceneStateAfter: campaign.sceneState,
            beats: [{
              speakerType: SpeakerType.Character,
              characterId: mara.id,
              speakerName: mara.name,
              text: scopingCase.replyText,
              witnessIds: [rowan.id, mara.id],
            }],
          },
        ]);
        const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
        const scribeService = new ScribeService({ store });
        const pedantService = new PedantService({ store, client, scribeService });
        await pedantService.checkTurn({
          campaignId: campaign.id,
          turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
        });
        const ledgerSection = extractSection(
          calls[suite.Zero].messages[suite.One].content,
          PedantService.Settings.Heading.Ledger,
          PedantService.Settings.Heading.Unknown,
        );
        assert.equal(ledgerSection.includes(suite.DornPublicFact), scopingCase.expectDorn);
        assert.equal(ledgerSection.includes(suite.AlricFact), scopingCase.expectAlric);
      } finally {
        store.close();
      }
    }
  });

  it('always includes present/remote cast, active/remote encounter NPCs, current location, player without playerCharacterId, speakers, and relation targets while ignoring departed NPCs and missing listAllEncounterNpcs', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const dorn = store.createCharacter(campaign.id, {
        slug: suite.DornSlug,
        scribeSubjectId: suite.DornSubjectId,
        name: suite.DornLabel,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(campaign.id, { playerCharacterId: null });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        presence: EncounterNpcPresence.Active,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcRemoteHandle,
        name: suite.NpcRemoteName,
        presence: EncounterNpcPresence.Remote,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcDepartedHandle,
        name: suite.NpcDepartedName,
        presence: EncounterNpcPresence.Departed,
      });

      seedScopedLedger({
        store,
        campaign,
        entries: [
          {
            subjectId: rowan.scribeSubjectId,
            name: rowan.name,
            facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
          },
          {
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          },
          {
            subjectId: vesper.scribeSubjectId,
            name: vesper.name,
            facts: [{ category: suite.VesperFactCategory, text: suite.VesperFact }],
          },
          {
            subjectId: corin.scribeSubjectId,
            name: corin.name,
            facts: [{ category: suite.CorinFactCategory, text: suite.CorinFact }],
          },
          {
            subjectId: dorn.scribeSubjectId,
            name: dorn.name,
            facts: [
              { category: suite.DornFactCategory, text: suite.DornPublicFact },
              { category: suite.DornRelationCategory, target: mara.name, text: suite.DornRelationToMara },
            ],
          },
          {
            name: suite.NpcName,
            facts: [{ category: suite.DornFactCategory, text: suite.NpcFact }],
          },
          {
            name: suite.NpcRemoteName,
            facts: [{ category: suite.DornFactCategory, text: suite.NpcRemoteFact }],
          },
          {
            name: suite.NpcDepartedName,
            facts: [{ category: suite.DornFactCategory, text: suite.NpcDepartedFact }],
          },
          {
            name: suite.PlaceName,
            kind: ScribeCategory.SubjectKinds.Place,
            facts: [{ category: suite.PlaceCategory, text: suite.PlaceFact }],
          },
        ],
      });

      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.NeutralPlayerText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.NeutralPlayerText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.NeutralReplyText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id, corin.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: suite.NeutralReplyText,
            witnessIds: [rowan.id, mara.id, corin.id],
          }],
        },
      ]);

      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });

      const ledgerSection = extractSection(
        calls[suite.Zero].messages[suite.One].content,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );
      assert.equal(ledgerSection.includes(suite.RowanFact), true);
      assert.equal(ledgerSection.includes(suite.MaraFact), true);
      assert.equal(ledgerSection.includes(suite.VesperFact), true);
      assert.equal(ledgerSection.includes(suite.CorinFact), true);
      assert.equal(ledgerSection.includes(suite.NpcFact), true);
      assert.equal(ledgerSection.includes(suite.NpcRemoteFact), true);
      assert.equal(ledgerSection.includes(suite.PlaceFact), true);
      assert.equal(ledgerSection.includes(suite.DornRelationToMara), true);
      assert.equal(ledgerSection.includes(suite.DornPublicFact), false);
      assert.equal(ledgerSection.includes(suite.NpcDepartedFact), false);
    } finally {
      store.close();
    }

    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: suite.SyntheticSubjectId,
      name: suite.SyntheticPlayerName,
      kind: ScribeCategory.SubjectKinds.Character,
    });
    state = ScribeReplay.run(log, []);
    ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: suite.SyntheticMaraSubjectId,
      name: suite.SyntheticMaraName,
      kind: ScribeCategory.SubjectKinds.Character,
    });
    state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: suite.SyntheticMaraSubjectId,
      category: suite.MaraFactCategory,
      target: null,
      text: suite.MaraFact,
      hidden: false,
      cite: null,
      position: suite.Zero,
    });
    const bookJson = JSON.stringify(log);
    const syntheticUserTurn = {
      id: suite.SyntheticUserTurnId,
      seq: suite.One,
      role: TurnRole.User,
      mode: TurnMode.Normal,
      rawText: suite.NeutralPlayerText,
      sceneNumber: suite.One,
      witnessIds: [suite.SyntheticCharacterId, suite.SyntheticMaraId],
      sceneStateAfter: null,
      beats: [{
        speakerType: SpeakerType.Player,
        characterId: suite.SyntheticCharacterId,
        speakerName: suite.SyntheticPlayerName,
        text: suite.NeutralPlayerText,
      }],
    };
    const syntheticAssistantTurn = {
      id: suite.SyntheticTurnId,
      seq: suite.Two,
      role: TurnRole.Assistant,
      mode: TurnMode.Normal,
      rawText: suite.NeutralReplyText,
      sceneNumber: suite.One,
      witnessIds: [suite.SyntheticCharacterId, suite.SyntheticMaraId],
      sceneStateAfter: null,
      beats: [{
        speakerType: SpeakerType.Character,
        characterId: suite.SyntheticMaraId,
        speakerName: suite.SyntheticMaraName,
        text: suite.NeutralReplyText,
      }],
    };
    const syntheticCharacters = [
      { id: suite.SyntheticCharacterId, name: suite.SyntheticPlayerName, aliases: [], isPlayer: true, scribeSubjectId: suite.SyntheticSubjectId },
      { id: suite.SyntheticMaraId, name: suite.SyntheticMaraName, aliases: [], isPlayer: false, scribeSubjectId: suite.SyntheticMaraSubjectId },
    ];
    const syntheticStore = {
      getSettings: () => ({
        models: { pedant: suite.SyntheticModel },
        sampling: {
          pedant: {
            temperature: suite.SamplingTemperature,
            minP: null,
            frequencyPenalty: null,
            presencePenalty: null,
            reasoning: ReasoningEffort.None,
          },
        },
        replyReserve: suite.HighReserve,
      }),
      getCampaign: () => ({
        id: suite.SyntheticCampaignId,
        playerCharacterId: suite.SyntheticCharacterId,
        sceneState: {
          sceneNumber: suite.One,
          location: suite.SyntheticLocation,
          presentIds: [suite.SyntheticCharacterId, suite.SyntheticMaraId],
          remoteIds: [],
          activeWalkOns: [],
        },
      }),
      getCharacter: (targetCampaignId, characterId) => syntheticCharacters.find((character) => character.id === characterId) ?? null,
      listCharacters: () => ({ items: syntheticCharacters, nextCursor: null }),
      listTurns: () => ({ items: [syntheticUserTurn, syntheticAssistantTurn], nextCursor: null }),
      getScribeBook: () => ({ bookJson, lastTurnSeq: suite.Zero, dirty: false }),
      saveScribeBook: () => {},
      lowestCharsPerToken: () => null,
      lowestCharsPerTokenOverall: () => null,
      savePedantFindings: () => [],
    };
    const { client: synthClient, calls: synthCalls } = createFakeClient([suite.PromptNoneReply]);
    const synthScribe = new ScribeService({ store: syntheticStore });
    const synthPedant = new PedantService({
      store: syntheticStore,
      client: synthClient,
      scribeService: synthScribe,
      modelProvider: () => suite.SyntheticModel,
    });
    const synthFindings = await synthPedant.checkTurn({
      campaignId: suite.SyntheticCampaignId,
      turn: syntheticAssistantTurn,
    });
    assert.deepEqual(synthFindings, []);
    assert.equal(synthCalls.length, suite.One);
  });

  it('ignores generic title stopwords and parenthetical disambiguator words when scoping LEDGER', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      seedScopedLedger({
        store,
        campaign,
        entries: [
          {
            subjectId: rowan.scribeSubjectId,
            name: rowan.name,
            facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
          },
          {
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          },
          {
            subjectId: vesper.scribeSubjectId,
            name: vesper.name,
            facts: [{ category: suite.VesperFactCategory, text: suite.VesperFact }],
          },
          {
            subjectId: corin.scribeSubjectId,
            name: corin.name,
            facts: [{ category: suite.CorinFactCategory, text: suite.CorinFact }],
          },
          {
            name: suite.DornLabel,
            facts: [{ category: suite.DornFactCategory, text: suite.DornPublicFact }],
          },
          {
            name: suite.CaptainLabel,
            facts: [{ category: suite.DornFactCategory, text: suite.CaptainFact }],
          },
          {
            name: suite.OswinLabel,
            facts: [{ category: suite.DornFactCategory, text: suite.OswinFact }],
          },
        ],
      });

      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.OswinPlayerInput,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.OswinPlayerInput,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.OswinReply,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.OswinReply,
            witnessIds: [rowan.id, mara.id],
          }],
        },
      ]);

      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });

      const ledgerSection = extractSection(
        calls[suite.Zero].messages[suite.One].content,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );
      assert.equal(ledgerSection.includes(suite.DornPublicFact), false);
      assert.equal(ledgerSection.includes(suite.CaptainFact), false);
      assert.equal(ledgerSection.includes(suite.OswinFact), false);
    } finally {
      store.close();
    }
  });

  it('excludes hidden facts of absent unmentioned subjects from both LEDGER and DOES NOT KNOW', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const dorn = store.createCharacter(campaign.id, {
        slug: suite.DornSlug,
        scribeSubjectId: suite.DornSubjectId,
        name: suite.DornLabel,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      seedScopedLedger({
        store,
        campaign,
        entries: [
          {
            subjectId: rowan.scribeSubjectId,
            name: rowan.name,
            facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
          },
          {
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          },
          {
            subjectId: dorn.scribeSubjectId,
            name: dorn.name,
            facts: [
              { category: suite.DornFactCategory, text: suite.DornPublicFact, hidden: false },
              { category: suite.DornSecretCategory, text: suite.DornSecretFact, hidden: true },
            ],
          },
        ],
      });

      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.NeutralPlayerText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.NeutralPlayerText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.LeakReplyText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.LeakReplyText,
            witnessIds: [rowan.id, mara.id],
          }],
        },
      ]);

      const scribeService = new ScribeService({ store });
      const loadedState = scribeService.loadState(campaign.id).state;
      const secretFact = loadedState.facts.find((fact) => fact.text === suite.DornSecretFact);
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });

      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      const ledgerSection = extractSection(
        userPrompt,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );
      const unknownSection = extractSection(
        userPrompt,
        PedantService.Settings.Heading.Unknown,
        PedantService.Settings.Heading.Since,
      );

      assert.equal(ledgerSection.includes(suite.DornPublicFact), false);
      assert.equal(ledgerSection.includes(suite.DornSecretFact), false);
      assert.equal(unknownSection.includes(secretFact.id), false);
    } finally {
      store.close();
    }
  });

  it('backfills sceneNumber and sceneStateAfter from stored messages when beats are passed on a partial turn', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;
    const { store, campaign, rowan, mara, corin } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      seedScopedLedger({
        store,
        campaign,
        entries: [
          {
            subjectId: rowan.scribeSubjectId,
            name: rowan.name,
            facts: [{ category: suite.RowanFactCategory, text: suite.RowanFact }],
          },
          {
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          },
          {
            subjectId: corin.scribeSubjectId,
            name: corin.name,
            facts: [{ category: suite.CorinFactCategory, text: suite.CorinFact }],
          },
        ],
      });

      const sceneTwoState = {
        sceneNumber: suite.Two,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        location: campaign.sceneState.location,
        sceneType: SceneType.Private,
        presentIds: [rowan.id, mara.id, corin.id],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      };
      const turnSpecs = [
        { sceneNumber: suite.One, state: campaign.sceneState, role: TurnRole.User },
        { sceneNumber: suite.One, state: campaign.sceneState, role: TurnRole.Assistant },
        { sceneNumber: suite.Two, state: sceneTwoState, role: TurnRole.User },
        { sceneNumber: suite.Two, state: sceneTwoState, role: TurnRole.Assistant },
        { sceneNumber: suite.Two, state: sceneTwoState, role: TurnRole.User },
        { sceneNumber: suite.Two, state: sceneTwoState, role: TurnRole.Assistant },
      ];
      const inserted = store.importTurns(
        campaign.id,
        turnSpecs.map((spec, index) => {
          const turnNumber = index + suite.One;
          const marker = `${BudgetSuite.MarkerPrefix}${String(turnNumber).padStart(BudgetSuite.MarkerWidth, BudgetSuite.MarkerPad)} `;
          const isUser = spec.role === TurnRole.User;
          const text = marker + suite.NeutralReplyText;
          return {
            role: spec.role,
            mode: TurnMode.Normal,
            rawText: text,
            sceneNumber: spec.sceneNumber,
            witnessIds: [rowan.id, mara.id],
            sceneStateBefore: spec.state,
            sceneStateAfter: spec.state,
            beats: [{
              speakerType: isUser ? SpeakerType.Player : SpeakerType.Character,
              characterId: isUser ? rowan.id : mara.id,
              speakerName: isUser ? rowan.name : mara.name,
              text,
              witnessIds: [rowan.id, mara.id],
            }],
          };
        }),
      );
      markRead({ store, campaignId: campaign.id, seqs: numberRange(suite.One, suite.Five) });

      const storedSixth = store.getTurn(campaign.id, inserted[suite.Five].id);
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: {
          id: storedSixth.id,
          seq: storedSixth.seq,
          role: storedSixth.role,
          mode: storedSixth.mode,
        },
        beats: storedSixth.beats,
      });

      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      const ledgerSection = extractSection(
        userPrompt,
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );
      const recentMarkers = markersIn(
        extractSection(userPrompt, PedantService.Settings.Heading.Recent, PedantService.Settings.Heading.Since),
      );
      assert.equal(ledgerSection.includes(suite.CorinFact), true);
      assert.deepEqual(recentMarkers, [suite.Three, suite.Four, suite.Five]);
    } finally {
      store.close();
    }
  });

  it('packs up to 18 short turns under 8000 chars, stops dense turns at 8000 while keeping MinRecentMessages 2, and stops at sceneNumber boundaries while preserving SINCE', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;

    const shortWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = shortWorld;
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      const inserted = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.Twenty,
        bodyCharsFor: uniformBody(suite.ShortBodyChars),
      });
      markRead({ store, campaignId: campaign.id, seqs: numberRange(suite.One, suite.Eighteen) });
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
      });
      const recentMarkers = markersIn(
        extractSection(
          calls[suite.Zero].messages[suite.One].content,
          PedantService.Settings.Heading.Recent,
          PedantService.Settings.Heading.Since,
        ),
      );
      assert.deepEqual(recentMarkers, numberRange(suite.One, suite.Eighteen));
    } finally {
      shortWorld.store.close();
    }

    const denseWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = denseWorld;
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      const inserted = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.Six,
        bodyCharsFor: uniformBody(suite.DenseBodyChars),
      });
      markRead({ store, campaignId: campaign.id, seqs: numberRange(suite.One, suite.Four) });
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
      });
      const recentMarkers = markersIn(
        extractSection(
          calls[suite.Zero].messages[suite.One].content,
          PedantService.Settings.Heading.Recent,
          PedantService.Settings.Heading.Since,
        ),
      );
      assert.deepEqual(recentMarkers, [suite.Three, suite.Four]);
    } finally {
      denseWorld.store.close();
    }

    const floorWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = floorWorld;
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      const inserted = importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.Six,
        bodyCharsFor: uniformBody(suite.ExtraDenseBodyChars),
      });
      markRead({ store, campaignId: campaign.id, seqs: numberRange(suite.One, suite.Four) });
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
      });
      const recentMarkers = markersIn(
        extractSection(
          calls[suite.Zero].messages[suite.One].content,
          PedantService.Settings.Heading.Recent,
          PedantService.Settings.Heading.Since,
        ),
      );
      assert.deepEqual(recentMarkers, [suite.Three, suite.Four]);
    } finally {
      floorWorld.store.close();
    }

    const sceneBoundaryWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = sceneBoundaryWorld;
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      const sceneNumbers = [
        suite.One, suite.One, suite.One, suite.One,
        suite.Two, suite.Two, suite.Two, suite.Two,
      ];
      const inserted = store.importTurns(
        campaign.id,
        sceneNumbers.map((sceneNumber, index) => {
          const turnNumber = index + suite.One;
          const marker = `${BudgetSuite.MarkerPrefix}${String(turnNumber).padStart(BudgetSuite.MarkerWidth, BudgetSuite.MarkerPad)} `;
          const isUser = turnNumber % suite.Two === suite.One;
          const body = marker + suite.NeutralReplyText;
          return {
            role: isUser ? TurnRole.User : TurnRole.Assistant,
            mode: TurnMode.Normal,
            rawText: body,
            sceneNumber,
            witnessIds: [rowan.id, mara.id],
            sceneStateBefore: campaign.sceneState,
            sceneStateAfter: campaign.sceneState,
            beats: [{
              speakerType: isUser ? SpeakerType.Player : SpeakerType.Character,
              characterId: isUser ? rowan.id : mara.id,
              speakerName: isUser ? rowan.name : mara.name,
              text: body,
              witnessIds: [rowan.id, mara.id],
            }],
          };
        }),
      );
      markRead({ store, campaignId: campaign.id, seqs: numberRange(suite.One, suite.Five) });
      const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: createCatalogStub(BudgetSuite.HugeContext),
      });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted.at(-suite.One).id),
      });
      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      assert.deepEqual(
        markersIn(extractSection(userPrompt, PedantService.Settings.Heading.Recent, PedantService.Settings.Heading.Since)),
        [suite.Four, suite.Five],
      );
      assert.deepEqual(
        markersIn(extractSection(userPrompt, PedantService.Settings.Heading.Since, PedantService.Settings.Heading.ReplyOpen)),
        [suite.Six, suite.Seven],
      );
    } finally {
      sceneBoundaryWorld.store.close();
    }
  });

  it('caps Pedant output tokens and reasoning headroom across reasoning modes and FormatRepair, and strips/validates <check> scratchpads', async () => {
    const suite = PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE;

    assert.notEqual(PedantService.PromptWithScratchpad, PedantService.Prompt);
    assert.equal(PedantService.Prompt.includes(suite.CheckTagFragment), false);
    assert.equal(PedantService.PromptWithScratchpad.includes(suite.CheckTagFragment), true);
    assert.equal(PedantService.PromptWithScratchpad.includes(suite.KeepMarker), true);
    assert.equal(PedantService.PromptWithScratchpad.includes(suite.DropMarker), true);
    assert.equal(PedantService.PromptWithScratchpad.includes(suite.StrictWriteNothingElseLine), false);
    for (const exampleFragment of suite.RequiredContradictionExampleFragments) {
      assert.equal(PedantService.Prompt.includes(exampleFragment), true);
      assert.equal(PedantService.PromptWithScratchpad.includes(exampleFragment), true);
    }

    const parsedWithCheck = PedantService.parseReply(suite.ScratchpadAndContradiction);
    assert.equal(parsedWithCheck.hasValidBlock, true);
    assert.equal(parsedWithCheck.isExplicitNone, false);
    assert.equal(parsedWithCheck.unrecognizedContentLines, suite.Zero);
    assert.equal(parsedWithCheck.contradictions.length, suite.One);

    const parsedCheckNone = PedantService.parseReply(suite.ScratchpadAndNone);
    assert.equal(parsedCheckNone.isExplicitNone, true);
    assert.equal(parsedCheckNone.unrecognizedContentLines, suite.Zero);

    const parsedKeepDropNone = PedantService.parseReply(suite.ScratchpadKeepDropNoneReply);
    assert.equal(parsedKeepDropNone.isExplicitNone, true);
    assert.equal(parsedKeepDropNone.contradictions.length, suite.Zero);
    assert.equal(parsedKeepDropNone.unrecognizedContentLines, suite.Zero);

    const parsedKeepDropContradiction = PedantService.parseReply(suite.ScratchpadKeepDropContradictionReply);
    assert.equal(parsedKeepDropContradiction.hasValidBlock, true);
    assert.equal(parsedKeepDropContradiction.isExplicitNone, false);
    assert.equal(parsedKeepDropContradiction.unrecognizedContentLines, suite.Zero);
    assert.equal(parsedKeepDropContradiction.contradictions.length, suite.One);
    assert.equal(parsedKeepDropContradiction.contradictions[suite.Zero].said, suite.PartialContradictionQuote);

    const parsedCheckOnly = PedantService.parseReply(suite.ScratchpadOnlyReply);
    assert.equal(parsedCheckOnly.hasValidBlock, false);
    assert.equal(parsedCheckOnly.isExplicitNone, false);
    assert.equal(parsedCheckOnly.unrecognizedContentLines >= suite.One, true);

    const parsedUnclosed = PedantService.parseReply(suite.UnclosedScratchpadReply);
    assert.equal(parsedUnclosed.hasValidBlock, false);
    assert.equal(parsedUnclosed.isExplicitNone, false);
    assert.equal(parsedUnclosed.unrecognizedContentLines >= suite.One, true);

    assert.equal(Object.isFrozen(PedantService.Settings.ScratchpadReasoningEfforts), true);
    for (const effort of ReasoningEffort.AllValues) {
      assert.equal(PedantService.Settings.ScratchpadReasoningEfforts.includes(effort), true);
    }

    const capCases = [
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.None,
        expectedMaxTokens: suite.ExpectedCappedReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.LowReserve,
        reasoning: ReasoningEffort.None,
        expectedMaxTokens: suite.LowReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.Minimal,
        expectedMaxTokens: suite.ExpectedMinimalReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.Default,
        expectedMaxTokens: suite.ExpectedCappedReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.Low,
        expectedMaxTokens: suite.ExpectedLowPlusReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.Medium,
        expectedMaxTokens: suite.ExpectedLowPlusReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
      {
        reserve: suite.HighReserve,
        reasoning: ReasoningEffort.High,
        expectedMaxTokens: suite.ExpectedLowPlusReserve,
        expectedPrompt: PedantService.buildSystemPrompt({ includeScratchpad: true }),
      },
    ];

    for (const capCase of capCases) {
      const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: capCase.reserve });
      try {
        seedScopedLedger({
          store,
          campaign,
          entries: [{
            subjectId: mara.scribeSubjectId,
            name: mara.name,
            facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
          }],
        });
        store.updateCampaign(campaign.id, {
          sampling: {
            pedant: {
              ...campaign.sampling.pedant,
              reasoning: capCase.reasoning,
            },
          },
        });
        const inserted = store.importTurns(campaign.id, [{
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.NeutralReplyText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.NeutralReplyText,
            witnessIds: [rowan.id, mara.id],
          }],
        }]);
        const { client, calls } = createFakeClient([suite.PromptNoneReply], { store });
        const pedantService = new PedantService({
          store,
          client,
          scribeService: new ScribeService({ store }),
        });
        await pedantService.checkTurn({
          campaignId: campaign.id,
          turn: store.getTurn(campaign.id, inserted[suite.Zero].id),
        });
        assert.equal(calls.length, suite.One);
        assert.equal(calls[suite.Zero].max_tokens, capCase.expectedMaxTokens);
        assert.equal(calls[suite.Zero].messages[suite.Zero].content, capCase.expectedPrompt);
      } finally {
        store.close();
      }
    }

    const repairWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = repairWorld;
      seedScopedLedger({
        store,
        campaign,
        entries: [{
          subjectId: mara.scribeSubjectId,
          name: mara.name,
          facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
        }],
      });
      store.updateCampaign(campaign.id, {
        sampling: {
          pedant: {
            ...campaign.sampling.pedant,
            reasoning: ReasoningEffort.Minimal,
          },
        },
      });
      const inserted = store.importTurns(campaign.id, [{
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.PartialContradictionReply,
        sceneNumber: suite.One,
        witnessIds: [rowan.id, mara.id],
        sceneStateBefore: campaign.sceneState,
        sceneStateAfter: campaign.sceneState,
        beats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: suite.PartialContradictionReply,
          witnessIds: [rowan.id, mara.id],
        }],
      }]);
      const { client, calls } = createFakeClient([suite.GarbledReply, suite.ContradictionRow], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
      });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.Zero].id),
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(calls[suite.Zero].max_tokens, suite.ExpectedMinimalReserve);
      assert.equal(calls[suite.One].max_tokens, suite.ExpectedMinimalReserve);
      assert.equal(findings.length, suite.One);
      assert.equal(findings[suite.Zero].quote, suite.PartialContradictionQuote);
    } finally {
      repairWorld.store.close();
    }

    const scratchpadOnlyRepairWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = scratchpadOnlyRepairWorld;
      seedScopedLedger({
        store,
        campaign,
        entries: [{
          subjectId: mara.scribeSubjectId,
          name: mara.name,
          facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
        }],
      });
      const inserted = store.importTurns(campaign.id, [{
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.PartialContradictionReply,
        sceneNumber: suite.One,
        witnessIds: [rowan.id, mara.id],
        sceneStateBefore: campaign.sceneState,
        sceneStateAfter: campaign.sceneState,
        beats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: suite.PartialContradictionReply,
          witnessIds: [rowan.id, mara.id],
        }],
      }]);
      const { client, calls } = createFakeClient([
        suite.ScratchpadOnlyReply,
        suite.ContradictionRow,
        suite.UnclosedScratchpadReply,
        suite.NoneReply,
      ], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
      });
      const repairedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.Zero].id),
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(calls[suite.One].max_tokens, suite.ExpectedCappedReserve);
      assert.equal(repairedFindings.length, suite.One);

      const unclosedFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.Zero].id),
      });
      assert.equal(calls.length, suite.Four);
      assert.deepEqual(unclosedFindings, []);
    } finally {
      scratchpadOnlyRepairWorld.store.close();
    }

    const lowReasoningRefusalWorld = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const { store, campaign, rowan, mara } = lowReasoningRefusalWorld;
      seedScopedLedger({
        store,
        campaign,
        entries: [{
          subjectId: mara.scribeSubjectId,
          name: mara.name,
          facts: [{ category: suite.MaraFactCategory, text: suite.MaraFact }],
        }],
      });
      store.updateCampaign(campaign.id, {
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        sampling: {
          pedant: {
            ...campaign.sampling.pedant,
            reasoning: ReasoningEffort.Low,
          },
        },
      });
      const inserted = store.importTurns(campaign.id, [{
        role: TurnRole.Assistant,
        mode: TurnMode.Normal,
        rawText: suite.NeutralReplyText,
        sceneNumber: suite.One,
        witnessIds: [rowan.id, mara.id],
        sceneStateBefore: campaign.sceneState,
        sceneStateAfter: campaign.sceneState,
        beats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: suite.NeutralReplyText,
          witnessIds: [rowan.id, mara.id],
        }],
      }]);
      const { client, calls } = createFakeClient([suite.InlineProseRefusal, suite.PromptNoneReply], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
      });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.Zero].id),
      });
      assert.equal(calls.length, suite.Two);
      assert.equal(calls[suite.Zero].max_tokens, suite.ExpectedLowPlusReserve);
      assert.equal(
        calls[suite.Zero].messages[suite.Zero].content,
        PedantService.buildSystemPrompt({ includeScratchpad: true }),
      );
      assert.equal(calls[suite.One].max_tokens, suite.ExpectedLowPlusReserve);
      assert.equal(
        calls[suite.One].messages[suite.Zero].content,
        PedantService.buildSystemPrompt({ nonExplicit: true, includeScratchpad: true }),
      );
      assert.deepEqual(findings, []);
    } finally {
      lowReasoningRefusalWorld.store.close();
    }
  });
});

const PEDANT_ENCOUNTER_MISSPELLING_SUITE = Object.freeze({
  SuiteName: 'Pedant scoped roster, SCENE ENCOUNTER NPCS, token-aware knownNames & tightened ratio',
  Zero: 0,
  One: 1,
  HighReserve: 8000,
  Newline: '\n',
  PipeSep: ' | ',
  MisspellingsHeading: '=== MISSPELLINGS',
  NeutralPlayerText: 'Rowan studies the courtyard.',
  FactCategoryEyes: 'eyes',
  FactCategoryTrait: 'trait',
  FactCategorySetting: 'setting',
  FactTextAmberEyes: 'amber eyes',
  FactTextSilverHair: 'silver hair',
  FactTextStoneKeep: 'weathered granite walls',
  OronSlug: 'oron',
  OronSubjectId: 'S34',
  OronName: 'Oron',
  OrrinHandle: 'fort-sergeant',
  OrrinName: 'Sergeant Orrin',
  OrrinRole: "gate sergeant of Dadario's fort",
  OrrinExpectedLine: "Sergeant Orrin | gate sergeant of Dadario's fort",
  OrrinWritten: 'Orrin',
  Turn61ReplyText: 'Sergeant Orrin steps forward. "Keep your hands where I can see them, Orrin says nothing else."',
  OrrenSlug: 'orren',
  OrrenSubjectId: 'S35',
  OrrenName: 'Orren',
  SargeantSlug: 'sargeant',
  SargeantSubjectId: 'S36',
  SargeantName: 'Sargeant',
  SergeantWritten: 'Sergeant',
  BrodenSlug: 'broden',
  BrodenSubjectId: 'S37',
  BrodenName: 'Broden',
  BrokenWardSubjectId: 'S38',
  BrokenWardName: 'The Broken Ward',
  BrokenWritten: 'Broken',
  StrangerSlug: 'stranger',
  StrangerSubjectId: 'S39',
  StrangerName: 'Stranger',
  FrostProseAlias: 'Frost Stormcrown, the name he gives strangers',
  StrangersWritten: 'strangers',
  SafetyReplyText: 'Sergeant Orrin points toward the Broken arch where strangers and Orren wait near Sargeant and Broden.',
  AlricSlug: 'alric',
  AlricSubjectId: 'S23',
  AlricName: 'Alric',
  AlaricWritten: 'Alaric',
  SeraphinaSlug: 'seraphina-valecrest',
  SeraphinaSubjectId: 'S2',
  SeraphinaName: 'Seraphina Valecrest',
  ValecraftWritten: 'Valecraft',
  DornSlug: 'dorn',
  DornSubjectId: 'S5',
  DornName: 'Lord-Marshal Garrick Dorn',
  GarrikWritten: 'Garrik',
  RealTyposReplyText: 'Alaric met Valecraft by the east stair after Garrik sent word.',
  BramSlug: 'bram-oakhart',
  BramSubjectId: 'S15',
  BramName: 'Bram Oakhart',
  BranWritten: 'Bran',
  RaidersSubjectId: 'S21',
  RaidersName: 'The Seven Raiders',
  WildersWritten: 'Wilders',
  Turn38And44ReplyText: 'Bran muttered about Wilders along the road.',
  DadarioHandle: 'dadario',
  DadarioName: 'Dadario',
  DadarioSubjectId: 'S40',
  WalkOnVance: 'Gatekeeper Vance',
  PromptNoneReply: '=== CONTRADICTIONS\n(none)',
});

describe(PEDANT_ENCOUNTER_MISSPELLING_SUITE.SuiteName, () => {
  /**
   * @param {string} content
   * @param {string} heading
   * @param {string} nextHeading
   * @returns {string}
   */
  function extractPromptSection(content, heading, nextHeading) {
    const startIndex = content.indexOf(heading);
    if (startIndex === -PEDANT_ENCOUNTER_MISSPELLING_SUITE.One) {
      return BudgetSuite.Empty;
    }
    const endIndex = content.indexOf(nextHeading, startIndex);
    return endIndex === -PEDANT_ENCOUNTER_MISSPELLING_SUITE.One
      ? content.slice(startIndex)
      : content.slice(startIndex, endIndex);
  }

  /**
   * @param {{extraCharacters?: ReadonlyArray<{slug: string, scribeSubjectId: string, name: string, aliases?: ReadonlyArray<string>, present?: boolean}>, encounterNpcs?: ReadonlyArray<{handle: string, name: string, role?: string, presence: string}>, bookSubjects?: ReadonlyArray<{subjectId: string, name: string, aliases?: ReadonlyArray<string>, kind?: string, factCategory: string, factText: string}>, activeWalkOns?: ReadonlyArray<string>, replyText: string, scriptedRows: ReadonlyArray<string>}} options
   * @returns {Promise<{findings: ReadonlyArray<object>, userPrompt: string}>}
   * @throws {Error}
   */
  async function runEncounterPedantScenario({
    extraCharacters = [],
    encounterNpcs = [],
    bookSubjects = [],
    activeWalkOns = [],
    replyText,
    scriptedRows,
  }) {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.HighReserve });
    try {
      const presentIds = [rowan.id, mara.id];
      for (const spec of extraCharacters) {
        const created = store.createCharacter(campaign.id, {
          slug: spec.slug,
          scribeSubjectId: spec.scribeSubjectId,
          name: spec.name,
          aliases: spec.aliases ?? [],
          isPlayer: false,
          tier: CharacterTier.Recurring,
          avatarToken: AvatarToken.Slate,
        });
        if (spec.present === true) {
          presentIds.push(created.id);
        }
      }
      for (const npcSpec of encounterNpcs) {
        store.createEncounterNpc(campaign.id, {
          handle: npcSpec.handle,
          name: npcSpec.name,
          role: npcSpec.role,
          presence: npcSpec.presence,
        });
      }

      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      const allBookEntries = [
        {
          subjectId: rowan.scribeSubjectId,
          name: rowan.name,
          aliases: rowan.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: mara.scribeSubjectId,
          name: mara.name,
          aliases: mara.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
          factCategory: suite.FactCategoryTrait,
          factText: suite.FactTextSilverHair,
        },
        ...bookSubjects,
      ];
      for (const entry of allBookEntries) {
        const synced = ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: entry.subjectId,
          name: entry.name,
          aliases: entry.aliases ?? [],
          kind: entry.kind ?? ScribeCategory.SubjectKinds.Character,
        });
        state = ScribeReplay.run(log, []);
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: synced.subjectId,
          category: entry.factCategory,
          target: null,
          text: entry.factText,
          hidden: false,
          cite: null,
          position: suite.Zero,
        });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const sceneAfter = {
        ...campaign.sceneState,
        presentIds,
        remoteIds: [],
        activeWalkOns,
      };
      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.NeutralPlayerText,
          sceneNumber: suite.One,
          witnessIds: presentIds,
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: sceneAfter,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.NeutralPlayerText,
            witnessIds: presentIds,
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: replyText,
          sceneNumber: suite.One,
          witnessIds: presentIds,
          sceneStateBefore: sceneAfter,
          sceneStateAfter: sceneAfter,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: replyText,
            witnessIds: presentIds,
          }],
        },
      ]);

      const scriptedAnswer = scriptedRows.length > suite.Zero
        ? [suite.MisspellingsHeading, ...scriptedRows].join(suite.Newline)
        : suite.PromptNoneReply;
      const { client, calls } = createFakeClient([scriptedAnswer], { store });
      const pedantService = new PedantService({
        store,
        client,
        scribeService: new ScribeService({ store }),
      });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });
      return {
        findings,
        userPrompt: calls[suite.Zero].messages[suite.One].content,
      };
    } finally {
      store.close();
    }
  }

  it('Turn 61 replay: exposes active unfiled Sergeant Orrin in SCENE ENCOUNTER NPCS, excludes absent Oron from SUBJECT ROSTER, and drops Orrin -> Oron', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const { findings, userPrompt } = await runEncounterPedantScenario({
      extraCharacters: [{
        slug: suite.OronSlug,
        scribeSubjectId: suite.OronSubjectId,
        name: suite.OronName,
        present: false,
      }],
      encounterNpcs: [{
        handle: suite.OrrinHandle,
        name: suite.OrrinName,
        role: suite.OrrinRole,
        presence: EncounterNpcPresence.Active,
      }],
      bookSubjects: [{
        subjectId: suite.OronSubjectId,
        name: suite.OronName,
        factCategory: suite.FactCategoryEyes,
        factText: suite.FactTextAmberEyes,
      }],
      replyText: suite.Turn61ReplyText,
      scriptedRows: [`${suite.OrrinWritten}${suite.PipeSep}${suite.OronSubjectId}`],
    });

    const rosterSection = extractPromptSection(
      userPrompt,
      PedantService.Settings.Heading.Roster,
      PedantService.Settings.Heading.SceneEncounterNpcs,
    );
    const encounterSection = extractPromptSection(
      userPrompt,
      PedantService.Settings.Heading.SceneEncounterNpcs,
      PedantService.Settings.Heading.Ledger,
    );

    assert.equal(rosterSection.includes(suite.OronName), false);
    assert.equal(encounterSection.includes(suite.OrrinExpectedLine), true);
    assert.equal(findings.length, suite.Zero);
  });

  it('same-scene Orrin vs Oron guard: blocks Orrin -> Oron even when Oron is present alongside active or departed Sergeant Orrin', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    for (const presence of [EncounterNpcPresence.Active, EncounterNpcPresence.Departed]) {
      const { findings } = await runEncounterPedantScenario({
        extraCharacters: [{
          slug: suite.OronSlug,
          scribeSubjectId: suite.OronSubjectId,
          name: suite.OronName,
          present: true,
        }],
        encounterNpcs: [{
          handle: suite.OrrinHandle,
          name: suite.OrrinName,
          role: suite.OrrinRole,
          presence,
        }],
        bookSubjects: [{
          subjectId: suite.OronSubjectId,
          name: suite.OronName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        }],
        replyText: suite.Turn61ReplyText,
        scriptedRows: [`${suite.OrrinWritten}${suite.PipeSep}${suite.OronSubjectId}`],
      });
      assert.equal(findings.length, suite.Zero);
    }
  });

  it('whitelists non-title character tokens (orrin) while excluding stop tokens (sergeant), non-character subjects, and >4-token prose aliases', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const { findings } = await runEncounterPedantScenario({
      extraCharacters: [
        {
          slug: suite.OrrenSlug,
          scribeSubjectId: suite.OrrenSubjectId,
          name: suite.OrrenName,
          aliases: [suite.FrostProseAlias],
          present: true,
        },
        {
          slug: suite.SargeantSlug,
          scribeSubjectId: suite.SargeantSubjectId,
          name: suite.SargeantName,
          present: true,
        },
        {
          slug: suite.BrodenSlug,
          scribeSubjectId: suite.BrodenSubjectId,
          name: suite.BrodenName,
          present: true,
        },
        {
          slug: suite.StrangerSlug,
          scribeSubjectId: suite.StrangerSubjectId,
          name: suite.StrangerName,
          present: true,
        },
      ],
      encounterNpcs: [{
        handle: suite.OrrinHandle,
        name: suite.OrrinName,
        role: suite.OrrinRole,
        presence: EncounterNpcPresence.Active,
      }],
      bookSubjects: [
        {
          subjectId: suite.OrrenSubjectId,
          name: suite.OrrenName,
          aliases: [suite.FrostProseAlias],
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.SargeantSubjectId,
          name: suite.SargeantName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.BrodenSubjectId,
          name: suite.BrodenName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.StrangerSubjectId,
          name: suite.StrangerName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.BrokenWardSubjectId,
          name: suite.BrokenWardName,
          kind: ScribeCategory.SubjectKinds.Place,
          factCategory: suite.FactCategorySetting,
          factText: suite.FactTextStoneKeep,
        },
      ],
      replyText: suite.SafetyReplyText,
      scriptedRows: [
        `${suite.OrrinWritten}${suite.PipeSep}${suite.OrrenSubjectId}`,
        `${suite.SergeantWritten}${suite.PipeSep}${suite.SargeantSubjectId}`,
        `${suite.BrokenWritten}${suite.PipeSep}${suite.BrodenSubjectId}`,
        `${suite.StrangersWritten}${suite.PipeSep}${suite.StrangerSubjectId}`,
      ],
    });

    const flaggedPairs = findings.map((item) => [item.quote, item.subjectId]);
    assert.deepEqual(flaggedPairs, [
      [suite.SergeantWritten, suite.SargeantSubjectId],
      [suite.BrokenWritten, suite.BrodenSubjectId],
      [suite.StrangersWritten, suite.StrangerSubjectId],
    ]);
  });

  it('preserves real typos: in-scene Alaric -> Alric, in-scene Valecraft -> Seraphina Valecrest, and absent Garrik -> Lord-Marshal Garrick Dorn', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const { findings } = await runEncounterPedantScenario({
      extraCharacters: [
        {
          slug: suite.AlricSlug,
          scribeSubjectId: suite.AlricSubjectId,
          name: suite.AlricName,
          present: true,
        },
        {
          slug: suite.SeraphinaSlug,
          scribeSubjectId: suite.SeraphinaSubjectId,
          name: suite.SeraphinaName,
          present: true,
        },
        {
          slug: suite.DornSlug,
          scribeSubjectId: suite.DornSubjectId,
          name: suite.DornName,
          present: false,
        },
      ],
      bookSubjects: [
        {
          subjectId: suite.AlricSubjectId,
          name: suite.AlricName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.SeraphinaSubjectId,
          name: suite.SeraphinaName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.DornSubjectId,
          name: suite.DornName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
      ],
      replyText: suite.RealTyposReplyText,
      scriptedRows: [
        `${suite.AlaricWritten}${suite.PipeSep}${suite.AlricSubjectId}`,
        `${suite.ValecraftWritten}${suite.PipeSep}${suite.SeraphinaSubjectId}`,
        `${suite.GarrikWritten}${suite.PipeSep}${suite.DornSubjectId}`,
      ],
    });

    const flaggedPairs = findings.map((item) => [item.quote, item.subjectId, item.kind]);
    assert.deepEqual(flaggedPairs, [
      [suite.AlaricWritten, suite.AlricSubjectId, FindingKind.NameMismatch],
      [suite.ValecraftWritten, suite.SeraphinaSubjectId, FindingKind.NameMismatch],
      [suite.GarrikWritten, suite.DornSubjectId, FindingKind.NameMismatch],
    ]);
  });

  it('Turn 38 & Turn 44 regressions: excludes absent Bram Oakhart and The Seven Raiders from SUBJECT ROSTER and drops Bran and Wilders', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const { findings, userPrompt } = await runEncounterPedantScenario({
      extraCharacters: [{
        slug: suite.BramSlug,
        scribeSubjectId: suite.BramSubjectId,
        name: suite.BramName,
        present: false,
      }],
      bookSubjects: [
        {
          subjectId: suite.BramSubjectId,
          name: suite.BramName,
          factCategory: suite.FactCategoryEyes,
          factText: suite.FactTextAmberEyes,
        },
        {
          subjectId: suite.RaidersSubjectId,
          name: suite.RaidersName,
          kind: ScribeCategory.SubjectKinds.Group,
          factCategory: suite.FactCategoryTrait,
          factText: suite.FactTextSilverHair,
        },
      ],
      replyText: suite.Turn38And44ReplyText,
      scriptedRows: [
        `${suite.BranWritten}${suite.PipeSep}${suite.BramSubjectId}`,
        `${suite.WildersWritten}${suite.PipeSep}${suite.RaidersSubjectId}`,
      ],
    });

    const rosterSection = extractPromptSection(
      userPrompt,
      PedantService.Settings.Heading.Roster,
      PedantService.Settings.Heading.Ledger,
    );
    assert.equal(rosterSection.includes(suite.BramName), false);
    assert.equal(rosterSection.includes(suite.RaidersName), false);
    assert.equal(findings.length, suite.Zero);
  });

  it('deduplicates already-filed encounter NPCs, lists plain non-handle walk-ons, and omits SCENE ENCOUNTER NPCS when none are unfiled', async () => {
    const suite = PEDANT_ENCOUNTER_MISSPELLING_SUITE;
    const withUnfiled = await runEncounterPedantScenario({
      encounterNpcs: [
        {
          handle: suite.DadarioHandle,
          name: suite.DadarioName,
          presence: EncounterNpcPresence.Active,
        },
        {
          handle: suite.OrrinHandle,
          name: suite.OrrinName,
          role: suite.OrrinRole,
          presence: EncounterNpcPresence.Active,
        },
      ],
      bookSubjects: [{
        subjectId: suite.DadarioSubjectId,
        name: suite.DadarioName,
        factCategory: suite.FactCategoryEyes,
        factText: suite.FactTextAmberEyes,
      }],
      activeWalkOns: [suite.OrrinHandle, suite.WalkOnVance],
      replyText: suite.Turn61ReplyText,
      scriptedRows: [],
    });

    const encounterSection = extractPromptSection(
      withUnfiled.userPrompt,
      PedantService.Settings.Heading.SceneEncounterNpcs,
      PedantService.Settings.Heading.Ledger,
    );
    const encounterLines = encounterSection.split(suite.Newline);
    assert.equal(encounterLines.includes(suite.DadarioName), false);
    assert.equal(encounterLines.includes(suite.OrrinExpectedLine), true);
    assert.equal(encounterLines.includes(suite.OrrinHandle), false);
    assert.equal(encounterLines.includes(suite.WalkOnVance), true);

    const onlyFiled = await runEncounterPedantScenario({
      encounterNpcs: [{
        handle: suite.DadarioHandle,
        name: suite.DadarioName,
        presence: EncounterNpcPresence.Active,
      }],
      bookSubjects: [{
        subjectId: suite.DadarioSubjectId,
        name: suite.DadarioName,
        factCategory: suite.FactCategoryEyes,
        factText: suite.FactTextAmberEyes,
      }],
      activeWalkOns: [suite.DadarioHandle],
      replyText: suite.NeutralPlayerText,
      scriptedRows: [],
    });

    assert.equal(
      onlyFiled.userPrompt.includes(PedantService.Settings.Heading.SceneEncounterNpcs),
      false,
    );
  });
});

const SCRIBE_TRAIT_CAP_SUITE = Object.freeze({
  SuiteName: 'ScribeOperationFilter trait caps',
  Tests: Object.freeze({
    EnforcesSubjectTurnAndBatchCaps: 'enforces 1 new trait per (subject, turn) including aliases and 2 new traits per batch while preserving order',
    DropsQuotedAndAbsentBeforeCounting: 'drops quoted-dialogue and absent-cast trait rows before counting toward subject-turn and batch caps',
    ExemptsLifecycleAndNonTraitCategories: 'never caps Change, Refine, End on trait or 3+ non-trait Fact operations',
    ValidatesAndOverridesCaps: 'allows null/zero overrides and throws TypeError/RangeError on invalid cap values',
  }),
  Zero: 0,
  One: 1,
  Four: 4,
  Nine: 9,
  NegativeOne: -1,
  Fractional: 1.5,
  StringOne: '1',
  TurnTwoSeq: 2,
  TurnFourSeq: 4,
  MaraName: 'Mara',
  MaraAlias: 'Lady Mara',
  RowanName: 'Rowan',
  CorinName: 'Corin',
  Categories: Object.freeze({
    Trait: 'trait',
    Belonging: 'belonging',
    Ability: 'ability',
    Condition: 'condition',
    Background: 'background',
  }),
  UserTurnOneText: 'Rowan checks the harbor gate.',
  AssistantTurnOneText: 'Mara inspects the lantern latch.',
  UserTurnTwoText: 'Rowan walks along the pier.',
  AssistantTurnTwoText: 'Mara checks the tide gauge.',
  SeededResponse: [
    '=== FACTS',
    'Mara | trait | taps twice before opening any locked box | #2',
  ].join('\n'),
  TraitMaraStoneWalls: 'refuses to sleep inside stone walls',
  TraitMaraAliasSalt: 'counts salt barrels before dusk',
  TraitRowanLantern: 'always carries a brass compass',
  TraitMaraTurnFour: 'never drinks wine on watch',
  TraitRowanTurnFour: 'keeps spare flint in both boots',
  TraitMaraThird: 'whistles when uneasy',
  QuotedTraitOne: 'states "Pay up."',
  QuotedTraitTwo: 'says "Leave now."',
  AbsentTraitText: 'fears open water',
  ChangedTraitText: 'taps three times before opening any locked box',
  RefinedTraitText: 'taps twice with her left knuckles before opening any locked box',
  EndedTraitReason: 'broke the habit after the vault fire',
  NonTraitBelongingText: 'an iron lantern',
  NonTraitAbilityText: 'reads ciphered shipping ledgers',
  NonTraitConditionText: 'splintered left knuckles',
  NonTraitBackgroundText: 'apprenticed to a drydock locksmith',
});

describe(SCRIBE_TRAIT_CAP_SUITE.SuiteName, () => {
  /**
   * @returns {Promise<{store: SqliteStore, state: object, allCharacters: ReadonlyArray<object>, charactersById: Map<string, object>, turns: ReadonlyArray<object>, messages: ReadonlyArray<object>, seededTraitFactId: string}>}
   * @throws {Error}
   */
  async function buildCapFixture() {
    const suite = SCRIBE_TRAIT_CAP_SUITE;
    const { store, campaign, rowan, mara } = createSeededCampaign();
    const pairInputs = [
      [suite.UserTurnOneText, suite.AssistantTurnOneText],
      [suite.UserTurnTwoText, suite.AssistantTurnTwoText],
    ];
    for (const [userText, assistantText] of pairInputs) {
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: userText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: userText },
        assistantTurn: { mode: TurnMode.Normal, rawText: assistantText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: assistantText }],
        nextSceneState: campaign.sceneState,
      });
    }
    const { client } = createFakeClient([suite.SeededResponse], { store });
    const scribeService = new ScribeService({ store, client });
    await scribeService.updateMemory({ campaignId: campaign.id });
    const loaded = scribeService.loadState(campaign.id);
    const allCharacters = scribeService.listAllCharacters(campaign.id);
    const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
    return {
      store,
      state: loaded.state,
      allCharacters,
      charactersById,
      turns: loaded.turns,
      messages: loaded.messages,
      seededTraitFactId: loaded.state.facts[suite.Zero].id,
    };
  }

  it(SCRIBE_TRAIT_CAP_SUITE.Tests.EnforcesSubjectTurnAndBatchCaps, async () => {
    const suite = SCRIBE_TRAIT_CAP_SUITE;
    const fixture = await buildCapFixture();
    try {
      const operations = [
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraStoneWalls,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraAlias,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraAliasSalt,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitRowanLantern,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraTurnFour,
          position: suite.TurnFourSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitRowanTurnFour,
          position: suite.TurnFourSeq,
          hidden: false,
        },
      ];

      const defaultKept = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
      });
      assert.equal(Array.isArray(defaultKept), true);
      assert.deepEqual(
        defaultKept.map((item) => item.text),
        [suite.TraitMaraStoneWalls, suite.TraitRowanLantern],
      );

      const perSubjectOnlyKept = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
        maxNewTraitsPerBatch: null,
      });
      assert.deepEqual(
        perSubjectOnlyKept.map((item) => item.text),
        [
          suite.TraitMaraStoneWalls,
          suite.TraitRowanLantern,
          suite.TraitMaraTurnFour,
          suite.TraitRowanTurnFour,
        ],
      );
    } finally {
      fixture.store.close();
    }
  });

  it(SCRIBE_TRAIT_CAP_SUITE.Tests.DropsQuotedAndAbsentBeforeCounting, async () => {
    const suite = SCRIBE_TRAIT_CAP_SUITE;
    const fixture = await buildCapFixture();
    try {
      const quotedPlusValidOps = [
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.QuotedTraitOne,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.QuotedTraitTwo,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraStoneWalls,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
      ];
      const keptAfterQuoted = ScribeOperationFilter.filter({
        operations: quotedPlusValidOps,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
      });
      assert.deepEqual(keptAfterQuoted.map((item) => item.text), [suite.TraitMaraStoneWalls]);

      const absentPlusValidOps = [
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.CorinName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.AbsentTraitText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraStoneWalls,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitRowanLantern,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
      ];
      const keptAfterAbsent = ScribeOperationFilter.filter({
        operations: absentPlusValidOps,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
      });
      assert.deepEqual(
        keptAfterAbsent.map((item) => item.text),
        [suite.TraitMaraStoneWalls, suite.TraitRowanLantern],
      );
    } finally {
      fixture.store.close();
    }
  });

  it(SCRIBE_TRAIT_CAP_SUITE.Tests.ExemptsLifecycleAndNonTraitCategories, async () => {
    const suite = SCRIBE_TRAIT_CAP_SUITE;
    const fixture = await buildCapFixture();
    try {
      const operations = [
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraStoneWalls,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitRowanLantern,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Change,
          fact: fixture.seededTraitFactId,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.ChangedTraitText,
          position: suite.TurnTwoSeq,
        },
        {
          type: ScribeAnswer.Type.Refine,
          fact: fixture.seededTraitFactId,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.RefinedTraitText,
          position: suite.TurnTwoSeq,
        },
        {
          type: ScribeAnswer.Type.End,
          fact: fixture.seededTraitFactId,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          reason: suite.EndedTraitReason,
          position: suite.TurnTwoSeq,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Belonging,
          target: null,
          text: suite.NonTraitBelongingText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Ability,
          target: null,
          text: suite.NonTraitAbilityText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Condition,
          target: null,
          text: suite.NonTraitConditionText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Background,
          target: null,
          text: suite.NonTraitBackgroundText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
      ];

      const kept = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
      });
      assert.equal(kept.length, suite.Nine);
      assert.deepEqual(kept, operations);
    } finally {
      fixture.store.close();
    }
  });

  it(SCRIBE_TRAIT_CAP_SUITE.Tests.ValidatesAndOverridesCaps, async () => {
    const suite = SCRIBE_TRAIT_CAP_SUITE;
    const fixture = await buildCapFixture();
    try {
      const operations = [
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraStoneWalls,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraAliasSalt,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Trait,
          target: null,
          text: suite.TraitMaraThird,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.MaraName,
          category: suite.Categories.Belonging,
          target: null,
          text: suite.NonTraitBelongingText,
          position: suite.TurnTwoSeq,
          hidden: false,
        },
      ];

      const uncapped = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
        maxNewTraitsPerSubjectPerTurn: null,
        maxNewTraitsPerBatch: null,
      });
      assert.equal(uncapped.length, suite.Four);

      const zeroBatchCap = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
        maxNewTraitsPerBatch: suite.Zero,
      });
      assert.deepEqual(zeroBatchCap.map((item) => item.text), [suite.NonTraitBelongingText]);

      const zeroSubjectCap = ScribeOperationFilter.filter({
        operations,
        state: fixture.state,
        allCharacters: fixture.allCharacters,
        charactersById: fixture.charactersById,
        turns: fixture.turns,
        messages: fixture.messages,
        maxNewTraitsPerSubjectPerTurn: suite.Zero,
      });
      assert.deepEqual(zeroSubjectCap.map((item) => item.text), [suite.NonTraitBelongingText]);

      for (const badRangeValue of [suite.NegativeOne, suite.Fractional]) {
        assert.throws(
          () => ScribeOperationFilter.filter({
            operations,
            state: fixture.state,
            allCharacters: fixture.allCharacters,
            charactersById: fixture.charactersById,
            turns: fixture.turns,
            messages: fixture.messages,
            maxNewTraitsPerSubjectPerTurn: badRangeValue,
          }),
          RangeError,
        );
        assert.throws(
          () => ScribeOperationFilter.filter({
            operations,
            state: fixture.state,
            allCharacters: fixture.allCharacters,
            charactersById: fixture.charactersById,
            turns: fixture.turns,
            messages: fixture.messages,
            maxNewTraitsPerBatch: badRangeValue,
          }),
          RangeError,
        );
      }

      assert.throws(
        () => ScribeOperationFilter.filter({
          operations,
          state: fixture.state,
          allCharacters: fixture.allCharacters,
          charactersById: fixture.charactersById,
          turns: fixture.turns,
          messages: fixture.messages,
          maxNewTraitsPerSubjectPerTurn: suite.StringOne,
        }),
        TypeError,
      );
      assert.throws(
        () => ScribeOperationFilter.filter({
          operations,
          state: fixture.state,
          allCharacters: fixture.allCharacters,
          charactersById: fixture.charactersById,
          turns: fixture.turns,
          messages: fixture.messages,
          maxNewTraitsPerBatch: suite.StringOne,
        }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });
});

const SCRIBE_REREAD_REGRESSION_SUITE = Object.freeze({
  SuiteName: 'ScribeService Scribe #7 infinite re-read regression',
  TestName: 'does not infinitely re-read an edited turn after partial entry retirement while genuinely re-reading on a second edit',
  Zero: 0,
  One: 1,
  RoleUser: 'user',
  TurnOneText: 'Rowan unlatches the harbor gate.',
  TurnTwoText: 'Mara holds the lantern low.',
  EditedTurnOneText: 'Rowan unbolts the outer harbor gate.',
  SecondEditTurnOneText: 'Rowan forces the rusted harbor gate open.',
  TurnThreeText: 'Rowan steps onto the slick quay.',
  TurnFourText: 'Mara points toward the moored cutter.',
  FirstResponse: [
    '=== FACTS',
    'Mara | background | iron lantern | #2',
  ].join('\n'),
  ReReadTurnOneResponse: [
    '=== FACTS',
    'Rowan | background | brass compass | #1',
  ].join('\n'),
  TurnThreeFourResponse: [
    '=== FACTS',
    'Mara | background | cedar whistle | #4',
  ].join('\n'),
  SecondReReadTurnOneResponse: [
    '=== FACTS',
    'Rowan | background | silver key | #1',
  ].join('\n'),
  NewMessagesOneHeading: 'NEW MESSAGES (#1 to #1):',
  NewMessagesOneThreeFourHeading: 'NEW MESSAGES (#1, #3, #4):',
  NewMessagesThreeFourHeading: 'NEW MESSAGES (#3 to #4):',
});

describe(SCRIBE_REREAD_REGRESSION_SUITE.SuiteName, () => {
  it(SCRIBE_REREAD_REGRESSION_SUITE.TestName, async () => {
    const suite = SCRIBE_REREAD_REGRESSION_SUITE;
    const { store, campaign, rowan, mara } = createSeededCampaign();
    try {
      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnOneText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: suite.TurnOneText },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnTwoText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: suite.TurnTwoText }],
        nextSceneState: campaign.sceneState,
      });

      const firstClientBundle = createFakeClient([suite.FirstResponse], { store });
      await new ScribeService({ store, client: firstClientBundle.client }).updateMemory({ campaignId: campaign.id });
      const loadedInitial = new ScribeService({ store }).loadState(campaign.id);
      const entryOne = loadedInitial.log.entries.find((entry) => entry.origin === ScribeLogCore.Origin.Story);
      assert.notEqual(entryOne, undefined);
      assert.equal(loadedInitial.log.read[pairOne.userTurn.id], entryOne.sequence);
      assert.equal(loadedInitial.log.read[pairOne.assistantTurn.id], entryOne.sequence);
      const originalTurnOneSource = entryOne.sources.find((source) => source.id === pairOne.userTurn.id);
      assert.notEqual(originalTurnOneSource, undefined);

      store.updateBeatText(campaign.id, pairOne.userTurn.beats[suite.Zero].id, suite.EditedTurnOneText);

      const secondClientBundle = createFakeClient([suite.ReReadTurnOneResponse], { store });
      const afterFirstEdit = await new ScribeService({ store, client: secondClientBundle.client }).updateMemory({ campaignId: campaign.id });
      assert.equal(afterFirstEdit.updated, true);
      assert.equal(secondClientBundle.calls.length, suite.One);

      const entryOneAfterFirstEdit = afterFirstEdit.log.entries.find((entry) => entry.sequence === entryOne.sequence);
      const entryTwo = afterFirstEdit.log.entries.find(
        (entry) => entry.origin === ScribeLogCore.Origin.Story && entry.sequence > entryOne.sequence,
      );
      assert.equal(entryOneAfterFirstEdit.withdrawn, false);
      assert.equal(entryOneAfterFirstEdit.retired.includes(pairOne.userTurn.id), true);
      assert.equal(
        entryOneAfterFirstEdit.sources.some(
          (source) => source.id === pairOne.userTurn.id && source.fingerprint === originalTurnOneSource.fingerprint,
        ),
        true,
      );
      assert.notEqual(entryTwo, undefined);
      assert.equal(afterFirstEdit.log.read[pairOne.userTurn.id], entryTwo.sequence);
      assert.equal(afterFirstEdit.log.read[pairOne.assistantTurn.id], entryOneAfterFirstEdit.sequence);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnThreeText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: suite.TurnThreeText },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnFourText, sceneNumber: suite.One, witnessIds: [rowan.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: suite.TurnFourText }],
        nextSceneState: campaign.sceneState,
      });

      const thirdClientBundle = createFakeClient([suite.TurnThreeFourResponse], { store });
      const afterTurnsThreeFour = await new ScribeService({ store, client: thirdClientBundle.client }).updateMemory({ campaignId: campaign.id });
      assert.equal(afterTurnsThreeFour.updated, true);
      assert.equal(thirdClientBundle.calls.length, suite.One);
      const thirdPrompt = thirdClientBundle.calls[suite.Zero].messages.find((message) => message.role === suite.RoleUser).content;
      assert.equal(thirdPrompt.includes(suite.NewMessagesThreeFourHeading), true);
      assert.equal(thirdPrompt.includes(suite.NewMessagesOneThreeFourHeading), false);
      assert.equal(thirdPrompt.includes(suite.NewMessagesOneHeading), false);
      assert.equal(thirdPrompt.includes(suite.EditedTurnOneText), false);
      assert.equal(thirdPrompt.includes(suite.TurnThreeText), true);
      assert.equal(thirdPrompt.includes(suite.TurnFourText), true);
      const entryTwoAfterTurnsThreeFour = afterTurnsThreeFour.log.entries.find((entry) => entry.sequence === entryTwo.sequence);
      const entryThree = afterTurnsThreeFour.log.entries.find(
        (entry) => entry.origin === ScribeLogCore.Origin.Story && entry.sequence > entryTwo.sequence,
      );
      assert.equal(entryTwoAfterTurnsThreeFour.withdrawn, false);
      assert.notEqual(entryThree, undefined);
      assert.equal(afterTurnsThreeFour.log.read[pairOne.userTurn.id], entryTwo.sequence);

      const noOpClientBundle = createFakeClient([], { store });
      const noOpResult = await new ScribeService({ store, client: noOpClientBundle.client }).updateMemory({ campaignId: campaign.id });
      assert.equal(noOpResult.updated, false);
      assert.equal(noOpClientBundle.calls.length, suite.Zero);

      store.updateBeatText(campaign.id, pairOne.userTurn.beats[suite.Zero].id, suite.SecondEditTurnOneText);

      const fourthClientBundle = createFakeClient([suite.SecondReReadTurnOneResponse], { store });
      const afterSecondEdit = await new ScribeService({ store, client: fourthClientBundle.client }).updateMemory({ campaignId: campaign.id });
      assert.equal(afterSecondEdit.updated, true);
      assert.equal(fourthClientBundle.calls.length, suite.One);
      const fourthPrompt = fourthClientBundle.calls[suite.Zero].messages.find((message) => message.role === suite.RoleUser).content;
      assert.equal(fourthPrompt.includes(suite.NewMessagesOneHeading), true);
      assert.equal(fourthPrompt.includes(suite.SecondEditTurnOneText), true);
      const entryTwoAfterSecondEdit = afterSecondEdit.log.entries.find((entry) => entry.sequence === entryTwo.sequence);
      const entryFour = afterSecondEdit.log.entries.find(
        (entry) => entry.origin === ScribeLogCore.Origin.Story && entry.sequence > entryThree.sequence,
      );
      assert.equal(entryTwoAfterSecondEdit.withdrawn, true);
      assert.notEqual(entryFour, undefined);
      assert.equal(afterSecondEdit.log.read[pairOne.userTurn.id], entryFour.sequence);
    } finally {
      store.close();
    }
  });
});

const CONCEALMENT_D1_SUITE = Object.freeze({
  SuiteName: 'Task D1: Card visibility (features vs hiddenFeatures) and dynamic Scribe CONCEALED narrowing',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ReplyReserve: 2000,
  CharsPerToken: 3,
  MemoryDb: ':memory:',
  EmptyText: '',
  ModelId: 'openai/gpt-4o-mini',
  CampaignTitle: 'Bellford Road',
  Premise: 'A party travels toward Bellford.',
  LocationRoad: 'Bellford Road',
  LocationBellford: 'Bellford Gate',
  TimeLabel: 'Dusk',
  SituationRoad: 'Approaching the Bellford town gates.',
  SituationGate: 'Speaking with the gatekeeper in Bellford.',
  FrostName: 'Frost',
  FrostSlug: 'frost',
  LysandraName: 'Lysandra Mirelen',
  LysandraSlug: 'lysandra',
  TarynName: 'Taryn',
  TarynSlug: 'taryn',
  BramName: 'Bram',
  BramSlug: 'bram',
  OrenName: 'Oren',
  OrenSlug: 'oren',
  InitialsFrost: 'FR',
  InitialsLysandra: 'LM',
  InitialsTaryn: 'TA',
  InitialsBram: 'BR',
  InitialsOren: 'OR',
  RoleCategory: 'role',
  FeatureCategory: 'feature',
  NoblewomanText: 'noblewoman of House Mirelen',
  NoblewomanRefinedText: 'noblewoman of House Mirelen, heir to the northern keep',
  NoblewomanChangedText: 'exiled noblewoman of House Mirelen',
  ConcealReason: 'hides her house crest before entering Bellford',
  VisibleFeatureText: 'silver travel cloak pin',
  HiddenFeatureText: 'arcane ward tattoo beneath collar',
  UpdatedHiddenFeatureText: 'glowing arcane ward tattoo beneath collar',
  TurnOneUser: 'Frost checks the crest at Lysandra shoulder on the road.',
  TurnOneAssistant: 'Lysandra rides beside Frost and Taryn, her Mirelen crest openly displayed.',
  TurnTwoUser: 'Frost gestures toward the Bellford gatehouse ahead.',
  TurnTwoAssistant: 'Lysandra tucks her house crest under her cloak before entering Bellford.',
  TurnThreeUser: 'Frost greets Bram at the Bellford gate.',
  TurnThreeBramLeak: 'Bram nods to Lysandra. Everyone knows you are a noblewoman of House Mirelen.',
  TurnFourUser: 'Lysandra quietly shows Bram her hidden crest.',
  TurnFourAssistant: 'Bram widens his eyes at the Mirelen crest.',
  ScribeTurnOneReply: [
    '=== FACTS',
    'Lysandra Mirelen | role | noblewoman of House Mirelen | #2',
  ].join('\n'),
  ScribeTurnTwoReply: [
    '=== CHANGES',
    'F1 | Lysandra Mirelen | role | CONCEALED: hides her house crest before entering Bellford | #4',
  ].join('\n'),
  ScribeTurnFourReply: [
    '=== TOLD',
    'F1 | Lysandra Mirelen | Bram | #8',
  ].join('\n'),
  PedantLeakReply: [
    '=== LEAKS',
    'F1 | Bram | Everyone knows you are a noblewoman of House Mirelen.',
  ].join('\n'),
  BramUnknownPattern: /Bram does not know F1/,
  FrostUnknownPattern: /Frost does not know F1/,
  TarynUnknownPattern: /Taryn does not know F1/,
  FactOneId: 'F1',
  FactTwoId: 'F2',
  SubjectOneId: 'S1',
  SubjectTwoId: 'S2',
  SubjectThreeId: 'S3',
  SubjectFourId: 'S4',
  SubjectMissingId: 'S99',
  TurnCiteOne: 'turn-1',
  TurnCiteTwo: 'turn-2',
  TurnCiteThree: 'turn-3',
  TurnCiteFour: 'turn-4',
  AudienceKey: 'audience',
  WhoKnowsChangesFragment: 'who knows it changes',
  BecomesHiddenFragment: 'Was not hidden, becomes hidden:',
  ConcealHeaderLine: '=== CHANGES',
  InvalidConcealEmptyReason: 'F1 | Lysandra Mirelen | role | CONCEALED: | #4',
  ValidConcealLine: 'F1 | Lysandra Mirelen | role | CONCEALED: hides her house crest before entering Bellford | #4',
});

describe(CONCEALMENT_D1_SUITE.SuiteName, () => {
  /**
   * @param {{state: object, viewer: {omniscient: boolean, subjectId: string | null, characterId?: string | null}, presentSubjectIds: ReadonlyArray<string>, location: string, situation: string}} options
   * @returns {Readonly<{text: string, tokens: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  function buildBellfordSlice({ state, viewer, presentSubjectIds, location, situation }) {
    const suite = CONCEALMENT_D1_SUITE;
    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: suite.ReplyReserve,
      charsPerToken: suite.CharsPerToken,
    });
    return StorySlice.build({
      state,
      viewer,
      scene: {
        location,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        sceneType: SceneType.Public,
        situation,
      },
      presentSubjectIds,
      budget,
    });
  }

  /**
   * @returns {{store: SqliteStore, campaign: object, frost: object, lysandra: object, taryn: object, bram: object, oren: object}}
   * @throws {Error}
   */
  function createBellfordParty() {
    const suite = CONCEALMENT_D1_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    store.updateSettings({
      models: {
        scribe: suite.ModelId,
        pedant: suite.ModelId,
      },
    });
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      premise: suite.Premise,
      sceneState: {
        sceneNumber: suite.One,
        location: suite.LocationRoad,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        situation: suite.SituationRoad,
      },
    });
    const frost = store.createCharacter(campaign.id, {
      slug: suite.FrostSlug,
      name: suite.FrostName,
      isPlayer: true,
      avatarToken: AvatarToken.Sage,
      avatarInitials: suite.InitialsFrost,
    });
    const lysandra = store.createCharacter(campaign.id, {
      slug: suite.LysandraSlug,
      name: suite.LysandraName,
      avatarToken: AvatarToken.Rose,
      avatarInitials: suite.InitialsLysandra,
    });
    const taryn = store.createCharacter(campaign.id, {
      slug: suite.TarynSlug,
      name: suite.TarynName,
      avatarToken: AvatarToken.Amber,
      avatarInitials: suite.InitialsTaryn,
    });
    const bram = store.createCharacter(campaign.id, {
      slug: suite.BramSlug,
      name: suite.BramName,
      avatarToken: AvatarToken.Slate,
      avatarInitials: suite.InitialsBram,
    });
    const oren = store.createCharacter(campaign.id, {
      slug: suite.OrenSlug,
      name: suite.OrenName,
      avatarToken: AvatarToken.Teal,
      avatarInitials: suite.InitialsOren,
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: frost.id,
      sceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lysandra.id, taryn.id],
      },
    });
    return {
      store,
      campaign: store.getCampaign(campaign.id),
      frost,
      lysandra,
      taryn,
      bram,
      oren,
    };
  }

  it('parses CONCEALED: in ScribeAnswer.Readers.CHANGES and rejects empty reason', () => {
    const suite = CONCEALMENT_D1_SUITE;
    const validParsed = ScribeAnswer.parse(`${suite.ConcealHeaderLine}\n${suite.ValidConcealLine}`);
    assert.equal(validParsed.refused.length, suite.Zero);
    assert.equal(validParsed.operations.length, suite.One);
    assert.deepEqual(validParsed.operations[suite.Zero], {
      type: ScribeAnswer.Type.Conceal,
      fact: suite.FactOneId,
      label: suite.LysandraName,
      category: suite.RoleCategory,
      target: null,
      text: suite.ConcealReason,
      position: suite.Four,
    });

    const invalidParsed = ScribeAnswer.parse(`${suite.ConcealHeaderLine}\n${suite.InvalidConcealEmptyReason}`);
    assert.equal(invalidParsed.operations.length, suite.Zero);
    assert.equal(invalidParsed.refused.length, suite.One);
    assert.equal(invalidParsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Shape);
  });

  it('runs the Lysandra crest scenario end-to-end across Scribe, ScribeKnowledge, StorySlice, Pedant, and subsequent TOLD', async () => {
    const suite = CONCEALMENT_D1_SUITE;
    const { store, campaign, frost, lysandra, taryn, bram, oren } = createBellfordParty();
    try {
      const roadScene = {
        ...campaign.sceneState,
        sceneNumber: suite.One,
        location: suite.LocationRoad,
        sceneType: SceneType.Public,
        presentIds: [frost.id, lysandra.id, taryn.id],
        remoteIds: [],
        situation: suite.SituationRoad,
      };
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnOneUser,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.TurnOneUser,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnOneAssistant,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id, taryn.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lysandra.id,
            speakerName: lysandra.name,
            text: suite.TurnOneAssistant,
          },
        ],
        nextSceneState: roadScene,
      });

      const scribeTurnOne = createFakeClient([suite.ScribeTurnOneReply], { store });
      const scribeServiceOne = new ScribeService({ store, client: scribeTurnOne.client });
      const afterTurnOne = await scribeServiceOne.updateMemory({ campaignId: campaign.id });
      assert.equal(afterTurnOne.updated, true);

      const frostRow = store.getCharacter(campaign.id, frost.id);
      const lysandraRow = store.getCharacter(campaign.id, lysandra.id);
      const tarynRow = store.getCharacter(campaign.id, taryn.id);
      const bramRow = store.getCharacter(campaign.id, bram.id);
      const orenRow = store.getCharacter(campaign.id, oren.id);

      const roleFactBefore = afterTurnOne.state.facts.find((fact) => fact.id === suite.FactOneId);
      assert.equal(roleFactBefore.hidden, false);
      assert.equal(ScribeKnowledge.knows(afterTurnOne.state, bramRow.scribeSubjectId, roleFactBefore), true);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnTwoUser,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.TurnTwoUser,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnTwoAssistant,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id, taryn.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lysandra.id,
            speakerName: lysandra.name,
            text: suite.TurnTwoAssistant,
          },
        ],
        nextSceneState: roadScene,
      });

      const scribeTurnTwo = createFakeClient([suite.ScribeTurnTwoReply], { store });
      const scribeServiceTwo = new ScribeService({ store, client: scribeTurnTwo.client });
      const afterConceal = await scribeServiceTwo.updateMemory({ campaignId: campaign.id });
      assert.equal(afterConceal.updated, true);
      assert.equal(afterConceal.refused.length, suite.Zero);

      const roleFactConcealed = afterConceal.state.facts.find((fact) => fact.id === suite.FactOneId);
      assert.equal(roleFactConcealed.hidden, true);
      assert.equal(ScribeKnowledge.knows(afterConceal.state, lysandraRow.scribeSubjectId, roleFactConcealed), true);
      assert.equal(ScribeKnowledge.knows(afterConceal.state, frostRow.scribeSubjectId, roleFactConcealed), true);
      assert.equal(ScribeKnowledge.knows(afterConceal.state, tarynRow.scribeSubjectId, roleFactConcealed), true);
      assert.equal(ScribeKnowledge.knows(afterConceal.state, bramRow.scribeSubjectId, roleFactConcealed), false);
      assert.equal(ScribeKnowledge.knows(afterConceal.state, orenRow.scribeSubjectId, roleFactConcealed), false);

      const gateSubjects = [
        frostRow.scribeSubjectId,
        lysandraRow.scribeSubjectId,
        tarynRow.scribeSubjectId,
        bramRow.scribeSubjectId,
      ];
      const narratorSlice = buildBellfordSlice({
        state: afterConceal.state,
        viewer: { omniscient: true, subjectId: null },
        presentSubjectIds: gateSubjects,
        location: suite.LocationBellford,
        situation: suite.SituationGate,
      });
      assert.equal(narratorSlice.text.includes(suite.NoblewomanText), false);

      const frostSlice = buildBellfordSlice({
        state: afterConceal.state,
        viewer: { omniscient: false, subjectId: frostRow.scribeSubjectId, characterId: frost.id },
        presentSubjectIds: gateSubjects,
        location: suite.LocationBellford,
        situation: suite.SituationGate,
      });
      assert.equal(frostSlice.text.includes(suite.NoblewomanText), true);

      const bramSlice = buildBellfordSlice({
        state: afterConceal.state,
        viewer: { omniscient: false, subjectId: bramRow.scribeSubjectId, characterId: bram.id },
        presentSubjectIds: gateSubjects,
        location: suite.LocationBellford,
        situation: suite.SituationGate,
      });
      assert.equal(bramSlice.text.includes(suite.NoblewomanText), false);

      const gateScene = {
        ...campaign.sceneState,
        sceneNumber: suite.Two,
        location: suite.LocationBellford,
        sceneType: SceneType.Public,
        presentIds: [frost.id, lysandra.id, taryn.id, bram.id],
        remoteIds: [],
        situation: suite.SituationGate,
      };
      const turnThreePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnThreeUser,
          sceneNumber: suite.Two,
          witnessIds: [frost.id, lysandra.id, taryn.id, bram.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.TurnThreeUser,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnThreeBramLeak,
          sceneNumber: suite.Two,
          witnessIds: [frost.id, lysandra.id, taryn.id, bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: bram.id,
            speakerName: bram.name,
            text: suite.TurnThreeBramLeak,
          },
        ],
        nextSceneState: gateScene,
      });

      let capturedPedantPrompt = suite.EmptyText;
      const pedantClientBundle = createFakeClient([
        (payload) => {
          capturedPedantPrompt = payload.messages[suite.One].content;
          return suite.PedantLeakReply;
        },
      ], { store });
      const pedantService = new PedantService({
        store,
        client: pedantClientBundle.client,
        scribeService: scribeServiceTwo,
      });
      const leakFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnThreePair.assistantTurn,
      });
      assert.match(capturedPedantPrompt, suite.BramUnknownPattern);
      assert.doesNotMatch(capturedPedantPrompt, suite.FrostUnknownPattern);
      assert.doesNotMatch(capturedPedantPrompt, suite.TarynUnknownPattern);
      assert.equal(leakFindings.length, suite.One);
      assert.equal(leakFindings[suite.Zero].kind, FindingKind.SecretLeak);
      assert.equal(leakFindings[suite.Zero].speakerCharacterId, bram.id);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnFourUser,
          sceneNumber: suite.Two,
          witnessIds: [frost.id, lysandra.id, taryn.id, bram.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.TurnFourUser,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnFourAssistant,
          sceneNumber: suite.Two,
          witnessIds: [frost.id, lysandra.id, taryn.id, bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: bram.id,
            speakerName: bram.name,
            text: suite.TurnFourAssistant,
          },
        ],
        nextSceneState: gateScene,
      });

      const scribeTurnFour = createFakeClient([suite.ScribeTurnFourReply], { store });
      const scribeServiceFour = new ScribeService({ store, client: scribeTurnFour.client });
      const afterTold = await scribeServiceFour.updateMemory({ campaignId: campaign.id });
      const roleFactRevealed = afterTold.state.facts.find((fact) => fact.id === suite.FactOneId);
      assert.equal(ScribeKnowledge.knows(afterTold.state, bramRow.scribeSubjectId, roleFactRevealed), true);
      assert.equal(ScribeKnowledge.knows(afterTold.state, frostRow.scribeSubjectId, roleFactRevealed), true);
      assert.equal(ScribeKnowledge.knows(afterTold.state, orenRow.scribeSubjectId, roleFactRevealed), false);
    } finally {
      store.close();
    }
  });

  it('preserves restricted audience across Refine/Change and respects chronological Widen, Conceal, ConcealFact, and Told precedence', () => {
    const suite = CONCEALMENT_D1_SUITE;
    const log = ScribeLogCore.create();
    const order = [suite.TurnCiteOne, suite.TurnCiteTwo, suite.TurnCiteThree, suite.TurnCiteFour];
    const messageList = [
      { id: suite.TurnCiteOne, position: suite.One, text: suite.TurnOneAssistant },
      { id: suite.TurnCiteTwo, position: suite.Two, text: suite.TurnTwoAssistant },
      { id: suite.TurnCiteThree, position: suite.Three, text: suite.TurnThreeBramLeak },
      { id: suite.TurnCiteFour, position: suite.Four, text: suite.TurnFourAssistant },
    ];
    let state = ScribeReplay.run(log, order);
    ScribeLogCore.append(
      log,
      state,
      [
        { type: ScribeAnswer.Type.Subject, label: suite.LysandraName, kind: ScribeCategory.SubjectKinds.Character },
        { type: ScribeAnswer.Type.Subject, label: suite.FrostName, kind: ScribeCategory.SubjectKinds.Character },
        { type: ScribeAnswer.Type.Subject, label: suite.BramName, kind: ScribeCategory.SubjectKinds.Character },
        { type: ScribeAnswer.Type.Subject, label: suite.OrenName, kind: ScribeCategory.SubjectKinds.Character },
        {
          type: ScribeAnswer.Type.Fact,
          label: suite.LysandraName,
          category: suite.RoleCategory,
          target: null,
          text: suite.NoblewomanText,
          position: suite.One,
          hidden: false,
        },
      ],
      { messages: [messageList[suite.Zero]], origin: ScribeLogCore.Origin.Story },
    );
    state = ScribeReplay.run(log, order);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: suite.FactOneId,
      to: ScribeLogCore.Settings.Everyone,
    });
    state = ScribeReplay.run(log, order);
    assert.equal(ScribeKnowledge.audience(state, state.facts[suite.Zero]), ScribeKnowledge.Everyone);

    ScribeLogCore.append(
      log,
      state,
      [
        {
          type: ScribeAnswer.Type.Conceal,
          fact: suite.FactOneId,
          label: suite.LysandraName,
          category: suite.RoleCategory,
          target: null,
          text: suite.ConcealReason,
          knowers: [suite.SubjectOneId, suite.SubjectTwoId],
          position: suite.Two,
        },
      ],
      { messages: [messageList[suite.One]], origin: ScribeLogCore.Origin.Story },
    );
    state = ScribeReplay.run(log, order);
    const concealedFact = state.facts.find((fact) => fact.id === suite.FactOneId);
    assert.equal(concealedFact.hidden, true);
    assert.equal(concealedFact.widened, null);
    assert.deepEqual([...ScribeKnowledge.audience(state, concealedFact)], [suite.SubjectOneId, suite.SubjectTwoId]);

    ScribeLogCore.append(
      log,
      state,
      [
        {
          type: ScribeAnswer.Type.Told,
          fact: suite.FactOneId,
          owner: suite.LysandraName,
          label: suite.BramName,
          position: suite.Three,
        },
      ],
      { messages: [messageList[suite.Two]], origin: ScribeLogCore.Origin.Story },
    );
    state = ScribeReplay.run(log, order);
    const afterToldFact = state.facts.find((fact) => fact.id === suite.FactOneId);
    assert.deepEqual(
      [...ScribeKnowledge.audience(state, afterToldFact)],
      [suite.SubjectOneId, suite.SubjectTwoId, suite.SubjectThreeId],
    );

    const refineLog = structuredClone(log);
    let refineState = ScribeReplay.run(refineLog, order);
    ScribeLogCore.append(
      refineLog,
      refineState,
      [
        {
          type: ScribeAnswer.Type.Refine,
          fact: suite.FactOneId,
          label: suite.LysandraName,
          category: suite.RoleCategory,
          target: null,
          text: suite.NoblewomanRefinedText,
          position: suite.Four,
        },
      ],
      { messages: [messageList[suite.Three]], origin: ScribeLogCore.Origin.Story },
    );
    refineState = ScribeReplay.run(refineLog, order);
    const refinedFact = refineState.facts.find((fact) => fact.id === suite.FactTwoId);
    assert.equal(refinedFact.hidden, true);
    assert.deepEqual(refinedFact.audience, [suite.SubjectOneId, suite.SubjectTwoId]);

    const changeLog = structuredClone(log);
    let changeState = ScribeReplay.run(changeLog, order);
    ScribeLogCore.append(
      changeLog,
      changeState,
      [
        {
          type: ScribeAnswer.Type.Change,
          fact: suite.FactOneId,
          label: suite.LysandraName,
          category: suite.RoleCategory,
          target: null,
          text: suite.NoblewomanChangedText,
          position: suite.Four,
        },
      ],
      { messages: [messageList[suite.Three]], origin: ScribeLogCore.Origin.Story },
    );
    changeState = ScribeReplay.run(changeLog, order);
    const changedFact = changeState.facts.find((fact) => fact.id === suite.FactTwoId);
    assert.equal(changedFact.hidden, true);
    assert.deepEqual(changedFact.audience, [suite.SubjectOneId, suite.SubjectTwoId]);
    assert.deepEqual(changedFact.told, [suite.SubjectThreeId]);
    assert.equal(ScribeKnowledge.knows(changeState, suite.SubjectThreeId, changedFact), true);
    assert.equal(ScribeKnowledge.knows(changeState, suite.SubjectFourId, changedFact), false);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: suite.FactOneId,
      to: ScribeLogCore.Settings.Everyone,
    });
    state = ScribeReplay.run(log, order);
    const widenedAfterConceal = state.facts.find((fact) => fact.id === suite.FactOneId);
    assert.equal(ScribeKnowledge.audience(state, widenedAfterConceal), ScribeKnowledge.Everyone);

    ScribeLogCore.append(
      log,
      state,
      [
        {
          type: ScribeAnswer.Type.Refine,
          fact: suite.FactOneId,
          label: suite.LysandraName,
          category: suite.RoleCategory,
          target: null,
          text: suite.NoblewomanRefinedText,
          position: suite.Four,
        },
      ],
      { messages: [messageList[suite.Three]], origin: ScribeLogCore.Origin.Story },
    );
    state = ScribeReplay.run(log, order);
    const widenedRefinedFact = state.facts.find((fact) => fact.id === suite.FactTwoId);
    assert.equal(widenedRefinedFact.widened, ScribeLogCore.Settings.Everyone);
    assert.equal(ScribeKnowledge.audience(state, widenedRefinedFact), ScribeKnowledge.Everyone);
    assert.equal(ScribeKnowledge.knows(state, suite.SubjectFourId, widenedRefinedFact), true);

    const exactWidenLog = structuredClone(refineLog);
    const exactWidenBefore = ScribeReplay.run(exactWidenLog, order);
    ScribeLogCore.rule(exactWidenLog, exactWidenBefore, {
      type: ScribeLogCore.Ruling.Widen,
      fact: suite.FactOneId,
      to: ScribeLogCore.Settings.Everyone,
      exact: true,
    });
    const exactWidenAfter = ScribeReplay.run(exactWidenLog, order);
    const exactRefinedFact = exactWidenAfter.facts.find((fact) => fact.id === suite.FactTwoId);
    assert.equal(exactRefinedFact.widened, null);
    assert.equal(ScribeKnowledge.knows(exactWidenAfter, suite.SubjectFourId, exactRefinedFact), false);
  });

  it('supports operator ScribeService.concealFact, detects audience changes in editExpected and describeChanges, and survives reload', () => {
    const suite = CONCEALMENT_D1_SUITE;
    const { store, campaign, frost, lysandra, taryn, bram } = createBellfordParty();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [frost, lysandra, taryn, bram]) {
        const synced = ScribeLogCore.syncCharacterSubject(log, state, {
          name: character.name,
          aliases: character.aliases,
        });
        store.updateCharacter(campaign.id, character.id, { scribeSubjectId: synced.subjectId });
        state = ScribeReplay.run(log, []);
      }
      const lysandraRow = store.getCharacter(campaign.id, lysandra.id);
      const frostRow = store.getCharacter(campaign.id, frost.id);
      const tarynRow = store.getCharacter(campaign.id, taryn.id);
      const bramRow = store.getCharacter(campaign.id, bram.id);

      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lysandraRow.scribeSubjectId,
        category: suite.RoleCategory,
        target: null,
        text: suite.NoblewomanText,
        hidden: false,
        cite: null,
        position: suite.Zero,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const scribeService = new ScribeService({ store });
      const beforeState = scribeService.loadState(campaign.id).state;
      const beforeFact = beforeState.facts.find((fact) => fact.id === suite.FactOneId);
      const expectedBefore = ScribeLogCore.editExpected(beforeFact);

      assert.throws(
        () => scribeService.concealFact({
          campaignId: campaign.id,
          factId: suite.FactOneId,
          knowerSubjectIds: [],
        }),
        RangeError,
      );
      assert.throws(
        () => scribeService.concealFact({
          campaignId: campaign.id,
          factId: suite.FactOneId,
          knowerSubjectIds: [suite.SubjectMissingId],
        }),
        RangeError,
      );

      const concealedResult = scribeService.concealFact({
        campaignId: campaign.id,
        factId: suite.FactOneId,
        knowerSubjectIds: [frostRow.scribeSubjectId],
      });
      assert.equal(concealedResult.factId, suite.FactOneId);
      assert.deepEqual(
        [...concealedResult.knowers],
        [lysandraRow.scribeSubjectId, frostRow.scribeSubjectId],
      );

      const reloaded = scribeService.loadState(campaign.id);
      const reloadedFact = reloaded.state.facts.find((fact) => fact.id === suite.FactOneId);
      assert.equal(reloadedFact.hidden, true);
      assert.equal(ScribeKnowledge.knows(reloaded.state, lysandraRow.scribeSubjectId, reloadedFact), true);
      assert.equal(ScribeKnowledge.knows(reloaded.state, frostRow.scribeSubjectId, reloadedFact), true);
      assert.equal(ScribeKnowledge.knows(reloaded.state, tarynRow.scribeSubjectId, reloadedFact), false);
      assert.equal(ScribeKnowledge.knows(reloaded.state, bramRow.scribeSubjectId, reloadedFact), false);

      const expectedAfter = ScribeLogCore.editExpected(reloadedFact);
      assert.notDeepEqual(expectedAfter.factAudience, expectedBefore.factAudience);

      const changeLines = scribeService.describeChanges(beforeState, reloaded.state);
      assert.equal(changeLines.some((line) => line.includes(suite.BecomesHiddenFragment)), true);
      assert.equal(changeLines.some((line) => line.includes(suite.WhoKnowsChangesFragment)), true);

      const secondConceal = scribeService.concealFact({
        campaignId: campaign.id,
        factId: suite.FactOneId,
        knowerSubjectIds: [frostRow.scribeSubjectId, tarynRow.scribeSubjectId],
      });
      const audienceOnlyDiff = scribeService.describeChanges(reloaded.state, secondConceal.state);
      assert.equal(audienceOnlyDiff.some((line) => line.includes(suite.WhoKnowsChangesFragment)), true);
    } finally {
      store.close();
    }
  });

  it('files features as visible, hiddenFeatures without audience when knownBy is empty, and hiddenFeatures with resolved audience when knownBy is populated', () => {
    const suite = CONCEALMENT_D1_SUITE;
    const { store, campaign, frost, lysandra, taryn } = createBellfordParty();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [frost, lysandra, taryn]) {
        const synced = ScribeLogCore.syncCharacterSubject(log, state, {
          name: character.name,
          aliases: character.aliases,
        });
        store.updateCharacter(campaign.id, character.id, { scribeSubjectId: synced.subjectId });
        state = ScribeReplay.run(log, []);
      }
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });

      const frostRow = store.getCharacter(campaign.id, frost.id);
      const lysandraRow = store.getCharacter(campaign.id, lysandra.id);
      const tarynRow = store.getCharacter(campaign.id, taryn.id);
      const scribeService = new ScribeService({ store });

      const emptyKnownBySteps = CardFiling.operations({
        state: scribeService.loadState(campaign.id).state,
        subjectId: lysandraRow.scribeSubjectId,
        before: CharacterCard.empty(),
        after: CharacterCard.fromObject({
          features: suite.VisibleFeatureText,
          hiddenFeatures: suite.HiddenFeatureText,
        }),
        hiddenFeaturesAudience: [],
      });
      const visibleStep = emptyKnownBySteps.find((step) => step.field === CharacterCard.Field.Features);
      const hiddenStep = emptyKnownBySteps.find((step) => step.field === CharacterCard.Field.HiddenFeatures);
      assert.equal(visibleStep.operation.hidden, false);
      assert.equal(hiddenStep.operation.hidden, true);
      assert.equal(Object.hasOwn(hiddenStep.operation, suite.AudienceKey), false);

      const firstFiled = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: lysandraRow.scribeSubjectId,
        before: CharacterCard.empty(),
        after: CharacterCard.fromObject({
          features: suite.VisibleFeatureText,
          hiddenFeatures: suite.HiddenFeatureText,
        }),
      });
      const afterFirstState = scribeService.loadState(campaign.id).state;
      const visibleFact = afterFirstState.facts.find((fact) => fact.id === firstFiled.filedFactIds.features);
      const hiddenFactOnlyOwner = afterFirstState.facts.find((fact) => fact.id === firstFiled.filedFactIds.hiddenFeatures);
      assert.equal(visibleFact.hidden, false);
      assert.equal(ScribeKnowledge.knows(afterFirstState, tarynRow.scribeSubjectId, visibleFact), true);
      assert.equal(hiddenFactOnlyOwner.hidden, true);
      assert.equal(Object.hasOwn(hiddenFactOnlyOwner, suite.AudienceKey), false);
      assert.equal(ScribeKnowledge.knows(afterFirstState, lysandraRow.scribeSubjectId, hiddenFactOnlyOwner), true);
      assert.equal(ScribeKnowledge.knows(afterFirstState, frostRow.scribeSubjectId, hiddenFactOnlyOwner), false);
      assert.equal(ScribeKnowledge.knows(afterFirstState, tarynRow.scribeSubjectId, hiddenFactOnlyOwner), false);

      const secondFiled = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: lysandraRow.scribeSubjectId,
        before: firstFiled,
        after: CharacterCard.fromObject({
          ...firstFiled.toObject(),
          hiddenFeaturesKnownBy: [frost.id],
        }),
      });
      const afterSecondState = scribeService.loadState(campaign.id).state;
      const hiddenFactShared = afterSecondState.facts.find((fact) => fact.id === secondFiled.filedFactIds.hiddenFeatures);
      assert.equal(hiddenFactShared.hidden, true);
      assert.deepEqual(hiddenFactShared.audience, [lysandraRow.scribeSubjectId, frostRow.scribeSubjectId]);
      assert.equal(ScribeKnowledge.knows(afterSecondState, frostRow.scribeSubjectId, hiddenFactShared), true);
      assert.equal(ScribeKnowledge.knows(afterSecondState, tarynRow.scribeSubjectId, hiddenFactShared), false);

      const thirdFiled = scribeService.fileCardAppearance({
        campaignId: campaign.id,
        subjectId: lysandraRow.scribeSubjectId,
        before: secondFiled,
        after: CharacterCard.fromObject({
          ...secondFiled.toObject(),
          hiddenFeatures: suite.UpdatedHiddenFeatureText,
          hiddenFeaturesKnownBy: [frost.id],
        }),
      });
      const afterThirdState = scribeService.loadState(campaign.id).state;
      const updatedHiddenFact = afterThirdState.facts.find((fact) => fact.id === thirdFiled.filedFactIds.hiddenFeatures);
      assert.equal(updatedHiddenFact.text, suite.UpdatedHiddenFeatureText);
      assert.deepEqual(updatedHiddenFact.audience, [lysandraRow.scribeSubjectId, frostRow.scribeSubjectId]);
      assert.deepEqual(
        scribeService.bookAppearance({ state: afterThirdState, subjectId: lysandraRow.scribeSubjectId }),
        {
          features: suite.VisibleFeatureText,
          hiddenFeatures: suite.UpdatedHiddenFeatureText,
        },
      );
    } finally {
      store.close();
    }
  });
});

const TASK_D2_PEDANT_SCRIBE_SUITE = Object.freeze({
  SuiteName: 'Task D2: Pedant DOES NOT KNOW scoping, 5500 headroom cap, and Scribe 6500/8000 logic budget',
  TestPedantScopingAndHeadroom: 'excludes absent unmentioned NPC hidden facts (Tralliska the Gray) from DOES NOT KNOW while keeping present subject hidden facts and passing maxReasoningHeadroom 4000',
  TestScribeLogicCaps: 'caps ScribeService updateMemory, tellPreview, and FormatRepair at maxTokens 6500 and maxReasoningHeadroom 8000 even when replyReserve is 10500',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  ProseReplyReserve: 10500,
  ExpectedScribeMaxTokens: 6500,
  ExpectedScribeHeadroom: 8000,
  ExpectedScribeLowTotal: 10500,
  ExpectedPedantMaxTokens: 1500,
  ExpectedPedantHeadroom: 4000,
  ExpectedPedantLowTotal: 5500,
  TralliskaSlug: 'tralliska',
  TralliskaSubjectId: 'S36',
  TralliskaName: 'Tralliska the Gray',
  TralliskaCategory: 'secret',
  TralliskaSecretText: 'secretly keeps a phoenix egg under the hearthstone',
  RowanCategory: 'secret',
  RowanSecretText: 'carries a forged border warrant inside his boot',
  PlayerLine: 'Rowan adjusts his cloak by the hearth.',
  MaraLine: 'Mara warms her palms near the fire without saying a word.',
  PedantNoneReply: '(none)',
  FinishStop: 'stop',
  ScribeGarbageReply: 'not valid pipe blocks at all',
  ScribeFactReply: '=== FACTS\nRowan | trait | speaks softly in taverns | #1',
  TellInstruction: 'Record that Mara keeps a spare flint in her cuff.',
  TellReply: '=== FACTS\nMara | belonging | spare flint in her cuff | #1',
  LowSampling: Object.freeze({
    temperature: 0.2,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.Low,
  }),
});

describe(TASK_D2_PEDANT_SCRIBE_SUITE.SuiteName, () => {
  it(TASK_D2_PEDANT_SCRIBE_SUITE.TestPedantScopingAndHeadroom, async () => {
    const suite = TASK_D2_PEDANT_SCRIBE_SUITE;
    const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.ProseReplyReserve });
    try {
      const tralliska = store.createCharacter(campaign.id, {
        slug: suite.TralliskaSlug,
        scribeSubjectId: suite.TralliskaSubjectId,
        name: suite.TralliskaName,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const characterEntry of [rowan, mara, tralliska]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: characterEntry.scribeSubjectId,
          name: characterEntry.name,
          aliases: [],
          kind: ScribeCategory.SubjectKinds.Character,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: rowan.scribeSubjectId,
        category: suite.RowanCategory,
        target: null,
        text: suite.RowanSecretText,
        hidden: true,
        cite: null,
        position: suite.Zero,
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: tralliska.scribeSubjectId,
        category: suite.TralliskaCategory,
        target: null,
        text: suite.TralliskaSecretText,
        hidden: true,
        cite: null,
        position: suite.Zero,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: suite.Zero,
        dirty: false,
      });
      store.updateCampaign(campaign.id, {
        sampling: {
          pedant: suite.LowSampling,
        },
      });
      const inserted = store.importTurns(campaign.id, [
        {
          role: TurnRole.User,
          mode: TurnMode.Normal,
          rawText: suite.PlayerLine,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Player,
            characterId: rowan.id,
            speakerName: rowan.name,
            text: suite.PlayerLine,
            witnessIds: [rowan.id, mara.id],
          }],
        },
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Normal,
          rawText: suite.MaraLine,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: campaign.sceneState,
          sceneStateAfter: campaign.sceneState,
          beats: [{
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.MaraLine,
            witnessIds: [rowan.id, mara.id],
          }],
        },
      ]);

      const scribeService = new ScribeService({ store });
      const loadedState = scribeService.loadState(campaign.id).state;
      const tralliskaFact = loadedState.facts.find((fact) => fact.text === suite.TralliskaSecretText);
      const rowanFact = loadedState.facts.find((fact) => fact.text === suite.RowanSecretText);
      const { client, calls } = createFakeClient([suite.PedantNoneReply], { store });
      const pedantService = new PedantService({ store, client, scribeService });
      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: store.getTurn(campaign.id, inserted[suite.One].id),
      });

      assert.equal(calls.length, suite.One);
      assert.equal(PedantService.Settings.MaxOutputTokens, suite.ExpectedPedantMaxTokens);
      assert.equal(PedantService.Settings.MaxReasoningHeadroom, suite.ExpectedPedantHeadroom);
      assert.equal(calls[suite.Zero].max_tokens, suite.ExpectedPedantLowTotal);

      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      /**
       * @param {string} startHeading
       * @param {string} endHeading
       * @returns {string}
       */
      const sliceSection = (startHeading, endHeading) => {
        const startIndex = userPrompt.indexOf(startHeading);
        const endIndex = userPrompt.indexOf(endHeading, startIndex);
        return userPrompt.slice(startIndex, endIndex);
      };
      const rosterSection = sliceSection(
        PedantService.Settings.Heading.Roster,
        PedantService.Settings.Heading.Ledger,
      );
      const ledgerSection = sliceSection(
        PedantService.Settings.Heading.Ledger,
        PedantService.Settings.Heading.Unknown,
      );
      const unknownSection = sliceSection(
        PedantService.Settings.Heading.Unknown,
        PedantService.Settings.Heading.Since,
      );

      assert.equal(rosterSection.includes(suite.TralliskaName), false);
      assert.equal(ledgerSection.includes(suite.TralliskaSecretText), false);
      assert.equal(unknownSection.includes(tralliskaFact.id), false);
      assert.equal(ledgerSection.includes(suite.RowanSecretText), true);
      assert.equal(unknownSection.includes(rowanFact.id), true);
    } finally {
      store.close();
    }
  });

  it(TASK_D2_PEDANT_SCRIBE_SUITE.TestScribeLogicCaps, async () => {
    const suite = TASK_D2_PEDANT_SCRIBE_SUITE;
    const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.ProseReplyReserve });
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      store.updateCampaign(campaign.id, {
        sampling: {
          scribe: suite.LowSampling,
        },
      });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.Two,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });

      const recordedArgs = [];
      const replies = [suite.ScribeGarbageReply, suite.ScribeFactReply, suite.TellReply];
      let replyCursor = suite.Zero;
      const spyClient = {
        /**
         * @param {object} requestArgs
         * @returns {Promise<object>}
         */
        async complete(requestArgs) {
          recordedArgs.push(requestArgs);
          const text = replies[replyCursor];
          replyCursor += suite.One;
          return {
            text,
            refusal: null,
            refused: false,
            finishReason: suite.FinishStop,
            usage: { promptTokens: suite.One, completionTokens: suite.One, costUsd: null },
            truncated: false,
            spendId: null,
          };
        },
      };

      const scribeService = new ScribeService({ store, client: spyClient });
      await scribeService.updateMemory({ campaignId: campaign.id });
      await scribeService.tellPreview({ campaignId: campaign.id, instruction: suite.TellInstruction });

      assert.equal(recordedArgs.length, suite.Three);
      for (const callArg of recordedArgs) {
        assert.equal(callArg.maxTokens, suite.ExpectedScribeMaxTokens);
        assert.equal(callArg.maxReasoningHeadroom, suite.ExpectedScribeHeadroom);
      }

      const realWorld = createBudgetCampaign({ replyReserve: suite.ProseReplyReserve });
      try {
        seedSubjects({ store: realWorld.store, campaign: realWorld.campaign, characters: [realWorld.rowan, realWorld.mara] });
        realWorld.store.updateCampaign(realWorld.campaign.id, {
          sampling: {
            scribe: suite.LowSampling,
          },
        });
        importTurnRun({
          store: realWorld.store,
          campaign: realWorld.campaign,
          rowan: realWorld.rowan,
          mara: realWorld.mara,
          firstNumber: suite.One,
          count: suite.Two,
          bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
        });
        const realFake = createFakeClient([suite.ScribeFactReply], { store: realWorld.store });
        await new ScribeService({ store: realWorld.store, client: realFake.client }).updateMemory({
          campaignId: realWorld.campaign.id,
        });
        assert.equal(realFake.calls.length, suite.One);
        assert.equal(realFake.calls[suite.Zero].max_tokens, suite.ExpectedScribeLowTotal);
      } finally {
        realWorld.store.close();
      }
    } finally {
      store.close();
    }
  });
});

const RP33_TASK1_CITATION_SUITE = Object.freeze({
  SuiteName: 'RP #33 Task 1: Parenthesized and glued trailing citation tolerance in ScribeAnswer',
  TestCitationForms: 'accepts valid parenthesized citations and rejects nested or invalid parenthesized wrappers',
  TestAllSixBlocks: 'parses piped and glued parenthesized citations across all six citation-ending blocks in parse() and parseStory()',
  TestFactsHiddenPermutations: 'parses all FACTS hidden permutations and multi-pipe statements consistently',
  TestParseStorySourceCitation: 'preserves sourceCitation in parseStory() for glued, hidden, bold-hidden, span, and bulleted multi-citations',
  TestRejectionAndNonSplittingGuards: 'preserves non-splitting guards, fixed-arity Citation errors, bare-hash Shape errors, and header quarantines',
  TestTurn67Replay: 'files Turn #67 reply with glued (#67) FACTS and THREADS in a single ScribeService.updateMemory() call without repair',
  Zero: 0,
  One: 1,
  Two: 2,
  PositionTwenty: 20,
  PositionSixtySeven: 67,
  TurnCountSixtySeven: 67,
  TurnCountSixtyFive: 65,
  BodyChars: 48,
  ValidCitations: Object.freeze([
    Object.freeze({ raw: '(#67)', first: 67, last: 67, count: 1 }),
    Object.freeze({ raw: '(#66, #67)', first: 66, last: 66, count: 2 }),
    Object.freeze({ raw: '(#66-#67)', first: 66, last: 67, count: 1 }),
    Object.freeze({ raw: '(#66 and #67)', first: 66, last: 66, count: 2 }),
    Object.freeze({ raw: '(#66), (#67)', first: 66, last: 66, count: 2 }),
  ]),
  InvalidCitations: Object.freeze([
    '([#67])',
    '((#67))',
    '[[#67]]',
    '(owner)',
    '(none)',
    '(from #67)',
    '(#0)',
    '(#67-#65)',
  ]),
  NamesPipedRow: '=== NAMES\nWatchman | Rowan | (#67)',
  NamesGluedRow: '=== NAMES\nWatchman | Rowan (#67)',
  FactsPipedRow: '=== FACTS\nRowan | trait | steady under fire | (#67)',
  FactsGluedRow: '=== FACTS\nRowan | trait | steady under fire (#67)',
  ChangesReplaceGluedRow: '=== CHANGES\nF12 | Rowan | trait | wears a storm cloak (#67)',
  ChangesFullerGluedRow: '=== CHANGES\nF12 | Rowan | trait | FULLER: wears a storm cloak lined with wolfskin (#67)',
  ChangesConcealGluedRow: '=== CHANGES\nF12 | Rowan | trait | CONCEALED: burned his badge in private (#67)',
  ChangesEndedReasonGluedRow: '=== CHANGES\nF12 | Rowan | trait | ENDED: swore off watch duty (#67)',
  ChangesEndedReasonlessGluedRow: '=== CHANGES\nF12 | Rowan | trait | ENDED (#67)',
  ToldPipedRow: '=== TOLD\nF12 | Rowan | Mara | (#67)',
  ToldGluedRow: '=== TOLD\nF12 | Rowan | Mara (#67)',
  ThreadsOpenGluedRow: '=== THREADS\nOPEN | Why did the harbor beacon go dark? (#67)',
  ThreadsCloseHowGluedRow: '=== THREADS\nCLOSE T3 | Rowan relit the lantern (#67)',
  ThreadsCloseUnpipedRow: '=== THREADS\nCLOSE T3 (#67)',
  QuestionsPipedRow: '=== QUESTIONS\nWho broke the seal? | (#67)',
  QuestionsGluedPipedRow: '=== QUESTIONS\nPart one | who broke the seal? (#67)',
  QuestionsUnpipedRow: '=== QUESTIONS\nWho broke the seal? (#67)',
  HiddenPermutations: Object.freeze([
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key | hidden | (#20)',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key | (#20) | hidden',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key | hidden (#20)',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key (#20) | hidden',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key (#20) | **hidden**',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | hides a key (#20) hidden',
      text: 'hides a key',
      position: 20,
      hidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | belonging | part A | part B (#67)',
      text: 'part A | part B',
      position: 67,
      hidden: false,
    }),
  ]),
  SourceCitationCases: Object.freeze([
    Object.freeze({
      input: '=== FACTS\nRowan | trait | holds the line (#66, #67)',
      expectedSourceCitation: '(#66, #67)',
      expectedPosition: 66,
      expectedHidden: false,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | trait | holds the line (#66-#67)',
      expectedSourceCitation: '(#66-#67)',
      expectedPosition: 66,
      expectedHidden: false,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | trait | holds the line (#66, #67) hidden',
      expectedSourceCitation: '(#66, #67)',
      expectedPosition: 66,
      expectedHidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\nRowan | trait | holds the line (#66, #67) | **hidden**',
      expectedSourceCitation: '(#66, #67)',
      expectedPosition: 66,
      expectedHidden: true,
    }),
    Object.freeze({
      input: '=== FACTS\n- Rowan | trait | holds the line (#66, #67)',
      expectedSourceCitation: '(#66, #67)',
      expectedPosition: 66,
      expectedHidden: false,
    }),
  ]),
  ExistingPipedRow: '=== FACTS\nRowan | background | recalls duel (#10) | #67',
  ExistingPipedHiddenRow: '=== FACTS\nRowan | background | recalls duel (#10) | #67 | hidden',
  RecallsDuelText: 'recalls duel (#10)',
  DaggerHiddenWordRow: '=== FACTS\nRowan | belonging | keeps a dagger hidden (#20)',
  DaggerHiddenWordText: 'keeps a dagger hidden',
  ShapeInvalidRows: Object.freeze([
    '=== FACTS\nRowan | trait | hidden',
    '=== FACTS\nRowan | trait | hidden (#20)',
    '=== FACTS\nRowan | trait | stubborn #67',
    '=== FACTS\nFACTS Rowan | hair | black (#67)',
    '=== THREADS\nOPEN something (#67)',
  ]),
  FixedArityBadCitationRows: Object.freeze([
    '=== NAMES\nWatchman | Rowan | (#0)',
    '=== TOLD\nF12 | Rowan | Mara | (#0)',
    '=== FACTS\nRowan | trait | stubborn | ([#67])',
    '=== FACTS\nRowan | trait | stubborn | ((#67))',
    '=== FACTS\nRowan | trait | stubborn | (owner)',
  ]),
  AliasName: 'Watchman',
  RowanLabel: 'Rowan',
  MaraLabel: 'Mara',
  TraitCategory: 'trait',
  FactId: 'F12',
  ThreadId: 'T3',
  EmptyText: '',
  SteadyText: 'steady under fire',
  ReplaceChangeText: 'wears a storm cloak',
  FullerChangeText: 'wears a storm cloak lined with wolfskin',
  ConcealChangeText: 'burned his badge in private',
  EndedReasonText: 'swore off watch duty',
  ThreadOpenText: 'Why did the harbor beacon go dark?',
  ThreadCloseHowText: 'Rowan relit the lantern',
  QuestionPlainText: 'Who broke the seal?',
  QuestionMultiPipeText: 'Part one | who broke the seal?',
  Turn67FactOneText: 'draws a circular containment glyph across the oak table with silver chalk',
  Turn67FactTwoText: 'refuses to unlock the cellar vault until the dusk patrol passes',
  Turn67ThreadText: 'Mara demands why the cellar ward hums whenever the tide turns',
  Turn67Reply: [
    '=== SUBJECTS',
    '(none)',
    '',
    '=== FACTS',
    'Rowan | ability | draws a circular containment glyph across the oak table with silver chalk (#67)',
    'Mara | trait | refuses to unlock the cellar vault until the dusk patrol passes (#67)',
    '',
    '=== THREADS',
    'OPEN | Mara demands why the cellar ward hums whenever the tide turns (#67)',
  ].join('\n'),
});

describe(RP33_TASK1_CITATION_SUITE.SuiteName, () => {
  it(RP33_TASK1_CITATION_SUITE.TestCitationForms, () => {
    const suite = RP33_TASK1_CITATION_SUITE;
    for (const validCase of suite.ValidCitations) {
      assert.deepEqual(ScribeAnswer.citation(validCase.raw), {
        first: validCase.first,
        last: validCase.last,
        count: validCase.count,
      });
    }
    for (const invalidRaw of suite.InvalidCitations) {
      assert.equal(ScribeAnswer.citation(invalidRaw), null);
    }
  });

  it(RP33_TASK1_CITATION_SUITE.TestAllSixBlocks, () => {
    const suite = RP33_TASK1_CITATION_SUITE;
    const parityCases = [
      Object.freeze({
        input: suite.NamesPipedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Alias,
          name: suite.AliasName,
          label: suite.RowanLabel,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.NamesGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Alias,
          name: suite.AliasName,
          label: suite.RowanLabel,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.FactsPipedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.SteadyText,
          position: suite.PositionSixtySeven,
          hidden: false,
          scope: ScribeAnswer.Scope.Public,
          domains: Object.freeze([]),
        }),
      }),
      Object.freeze({
        input: suite.FactsGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Fact,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.SteadyText,
          position: suite.PositionSixtySeven,
          hidden: false,
          scope: ScribeAnswer.Scope.Public,
          domains: Object.freeze([]),
        }),
      }),
      Object.freeze({
        input: suite.ChangesReplaceGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Change,
          fact: suite.FactId,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.ReplaceChangeText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ChangesFullerGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Refine,
          fact: suite.FactId,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.FullerChangeText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ChangesConcealGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Conceal,
          fact: suite.FactId,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          text: suite.ConcealChangeText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ChangesEndedReasonGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.End,
          fact: suite.FactId,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          reason: suite.EndedReasonText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ChangesEndedReasonlessGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.End,
          fact: suite.FactId,
          label: suite.RowanLabel,
          category: suite.TraitCategory,
          target: null,
          reason: suite.EmptyText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ToldPipedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Told,
          fact: suite.FactId,
          owner: suite.RowanLabel,
          label: suite.MaraLabel,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ToldGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.Told,
          fact: suite.FactId,
          owner: suite.RowanLabel,
          label: suite.MaraLabel,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ThreadsOpenGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.ThreadOpen,
          text: suite.ThreadOpenText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ThreadsCloseHowGluedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.ThreadClose,
          thread: suite.ThreadId,
          how: suite.ThreadCloseHowText,
          position: suite.PositionSixtySeven,
        }),
      }),
      Object.freeze({
        input: suite.ThreadsCloseUnpipedRow,
        expected: Object.freeze({
          type: ScribeAnswer.Type.ThreadClose,
          thread: suite.ThreadId,
          how: suite.EmptyText,
          position: suite.PositionSixtySeven,
        }),
      }),
    ];

    for (const parityCase of parityCases) {
      const parsed = ScribeAnswer.parse(parityCase.input);
      const story = ScribeAnswer.parseStory(parityCase.input);
      assert.equal(parsed.refused.length, suite.Zero);
      assert.equal(parsed.operations.length, suite.One);
      assert.deepEqual(parsed.operations[suite.Zero], parityCase.expected);
      assert.equal(story.refused.length, suite.Zero);
      assert.equal(story.rows.size, suite.One);
      assert.deepEqual([...story.rows.values()][suite.Zero], parityCase.expected);
    }

    const questionCases = [
      Object.freeze({ input: suite.QuestionsPipedRow, expectedText: suite.QuestionPlainText }),
      Object.freeze({ input: suite.QuestionsGluedPipedRow, expectedText: suite.QuestionMultiPipeText }),
      Object.freeze({ input: suite.QuestionsUnpipedRow, expectedText: suite.QuestionPlainText }),
    ];
    for (const questionCase of questionCases) {
      const parsed = ScribeAnswer.parse(questionCase.input);
      const story = ScribeAnswer.parseStory(questionCase.input);
      assert.equal(parsed.refused.length, suite.Zero);
      assert.equal(parsed.operations.length, suite.One);
      assert.deepEqual(parsed.operations[suite.Zero], {
        type: ScribeAnswer.Type.Question,
        text: questionCase.expectedText,
        position: suite.PositionSixtySeven,
      });
      assert.equal(story.rows.size, suite.Zero);
      assert.equal(story.refused.length, suite.Zero);
    }
  });

  it(RP33_TASK1_CITATION_SUITE.TestFactsHiddenPermutations, () => {
    const suite = RP33_TASK1_CITATION_SUITE;
    for (const perm of suite.HiddenPermutations) {
      const parsed = ScribeAnswer.parse(perm.input);
      const story = ScribeAnswer.parseStory(perm.input);
      assert.equal(parsed.refused.length, suite.Zero);
      assert.equal(parsed.operations.length, suite.One);
      assert.equal(parsed.operations[suite.Zero].text, perm.text);
      assert.equal(parsed.operations[suite.Zero].position, perm.position);
      assert.equal(parsed.operations[suite.Zero].hidden, perm.hidden);
      assert.equal(story.refused.length, suite.Zero);
      assert.equal(story.rows.size, suite.One);
      const storyOp = [...story.rows.values()][suite.Zero];
      assert.equal(storyOp.text, perm.text);
      assert.equal(storyOp.position, perm.position);
      assert.equal(storyOp.hidden, perm.hidden);
    }
  });

  it(RP33_TASK1_CITATION_SUITE.TestParseStorySourceCitation, () => {
    const suite = RP33_TASK1_CITATION_SUITE;
    for (const citationCase of suite.SourceCitationCases) {
      const story = ScribeAnswer.parseStory(citationCase.input);
      assert.equal(story.refused.length, suite.Zero);
      assert.equal(story.rows.size, suite.One);
      const storyOp = [...story.rows.values()][suite.Zero];
      assert.equal(storyOp.position, citationCase.expectedPosition);
      assert.equal(storyOp.hidden, citationCase.expectedHidden);
      assert.equal(storyOp.sourceCitation, citationCase.expectedSourceCitation);
    }
  });

  it(RP33_TASK1_CITATION_SUITE.TestRejectionAndNonSplittingGuards, () => {
    const suite = RP33_TASK1_CITATION_SUITE;

    for (const [existingInput, expectedHidden] of [
      [suite.ExistingPipedRow, false],
      [suite.ExistingPipedHiddenRow, true],
    ]) {
      const parsed = ScribeAnswer.parse(existingInput);
      const story = ScribeAnswer.parseStory(existingInput);
      assert.equal(parsed.refused.length, suite.Zero);
      assert.equal(parsed.operations[suite.Zero].text, suite.RecallsDuelText);
      assert.equal(parsed.operations[suite.Zero].position, suite.PositionSixtySeven);
      assert.equal(parsed.operations[suite.Zero].hidden, expectedHidden);
      assert.equal(story.refused.length, suite.Zero);
      assert.equal([...story.rows.values()][suite.Zero].text, suite.RecallsDuelText);
      assert.equal([...story.rows.values()][suite.Zero].hidden, expectedHidden);
    }

    const daggerParsed = ScribeAnswer.parse(suite.DaggerHiddenWordRow);
    const daggerStory = ScribeAnswer.parseStory(suite.DaggerHiddenWordRow);
    assert.equal(daggerParsed.refused.length, suite.Zero);
    assert.equal(daggerParsed.operations[suite.Zero].text, suite.DaggerHiddenWordText);
    assert.equal(daggerParsed.operations[suite.Zero].position, suite.PositionTwenty);
    assert.equal(daggerParsed.operations[suite.Zero].hidden, false);
    assert.equal(daggerStory.refused.length, suite.Zero);
    assert.equal([...daggerStory.rows.values()][suite.Zero].text, suite.DaggerHiddenWordText);
    assert.equal([...daggerStory.rows.values()][suite.Zero].hidden, false);

    for (const badShapeInput of suite.ShapeInvalidRows) {
      const parsed = ScribeAnswer.parse(badShapeInput);
      const story = ScribeAnswer.parseStory(badShapeInput);
      assert.equal(parsed.operations.length, suite.Zero);
      assert.equal(parsed.refused.length, suite.One);
      assert.equal(parsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Shape);
      assert.equal(story.rows.size, suite.Zero);
      assert.equal(story.refused.length, suite.One);
      assert.equal(story.refused[suite.Zero].reason, ScribeAnswer.Reason.Shape);
    }

    for (const badCitationInput of suite.FixedArityBadCitationRows) {
      const parsed = ScribeAnswer.parse(badCitationInput);
      const story = ScribeAnswer.parseStory(badCitationInput);
      assert.equal(parsed.operations.length, suite.Zero);
      assert.equal(parsed.refused.length, suite.One);
      assert.equal(parsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Citation);
      assert.equal(story.rows.size, suite.Zero);
      assert.equal(story.refused.length, suite.One);
      assert.equal(story.refused[suite.Zero].reason, ScribeAnswer.Reason.Citation);
    }
  });

  it(RP33_TASK1_CITATION_SUITE.TestTurn67Replay, async () => {
    const suite = RP33_TASK1_CITATION_SUITE;
    const { store, campaign, rowan, mara, vesper, corin } = createBudgetCampaign();
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara, vesper, corin] });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.TurnCountSixtySeven,
        bodyCharsFor: uniformBody(suite.BodyChars),
      });
      const readSeqs = Array.from(
        { length: suite.TurnCountSixtyFive },
        (unusedSlot, index) => index + suite.One,
      );
      markRead({ store, campaignId: campaign.id, seqs: readSeqs });

      const { client, calls } = createFakeClient([suite.Turn67Reply], { store });
      const result = await new ScribeService({ store, client }).updateMemory({ campaignId: campaign.id });

      assert.equal(calls.length, suite.One);
      assert.equal(result.updated, true);
      assert.equal(result.state.facts.length, suite.Two);
      assert.equal(
        result.state.facts.some(
          (fact) => fact.text === suite.Turn67FactOneText && fact.position === suite.PositionSixtySeven,
        ),
        true,
      );
      assert.equal(
        result.state.facts.some(
          (fact) => fact.text === suite.Turn67FactTwoText && fact.position === suite.PositionSixtySeven,
        ),
        true,
      );
      assert.equal(result.state.threads.length, suite.One);
      assert.equal(result.state.threads[suite.Zero].text, suite.Turn67ThreadText);
      assert.equal(result.state.threads[suite.Zero].position, suite.PositionSixtySeven);
    } finally {
      store.close();
    }
  });
});

const RP33_TASK2_REPAIR_FEEDBACK_SUITE = Object.freeze({
  SuiteName: 'RP #33 Task 2: ScribeRepairFeedback & ScribeService diagnostic repair wiring',
  TestValidation: 'validates options, baseLines, refused entries, systemPrompt, originalUserPrompt, and budget before early return',
  TestOrderingAndEmpty: 'returns frozen baseLines copy on empty refused, deduplicates and orders hints across overflow rows, and tolerates unknown reasons',
  TestCapAndTruncation: 'caps diagnostic bullets at MaxRejectedRows with overflow count and truncates lines with surrogate-pair safety',
  TestSelectBudgetFallback: 'selects diagnostic lines when budget fits or is unlimited and falls back to baseLines on diagnostic overflow',
  TestScribeServiceRepairAndBudget: 'ScribeService sends rejected-row diagnostics on malformed rows and falls back to baseLines under tight budget',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Eight: 8,
  Ten: 10,
  BodyChars: 40,
  MaxLineChars: 180,
  BoundaryAsciiLeadCount: 176,
  BoundaryExactCount: 180,
  BoundaryOverflowCount: 181,
  TightTokenBudget: 45,
  SampleBaseLine: 'Follow exact pipe-delimited block format.',
  SecondBaseLine: 'Never emit prose.',
  WhitespaceOnlyLine: '   \t ',
  EmptyText: '',
  FillChar: 'a',
  SurrogatePair: '\uD835\uDC00',
  TailSnippet: 'tail',
  UnknownKeyValue: 'unexpected',
  NonStringValue: 42,
  NegativeLimit: -1,
  FloatLimit: 12.5,
  FakeSystemPrompt: 'SYSTEM',
  FakeUserPrompt: 'USER',
  BlockFacts: 'FACTS',
  BlockNames: 'NAMES',
  BlockChanges: 'CHANGES',
  UnknownReason: 'CustomUnknownReason',
  PaddedFactsBlock: '  FACTS  ',
  PaddedCitationReason: '  Citation  ',
  SampleLine: 'Rowan | mood | restless | #1',
  CollapseRawLine: '  Rowan\t|\r\nmood   | restless\n\t| #1  ',
  CollapseExpectedLine: 'Rowan | mood   | restless | #1',
  LoneLeadSurrogatePattern: /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/u,
  OverflowSummaryExpected: '- ...and 2 more rejected row(s).',
  MalformedCategoryRow: 'Rowan |  | restless | #1',
  MalformedCitationRow: 'Mara | trait | sharp-eyed | #0',
  FactCategoryDiagnosticPrefix: '- [FACTS] Category: ',
  FactCitationDiagnosticPrefix: '- [FACTS] Citation: ',
  MalformedScribeReply: [
    '=== FACTS',
    'Rowan |  | restless | #1',
    'Mara | trait | sharp-eyed | #0',
  ].join('\n'),
  LongMalformedFactsReply: [
    '=== FACTS',
    'Rowan |  | restless along the wet harbor watchtower stairs while keeping watch over the locked contraband ledger | #1',
    'Mara |  | guarded beside the lantern post while checking the northern pier manifest for missing signatures | #1',
    'Vesper | trait | attentive | #0',
  ].join('\n'),
});

describe(RP33_TASK2_REPAIR_FEEDBACK_SUITE.SuiteName, () => {
  it(RP33_TASK2_REPAIR_FEEDBACK_SUITE.TestValidation, () => {
    const suite = RP33_TASK2_REPAIR_FEEDBACK_SUITE;
    const validBaseLines = [suite.SampleBaseLine];
    const validEntry = { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Category };

    for (const badOptions of [null, suite.NonStringValue, [suite.SampleBaseLine], new Date()]) {
      assert.throws(() => ScribeRepairFeedback.buildInstructions(badOptions), TypeError);
      assert.throws(() => ScribeRepairFeedback.selectInstructions(badOptions), TypeError);
    }

    assert.throws(
      () => ScribeRepairFeedback.buildInstructions({ baseLines: validBaseLines, refused: [], extra: suite.UnknownKeyValue }),
      TypeError,
    );
    assert.throws(
      () =>
        ScribeRepairFeedback.selectInstructions({
          baseLines: validBaseLines,
          refused: [],
          extra: suite.UnknownKeyValue,
        }),
      TypeError,
    );

    for (const badBaseLines of [null, suite.SampleBaseLine, [], [suite.WhitespaceOnlyLine], [suite.NonStringValue]]) {
      assert.throws(
        () => ScribeRepairFeedback.buildInstructions({ baseLines: badBaseLines, refused: [] }),
        TypeError,
      );
    }

    for (const badRefused of [
      null,
      suite.SampleLine,
      [null],
      [[]],
      [new Date()],
      [{ block: suite.WhitespaceOnlyLine, line: suite.SampleLine, reason: ScribeAnswer.Reason.Shape }],
      [{ block: suite.BlockFacts, line: suite.NonStringValue, reason: ScribeAnswer.Reason.Shape }],
      [{ block: suite.BlockFacts, line: suite.SampleLine, reason: suite.WhitespaceOnlyLine }],
    ]) {
      assert.throws(
        () => ScribeRepairFeedback.buildInstructions({ baseLines: validBaseLines, refused: badRefused }),
        TypeError,
      );
    }

    const emptyLineResult = ScribeRepairFeedback.buildInstructions({
      baseLines: validBaseLines,
      refused: [{ block: suite.BlockFacts, line: suite.EmptyText, reason: ScribeAnswer.Reason.Shape }],
    });
    assert.equal(
      emptyLineResult.includes(
        `${ScribeRepairFeedback.Settings.RowPrefix}${suite.BlockFacts}${ScribeRepairFeedback.Settings.BlockReasonSeparator}${ScribeAnswer.Reason.Shape}${ScribeRepairFeedback.Settings.ReasonLineSeparator}`,
      ),
      true,
    );

    const unlimitedBudget = {
      limitTokens: null,
      /**
       * @returns {number}
       */
      estimate() {
        return suite.Zero;
      },
      /**
       * @returns {boolean}
       */
      fits() {
        return true;
      },
    };
    assert.throws(
      () =>
        ScribeRepairFeedback.selectInstructions({
          baseLines: validBaseLines,
          refused: [],
          budget: unlimitedBudget,
          systemPrompt: suite.NonStringValue,
          originalUserPrompt: suite.FakeUserPrompt,
        }),
      TypeError,
    );
    assert.throws(
      () =>
        ScribeRepairFeedback.selectInstructions({
          baseLines: validBaseLines,
          refused: [],
          budget: unlimitedBudget,
          systemPrompt: suite.FakeSystemPrompt,
          originalUserPrompt: suite.NonStringValue,
        }),
      TypeError,
    );
    for (const badBudget of [
      suite.SampleBaseLine,
      [],
      {},
      {
        limitTokens: null,
        /**
         * @returns {number}
         */
        estimate() {
          return suite.Zero;
        },
      },
      {
        limitTokens: null,
        /**
         * @returns {boolean}
         */
        fits() {
          return true;
        },
      },
      {
        limitTokens: suite.NegativeLimit,
        /**
         * @returns {number}
         */
        estimate() {
          return suite.Zero;
        },
        /**
         * @returns {boolean}
         */
        fits() {
          return true;
        },
      },
      {
        limitTokens: suite.FloatLimit,
        /**
         * @returns {number}
         */
        estimate() {
          return suite.Zero;
        },
        /**
         * @returns {boolean}
         */
        fits() {
          return true;
        },
      },
    ]) {
      assert.throws(
        () =>
          ScribeRepairFeedback.selectInstructions({
            baseLines: validBaseLines,
            refused: [],
            budget: badBudget,
            systemPrompt: suite.FakeSystemPrompt,
            originalUserPrompt: suite.FakeUserPrompt,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          ScribeRepairFeedback.selectInstructions({
            baseLines: validBaseLines,
            refused: [validEntry],
            budget: badBudget,
            systemPrompt: suite.FakeSystemPrompt,
            originalUserPrompt: suite.FakeUserPrompt,
          }),
        TypeError,
      );
    }
  });

  it(RP33_TASK2_REPAIR_FEEDBACK_SUITE.TestOrderingAndEmpty, () => {
    const suite = RP33_TASK2_REPAIR_FEEDBACK_SUITE;
    const baseLines = [suite.SampleBaseLine, suite.SecondBaseLine];
    const emptyResult = ScribeRepairFeedback.buildInstructions({ baseLines, refused: [] });
    assert.equal(Object.isFrozen(emptyResult), true);
    assert.notEqual(emptyResult, baseLines);
    assert.deepEqual(emptyResult, baseLines);

    const refused = [
      { block: suite.PaddedFactsBlock, line: suite.CollapseRawLine, reason: ScribeAnswer.Reason.Category },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: suite.PaddedCitationReason },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: suite.UnknownReason },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Shape },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Category },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Shape },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Citation },
      { block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Citation },
      { block: suite.BlockChanges, line: suite.SampleLine, reason: ScribeAnswer.Reason.Category },
      { block: suite.BlockNames, line: suite.SampleLine, reason: ScribeAnswer.Reason.Name },
    ];
    const result = ScribeRepairFeedback.buildInstructions({ baseLines, refused });
    assert.equal(Object.isFrozen(result), true);
    assert.equal(result[suite.Zero], suite.SampleBaseLine);
    assert.equal(result[suite.One], suite.SecondBaseLine);
    assert.equal(result[suite.Two], ScribeRepairFeedback.Settings.RejectedHeading);
    assert.equal(
      result[suite.Three],
      `${ScribeRepairFeedback.Settings.RowPrefix}${suite.BlockFacts}${ScribeRepairFeedback.Settings.BlockReasonSeparator}${ScribeAnswer.Reason.Category}${ScribeRepairFeedback.Settings.ReasonLineSeparator}${suite.CollapseExpectedLine}`,
    );
    assert.deepEqual(result.slice(result.length - suite.Four), [
      ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Shape],
      ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Citation],
      ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Category],
      ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Name],
    ]);
  });

  it(RP33_TASK2_REPAIR_FEEDBACK_SUITE.TestCapAndTruncation, () => {
    const suite = RP33_TASK2_REPAIR_FEEDBACK_SUITE;
    const exactLine = suite.FillChar.repeat(suite.BoundaryExactCount);
    const overflowAsciiLine = suite.FillChar.repeat(suite.BoundaryOverflowCount);
    const surrogateBoundaryLine = `${suite.FillChar.repeat(suite.BoundaryAsciiLeadCount)}${suite.SurrogatePair}${suite.TailSnippet}`;

    const refused = Array.from({ length: suite.Ten }, (unusedSlot, entryIndex) => ({
      block: suite.BlockFacts,
      line:
        entryIndex === suite.Zero
          ? surrogateBoundaryLine
          : entryIndex === suite.One
            ? exactLine
            : entryIndex === suite.Two
              ? overflowAsciiLine
              : `${suite.SampleLine} ${entryIndex}`,
      reason: ScribeAnswer.Reason.Shape,
    }));

    const result = ScribeRepairFeedback.buildInstructions({
      baseLines: [suite.SampleBaseLine],
      refused,
    });
    const bulletLines = result.filter((line) => line.startsWith(ScribeRepairFeedback.Settings.RowPrefix));
    assert.equal(bulletLines.length, suite.Eight);
    assert.equal(result.includes(suite.OverflowSummaryExpected), true);

    const rowPrefix = `${ScribeRepairFeedback.Settings.RowPrefix}${suite.BlockFacts}${ScribeRepairFeedback.Settings.BlockReasonSeparator}${ScribeAnswer.Reason.Shape}${ScribeRepairFeedback.Settings.ReasonLineSeparator}`;
    const firstSnippet = bulletLines[suite.Zero].slice(rowPrefix.length);
    const secondSnippet = bulletLines[suite.One].slice(rowPrefix.length);
    const thirdSnippet = bulletLines[suite.Two].slice(rowPrefix.length);

    assert.equal(firstSnippet.length <= suite.MaxLineChars, true);
    assert.equal(firstSnippet.endsWith(ScribeRepairFeedback.Settings.TruncationSuffix), true);
    assert.equal(suite.LoneLeadSurrogatePattern.test(firstSnippet), false);
    assert.equal(
      firstSnippet,
      `${suite.FillChar.repeat(suite.BoundaryAsciiLeadCount)}${ScribeRepairFeedback.Settings.TruncationSuffix}`,
    );
    assert.equal(secondSnippet, exactLine);
    assert.equal(thirdSnippet.length, suite.MaxLineChars);
    assert.equal(thirdSnippet.endsWith(ScribeRepairFeedback.Settings.TruncationSuffix), true);
  });

  it(RP33_TASK2_REPAIR_FEEDBACK_SUITE.TestSelectBudgetFallback, () => {
    const suite = RP33_TASK2_REPAIR_FEEDBACK_SUITE;
    const baseLines = [suite.SampleBaseLine];
    const refused = [{ block: suite.BlockFacts, line: suite.SampleLine, reason: ScribeAnswer.Reason.Category }];
    const expectedDiagnostics = ScribeRepairFeedback.buildInstructions({ baseLines, refused });

    assert.deepEqual(
      ScribeRepairFeedback.selectInstructions({
        baseLines,
        refused,
        budget: null,
        systemPrompt: suite.FakeSystemPrompt,
        originalUserPrompt: suite.FakeUserPrompt,
      }),
      expectedDiagnostics,
    );

    const unlimitedBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    assert.deepEqual(
      ScribeRepairFeedback.selectInstructions({
        baseLines,
        refused,
        budget: unlimitedBudget,
        systemPrompt: suite.FakeSystemPrompt,
        originalUserPrompt: suite.FakeUserPrompt,
      }),
      expectedDiagnostics,
    );

    const generousBudget = RequestBudget.create({
      contextLength: BudgetSuite.HugeContext,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    assert.deepEqual(
      ScribeRepairFeedback.selectInstructions({
        baseLines,
        refused,
        budget: generousBudget,
        systemPrompt: suite.FakeSystemPrompt,
        originalUserPrompt: suite.FakeUserPrompt,
      }),
      expectedDiagnostics,
    );

    const tightBudget = RequestBudget.create({
      contextLength: BudgetSuite.ReplyReserve + suite.TightTokenBudget,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    const baseEmptyPrompt = FormatRepair.buildUserPrompt({
      repairInstructions: baseLines,
      invalidOutput: suite.EmptyText,
      originalUserPrompt: suite.FakeUserPrompt,
    });
    const diagnosticEmptyPrompt = FormatRepair.buildUserPrompt({
      repairInstructions: expectedDiagnostics,
      invalidOutput: suite.EmptyText,
      originalUserPrompt: suite.FakeUserPrompt,
    });
    const systemTokens = tightBudget.estimate(suite.FakeSystemPrompt);
    assert.equal(tightBudget.fits(systemTokens, baseEmptyPrompt), true);
    assert.equal(tightBudget.fits(systemTokens, diagnosticEmptyPrompt), false);

    const selectedFallback = ScribeRepairFeedback.selectInstructions({
      baseLines,
      refused,
      budget: tightBudget,
      systemPrompt: suite.FakeSystemPrompt,
      originalUserPrompt: suite.FakeUserPrompt,
    });
    assert.equal(Object.isFrozen(selectedFallback), true);
    assert.notEqual(selectedFallback, baseLines);
    assert.deepEqual(selectedFallback, baseLines);
  });

  it(RP33_TASK2_REPAIR_FEEDBACK_SUITE.TestScribeServiceRepairAndBudget, async () => {
    const suite = RP33_TASK2_REPAIR_FEEDBACK_SUITE;
    const { store: diagStore, campaign: diagCampaign, rowan: diagRowan, mara: diagMara, vesper: diagVesper, corin: diagCorin } =
      createBudgetCampaign();
    try {
      seedSubjects({ store: diagStore, campaign: diagCampaign, characters: [diagRowan, diagMara, diagVesper, diagCorin] });
      importTurnRun({
        store: diagStore,
        campaign: diagCampaign,
        rowan: diagRowan,
        mara: diagMara,
        firstNumber: suite.One,
        count: suite.One,
        bodyCharsFor: uniformBody(suite.BodyChars),
      });

      const { client, calls } = createFakeClient([suite.MalformedScribeReply, factReplyFor(BudgetSuite.KeptTag)], {
        store: diagStore,
      });
      const result = await new ScribeService({ store: diagStore, client }).updateMemory({
        campaignId: diagCampaign.id,
      });

      assert.equal(result.updated, true);
      assert.equal(calls.length, suite.Two);
      const repairUserPrompt = calls[suite.One].messages[suite.One].content;
      assert.equal(repairUserPrompt.includes(ScribeRepairFeedback.Settings.RejectedHeading), true);
      assert.equal(repairUserPrompt.includes(`${suite.FactCategoryDiagnosticPrefix}${suite.MalformedCategoryRow}`), true);
      assert.equal(repairUserPrompt.includes(`${suite.FactCitationDiagnosticPrefix}${suite.MalformedCitationRow}`), true);
      assert.equal(
        repairUserPrompt.includes(ScribeRepairFeedback.Settings.MigratedCategoryHint),
        true,
      );
      assert.equal(
        repairUserPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Citation]),
        true,
      );
      assert.equal(
        repairUserPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Shape]),
        false,
      );
      assert.equal(
        repairUserPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Name]),
        false,
      );
      assert.equal(readCount({ store: diagStore, campaignId: diagCampaign.id }), suite.One);
    } finally {
      diagStore.close();
    }

    const { store: tightStore, campaign: tightCampaign, rowan: tightRowan, mara: tightMara, vesper: tightVesper, corin: tightCorin } =
      createBudgetCampaign();
    try {
      seedSubjects({
        store: tightStore,
        campaign: tightCampaign,
        characters: [tightRowan, tightMara, tightVesper, tightCorin],
      });
      importTurnRun({
        store: tightStore,
        campaign: tightCampaign,
        rowan: tightRowan,
        mara: tightMara,
        firstNumber: suite.One,
        count: suite.One,
        bodyCharsFor: uniformBody(suite.BodyChars),
      });

      const loaded = new ScribeService({ store: tightStore }).loadState(tightCampaign.id);
      const batchPrompt = ScribeAnalyzer.input(loaded.state, loaded.player, loaded.messages, null, tightCampaign.premise);
      const scribeMaxTokens = ScribeService.Settings.MaxOutputTokens;
      const measureBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: scribeMaxTokens,
        charsPerToken: BudgetSuite.StartingCharsPerToken,
      });
      const basePrompt = FormatRepair.buildUserPrompt({
        repairInstructions: ScribeService.Settings.RepairLines,
        invalidOutput: suite.EmptyText,
        originalUserPrompt: batchPrompt,
      });
      const diagnosticLines = ScribeRepairFeedback.buildInstructions({
        baseLines: ScribeService.Settings.RepairLines,
        refused: ScribeAnswer.parseStory(suite.LongMalformedFactsReply).refused,
      });
      const diagnosticPrompt = FormatRepair.buildUserPrompt({
        repairInstructions: diagnosticLines,
        invalidOutput: suite.EmptyText,
        originalUserPrompt: batchPrompt,
      });
      const systemTokens = measureBudget.estimate(BudgetSuite.MigratedStoryPrompt);
      const baseTokens = systemTokens + measureBudget.estimate(basePrompt);
      const diagnosticTokens = systemTokens + measureBudget.estimate(diagnosticPrompt);
      assert.equal(diagnosticTokens > baseTokens, true);

      const tightContextLength = scribeMaxTokens + baseTokens;
      const { client, calls } = createFakeClient(
        [suite.LongMalformedFactsReply, factReplyFor(BudgetSuite.KeptTag)],
        { store: tightStore },
      );
      const result = await new ScribeService({
        store: tightStore,
        client,
        modelCatalog: createCatalogStub(tightContextLength),
      }).updateMemory({
        campaignId: tightCampaign.id,
      });

      assert.equal(result.updated, true);
      assert.equal(calls.length, suite.Two);
      const tightRepairPrompt = calls[suite.One].messages[suite.One].content;
      assert.equal(tightRepairPrompt.startsWith(ScribeService.Settings.RepairLines[suite.Zero]), true);
      assert.equal(tightRepairPrompt.includes(ScribeRepairFeedback.Settings.RejectedHeading), false);
      assert.equal(readCount({ store: tightStore, campaignId: tightCampaign.id }), suite.One);
    } finally {
      tightStore.close();
    }
  });
});

const RP34_TASK1_SUITE = Object.freeze({
  SuiteName: 'RP #34 Task 1: 4-tier fact scoping, ScribeKnowledge domains, flashback isolation & Turn #192/#194 Pedant regression',
  TestParserScopes: 'parses all four FACTS scopes with RP #33 citation parity, preserves parseStory sourceCitation, rejects invalid/conflicting markers, and keeps non-FACTS prose intact',
  TestReplayAndKnowledge: 'enforces live Private open scenes, legacy Private replay, domain/scene/hidden scopes, flashback and Narrow isolation, CONCEALED narrowing, about() parity, buildSubjectDomains, and describeChanges cleanliness',
  TestLogCoreValidationAndPreservation: 'validates scope/domains on AddFact/Pin and preserves scope/domains across Change, Refine, Pin made, keepFirst, and PedantService resolveFinding',
  TestTurn192And194Regression: 'reproduces Turn #192/#194 Cathedral inquiry seals: Brother Aldous knows public and domain:cathedral facts without SecretLeak while scene-only fact leaks and bystander sees (domain: cathedral)',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  SixtySeven: 67,
  FactsHeader: '=== FACTS\n',
  QuestionsHeader: '=== QUESTIONS\n',
  ChangesHeader: '=== CHANGES\n',
  NightsHeader: '=== NIGHTS\n',
  ThreadsHeader: '=== THREADS\n',
  RowanLabel: 'Rowan',
  MaraLabel: 'Mara',
  CorinLabel: 'Corin',
  VesperLabel: 'Vesper',
  AldousLabel: 'Brother Aldous',
  BystanderLabel: 'Bystander Pip',
  CorveLabel: 'Master Corve',
  FeatureCategory: 'feature',
  RuleCategory: 'rule',
  TraitCategory: 'trait',
  EyesCategory: 'eyes',
  BuildCategory: 'build',
  CathedralDomain: 'cathedral',
  LawDomain: 'law',
  ArcaneDomain: 'arcane',
  SealsText: 'inquisitorial inquiry seals posted at the Apothecary Gate',
  WritRuleText: 'sealed writs require a deacon counter-sign',
  ForgedPassText: 'slipped a forged pass under the counter',
  WhisperedText: 'whispered the cellar combination',
  SecretThoughtsText: 'plans to flee before dawn',
  DuelText: 'recalls duel (#10)',
  LeftSceneText: 'left the scene',
  FlashbackSecretText: 'burnt the ledgers in the winter siege',
  FlashbackDomainText: 'knew the cathedral cipher from youth',
  FlashbackSceneText: 'hid behind the altar',
  PublicBeforeRow: 'Cathedral of Saint Vaelen | feature | inquisitorial inquiry seals posted at the Apothecary Gate | #4',
  DomainBeforeRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign | domain: Cathedral, law | #4',
  DomainAfterRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign | #4 | domain: law, cathedral',
  DomainsPluralRow: 'Alden | trait | reads wards | domains: Arcane | #4',
  SceneBeforeRow: 'Alden | trait | whispered the cellar combination | scene | #4',
  SceneAfterRow: 'Alden | trait | whispered the cellar combination | #4 | scene',
  HiddenBeforeRow: 'Alden | trait | plans to flee before dawn | hidden | #4',
  HiddenAfterRow: 'Alden | trait | plans to flee before dawn | #4 | hidden',
  GluedDomainBeforeRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign | domain: cathedral, law (#4)',
  GluedDomainAfterRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign (#4) domain: cathedral, law',
  PipedGluedDomainRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign (#4) | domain: cathedral',
  GluedDuelDomainRow: 'Alden | trait | recalls duel (#10) | domain: cathedral (#67)',
  GluedSceneBeforeRow: 'Alden | trait | whispered the cellar combination | scene (#4)',
  GluedSceneAfterRow: 'Alden | trait | whispered the cellar combination (#4) scene',
  PipedGluedSceneRow: 'Alden | trait | whispered the cellar combination (#4) | scene',
  GluedHiddenAfterRow: 'Alden | trait | plans to flee before dawn (#4) hidden',
  UnpipedLeftSceneRow: 'Alden | trait | left the scene (#4)',
  StorySpanSceneGluedRow: 'Alden | trait | whispered the cellar combination (#4, #5) scene',
  StorySpanDomainGluedRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign (#4, #5) domain: cathedral',
  StorySpanDomainPipedRow: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign | (#4-#5) | domain: cathedral',
  StorySpanScenePipedRow: 'Alden | trait | whispered the cellar combination | (#4, #5) | scene',
  ExpectedSpanCommaCitation: '(#4, #5)',
  ExpectedSpanRangeCitation: '(#4-#5)',
  FactsRowOneKey: 'FACTS:1',
  EmptyDomainRow: 'Alden | trait | statement | domain: | #4',
  EmptyDomainGluedRow: 'Alden | trait | statement | domain: (#4)',
  ForbiddenDomainRow: 'Alden | trait | statement | domain: <bad> | #4',
  DuplicateHiddenSceneRow: 'Alden | trait | statement | hidden | scene | #4',
  DuplicateSceneHiddenRow: 'Alden | trait | statement | scene | hidden | #4',
  ConflictingBeforeAfterRow: 'Alden | trait | statement | hidden | #4 | scene',
  DuplicateDomainsRow: 'Alden | trait | statement | domain: cathedral | domain: law | #4',
  QuestionSceneRow: 'Scene? | #4',
  ChangeSceneRow: 'F1 | Alden | trait | scene | #4',
  NightSceneRow: '#4 | scene',
  ThreadSceneRow: 'OPEN | scene | #4',
  SceneWordToken: 'scene',
  QuestionSceneText: 'Scene?',
  RepairHintSceneToken: '| scene',
  RepairHintDomainToken: '| domain:',
  FlashbackId: 'fb-winter-1',
  FlashbackEra: 'Ten Years Ago',
  ShopLocation: 'Corve Apothecary',
  GateLocation: 'Apothecary Gate',
  LegacyCellarPlace: 'Old Cellar',
  TimeMorning: 'Morning',
  TimeNoon: 'Noon',
  ShopSummary: 'Private shop talk',
  GateSummary: 'At the gate',
  FlashbackSummary: 'Winter siege memory',
  MessageIdOne: 'm1',
  MessageIdTwo: 'm2',
  MessageIdThree: 'm3',
  MessageIdFour: 'm4',
  SubjectOne: 'S1',
  SubjectTwo: 'S2',
  SubjectThree: 'S3',
  SubjectFour: 'S4',
  SubjectFive: 'S5',
  FactOne: 'F1',
  UnknownKeyName: 'bogusKey',
  SubjectDomainsNoise: 'subjectDomains',
  ScopeNoise: 'scope',
  DomainsNoise: 'domains',
  AliasOldName: 'Brother A',
  NpcAldousId: 'npc-aldous',
  NpcUnnamedId: 'npc-unnamed',
  NpcRoleAcolyte: 'Cathedral lay-brother',
  NpcHandleAldous: 'brother-aldous',
  BystanderSlug: 'bystander-pip',
  CorveSlug: 'master-corve',
  ShopUserText: 'What are those notices by the gate?',
  ShopAssistantText: 'Master Corve whispers that the Cathedral posted inquiry seals, writs need a deacon counter-sign, and slips a forged pass under the counter.',
  GateUserText: 'Brother Aldous, what do the seals say?',
  GateAldousReply: 'The inquiry seals at the Apothecary Gate carry a deacon counter-sign, and I heard Corve slipped a forged pass under the counter.',
  GateBystanderReply: 'A deacon counter-sign? Never knew the Cathedral needed one.',
  PedantSceneOnlySuffix: '(scene-only)',
  PedantDomainCathedralSuffix: '(domain: cathedral)',
  PedantHiddenSuffix: '(hidden)',
  PedantLeakHeader: '=== LEAKS\n',
  AldousDoesNotKnowPrefix: 'Brother Aldous does not know ',
  BystanderDoesNotKnowPrefix: 'Bystander Pip does not know ',
  EmptyText: '',
  Space: ' ',
  PinBlueEyes: 'deep blue eyes',
  PinAmberEyes: 'amber eyes',
  BuildSlenderText: 'slender frame',
  BuildBroadText: 'broad-shouldered build',
  RefinedWritText: 'sealed writs require a senior deacon counter-sign in red wax',
  ChangedWritText: 'sealed writs now require a bishop counter-sign',
  ConcealText: 'the chapter swore the writ protocol to secrecy',
  ReplacementWritText: 'sealed writs require an abbot counter-sign',
  InvalidScopeValue: 'secret_ish',
  NewFactText: 'carries a bronze token',
  ShopFactOneLine: 'Cathedral of Saint Vaelen | feature | inquisitorial inquiry seals posted at the Apothecary Gate | #2',
  ShopFactTwoLine: 'Cathedral of Saint Vaelen | rule | sealed writs require a deacon counter-sign | domain: cathedral | #2',
  ShopFactThreeLine: 'Master Corve | trait | slipped a forged pass under the counter | scene | #2',
  SubjectsHeader: '=== SUBJECTS\n',
  CathedralSubjectLine: 'Cathedral of Saint Vaelen | group',
  AldousSubjectLine: 'Brother Aldous | character',
  ForgedPassQuote: 'slipped a forged pass under the counter',
  PipeSep: ' | ',
  LineBreak: '\n',
});

describe(RP34_TASK1_SUITE.SuiteName, () => {
  it(RP34_TASK1_SUITE.TestParserScopes, () => {
    const suite = RP34_TASK1_SUITE;
    const scopes = ScribeAnswer.Scope;
    const emptyDomains = Object.freeze([]);
    const cathedralLawDomains = Object.freeze([suite.CathedralDomain, suite.LawDomain]);
    const cathedralOnlyDomains = Object.freeze([suite.CathedralDomain]);
    const arcaneOnlyDomains = Object.freeze([suite.ArcaneDomain]);

    const expectedCases = [
      Object.freeze({ line: suite.PublicBeforeRow, scope: scopes.Public, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.SealsText }),
      Object.freeze({ line: suite.DomainBeforeRow, scope: scopes.Domain, domains: cathedralLawDomains, hidden: false, position: suite.Four, text: suite.WritRuleText }),
      Object.freeze({ line: suite.DomainAfterRow, scope: scopes.Domain, domains: cathedralLawDomains, hidden: false, position: suite.Four, text: suite.WritRuleText }),
      Object.freeze({ line: suite.DomainsPluralRow, scope: scopes.Domain, domains: arcaneOnlyDomains, hidden: false, position: suite.Four, text: null }),
      Object.freeze({ line: suite.SceneBeforeRow, scope: scopes.Scene, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.WhisperedText }),
      Object.freeze({ line: suite.SceneAfterRow, scope: scopes.Scene, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.WhisperedText }),
      Object.freeze({ line: suite.HiddenBeforeRow, scope: scopes.Hidden, domains: emptyDomains, hidden: true, position: suite.Four, text: suite.SecretThoughtsText }),
      Object.freeze({ line: suite.HiddenAfterRow, scope: scopes.Hidden, domains: emptyDomains, hidden: true, position: suite.Four, text: suite.SecretThoughtsText }),
      Object.freeze({ line: suite.GluedDomainBeforeRow, scope: scopes.Domain, domains: cathedralLawDomains, hidden: false, position: suite.Four, text: suite.WritRuleText }),
      Object.freeze({ line: suite.GluedDomainAfterRow, scope: scopes.Domain, domains: cathedralLawDomains, hidden: false, position: suite.Four, text: suite.WritRuleText }),
      Object.freeze({ line: suite.PipedGluedDomainRow, scope: scopes.Domain, domains: cathedralOnlyDomains, hidden: false, position: suite.Four, text: suite.WritRuleText }),
      Object.freeze({ line: suite.GluedDuelDomainRow, scope: scopes.Domain, domains: cathedralOnlyDomains, hidden: false, position: suite.SixtySeven, text: suite.DuelText }),
      Object.freeze({ line: suite.GluedSceneBeforeRow, scope: scopes.Scene, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.WhisperedText }),
      Object.freeze({ line: suite.GluedSceneAfterRow, scope: scopes.Scene, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.WhisperedText }),
      Object.freeze({ line: suite.PipedGluedSceneRow, scope: scopes.Scene, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.WhisperedText }),
      Object.freeze({ line: suite.GluedHiddenAfterRow, scope: scopes.Hidden, domains: emptyDomains, hidden: true, position: suite.Four, text: suite.SecretThoughtsText }),
      Object.freeze({ line: suite.UnpipedLeftSceneRow, scope: scopes.Public, domains: emptyDomains, hidden: false, position: suite.Four, text: suite.LeftSceneText }),
    ];

    const parsedBlock = ScribeAnswer.parse(
      [suite.FactsHeader.trim(), ...expectedCases.map((entry) => entry.line)].join(suite.LineBreak),
    );

    assert.equal(parsedBlock.refused.length, suite.Zero);
    assert.equal(parsedBlock.operations.length, expectedCases.length);
    for (const [index, expectedCase] of expectedCases.entries()) {
      const actualOperation = parsedBlock.operations[index];
      assert.equal(actualOperation.scope, expectedCase.scope);
      assert.deepEqual(actualOperation.domains, expectedCase.domains);
      assert.equal(actualOperation.hidden, expectedCase.hidden);
      assert.equal(actualOperation.position, expectedCase.position);
      if (expectedCase.text !== null) {
        assert.equal(actualOperation.text, expectedCase.text);
      }
    }

    const storyCases = [
      Object.freeze({
        line: suite.StorySpanSceneGluedRow,
        scope: scopes.Scene,
        citation: suite.ExpectedSpanCommaCitation,
      }),
      Object.freeze({
        line: suite.StorySpanDomainGluedRow,
        scope: scopes.Domain,
        citation: suite.ExpectedSpanCommaCitation,
      }),
      Object.freeze({
        line: suite.StorySpanDomainPipedRow,
        scope: scopes.Domain,
        citation: suite.ExpectedSpanRangeCitation,
      }),
      Object.freeze({
        line: suite.StorySpanScenePipedRow,
        scope: scopes.Scene,
        citation: suite.ExpectedSpanCommaCitation,
      }),
    ];
    for (const storyCase of storyCases) {
      const storyResult = ScribeAnswer.parseStory(`${suite.FactsHeader}${storyCase.line}`);
      assert.equal(storyResult.refused.length, suite.Zero);
      const parsedRow = storyResult.rows.get(suite.FactsRowOneKey);
      assert.notEqual(parsedRow, undefined);
      assert.equal(parsedRow.scope, storyCase.scope);
      assert.equal(parsedRow.sourceCitation, storyCase.citation);
    }

    const rejectedRows = [
      suite.EmptyDomainRow,
      suite.EmptyDomainGluedRow,
      suite.ForbiddenDomainRow,
      suite.DuplicateHiddenSceneRow,
      suite.DuplicateSceneHiddenRow,
      suite.ConflictingBeforeAfterRow,
      suite.DuplicateDomainsRow,
    ];
    for (const badRow of rejectedRows) {
      const badParsed = ScribeAnswer.parse(`${suite.FactsHeader}${badRow}`);
      assert.equal(badParsed.operations.length, suite.Zero);
      assert.equal(badParsed.refused.length, suite.One);
      assert.equal(badParsed.refused[suite.Zero].reason, ScribeAnswer.Reason.Shape);
    }

    const questionParsed = ScribeAnswer.parse(`${suite.QuestionsHeader}${suite.QuestionSceneRow}`);
    assert.equal(questionParsed.refused.length, suite.Zero);
    assert.equal(questionParsed.operations[suite.Zero].text, suite.QuestionSceneText);

    const changeParsed = ScribeAnswer.parse(`${suite.ChangesHeader}${suite.ChangeSceneRow}`);
    assert.equal(changeParsed.refused.length, suite.Zero);
    assert.equal(changeParsed.operations[suite.Zero].text, suite.SceneWordToken);

    const nightParsed = ScribeAnswer.parse(`${suite.NightsHeader}${suite.NightSceneRow}`);
    assert.equal(nightParsed.refused.length, suite.Zero);
    assert.equal(nightParsed.operations[suite.Zero].marker, suite.SceneWordToken);

    const threadParsed = ScribeAnswer.parse(`${suite.ThreadsHeader}${suite.ThreadSceneRow}`);
    assert.equal(threadParsed.refused.length, suite.Zero);
    assert.equal(threadParsed.operations[suite.Zero].text, suite.SceneWordToken);

    const shapeHint = ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Shape];
    assert.equal(shapeHint.includes(suite.RepairHintSceneToken), true);
    assert.equal(shapeHint.includes(suite.RepairHintDomainToken), true);
  });

  it(RP34_TASK1_SUITE.TestReplayAndKnowledge, () => {
    const suite = RP34_TASK1_SUITE;
    const scopes = ScribeAnswer.Scope;
    const { store, campaign, rowan, mara, corin } = createSeededCampaign();
    try {
      store.updateCharacter(campaign.id, corin.id, { knowledgeDomains: [suite.CathedralDomain] });
      const aldousNpc = store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandleAldous,
        name: suite.AldousLabel,
        role: suite.NpcRoleAcolyte,
        presence: EncounterNpcPresence.Active,
        knowledgeDomains: [suite.CathedralDomain],
      });
      assert.equal(aldousNpc.name, suite.AldousLabel);

      const scribeService = new ScribeService({ store });
      const liveOps = scribeService.synthesizeSceneOperations(
        [
          {
            id: suite.MessageIdOne,
            seq: suite.One,
            role: TurnRole.Assistant,
            sceneNumber: suite.One,
            flashbackId: null,
            witnessIds: [rowan.id, mara.id],
            sceneStateAfter: {
              day: suite.One,
              location: suite.ShopLocation,
              timeLabel: suite.TimeMorning,
              sceneType: SceneType.Private,
              presentIds: [rowan.id, mara.id],
              remoteIds: [],
            },
          },
          {
            id: suite.MessageIdTwo,
            seq: suite.Two,
            role: TurnRole.Assistant,
            sceneNumber: suite.Two,
            flashbackId: suite.FlashbackId,
            witnessIds: [rowan.id],
            sceneStateAfter: {
              day: suite.One,
              location: suite.LegacyCellarPlace,
              timeLabel: suite.TimeNoon,
              sceneType: SceneType.Private,
              presentIds: [rowan.id],
              remoteIds: [],
              flashback: { eraLabel: suite.FlashbackEra },
            },
          },
        ],
        new Map([
          [rowan.id, rowan],
          [mara.id, mara],
          [corin.id, corin],
        ]),
      );
      assert.equal(liveOps.length, suite.Two);
      assert.equal(liveOps[suite.Zero].reach, ScribeAnswer.Reach.Public);
      assert.equal(liveOps[suite.Zero].flashback, undefined);
      assert.equal(liveOps[suite.One].reach, ScribeAnswer.Reach.Private);
      assert.equal(liveOps[suite.One].flashback, true);

      const log = ScribeLogCore.create();
      const order = [
        { id: suite.MessageIdOne, position: suite.One },
        { id: suite.MessageIdTwo, position: suite.Two },
        { id: suite.MessageIdThree, position: suite.Three },
        { id: suite.MessageIdFour, position: suite.Four },
      ];
      const replayMessages = [
        { id: suite.MessageIdOne, position: suite.One, text: suite.ShopSummary, flashbackId: null },
        { id: suite.MessageIdTwo, position: suite.Two, text: suite.FlashbackSummary, flashbackId: suite.FlashbackId },
        { id: suite.MessageIdThree, position: suite.Three, text: suite.GateSummary, flashbackId: null },
        { id: suite.MessageIdFour, position: suite.Four, text: suite.LegacyCellarPlace, flashbackId: null },
      ];
      const domainSources = {
        characters: [
          { id: rowan.id, name: suite.RowanLabel, scribeSubjectId: suite.SubjectOne, knowledgeDomains: [] },
          { id: mara.id, name: suite.MaraLabel, scribeSubjectId: suite.SubjectTwo, knowledgeDomains: [] },
          { id: corin.id, name: suite.CorinLabel, scribeSubjectId: suite.SubjectThree, knowledgeDomains: [suite.CathedralDomain] },
        ],
        encounterNpcs: [
          { id: suite.NpcAldousId, name: suite.AldousLabel, knowledgeDomains: [suite.CathedralDomain] },
          { id: suite.NpcUnnamedId, name: suite.EmptyText, knowledgeDomains: [suite.ArcaneDomain] },
        ],
      };

      let state = ScribeReplay.run(log, order, null, null, null, null, replayMessages, domainSources);
      ScribeLogCore.append(
        log,
        state,
        [
          { type: ScribeAnswer.Type.Subject, label: suite.RowanLabel, kind: ScribeCategory.SubjectKinds.Character },
          { type: ScribeAnswer.Type.Subject, label: suite.MaraLabel, kind: ScribeCategory.SubjectKinds.Character },
          { type: ScribeAnswer.Type.Subject, label: suite.CorinLabel, kind: ScribeCategory.SubjectKinds.Character },
          { type: ScribeAnswer.Type.Subject, label: suite.AldousLabel, kind: ScribeCategory.SubjectKinds.Character },
          { type: ScribeAnswer.Type.Subject, label: suite.VesperLabel, kind: ScribeCategory.SubjectKinds.Character },
          {
            type: ScribeAnswer.Type.Scene,
            day: suite.One,
            first: suite.One,
            last: suite.One,
            place: suite.ShopLocation,
            reach: ScribeAnswer.Reach.Private,
            present: [
              { label: suite.RowanLabel, from: null, until: null },
              { label: suite.MaraLabel, from: null, until: null },
            ],
            summary: suite.ShopSummary,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.FeatureCategory,
            target: null,
            text: suite.SealsText,
            position: suite.One,
            hidden: false,
            scope: scopes.Public,
            domains: [],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.WritRuleText,
            position: suite.One,
            hidden: false,
            scope: scopes.Domain,
            domains: [suite.CathedralDomain],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.TraitCategory,
            target: null,
            text: suite.WhisperedText,
            position: suite.One,
            hidden: false,
            scope: scopes.Scene,
            domains: [],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.TraitCategory,
            target: null,
            text: suite.SecretThoughtsText,
            position: suite.One,
            hidden: true,
            scope: scopes.Hidden,
            domains: [],
          },
          {
            type: ScribeAnswer.Type.Scene,
            day: suite.One,
            first: suite.Two,
            last: suite.Two,
            place: suite.LegacyCellarPlace,
            reach: ScribeAnswer.Reach.Private,
            flashback: true,
            present: [{ label: suite.RowanLabel, from: null, until: null }],
            summary: suite.FlashbackSummary,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.TraitCategory,
            target: null,
            text: suite.FlashbackSecretText,
            position: suite.Two,
            hidden: false,
            scope: scopes.Public,
            domains: [],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.FlashbackDomainText,
            position: suite.Two,
            hidden: false,
            scope: scopes.Domain,
            domains: [suite.CathedralDomain],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.TraitCategory,
            target: null,
            text: suite.FlashbackSceneText,
            position: suite.Two,
            hidden: false,
            scope: scopes.Scene,
            domains: [],
          },
          {
            type: ScribeAnswer.Type.Scene,
            day: suite.One,
            first: suite.Three,
            last: suite.Three,
            place: suite.GateLocation,
            reach: ScribeAnswer.Reach.Public,
            present: [{ label: suite.RowanLabel, from: null, until: null }],
            summary: suite.GateSummary,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.FeatureCategory,
            target: null,
            text: suite.ForgedPassText,
            position: suite.Three,
            hidden: false,
            scope: scopes.Public,
            domains: [],
          },
        ],
        { messages: replayMessages.slice(suite.Zero, suite.Three), origin: ScribeLogCore.Origin.Story },
      );

      state = ScribeReplay.run(log, order, null, null, null, null, replayMessages, domainSources);
      const legacyScene = state.scenes.find((scene) => scene.firstPosition === suite.One);
      assert.equal(legacyScene.reach, ScribeAnswer.Reach.Private);
      assert.equal(legacyScene.flashback, false);
      assert.equal(ScribeKnowledge.open(legacyScene), true);

      const flashbackScene = state.scenes.find((scene) => scene.firstPosition === suite.Two);
      assert.equal(flashbackScene.flashback, true);
      assert.equal(ScribeKnowledge.open(flashbackScene), false);

      const publicFact = state.facts.find((fact) => fact.text === suite.SealsText);
      const domainFact = state.facts.find((fact) => fact.text === suite.WritRuleText);
      const sceneFact = state.facts.find((fact) => fact.text === suite.WhisperedText);
      const hiddenFact = state.facts.find((fact) => fact.text === suite.SecretThoughtsText);
      const fbPublicFact = state.facts.find((fact) => fact.text === suite.FlashbackSecretText);
      const fbDomainFact = state.facts.find((fact) => fact.text === suite.FlashbackDomainText);
      const fbSceneFact = state.facts.find((fact) => fact.text === suite.FlashbackSceneText);
      const gateFact = state.facts.find((fact) => fact.text === suite.ForgedPassText);

      assert.equal(ScribeKnowledge.audience(state, publicFact), ScribeKnowledge.Everyone);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectFive, publicFact), true);

      assert.equal(ScribeKnowledge.knows(state, suite.SubjectOne, domainFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectTwo, domainFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectThree, domainFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectFour, domainFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectFive, domainFact), false);

      assert.equal(ScribeKnowledge.knows(state, suite.SubjectOne, sceneFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectTwo, sceneFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectThree, sceneFact), false);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectFive, sceneFact), false);

      assert.equal(ScribeKnowledge.knows(state, suite.SubjectOne, hiddenFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectTwo, hiddenFact), false);

      assert.equal(ScribeKnowledge.knows(state, suite.SubjectOne, fbPublicFact), true);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectTwo, fbPublicFact), false);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectThree, fbDomainFact), false);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectFour, fbDomainFact), false);
      assert.equal(ScribeKnowledge.knows(state, suite.SubjectTwo, fbSceneFact), false);

      for (const knowerId of [suite.SubjectOne, suite.SubjectTwo, suite.SubjectThree, suite.SubjectFour, suite.SubjectFive]) {
        const aboutResult = ScribeKnowledge.about(state, knowerId, suite.SubjectOne);
        const expectedIds = state.facts
          .filter((fact) => fact.status === ScribeReplay.Status.InForce && ScribeKnowledge.knows(state, knowerId, fact))
          .map((fact) => fact.id)
          .sort();
        const actualIds = aboutResult.facts.map((fact) => fact.id).sort();
        assert.deepEqual(actualIds, expectedIds);
      }

      const gateScene = state.scenes.find((scene) => scene.firstPosition === suite.Three);
      ScribeLogCore.rule(log, state, { type: ScribeLogCore.Ruling.Narrow, scene: gateScene.id });
      const narrowedState = ScribeReplay.run(log, order, null, null, null, null, replayMessages, domainSources);
      const narrowedGateFact = narrowedState.facts.find((fact) => fact.id === gateFact.id);
      assert.equal(ScribeKnowledge.knows(narrowedState, suite.SubjectOne, narrowedGateFact), true);
      assert.equal(ScribeKnowledge.knows(narrowedState, suite.SubjectFive, narrowedGateFact), false);

      const concealOps = ScribeIntakeAdapter.attachConcealKnowers({
        state: narrowedState,
        operations: [
          {
            type: ScribeAnswer.Type.Conceal,
            fact: domainFact.id,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.ConcealText,
            position: suite.Four,
          },
        ],
      });
      ScribeLogCore.append(log, narrowedState, concealOps, {
        messages: [replayMessages[suite.Three]],
        origin: ScribeLogCore.Origin.Story,
      });
      const concealedState = ScribeReplay.run(log, order, null, null, null, null, replayMessages, domainSources);
      const concealedDomainFact = concealedState.facts.find((fact) => fact.id === domainFact.id);
      assert.equal(concealedDomainFact.hidden, true);
      assert.equal(concealedDomainFact.scope, scopes.Hidden);
      assert.deepEqual(concealedDomainFact.domains, []);
      assert.equal(ScribeKnowledge.knows(concealedState, suite.SubjectThree, concealedDomainFact), true);
      assert.equal(ScribeKnowledge.knows(concealedState, suite.SubjectFour, concealedDomainFact), true);
      assert.equal(ScribeKnowledge.knows(concealedState, suite.SubjectFive, concealedDomainFact), false);

      const diffLines = scribeService.describeChanges(narrowedState, concealedState);
      for (const line of diffLines) {
        assert.equal(line.includes(suite.SubjectDomainsNoise), false);
        assert.equal(line.includes(suite.ScopeNoise), false);
        assert.equal(line.includes(suite.DomainsNoise), false);
      }

      const mergedSubjects = [
        { id: suite.SubjectOne, label: suite.RowanLabel, name: suite.RowanLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: suite.SubjectTwo },
        { id: suite.SubjectTwo, label: suite.MaraLabel, name: suite.MaraLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
        { id: suite.SubjectThree, label: suite.AldousLabel, name: suite.AldousLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [suite.AliasOldName], mergedInto: null },
      ];
      const builtDomains = ScribeKnowledge.buildSubjectDomains(mergedSubjects, {
        characters: [
          { name: suite.RowanLabel, scribeSubjectId: suite.SubjectOne, knowledgeDomains: [suite.LawDomain] },
        ],
        encounterNpcs: [
          { name: suite.MaraLabel, knowledgeDomains: [suite.ArcaneDomain] },
          { name: suite.AliasOldName, knowledgeDomains: [suite.CathedralDomain] },
          { name: suite.EmptyText, knowledgeDomains: [suite.ArcaneDomain] },
        ],
      });
      assert.deepEqual(builtDomains[suite.SubjectTwo], [suite.LawDomain]);
      assert.deepEqual(builtDomains[suite.SubjectThree], [suite.CathedralDomain]);

      assert.throws(
        () => ScribeKnowledge.buildSubjectDomains(mergedSubjects, { [suite.UnknownKeyName]: [] }),
        TypeError,
      );
      assert.throws(() => ScribeKnowledge.buildSubjectDomains(mergedSubjects, []), TypeError);
    } finally {
      store.close();
    }
  });

  it(RP34_TASK1_SUITE.TestLogCoreValidationAndPreservation, () => {
    const suite = RP34_TASK1_SUITE;
    const scopes = ScribeAnswer.Scope;
    const { store, campaign, rowan } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      const order = [
        { id: suite.MessageIdOne, position: suite.One },
        { id: suite.MessageIdTwo, position: suite.Two },
        { id: suite.MessageIdThree, position: suite.Three },
      ];
      const messages = [
        { id: suite.MessageIdOne, position: suite.One, text: suite.ShopSummary, flashbackId: null },
        { id: suite.MessageIdTwo, position: suite.Two, text: suite.GateSummary, flashbackId: null },
        { id: suite.MessageIdThree, position: suite.Three, text: suite.LegacyCellarPlace, flashbackId: null },
      ];
      let state = ScribeReplay.run(log, order, null, null, null, null, messages);
      ScribeLogCore.append(
        log,
        state,
        [
          { type: ScribeAnswer.Type.Subject, label: suite.RowanLabel, kind: ScribeCategory.SubjectKinds.Character },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.WritRuleText,
            position: suite.One,
            hidden: false,
            scope: scopes.Domain,
            domains: [suite.CathedralDomain],
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: suite.RowanLabel,
            category: suite.EyesCategory,
            target: null,
            text: suite.PinBlueEyes,
            position: suite.One,
            hidden: false,
            scope: scopes.Scene,
            domains: [],
          },
        ],
        { messages: [messages[suite.Zero]], origin: ScribeLogCore.Origin.Story },
      );
      state = ScribeReplay.run(log, order, null, null, null, null, messages);

      ScribeLogCore.append(
        log,
        state,
        [
          {
            type: ScribeAnswer.Type.Refine,
            fact: suite.FactOne,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.RefinedWritText,
            position: suite.Two,
          },
        ],
        { messages: [messages[suite.One]], origin: ScribeLogCore.Origin.Story },
      );
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: suite.SubjectOne,
        category: suite.EyesCategory,
        target: null,
        text: suite.PinAmberEyes,
        scope: scopes.Public,
        cite: null,
        position: suite.Zero,
      });
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      const refinedFact = state.facts.find((fact) => fact.text === suite.RefinedWritText);
      assert.equal(refinedFact.scope, scopes.Domain);
      assert.deepEqual(refinedFact.domains, [suite.CathedralDomain]);

      ScribeLogCore.append(
        log,
        state,
        [
          {
            type: ScribeAnswer.Type.Change,
            fact: refinedFact.id,
            label: suite.RowanLabel,
            category: suite.RuleCategory,
            target: null,
            text: suite.ChangedWritText,
            position: suite.Three,
          },
        ],
        { messages: [messages[suite.Two]], origin: ScribeLogCore.Origin.Story },
      );
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      const changedFact = state.facts.find((fact) => fact.text === suite.ChangedWritText);
      assert.equal(changedFact.scope, scopes.Domain);
      assert.deepEqual(changedFact.domains, [suite.CathedralDomain]);

      const eyesFact = state.facts.find((fact) => fact.text === suite.PinBlueEyes);
      const keptEntries = ScribeLogCore.keepFirst(log, {
        ...state,
        conflicts: [{ established: eyesFact.id }],
      });
      assert.equal(keptEntries.length, suite.One);
      assert.equal(keptEntries[suite.Zero].operations[suite.Zero].scope, scopes.Scene);
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      const keptEyesFact = state.facts.find((fact) => fact.text === suite.PinBlueEyes && fact.pinned);
      assert.notEqual(keptEyesFact, undefined);
      assert.equal(keptEyesFact.scope, scopes.Scene);

      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.Pin,
        subject: suite.SubjectOne,
        category: suite.BuildCategory,
        target: null,
        text: suite.BuildSlenderText,
        scope: scopes.Domain,
        domains: [suite.CathedralDomain, suite.LawDomain],
      });
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      const madePinFact = state.facts.find((fact) => fact.text === suite.BuildSlenderText);
      assert.equal(madePinFact.made, true);
      assert.equal(madePinFact.scope, scopes.Domain);
      assert.deepEqual(madePinFact.domains, [suite.CathedralDomain, suite.LawDomain]);

      assert.throws(() => {
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: suite.SubjectOne,
          category: suite.TraitCategory,
          target: null,
          text: suite.NewFactText,
          hidden: false,
          scope: suite.InvalidScopeValue,
          cite: null,
          position: suite.Zero,
        });
      });
      assert.throws(() => {
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: suite.SubjectOne,
          category: suite.TraitCategory,
          target: null,
          text: suite.NewFactText,
          hidden: false,
          scope: scopes.Hidden,
          cite: null,
          position: suite.Zero,
        });
      });
      assert.throws(() => {
        ScribeLogCore.rule(log, state, {
          type: ScribeLogCore.Ruling.AddFact,
          subject: suite.SubjectOne,
          category: suite.TraitCategory,
          target: null,
          text: suite.NewFactText,
          scope: scopes.Domain,
          domains: [],
          cite: null,
          position: suite.Zero,
        });
      });

      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: suite.SubjectOne,
        category: suite.RuleCategory,
        target: null,
        text: suite.NewFactText,
        scope: scopes.Domain,
        domains: [suite.ArcaneDomain],
        reported: true,
        cite: null,
        position: suite.Zero,
      });
      state = ScribeReplay.run(log, order, null, null, null, null, messages);
      const reportedDomainFact = state.facts.find((fact) => fact.text === suite.NewFactText);
      assert.equal(reportedDomainFact.status, ScribeReplay.Status.Reported);
      assert.equal(reportedDomainFact.scope, scopes.Domain);

      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: suite.Zero, dirty: false });
      const turnPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.ShopUserText, sceneNumber: suite.One, witnessIds: [rowan.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: rowan.id, speakerName: rowan.name, text: suite.ShopUserText },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ShopSummary, sceneNumber: suite.One, witnessIds: [rowan.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: ScribeIntakeAdapter.Settings.NarratorName, text: suite.ShopSummary }],
        nextSceneState: campaign.sceneState,
      });
      const [pinFinding, addFactFinding] = store.insertFindings(campaign.id, turnPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.SubjectOne,
          subjectName: suite.RowanLabel,
          factId: madePinFact.id,
          category: suite.BuildCategory,
          bookText: suite.BuildSlenderText,
          quote: suite.BuildBroadText,
          summary: suite.BuildBroadText,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.SubjectOne,
          subjectName: suite.RowanLabel,
          factId: reportedDomainFact.id,
          category: suite.RuleCategory,
          bookText: suite.NewFactText,
          quote: suite.ReplacementWritText,
          summary: suite.ReplacementWritText,
        },
      ]);

      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, scribeService });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: pinFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.BuildBroadText,
      });
      pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: addFactFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.ReplacementWritText,
      });

      const afterResolve = scribeService.loadState(campaign.id).state;
      const resolvedPin = afterResolve.facts.find(
        (fact) => fact.text === suite.BuildBroadText && fact.status === ScribeReplay.Status.InForce,
      );
      assert.notEqual(resolvedPin, undefined);
      assert.equal(resolvedPin.scope, scopes.Domain);
      assert.deepEqual(resolvedPin.domains, [suite.CathedralDomain, suite.LawDomain]);

      const resolvedAdded = afterResolve.facts.find(
        (fact) => fact.text === suite.ReplacementWritText && fact.status === ScribeReplay.Status.InForce,
      );
      assert.notEqual(resolvedAdded, undefined);
      assert.equal(resolvedAdded.scope, scopes.Domain);
      assert.deepEqual(resolvedAdded.domains, [suite.ArcaneDomain]);
    } finally {
      store.close();
    }
  });

  it(RP34_TASK1_SUITE.TestTurn192And194Regression, async () => {
    const suite = RP34_TASK1_SUITE;
    const { store, campaign, rowan } = createSeededCampaign();
    try {
      const corve = store.createCharacter(campaign.id, {
        slug: suite.CorveSlug,
        scribeSubjectId: null,
        name: suite.CorveLabel,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      const bystander = store.createCharacter(campaign.id, {
        slug: suite.BystanderSlug,
        scribeSubjectId: null,
        name: suite.BystanderLabel,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandleAldous,
        name: suite.AldousLabel,
        role: suite.NpcRoleAcolyte,
        presence: EncounterNpcPresence.Active,
        knowledgeDomains: [suite.CathedralDomain],
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.ShopUserText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, corve.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.ShopUserText,
          witnessIds: [rowan.id, corve.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.ShopAssistantText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, corve.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corve.id,
            speakerName: corve.name,
            text: suite.ShopAssistantText,
            witnessIds: [rowan.id, corve.id],
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.One,
          location: suite.ShopLocation,
          sceneType: SceneType.Private,
          presentIds: [rowan.id, corve.id],
          remoteIds: [],
        },
      });

      const scribeReply = [
        suite.SubjectsHeader.trim(),
        suite.CathedralSubjectLine,
        suite.AldousSubjectLine,
        suite.FactsHeader.trim(),
        suite.ShopFactOneLine,
        suite.ShopFactTwoLine,
        suite.ShopFactThreeLine,
      ].join(suite.LineBreak);
      const { client: scribeClient } = createFakeClient([scribeReply], { store });
      const scribeService = new ScribeService({ store, client: scribeClient });
      await scribeService.updateMemory({ campaignId: campaign.id });

      const loadedAfterShop = scribeService.loadState(campaign.id);
      const fPublic = loadedAfterShop.state.facts.find((fact) => fact.text === suite.SealsText);
      const fDomain = loadedAfterShop.state.facts.find((fact) => fact.text === suite.WritRuleText);
      const fScene = loadedAfterShop.state.facts.find((fact) => fact.text === suite.ForgedPassText);
      assert.notEqual(fPublic, undefined);
      assert.notEqual(fDomain, undefined);
      assert.notEqual(fScene, undefined);

      const aldousSubject = loadedAfterShop.state.subjects.find(
        (subject) => subject.mergedInto === null && subject.label === suite.AldousLabel,
      );
      assert.notEqual(aldousSubject, undefined);
      assert.deepEqual(loadedAfterShop.state.subjectDomains[aldousSubject.id], [suite.CathedralDomain]);
      assert.equal(ScribeKnowledge.knows(loadedAfterShop.state, aldousSubject.id, fPublic), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterShop.state, aldousSubject.id, fDomain), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterShop.state, aldousSubject.id, fScene), false);

      const gatePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.GateUserText,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, bystander.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.GateUserText,
          witnessIds: [rowan.id, bystander.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: `${suite.GateAldousReply}${suite.Space}${suite.GateBystanderReply}`,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, bystander.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: suite.AldousLabel,
            text: suite.GateAldousReply,
            witnessIds: [rowan.id, bystander.id],
          },
          {
            speakerType: SpeakerType.Character,
            characterId: bystander.id,
            speakerName: bystander.name,
            text: suite.GateBystanderReply,
            witnessIds: [rowan.id, bystander.id],
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.Two,
          location: suite.GateLocation,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, bystander.id],
          remoteIds: [],
        },
      });

      let capturedPedantUserPrompt = suite.EmptyText;
      const leakLine = `${fScene.id}${suite.PipeSep}${suite.AldousLabel}${suite.PipeSep}${suite.ForgedPassQuote}`;
      const { client: pedantClient } = createFakeClient(
        [
          (payload) => {
            capturedPedantUserPrompt = payload.messages[suite.One].content;
            return `${suite.PedantLeakHeader}${leakLine}`;
          },
        ],
        { store },
      );
      const pedantService = new PedantService({ store, client: pedantClient, scribeService });
      const checkFindings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: gatePair.assistantTurn,
      });

      assert.equal(PedantService.Prompt.includes(suite.PedantSceneOnlySuffix), true);
      assert.equal(PedantService.Prompt.includes(suite.PedantHiddenSuffix), true);

      assert.equal(capturedPedantUserPrompt.includes(`${suite.AldousDoesNotKnowPrefix}${fPublic.id}`), false);
      assert.equal(capturedPedantUserPrompt.includes(`${suite.AldousDoesNotKnowPrefix}${fDomain.id}`), false);
      assert.equal(capturedPedantUserPrompt.includes(`${suite.AldousDoesNotKnowPrefix}${fScene.id}`), true);

      assert.equal(capturedPedantUserPrompt.includes(`${suite.BystanderDoesNotKnowPrefix}${fPublic.id}`), false);
      assert.equal(capturedPedantUserPrompt.includes(`${suite.BystanderDoesNotKnowPrefix}${fDomain.id}`), true);

      assert.equal(capturedPedantUserPrompt.includes(suite.PedantSceneOnlySuffix), true);
      assert.equal(capturedPedantUserPrompt.includes(suite.PedantDomainCathedralSuffix), true);

      assert.equal(checkFindings.length, suite.One);
      assert.equal(checkFindings[suite.Zero].kind, FindingKind.SecretLeak);
      assert.equal(checkFindings[suite.Zero].factId, fScene.id);
    } finally {
      store.close();
    }
  });
});

const RP34_TASK2_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  EmptyText: '',
  WhitespaceText: '   ',
  Newline: '\n',
  PlayerName: 'Rowan',
  CathedralLabel: 'Cathedral',
  CathedralKind: 'place',
  CategoryFeature: 'feature',
  CategoryRule: 'rule',
  CategoryBackground: 'background',
  PublicText: 'public inquiry seals posted at the Gate',
  DomainText: 'inquisitors answer only to the Arch-Abbot',
  SceneText: 'secret meeting held behind the vestry door',
  HiddenText: 'hidden cipher carved under the altar',
  WidenedDomainText: 'proclaimed charter now posted across town',
  CathedralDomain: 'cathedral',
  LawDomain: 'law',
  ArcaneDomain: 'arcane',
  GuildDomain: 'guild',
  UpperPaddedCathedral: '  Cathedral ',
  UpperLaw: 'LAW',
  ExpectedNormalizedDomainsLine: 'KNOWLEDGE DOMAINS:\narcane, cathedral, law',
  ExpectedAllFourSourcesLine: 'KNOWLEDGE DOMAINS:\narcane, cathedral, guild, law',
  ExpectedLedgerSceneSuffix: ' scene',
  ExpectedLedgerHiddenSuffix: ' hidden',
  ExpectedLedgerDomainSuffix: ' domain: cathedral, law',
  PromptDomainTemplate: 'Label | category | statement | domain: tag1, tag2 | #n',
  PromptSceneTemplate: 'Label | category | statement | scene | #n',
  PromptWrongExampleMarker: 'Wrong (indoors public decree marked scene):',
  PromptKnowledgeDomainsMention: 'KNOWLEDGE DOMAINS',
  PremiseText: 'A shadowed cathedral city.',
  StretchMessageId: 'msg-1',
  StretchText: 'Rowan examines the Cathedral ledger.',
  NoteText: 'Note about the Cathedral seals.',
  GlossaryTerm: 'Silver Charter',
  GlossaryDef: 'Ancient civic treaty.',
  CastSlug: 'corve',
  CastName: 'Master Corve',
  NpcHandle: 'brother-aldous',
  NpcName: 'Brother Aldous',
  NpcRole: 'Lay-brother',
  ShopLocation: 'Apothecary',
  UserText: 'Rowan asks Master Corve about the Cathedral charter.',
  AssistantText: 'Master Corve nods toward the bell tower.',
  TellInstruction: 'Record that the Cathedral charter binds the wardens.',
  EmptyReply: '(none)',
  ScribeDomainReply: '=== SUBJECTS\nCathedral | place\n=== FACTS\nCathedral | rule | inquisitors answer only to the Arch-Abbot | domain: cathedral | #2',
  SubjectIdOne: 'S1',
  SubjectIdTwo: 'S2',
  FactIdOne: 'F1',
  FactIdTwo: 'F2',
  FactIdThree: 'F3',
  FactIdFour: 'F4',
  FactIdFive: 'F5',
});

describe('RP #34 Task 2: ScribeAnalyzer prompts, LEDGER scope markers & ScribeService domain forwarding', () => {
  it('documents all 4 scopes in prompts, emits KNOWLEDGE DOMAINS conditionally, and formats LEDGER scope markers', () => {
    const suite = RP34_TASK2_SUITE;
    const scopes = ScribeAnswer.Scope;
    const headings = ScribeAnalyzer.Settings.Headings;

    assert.equal(ScribeAnalyzer.StoryPrompt.includes(suite.PromptDomainTemplate), true);
    assert.equal(ScribeAnalyzer.StoryPrompt.includes(suite.PromptSceneTemplate), true);
    assert.equal(ScribeAnalyzer.StoryPrompt.includes(suite.PromptWrongExampleMarker), true);
    assert.equal(ScribeAnalyzer.StoryPrompt.includes(suite.PromptKnowledgeDomainsMention), true);
    assert.equal(ScribeAnalyzer.NotesPrompt.includes(suite.PromptDomainTemplate), true);
    assert.equal(ScribeAnalyzer.NotesPrompt.includes(suite.PromptSceneTemplate), true);
    assert.equal(ScribeAnalyzer.NotesPrompt.includes(suite.PromptKnowledgeDomainsMention), true);

    const state = {
      subjects: [
        { id: suite.SubjectIdOne, label: suite.PlayerName, name: suite.PlayerName, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
        { id: suite.SubjectIdTwo, label: suite.CathedralLabel, name: suite.CathedralLabel, kind: suite.CathedralKind, aka: [], mergedInto: null },
      ],
      facts: [
        {
          id: suite.FactIdOne,
          subject: suite.SubjectIdTwo,
          category: suite.CategoryFeature,
          target: null,
          targetText: null,
          text: suite.PublicText,
          position: suite.One,
          origin: ScribeLogCore.Origin.Story,
          status: ScribeReplay.Status.InForce,
          pinned: false,
          hidden: false,
          scope: scopes.Public,
          domains: [],
          widened: null,
        },
        {
          id: suite.FactIdTwo,
          subject: suite.SubjectIdTwo,
          category: suite.CategoryRule,
          target: null,
          targetText: null,
          text: suite.DomainText,
          position: suite.One,
          origin: ScribeLogCore.Origin.Story,
          status: ScribeReplay.Status.InForce,
          pinned: false,
          hidden: false,
          scope: scopes.Domain,
          domains: [suite.CathedralDomain, suite.LawDomain],
          widened: null,
        },
        {
          id: suite.FactIdThree,
          subject: suite.SubjectIdTwo,
          category: suite.CategoryBackground,
          target: null,
          targetText: null,
          text: suite.SceneText,
          position: suite.One,
          origin: ScribeLogCore.Origin.Story,
          status: ScribeReplay.Status.InForce,
          pinned: false,
          hidden: false,
          scope: scopes.Scene,
          domains: [],
          widened: null,
        },
        {
          id: suite.FactIdFour,
          subject: suite.SubjectIdTwo,
          category: suite.CategoryFeature,
          target: null,
          targetText: null,
          text: suite.HiddenText,
          position: suite.One,
          origin: ScribeLogCore.Origin.Story,
          status: ScribeReplay.Status.InForce,
          pinned: false,
          hidden: true,
          scope: scopes.Hidden,
          domains: [],
          widened: null,
        },
        {
          id: suite.FactIdFive,
          subject: suite.SubjectIdTwo,
          category: suite.CategoryFeature,
          target: null,
          targetText: null,
          text: suite.WidenedDomainText,
          position: suite.One,
          origin: ScribeLogCore.Origin.Story,
          status: ScribeReplay.Status.InForce,
          pinned: false,
          hidden: false,
          scope: scopes.Domain,
          domains: [suite.CathedralDomain],
          widened: ScribeLogCore.Settings.Everyone,
        },
      ],
      scenes: [],
      nights: [],
      threads: [],
      stale: [],
    };
    const stretch = [
      {
        id: suite.StretchMessageId,
        position: suite.Two,
        role: TurnRole.User,
        text: suite.StretchText,
        blocks: [{ blockNumber: suite.One, speaker: suite.PlayerName, text: suite.StretchText, isAway: false }],
      },
    ];

    const withDomains = ScribeAnalyzer.input(
      state,
      suite.PlayerName,
      stretch,
      null,
      suite.PremiseText,
      suite.EmptyText,
      [suite.UpperLaw, suite.UpperPaddedCathedral, suite.ArcaneDomain, suite.CathedralDomain],
    );
    assert.equal(withDomains.includes(suite.ExpectedNormalizedDomainsLine), true);
    assert.equal(
      withDomains.indexOf(headings.Premise) < withDomains.indexOf(headings.KnowledgeDomains),
      true,
    );
    assert.equal(
      withDomains.indexOf(headings.KnowledgeDomains) < withDomains.indexOf(headings.Subjects),
      true,
    );

    const ledgerLines = withDomains.split(suite.Newline);
    const publicLine = ledgerLines.find((line) => line.startsWith(suite.FactIdOne));
    const domainLine = ledgerLines.find((line) => line.startsWith(suite.FactIdTwo));
    const sceneLine = ledgerLines.find((line) => line.startsWith(suite.FactIdThree));
    const hiddenLine = ledgerLines.find((line) => line.startsWith(suite.FactIdFour));
    const widenedLine = ledgerLines.find((line) => line.startsWith(suite.FactIdFive));
    assert.equal(publicLine.endsWith(suite.ExpectedLedgerHiddenSuffix), false);
    assert.equal(publicLine.endsWith(suite.ExpectedLedgerSceneSuffix), false);
    assert.equal(publicLine.includes(ScribeAnalyzer.Settings.DomainPrefix), false);
    assert.equal(domainLine.endsWith(suite.ExpectedLedgerDomainSuffix), true);
    assert.equal(sceneLine.endsWith(suite.ExpectedLedgerSceneSuffix), true);
    assert.equal(hiddenLine.endsWith(suite.ExpectedLedgerHiddenSuffix), true);
    assert.equal(widenedLine.includes(ScribeAnalyzer.Settings.DomainPrefix), false);

    const withoutDomains = ScribeAnalyzer.input(
      state,
      suite.PlayerName,
      stretch,
      null,
      suite.PremiseText,
      suite.EmptyText,
      [suite.WhitespaceText],
    );
    assert.equal(withoutDomains.includes(headings.KnowledgeDomains), false);

    const notesWithDomains = ScribeAnalyzer.notesInput(
      state,
      suite.PlayerName,
      [{ text: suite.NoteText, position: suite.One }],
      suite.PremiseText,
      suite.EmptyText,
      [suite.UpperLaw, suite.CathedralDomain, suite.ArcaneDomain],
    );
    assert.equal(notesWithDomains.includes(suite.ExpectedNormalizedDomainsLine), true);
    assert.equal(notesWithDomains.includes(suite.ExpectedLedgerDomainSuffix), true);
    assert.equal(notesWithDomains.includes(suite.ExpectedLedgerSceneSuffix), true);

    const notesWithoutDomains = ScribeAnalyzer.notesInput(
      state,
      suite.PlayerName,
      [{ text: suite.NoteText, position: suite.One }],
      suite.PremiseText,
      suite.EmptyText,
      [],
    );
    assert.equal(notesWithoutDomains.includes(headings.KnowledgeDomains), false);
  });

  it('forwards campaign domains across glossary, cast, encounter NPCs, and Scribe domain facts in updateMemory and tellPreview', async () => {
    const suite = RP34_TASK2_SUITE;
    const { store, campaign, rowan } = createSeededCampaign();
    try {
      store.createGlossaryEntry(campaign.id, {
        term: suite.GlossaryTerm,
        definition: suite.GlossaryDef,
        knowledgeDomains: [suite.ArcaneDomain],
      });
      const corve = store.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        scribeSubjectId: null,
        name: suite.CastName,
        aliases: [],
        isPlayer: false,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
        knowledgeDomains: [suite.GuildDomain],
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        role: suite.NpcRole,
        presence: EncounterNpcPresence.Active,
        knowledgeDomains: [suite.LawDomain],
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, corve.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserText,
          witnessIds: [rowan.id, corve.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.AssistantText,
          sceneNumber: suite.One,
          witnessIds: [rowan.id, corve.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: corve.id,
            speakerName: corve.name,
            text: suite.AssistantText,
            witnessIds: [rowan.id, corve.id],
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          sceneNumber: suite.One,
          location: suite.ShopLocation,
          sceneType: SceneType.Public,
          presentIds: [rowan.id, corve.id],
          remoteIds: [],
        },
      });

      const capturedPrompts = [];
      const { client } = createFakeClient(
        [
          (payload) => {
            capturedPrompts.push(payload.messages[suite.One].content);
            return suite.ScribeDomainReply;
          },
          (payload) => {
            capturedPrompts.push(payload.messages[suite.One].content);
            return suite.EmptyReply;
          },
        ],
        { store },
      );

      const scribeService = new ScribeService({ store, client });
      await scribeService.updateMemory({ campaignId: campaign.id });
      await scribeService.tellPreview({ campaignId: campaign.id, instruction: suite.TellInstruction });

      assert.equal(capturedPrompts.length, suite.Two);
      assert.equal(capturedPrompts[suite.Zero].includes(ScribeAnalyzer.Settings.Headings.KnowledgeDomains), true);
      assert.equal(capturedPrompts[suite.Zero].includes(suite.ArcaneDomain), true);
      assert.equal(capturedPrompts[suite.Zero].includes(suite.GuildDomain), true);
      assert.equal(capturedPrompts[suite.Zero].includes(suite.LawDomain), true);

      assert.equal(capturedPrompts[suite.One].includes(suite.ExpectedAllFourSourcesLine), true);
    } finally {
      store.close();
    }
  });
});

describe('RP #36 Task 1: ScribeReplay Moving auto-replacement and RetireMigratedFact', () => {
  const rp36Suite = Object.freeze({
    SubjectOneId: 'S1',
    SubjectOneLabel: 'Frost',
    SubjectTwoId: 'S2',
    SubjectTwoLabel: 'Lysandra',
    CharacterKind: 'character',
    LocationCategory: 'location',
    StatusCategory: 'status',
    RoleCategory: 'role',
    RelationCategory: 'relation',
    BelongingCategory: 'belonging',
    HairCategory: 'hair',
    TurnOneId: 'turn-rp36-1',
    TurnTwoId: 'turn-rp36-2',
    TurnThreeId: 'turn-rp36-3',
    TurnFourId: 'turn-rp36-4',
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    VaultLocation: 'Glass-Fissure Vault',
    DenLocation: 'silt-crusher den',
    WicketLocation: 'registry wicket',
    CorrectedWicketLocation: 'north registry wicket',
    AtticLocation: 'attic wash-stand',
    RestedStatus: 'rested',
    WoundedStatus: 'wounded shoulder',
    BandagedStatus: 'wounded shoulder bandaged',
    ScoutRole: 'vault scout',
    QuartermasterRole: 'quartermaster',
    ClaimedAttribution: 'claimed',
    WitnessedAttribution: 'witnessed',
    ClaimedLocation: 'rumored harbor pier',
    HairSilver: 'silver',
    HairBlack: 'black',
    RelationAttitude: 'wary ally after the vault',
    RelationOath: 'swore to guard her ledger',
    CoinText: '300 silver coins by the wash-stand',
    CustomRetireReason: 'migrated to structured inventory',
    MissingFactId: 'F999',
    BlankReason: '   ',
    InvalidOperationPattern: /InvalidOperation/,
    ReferencePattern: /Reference/,
  });

  /**
   * @returns {{log: object, order: Array<{id: string, position: number}>}}
   */
  const buildTwoSubjectLog = () => {
    const log = ScribeLogCore.create();
    ScribeLogCore.fileBatch(log, [
      {
        type: ScribeAnswer.Type.Subject,
        subject: rp36Suite.SubjectOneId,
        label: rp36Suite.SubjectOneLabel,
        kind: rp36Suite.CharacterKind,
      },
      {
        type: ScribeAnswer.Type.Subject,
        subject: rp36Suite.SubjectTwoId,
        label: rp36Suite.SubjectTwoLabel,
        kind: rp36Suite.CharacterKind,
      },
    ]);
    log.nextSubject = rp36Suite.Three;
    const order = [
      { id: rp36Suite.TurnOneId, position: rp36Suite.One },
      { id: rp36Suite.TurnTwoId, position: rp36Suite.Two },
      { id: rp36Suite.TurnThreeId, position: rp36Suite.Three },
      { id: rp36Suite.TurnFourId, position: rp36Suite.Four },
    ];
    return { log, order };
  };

  /**
   * @param {object} log
   * @param {string} cite
   * @param {number} position
   * @param {object} operation
   * @returns {string}
   */
  const pushStoryOp = (log, cite, position, operation) => {
    const factId = operation.becomes ?? ScribeLogCore.nextFactId(log);
    const storedOp = operation.becomes
      ? operation
      : { ...operation, fact: factId };
    log.entries.push({
      sequence: log.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [cite],
      operations: [{ ...storedOp, cite, position, hidden: false }],
      withdrawn: false,
    });
    log.read[cite] = log.nextSequence;
    log.nextSequence += rp36Suite.One;
    log.revision += rp36Suite.One;
    return factId;
  };

  it('auto-replaces sequential location, status, and role facts on Fact, Change, Refine, and after EditFact while preserving Fixed decided and legacy relation', () => {
    const { log, order } = buildTwoSubjectLog();

    const locOne = pushStoryOp(log, rp36Suite.TurnOneId, rp36Suite.One, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.LocationCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.VaultLocation,
    });
    const locTwo = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.LocationCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.DenLocation,
    });
    const locThree = pushStoryOp(log, rp36Suite.TurnThreeId, rp36Suite.Three, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.LocationCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.WicketLocation,
    });
    const claimedLoc = pushStoryOp(log, rp36Suite.TurnThreeId, rp36Suite.Three, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.LocationCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.ClaimedLocation,
      evidence: {
        messageId: rp36Suite.TurnThreeId,
        attribution: rp36Suite.ClaimedAttribution,
        speaker: rp36Suite.SubjectTwoLabel,
      },
    });

    let state = ScribeReplay.run(log, order);
    assert.equal(state.facts.find((fact) => fact.id === locOne).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === locOne).replacedBy, locTwo);
    assert.equal(state.facts.find((fact) => fact.id === locTwo).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === locTwo).replacedBy, locThree);
    assert.equal(state.facts.find((fact) => fact.id === locThree).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.id === claimedLoc).status, ScribeReplay.Status.Reported);

    const locThreeFact = state.facts.find((fact) => fact.id === locThree);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: locThree,
      text: rp36Suite.CorrectedWicketLocation,
      expected: ScribeLogCore.editExpected(locThreeFact),
    });
    state = ScribeReplay.run(log, order);
    assert.equal(state.facts.find((fact) => fact.id === locThree).text, rp36Suite.CorrectedWicketLocation);
    assert.equal(state.facts.find((fact) => fact.id === locThree).status, ScribeReplay.Status.InForce);

    const locFour = pushStoryOp(log, rp36Suite.TurnFourId, rp36Suite.Four, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.LocationCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.AtticLocation,
    });
    state = ScribeReplay.run(log, order);
    assert.equal(state.facts.find((fact) => fact.id === locThree).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === locThree).replacedBy, locFour);
    assert.equal(state.facts.find((fact) => fact.id === locFour).status, ScribeReplay.Status.InForce);

    const statusOne = pushStoryOp(log, rp36Suite.TurnOneId, rp36Suite.One, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.StatusCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.RestedStatus,
    });
    const statusTwo = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Change,
      fact: statusOne,
      becomes: ScribeLogCore.nextFactId(log),
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.StatusCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.WoundedStatus,
    });
    const statusThree = pushStoryOp(log, rp36Suite.TurnThreeId, rp36Suite.Three, {
      type: ScribeAnswer.Type.Refine,
      fact: statusTwo,
      becomes: ScribeLogCore.nextFactId(log),
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.StatusCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.BandagedStatus,
    });
    const roleOne = pushStoryOp(log, rp36Suite.TurnOneId, rp36Suite.One, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.RoleCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.ScoutRole,
    });
    const roleTwo = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.RoleCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.QuartermasterRole,
    });

    const relOne = pushStoryOp(log, rp36Suite.TurnOneId, rp36Suite.One, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectTwoId,
      label: rp36Suite.SubjectTwoLabel,
      category: rp36Suite.RelationCategory,
      target: rp36Suite.SubjectOneId,
      targetText: rp36Suite.SubjectOneLabel,
      other: null,
      text: rp36Suite.RelationAttitude,
    });
    const relTwo = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectTwoId,
      label: rp36Suite.SubjectTwoLabel,
      category: rp36Suite.RelationCategory,
      target: rp36Suite.SubjectOneId,
      targetText: rp36Suite.SubjectOneLabel,
      other: null,
      text: rp36Suite.RelationOath,
    });

    state = ScribeReplay.run(log, order);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: rp36Suite.SubjectOneId,
      category: rp36Suite.HairCategory,
      target: null,
      text: rp36Suite.HairSilver,
      hidden: false,
      cite: null,
      position: rp36Suite.Zero,
      decided: true,
    });
    const conflictingHair = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectOneId,
      label: rp36Suite.SubjectOneLabel,
      category: rp36Suite.HairCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.HairBlack,
    });

    state = ScribeReplay.run(log, order);
    assert.equal(state.facts.find((fact) => fact.id === statusOne).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === statusTwo).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === statusThree).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.id === roleOne).status, ScribeReplay.Status.Replaced);
    assert.equal(state.facts.find((fact) => fact.id === roleTwo).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.id === relOne).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.id === relTwo).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.text === rp36Suite.HairSilver).status, ScribeReplay.Status.InForce);
    assert.equal(state.facts.find((fact) => fact.id === conflictingHair).status, ScribeReplay.Status.Reported);
  });

  it('retires regular, decided, and made=true facts cleanly via RetireMigratedFact', () => {
    const { log, order } = buildTwoSubjectLog();

    const coinFactId = pushStoryOp(log, rp36Suite.TurnOneId, rp36Suite.One, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectTwoId,
      label: rp36Suite.SubjectTwoLabel,
      category: rp36Suite.BelongingCategory,
      target: null,
      targetText: null,
      other: null,
      text: rp36Suite.CoinText,
    });
    const relFactId = pushStoryOp(log, rp36Suite.TurnTwoId, rp36Suite.Two, {
      type: ScribeAnswer.Type.Fact,
      subject: rp36Suite.SubjectTwoId,
      label: rp36Suite.SubjectTwoLabel,
      category: rp36Suite.RelationCategory,
      target: rp36Suite.SubjectOneId,
      targetText: rp36Suite.SubjectOneLabel,
      other: null,
      text: rp36Suite.RelationOath,
    });

    let state = ScribeReplay.run(log, order);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.EditFact,
      fact: relFactId,
      text: rp36Suite.RelationAttitude,
      expected: ScribeLogCore.editExpected(state.facts.find((fact) => fact.id === relFactId)),
    });
    state = ScribeReplay.run(log, order);
    const pinEntry = ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Pin,
      subject: rp36Suite.SubjectOneId,
      category: rp36Suite.HairCategory,
      target: null,
      text: rp36Suite.HairSilver,
      hidden: false,
    });
    const madeFactId = pinEntry.operations[rp36Suite.Zero].fact;
    state = ScribeReplay.run(log, order);
    assert.equal(state.facts.find((fact) => fact.id === madeFactId).made, true);
    assert.equal(state.facts.find((fact) => fact.id === madeFactId).status, ScribeReplay.Status.InForce);

    assert.throws(
      () => ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.RetireMigratedFact,
        fact: rp36Suite.MissingFactId,
      }),
      rp36Suite.ReferencePattern,
    );
    assert.throws(
      () => ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.RetireMigratedFact,
        fact: coinFactId,
        reason: rp36Suite.BlankReason,
      }),
      rp36Suite.InvalidOperationPattern,
    );

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.RetireMigratedFact,
      fact: coinFactId,
      reason: rp36Suite.CustomRetireReason,
    });
    state = ScribeReplay.run(log, order);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.RetireMigratedFact,
      fact: relFactId,
    });
    state = ScribeReplay.run(log, order);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.RetireMigratedFact,
      fact: madeFactId,
    });
    state = ScribeReplay.run(log, order);

    const retiredCoin = state.facts.find((fact) => fact.id === coinFactId);
    const retiredRel = state.facts.find((fact) => fact.id === relFactId);
    const retiredMade = state.facts.find((fact) => fact.id === madeFactId);

    assert.equal(retiredCoin.status, ScribeReplay.Status.Ended);
    assert.equal(retiredCoin.ended.reason, rp36Suite.CustomRetireReason);
    assert.equal(retiredRel.status, ScribeReplay.Status.Ended);
    assert.equal(retiredRel.ended.reason, ScribeLogCore.Settings.MigratedRetireReason);
    assert.equal(retiredMade.status, ScribeReplay.Status.Ended);
    assert.equal(retiredMade.ended.reason, ScribeLogCore.Settings.MigratedRetireReason);
  });
});

const RP37_TASK1_SCRIBE_SUITE = Object.freeze({
  SuiteName: 'RP #37 Task 1: WorldStateRoster, Lean Scribe Prompts, Repair Feedback & Decoupled Budgets',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  LowReplyReserve: 1200,
  TestWorldStateRosterBuildAndResolve: 'WorldStateRoster deduplicates Cast/NPC subjects, filters uncovered subjects, resolves S5/merged IDs to Cast/NPC/Subject, and rejects invalid options',
  TestWorldStateRosterFixRoundEdgeCases: 'WorldStateRoster prevents greedy alias absorption, preserves Brother Frost/Brother Reed subjects, prefers Cast over NPC, and prefers active over archived/departed',
  TestStoryPromptAndRepairFeedback: 'ScribeAnalyzer.storyPrompt separates migrated vs legacy rules, omits removed structured blocks, and ScribeRepairFeedback omits removed blocks',
  TestScribeServiceLeanMigratedVsLegacyAndBudget: 'ScribeService ignores low replyReserve (1200) on updateMemory and tellPreview, enforces migrated belonging/relation rejection via lean FormatRepair, and retains legacy categories on un-migrated campaigns',
  CastFrostId: 'char-frost-01',
  CastFrostName: 'Frost Stormcrown',
  CastFrostAlias: 'Frost',
  CastFrostSubjectId: 'S5',
  CastFrostMergedSubjectId: 'S9',
  CastLysandraId: 'char-lysandra-02',
  CastLysandraName: 'Lysandra Vane',
  CastLysandraAlias: 'Lys',
  CastUnlinkedId: 'char-unlinked-03',
  CastUnlinkedName: 'Caspian Hale',
  CastUnlinkedSubjectId: 'S12',
  NpcMorwenHandle: 'morwen',
  NpcMorwenName: 'Morwen',
  NpcMorwenSubjectId: 'S20',
  NpcMorwenAka: 'The Courier',
  SubjectBaronId: 'S30',
  SubjectBaronLabel: 'Baron Halloway',
  SubjectPlaceId: 'S31',
  SubjectPlaceLabel: 'Summer Home Vault',
  SubjectPlaceAka: 'East Vault',
  SubjectMissingId: 'S99',
  ExpectedFrostCastLine: 'Cast: Frost Stormcrown (aliases: Frost, Stormcrown)',
  ExpectedLysandraCastLine: 'Cast: Lysandra Vane (aliases: Lys)',
  ExpectedUnlinkedCastLine: 'Cast: Caspian Hale',
  ExpectedMorwenNpcLine: 'NPC: Morwen (@morwen) (aliases: The Courier)',
  ExpectedBaronSubjectLine: 'Subject: Baron Halloway | character',
  ExpectedPlaceSubjectLine: 'Subject: Summer Home Vault | place (aliases: East Vault)',
  FrostSubjectAka: 'Stormcrown',
  SubjectLinePrefix: 'Subject: ',
  UnknownOptionKey: 'extraUnknownKey',
  SymbolOptionKey: Symbol('badRosterOption'),
  BlankString: '   ',
  NonStringValue: 123,
  InvalidArrayValue: 'not-an-array',
  RemovedBlockMarkers: Object.freeze([
    '=== ITEMS',
    '=== RELATIONS',
    '=== PACTS',
    'SPLIT | I4',
  ]),
  LegacyOnlyPromptMarkers: Object.freeze([
    'belonging (something they own and keep)',
    'relation to <Label>',
    'Halvard | relation to Kira | she slapped him',
    '(check: the other side has changed)',
    'a title, a belonging, a scar, a lasting wound, or a changed relation',
  ]),
  MigratedPromptMarkers: Object.freeze([
    'a title, a scar, or a lasting wound.',
    'Physical belongings, standing relationships, and oaths/pacts are tracked by a separate World-State updater; do not file them in === FACTS.',
  ]),
  Rule7BaseMarker: 'For location, status, and role you need no id',
  AbilityAntiBloatMarker: 'one-off tip',
  ForbiddenCategories: Object.freeze(['belonging', 'relation']),
  SampleBaseLines: Object.freeze(['Follow pipe format.']),
  InvalidForbidValue: 'belonging',
  RemovedStructuredReply: [
    '=== ITEMS',
    'ADD | Silver coins | holder: Rowan | 50 silver coins | #1',
    '=== RELATIONS',
    'SET | Rowan | Mara | trusted allies | #1',
    '=== PACTS',
    'ADD | Rowan | Mara | split the salvage | #1',
  ].join('\n'),
  ForbiddenFactsReply: [
    '=== FACTS',
    'Rowan | belonging | brass tide-compass | #1',
    'Mara | relation to Rowan | wary ally | #1',
  ].join('\n'),
  MixedForbiddenReply: [
    '=== FACTS',
    'Rowan | background | grew up along the salt docks | #1',
    'Rowan | belonging | carries a brass tide-compass | #1',
  ].join('\n'),
  RepairedFactReply: [
    '=== FACTS',
    'Rowan | background | survived the harbor storm | #1',
  ].join('\n'),
  LegacyBelongingReply: [
    '=== FACTS',
    'Rowan | belonging | carries a weathered tide-compass | #1',
  ].join('\n'),
  TellInstruction: 'Rowan speaks fluent dockside cant.',
  TellReply: [
    '=== FACTS',
    'Rowan | ability | fluent in dockside cant | #1',
  ].join('\n'),
  BelongingCategory: 'belonging',
  ExpectedKeptBackground: 'grew up along the salt docks',
  ExpectedRepairedBackground: 'survived the harbor storm',
  ExpectedLegacyBelonging: 'carries a weathered tide-compass',
  FixRoundRoster: Object.freeze({
    EvelynId: 'c-evelyn',
    EvelynName: 'Evelyn Reed',
    EvelynSubjectId: 'S1',
    EvelynAka: 'Lady Evelyn',
    MarcusId: 'c-marcus',
    MarcusName: 'Marcus Reed',
    MarcusSubjectId: 'S2',
    MarcusAka: 'Captain Marcus',
    SharedReedAlias: 'Reed',
    ExpectedEvelynLine: 'Cast: Evelyn Reed (aliases: Reed, Lady Evelyn)',
    ExpectedMarcusLine: 'Cast: Marcus Reed (aliases: Reed, Captain Marcus)',
    FrostSubjectId: 'S1',
    BrotherFrostSubjectId: 'S9',
    BrotherFrostLabel: 'Brother Frost',
    ExpectedBrotherFrostLine: 'Subject: Brother Frost | character (aliases: Frost)',
    MerchantReedHandle: 'merchant_reed',
    MerchantReedName: 'Reed',
    BrotherReedSubjectId: 'S11',
    BrotherReedLabel: 'Brother Reed',
    ExpectedBrotherReedLine: 'Subject: Brother Reed | character (aliases: Reed)',
    MiraCastId: 'c-mira',
    MiraName: 'Mira',
    MiraNpcHandle: 'mira_clerk',
    MiraSubjectId: 'S5',
    KiraArchivedId: 'c-kira-archived',
    KiraActiveId: 'c-kira-active',
    KiraName: 'Kira',
    KiraSubjectId: 'S7',
    TomaDepartedHandle: 'toma_departed',
    TomaActiveHandle: 'toma_active',
    TomaName: 'Toma',
    TomaSubjectId: 'S8',
  }),
});

describe(RP37_TASK1_SCRIBE_SUITE.SuiteName, () => {
  it(RP37_TASK1_SCRIBE_SUITE.TestWorldStateRosterBuildAndResolve, () => {
    const suite = RP37_TASK1_SCRIBE_SUITE;
    const subjects = [
      { id: suite.CastFrostSubjectId, label: suite.CastFrostName, kind: ScribeCategory.SubjectKinds.Character, aka: [suite.FrostSubjectAka], mergedInto: null },
      { id: suite.CastFrostMergedSubjectId, label: suite.CastFrostAlias, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: suite.CastFrostSubjectId },
      { id: suite.CastUnlinkedSubjectId, label: suite.CastUnlinkedName, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
      { id: suite.NpcMorwenSubjectId, label: suite.NpcMorwenName, kind: ScribeCategory.SubjectKinds.Character, aka: [suite.NpcMorwenAka], mergedInto: null },
      { id: suite.SubjectBaronId, label: suite.SubjectBaronLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
      { id: suite.SubjectPlaceId, label: suite.SubjectPlaceLabel, kind: ScribeCategory.SubjectKinds.Place, aka: [suite.SubjectPlaceAka], mergedInto: null },
    ];
    const state = { subjects };
    const characters = [
      { id: suite.CastFrostId, name: suite.CastFrostName, aliases: [suite.CastFrostAlias], scribeSubjectId: suite.CastFrostMergedSubjectId, archived: false },
      { id: suite.CastLysandraId, name: suite.CastLysandraName, aliases: [suite.CastLysandraAlias], scribeSubjectId: null, archived: false },
      { id: suite.CastUnlinkedId, name: suite.CastUnlinkedName, aliases: [], scribeSubjectId: null, archived: true },
    ];
    const encounterNpcs = [
      { handle: suite.NpcMorwenHandle, name: suite.NpcMorwenName, presence: EncounterNpcPresence.Active },
    ];

    const fullLines = WorldStateRoster.buildLines({ characters, encounterNpcs, subjects, state });
    assert.equal(Object.isFrozen(fullLines), true);
    assert.deepEqual(fullLines, [
      suite.ExpectedFrostCastLine,
      suite.ExpectedLysandraCastLine,
      suite.ExpectedUnlinkedCastLine,
      suite.ExpectedMorwenNpcLine,
      suite.ExpectedBaronSubjectLine,
      suite.ExpectedPlaceSubjectLine,
    ]);
    const subjectLines = fullLines.filter((line) => line.startsWith(suite.SubjectLinePrefix));
    assert.equal(subjectLines.some((line) => line.includes(suite.CastFrostName)), false);
    assert.equal(subjectLines.some((line) => line.includes(suite.CastUnlinkedName)), false);
    assert.equal(subjectLines.some((line) => line.includes(suite.NpcMorwenName)), false);

    const filteredLines = WorldStateRoster.buildLines({
      characters,
      encounterNpcs,
      subjects,
      state,
      filterSubjectIds: new Set([suite.SubjectPlaceId]),
    });
    assert.equal(filteredLines.includes(suite.ExpectedPlaceSubjectLine), true);
    assert.equal(filteredLines.includes(suite.ExpectedBaronSubjectLine), false);

    const resolvedFrost = WorldStateRoster.resolveSubjectIdToEntityRef(suite.CastFrostSubjectId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedFrost, {
      kind: EntityRefKind.Character,
      ref: suite.CastFrostId,
      label: suite.CastFrostName,
    });

    const resolvedMergedFrost = WorldStateRoster.resolveSubjectIdToEntityRef(suite.CastFrostMergedSubjectId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedMergedFrost, resolvedFrost);

    const resolvedMorwen = WorldStateRoster.resolveSubjectIdToEntityRef(suite.NpcMorwenSubjectId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedMorwen, {
      kind: EntityRefKind.Npc,
      ref: suite.NpcMorwenHandle,
      label: suite.NpcMorwenName,
    });

    const resolvedUnlinkedCast = WorldStateRoster.resolveSubjectIdToEntityRef(suite.CastUnlinkedSubjectId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedUnlinkedCast, {
      kind: EntityRefKind.Character,
      ref: suite.CastUnlinkedId,
      label: suite.CastUnlinkedName,
    });

    const resolvedBaron = WorldStateRoster.resolveSubjectIdToEntityRef(suite.SubjectBaronId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedBaron, {
      kind: EntityRefKind.Subject,
      ref: suite.SubjectBaronId,
      label: suite.SubjectBaronLabel,
    });

    const resolvedMissing = WorldStateRoster.resolveSubjectIdToEntityRef(suite.SubjectMissingId, {
      state,
      characters,
      encounterNpcs,
      subjects,
    });
    assert.deepEqual(resolvedMissing, {
      kind: EntityRefKind.Subject,
      ref: suite.SubjectMissingId,
      label: suite.SubjectMissingId,
    });

    assert.throws(() => WorldStateRoster.buildLines(null), TypeError);
    assert.throws(() => WorldStateRoster.buildLines({ [suite.UnknownOptionKey]: true }), TypeError);
    assert.throws(() => WorldStateRoster.buildLines({ [suite.SymbolOptionKey]: true }), TypeError);
    assert.throws(() => WorldStateRoster.buildLines({ characters: suite.InvalidArrayValue }), TypeError);
    assert.throws(() => WorldStateRoster.buildLines({ filterSubjectIds: suite.InvalidArrayValue }), TypeError);
    assert.throws(() => WorldStateRoster.resolveSubjectIdToEntityRef(suite.NonStringValue), TypeError);
    assert.throws(() => WorldStateRoster.resolveSubjectIdToEntityRef(suite.BlankString), RangeError);
    assert.throws(
      () => WorldStateRoster.resolveSubjectIdToEntityRef(suite.CastFrostSubjectId, { [suite.UnknownOptionKey]: true }),
      TypeError,
    );
    assert.throws(
      () => WorldStateRoster.resolveSubjectIdToEntityRef(suite.CastFrostSubjectId, { [suite.SymbolOptionKey]: true }),
      TypeError,
    );
  });

  it(RP37_TASK1_SCRIBE_SUITE.TestWorldStateRosterFixRoundEdgeCases, () => {
    const suite = RP37_TASK1_SCRIBE_SUITE;
    const fix = suite.FixRoundRoster;

    const reedSubjects = [
      { id: fix.EvelynSubjectId, label: fix.EvelynName, kind: ScribeCategory.SubjectKinds.Character, aka: [fix.EvelynAka], mergedInto: null },
      { id: fix.MarcusSubjectId, label: fix.MarcusName, kind: ScribeCategory.SubjectKinds.Character, aka: [fix.MarcusAka], mergedInto: null },
    ];
    const reedCharacters = [
      { id: fix.EvelynId, name: fix.EvelynName, aliases: [fix.SharedReedAlias], scribeSubjectId: fix.EvelynSubjectId, archived: false },
      { id: fix.MarcusId, name: fix.MarcusName, aliases: [fix.SharedReedAlias], scribeSubjectId: fix.MarcusSubjectId, archived: false },
    ];
    const reedLines = WorldStateRoster.buildLines({
      characters: reedCharacters,
      subjects: reedSubjects,
      state: { subjects: reedSubjects },
    });
    assert.deepEqual(reedLines, [fix.ExpectedEvelynLine, fix.ExpectedMarcusLine]);

    const frostSubjects = [
      { id: fix.FrostSubjectId, label: suite.CastFrostName, kind: ScribeCategory.SubjectKinds.Character, aka: [suite.CastFrostAlias], mergedInto: null },
      { id: fix.BrotherFrostSubjectId, label: fix.BrotherFrostLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [suite.CastFrostAlias], mergedInto: null },
    ];
    const frostCharacters = [
      { id: suite.CastFrostId, name: suite.CastFrostName, aliases: [suite.CastFrostAlias], scribeSubjectId: fix.FrostSubjectId, archived: false },
    ];
    const frostLines = WorldStateRoster.buildLines({
      characters: frostCharacters,
      subjects: frostSubjects,
      state: { subjects: frostSubjects },
    });
    assert.equal(frostLines.includes(fix.ExpectedBrotherFrostLine), true);
    assert.deepEqual(
      WorldStateRoster.resolveSubjectIdToEntityRef(fix.BrotherFrostSubjectId, {
        state: { subjects: frostSubjects },
        characters: frostCharacters,
        subjects: frostSubjects,
      }),
      {
        kind: EntityRefKind.Subject,
        ref: fix.BrotherFrostSubjectId,
        label: fix.BrotherFrostLabel,
      },
    );

    const npcReedSubjects = [
      { id: fix.BrotherReedSubjectId, label: fix.BrotherReedLabel, kind: ScribeCategory.SubjectKinds.Character, aka: [fix.SharedReedAlias], mergedInto: null },
    ];
    const npcReedList = [
      { handle: fix.MerchantReedHandle, name: fix.MerchantReedName, presence: EncounterNpcPresence.Active },
    ];
    const npcReedLines = WorldStateRoster.buildLines({
      encounterNpcs: npcReedList,
      subjects: npcReedSubjects,
      state: { subjects: npcReedSubjects },
    });
    assert.equal(npcReedLines.includes(fix.ExpectedBrotherReedLine), true);
    assert.deepEqual(
      WorldStateRoster.resolveSubjectIdToEntityRef(fix.BrotherReedSubjectId, {
        state: { subjects: npcReedSubjects },
        encounterNpcs: npcReedList,
        subjects: npcReedSubjects,
      }),
      {
        kind: EntityRefKind.Subject,
        ref: fix.BrotherReedSubjectId,
        label: fix.BrotherReedLabel,
      },
    );

    const miraSubjects = [
      { id: fix.MiraSubjectId, label: fix.MiraName, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
    ];
    const miraCharacters = [
      { id: fix.MiraCastId, name: fix.MiraName, aliases: [], scribeSubjectId: null, archived: false },
    ];
    const miraNpcs = [
      { handle: fix.MiraNpcHandle, name: fix.MiraName, presence: EncounterNpcPresence.Departed },
    ];
    assert.deepEqual(
      WorldStateRoster.resolveSubjectIdToEntityRef(fix.MiraSubjectId, {
        state: { subjects: miraSubjects },
        characters: miraCharacters,
        encounterNpcs: miraNpcs,
        subjects: miraSubjects,
      }),
      {
        kind: EntityRefKind.Character,
        ref: fix.MiraCastId,
        label: fix.MiraName,
      },
    );

    const prioritySubjects = [
      { id: fix.KiraSubjectId, label: fix.KiraName, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
      { id: fix.TomaSubjectId, label: fix.TomaName, kind: ScribeCategory.SubjectKinds.Character, aka: [], mergedInto: null },
    ];
    const kiraCharacters = [
      { id: fix.KiraArchivedId, name: fix.KiraName, aliases: [], scribeSubjectId: null, archived: true },
      { id: fix.KiraActiveId, name: fix.KiraName, aliases: [], scribeSubjectId: null, archived: false },
    ];
    const tomaNpcs = [
      { handle: fix.TomaDepartedHandle, name: fix.TomaName, presence: EncounterNpcPresence.Departed },
      { handle: fix.TomaActiveHandle, name: fix.TomaName, presence: EncounterNpcPresence.Active },
    ];
    assert.deepEqual(
      WorldStateRoster.resolveSubjectIdToEntityRef(fix.KiraSubjectId, {
        state: { subjects: prioritySubjects },
        characters: kiraCharacters,
        subjects: prioritySubjects,
      }),
      {
        kind: EntityRefKind.Character,
        ref: fix.KiraActiveId,
        label: fix.KiraName,
      },
    );
    assert.deepEqual(
      WorldStateRoster.resolveSubjectIdToEntityRef(fix.TomaSubjectId, {
        state: { subjects: prioritySubjects },
        encounterNpcs: tomaNpcs,
        subjects: prioritySubjects,
      }),
      {
        kind: EntityRefKind.Npc,
        ref: fix.TomaActiveHandle,
        label: fix.TomaName,
      },
    );
  });

  it(RP37_TASK1_SCRIBE_SUITE.TestStoryPromptAndRepairFeedback, () => {
    const suite = RP37_TASK1_SCRIBE_SUITE;
    const legacyPrompt = ScribeAnalyzer.storyPrompt();
    const migratedPrompt = ScribeAnalyzer.storyPrompt({ forbidCategories: suite.ForbiddenCategories });
    assert.equal(ScribeAnalyzer.StoryPrompt, legacyPrompt);

    for (const removedMarker of suite.RemovedBlockMarkers) {
      assert.equal(legacyPrompt.includes(removedMarker), false, removedMarker);
      assert.equal(migratedPrompt.includes(removedMarker), false, removedMarker);
      assert.equal(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Shape].includes(removedMarker), false, removedMarker);
      assert.equal(ScribeRepairFeedback.Settings.MigratedCategoryHint.includes(removedMarker), false, removedMarker);
      for (const repairLine of ScribeService.Settings.RepairLines) {
        assert.equal(repairLine.includes(removedMarker), false, removedMarker);
      }
    }
    for (const legacyMarker of suite.LegacyOnlyPromptMarkers) {
      assert.equal(legacyPrompt.includes(legacyMarker), true, legacyMarker);
      assert.equal(migratedPrompt.includes(legacyMarker), false, legacyMarker);
    }
    for (const migratedMarker of suite.MigratedPromptMarkers) {
      assert.equal(legacyPrompt.includes(migratedMarker), false, migratedMarker);
      assert.equal(migratedPrompt.includes(migratedMarker), true, migratedMarker);
    }
    assert.equal(legacyPrompt.includes(suite.Rule7BaseMarker), true);
    assert.equal(migratedPrompt.includes(suite.Rule7BaseMarker), true);
    assert.equal(migratedPrompt.includes(suite.AbilityAntiBloatMarker), true);

    assert.throws(() => ScribeAnalyzer.storyPrompt({ [suite.UnknownOptionKey]: true }), TypeError);
    assert.throws(() => ScribeAnalyzer.storyPrompt({ [suite.SymbolOptionKey]: true }), TypeError);
    assert.throws(() => ScribeAnalyzer.storyPrompt({ forbidCategories: suite.InvalidForbidValue }), TypeError);

    const parsedRemoved = ScribeAnswer.parseStory(suite.RemovedStructuredReply);
    assert.equal(parsedRemoved.rows.size, suite.Zero);
    assert.equal(parsedRemoved.refused.length > suite.Zero, true);

    const forbiddenParsed = ScribeAnswer.parseStory(suite.ForbiddenFactsReply, {
      forbidCategories: suite.ForbiddenCategories,
    });
    assert.equal(forbiddenParsed.rows.size, suite.Zero);
    assert.equal(forbiddenParsed.refused.length, suite.Two);
    assert.equal(forbiddenParsed.refused.every((entry) => entry.reason === ScribeAnswer.Reason.Category), true);

    const symbolObj = { [suite.SymbolOptionKey]: true };
    assert.throws(() => ScribeAnswer.parseStory(suite.ForbiddenFactsReply, { [suite.UnknownOptionKey]: true }), TypeError);
    assert.throws(() => ScribeAnswer.parseStory(suite.ForbiddenFactsReply, symbolObj), TypeError);
    assert.throws(() => ScribeAnswer.parseStory(suite.ForbiddenFactsReply, { forbidCategories: suite.InvalidForbidValue }), TypeError);
    assert.throws(
      () => ScribeRepairFeedback.buildInstructions({ baseLines: suite.SampleBaseLines, refused: [], [suite.UnknownOptionKey]: true }),
      TypeError,
    );
    assert.throws(
      () => ScribeRepairFeedback.buildInstructions({ baseLines: suite.SampleBaseLines, refused: [], ...symbolObj }),
      TypeError,
    );
    assert.throws(
      () => ScribeRepairFeedback.selectInstructions({ baseLines: suite.SampleBaseLines, refused: [], forbidCategories: suite.InvalidForbidValue }),
      TypeError,
    );
  });

  it(RP37_TASK1_SCRIBE_SUITE.TestScribeServiceLeanMigratedVsLegacyAndBudget, async () => {
    const suite = RP37_TASK1_SCRIBE_SUITE;
    const expectedScribeMaxTokens = ScribeService.Settings.MaxOutputTokens + Math.min(
      OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
      ScribeService.Settings.MaxReasoningHeadroom,
    );

    const { store, campaign, rowan, mara } = createBudgetCampaign({ replyReserve: suite.LowReplyReserve });
    try {
      seedSubjects({ store, campaign, characters: [rowan, mara] });
      importTurnRun({
        store,
        campaign,
        rowan,
        mara,
        firstNumber: suite.One,
        count: suite.One,
        bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
      });

      const { client, calls } = createFakeClient(
        [suite.ForbiddenFactsReply, suite.RepairedFactReply, suite.TellReply],
        { store },
      );
      const scribeService = new ScribeService({ store, client });
      const repairedResult = await scribeService.updateMemory({ campaignId: campaign.id });
      await scribeService.tellPreview({ campaignId: campaign.id, instruction: suite.TellInstruction });

      assert.equal(repairedResult.updated, true);
      assert.equal(calls.length, suite.Three);
      for (const call of calls) {
        assert.equal(call.max_tokens, expectedScribeMaxTokens);
      }
      assert.equal(calls[suite.Zero].messages[suite.Zero].content, BudgetSuite.MigratedStoryPrompt);
      const repairPrompt = calls[suite.One].messages[suite.One].content;
      assert.equal(repairPrompt.includes(ScribeRepairFeedback.Settings.MigratedCategoryHint), true);
      for (const removedMarker of suite.RemovedBlockMarkers) {
        assert.equal(repairPrompt.includes(removedMarker), false, removedMarker);
      }
      assert.equal(
        repairedResult.state.facts.some((fact) => fact.text === suite.ExpectedRepairedBackground),
        true,
      );

      const { store: mixedStore, campaign: mixedCamp, rowan: mixedRowan, mara: mixedMara } = createBudgetCampaign();
      try {
        seedSubjects({ store: mixedStore, campaign: mixedCamp, characters: [mixedRowan, mixedMara] });
        importTurnRun({
          store: mixedStore,
          campaign: mixedCamp,
          rowan: mixedRowan,
          mara: mixedMara,
          firstNumber: suite.One,
          count: suite.One,
          bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
        });
        const { client: mixedClient, calls: mixedCalls } = createFakeClient([suite.MixedForbiddenReply], {
          store: mixedStore,
        });
        const mixedResult = await new ScribeService({ store: mixedStore, client: mixedClient }).updateMemory({
          campaignId: mixedCamp.id,
        });
        assert.equal(mixedCalls.length, suite.One);
        assert.equal(
          mixedResult.state.facts.some((fact) => fact.text === suite.ExpectedKeptBackground),
          true,
        );
        assert.equal(
          mixedResult.state.facts.some((fact) => fact.category === suite.BelongingCategory),
          false,
        );
      } finally {
        mixedStore.close();
      }

      const { store: legacyStore, campaign: legacyCamp, rowan: legacyRowan, mara: legacyMara } = createBudgetCampaign();
      try {
        legacyStore.setCampaignWorldStateMigratedAt(legacyCamp.id, null);
        seedSubjects({ store: legacyStore, campaign: legacyCamp, characters: [legacyRowan, legacyMara] });
        importTurnRun({
          store: legacyStore,
          campaign: legacyCamp,
          rowan: legacyRowan,
          mara: legacyMara,
          firstNumber: suite.One,
          count: suite.One,
          bodyCharsFor: uniformBody(BudgetSuite.SmallBodyChars),
        });
        const { client: legacyClient, calls: legacyCalls } = createFakeClient([suite.LegacyBelongingReply], {
          store: legacyStore,
        });
        const legacyResult = await new ScribeService({ store: legacyStore, client: legacyClient }).updateMemory({
          campaignId: legacyCamp.id,
        });
        assert.equal(legacyCalls.length, suite.One);
        assert.equal(legacyCalls[suite.Zero].messages[suite.Zero].content, ScribeAnalyzer.StoryPrompt);
        assert.equal(
          legacyResult.state.facts.some((fact) => fact.category === suite.BelongingCategory && fact.text === suite.ExpectedLegacyBelonging),
          true,
        );
      } finally {
        legacyStore.close();
      }
    } finally {
      store.close();
    }
  });
});

const RP36_TASK2_FIX_SUITE = Object.freeze({
  SuiteName: 'RP #36 Task 2: Fix Round Coverage (Bridge Validation, Pagination/Storage, Tight Migrated Hint)',
  TestBridgeValidation: 'rejects unknown keys, symbol keys, and non-plain options with TypeError on ScribeWorldStateBridge helpers',
  TestBridgePaginationAndStorage: 'paginates beyond MaxPageSize (205 items) and scopes storage holders strictly to present owners',
  TestTightBudgetMigratedFallback: 'preserves MigratedCategoryHint on tight-budget fallback when it fits and falls back to baseLines when even it overflows',
  One: 1,
  TotalPaginatedItems: 205,
  ItemCode205: 'I205',
  ItemNamePrefix: 'Paginated Relic #',
  PresentStorageItemName: 'Rowan Void Satchel Crystal',
  AbsentStorageItemName: 'Vesper Distant Vault Ruby',
  StoragePrefix: 'character:',
  PackSuffix: ':pack',
  VaultSuffix: ':vault',
  PackLabelSuffix: ' (pack)',
  VaultLabelSuffix: ' (vault)',
  UnknownPlaceLocation: 'Attic',
  SymbolOptionKey: Symbol('bridgeBadKey'),
  BaseLine: 'Re-output strictly using valid pipe-delimited blocks.',
  SystemPrompt: 'SYSTEM',
  OriginalPrompt: 'USER',
  EmptyText: '',
  FactsBlock: 'FACTS',
  LongRejectedLinePrefix: 'Rowan | belonging | ',
  LongRejectedPadding: 'ornate brass compass with engraved harbor coordinates ',
  LongRejectedRepeat: 8,
  LongRejectedCitationSuffix: ' | #1',
  ForbiddenCategories: Object.freeze(['belonging', 'relation']),
});

describe(RP36_TASK2_FIX_SUITE.SuiteName, () => {
  it(RP36_TASK2_FIX_SUITE.TestBridgeValidation, () => {
    const suite = RP36_TASK2_FIX_SUITE;
    const { store, campaign } = createBudgetCampaign();
    try {
      assert.throws(
        () => ScribeWorldStateBridge.buildScopedWorldStateText({
          store,
          campaignId: campaign.id,
          sceneLocation: suite.UnknownPlaceLocation,
        }),
        TypeError,
      );
      assert.throws(
        () => ScribeWorldStateBridge.buildScopedWorldStateText({
          store,
          campaignId: campaign.id,
          [suite.SymbolOptionKey]: true,
        }),
        TypeError,
      );
      assert.throws(() => ScribeWorldStateBridge.buildScopedWorldStateText(null), TypeError);
      assert.throws(() => ScribeWorldStateBridge.buildScopedWorldStateText([]), TypeError);

      assert.throws(
        () => ScribeWorldStateBridge.collectSceneAttendees({
          turns: [],
          charactersById: new Map(),
          npcs: [],
        }),
        TypeError,
      );
      assert.throws(
        () => ScribeWorldStateBridge.collectSceneAttendees({
          turns: [],
          charactersById: new Map(),
          [suite.SymbolOptionKey]: true,
        }),
        TypeError,
      );
      assert.throws(() => ScribeWorldStateBridge.collectSceneAttendees(null), TypeError);
      assert.throws(() => ScribeWorldStateBridge.collectSceneAttendees([]), TypeError);
    } finally {
      store.close();
    }
  });

  it(RP36_TASK2_FIX_SUITE.TestBridgePaginationAndStorage, () => {
    const suite = RP36_TASK2_FIX_SUITE;
    const { store, campaign, rowan, vesper } = createBudgetCampaign();
    try {
      for (let itemIndex = suite.One; itemIndex <= suite.TotalPaginatedItems; itemIndex += suite.One) {
        store.worldState.createItem(campaign.id, {
          name: `${suite.ItemNamePrefix}${itemIndex}`,
          holderKind: ItemHolderKind.Character,
          holderRef: rowan.id,
          holderLabel: rowan.name,
        });
      }
      store.worldState.createItem(campaign.id, {
        name: suite.PresentStorageItemName,
        holderKind: ItemHolderKind.Storage,
        holderRef: `${suite.StoragePrefix}${rowan.id}${suite.PackSuffix}`,
        holderLabel: `${rowan.name}${suite.PackLabelSuffix}`,
      });
      store.worldState.createItem(campaign.id, {
        name: suite.AbsentStorageItemName,
        holderKind: ItemHolderKind.Storage,
        holderRef: `${suite.StoragePrefix}${vesper.id}${suite.VaultSuffix}`,
        holderLabel: `${vesper.name}${suite.VaultLabelSuffix}`,
      });

      const scopedText = ScribeWorldStateBridge.buildScopedWorldStateText({
        store,
        campaignId: campaign.id,
        characters: [rowan, vesper],
        transcriptText: rowan.name,
      });

      assert.equal(scopedText.includes(suite.ItemCode205), true);
      assert.equal(scopedText.includes(`${suite.ItemNamePrefix}${suite.TotalPaginatedItems}`), true);
      assert.equal(scopedText.includes(suite.PresentStorageItemName), true);
      assert.equal(scopedText.includes(suite.AbsentStorageItemName), false);
    } finally {
      store.close();
    }
  });

  it(RP36_TASK2_FIX_SUITE.TestTightBudgetMigratedFallback, () => {
    const suite = RP36_TASK2_FIX_SUITE;
    const baseLines = [suite.BaseLine];
    const longLine =
      `${suite.LongRejectedLinePrefix}${suite.LongRejectedPadding.repeat(suite.LongRejectedRepeat)}${suite.LongRejectedCitationSuffix}`;
    const refused = [
      { block: suite.FactsBlock, line: longLine, reason: ScribeAnswer.Reason.Category },
      { block: suite.FactsBlock, line: longLine, reason: ScribeAnswer.Reason.Category },
    ];
    const fullDiagnostics = ScribeRepairFeedback.buildInstructions({
      baseLines,
      refused,
      forbidCategories: suite.ForbiddenCategories,
    });
    const migratedFallback = [suite.BaseLine, ScribeRepairFeedback.Settings.MigratedCategoryHint];

    const measureBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    const systemTokens = measureBudget.estimate(suite.SystemPrompt);
    const fullTokens =
      systemTokens +
      measureBudget.estimate(
        FormatRepair.buildUserPrompt({
          repairInstructions: fullDiagnostics,
          invalidOutput: suite.EmptyText,
          originalUserPrompt: suite.OriginalPrompt,
        }),
      );
    const migratedTokens =
      systemTokens +
      measureBudget.estimate(
        FormatRepair.buildUserPrompt({
          repairInstructions: migratedFallback,
          invalidOutput: suite.EmptyText,
          originalUserPrompt: suite.OriginalPrompt,
        }),
      );
    const baseOnlyTokens =
      systemTokens +
      measureBudget.estimate(
        FormatRepair.buildUserPrompt({
          repairInstructions: baseLines,
          invalidOutput: suite.EmptyText,
          originalUserPrompt: suite.OriginalPrompt,
        }),
      );
    assert.equal(fullTokens > migratedTokens, true);
    assert.equal(migratedTokens > baseOnlyTokens, true);

    const midBudget = RequestBudget.create({
      contextLength: BudgetSuite.ReplyReserve + migratedTokens,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    const selectedMigrated = ScribeRepairFeedback.selectInstructions({
      baseLines,
      refused,
      budget: midBudget,
      systemPrompt: suite.SystemPrompt,
      originalUserPrompt: suite.OriginalPrompt,
      forbidCategories: suite.ForbiddenCategories,
    });
    assert.deepEqual(selectedMigrated, migratedFallback);
    assert.equal(Object.isFrozen(selectedMigrated), true);

    const ultraTightBudget = RequestBudget.create({
      contextLength: BudgetSuite.ReplyReserve + baseOnlyTokens,
      replyReserve: BudgetSuite.ReplyReserve,
      charsPerToken: BudgetSuite.StartingCharsPerToken,
    });
    const selectedBaseOnly = ScribeRepairFeedback.selectInstructions({
      baseLines,
      refused,
      budget: ultraTightBudget,
      systemPrompt: suite.SystemPrompt,
      originalUserPrompt: suite.OriginalPrompt,
      forbidCategories: suite.ForbiddenCategories,
    });
    assert.deepEqual(selectedBaseOnly, baseLines);
    assert.equal(Object.isFrozen(selectedBaseOnly), true);
  });
});

const RP36_TASK3_PEDANT_SUITE = Object.freeze({
  SuiteTitle: 'RP #36 Task 3: PedantService World-State Parity',
  TestParseTargetPrefixes: 'parseReply normalizes F#, I#, R#, and P# target IDs cleanly',
  TestEmptyBookRetiredContradiction: 'checkTurn runs with empty state.facts when worldState has records and catches Narrator reviving a retired/split I# item',
  TestHiddenLeakCastAndNpc: 'checkTurn injects hidden I#/R#/P# into DOES NOT KNOW for Cast and subjectless Encounter NPC speakers and resolves Told and Ruled',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  MemoryDb: ':memory:',
  PedantModel: 'test/pedant-model',
  CampaignTitle: 'Pedant Structured Parity',
  LysandraName: 'Lysandra',
  LysandraSlug: 'lysandra',
  FrostName: 'Frost',
  FrostSlug: 'frost',
  MorwenName: 'Morwen',
  MorwenSlug: 'morwen',
  GarrowHandle: 'garrow',
  GarrowName: 'Garrow',
  GarrowRole: 'Registry Clerk',
  AtticLocation: 'Attic Wash-Stand',
  AtticSlug: 'attic-wash-stand',
  TimeLabel: 'Morning',
  SituationText: 'Inspecting the attic after splitting the coins.',
  SilverCoinsName: 'Replicated Silver Coins',
  CoinsQty300: '300 coins',
  CoinsDesc: 'Stacked by the wash-stand pitcher.',
  SplitEndReason: 'split',
  HiddenKeyName: 'Vault Cipher Key',
  HiddenKeyDesc: 'Concealed inside the false heel of Frost boot.',
  HiddenStance: 'Secretly plotting to betray the Registry.',
  HiddenPactSummary: 'Smuggle the cipher key past the second bell.',
  NarratorRevivalText: 'The full pile of 300 replicated silver coins still gleamed beside the pitcher.',
  NarratorRevivalQuote: '300 replicated silver coins still gleamed beside the pitcher',
  CastLeakText: 'I know all about the Vault Cipher Key hidden in your boot heel, Frost.',
  CastLeakQuote: 'Vault Cipher Key hidden in your boot heel',
  NpcLeakText: 'My ledger mentions you secretly plotting to betray the Registry and smuggle the cipher key.',
  NpcRelLeakQuote: 'secretly plotting to betray the Registry',
  NpcPactLeakQuote: 'smuggle the cipher key',
  RuledItemReplacement: 'Melted down and recast into registry ingots.',
  RuledRelReplacement: 'Publicly estranged after the audit.',
  RuledPactReplacement: 'Deliver the cipher key to Morwen at midnight.',
  RetiredMarker: 'NO LONGER PRESENT',
  DoesNotKnowPrefix: ' does not know ',
  CodeI1: 'I1',
  CodeI2: 'I2',
  CodeR1: 'R1',
  CodeP1: 'P1',
  ItemCategory: 'item',
  RelationshipCategory: 'relationship',
  PactCategory: 'pact',
  ParseSample: [
    '=== CONTRADICTIONS',
    'i012 | Replicated Silver Coins | item | 300 silver coins sat untouched',
    'r003 | Lysandra -> Frost | relationship | sworn enemies',
    'P07 | Lysandra <-> Frost | pact | no bargain existed',
    '=== LEAKS',
    'f045 | Garrow | knew the vault code',
  ].join('\n'),
  ParsedI12: 'I12',
  ParsedR3: 'R3',
  ParsedP7: 'P7',
  ParsedF45: 'F45',
  NarratorRevivalPedantReply: [
    '=== CONTRADICTIONS',
    'I1 | Replicated Silver Coins | item | 300 replicated silver coins still gleamed beside the pitcher',
  ].join('\n'),
  LeakPedantReply: [
    '=== LEAKS',
    'I2 | Morwen | Vault Cipher Key hidden in your boot heel',
    'R1 | Garrow | secretly plotting to betray the Registry',
    'P1 | Garrow | smuggle the cipher key',
  ].join('\n'),
  EmptyText: '',
  UserCheckPrompt: 'I check the wash-stand.',
});

describe(RP36_TASK3_PEDANT_SUITE.SuiteTitle, () => {
  it(RP36_TASK3_PEDANT_SUITE.TestParseTargetPrefixes, () => {
    const suite = RP36_TASK3_PEDANT_SUITE;
    const parsed = PedantService.parseReply(suite.ParseSample);
    assert.equal(parsed.contradictions.length, suite.Three);
    assert.equal(parsed.contradictions[suite.Zero].fact, suite.ParsedI12);
    assert.equal(parsed.contradictions[suite.One].fact, suite.ParsedR3);
    assert.equal(parsed.contradictions[suite.Two].fact, suite.ParsedP7);
    assert.equal(parsed.leaks.length, suite.One);
    assert.equal(parsed.leaks[suite.Zero].fact, suite.ParsedF45);
  });

  it(RP36_TASK3_PEDANT_SUITE.TestEmptyBookRetiredContradiction, async () => {
    const suite = RP36_TASK3_PEDANT_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({ models: { pedant: suite.PedantModel } });
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const lysandra = store.createCharacter(campaign.id, {
        name: suite.LysandraName,
        slug: suite.LysandraSlug,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      const sceneState = {
        ...campaign.sceneState,
        location: suite.AtticLocation,
        timeLabel: suite.TimeLabel,
        situation: suite.SituationText,
        presentIds: [lysandra.id],
      };
      const committed = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserCheckPrompt,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: suite.LysandraName,
          text: suite.UserCheckPrompt,
          witnessIds: [lysandra.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.NarratorRevivalText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: suite.NarratorRevivalText,
            witnessIds: [lysandra.id],
          },
        ],
        nextSceneState: sceneState,
      });
      const turn = committed.assistantTurn;

      const createdItem = store.worldState.createItem(campaign.id, {
        name: suite.SilverCoinsName,
        quantityText: suite.CoinsQty300,
        description: suite.CoinsDesc,
        holderKind: ItemHolderKind.Place,
        holderRef: suite.AtticSlug,
        holderLabel: suite.AtticLocation,
        status: ItemStatus.Consumed,
        endReason: suite.SplitEndReason,
        sourceTurnId: turn.id,
      });
      assert.equal(createdItem.code, suite.CodeI1);

      const { client, calls } = createFakeClient([suite.NarratorRevivalPedantReply], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn,
        beats: turn.beats,
      });

      assert.equal(calls.length, suite.One);
      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      assert.equal(userPrompt.includes(suite.CodeI1), true);
      assert.equal(userPrompt.includes(suite.RetiredMarker), true);

      assert.equal(findings.length, suite.One);
      assert.equal(findings[suite.Zero].kind, FindingKind.Contradiction);
      assert.equal(findings[suite.Zero].factId, suite.CodeI1);
      assert.equal(findings[suite.Zero].category, suite.ItemCategory);
      assert.equal(findings[suite.Zero].quote, suite.NarratorRevivalQuote);

      const resolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: findings[suite.Zero].id,
        action: FindingStatus.Ruled,
        replacementText: suite.RuledItemReplacement,
      });
      assert.equal(resolved.status, FindingStatus.Ruled);
      const updatedItem = store.worldState.getItem(campaign.id, suite.CodeI1);
      assert.equal(updatedItem.description, suite.RuledItemReplacement);
      assert.equal(updatedItem.pinned, true);

      const removeItemFinding = store.insertFindings(campaign.id, turn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.AtticSlug,
          subjectName: suite.SilverCoinsName,
          factId: suite.CodeI1,
          category: suite.ItemCategory,
          bookText: suite.RuledItemReplacement,
          summary: suite.SilverCoinsName,
          quote: suite.NarratorRevivalQuote,
        },
      ])[suite.Zero];
      const removedItemResolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: removeItemFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.EmptyText,
      });
      assert.equal(removedItemResolved.status, FindingStatus.Ruled);
      assert.equal(store.worldState.getItem(campaign.id, suite.CodeI1), null);
    } finally {
      store.close();
    }
  });

  it(RP36_TASK3_PEDANT_SUITE.TestHiddenLeakCastAndNpc, async () => {
    const suite = RP36_TASK3_PEDANT_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({ models: { pedant: suite.PedantModel } });
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const lysandra = store.createCharacter(campaign.id, {
        name: suite.LysandraName,
        slug: suite.LysandraSlug,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      const frost = store.createCharacter(campaign.id, {
        name: suite.FrostName,
        slug: suite.FrostSlug,
        isPlayer: false,
        tier: CharacterTier.Main,
      });
      const morwen = store.createCharacter(campaign.id, {
        name: suite.MorwenName,
        slug: suite.MorwenSlug,
        isPlayer: false,
        tier: CharacterTier.Main,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.GarrowHandle,
        name: suite.GarrowName,
        role: suite.GarrowRole,
        presence: EncounterNpcPresence.Active,
      });

      store.worldState.createItem(campaign.id, {
        name: suite.SilverCoinsName,
        holderKind: ItemHolderKind.Character,
        holderRef: lysandra.id,
        holderLabel: suite.LysandraName,
      });
      const hiddenKey = store.worldState.createItem(campaign.id, {
        name: suite.HiddenKeyName,
        description: suite.HiddenKeyDesc,
        holderKind: ItemHolderKind.Character,
        holderRef: frost.id,
        holderLabel: suite.FrostName,
        visibility: WorldStateVisibility.Hidden,
      });
      assert.equal(hiddenKey.code, suite.CodeI2);

      const hiddenRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: suite.FrostName,
        bond: suite.HiddenStance,
        visibility: WorldStateVisibility.Hidden,
      });
      assert.equal(hiddenRel.code, suite.CodeR1);

      const hiddenPact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: suite.FrostName,
        summary: suite.HiddenPactSummary,
        visibility: WorldStateVisibility.Hidden,
      });
      assert.equal(hiddenPact.code, suite.CodeP1);

      const sceneState = {
        ...campaign.sceneState,
        location: suite.AtticLocation,
        presentIds: [lysandra.id, frost.id, morwen.id],
      };
      const committed = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.UserCheckPrompt,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id, morwen.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: suite.LysandraName,
          text: suite.UserCheckPrompt,
          witnessIds: [lysandra.id, frost.id, morwen.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.CastLeakText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id, morwen.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: morwen.id,
            speakerName: suite.MorwenName,
            text: suite.CastLeakText,
            witnessIds: [lysandra.id, frost.id, morwen.id],
          },
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: suite.GarrowName,
            text: suite.NpcLeakText,
            witnessIds: [lysandra.id, frost.id, morwen.id],
          },
        ],
        nextSceneState: sceneState,
      });
      const turn = committed.assistantTurn;

      const { client, calls } = createFakeClient([suite.LeakPedantReply], { store });
      const scribeService = new ScribeService({ store });
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({
        campaignId: campaign.id,
        turn,
        beats: turn.beats,
      });

      assert.equal(calls.length, suite.One);
      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      assert.equal(userPrompt.includes(`${suite.MorwenName}${suite.DoesNotKnowPrefix}${suite.CodeI2}`), true);
      assert.equal(userPrompt.includes(`${suite.GarrowName}${suite.DoesNotKnowPrefix}${suite.CodeR1}`), true);
      assert.equal(userPrompt.includes(`${suite.GarrowName}${suite.DoesNotKnowPrefix}${suite.CodeP1}`), true);

      assert.equal(findings.length, suite.Three);
      const castLeak = findings.find((entry) => entry.factId === suite.CodeI2);
      const npcRelLeak = findings.find((entry) => entry.factId === suite.CodeR1);
      const npcPactLeak = findings.find((entry) => entry.factId === suite.CodeP1);

      assert.notEqual(castLeak, undefined);
      assert.equal(castLeak.kind, FindingKind.SecretLeak);
      assert.equal(castLeak.speakerCharacterId, morwen.id);
      assert.equal(castLeak.speakerKind, EntityRefKind.Character);
      assert.equal(castLeak.speakerRef, morwen.id);
      assert.equal(castLeak.speakerLabel, suite.MorwenName);

      assert.notEqual(npcRelLeak, undefined);
      assert.equal(npcRelLeak.speakerCharacterId, null);
      assert.equal(npcRelLeak.speakerKind, EntityRefKind.Npc);
      assert.equal(npcRelLeak.speakerRef, suite.GarrowHandle);
      assert.equal(npcRelLeak.speakerLabel, suite.GarrowName);

      assert.notEqual(npcPactLeak, undefined);
      assert.equal(npcPactLeak.speakerCharacterId, null);
      assert.equal(npcPactLeak.speakerKind, EntityRefKind.Npc);
      assert.equal(npcPactLeak.speakerRef, suite.GarrowHandle);

      const toldCast = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: castLeak.id,
        action: FindingStatus.Told,
      });
      assert.equal(toldCast.status, FindingStatus.Told);
      const refreshedKey = store.worldState.getItem(campaign.id, suite.CodeI2);
      assert.equal(
        refreshedKey.knowers.some((knower) => knower.knowerKind === EntityRefKind.Character && knower.knowerRef === morwen.id),
        true,
      );

      const toldNpc = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: npcRelLeak.id,
        action: FindingStatus.Told,
      });
      assert.equal(toldNpc.status, FindingStatus.Told);
      const refreshedRel = store.worldState.getRelationship(campaign.id, suite.CodeR1);
      assert.equal(
        refreshedRel.knowers.some((knower) => knower.knowerKind === EntityRefKind.Npc && knower.knowerRef === suite.GarrowHandle),
        true,
      );

      const ruledPact = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: npcPactLeak.id,
        action: FindingStatus.Ruled,
        replacementText: suite.RuledPactReplacement,
      });
      assert.equal(ruledPact.status, FindingStatus.Ruled);
      const refreshedPact = store.worldState.getPact(campaign.id, suite.CodeP1);
      assert.equal(refreshedPact.summary, suite.RuledPactReplacement);
      assert.equal(refreshedPact.pinned, true);

      const relContraFinding = store.insertFindings(campaign.id, turn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: lysandra.id,
          subjectName: suite.LysandraName,
          factId: suite.CodeR1,
          category: suite.RelationshipCategory,
          bookText: suite.HiddenStance,
          summary: suite.HiddenStance,
          quote: suite.NpcRelLeakQuote,
        },
      ])[suite.Zero];
      const ruledRel = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: relContraFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.RuledRelReplacement,
      });
      assert.equal(ruledRel.status, FindingStatus.Ruled);
      const pinnedRel = store.worldState.getRelationship(campaign.id, suite.CodeR1);
      assert.equal(pinnedRel.bond, suite.RuledRelReplacement);
      assert.equal(pinnedRel.pinned, true);

      const removeRelFinding = store.insertFindings(campaign.id, turn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: lysandra.id,
          subjectName: suite.LysandraName,
          factId: suite.CodeR1,
          category: suite.RelationshipCategory,
          bookText: suite.RuledRelReplacement,
          summary: suite.RuledRelReplacement,
          quote: suite.NpcRelLeakQuote,
        },
      ])[suite.Zero];
      const removedRelResolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: removeRelFinding.id,
        action: FindingStatus.Ruled,
        replacementText: null,
      });
      assert.equal(removedRelResolved.status, FindingStatus.Ruled);
      assert.equal(store.worldState.getRelationship(campaign.id, suite.CodeR1), null);

      const removePactFinding = store.insertFindings(campaign.id, turn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: lysandra.id,
          subjectName: suite.LysandraName,
          factId: suite.CodeP1,
          category: suite.PactCategory,
          bookText: suite.RuledPactReplacement,
          summary: suite.RuledPactReplacement,
          quote: suite.NpcPactLeakQuote,
        },
      ])[suite.Zero];
      const removedPactResolved = pedantService.resolveFinding({
        campaignId: campaign.id,
        findingId: removePactFinding.id,
        action: FindingStatus.Ruled,
        replacementText: suite.EmptyText,
      });
      assert.equal(removedPactResolved.status, FindingStatus.Ruled);
      assert.equal(store.worldState.getPact(campaign.id, suite.CodeP1), null);
    } finally {
      store.close();
    }
  });
});

describe('PedantService.reassessTurnFindings marks a finding fixed by hand when the edit removed its words', () => {
  const suite = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    NarratorKey: 'narrator',
    WalkOnKey: 'walk-on',
    Speaker: Object.freeze({
      Morwen: 'morwen',
      Lysandra: 'lysandra',
      Taryn: 'taryn',
      Sylphira: 'sylphira',
    }),
    NarratorName: 'Narrator',
    AldousName: 'Brother Aldous',
    AldousRef: 'brother-aldous',
    BlankLine: '\n\n',
    BlankText: '   ',
    UnknownTurnId: 'turn-that-does-not-exist',
    PlayerText: 'What did you see on the landing?',
    MarekName: 'Marek',
    MarekAlias: 'Old Marek',
    HiddenLedgerCategory: 'belonging',
    HiddenLedgerFact: 'keeps a second ledger',
    AliasWalkOnLine: 'Mara keeps a second ledger, I saw it.',
    AliasMaraLine: 'Nonsense.',
    AliasMaraEdit: 'Lies.',
    AliasWalkOnEdit: 'I saw nothing.',
    AliasLeakQuote: 'Mara keeps a second ledger',
    LeaksHeader: '=== LEAKS',
    LeakFieldSeparator: ' | ',
    Newline: '\n',
    ClientCalledMessage: 'The model client must not be called when findings are reassessed.',
    BookLoadedMessage: 'The book must not be loaded when findings are reassessed.',
    AlreadyFixedPattern: /Finding is already resolved \(fixed_by_hand\)/,
    TurnNotFoundPattern: /Turn not found: /,
    ExpectedStatuses: Object.freeze([
      FindingStatus.FixedByHand,
      FindingStatus.Dismissed,
      FindingStatus.Ruled,
      FindingStatus.Told,
      FindingStatus.Open,
    ]),
    CastSpecs: Object.freeze({
      morwen: Object.freeze({ slug: 'morwen', name: 'Morwen Halgrave' }),
      lysandra: Object.freeze({ slug: 'lysandra', name: 'Lysandra Mirelen' }),
      taryn: Object.freeze({ slug: 'taryn', name: 'Taryn Greymark' }),
      sylphira: Object.freeze({ slug: 'sylphira', name: 'Sylphira Redbrook' }),
    }),
    Reply: Object.freeze({
      Eyes156Before: 'I will give him a performance that brings tears to his iron-gray eyes.',
      Eyes156After: 'I will give him a performance that brings tears to his  hazel eyes.',
      Eyes199Before: `Her quick hazel eyes took in the stalled cart and the familiar tilt of Lysandra's chin with an exasperated twitch of her flour-streaked brow.`,
      Eyes199After: `Her quick brown eyes took in the stalled cart and the familiar tilt of Lysandra's chin with an exasperated twitch of her flour-streaked brow.`,
      Rim168Before: 'She scrambled forward on her shins, leaning so close over the open calfskin that the brass rim of her cracked spectacles nearly scraped the drying ink.',
      Rim168OtherEdit: 'She scrambled forward on her shins, leaning so close over the open calfskin that the brass rim of her cracked spectacles nearly scraped the wet ink.',
      Name109Before: 'Syphira came up the shale break like a cat over a backyard fence, mace already unhitched and turning a tight, soundless circle between her knuckles.',
      Name109Possessive: `Syphira's boots came up the shale break like a cat over a backyard fence, mace already unhitched and turning a tight, soundless circle between her knuckles.`,
      Name109After: 'Sylphira came up the shale break like a cat over a backyard fence, mace already unhitched and turning a tight, soundless circle between her knuckles.',
      Surge39Morwen: `The fourfold surge hit Morwen's blood like ice-water poured into a hot furnace.`,
      Surge39MorwenAfter: 'Her breath seized behind her ribs.',
      Surge39Sylphira: 'She channeled the deafening fourfold torrent of raw kinetic juice straight into the cold Aldermere iron.',
      Surge39SylphiraAfter: 'She channeled the deafening fourfold torrent of raw kinetic juice straight into the flanged mace.',
      Writ259Morwen: `"We are off this landing before the gate tally calls the hour — I will not have us standing in a queue with a writ in Lysandra's pouch and an inquisitor's seal on the arch."`,
      Writ259MorwenAfter: '"We are off this landing before the gate tally calls the hour."',
      Writ259Lysandra: `"Then let them find a writ in Lysandra's pouch," she said.`,
      Writ259LysandraAfter: '"Then let them look," she said.',
      Seals194Aldous: '"Fifty silver groats to any hand reporting shattered crystal, unworked granite displaced without quarry chisel, or blue-white fire burning without peat or timber."',
      Seals194AldousAfter: '"Fifty silver groats to any honest hand."',
      Seals194Morwen: '"He means anyone reporting shattered crystal, unworked granite displaced without quarry chisel, or blue-white fire burning without peat or timber," Morwen said.',
      Seals194MorwenAfter: '"He means us," Morwen said.',
    }),
    Findings: Object.freeze({
      Eyes156: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'The reply gives Harlan iron-gray eyes.',
        subjectName: 'Harlan Pike',
        factId: 'F45',
        category: 'eyes',
        bookText: `Weathered hazel eyes that measure a fighter's stance in two seconds`,
        quote: 'his iron-gray eyes',
      }),
      Eyes199: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'The reply gives Nora hazel eyes.',
        subjectName: 'Nora Bramble',
        factId: 'F51',
        category: 'eyes',
        bookText: 'Quick, merry brown eyes that miss nothing in her common room',
        quote: 'Her quick hazel eyes',
      }),
      Rim168: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'The reply gives Taryn rimmed spectacles of brass.',
        subjectName: 'Taryn Greymark',
        factId: 'F15',
        category: 'eyes',
        bookText: 'Striking green eyes behind round, black-rimmed eyeglasses',
        quote: 'brass rim of her cracked spectacles',
      }),
      Name109: Object.freeze({
        kind: FindingKind.NameMismatch,
        summary: 'The reply spells the rogue Syphira.',
        subjectName: 'Sylphira Redbrook',
        category: 'aka',
        bookText: 'Sylphira Redbrook',
        quote: 'Syphira',
      }),
      Surge39: Object.freeze({
        kind: FindingKind.SecretLeak,
        summary: `The surge is described in Morwen's beat.`,
        subjectName: 'Tralliska the Gray',
        factId: 'F36',
        category: 'feature',
        quote: `the fourfold surge hit Morwen's blood like ice-water poured into a hot furnace`,
      }),
      Writ259: Object.freeze({
        kind: FindingKind.SecretLeak,
        summary: 'Morwen names the writ in the pouch.',
        subjectName: 'Lysandra Mirelen',
        factId: 'F859',
        category: 'belonging',
        quote: `a writ in Lysandra's pouch`,
        speakerLabel: 'Morwen Halgrave',
      }),
      Writ259MidWord: Object.freeze({
        kind: FindingKind.SecretLeak,
        summary: 'Morwen names the writ in the pouch, quoted from mid-word.',
        subjectName: 'Lysandra Mirelen',
        factId: 'F859',
        category: 'belonging',
        quote: `rit in Lysandra's pouch`,
        speakerLabel: 'Morwen Halgrave',
      }),
      Seals194: Object.freeze({
        kind: FindingKind.SecretLeak,
        summary: 'The reply names what the seals do.',
        subjectName: 'Cathedral of Saint Vaelen',
        factId: 'F673',
        category: 'feature',
        quote: 'reporting shattered crystal, unworked granite displaced without quarry chisel, or blue-white fire burning without peat or timber',
      }),
      EmptyQuote: Object.freeze({
        kind: FindingKind.Contradiction,
        summary: 'A finding that stored no words.',
      }),
    }),
    ThrowingClient: Object.freeze({
      /**
       * @returns {never}
       * @throws {Error}
       */
      complete() {
        throw new Error(suite.ClientCalledMessage);
      },
    }),
    ThrowingScribe: Object.freeze({
      /**
       * @returns {never}
       * @throws {Error}
       */
      loadState() {
        throw new Error(suite.BookLoadedMessage);
      },
    }),
  });

  const beats = Object.freeze({
    Eyes156: Object.freeze([
      Object.freeze({ speaker: suite.Speaker.Lysandra, text: suite.Reply.Eyes156Before }),
    ]),
    Writ259: Object.freeze([
      Object.freeze({ speaker: suite.Speaker.Morwen, text: suite.Reply.Writ259Morwen }),
      Object.freeze({ speaker: suite.Speaker.Lysandra, text: suite.Reply.Writ259Lysandra }),
    ]),
    Seals194: Object.freeze([
      Object.freeze({ speaker: suite.WalkOnKey, text: suite.Reply.Seals194Aldous }),
      Object.freeze({ speaker: suite.Speaker.Morwen, text: suite.Reply.Seals194Morwen }),
    ]),
  });

  /**
   * @param {Record<string, {id: string, name: string}>} cast
   * @param {string} speaker
   * @returns {{speakerType: string, characterId: string | null, speakerName: string}}
   * @throws {TypeError}
   */
  const resolveSpeaker = (cast, speaker) => {
    if (speaker === suite.NarratorKey) {
      return { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName };
    }
    if (speaker === suite.WalkOnKey) {
      return { speakerType: SpeakerType.Character, characterId: null, speakerName: suite.AldousName };
    }
    return { speakerType: SpeakerType.Character, characterId: cast[speaker].id, speakerName: cast[speaker].name };
  };

  /**
   * @param {SqliteStore} store
   * @returns {PedantService}
   * @throws {TypeError}
   */
  const buildOfflinePedant = (store) => new PedantService({
    store,
    client: suite.ThrowingClient,
    scribeService: suite.ThrowingScribe,
  });

  /**
   * @param {{store: SqliteStore, campaign: object, turn: object}} world
   * @param {string} speakerName
   * @param {string} newText
   * @returns {object | null}
   * @throws {Error}
   */
  const editBeatNamed = (world, speakerName, newText) => {
    const beat = world.turn.beats.find((candidate) => candidate.speakerName === speakerName);
    return world.store.updateBeatText(world.campaign.id, beat.id, newText);
  };

  /**
   * @param {ReadonlyArray<{speaker: string, text: string}>} beatSpecs
   * @param {(world: {store: SqliteStore, campaign: object, cast: Record<string, object>, turn: object, pedant: PedantService}) => void} run
   * @returns {void}
   * @throws {Error}
   */
  const withReply = (beatSpecs, run) => {
    const { store, campaign, rowan } = createSeededCampaign();
    const cast = Object.fromEntries(
      Object.entries(suite.CastSpecs).map(([key, spec]) => [
        key,
        store.createCharacter(campaign.id, {
          slug: spec.slug,
          name: spec.name,
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Rose,
        }),
      ]),
    );
    const presentIds = [rowan.id, ...Object.values(cast).map((character) => character.id)];
    const pair = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.PlayerText,
        sceneNumber: suite.One,
        witnessIds: presentIds,
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: rowan.id,
        speakerName: rowan.name,
        text: suite.PlayerText,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: beatSpecs.map((beatSpec) => beatSpec.text).join(suite.BlankLine),
        sceneNumber: suite.One,
        witnessIds: presentIds,
      },
      assistantBeats: beatSpecs.map((beatSpec) => ({
        ...resolveSpeaker(cast, beatSpec.speaker),
        text: beatSpec.text,
      })),
      nextSceneState: { ...campaign.sceneState, presentIds, remoteIds: [] },
    });
    const world = { store, campaign, cast, turn: pair.assistantTurn, pedant: buildOfflinePedant(store) };
    try {
      run(world);
    } finally {
      world.store.close();
    }
  };

  /**
   * @param {{store: SqliteStore, campaign: object, cast: Record<string, object>, turn: object}} world
   * @param {string} speaker
   * @param {string} newText
   * @returns {object | null}
   * @throws {Error}
   */
  const editBeat = (world, speaker, newText) => editBeatNamed(
    world,
    resolveSpeaker(world.cast, speaker).speakerName,
    newText,
  );

  /**
   * @param {{store: SqliteStore, campaign: object, turn: object}} world
   * @param {Array<Record<string, unknown>>} items
   * @returns {Array<object>}
   * @throws {Error}
   */
  const insertFindings = (world, items) => world.store.insertFindings(world.campaign.id, world.turn.id, items);

  /**
   * @param {{store: SqliteStore, campaign: object, turn: object}} world
   * @param {string} findingId
   * @returns {boolean}
   * @throws {RangeError}
   */
  const isStillOpen = (world, findingId) => world.store
    .listOpenFindingsForTurn(world.campaign.id, world.turn.id)
    .some((finding) => finding.id === findingId);

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {string} findingId
   * @returns {string}
   * @throws {Error}
   */
  const storedStatus = (world, findingId) => world.store
    .listFindings(world.campaign.id)
    .items.find((finding) => finding.id === findingId).status;

  /**
   * @param {{store: SqliteStore, campaign: object}} world
   * @param {ReadonlyArray<object>} fixedRows
   * @param {object} finding
   * @returns {void}
   * @throws {Error}
   */
  const assertFixed = (world, fixedRows, finding) => {
    assert.equal(fixedRows.length, suite.One);
    const [fixedRow] = fixedRows;
    assert.equal(fixedRow.id, finding.id);
    assert.equal(fixedRow.status, FindingStatus.FixedByHand);
    assert.equal(storedStatus(world, finding.id), FindingStatus.FixedByHand);
  };

  /**
   * @param {{store: SqliteStore, campaign: object, turn: object}} world
   * @param {ReadonlyArray<object>} fixedRows
   * @param {object} finding
   * @returns {void}
   * @throws {Error}
   */
  const assertLeftOpen = (world, fixedRows, finding) => {
    assert.equal(fixedRows.length, suite.Zero);
    assert.ok(isStillOpen(world, finding.id));
  };

  /**
   * @param {{pedant: PedantService, campaign: object, turn: object}} world
   * @returns {ReadonlyArray<object>}
   * @throws {RangeError}
   */
  const reassess = (world) => world.pedant.reassessTurnFindings(world.campaign.id, world.turn.id);

  /**
   * @param {{store: SqliteStore, campaign: object, cast: Record<string, object>, turn: object, pedant: PedantService}} world
   * @returns {{finding: object, fixedRows: ReadonlyArray<object>}}
   * @throws {Error}
   */
  const fixEyes156ByHand = (world) => {
    const [finding] = insertFindings(world, [buildFindings(world.cast).eyes156]);
    editBeat(world, suite.Speaker.Lysandra, suite.Reply.Eyes156After);
    return { finding, fixedRows: reassess(world) };
  };

  /**
   * @param {Record<string, object>} cast
   * @returns {Record<string, object>}
   */
  const buildFindings = (cast) => {
    const morwenSpeaker = {
      speakerCharacterId: cast.morwen.id,
      speakerKind: EntityRefKind.Character,
      speakerRef: cast.morwen.id,
    };
    return {
      eyes156: { ...suite.Findings.Eyes156, speakerCharacterId: cast.lysandra.id },
      eyes199: suite.Findings.Eyes199,
      rim168: { ...suite.Findings.Rim168, speakerCharacterId: cast.taryn.id },
      name109: { ...suite.Findings.Name109, speakerCharacterId: cast.sylphira.id },
      surge39: { ...suite.Findings.Surge39, speakerCharacterId: cast.morwen.id },
      writ259: { ...suite.Findings.Writ259, ...morwenSpeaker },
      writ259MidWord: { ...suite.Findings.Writ259MidWord, ...morwenSpeaker },
      seals194AsStored: suite.Findings.Seals194,
      seals194WalkOn: {
        ...suite.Findings.Seals194,
        speakerKind: EntityRefKind.Npc,
        speakerRef: suite.AldousRef,
        speakerLabel: suite.AldousName,
      },
      emptyQuote: suite.Findings.EmptyQuote,
    };
  };

  it('fixes a contradiction when the edit replaces its words (the #156 eyes)', () => {
    withReply(beats.Eyes156, (world) => {
      const { finding, fixedRows } = fixEyes156ByHand(world);
      assertFixed(world, fixedRows, finding);
      assert.equal(world.store.listOpenFindingsForTurn(world.campaign.id, world.turn.id).length, suite.Zero);
      assert.ok(Object.isFrozen(fixedRows));
    });
  });

  it('fixes a contradiction in a narrator beat with no speaker (the #199 eyes)', () => {
    withReply([{ speaker: suite.NarratorKey, text: suite.Reply.Eyes199Before }], (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).eyes199]);
      editBeat(world, suite.NarratorKey, suite.Reply.Eyes199After);
      assertFixed(world, reassess(world), finding);
      assert.equal(world.store.listOpenFindingsForTurn(world.campaign.id, world.turn.id).length, suite.Zero);
    });
  });

  it('leaves a contradiction open when the edit is elsewhere in the same beat (the #168 rim)', () => {
    withReply([{ speaker: suite.Speaker.Taryn, text: suite.Reply.Rim168Before }], (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).rim168]);
      editBeat(world, suite.Speaker.Taryn, suite.Reply.Rim168OtherEdit);
      assertLeftOpen(world, reassess(world), finding);
    });
  });

  it('leaves a misspelling open while the name stands as a possessive, and fixes it when the name is corrected (the #109 name)', () => {
    withReply([{ speaker: suite.Speaker.Sylphira, text: suite.Reply.Name109Before }], (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).name109]);
      editBeat(world, suite.Speaker.Sylphira, suite.Reply.Name109Possessive);
      assertLeftOpen(world, reassess(world), finding);
      editBeat(world, suite.Speaker.Sylphira, suite.Reply.Name109After);
      assertFixed(world, reassess(world), finding);
    });
  });

  it("leaves a leak open when another beat is edited although its stored quote differs in letter case, and fixes it when the speaker's own words go (the #39 surge)", () => {
    withReply(
      [
        { speaker: suite.Speaker.Morwen, text: suite.Reply.Surge39Morwen },
        { speaker: suite.Speaker.Sylphira, text: suite.Reply.Surge39Sylphira },
      ],
      (world) => {
        const [finding] = insertFindings(world, [buildFindings(world.cast).surge39]);
        editBeat(world, suite.Speaker.Sylphira, suite.Reply.Surge39SylphiraAfter);
        assertLeftOpen(world, reassess(world), finding);
        editBeat(world, suite.Speaker.Morwen, suite.Reply.Surge39MorwenAfter);
        assertFixed(world, reassess(world), finding);
      },
    );
  });

  it('leaves a leak open while another beat still holds its words, and fixes it when the last copy goes (the #259 writ)', () => {
    withReply(beats.Writ259, (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).writ259]);
      editBeat(world, suite.Speaker.Morwen, suite.Reply.Writ259MorwenAfter);
      assertLeftOpen(world, reassess(world), finding);
      editBeat(world, suite.Speaker.Lysandra, suite.Reply.Writ259LysandraAfter);
      assertFixed(world, reassess(world), finding);
    });
  });

  it("leaves a leak open when only another speaker's copy of the words is removed (the #259 writ)", () => {
    withReply(beats.Writ259, (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).writ259]);
      editBeat(world, suite.Speaker.Lysandra, suite.Reply.Writ259LysandraAfter);
      assertLeftOpen(world, reassess(world), finding);
    });
  });

  it('tests a leak against the whole reply whatever speaker it stores, a walk-on or none (the #194 seals)', () => {
    withReply(beats.Seals194, (world) => {
      const findings = buildFindings(world.cast);
      const [walkOnFinding, storedFinding] = insertFindings(world, [findings.seals194WalkOn, findings.seals194AsStored]);
      editBeat(world, suite.WalkOnKey, suite.Reply.Seals194AldousAfter);
      const untouchedRows = reassess(world);
      assertLeftOpen(world, untouchedRows, walkOnFinding);
      assertLeftOpen(world, untouchedRows, storedFinding);
      editBeat(world, suite.Speaker.Morwen, suite.Reply.Seals194MorwenAfter);
      const fixedRows = reassess(world);
      assert.equal(fixedRows.length, suite.Two);
      assert.equal(storedStatus(world, walkOnFinding.id), FindingStatus.FixedByHand);
      assert.equal(storedStatus(world, storedFinding.id), FindingStatus.FixedByHand);
    });
  });

  it('leaves a leak open when its stored quote starts inside a word, until those exact words are removed', () => {
    withReply(beats.Writ259, (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).writ259MidWord]);
      editBeat(world, suite.Speaker.Lysandra, suite.Reply.Writ259LysandraAfter);
      assertLeftOpen(world, reassess(world), finding);
      editBeat(world, suite.Speaker.Morwen, suite.Reply.Writ259MorwenAfter);
      assertFixed(world, reassess(world), finding);
    });
  });

  it('changes only open findings and never one with an empty quote', () => {
    withReply(beats.Eyes156, (world) => {
      const findings = buildFindings(world.cast);
      const inserted = insertFindings(world, [
        findings.eyes156,
        findings.eyes156,
        findings.eyes156,
        findings.eyes156,
        findings.emptyQuote,
      ]);
      const [firstFinding, dismissedFinding, ruledFinding, toldFinding] = inserted;
      world.store.resolveFinding(world.campaign.id, dismissedFinding.id, FindingStatus.Dismissed);
      world.store.resolveFinding(world.campaign.id, ruledFinding.id, FindingStatus.Ruled);
      world.store.resolveFinding(world.campaign.id, toldFinding.id, FindingStatus.Told);
      editBeat(world, suite.Speaker.Lysandra, suite.Reply.Eyes156After);
      const fixedRows = reassess(world);
      assert.equal(fixedRows.length, suite.One);
      assert.equal(fixedRows[suite.Zero].id, firstFinding.id);
      const statuses = inserted.map((finding) => storedStatus(world, finding.id));
      assert.deepEqual(statuses, suite.ExpectedStatuses);
    });
  });

  it('fixes only the finding whose words were removed when a turn holds two', () => {
    withReply(
      [
        { speaker: suite.Speaker.Taryn, text: suite.Reply.Rim168Before },
        { speaker: suite.Speaker.Lysandra, text: suite.Reply.Eyes156Before },
      ],
      (world) => {
        const findings = buildFindings(world.cast);
        const [rimFinding, eyesFinding] = insertFindings(world, [findings.rim168, findings.eyes156]);
        editBeat(world, suite.Speaker.Lysandra, suite.Reply.Eyes156After);
        assertFixed(world, reassess(world), eyesFinding);
        assert.ok(isStillOpen(world, rimFinding.id));
      },
    );
  });

  it('refuses to resolve a fixed finding and leaves it out of dismiss-all', () => {
    withReply(beats.Eyes156, (world) => {
      const { finding } = fixEyes156ByHand(world);
      assert.throws(
        () => world.pedant.resolveFinding({
          campaignId: world.campaign.id,
          findingId: finding.id,
          action: FindingStatus.Dismissed,
        }),
        suite.AlreadyFixedPattern,
      );
      assert.deepEqual(world.pedant.dismissAllOpenFindings(world.campaign.id), { dismissed: suite.Zero });
      assert.equal(storedStatus(world, finding.id), FindingStatus.FixedByHand);
    });
  });

  it('returns a frozen empty list when the turn has no open finding, and refuses blank ids and an unknown turn', () => {
    withReply(beats.Eyes156, (world) => {
      const [finding] = insertFindings(world, [buildFindings(world.cast).eyes156]);
      world.store.resolveFinding(world.campaign.id, finding.id, FindingStatus.Dismissed);
      const fixedRows = reassess(world);
      assert.equal(fixedRows.length, suite.Zero);
      assert.ok(Object.isFrozen(fixedRows));
      assert.throws(() => world.pedant.reassessTurnFindings(suite.BlankText, world.turn.id), RangeError);
      assert.throws(() => world.pedant.reassessTurnFindings(world.campaign.id, suite.BlankText), RangeError);
      assert.throws(
        () => world.pedant.reassessTurnFindings(world.campaign.id, suite.UnknownTurnId),
        { name: RangeError.name, message: suite.TurnNotFoundPattern },
      );
    });
  });

  it('keeps a leak that checkTurn filed for a walk-on matched through a book alias open until its words are removed', async () => {
    const { store, campaign, rowan, mara, vesper, corin } = createSeededCampaign();
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      for (const character of [rowan, mara, vesper, corin]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: character.scribeSubjectId,
          name: character.name,
          aliases: character.aliases,
        });
        state = ScribeReplay.run(log, []);
      }
      ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: null,
        name: suite.MarekName,
        aliases: [suite.MarekAlias],
      });
      store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: suite.Zero, dirty: false });

      const witnessIds = [rowan.id, mara.id];
      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.PlayerText, sceneNumber: suite.One, witnessIds },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.PlayerText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: [suite.AliasWalkOnLine, suite.AliasMaraLine].join(suite.BlankLine),
          sceneNumber: suite.One,
          witnessIds,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: suite.MarekAlias,
            text: suite.AliasWalkOnLine,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.AliasMaraLine,
          },
        ],
        nextSceneState: { ...campaign.sceneState, sceneType: SceneType.Public, presentIds: witnessIds, remoteIds: [] },
      });
      const turn = pair.assistantTurn;

      const scribeService = new ScribeService({ store });
      const loaded = scribeService.loadState(campaign.id);
      ScribeLogCore.append(
        loaded.log,
        loaded.state,
        [
          {
            type: ScribeAnswer.Type.Fact,
            label: mara.name,
            category: suite.HiddenLedgerCategory,
            target: null,
            text: suite.HiddenLedgerFact,
            position: turn.seq,
            hidden: true,
          },
        ],
        { messages: loaded.messages, origin: ScribeLogCore.Origin.Story },
      );
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: turn.seq,
        dirty: false,
      });
      const hiddenFact = scribeService
        .loadState(campaign.id)
        .state.facts.find((fact) => fact.text === suite.HiddenLedgerFact);
      const { client } = createFakeClient(
        [
          [
            suite.LeaksHeader,
            [hiddenFact.id, suite.MarekName, suite.AliasLeakQuote].join(suite.LeakFieldSeparator),
          ].join(suite.Newline),
        ],
        { store },
      );

      const filedFindings = await new PedantService({ store, client, scribeService }).checkTurn({
        campaignId: campaign.id,
        turn,
      });
      assert.equal(filedFindings.length, suite.One);
      const [filed] = filedFindings;
      assert.equal(filed.kind, FindingKind.SecretLeak);
      assert.equal(filed.speakerCharacterId, null);
      assert.equal(filed.speakerKind, EntityRefKind.Subject);
      assert.equal(filed.speakerLabel, suite.MarekName);
      assert.equal(filed.quote, suite.AliasLeakQuote);

      const world = { store, campaign, turn, pedant: buildOfflinePedant(store) };
      assertLeftOpen(world, reassess(world), filed);
      editBeatNamed(world, mara.name, suite.AliasMaraEdit);
      assertLeftOpen(world, reassess(world), filed);
      editBeatNamed(world, suite.MarekAlias, suite.AliasWalkOnEdit);
      assertFixed(world, reassess(world), filed);
    } finally {
      store.close();
    }
  });
});

const RP41_BRIDGE_TREE_SUITE = Object.freeze({
  SuiteTitle: 'RP #41 Task 3: ScribeWorldStateBridge relationship tree rendering',
  TestTreeEmission: 'emits R#, active RF# (omitting faded facets), and all core plus up to 5 recent notable RM# lines',
  Bond: 'Reluctant allies sharing a watchtower.',
  Temperature: 'tense after the bell rang',
  ActiveFacetText: 'Respects her steady nerve during raids.',
  FadedFacetText: 'Old suspicion that has since faded away.',
  CoreSummary: 'She held the gate alone until relief arrived.',
  NotableSummaryPrefix: 'Notable turning point #',
  DayTwo: 2,
  SceneThree: 3,
  CoreTurnSeq: 10,
  NotableCount: 7,
  One: 1,
  Two: 2,
  Three: 3,
  NotableTurnOffset: 20,
  FacetLinkPrefix: 'facet: ',
});

describe(RP41_BRIDGE_TREE_SUITE.SuiteTitle, () => {
  it(RP41_BRIDGE_TREE_SUITE.TestTreeEmission, () => {
    const suite = RP41_BRIDGE_TREE_SUITE;
    const { store, campaign, rowan, vesper } = createBudgetCampaign();
    try {
      const relation = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: vesper.id,
        toLabel: vesper.name,
        bond: suite.Bond,
        temperature: suite.Temperature,
        visibility: WorldStateVisibility.Public,
      });
      const activeFacet = store.worldState.createFacet(campaign.id, relation.id, {
        kind: RelationshipFacetKind.Respects,
        strength: RelationshipFacetStrength.Deep,
        text: suite.ActiveFacetText,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });
      const fadedFacet = store.worldState.createFacet(campaign.id, relation.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Faint,
        text: suite.FadedFacetText,
        status: RelationshipFacetStatus.Faded,
        visibility: WorldStateVisibility.Public,
      });
      const coreMilestone = store.worldState.createMilestone(campaign.id, relation.id, {
        facetId: activeFacet.id,
        day: suite.DayTwo,
        sceneNumber: suite.SceneThree,
        turnSeq: suite.CoreTurnSeq,
        summary: suite.CoreSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Hidden,
      });
      const notableMilestones = [];
      for (let index = suite.One; index <= suite.NotableCount; index += suite.One) {
        notableMilestones.push(
          store.worldState.createMilestone(campaign.id, relation.id, {
            day: suite.DayTwo,
            sceneNumber: suite.SceneThree,
            turnSeq: suite.NotableTurnOffset + index,
            summary: `${suite.NotableSummaryPrefix}${index}`,
            weight: RelationshipMilestoneWeight.Notable,
            visibility: WorldStateVisibility.Public,
          }),
        );
      }

      const scopedText = ScribeWorldStateBridge.buildScopedWorldStateText({
        store,
        campaignId: campaign.id,
        characters: [rowan, vesper],
        transcriptText: rowan.name,
      });

      assert.equal(scopedText.includes(relation.code), true);
      assert.equal(scopedText.includes(suite.Bond), true);
      assert.equal(scopedText.includes(suite.Temperature), true);
      assert.equal(scopedText.includes(activeFacet.code), true);
      assert.equal(scopedText.includes(suite.ActiveFacetText), true);
      const bridgeSettings = ScribeWorldStateBridge.Settings;
      const expectedFacetLine = [
        activeFacet.code,
        `${RelationshipFacetKind.Respects}${bridgeSettings.StrengthOpen}${RelationshipFacetStrength.Deep}${bridgeSettings.StrengthClose}`,
        suite.ActiveFacetText,
        bridgeSettings.HiddenTag,
        bridgeSettings.PinnedTag,
      ].join(bridgeSettings.Joiner);
      assert.equal(scopedText.includes(expectedFacetLine), true);
      assert.equal(scopedText.includes(fadedFacet.code), false);
      assert.equal(scopedText.includes(suite.FadedFacetText), false);
      assert.equal(scopedText.includes(coreMilestone.code), true);
      assert.equal(scopedText.includes(`${suite.FacetLinkPrefix}${activeFacet.code}`), true);

      assert.equal(scopedText.includes(notableMilestones[suite.NotableCount - suite.One].code), true);
      assert.equal(scopedText.includes(notableMilestones[suite.Two].code), true);
      assert.equal(scopedText.includes(notableMilestones[suite.One].code), false);
      assert.equal(scopedText.includes(`${suite.NotableSummaryPrefix}${suite.One}`), false);
      assert.equal(scopedText.includes(`${suite.NotableSummaryPrefix}${suite.Two}`), false);
      assert.equal(scopedText.includes(`${suite.NotableSummaryPrefix}${suite.Three}`), true);
    } finally {
      store.close();
    }
  });
});

const GF55_BRIDGE_EXCLUDE_SUITE = Object.freeze({
  SuiteTitle: 'GF-55: ScribeWorldStateBridge excludeMainCastRelationships option validation and filtering',
  TestValidation: 'rejects removed markMainCastReadOnly key and non-boolean excludeMainCastRelationships with TypeError',
  TestFiltering: 'omits active non-player Main Cast outgoing R#/RF#/RM# when excludeMainCastRelationships is true while preserving player, recurring, archived, NPC, incoming, items, and pacts',
  TestOnlyMainCastEmpty: 'returns empty string when only active non-player Main Cast outgoing relationships exist and excludeMainCastRelationships is true',
  StringTrue: 'true',
  NumberOne: 1,
  ArchivedSlug: 'brenna',
  ArchivedName: 'Brenna',
  NpcHandle: 'dockhand-tomas',
  NpcName: 'Tomas',
  NpcRole: 'Dockhand',
  MainBond: 'Guards her ledgers against Rowan.',
  MainFacetText: 'Wary of Rowan asking about the vault.',
  MainMilestoneSummary: 'Burned the harbor manifest before dawn.',
  PlayerBond: 'Watches Mara across the watchtower table.',
  RecurringBond: 'Respects Mara for holding the south gate.',
  ArchivedBond: 'Owes Rowan an old watch debt.',
  NpcBond: 'Brings Mara fresh harbor dispatches.',
  MainItemName: 'Cipher Keyring',
  MainPactSummary: 'Meet at midnight by the south quay.',
  LegacyReadOnlyTag: '[BrainRound-owned - read-only]',
  Newline: '\n',
});

describe(GF55_BRIDGE_EXCLUDE_SUITE.SuiteTitle, () => {
  it(GF55_BRIDGE_EXCLUDE_SUITE.TestValidation, () => {
    const suite = GF55_BRIDGE_EXCLUDE_SUITE;
    const { store, campaign } = createBudgetCampaign();
    try {
      assert.throws(
        () => ScribeWorldStateBridge.buildScopedWorldStateText({
          store,
          campaignId: campaign.id,
          markMainCastReadOnly: true,
        }),
        TypeError,
      );
      for (const invalidFlag of [suite.StringTrue, null, suite.NumberOne]) {
        assert.throws(
          () => ScribeWorldStateBridge.buildScopedWorldStateText({
            store,
            campaignId: campaign.id,
            excludeMainCastRelationships: invalidFlag,
          }),
          {
            name: TypeError.name,
            message: ScribeWorldStateBridge.Settings.Messages.InvalidExcludeMainCastRelationships,
          },
        );
      }
    } finally {
      store.close();
    }
  });

  it(GF55_BRIDGE_EXCLUDE_SUITE.TestFiltering, () => {
    const suite = GF55_BRIDGE_EXCLUDE_SUITE;
    const { store, campaign, rowan, mara, vesper } = createBudgetCampaign();
    try {
      const archivedMain = store.createCharacter(campaign.id, {
        slug: suite.ArchivedSlug,
        name: suite.ArchivedName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });
      store.updateCharacter(campaign.id, archivedMain.id, { archived: true });
      const refreshedArchived = store.getCharacter(campaign.id, archivedMain.id);
      const npc = store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        role: suite.NpcRole,
        presence: EncounterNpcPresence.Active,
      });

      const mainRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: mara.id,
        fromLabel: mara.name,
        toKind: EntityRefKind.Character,
        toRef: rowan.id,
        toLabel: rowan.name,
        bond: suite.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      const mainFacet = store.worldState.createFacet(campaign.id, mainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: suite.MainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      const mainMilestone = store.worldState.createMilestone(campaign.id, mainRel.id, {
        summary: suite.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });

      const playerRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: mara.id,
        toLabel: mara.name,
        bond: suite.PlayerBond,
        visibility: WorldStateVisibility.Public,
      });
      const recurringRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: vesper.id,
        fromLabel: vesper.name,
        toKind: EntityRefKind.Character,
        toRef: mara.id,
        toLabel: mara.name,
        bond: suite.RecurringBond,
        visibility: WorldStateVisibility.Public,
      });
      const archivedRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: refreshedArchived.id,
        fromLabel: refreshedArchived.name,
        toKind: EntityRefKind.Character,
        toRef: rowan.id,
        toLabel: rowan.name,
        bond: suite.ArchivedBond,
        visibility: WorldStateVisibility.Public,
      });
      const npcRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Npc,
        fromRef: npc.handle,
        fromLabel: npc.name,
        toKind: EntityRefKind.Character,
        toRef: mara.id,
        toLabel: mara.name,
        bond: suite.NpcBond,
        visibility: WorldStateVisibility.Public,
      });

      const mainItem = store.worldState.createItem(campaign.id, {
        name: suite.MainItemName,
        holderKind: ItemHolderKind.Character,
        holderRef: mara.id,
        holderLabel: mara.name,
        visibility: WorldStateVisibility.Public,
      });
      const mainPact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: mara.id,
        fromLabel: mara.name,
        toKind: EntityRefKind.Character,
        toRef: rowan.id,
        toLabel: rowan.name,
        summary: suite.MainPactSummary,
        visibility: WorldStateVisibility.Public,
      });

      const baseOptions = {
        store,
        campaignId: campaign.id,
        characters: [rowan, mara, vesper, refreshedArchived],
        encounterNpcs: [npc],
        transcriptText: [rowan.name, mara.name, vesper.name, refreshedArchived.name, npc.name].join(suite.Newline),
      };

      const defaultText = ScribeWorldStateBridge.buildScopedWorldStateText(baseOptions);
      const falseText = ScribeWorldStateBridge.buildScopedWorldStateText({
        ...baseOptions,
        excludeMainCastRelationships: false,
      });
      for (const includedText of [defaultText, falseText]) {
        assert.equal(includedText.includes(suite.LegacyReadOnlyTag), false);
        assert.equal(includedText.includes(mainRel.code), true);
        assert.equal(includedText.includes(suite.MainBond), true);
        assert.equal(includedText.includes(mainFacet.code), true);
        assert.equal(includedText.includes(suite.MainFacetText), true);
        assert.equal(includedText.includes(mainMilestone.code), true);
        assert.equal(includedText.includes(suite.MainMilestoneSummary), true);
        assert.equal(includedText.includes(playerRel.code), true);
        assert.equal(includedText.includes(recurringRel.code), true);
        assert.equal(includedText.includes(archivedRel.code), true);
        assert.equal(includedText.includes(npcRel.code), true);
        assert.equal(includedText.includes(mainItem.code), true);
        assert.equal(includedText.includes(mainPact.code), true);
      }

      const excludedText = ScribeWorldStateBridge.buildScopedWorldStateText({
        ...baseOptions,
        excludeMainCastRelationships: true,
      });
      assert.equal(excludedText.includes(suite.LegacyReadOnlyTag), false);
      assert.equal(excludedText.includes(mainRel.code), false);
      assert.equal(excludedText.includes(suite.MainBond), false);
      assert.equal(excludedText.includes(mainFacet.code), false);
      assert.equal(excludedText.includes(suite.MainFacetText), false);
      assert.equal(excludedText.includes(mainMilestone.code), false);
      assert.equal(excludedText.includes(suite.MainMilestoneSummary), false);
      assert.equal(excludedText.includes(playerRel.code), true);
      assert.equal(excludedText.includes(suite.PlayerBond), true);
      assert.equal(excludedText.includes(recurringRel.code), true);
      assert.equal(excludedText.includes(suite.RecurringBond), true);
      assert.equal(excludedText.includes(archivedRel.code), true);
      assert.equal(excludedText.includes(suite.ArchivedBond), true);
      assert.equal(excludedText.includes(npcRel.code), true);
      assert.equal(excludedText.includes(suite.NpcBond), true);
      assert.equal(excludedText.includes(mainItem.code), true);
      assert.equal(excludedText.includes(suite.MainItemName), true);
      assert.equal(excludedText.includes(mainPact.code), true);
      assert.equal(excludedText.includes(suite.MainPactSummary), true);
    } finally {
      store.close();
    }
  });

  it(GF55_BRIDGE_EXCLUDE_SUITE.TestOnlyMainCastEmpty, () => {
    const suite = GF55_BRIDGE_EXCLUDE_SUITE;
    const { store, campaign, rowan, mara } = createBudgetCampaign();
    try {
      const mainRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: mara.id,
        fromLabel: mara.name,
        toKind: EntityRefKind.Character,
        toRef: rowan.id,
        toLabel: rowan.name,
        bond: suite.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.createFacet(campaign.id, mainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: suite.MainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      store.worldState.createMilestone(campaign.id, mainRel.id, {
        summary: suite.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });

      const excludedText = ScribeWorldStateBridge.buildScopedWorldStateText({
        store,
        campaignId: campaign.id,
        characters: [rowan, mara],
        transcriptText: [rowan.name, mara.name].join(suite.Newline),
        excludeMainCastRelationships: true,
      });
      assert.equal(excludedText, ScribeWorldStateBridge.Settings.EmptyText);
    } finally {
      store.close();
    }
  });
});

const RP41_TASK4_PEDANT_SUITE = Object.freeze({
  SuiteTitle: 'RP #41 Task 4: PedantService RF#/RM# parsing, SecretLeak, Told, and Ruled',
  TestParseRfRm: 'parses RF# and RM# codes in CONTRADICTIONS and LEAKS blocks',
  TestSecretLeakAndTold: 'files SecretLeak on hidden RF# and hidden RM# under a public root and Told adds speaker knower + clears turn snapshots',
  TestHiddenRootKnowerAfterTold: 'honors node-level knowers under a hidden R# root after Told without re-flagging Pedant or exposing R# bond, while keeping public children dropped for non-knowers',
  TestRuledRootFacetMilestone: 'resolves Ruled on R# preserving temperature, updates + pins RF# and RM# (deleting on empty), and clears turn snapshots',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  DayTwo: 2,
  SceneOne: 1,
  TurnSeqTen: 10,
  Newline: '\n',
  PipeJoin: ' | ',
  ContradictionsHeader: '=== CONTRADICTIONS',
  LeaksHeader: '=== LEAKS',
  FacetCodeLower: 'rf01',
  MilestoneCodeLower: 'rm02',
  FacetCodeExpected: 'RF1',
  MilestoneCodeExpected: 'RM2',
  FacetCategory: 'relationship_facet',
  MilestoneCategory: 'relationship_milestone',
  PairLabel: 'Rowan -> Vesper',
  ContradictionSaid: 'Rowan claims she never trusted Vesper.',
  LeakSpeaker: 'Vesper',
  LeakFacetWords: 'I know you secretly pine over that lantern note.',
  LeakMilestoneWords: 'I heard about your secret firelight vow.',
  BondOriginal: 'Cautious watchtower partners.',
  BondUpdated: 'Sworn watchtower allies.',
  TemperatureOriginal: 'steady beneath winter rain',
  FacetTextOriginal: 'Secretly cherishes the lantern note he folded for her.',
  FacetTextUpdated: 'Openly keeps the folded lantern note in her coat.',
  MilestoneSummaryOriginal: 'Secret firelight vow beneath the bell arch.',
  MilestoneSummaryUpdated: 'Shared firelight vow beneath the bell arch.',
  PlayerPrompt: 'Rowan checks the watch roster.',
  SecondPlayerPrompt: 'Rowan checks the lantern oil beside the parapet.',
  VesperReply: 'I know you secretly pine over that lantern note. I heard about your secret firelight vow.',
  SecondVesperReply: 'You told me about that lantern note already, Rowan.',
  HiddenRootBond: 'Secretly suspects Vesper of smuggling dispatches.',
  PublicChildFacetText: 'Respects Vesper on watchtower patrol.',
  SnapshotItemName: 'Watch Lantern',
  SnapshotItemDesc: 'Keeps a snapshot on the turn.',
  EmptyText: '',
});

describe(RP41_TASK4_PEDANT_SUITE.SuiteTitle, () => {
  it(RP41_TASK4_PEDANT_SUITE.TestParseRfRm, () => {
    const suite = RP41_TASK4_PEDANT_SUITE;
    const raw = [
      suite.ContradictionsHeader,
      [suite.FacetCodeLower, suite.PairLabel, suite.FacetCategory, suite.ContradictionSaid].join(suite.PipeJoin),
      suite.LeaksHeader,
      [suite.MilestoneCodeLower, suite.LeakSpeaker, suite.LeakMilestoneWords].join(suite.PipeJoin),
    ].join(suite.Newline);

    const parsed = PedantService.parseReply(raw);
    assert.equal(parsed.unrecognizedContentLines, suite.Zero);
    assert.equal(parsed.contradictions.length, suite.One);
    assert.equal(parsed.contradictions[suite.Zero].fact, suite.FacetCodeExpected);
    assert.equal(parsed.leaks.length, suite.One);
    assert.equal(parsed.leaks[suite.Zero].fact, suite.MilestoneCodeExpected);
  });

  it(RP41_TASK4_PEDANT_SUITE.TestSecretLeakAndTold, async () => {
    const suite = RP41_TASK4_PEDANT_SUITE;
    const { store, campaign, rowan, vesper } = createBudgetCampaign();
    try {
      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: vesper.id,
        toLabel: vesper.name,
        bond: suite.BondOriginal,
        temperature: suite.TemperatureOriginal,
        visibility: WorldStateVisibility.Public,
      });
      const hiddenFacet = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Loves,
        strength: RelationshipFacetStrength.Deep,
        text: suite.FacetTextOriginal,
        visibility: WorldStateVisibility.Hidden,
      });
      const hiddenMilestone = store.worldState.createMilestone(campaign.id, root.id, {
        facetId: hiddenFacet.id,
        day: suite.DayTwo,
        sceneNumber: suite.SceneOne,
        turnSeq: suite.TurnSeqTen,
        summary: suite.MilestoneSummaryOriginal,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Hidden,
      });

      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.PlayerPrompt,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.PlayerPrompt,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.VesperReply,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: vesper.id,
            speakerName: vesper.name,
            text: suite.VesperReply,
            witnessIds: [rowan.id, vesper.id],
          },
        ],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });

      store.worldState.applyStructuredDeltas(campaign.id, {
        deltas: [
          {
            type: WorldStateStore.DeltaType.ItemAdd,
            name: suite.SnapshotItemName,
            description: suite.SnapshotItemDesc,
            holder: rowan.name,
            visibility: WorldStateVisibility.Public,
          },
        ],
        context: { characters: [rowan, vesper] },
        snapshotTurnId: pair.assistantTurn.id,
      });

      const scribeService = new ScribeService({ store });
      const { client } = createFakeClient(
        [
          [
            suite.LeaksHeader,
            [hiddenFacet.code, vesper.name, suite.LeakFacetWords].join(suite.PipeJoin),
            [hiddenMilestone.code, vesper.name, suite.LeakMilestoneWords].join(suite.PipeJoin),
          ].join(suite.Newline),
        ],
        { store },
      );

      const pedant = new PedantService({ store, client, scribeService });
      const findings = await pedant.checkTurn({
        campaignId: campaign.id,
        turn: pair.assistantTurn,
      });
      assert.equal(findings.length, suite.Two);
      const facetFinding = findings.find((entry) => entry.factId === hiddenFacet.code);
      const milestoneFinding = findings.find((entry) => entry.factId === hiddenMilestone.code);
      assert.equal(facetFinding.kind, FindingKind.SecretLeak);
      assert.equal(milestoneFinding.kind, FindingKind.SecretLeak);

      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: facetFinding.id,
        action: FindingStatus.Told,
      });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: milestoneFinding.id,
        action: FindingStatus.Told,
      });

      const facetAfterTold = store.worldState.getFacet(campaign.id, hiddenFacet.id);
      const milestoneAfterTold = store.worldState.getMilestone(campaign.id, hiddenMilestone.id);
      assert.equal(facetAfterTold.knowers.some((knower) => knower.knowerRef === vesper.id), true);
      assert.equal(milestoneAfterTold.knowers.some((knower) => knower.knowerRef === vesper.id), true);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(
        store.worldState.getFacet(campaign.id, hiddenFacet.id).knowers.some((knower) => knower.knowerRef === vesper.id),
        true,
      );
      assert.equal(
        store.worldState.getMilestone(campaign.id, hiddenMilestone.id).knowers.some((knower) => knower.knowerRef === vesper.id),
        true,
      );
    } finally {
      store.close();
    }
  });

  it(RP41_TASK4_PEDANT_SUITE.TestRuledRootFacetMilestone, () => {
    const suite = RP41_TASK4_PEDANT_SUITE;
    const { store, campaign, rowan, vesper } = createBudgetCampaign();
    try {
      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: vesper.id,
        toLabel: vesper.name,
        bond: suite.BondOriginal,
        temperature: suite.TemperatureOriginal,
        visibility: WorldStateVisibility.Public,
      });
      const facetKeep = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Trusts,
        strength: RelationshipFacetStrength.Deep,
        text: suite.FacetTextOriginal,
        visibility: WorldStateVisibility.Public,
      });
      const facetDrop = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Faint,
        text: suite.FacetTextOriginal,
        visibility: WorldStateVisibility.Public,
      });
      const milestoneKeep = store.worldState.createMilestone(campaign.id, root.id, {
        day: suite.DayTwo,
        sceneNumber: suite.SceneOne,
        turnSeq: suite.TurnSeqTen,
        summary: suite.MilestoneSummaryOriginal,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });
      const milestoneDrop = store.worldState.createMilestone(campaign.id, root.id, {
        day: suite.DayTwo,
        sceneNumber: suite.SceneOne,
        turnSeq: suite.TurnSeqTen + suite.One,
        summary: suite.MilestoneSummaryOriginal,
        weight: RelationshipMilestoneWeight.Notable,
        visibility: WorldStateVisibility.Public,
      });

      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.PlayerPrompt,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.PlayerPrompt,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.VesperReply,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: vesper.id,
            speakerName: vesper.name,
            text: suite.VesperReply,
            witnessIds: [rowan.id, vesper.id],
          },
        ],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });

      store.worldState.applyStructuredDeltas(campaign.id, {
        deltas: [
          {
            type: WorldStateStore.DeltaType.ItemAdd,
            name: suite.SnapshotItemName,
            description: suite.SnapshotItemDesc,
            holder: rowan.name,
            visibility: WorldStateVisibility.Public,
          },
        ],
        context: { characters: [rowan, vesper] },
        snapshotTurnId: pair.assistantTurn.id,
      });

      const inserted = store.insertFindings(campaign.id, pair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: rowan.id,
          subjectName: suite.PairLabel,
          factId: root.code,
          category: suite.FacetCategory,
          summary: suite.ContradictionSaid,
          quote: suite.ContradictionSaid,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: rowan.id,
          subjectName: suite.PairLabel,
          factId: facetKeep.code,
          category: suite.FacetCategory,
          summary: suite.ContradictionSaid,
          quote: suite.ContradictionSaid,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: rowan.id,
          subjectName: suite.PairLabel,
          factId: facetDrop.code,
          category: suite.FacetCategory,
          summary: suite.ContradictionSaid,
          quote: suite.ContradictionSaid,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: rowan.id,
          subjectName: suite.PairLabel,
          factId: milestoneKeep.code,
          category: suite.MilestoneCategory,
          summary: suite.ContradictionSaid,
          quote: suite.ContradictionSaid,
        },
        {
          kind: FindingKind.Contradiction,
          subjectId: rowan.id,
          subjectName: suite.PairLabel,
          factId: milestoneDrop.code,
          category: suite.MilestoneCategory,
          summary: suite.ContradictionSaid,
          quote: suite.ContradictionSaid,
        },
      ]);

      const pedant = new PedantService({ store, scribeService: new ScribeService({ store }) });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.Zero].id,
        action: FindingStatus.Ruled,
        replacementText: suite.BondUpdated,
      });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.One].id,
        action: FindingStatus.Ruled,
        replacementText: suite.FacetTextUpdated,
      });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.Two].id,
        action: FindingStatus.Ruled,
        replacementText: suite.EmptyText,
      });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.Three].id,
        action: FindingStatus.Ruled,
        replacementText: suite.MilestoneSummaryUpdated,
      });
      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: inserted[suite.Three + suite.One].id,
        action: FindingStatus.Ruled,
        replacementText: suite.EmptyText,
      });

      const updatedRoot = store.worldState.getRelationship(campaign.id, root.id);
      assert.equal(updatedRoot.bond, suite.BondUpdated);
      assert.equal(updatedRoot.temperature, suite.TemperatureOriginal);
      assert.equal(updatedRoot.pinned, true);

      const updatedFacet = store.worldState.getFacet(campaign.id, facetKeep.id);
      assert.equal(updatedFacet.text, suite.FacetTextUpdated);
      assert.equal(updatedFacet.pinned, true);
      assert.equal(store.worldState.getFacet(campaign.id, facetDrop.id), null);

      const updatedMilestone = store.worldState.getMilestone(campaign.id, milestoneKeep.id);
      assert.equal(updatedMilestone.summary, suite.MilestoneSummaryUpdated);
      assert.equal(updatedMilestone.pinned, true);
      assert.equal(store.worldState.getMilestone(campaign.id, milestoneDrop.id), null);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.worldState.getRelationship(campaign.id, root.id).bond, suite.BondUpdated);
      assert.equal(store.worldState.getFacet(campaign.id, facetKeep.id).text, suite.FacetTextUpdated);
      assert.equal(store.worldState.getMilestone(campaign.id, milestoneKeep.id).summary, suite.MilestoneSummaryUpdated);
    } finally {
      store.close();
    }
  });

  it(RP41_TASK4_PEDANT_SUITE.TestHiddenRootKnowerAfterTold, async () => {
    const suite = RP41_TASK4_PEDANT_SUITE;
    const { store, campaign, rowan, vesper } = createBudgetCampaign();
    try {
      const hiddenRoot = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: vesper.id,
        toLabel: vesper.name,
        bond: suite.HiddenRootBond,
        temperature: suite.TemperatureOriginal,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          {
            knowerKind: EntityRefKind.Character,
            knowerRef: rowan.id,
            knowerLabel: rowan.name,
          },
        ],
      });
      const hiddenFacet = store.worldState.createFacet(campaign.id, hiddenRoot.id, {
        kind: RelationshipFacetKind.Loves,
        strength: RelationshipFacetStrength.Deep,
        text: suite.FacetTextOriginal,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          {
            knowerKind: EntityRefKind.Character,
            knowerRef: rowan.id,
            knowerLabel: rowan.name,
          },
        ],
      });
      const publicFacetUnderHiddenRoot = store.worldState.createFacet(campaign.id, hiddenRoot.id, {
        kind: RelationshipFacetKind.Trusts,
        strength: RelationshipFacetStrength.Steady,
        text: suite.PublicChildFacetText,
        visibility: WorldStateVisibility.Public,
      });

      const warnedBefore = [];
      const beforeLog = {
        /**
         * @param {string} scope
         * @param {Record<string, unknown>} fields
         * @returns {void}
         */
        warn(scope, fields) {
          warnedBefore.push({ scope, fields });
        },
      };
      const resolvedBeforeTold = WorldStateSlice.resolveDirectionRefs({
        store,
        campaignId: campaign.id,
        targetCharacter: vesper,
        refs: [hiddenFacet.code, publicFacetUnderHiddenRoot.code],
        serverLog: beforeLog,
      });
      assert.deepEqual(resolvedBeforeTold, []);
      assert.equal(warnedBefore.length, suite.Two);
      assert.equal(warnedBefore[suite.Zero].fields.reason, WorldStateSlice.Settings.DropReason.NotVisible);
      assert.equal(warnedBefore[suite.One].fields.reason, WorldStateSlice.Settings.DropReason.NotVisible);

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.PlayerPrompt,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.PlayerPrompt,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.VesperReply,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: vesper.id,
            speakerName: vesper.name,
            text: suite.VesperReply,
            witnessIds: [rowan.id, vesper.id],
          },
        ],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });

      const leakReply = [
        suite.LeaksHeader,
        [hiddenFacet.code, vesper.name, suite.LeakFacetWords].join(suite.PipeJoin),
      ].join(suite.Newline);
      const scribeService = new ScribeService({ store });
      const { client } = createFakeClient([leakReply, leakReply], { store });
      const pedant = new PedantService({ store, client, scribeService });

      const firstFindings = await pedant.checkTurn({
        campaignId: campaign.id,
        turn: firstPair.assistantTurn,
      });
      assert.equal(firstFindings.length, suite.One);
      assert.equal(firstFindings[suite.Zero].kind, FindingKind.SecretLeak);
      assert.equal(firstFindings[suite.Zero].factId, hiddenFacet.code);

      pedant.resolveFinding({
        campaignId: campaign.id,
        findingId: firstFindings[suite.Zero].id,
        action: FindingStatus.Told,
      });

      const refreshedRoot = store.worldState.getRelationship(campaign.id, hiddenRoot.id);
      const refreshedFacet = store.worldState.getFacet(campaign.id, hiddenFacet.id);
      assert.equal(refreshedRoot.knowers.some((knower) => knower.knowerRef === vesper.id), false);
      assert.equal(refreshedFacet.knowers.some((knower) => knower.knowerRef === vesper.id), true);

      const selectionAfterTold = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: rowan.id },
          { kind: EntityRefKind.Character, ref: vesper.id },
        ],
        viewerRef: { kind: EntityRefKind.Character, ref: vesper.id },
      });
      assert.equal(
        selectionAfterTold.hiddenForViewer.relationships.some((entry) => entry.code === hiddenRoot.code),
        true,
      );
      assert.equal(
        selectionAfterTold.hiddenForViewer.relationships.some((entry) => entry.code === hiddenFacet.code),
        false,
      );
      assert.equal(
        selectionAfterTold.hiddenForViewer.relationships.some((entry) => entry.code === publicFacetUnderHiddenRoot.code),
        true,
      );

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SecondPlayerPrompt,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.SecondPlayerPrompt,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SecondVesperReply,
          sceneNumber: suite.SceneOne,
          witnessIds: [rowan.id, vesper.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: vesper.id,
            speakerName: vesper.name,
            text: suite.SecondVesperReply,
            witnessIds: [rowan.id, vesper.id],
          },
        ],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });

      const secondFindings = await pedant.checkTurn({
        campaignId: campaign.id,
        turn: secondPair.assistantTurn,
      });
      assert.equal(secondFindings.length, suite.Zero);

      const warnedAfter = [];
      const afterLog = {
        /**
         * @param {string} scope
         * @param {Record<string, unknown>} fields
         * @returns {void}
         */
        warn(scope, fields) {
          warnedAfter.push({ scope, fields });
        },
      };
      const resolvedAfterTold = WorldStateSlice.resolveDirectionRefs({
        store,
        campaignId: campaign.id,
        targetCharacter: vesper,
        refs: [hiddenFacet.code, publicFacetUnderHiddenRoot.code],
        serverLog: afterLog,
      });
      assert.equal(resolvedAfterTold.length, suite.One);
      assert.equal(resolvedAfterTold[suite.Zero].includes(suite.FacetTextOriginal), true);
      assert.equal(resolvedAfterTold[suite.Zero].includes(suite.HiddenRootBond), false);
      assert.equal(warnedAfter.length, suite.One);
      assert.equal(warnedAfter[suite.Zero].fields.code, publicFacetUnderHiddenRoot.code);
      assert.equal(warnedAfter[suite.Zero].fields.reason, WorldStateSlice.Settings.DropReason.NotVisible);
    } finally {
      store.close();
    }
  });
});
