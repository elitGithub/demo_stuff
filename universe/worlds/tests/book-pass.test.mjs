import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { FormatRepair } from '../src/openrouter/FormatRepair.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { BookPassService } from '../src/scribe/BookPassService.mjs';
import { ScribeAnalyzer } from '../src/scribe/ScribeAnalyzer.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeOperationFilter } from '../src/scribe/ScribeOperationFilter.mjs';
import { ScribeRepairFeedback } from '../src/scribe/ScribeRepairFeedback.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const Suite = Object.freeze({
  TempPrefix: 'worlds-book-pass-test-',
  DbFile: 'book-pass.sqlite',
  Zero: 0,
  One: 1,
  Two: 2,
  Four: 4,
  Five: 5,
  EightThousand: 8000,
  TightContextLength: 9500,
  TinyContextLength: 4200,
  TranscriptTightContextLength: 5100,
  TrimContextLength: 5400,
  RepairMarginTokens: 5,
  ThreeThousand: 3000,
  CappedMaxTokens: 6500,
  ExpectedReasoningHeadroom: 8000,
  LongPaddingRepeat: 900,
  MediumPaddingRepeat: 320,
  PaddingUnit: 'harbor ',
  SmallPromptTokens: 20,
  SmallCompletionTokens: 10,
  SmallCostUsd: 0.001,
  Title: 'Book Pass Citadel',
  Premise: 'An enclave beneath the salt cliffs.',
  StyleNotes: 'Crisp and grounded.',
  LocationOne: 'Harbor Pier',
  TimeMorning: 'Morning',
  TimeEvening: 'Evening',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan Vale',
  PresentSlug: 'mara',
  PresentName: 'Mara Kest',
  AbsentSlug: 'darius',
  AbsentName: 'Darius Vane',
  RowanSubjectId: 'S1',
  MaraSubjectId: 'S2',
  DariusSubjectId: 'S3',
  Models: Object.freeze({
    Scribe: 'test/scribe-model',
    BookPass: 'test/book-pass-model',
    Custom: 'custom/book-pass-model',
    Blank: '',
  }),
  Hook: Object.freeze({
    Code: 'H1',
    Text: 'The lighthouse bell rings twice before any smuggling boat arrives.',
    Consequence: 'Harbor watch locks the inner gate.',
    Status: HookStatus.Active,
  }),
  Facts: Object.freeze({
    HairCategory: 'hair',
    HairText: 'black, cut short',
    HairReplacement: 'silver',
    ConditionCategory: 'condition',
    TraitCategory: 'trait',
    QuotedTraitText: 'says "Never trust the harbor guard."',
    DurableBelongingCategory: 'background',
    DurableBelongingText: 'carries a brass tide-compass',
    AbsentConditionText: 'bruised shoulder from the dock',
    InvalidLabelFactId: 'F1',
    FactOneId: 'F1',
    FactOneLowerPadded: '  f1  ',
    FactTwoId: 'F2',
    FactThreeId: 'F3',
    FactEndReason: 'refined fact end attempt',
    ThreadOneId: 'T1',
    ThreadOneCloseReason: 'Mara confessed she hid the manifest under the ledger',
    ThreadTwoText: 'Harbor watch plans a midnight sweep of the pier',
  }),
  Turns: Object.freeze({
    UserOne: 'Rowan checks the wet planks along Harbor Pier.',
    AssistantOne: 'Mara shakes rain from her coat and admits she hid the harbor manifest under the ledger.',
    UserTwo: 'Rowan dries off beside the watch stove and takes the brass tide-compass Mara offers.',
    AssistantTwo: 'Mara whispers about stealing the harbor master key while Master Vane passes outside.',
  }),
  Replies: Object.freeze({
    AuditFull: [
      '=== CHANGES',
      'F2 | Mara Kest | condition | ENDED: dried off beside the stove | #4',
      '=== THREADS',
      'CLOSE T1 | Mara confessed she hid the manifest under the ledger | #2',
      'OPEN | Harbor watch plans a midnight sweep of the pier | #4',
      '=== FACTS',
      'Rowan Vale | background | carries a brass tide-compass | #3',
      '=== TOLD',
      'F3 | Mara Kest | Rowan Vale | #4',
    ].join('\n'),
    PinnedAttackAndValid: [
      '=== CHANGES',
      'F1 | Mara Kest | hair | silver | #4',
      'F1 | Mara Kest | hair | FULLER: black, cut short with a silver streak | #4',
      'F1 | Mara Kest | hair | ENDED: shaved it off | #4',
      'F2 | Mara Kest | condition | ENDED: dried off beside the stove | #4',
    ].join('\n'),
    AbsentCastAttack: [
      '=== FACTS',
      'Darius Vane | condition | bruised shoulder from the dock | #4',
      'Rowan Vale | background | carries a brass tide-compass | #3',
    ].join('\n'),
    Garbled: 'I reviewed the scene and think Mara dried off and thread T1 is done.',
    RepairedClose: [
      '=== THREADS',
      'CLOSE T1 | Mara confessed she hid the manifest under the ledger | #2',
    ].join('\n'),
    CleanVariants: Object.freeze(['', '   \n ', '(none)', 'NONE', '<none/>', 'No changes.', '**(none)**']),
    TruncatedAnswer: '=== THREADS\nCLOSE T1 | partial',
    ScribeSeedReply: [
      '=== FACTS',
      'Mara Kest | hair | black, cut short | #2',
      'Mara Kest | condition | soaked from the harbor rain | #2',
      'Mara Kest | background | stole the harbor master key | hidden | #2',
      '=== THREADS',
      'OPEN | Find who stole the harbor manifest | #2',
    ].join('\n'),
  }),
  Errors: Object.freeze({
    ModelNotConfigured: /Book pass model is not configured\./,
    RepairBudgetExceeded: /Book pass returned unparseable output and repair prompt exceeds model context budget\./,
    RepairUnparseable: /Book pass returned unparseable output after repair retry\./,
    MandatoryPromptBudget: /Book pass mandatory prompt for scene #1 exceeds/,
    TranscriptBudget: /Book pass scene #1 transcript exceeds/,
    TruncatedCutOff: /cut off at the reply length cap/,
    InvalidStore: /store must be a valid StoryStore instance\./,
    InvalidClient: /client must be null or an OpenRouterClient/,
    InvalidScribeService: /scribeService must be a valid ScribeService instance\./,
    InvalidModelProvider: /modelProvider must be null or a function\./,
    InvalidModelCatalog: /modelCatalog must be null or an object/,
    InvalidSceneNumber: /sceneNumber must be a positive integer\./,
  }),
  FakeIdPrefix: 'fake-bp-',
  FakeTextValue: 'fake',
  LogActionKey: 'action',
  SourcesKey: 'sources',
  ReadResultStatus: 'read',
  TrimmedOldMarker: 'OLD-TURN-TOKEN-ALPHA',
  TrimmedNewMarker: 'NEW-TURN-TOKEN-OMEGA',
});

const tempDirs = [];

/**
 * @returns {{store: SqliteStore, dbPath: string}}
 * @throws {Error}
 */
function createTempStore() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(tempDir);
  const dbPath = path.join(tempDir, Suite.DbFile);
  return { store: new SqliteStore(dbPath), dbPath };
}

/**
 * @param {ReadonlyArray<string | {text: string, truncated?: boolean}>} responses
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: {complete: (payload: object) => Promise<object>}, calls: Array<object>}}
 */
function createFakeClient(responses, { store = null } = {}) {
  const queue = [...responses];
  const calls = [];
  let counter = Suite.Zero;
  const client = {
    /**
     * @param {object} payload
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async complete(payload) {
      calls.push(payload);
      counter += Suite.One;
      const next = queue.length > Suite.Zero ? queue.shift() : Suite.Replies.CleanVariants[Suite.Two];
      const text = typeof next === 'string' ? next : next.text;
      const truncated = typeof next === 'object' && next !== null && next.truncated === true;
      let spendId = `${Suite.FakeIdPrefix}${counter}`;
      if (store !== null) {
        const recorded = store.recordSpend({
          campaignId: payload.campaignId,
          stage: payload.stage,
          model: payload.model,
          promptTokens: Suite.SmallPromptTokens,
          completionTokens: Suite.SmallCompletionTokens,
          costUsd: Suite.SmallCostUsd,
        });
        spendId = recorded.id;
      }
      return {
        text,
        truncated,
        spendId,
        usage: {
          promptTokens: Suite.SmallPromptTokens,
          completionTokens: Suite.SmallCompletionTokens,
          costUsd: Suite.SmallCostUsd,
        },
      };
    },
  };
  return { client, calls };
}

/**
 * @param {{bookPassModel?: string}} [options]
 * @returns {{store: SqliteStore, campaign: object, rowan: object, mara: object, darius: object, pairOne: object, pairTwo: object}}
 * @throws {Error}
 */
function createSeededWorld({ bookPassModel = Suite.Models.BookPass } = {}) {
  const { store } = createTempStore();
  store.updateSettings({
    models: {
      scribe: Suite.Models.Scribe,
      bookPass: bookPassModel,
    },
  });
  const campaign = store.createCampaign({
    title: Suite.Title,
    premise: Suite.Premise,
    styleNotes: Suite.StyleNotes,
    sceneState: {
      sceneNumber: Suite.One,
      day: Suite.One,
      timeLabel: Suite.TimeMorning,
      location: Suite.LocationOne,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      activeWalkOns: [],
    },
  });
  const rowan = store.createCharacter(campaign.id, {
    slug: Suite.PlayerSlug,
    name: Suite.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Teal,
    scribeSubjectId: Suite.RowanSubjectId,
  });
  const mara = store.createCharacter(campaign.id, {
    slug: Suite.PresentSlug,
    name: Suite.PresentName,
    isPlayer: false,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Rose,
    scribeSubjectId: Suite.MaraSubjectId,
  });
  const darius = store.createCharacter(campaign.id, {
    slug: Suite.AbsentSlug,
    name: Suite.AbsentName,
    isPlayer: false,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
    scribeSubjectId: Suite.DariusSubjectId,
  });
  store.updateCampaign(campaign.id, {
    playerCharacterId: rowan.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds: [rowan.id, mara.id],
    },
  });
  store.createCampaignHook(campaign.id, {
    text: Suite.Hook.Text,
    consequence: Suite.Hook.Consequence,
    status: Suite.Hook.Status,
  });

  const sceneOneState = {
    ...campaign.sceneState,
    presentIds: [rowan.id, mara.id],
  };
  const pairOne = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.Turns.UserOne,
      sceneNumber: Suite.One,
      witnessIds: [rowan.id, mara.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: rowan.id,
      speakerName: rowan.name,
      text: Suite.Turns.UserOne,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.Turns.AssistantOne,
      sceneNumber: Suite.One,
      witnessIds: [rowan.id, mara.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: mara.id,
        speakerName: mara.name,
        text: Suite.Turns.AssistantOne,
        witnessIds: [rowan.id, mara.id],
      },
    ],
    nextSceneState: sceneOneState,
  });

  const pairTwo = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.Turns.UserTwo,
      sceneNumber: Suite.One,
      witnessIds: [rowan.id, mara.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: rowan.id,
      speakerName: rowan.name,
      text: Suite.Turns.UserTwo,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.Turns.AssistantTwo,
      sceneNumber: Suite.One,
      witnessIds: [rowan.id, mara.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: mara.id,
        speakerName: mara.name,
        text: Suite.Turns.AssistantTwo,
        witnessIds: [rowan.id, mara.id],
      },
    ],
    nextSceneState: sceneOneState,
  });

  return { store, campaign, rowan, mara, darius, pairOne, pairTwo };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {Promise<ScribeService>}
 * @throws {Error}
 */
async function seedScribeBook(store, campaignId) {
  const { client } = createFakeClient([Suite.Replies.ScribeSeedReply], { store });
  const scribeService = new ScribeService({ store, client });
  await scribeService.updateMemory({ campaignId });
  return scribeService;
}

after(() => {
  for (const tempDir of tempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('ScribeLogCore.append recordRead: false & withdrawSources', () => {
  it('appends cited operations on already-read turns without mutating log.read and withdraws them when cited turn is deleted or edited', async () => {
    const { store, campaign, pairOne, pairTwo } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const loaded = scribeService.loadState(campaign.id);
      const readSnapshot = { ...loaded.log.read };
      assert.equal(Object.hasOwn(readSnapshot, pairOne.assistantTurn.id), true);
      assert.equal(Object.hasOwn(readSnapshot, pairTwo.assistantTurn.id), true);

      const closeThreadOp = {
        type: ScribeAnswer.Type.ThreadClose,
        thread: Suite.Facts.ThreadOneId,
        how: Suite.Facts.ThreadOneCloseReason,
        position: pairOne.assistantTurn.seq,
      };
      const addFactOp = {
        type: ScribeAnswer.Type.Fact,
        label: Suite.PlayerName,
        category: Suite.Facts.DurableBelongingCategory,
        target: null,
        text: Suite.Facts.DurableBelongingText,
        position: pairTwo.userTurn.seq,
        hidden: false,
      };

      assert.throws(
        () => ScribeLogCore.append(loaded.log, loaded.state, [closeThreadOp], {
          origin: ScribeLogCore.Origin.Story,
          messages: loaded.messages,
        }),
        { message: ScribeLogCore.Settings.AlreadyRead },
      );

      assert.throws(
        () => ScribeLogCore.append(loaded.log, loaded.state, [closeThreadOp], {
          origin: ScribeLogCore.Origin.Story,
          messages: loaded.messages,
          recordRead: Suite.FakeTextValue,
        }),
        { message: ScribeLogCore.Settings.InvalidOperation },
      );

      const nonEmptyResults = new Map(
        loaded.messages.map((message) => [message.position, Suite.ReadResultStatus]),
      );
      const appended = ScribeLogCore.append(loaded.log, loaded.state, [closeThreadOp, addFactOp], {
        origin: ScribeLogCore.Origin.Story,
        messages: loaded.messages,
        results: nonEmptyResults,
        recordRead: false,
      });

      assert.deepEqual(loaded.log.read, readSnapshot);
      assert.deepEqual(appended.entry.messageIds, []);
      assert.equal(Object.hasOwn(appended.entry, Suite.SourcesKey), false);
      assert.equal(appended.entry.operations.length, Suite.Two);
      assert.equal(appended.entry.operations[Suite.Zero].cite, pairOne.assistantTurn.id);
      assert.equal(appended.entry.operations[Suite.One].cite, pairTwo.userTurn.id);

      const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
      const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
      const afterAppend = ScribeReplay.run(loaded.log, order, null, fingerprints, null, null, loaded.messages);
      const closedThread = afterAppend.threads.find((thread) => thread.id === Suite.Facts.ThreadOneId);
      assert.notEqual(closedThread.closed, null);

      ScribeLogCore.withdrawSources(loaded.log, new Set([pairOne.assistantTurn.id]));
      const afterWithdrawOne = ScribeReplay.run(loaded.log, order, null, fingerprints, null, null, loaded.messages);
      const reopenedThread = afterWithdrawOne.threads.find((thread) => thread.id === Suite.Facts.ThreadOneId);
      assert.equal(reopenedThread, undefined);
      const survivingFact = afterWithdrawOne.facts.find((fact) => fact.text === Suite.Facts.DurableBelongingText);
      assert.notEqual(survivingFact, undefined);
      assert.equal(appended.entry.withdrawn, false);

      ScribeLogCore.withdrawSources(loaded.log, new Set([pairTwo.userTurn.id]));
      assert.equal(appended.entry.withdrawn, true);
      const afterWithdrawBoth = ScribeReplay.run(loaded.log, order, null, fingerprints, null, null, loaded.messages);
      assert.equal(
        afterWithdrawBoth.facts.some((fact) => fact.text === Suite.Facts.DurableBelongingText),
        false,
      );
    } finally {
      store.close();
    }
  });
});

describe('ScribeOperationFilter', () => {
  it('filters allowed/excluded types, anti-bloat rules, pinned facts, and absent cast operations', async () => {
    const { store, campaign, mara, pairTwo } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const loaded = scribeService.loadState(campaign.id);
      const hairFact = loaded.state.facts.find((fact) => fact.category === Suite.Facts.HairCategory);
      ScribeLogCore.rule(loaded.log, loaded.state, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: hairFact.category,
        target: null,
        text: hairFact.text,
        hidden: false,
      });
      const order = loaded.turns.map((turn) => ({ id: turn.id, position: turn.seq }));
      const fingerprints = new Map(loaded.messages.map((message) => [message.id, message.fingerprint]));
      const pinnedState = ScribeReplay.run(loaded.log, order, null, fingerprints, null, null, loaded.messages);
      const pinnedHair = pinnedState.facts.find((fact) => fact.category === Suite.Facts.HairCategory && fact.pinned);
      assert.notEqual(pinnedHair, undefined);

      const allCharacters = scribeService.listAllCharacters(campaign.id);
      const charactersById = new Map(allCharacters.map((character) => [character.id, character]));
      const ops = [
        {
          type: ScribeAnswer.Type.Night,
          position: pairTwo.assistantTurn.seq,
          marker: Suite.TimeEvening,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Suite.PresentName,
          category: Suite.Facts.TraitCategory,
          target: null,
          text: Suite.Facts.QuotedTraitText,
          position: pairTwo.assistantTurn.seq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Suite.Facts.InvalidLabelFactId,
          category: Suite.Facts.DurableBelongingCategory,
          target: null,
          text: Suite.Facts.DurableBelongingText,
          position: pairTwo.assistantTurn.seq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Change,
          fact: pinnedHair.id,
          label: Suite.PresentName,
          category: Suite.Facts.HairCategory,
          target: null,
          text: Suite.Facts.HairReplacement,
          position: pairTwo.assistantTurn.seq,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Suite.AbsentName,
          category: Suite.Facts.ConditionCategory,
          target: null,
          text: Suite.Facts.AbsentConditionText,
          position: pairTwo.assistantTurn.seq,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          label: Suite.PlayerName,
          category: Suite.Facts.DurableBelongingCategory,
          target: null,
          text: Suite.Facts.DurableBelongingText,
          position: pairTwo.userTurn.seq,
          hidden: false,
        },
      ];

      const kept = ScribeOperationFilter.filter({
        operations: ops,
        state: pinnedState,
        allCharacters,
        charactersById,
        turns: loaded.turns,
        messages: loaded.messages,
        allowedTypes: BookPassService.Settings.AllowedTypes,
        protectPinnedFacts: true,
      });

      assert.equal(kept.length, Suite.One);
      assert.equal(kept[Suite.Zero].text, Suite.Facts.DurableBelongingText);

      const refinedState = {
        ...pinnedState,
        facts: pinnedState.facts.map((fact) => {
          if (fact.id === Suite.Facts.FactOneId) {
            return { ...fact, pinned: false };
          }
          if (fact.id === Suite.Facts.FactTwoId) {
            return { ...fact, pinned: true };
          }
          return fact;
        }),
        refinements: [
          { from: Suite.Facts.FactOneId, to: Suite.Facts.FactTwoId },
          { from: Suite.Facts.FactTwoId, to: Suite.Facts.FactOneId },
        ],
      };
      const refinedBlocked = ScribeOperationFilter.filter({
        operations: [
          {
            type: ScribeAnswer.Type.End,
            fact: Suite.Facts.FactOneLowerPadded,
            label: Suite.PresentName,
            category: Suite.Facts.HairCategory,
            target: null,
            reason: Suite.Facts.FactEndReason,
            position: pairTwo.assistantTurn.seq,
          },
        ],
        state: refinedState,
        allCharacters,
        charactersById,
        turns: loaded.turns,
        messages: loaded.messages,
        allowedTypes: BookPassService.Settings.AllowedTypes,
        protectPinnedFacts: true,
      });
      assert.equal(refinedBlocked.length, Suite.Zero);
    } finally {
      store.close();
    }
  });
});

describe('BookPassService', () => {
  it('validates constructor arguments, reports usesCustomModelProvider, and handles blank model or empty scene', async () => {
    const { store, campaign } = createSeededWorld({ bookPassModel: Suite.Models.Blank });
    try {
      const scribeService = new ScribeService({ store });
      assert.throws(() => new BookPassService({ store: null, scribeService }), Suite.Errors.InvalidStore);
      assert.throws(() => new BookPassService({ store, client: {}, scribeService }), Suite.Errors.InvalidClient);
      assert.throws(() => new BookPassService({ store, scribeService: {} }), Suite.Errors.InvalidScribeService);
      assert.throws(
        () => new BookPassService({ store, scribeService, modelProvider: Suite.FakeTextValue }),
        Suite.Errors.InvalidModelProvider,
      );
      assert.throws(
        () => new BookPassService({ store, scribeService, modelCatalog: {} }),
        Suite.Errors.InvalidModelCatalog,
      );

      const { client } = createFakeClient([], { store });
      const defaultService = new BookPassService({ store, client, scribeService });
      assert.equal(defaultService.usesCustomModelProvider(), false);

      const skippedModel = await defaultService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: false,
      });
      assert.deepEqual(skippedModel, {
        ran: false,
        sceneNumber: Suite.One,
        operationsAdded: Suite.Zero,
        threadsClosed: Suite.Zero,
        threadsOpened: Suite.Zero,
        factsEnded: Suite.Zero,
        skippedReason: BookPassService.Settings.SkippedReason.ModelNotConfigured,
      });

      await assert.rejects(
        () => defaultService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        Suite.Errors.ModelNotConfigured,
      );

      const customService = new BookPassService({
        store,
        client,
        scribeService,
        modelProvider: () => Suite.Models.Custom,
      });
      assert.equal(customService.usesCustomModelProvider(), true);

      const skippedScene = await customService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.Five,
        force: true,
      });
      assert.deepEqual(skippedScene, {
        ran: false,
        sceneNumber: Suite.Five,
        operationsAdded: Suite.Zero,
        threadsClosed: Suite.Zero,
        threadsOpened: Suite.Zero,
        factsEnded: Suite.Zero,
        skippedReason: BookPassService.Settings.SkippedReason.NoSceneTurns,
      });

      await assert.rejects(
        () => customService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.Zero }),
        Suite.Errors.InvalidSceneNumber,
      );
    } finally {
      store.close();
    }
  });

  it('closes open threads, ends stale conditions, adds missed facts/told, preserves log.read, and advances lastBookPassScene', async () => {
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const beforeRead = { ...scribeService.loadState(campaign.id).log.read };
      const { client, calls } = createFakeClient([Suite.Replies.AuditFull], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
        logContext: { action: ReplyLogAction.Play },
      });

      assert.deepEqual(result, {
        ran: true,
        sceneNumber: Suite.One,
        operationsAdded: Suite.Five,
        threadsClosed: Suite.One,
        threadsOpened: Suite.One,
        factsEnded: Suite.One,
        skippedReason: null,
      });
      assert.equal(calls.length, Suite.One);
      assert.equal(calls[Suite.Zero].model, Suite.Models.BookPass);
      assert.equal(calls[Suite.Zero].stage, SpendStage.Scribe);
      assert.equal(calls[Suite.Zero].logContext[Suite.LogActionKey], ReplyLogAction.BookPass);
      const userPrompt = calls[Suite.Zero].messages[Suite.One].content;
      assert.equal(userPrompt.includes(Suite.Hook.Code), true);
      assert.equal(userPrompt.includes(Suite.Facts.ThreadOneId), true);
      assert.equal(userPrompt.includes(Suite.Turns.AssistantOne), true);

      const afterLoaded = scribeService.loadState(campaign.id);
      assert.deepEqual(afterLoaded.log.read, beforeRead);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.One);

      const closedThread = afterLoaded.state.threads.find((thread) => thread.id === Suite.Facts.ThreadOneId);
      assert.notEqual(closedThread.closed, null);
      assert.equal(
        afterLoaded.state.threads.some((thread) => thread.text === Suite.Facts.ThreadTwoText && thread.closed === null),
        true,
      );
      const endedCondition = afterLoaded.state.facts.find((fact) => fact.id === Suite.Facts.FactTwoId);
      assert.equal(endedCondition.status, ScribeReplay.Status.Ended);
      assert.equal(
        afterLoaded.state.facts.some((fact) => fact.text === Suite.Facts.DurableBelongingText),
        true,
      );
      const toldSecret = afterLoaded.state.facts.find((fact) => fact.id === Suite.Facts.FactThreeId);
      assert.equal(toldSecret.told.includes(Suite.RowanSubjectId), true);
    } finally {
      store.close();
    }
  });

  it('refuses Change, Refine, and End targeting pinned facts and blocks absent-cast hallucinations', async () => {
    const { store, campaign, mara } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const loaded = scribeService.loadState(campaign.id);
      const hairFact = loaded.state.facts.find((fact) => fact.id === Suite.Facts.FactOneId);
      ScribeLogCore.rule(loaded.log, loaded.state, {
        type: ScribeLogCore.Ruling.Pin,
        subject: mara.scribeSubjectId,
        category: hairFact.category,
        target: null,
        text: hairFact.text,
        hidden: false,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: false,
      });

      const { client } = createFakeClient(
        [Suite.Replies.PinnedAttackAndValid, Suite.Replies.AbsentCastAttack],
        { store },
      );
      const bookPassService = new BookPassService({ store, client, scribeService });

      const pinnedResult = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(pinnedResult.operationsAdded, Suite.One);
      assert.equal(pinnedResult.factsEnded, Suite.One);

      const afterPinned = scribeService.loadState(campaign.id).state;
      const survivingHair = afterPinned.facts.find((fact) => fact.id === Suite.Facts.FactOneId);
      assert.equal(survivingHair.status, ScribeReplay.Status.InForce);
      assert.equal(survivingHair.text, Suite.Facts.HairText);
      assert.equal(survivingHair.pinned, true);

      const absentResult = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(absentResult.operationsAdded, Suite.One);
      const afterAbsent = scribeService.loadState(campaign.id).state;
      assert.equal(
        afterAbsent.facts.some((fact) => fact.text === Suite.Facts.AbsentConditionText),
        false,
      );
      assert.equal(
        afterAbsent.facts.some((fact) => fact.text === Suite.Facts.DurableBelongingText),
        true,
      );
    } finally {
      store.close();
    }
  });

  it('recognizes explicit no-changes responses with zero repair calls and advances lastBookPassScene even when no book exists yet', async () => {
    for (const variant of Suite.Replies.CleanVariants) {
      assert.equal(BookPassService.isExplicitNoChanges(variant), true);
    }
    assert.equal(BookPassService.isExplicitNoChanges(Suite.Replies.Garbled), false);

    const { store, campaign } = createSeededWorld();
    try {
      assert.equal(store.getScribeBook(campaign.id), null);
      const scribeService = new ScribeService({ store });
      const { client, calls } = createFakeClient([Suite.Replies.CleanVariants[Suite.Four]], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.deepEqual(result, {
        ran: true,
        sceneNumber: Suite.One,
        operationsAdded: Suite.Zero,
        threadsClosed: Suite.Zero,
        threadsOpened: Suite.Zero,
        factsEnded: Suite.Zero,
        skippedReason: null,
      });
      assert.equal(calls.length, Suite.One);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.One);
    } finally {
      store.close();
    }
  });

  it('repairs garbled output once with BookPassRepair, rejects double-garbled output, and never repairs truncated replies', async () => {
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient(
        [
          Suite.Replies.Garbled,
          Suite.Replies.RepairedClose,
          Suite.Replies.Garbled,
          Suite.Replies.Garbled,
          { text: Suite.Replies.TruncatedAnswer, truncated: true },
        ],
        { store },
      );
      const bookPassService = new BookPassService({ store, client, scribeService });

      const repairedResult = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(repairedResult.threadsClosed, Suite.One);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.Zero].logContext[Suite.LogActionKey], ReplyLogAction.BookPass);
      assert.equal(calls[Suite.One].logContext[Suite.LogActionKey], ReplyLogAction.BookPassRepair);

      await assert.rejects(
        () => bookPassService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        Suite.Errors.RepairUnparseable,
      );
      assert.equal(calls.length, Suite.Four);

      await assert.rejects(
        () => bookPassService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        Suite.Errors.TruncatedCutOff,
      );
      assert.equal(calls.length, Suite.Five);
    } finally {
      store.close();
    }
  });

  it('uses capped maxTokens (min(replyReserve, 6500)) and maxReasoningHeadroom (8000) for both RequestBudget and client.complete', async () => {
    const { store, campaign } = createSeededWorld();
    try {
      store.updateSettings({ replyReserve: Suite.EightThousand });
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient([Suite.Replies.CleanVariants[Suite.Two]], { store });
      const modelCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.TightContextLength;
        },
      };
      const bookPassService = new BookPassService({ store, client, scribeService, modelCatalog });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(result.ran, true);
      assert.equal(calls.length, Suite.One);
      assert.equal(calls[Suite.Zero].maxTokens, Suite.CappedMaxTokens);
      assert.equal(calls[Suite.Zero].maxReasoningHeadroom, Suite.ExpectedReasoningHeadroom);
    } finally {
      store.close();
    }
  });

  it('rejects mandatory prompt overflow and zero-entry transcript overflow with RangeError, zero LLM calls, and unchanged lastBookPassScene', async () => {
    const { store, campaign, rowan, mara } = createSeededWorld();
    try {
      store.updateSettings({ replyReserve: Suite.ThreeThousand });
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient([], { store });

      const tinyCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.TinyContextLength;
        },
      };
      const tinyService = new BookPassService({ store, client, scribeService, modelCatalog: tinyCatalog });
      await assert.rejects(
        () => tinyService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        (error) => error instanceof RangeError && Suite.Errors.MandatoryPromptBudget.test(error.message),
      );
      assert.equal(calls.length, Suite.Zero);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.Zero);

      const oversizedText = Suite.PaddingUnit.repeat(Suite.LongPaddingRepeat);
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: oversizedText,
          sceneNumber: Suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: oversizedText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: oversizedText,
          sceneNumber: Suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: oversizedText,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: store.getCampaign(campaign.id).sceneState,
      });

      const zeroEntryCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.TranscriptTightContextLength;
        },
      };
      const zeroEntryService = new BookPassService({ store, client, scribeService, modelCatalog: zeroEntryCatalog });
      await assert.rejects(
        () => zeroEntryService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        (error) => error instanceof RangeError && Suite.Errors.TranscriptBudget.test(error.message),
      );
      assert.equal(calls.length, Suite.Zero);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.Zero);
    } finally {
      store.close();
    }
  });

  it('trims multi-turn transcript keeping newest fitting turns, throws RepairBudgetExceeded when repair overflows, and never regresses lastBookPassScene', async () => {
    const { store, campaign, rowan, mara } = createSeededWorld();
    try {
      store.updateSettings({ replyReserve: Suite.ThreeThousand });
      const oldText = `${Suite.TrimmedOldMarker} ${Suite.PaddingUnit.repeat(Suite.MediumPaddingRepeat)}`;
      const newText = `${Suite.TrimmedNewMarker} ${Suite.Turns.AssistantTwo}`;
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: oldText,
          sceneNumber: Suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: oldText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: newText,
          sceneNumber: Suite.One,
          witnessIds: [rowan.id, mara.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: newText,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: store.getCampaign(campaign.id).sceneState,
      });

      const scribeService = await seedScribeBook(store, campaign.id);
      store.updateScribeBookPassScene(campaign.id, Suite.Two);

      const { client, calls } = createFakeClient(
        [Suite.Replies.CleanVariants[Suite.Two], Suite.Replies.Garbled],
        { store },
      );
      const trimCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.TrimContextLength;
        },
      };
      const bookPassService = new BookPassService({ store, client, scribeService, modelCatalog: trimCatalog });

      const trimmedResult = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(trimmedResult.ran, true);
      assert.equal(calls.length, Suite.One);
      const sentPrompt = calls[Suite.Zero].messages[Suite.One].content;
      assert.equal(sentPrompt.includes(Suite.TrimmedNewMarker), true);
      assert.equal(sentPrompt.includes(Suite.TrimmedOldMarker), false);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.Two);

      const measureBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.ThreeThousand,
        charsPerToken: RequestBudget.charsPerToken({ store, model: Suite.Models.BookPass }),
      });
      const exactUsedTokens =
        measureBudget.estimate(BookPassService.Prompt) + measureBudget.estimate(sentPrompt);
      const tightRepairContext = Suite.ThreeThousand + exactUsedTokens + Suite.RepairMarginTokens;
      const repairBudgetCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return tightRepairContext;
        },
      };
      const repairBudgetService = new BookPassService({
        store,
        client,
        scribeService,
        modelCatalog: repairBudgetCatalog,
      });
      await assert.rejects(
        () => repairBudgetService.runForScene({ campaignId: campaign.id, sceneNumber: Suite.One, force: true }),
        Suite.Errors.RepairBudgetExceeded,
      );
      assert.equal(calls.length, Suite.Two);
    } finally {
      store.close();
    }
  });

  it('allows CONCEALED in BookPass even on a pinned fact and snapshots scene participants deterministically', async () => {
    const concealFixture = Object.freeze({
      NewcomerName: 'Oren',
      NewcomerSlug: 'oren',
      NewcomerInitials: 'OR',
      PinnedHairCategory: 'hair',
      PinnedHairText: 'silver',
      ConcealReply: [
        '=== CHANGES',
        'F1 | Mara | hair | CONCEALED: pulls her hood low before entering town | #2',
      ].join('\n'),
      FactPlaceholder: 'F1',
      PromptMarker: 'CONCEALED:',
    });
    const { store, campaign, rowan, mara } = createSeededWorld();
    try {
      const oren = store.createCharacter(campaign.id, {
        slug: concealFixture.NewcomerSlug,
        name: concealFixture.NewcomerName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
        avatarInitials: concealFixture.NewcomerInitials,
      });
      const scribeService = await seedScribeBook(store, campaign.id);
      const loadedBefore = scribeService.loadState(campaign.id);
      const maraRow = store.getCharacter(campaign.id, mara.id);
      const rowanRow = store.getCharacter(campaign.id, rowan.id);
      const orenSynced = ScribeLogCore.syncCharacterSubject(loadedBefore.log, loadedBefore.state, {
        name: oren.name,
        aliases: oren.aliases,
      });
      store.updateCharacter(campaign.id, oren.id, { scribeSubjectId: orenSynced.subjectId });
      const stateWithOren = ScribeReplay.run(
        loadedBefore.log,
        loadedBefore.turns.map((turn) => ({ id: turn.id, position: turn.seq })),
        null,
        new Map(loadedBefore.messages.map((message) => [message.id, message.fingerprint])),
        null,
        null,
        loadedBefore.messages,
      );
      const pinEntry = ScribeLogCore.rule(loadedBefore.log, stateWithOren, {
        type: ScribeLogCore.Ruling.Pin,
        subject: maraRow.scribeSubjectId,
        category: concealFixture.PinnedHairCategory,
        target: null,
        text: concealFixture.PinnedHairText,
        hidden: false,
      });
      const pinnedFactId = pinEntry.operations[Suite.Zero].fact;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(loadedBefore.log),
        lastTurnSeq: loadedBefore.lastTurnSeq,
        dirty: false,
      });

      assert.equal(BookPassService.Prompt.includes(concealFixture.PromptMarker), true);
      assert.equal(BookPassService.Settings.AllowedTypes.includes(ScribeAnswer.Type.Conceal), true);

      const concealLine = concealFixture.ConcealReply.replace(concealFixture.FactPlaceholder, pinnedFactId);
      const { client } = createFakeClient([concealLine], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });
      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });
      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, Suite.One);

      const afterState = scribeService.loadState(campaign.id).state;
      const pinnedFact = afterState.facts.find((fact) => fact.id === pinnedFactId);
      assert.equal(pinnedFact.pinned, true);
      assert.equal(pinnedFact.text, concealFixture.PinnedHairText);
      assert.equal(pinnedFact.hidden, true);
      assert.equal(ScribeKnowledge.knows(afterState, maraRow.scribeSubjectId, pinnedFact), true);
      assert.equal(ScribeKnowledge.knows(afterState, rowanRow.scribeSubjectId, pinnedFact), true);
      assert.equal(ScribeKnowledge.knows(afterState, orenSynced.subjectId, pinnedFact), false);
    } finally {
      store.close();
    }
  });
});

const Rp33Suite = Object.freeze({
  SuiteName: 'RP #33 Task 2: BookPassService glued citation acceptance & ScribeRepairFeedback wiring',
  TestGluedNoRepair: 'accepts glued (#n) rows on attempt 1 with zero repair calls and applies operations',
  TestDiagnosticRepair: 'passes rejected-row diagnostics and reason hints into BookPassRepair on malformed rows and applies repaired ops',
  TestTightBudgetFallback: 'falls back to base BookPassService RepairLines under tight budget without throwing RepairBudgetExceeded',
  EmptyText: '',
  GluedFactText: 'carries a brass tide-compass',
  GluedReply: [
    '=== FACTS',
    'Rowan Vale | background | carries a brass tide-compass (#3)',
    '=== THREADS',
    'CLOSE T1 | Mara confessed she hid the manifest under the ledger (#2)',
  ].join('\n'),
  MalformedCategoryRow: 'Mara Kest |  | restless beside the watch stove | #4',
  MalformedCitationRow: 'Rowan Vale | background | carries a brass tide-compass | #0',
  FactCategoryDiagnosticPrefix: '- [FACTS] Category: ',
  FactCitationDiagnosticPrefix: '- [FACTS] Citation: ',
  MalformedReply: [
    '=== FACTS',
    'Mara Kest |  | restless beside the watch stove | #4',
    'Rowan Vale | background | carries a brass tide-compass | #0',
  ].join('\n'),
  LongMalformedReply: [
    '=== FACTS',
    'Mara Kest |  | restless beside the watch stove while listening to the rain along the northern harbor pier | #4',
    'Rowan Vale |  | wary along the locked dockhouse steps while watching the lantern flicker | #3',
    'Rowan Vale | background | carries a brass tide-compass | #0',
  ].join('\n'),
});

describe(Rp33Suite.SuiteName, () => {
  it(Rp33Suite.TestGluedNoRepair, async () => {
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient([Rp33Suite.GluedReply], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.equal(calls.length, Suite.One);
      assert.equal(calls[Suite.Zero].logContext[Suite.LogActionKey], ReplyLogAction.BookPass);
      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, Suite.Two);
      assert.equal(result.threadsClosed, Suite.One);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, Suite.One);
      const afterState = scribeService.loadState(campaign.id).state;
      assert.equal(afterState.facts.some((fact) => fact.text === Rp33Suite.GluedFactText), true);
    } finally {
      store.close();
    }
  });

  it(Rp33Suite.TestDiagnosticRepair, async () => {
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient(
        [Rp33Suite.MalformedReply, Suite.Replies.RepairedClose],
        { store },
      );
      const bookPassService = new BookPassService({ store, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.equal(result.ran, true);
      assert.equal(result.threadsClosed, Suite.One);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.Zero].logContext[Suite.LogActionKey], ReplyLogAction.BookPass);
      assert.equal(calls[Suite.One].logContext[Suite.LogActionKey], ReplyLogAction.BookPassRepair);

      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.includes(ScribeRepairFeedback.Settings.RejectedHeading), true);
      assert.equal(
        repairPrompt.includes(`${Rp33Suite.FactCategoryDiagnosticPrefix}${Rp33Suite.MalformedCategoryRow}`),
        true,
      );
      assert.equal(
        repairPrompt.includes(`${Rp33Suite.FactCitationDiagnosticPrefix}${Rp33Suite.MalformedCitationRow}`),
        true,
      );
      assert.equal(
        repairPrompt.includes(ScribeRepairFeedback.Settings.MigratedCategoryHint),
        true,
      );
      assert.equal(
        repairPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Citation]),
        true,
      );
      assert.equal(
        repairPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Shape]),
        false,
      );
      assert.equal(
        repairPrompt.includes(ScribeRepairFeedback.Settings.ReasonHints[ScribeAnswer.Reason.Name]),
        false,
      );
    } finally {
      store.close();
    }
  });

  it(Rp33Suite.TestTightBudgetFallback, async () => {
    const { store, campaign } = createSeededWorld();
    try {
      store.updateSettings({ replyReserve: Suite.ThreeThousand });
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client: probeClient, calls: probeCalls } = createFakeClient(
        [Suite.Replies.CleanVariants[Suite.Two]],
        { store },
      );
      const probeService = new BookPassService({ store, client: probeClient, scribeService });
      await probeService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      const sentPrompt = probeCalls[Suite.Zero].messages[Suite.One].content;
      const measureBudget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.ThreeThousand,
        charsPerToken: RequestBudget.charsPerToken({ store, model: Suite.Models.BookPass }),
      });
      const baseRepairPrompt = FormatRepair.buildUserPrompt({
        repairInstructions: BookPassService.Settings.RepairLines,
        invalidOutput: Rp33Suite.EmptyText,
        originalUserPrompt: sentPrompt,
      });
      const diagnosticLines = ScribeRepairFeedback.buildInstructions({
        baseLines: BookPassService.Settings.RepairLines,
        refused: ScribeAnswer.parseStory(Rp33Suite.LongMalformedReply).refused,
      });
      const diagnosticRepairPrompt = FormatRepair.buildUserPrompt({
        repairInstructions: diagnosticLines,
        invalidOutput: Rp33Suite.EmptyText,
        originalUserPrompt: sentPrompt,
      });
      const systemTokens = measureBudget.estimate(BookPassService.Prompt);
      const baseNeededTokens = systemTokens + measureBudget.estimate(baseRepairPrompt);
      const diagnosticNeededTokens = systemTokens + measureBudget.estimate(diagnosticRepairPrompt);
      assert.equal(diagnosticNeededTokens > baseNeededTokens, true);

      const tightCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.ThreeThousand + baseNeededTokens;
        },
      };
      const { client, calls } = createFakeClient(
        [Rp33Suite.LongMalformedReply, Suite.Replies.RepairedClose],
        { store },
      );
      const tightService = new BookPassService({
        store,
        client,
        scribeService,
        modelCatalog: tightCatalog,
      });

      const result = await tightService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.equal(result.ran, true);
      assert.equal(result.threadsClosed, Suite.One);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.One].logContext[Suite.LogActionKey], ReplyLogAction.BookPassRepair);
      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.startsWith(BookPassService.Settings.RepairLines[Suite.Zero]), true);
      assert.equal(repairPrompt.includes(ScribeRepairFeedback.Settings.RejectedHeading), false);
    } finally {
      store.close();
    }
  });
});

const Rp34BookPassSuite = Object.freeze({
  DomainPromptLine: 'Label | category | statement | domain: tag1, tag2 | #n',
  ScenePromptLine: 'Label | category | statement | scene | #n',
  GlossaryTerm: 'Harbor Charter',
  GlossaryDefinition: 'Ancient shipping laws.',
  DomainArcane: 'arcane',
  DomainCathedral: 'cathedral',
  DomainGuild: 'guild',
  DomainLaw: 'law',
  NpcHandle: 'harbor-clerk',
  NpcName: 'Clerk Bren',
  NpcRole: 'Harbor clerk',
  ExpectedKnowledgeLine: 'KNOWLEDGE DOMAINS:\narcane, cathedral, guild, law',
  DomainFactText: 'harbor tariffs exempt cathedral courier vessels',
  SceneFactText: 'whispered that the ledger key hides under the loose floorboard',
  ScopedReply: [
    '=== FACTS',
    'Rowan Vale | background | harbor tariffs exempt cathedral courier vessels | domain: cathedral, law | #2',
    'Mara Kest | background | whispered that the ledger key hides under the loose floorboard | scene | #2',
  ].join('\n'),
  EmptyReply: '(none)',
  TestForwardDomainsAndScopes: 'forwards KNOWLEDGE DOMAINS from all sources and applies domain and scene facts in runForScene',
  TestOptionalStoreMethods: 'succeeds cleanly when store omits optional listAllGlossaryEntries and listAllEncounterNpcs methods',
});

describe('RP #34 Task 2: BookPassService KNOWLEDGE DOMAINS & 4-tier scoped facts', () => {
  it(Rp34BookPassSuite.TestForwardDomainsAndScopes, async () => {
    const suite = Rp34BookPassSuite;
    const { store, campaign, rowan } = createSeededWorld();
    try {
      store.createGlossaryEntry(campaign.id, {
        term: suite.GlossaryTerm,
        definition: suite.GlossaryDefinition,
        knowledgeDomains: [suite.DomainArcane],
      });
      store.updateCharacter(campaign.id, rowan.id, {
        knowledgeDomains: [suite.DomainGuild],
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        role: suite.NpcRole,
        knowledgeDomains: [suite.DomainLaw],
      });
      const scribeService = await seedScribeBook(store, campaign.id);
      const seededLoaded = scribeService.loadState(campaign.id);
      ScribeLogCore.rule(seededLoaded.log, seededLoaded.state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: Suite.RowanSubjectId,
        category: Suite.Facts.DurableBelongingCategory,
        target: null,
        text: suite.GlossaryDefinition,
        hidden: false,
        scope: ScribeAnswer.Scope.Domain,
        domains: [suite.DomainCathedral],
        cite: null,
        position: Suite.Zero,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(seededLoaded.log),
        lastTurnSeq: seededLoaded.lastTurnSeq,
        dirty: false,
      });

      assert.equal(BookPassService.Prompt.includes(suite.DomainPromptLine), true);
      assert.equal(BookPassService.Prompt.includes(suite.ScenePromptLine), true);
      assert.equal(BookPassService.Prompt.includes(ScribeAnalyzer.Settings.Headings.KnowledgeDomains.slice(Suite.Zero, -Suite.One)), true);

      const { client, calls } = createFakeClient([suite.ScopedReply], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });
      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, Suite.Two);
      const userPrompt = calls[Suite.Zero].messages[Suite.One].content;
      assert.equal(userPrompt.includes(suite.ExpectedKnowledgeLine), true);

      const reloaded = scribeService.loadState(campaign.id);
      const domainFact = reloaded.state.facts.find((fact) => fact.text === suite.DomainFactText);
      const sceneFact = reloaded.state.facts.find((fact) => fact.text === suite.SceneFactText);
      assert.notEqual(domainFact, undefined);
      assert.equal(domainFact.scope, ScribeAnswer.Scope.Domain);
      assert.deepEqual(domainFact.domains, [suite.DomainCathedral, suite.DomainLaw]);
      assert.notEqual(sceneFact, undefined);
      assert.equal(sceneFact.scope, ScribeAnswer.Scope.Scene);
      assert.deepEqual(sceneFact.domains, []);
    } finally {
      store.close();
    }
  });

  it(Rp34BookPassSuite.TestOptionalStoreMethods, async () => {
    const suite = Rp34BookPassSuite;
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const minimalStore = {
        getSettings: () => store.getSettings(),
        getCampaign: (id) => store.getCampaign(id),
        getScribeBook: (id) => store.getScribeBook(id),
        listCampaignHooks: (id) => store.listCampaignHooks(id),
        saveScribeBook: (id, payload) => store.saveScribeBook(id, payload),
        updateScribeBookPassScene: (id, scene) => store.updateScribeBookPassScene(id, scene),
        recordModelUsage: (payload) => store.recordModelUsage(payload),
        lowestCharsPerToken: (modelId) => store.lowestCharsPerToken(modelId),
        lowestCharsPerTokenOverall: () => store.lowestCharsPerTokenOverall(),
      };
      const { client, calls } = createFakeClient([suite.EmptyReply], { store });
      const bookPassService = new BookPassService({ store: minimalStore, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: Suite.One,
        force: true,
      });

      assert.equal(result.ran, true);
      assert.equal(calls.length, Suite.One);
      assert.equal(
        calls[Suite.Zero].messages[Suite.One].content.includes(ScribeAnalyzer.Settings.Headings.KnowledgeDomains),
        false,
      );
    } finally {
      store.close();
    }
  });
});

const Rp36BookPassSuite = Object.freeze({
  SuiteName: 'RP #36 Task 2: BookPassService Hygiene, Scoped World State & Rollback',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  ExpectedMaxTokensCap: 6500,
  ExpectedReasoningHeadroom: 8000,
  TestSettingsAndPromptHygiene: 'pins 6500/8000 budgets, includes all 15 structured types, validates runForScene options strictly, and enforces anti-bloat and time-gated prompt rules',
  TestScopedCrossSceneRetireAndRollback: 'injects scoped worldStateText excluding distant items, retires earlier-scene stale item/pact/fact citing closing scene #n, and rolls back on scene-break turn delete',
  TestMigratedRedirectAndAbortGuard: 'redirects migrated belonging FACTS via BookPassRepair into === ITEMS and skips structured writes on pre-write abort',
  TestStructuredOnlyWithNullBook: 'persists structured-only deltas and advances lastBookPassScene when no scribe_books row exists yet',
  TimeGatedPromptMarker: 'NEVER close a time-gated or conditional thread',
  NoDuplicatePromptMarker: 'Never re-file any fact, item, relationship, or pact already present',
  AbilityAntiBloatPromptMarker: 'as ability, trait, or condition',
  CrossSceneRetirePromptMarker: 'retire an earlier-scene stale item, pact, or fact',
  ItemsBlockMarker: '=== ITEMS',
  RelationsBlockMarker: '=== RELATIONS',
  PactsBlockMarker: '=== PACTS',
  WashStandItemName: '300 Silver Coins',
  WashStandItemQty: '300 replicated silver coins',
  WashStandPlaceRef: 'harbor-pier',
  DistantItemName: 'Mountain Obsidian Idol',
  DistantPlaceRef: 'mountain-citadel',
  DistantPlaceLabel: 'Mountain Citadel',
  PactSummary: 'Rowan will split the harbor tally with Mara at dusk',
  SceneTwoUserText: 'Rowan and Mara review the spent silver on Harbor Pier.',
  SceneTwoAssistantText: 'Mara confirms the wash-stand coins are gone and the tally pact is settled.',
  SceneThreeLocation: 'Upper Watchtower',
  SceneThreeUserText: 'Rowan climbs to the Upper Watchtower.',
  SceneThreeAssistantText: 'The harbor bell rings from below.',
  CrossSceneRetireReply: [
    '=== CHANGES',
    'F2 | Mara Kest | condition | ENDED: dried off before scene 2 ended | #6',
    '=== ITEMS',
    'REMOVE | I1 | status: consumed | split earlier and spent | #6',
    '=== PACTS',
    'END | P1 | status: fulfilled | tally split settled in scene 2 | #6',
  ].join('\n'),
  ForbiddenBelongingReply: [
    '=== FACTS',
    'Rowan Vale | belonging | carries a brass tide-compass | #3',
  ].join('\n'),
  RepairedItemReply: [
    '=== ITEMS',
    'ADD | Brass tide-compass | holder: Rowan Vale | heavy brass compass | #3',
  ].join('\n'),
  ActiveItemsHeading: 'ACTIVE ITEMS:',
  ActivePactsHeading: 'ACTIVE PACTS:',
  LedgerHeading: 'LEDGER:',
  NarratorName: 'Narrator',
  BlankSnapshotTurnId: '   ',
  NonStringSnapshotTurnId: 123,
  UnknownOptionKey: 'extraUnknownKey',
  SymbolOptionKey: Symbol('badBookPassOption'),
});

describe(Rp36BookPassSuite.SuiteName, () => {
  it(Rp36BookPassSuite.TestSettingsAndPromptHygiene, async () => {
    const suite = Rp36BookPassSuite;
    assert.equal(BookPassService.Settings.MaxTokensCap, suite.ExpectedMaxTokensCap);
    assert.equal(BookPassService.Settings.MaxReasoningHeadroom, suite.ExpectedReasoningHeadroom);
    for (const structuredType of ScribeAnswer.StructuredTypes) {
      assert.equal(BookPassService.Settings.AllowedTypes.includes(structuredType), true, structuredType);
    }

    assert.equal(BookPassService.Prompt.includes(suite.ItemsBlockMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.RelationsBlockMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.PactsBlockMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.CrossSceneRetirePromptMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.TimeGatedPromptMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.NoDuplicatePromptMarker), true);
    assert.equal(BookPassService.Prompt.includes(suite.AbilityAntiBloatPromptMarker), true);

    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = new ScribeService({ store });
      const { client } = createFakeClient([], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });

      await assert.rejects(
        () => bookPassService.runForScene({
          campaignId: campaign.id,
          sceneNumber: suite.One,
          [suite.UnknownOptionKey]: true,
        }),
        TypeError,
      );
      await assert.rejects(
        () => bookPassService.runForScene({
          campaignId: campaign.id,
          sceneNumber: suite.One,
          [suite.SymbolOptionKey]: true,
        }),
        TypeError,
      );
      await assert.rejects(
        () => bookPassService.runForScene({
          campaignId: campaign.id,
          sceneNumber: suite.One,
          snapshotTurnId: suite.NonStringSnapshotTurnId,
        }),
        TypeError,
      );
      await assert.rejects(
        () => bookPassService.runForScene({
          campaignId: campaign.id,
          sceneNumber: suite.One,
          snapshotTurnId: suite.BlankSnapshotTurnId,
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it(Rp36BookPassSuite.TestScopedCrossSceneRetireAndRollback, async () => {
    const suite = Rp36BookPassSuite;
    const { store, campaign, rowan, mara, darius } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const staleItem = store.worldState.createItem(campaign.id, {
        name: suite.WashStandItemName,
        quantityText: suite.WashStandItemQty,
        holderKind: ItemHolderKind.Place,
        holderRef: suite.WashStandPlaceRef,
        holderLabel: Suite.LocationOne,
      });
      store.worldState.createItem(campaign.id, {
        name: suite.DistantItemName,
        holderKind: ItemHolderKind.Place,
        holderRef: suite.DistantPlaceRef,
        holderLabel: suite.DistantPlaceLabel,
      });
      store.worldState.createItem(campaign.id, {
        name: suite.DistantItemName,
        holderKind: ItemHolderKind.Character,
        holderRef: darius.id,
        holderLabel: darius.name,
      });
      const activePact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: rowan.id,
        fromLabel: rowan.name,
        toKind: EntityRefKind.Character,
        toRef: mara.id,
        toLabel: mara.name,
        summary: suite.PactSummary,
      });

      const sceneTwoState = {
        ...store.getCampaign(campaign.id).sceneState,
        sceneNumber: suite.Two,
        location: Suite.LocationOne,
        presentIds: [rowan.id, mara.id],
      };
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SceneTwoUserText,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: sceneTwoState,
          sceneStateAfter: sceneTwoState,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.SceneTwoUserText,
          witnessIds: [rowan.id, mara.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SceneTwoAssistantText,
          sceneNumber: suite.Two,
          witnessIds: [rowan.id, mara.id],
          sceneStateBefore: sceneTwoState,
          sceneStateAfter: sceneTwoState,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.SceneTwoAssistantText,
            witnessIds: [rowan.id, mara.id],
          },
        ],
        nextSceneState: sceneTwoState,
      });

      const sceneThreeState = {
        ...sceneTwoState,
        sceneNumber: suite.Three,
        location: suite.SceneThreeLocation,
      };
      const sceneBreakPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SceneThreeUserText,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id],
          sceneStateBefore: sceneTwoState,
          sceneStateAfter: sceneThreeState,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.SceneThreeUserText,
          witnessIds: [rowan.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.SceneThreeAssistantText,
          sceneNumber: suite.Three,
          witnessIds: [rowan.id],
          sceneStateBefore: sceneTwoState,
          sceneStateAfter: sceneThreeState,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.SceneThreeAssistantText,
            witnessIds: [rowan.id],
          },
        ],
        nextSceneState: sceneThreeState,
      });

      const { client, calls } = createFakeClient([suite.CrossSceneRetireReply], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });
      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.Two,
        force: true,
        snapshotTurnId: sceneBreakPair.assistantTurn.id,
      });

      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, suite.Three);
      assert.equal(result.factsEnded, suite.One);

      const userPrompt = calls[suite.Zero].messages[suite.One].content;
      const ledgerPos = userPrompt.indexOf(suite.LedgerHeading);
      const itemsPos = userPrompt.indexOf(suite.ActiveItemsHeading);
      const pactsPos = userPrompt.indexOf(suite.ActivePactsHeading);
      assert.equal(itemsPos > ledgerPos, true);
      assert.equal(pactsPos > itemsPos, true);
      assert.equal(userPrompt.includes(staleItem.code), true);
      assert.equal(userPrompt.includes(activePact.code), true);
      assert.equal(userPrompt.includes(suite.DistantItemName), false);

      assert.equal(store.worldState.getItem(campaign.id, staleItem.code).status, ItemStatus.Consumed);
      assert.equal(store.worldState.getPact(campaign.id, activePact.code).status, PactStatus.Fulfilled);
      const endedFact = scribeService.loadState(campaign.id).state.facts.find(
        (fact) => fact.id === Suite.Facts.FactTwoId,
      );
      assert.equal(endedFact.status, ScribeReplay.Status.Ended);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.worldState.getItem(campaign.id, staleItem.code).status, ItemStatus.Active);
      assert.equal(store.worldState.getPact(campaign.id, activePact.code).status, PactStatus.Active);
    } finally {
      store.close();
    }
  });

  it(Rp36BookPassSuite.TestMigratedRedirectAndAbortGuard, async () => {
    const suite = Rp36BookPassSuite;
    const { store, campaign } = createSeededWorld();
    try {
      const scribeService = await seedScribeBook(store, campaign.id);
      const { client, calls } = createFakeClient(
        [suite.ForbiddenBelongingReply, suite.RepairedItemReply],
        { store },
      );
      const bookPassService = new BookPassService({ store, client, scribeService });
      const repaired = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
        force: true,
      });
      assert.equal(repaired.ran, true);
      assert.equal(repaired.operationsAdded, suite.One);
      assert.equal(calls.length, suite.Two);
      const repairPrompt = calls[suite.One].messages[suite.One].content;
      assert.equal(repairPrompt.includes(ScribeRepairFeedback.Settings.MigratedCategoryHint), true);
      assert.equal(store.worldState.listItems(campaign.id).total, suite.One);

      const { store: abortStore, campaign: abortCamp } = createSeededWorld();
      try {
        const abortScribe = await seedScribeBook(abortStore, abortCamp.id);
        const controller = new AbortController();
        const abortingClient = {
          /**
           * @returns {Promise<{text: string, truncated: boolean}>}
           */
          async complete() {
            controller.abort();
            return { text: suite.RepairedItemReply, truncated: false };
          },
        };
        const abortBookPass = new BookPassService({
          store: abortStore,
          client: abortingClient,
          scribeService: abortScribe,
        });
        await assert.rejects(
          () => abortBookPass.runForScene({
            campaignId: abortCamp.id,
            sceneNumber: suite.One,
            force: true,
            signal: controller.signal,
          }),
          (error) => AbortError.is(error),
        );
        assert.equal(abortStore.worldState.hasAnyRecords(abortCamp.id), false);
      } finally {
        abortStore.close();
      }
    } finally {
      store.close();
    }
  });

  it(Rp36BookPassSuite.TestStructuredOnlyWithNullBook, async () => {
    const suite = Rp36BookPassSuite;
    const { store, campaign } = createSeededWorld();
    try {
      assert.equal(store.getScribeBook(campaign.id), null);
      const scribeService = new ScribeService({ store });
      const { client, calls } = createFakeClient([suite.RepairedItemReply], { store });
      const bookPassService = new BookPassService({ store, client, scribeService });

      const result = await bookPassService.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
        force: true,
      });

      assert.equal(calls.length, suite.One);
      assert.equal(result.ran, true);
      assert.equal(result.operationsAdded, suite.One);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.One);
      assert.equal(store.worldState.listItems(campaign.id).total, suite.One);
    } finally {
      store.close();
    }
  });
});
