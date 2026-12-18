import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { WorldStateSlice } from '../src/engine/WorldStateSlice.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldStateMigrationService } from '../src/scribe/WorldStateMigrationService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const Suite = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Seven: 7,
  OverPageSizeCount: 205,
  EmptyText: '',
  Newline: '\n',
  Colon: ':',
  CharacterKind: 'character',
  BelongingCategory: 'belonging',
  RelationCategory: 'relation',
  TraitCategory: 'trait',
  CampaignTitle: 'Finally Unsealed',
  BookPassModel: 'test/book-pass-model',
  ScribeModel: 'test/scribe-model',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  GarrowHandle: 'garrow',
  GarrowName: 'Garrow',
  AtticLocation: 'Attic Wash-Stand',
  TimeLabel: 'Morning',
  SituationText: 'Counting silver before the second bell.',
  UserTranscriptMarker: 'TRANSCRIPT_SECRET_SENTINEL_USER_TURN_176',
  AssistantTranscriptMarker: 'TRANSCRIPT_SECRET_SENTINEL_ASSISTANT_TURN_176',
  BelongingWashStandText: '300 replicated silver coins stacked on the attic wash-stand',
  BelongingLysandraPouchText: '50 replicated silver coins in her belt pouch',
  BelongingFrostVoidText: '150 replicated silver coins tucked in his void pocket',
  BelongingDisputedText: 'cracked registry seal',
  TraitFactText: 'keeps a silver tally needle behind her ear',
  RelationTexts: Object.freeze([
    'wary ally after the vault breach',
    'distrusts his penchant for hiding ledgers',
    'grudgingly relies on his void pocket during audits',
    'sworn to split all replicated silver evenly before the second bell',
    'bound by an oath never to name him to the Registry clerks',
    'owes him three favours for the glass-fissure extraction',
    'expects him to keep Morwen clear of the attic wash-stand',
  ]),
  CoinsItemName: 'Replicated Silver Coins',
  CoinsLysandraQty: '50 coins',
  CoinsLysandraDesc: 'In her belt pouch.',
  CoinsFrostQty: '150 coins',
  CoinsFrostDesc: 'Stored in his void pocket.',
  FrostVoidHolderInput: 'storage:Frost:Void Pocket',
  AtticPlaceHolderInput: 'place:Attic Wash-Stand',
  SealItemName: 'Cracked Registry Seal',
  MergedStance: 'Wary allies bound by necessity despite mutual suspicion.',
  PactSplitSilver: 'Split all replicated silver evenly before the second bell.',
  PactSilenceClerks: 'Never name Frost to the Registry clerks.',
  PactThreeFavours: 'Lysandra owes Frost three favours for the glass-fissure extraction.',
  SupersededReason: 'Superseded when the 300-coin wash-stand pile was split into Lysandra pouch and Frost void.',
  BogusFactId: 'F9999',
  GarbledReply: 'Sure! Here is my analysis without valid JSON at all.',
  TestWarning: 'Collapsed 7 Lysandra -> Frost relation rows into 1 standing stance and 3 pacts.',
  UnknownKeyName: 'bogusOptionKey',
  UnknownKeyValue: true,
  SymbolDescription: 'invalid-symbol-key',
  PaginationItemPrefix: 'Token Coin #',
  PaginationQty: '1 coin',
  ContextLimit: 16000,
  ReplyReserve: 1000,
  CharsPerToken: 4,
  StorySliceLegacyItemsSnippet: 'Items:',
  StorySliceLegacyBelongingSnippet: '300 replicated silver coins',
  StorySliceLegacyRelationSnippet: 'wary ally after the vault breach',
  StorySliceStructuredRelationsHeading: 'Relationships:',
  StorySliceStructuredPactsHeading: 'Pacts & Oaths:',
  HiddenItemName: 'Secret Vault Key',
  HiddenItemDesc: 'Kept away from non-knowers.',
});

/**
 * @param {ReadonlyArray<string>} replies
 * @returns {{client: {complete: (payload: object) => Promise<{text: string, truncated: boolean}>}, calls: Array<object>}}
 */
function createScriptedClient(replies) {
  const calls = [];
  let replyIndex = Suite.Zero;
  const client = {
    /**
     * @param {object} payload
     * @returns {Promise<{text: string, truncated: boolean}>}
     */
    async complete(payload) {
      calls.push(payload);
      const text = replies[replyIndex] ?? Suite.EmptyText;
      replyIndex += Suite.One;
      return { text, truncated: false };
    },
  };
  return { client, calls };
}

/**
 * @param {{includeLegacyFacts?: boolean, bookPassModel?: string, scribeModel?: string}} [options]
 * @returns {{store: SqliteStore, campaign: object, lysandra: object, frost: object, morwen: object, userTurn: object, assistantTurn: object, factIds: {washStand: string | null, lysandraPouch: string | null, frostVoid: string | null, trait: string | null, relations: Array<string>}}}
 * @throws {Error}
 */
function createMigrationFixture(options = {}) {
  const {
    includeLegacyFacts = true,
    bookPassModel = Suite.BookPassModel,
    scribeModel = Suite.ScribeModel,
  } = options;
  const store = new SqliteStore(Suite.MemoryDb);
  store.updateSettings({
    models: {
      bookPass: bookPassModel,
      scribe: scribeModel,
    },
  });
  const campaign = store.createCampaign({
    title: Suite.CampaignTitle,
    campaignType: CampaignType.Ensemble,
  });
  store.setCampaignWorldStateMigratedAt(campaign.id, null);

  const lysandra = store.createCharacter(campaign.id, {
    name: Suite.LysandraName,
    slug: Suite.LysandraSlug,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  const frost = store.createCharacter(campaign.id, {
    name: Suite.FrostName,
    slug: Suite.FrostSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const morwen = store.createCharacter(campaign.id, {
    name: Suite.MorwenName,
    slug: Suite.MorwenSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  store.createEncounterNpc(campaign.id, {
    handle: Suite.GarrowHandle,
    name: Suite.GarrowName,
  });

  const committed = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.UserTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: lysandra.id,
      speakerName: Suite.LysandraName,
      text: Suite.UserTranscriptMarker,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.AssistantTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: frost.id,
        speakerName: Suite.FrostName,
        text: Suite.AssistantTranscriptMarker,
        witnessIds: [lysandra.id, frost.id],
      },
    ],
    nextSceneState: campaign.sceneState,
  });
  const { userTurn, assistantTurn } = committed;

  const factIds = {
    washStand: null,
    lysandraPouch: null,
    frostVoid: null,
    trait: null,
    relations: [],
  };

  if (includeLegacyFacts) {
    const log = ScribeLogCore.create();
    const order = [
      { id: userTurn.id, position: userTurn.seq },
      { id: assistantTurn.id, position: assistantTurn.seq },
    ];
    let state = ScribeReplay.run(log, order);

    const lysSub = ScribeLogCore.syncCharacterSubject(log, state, {
      name: Suite.LysandraName,
      kind: Suite.CharacterKind,
    });
    state = ScribeReplay.run(log, order);
    const frostSub = ScribeLogCore.syncCharacterSubject(log, state, {
      name: Suite.FrostName,
      kind: Suite.CharacterKind,
    });
    state = ScribeReplay.run(log, order);
    store.updateCharacter(campaign.id, lysandra.id, { scribeSubjectId: lysSub.subjectId });
    store.updateCharacter(campaign.id, frost.id, { scribeSubjectId: frostSub.subjectId });

    const ops = [
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingWashStandText,
        hidden: false,
        position: userTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingLysandraPouchText,
        hidden: false,
        position: assistantTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.FrostName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingFrostVoidText,
        hidden: false,
        position: assistantTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.TraitCategory,
        target: null,
        text: Suite.TraitFactText,
        hidden: false,
        position: userTurn.seq,
      },
      ...Suite.RelationTexts.map((relText) => ({
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.RelationCategory,
        target: Suite.FrostName,
        text: relText,
        hidden: false,
        position: assistantTurn.seq,
      })),
    ];

    ScribeLogCore.append(log, state, ops, {
      messages: [
        { id: userTurn.id, position: userTurn.seq, text: Suite.UserTranscriptMarker },
        { id: assistantTurn.id, position: assistantTurn.seq, text: Suite.AssistantTranscriptMarker },
      ],
      origin: ScribeLogCore.Origin.Story,
    });
    state = ScribeReplay.run(log, order);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: lysSub.subjectId,
      category: Suite.BelongingCategory,
      target: null,
      text: Suite.BelongingDisputedText,
      hidden: true,
      cite: null,
      position: Suite.Zero,
    });
    state = ScribeReplay.run(log, order);

    for (const fact of state.facts) {
      if (fact.text === Suite.BelongingWashStandText) {
        factIds.washStand = fact.id;
      } else if (fact.text === Suite.BelongingLysandraPouchText) {
        factIds.lysandraPouch = fact.id;
      } else if (fact.text === Suite.BelongingFrostVoidText) {
        factIds.frostVoid = fact.id;
      } else if (fact.text === Suite.TraitFactText) {
        factIds.trait = fact.id;
      } else if (fact.category === Suite.RelationCategory) {
        factIds.relations.push(fact.id);
      }
    }

    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: assistantTurn.seq,
      dirty: false,
    });
  }

  return {
    store,
    campaign: store.getCampaign(campaign.id),
    lysandra: store.getCharacter(campaign.id, lysandra.id),
    frost: store.getCharacter(campaign.id, frost.id),
    morwen,
    userTurn,
    assistantTurn,
    factIds,
  };
}

describe('WorldStateMigrationService & WorldStateSlice', () => {
  it('counts active/disputed legacy belonging & relation facts and skips LLM when zero', async () => {
    const emptyFixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      const { client, calls } = createScriptedClient([]);
      const scribeService = new ScribeService({ store: emptyFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: emptyFixture.store,
        client,
        scribeService,
      });

      const counts = migrationService.countLegacyFacts(emptyFixture.campaign.id);
      assert.equal(counts.belongingCount, Suite.Zero);
      assert.equal(counts.relationCount, Suite.Zero);
      assert.equal(counts.total, Suite.Zero);

      const preview = await migrationService.preview(emptyFixture.campaign.id);
      assert.equal(calls.length, Suite.Zero);
      assert.equal(preview.items.length, Suite.Zero);
      assert.equal(preview.relationships.length, Suite.Zero);
      assert.equal(preview.pacts.length, Suite.Zero);
      assert.equal(preview.retiredFactIds.length, Suite.Zero);
      assert.equal(preview.flaggedDuplicates.length, Suite.Zero);
      assert.equal(preview.warnings.length, Suite.Zero);
    } finally {
      emptyFixture.store.close();
    }
  });

  it('preview sends zero turn transcripts, flags superseded pile, splits 7 relations into 1 stance + pacts, and drops bogus retiredFactIds', async () => {
    const fixture = createMigrationFixture({
      includeLegacyFacts: true,
      bookPassModel: Suite.EmptyText,
      scribeModel: Suite.ScribeModel,
    });
    try {
      const allLegacyIds = [
        fixture.factIds.washStand,
        fixture.factIds.lysandraPouch,
        fixture.factIds.frostVoid,
        ...fixture.factIds.relations,
      ];
      const llmPreviewJson = JSON.stringify({
        items: [
          {
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsLysandraQty,
            description: Suite.CoinsLysandraDesc,
            holder: Suite.LysandraName,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
            sourceFactIds: [fixture.factIds.lysandraPouch],
          },
          {
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsFrostQty,
            description: Suite.CoinsFrostDesc,
            holder: Suite.FrostVoidHolderInput,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
            sourceFactIds: [fixture.factIds.frostVoid],
          },
        ],
        relationships: [
          {
            from: Suite.LysandraName,
            to: Suite.FrostName,
            stance: Suite.MergedStance,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
            sourceFactIds: fixture.factIds.relations.slice(Suite.Zero, Suite.Three),
          },
        ],
        pacts: [
          {
            from: Suite.LysandraName,
            to: Suite.FrostName,
            summary: Suite.PactSplitSilver,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
            sourceFactIds: [fixture.factIds.relations[Suite.Three]],
          },
          {
            from: Suite.LysandraName,
            to: Suite.FrostName,
            summary: Suite.PactSilenceClerks,
            visibility: WorldStateVisibility.Hidden,
            knowers: [Suite.LysandraName, Suite.FrostName],
            pinned: false,
            sourceFactIds: [fixture.factIds.relations[Suite.Four]],
          },
          {
            from: Suite.LysandraName,
            to: Suite.FrostName,
            summary: Suite.PactThreeFavours,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
            sourceFactIds: [fixture.factIds.relations[Suite.Five]],
          },
        ],
        retiredFactIds: [...allLegacyIds, Suite.BogusFactId, fixture.factIds.trait],
        flaggedDuplicates: [
          {
            factId: fixture.factIds.washStand,
            supersededBy: [fixture.factIds.lysandraPouch, fixture.factIds.frostVoid],
            reason: Suite.SupersededReason,
          },
        ],
        warnings: [Suite.TestWarning],
      });

      const { client, calls } = createScriptedClient([Suite.GarbledReply, llmPreviewJson]);
      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        client,
        scribeService,
      });

      const counts = migrationService.countLegacyFacts(fixture.campaign.id);
      assert.equal(counts.belongingCount, Suite.Four);
      assert.equal(counts.relationCount, Suite.Seven);
      assert.equal(counts.total, Suite.Four + Suite.Seven);

      const preview = await migrationService.preview(fixture.campaign.id);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.Zero].model, Suite.ScribeModel);

      const sentPrompt = calls[Suite.Zero].messages.map((msg) => msg.content).join(Suite.Newline);
      assert.equal(sentPrompt.includes(Suite.UserTranscriptMarker), false);
      assert.equal(sentPrompt.includes(Suite.AssistantTranscriptMarker), false);
      assert.equal(sentPrompt.includes(Suite.BelongingWashStandText), true);
      assert.equal(sentPrompt.includes(Suite.RelationTexts[Suite.Zero]), true);

      assert.equal(preview.items.length, Suite.Two);
      assert.equal(preview.items[Suite.Zero].holderKind, ItemHolderKind.Character);
      assert.equal(preview.items[Suite.Zero].holderRef, fixture.lysandra.id);
      assert.equal(preview.items[Suite.One].holderKind, ItemHolderKind.Storage);
      assert.equal(
        preview.items[Suite.One].holderRef.startsWith(`${EntityRefKind.Character}${Suite.Colon}${fixture.frost.id}${Suite.Colon}`),
        true,
      );

      assert.equal(preview.relationships.length, Suite.One);
      assert.equal(preview.relationships[Suite.Zero].fromRef, fixture.lysandra.id);
      assert.equal(preview.relationships[Suite.Zero].toRef, fixture.frost.id);
      assert.equal(preview.pacts.length, Suite.Three);
      assert.equal(preview.pacts[Suite.One].visibility, WorldStateVisibility.Hidden);
      assert.equal(preview.pacts[Suite.One].knowers.length, Suite.Two);

      assert.equal(preview.flaggedDuplicates.length, Suite.One);
      assert.equal(preview.flaggedDuplicates[Suite.Zero].factId, fixture.factIds.washStand);
      assert.equal(preview.retiredFactIds.includes(Suite.BogusFactId), false);
      assert.equal(preview.retiredFactIds.includes(fixture.factIds.trait), false);
      assert.equal(preview.retiredFactIds.includes(fixture.factIds.washStand), true);
      assert.equal(preview.warnings.length >= Suite.Two, true);

      assert.equal(fixture.store.worldState.hasAnyRecords(fixture.campaign.id), false);
      assert.equal(fixture.store.getCampaign(fixture.campaign.id).worldStateMigratedAt, null);
    } finally {
      fixture.store.close();
    }
  });

  it('preview throws AbortError when AbortController fires during the LLM call', async () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const controller = new AbortController();
      const abortingClient = {
        /**
         * @returns {Promise<{text: string, truncated: boolean}>}
         */
        async complete() {
          controller.abort();
          return {
            text: JSON.stringify({
              items: [],
              relationships: [],
              pacts: [],
              retiredFactIds: [],
              flaggedDuplicates: [],
              warnings: [],
            }),
            truncated: false,
          };
        },
      };
      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        client: abortingClient,
        scribeService,
      });

      await assert.rejects(
        () => migrationService.preview(fixture.campaign.id, { signal: controller.signal }),
        (error) => AbortError.is(error),
      );
      assert.equal(fixture.store.worldState.hasAnyRecords(fixture.campaign.id), false);
    } finally {
      fixture.store.close();
    }
  });

  it('apply writes tables atomically, retires legacy facts, clears snapshots so deleting latest turn keeps migrated rows, and rejects bogus retiredFactIds', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      fixture.store.worldState.applyStructuredDeltas(fixture.campaign.id, {
        deltas: [
          {
            type: WorldStateStore.DeltaType.ItemAdd,
            name: Suite.SealItemName,
            holder: Suite.AtticPlaceHolderInput,
          },
        ],
        snapshotTurnId: fixture.assistantTurn.id,
      });
      const existingItems = fixture.store.worldState.listItems(fixture.campaign.id).items;
      fixture.store.worldState.deleteItem(fixture.campaign.id, existingItems[Suite.Zero].id);

      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        scribeService,
      });

      assert.throws(
        () =>
          migrationService.apply(fixture.campaign.id, {
            items: [],
            relationships: [],
            pacts: [],
            retiredFactIds: [fixture.factIds.trait],
          }),
        RangeError,
      );
      assert.equal(fixture.store.getCampaign(fixture.campaign.id).worldStateMigratedAt, null);

      const retireIds = [
        fixture.factIds.washStand,
        fixture.factIds.lysandraPouch,
        fixture.factIds.frostVoid,
        ...fixture.factIds.relations,
      ];
      const beforeSeq = fixture.store.getLocalChangeSeq();
      const applied = migrationService.apply(fixture.campaign.id, {
        items: [
          {
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsLysandraQty,
            description: Suite.CoinsLysandraDesc,
            holderKind: ItemHolderKind.Character,
            holderRef: fixture.lysandra.id,
            holderLabel: Suite.LysandraName,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
          },
          {
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsFrostQty,
            description: Suite.CoinsFrostDesc,
            holder: Suite.FrostVoidHolderInput,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
          },
        ],
        relationships: [
          {
            fromKind: EntityRefKind.Character,
            fromRef: fixture.lysandra.id,
            fromLabel: Suite.LysandraName,
            toKind: EntityRefKind.Character,
            toRef: fixture.frost.id,
            toLabel: Suite.FrostName,
            stance: Suite.MergedStance,
            visibility: WorldStateVisibility.Public,
            knowers: [],
            pinned: false,
          },
        ],
        pacts: [
          {
            from: Suite.LysandraName,
            to: Suite.FrostName,
            summary: Suite.PactSplitSilver,
            visibility: WorldStateVisibility.Hidden,
            knowers: [Suite.LysandraName, Suite.FrostName],
            pinned: true,
          },
        ],
        retiredFactIds: retireIds,
      });

      assert.equal(applied.itemsCreated, Suite.Two);
      assert.equal(applied.relationshipsUpserted, Suite.One);
      assert.equal(applied.pactsCreated, Suite.One);
      assert.equal(applied.retiredFactCount, retireIds.length);
      assert.equal(fixture.store.getLocalChangeSeq() > beforeSeq, true);

      const updatedCampaign = fixture.store.getCampaign(fixture.campaign.id);
      assert.notEqual(updatedCampaign.worldStateMigratedAt, null);

      const remainingCounts = migrationService.countLegacyFacts(fixture.campaign.id);
      assert.equal(remainingCounts.belongingCount, Suite.One);
      assert.equal(remainingCounts.relationCount, Suite.Zero);

      const reloaded = scribeService.loadState(fixture.campaign.id);
      const washStandFact = reloaded.state.facts.find((fact) => fact.id === fixture.factIds.washStand);
      assert.equal(washStandFact.status, ScribeReplay.Status.Ended);
      const traitFact = reloaded.state.facts.find((fact) => fact.id === fixture.factIds.trait);
      assert.equal(traitFact.status, ScribeReplay.Status.InForce);

      fixture.store.deleteLastAssistantTurn(fixture.campaign.id);
      assert.equal(fixture.store.worldState.listItems(fixture.campaign.id).items.length, Suite.Two);
      assert.equal(fixture.store.worldState.listRelationships(fixture.campaign.id).relationships.length, Suite.One);
      assert.equal(fixture.store.worldState.listPacts(fixture.campaign.id).pacts.length, Suite.One);
    } finally {
      fixture.store.close();
    }
  });

  it('dismiss clears turn snapshots and sets worldStateMigratedAt without altering Scribe facts', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        scribeService,
      });
      const countsBefore = migrationService.countLegacyFacts(fixture.campaign.id);
      const result = migrationService.dismiss(fixture.campaign.id);
      assert.equal(result.dismissed, true);
      assert.notEqual(fixture.store.getCampaign(fixture.campaign.id).worldStateMigratedAt, null);
      assert.deepEqual(migrationService.countLegacyFacts(fixture.campaign.id), countsBefore);
    } finally {
      fixture.store.close();
    }
  });

  it('StorySlice renders legacy facts pre-migration and suppresses them post-migration with zero double-printing', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const scribeService = new ScribeService({ store: fixture.store });
      const loaded = scribeService.loadState(fixture.campaign.id);
      fixture.store.worldState.createItem(fixture.campaign.id, {
        name: Suite.CoinsItemName,
        quantityText: Suite.CoinsLysandraQty,
        description: Suite.CoinsLysandraDesc,
        holderKind: ItemHolderKind.Character,
        holderRef: fixture.lysandra.id,
        holderLabel: Suite.LysandraName,
      });
      fixture.store.worldState.upsertRelationship(fixture.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: fixture.lysandra.id,
        fromLabel: Suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: fixture.frost.id,
        toLabel: Suite.FrostName,
        stance: Suite.MergedStance,
      });
      fixture.store.worldState.createPact(fixture.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: fixture.lysandra.id,
        fromLabel: Suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: fixture.frost.id,
        toLabel: Suite.FrostName,
        summary: Suite.PactSplitSilver,
      });

      const budget = RequestBudget.create({
        contextLength: Suite.ContextLimit,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      const scene = {
        location: Suite.AtticLocation,
        day: Suite.One,
        timeLabel: Suite.TimeLabel,
        sceneType: SceneType.Private,
        situation: Suite.SituationText,
      };
      const presentSubjectIds = [fixture.lysandra.scribeSubjectId, fixture.frost.scribeSubjectId];

      const preMigrationSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: true, subjectId: null },
        scene,
        presentSubjectIds,
        budget,
        suppressLegacyBelongingRelation: false,
      });
      assert.equal(preMigrationSlice.text.includes(Suite.StorySliceLegacyBelongingSnippet), true);
      assert.equal(preMigrationSlice.text.includes(Suite.StorySliceLegacyRelationSnippet), true);

      const selection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        sceneLocation: Suite.AtticLocation,
        viewerRef: null,
      });

      const postMigrationSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: true, subjectId: null },
        scene,
        presentSubjectIds,
        budget,
        worldStateSelection: selection,
        suppressLegacyBelongingRelation: true,
      });
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyBelongingSnippet), false);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyRelationSnippet), false);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyItemsSnippet), true);
      assert.equal(postMigrationSlice.text.includes(Suite.CoinsLysandraQty), true);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceStructuredRelationsHeading), true);
      assert.equal(postMigrationSlice.text.includes(Suite.MergedStance), true);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceStructuredPactsHeading), true);
      assert.equal(postMigrationSlice.text.includes(Suite.PactSplitSilver), true);
    } finally {
      fixture.store.close();
    }
  });

  it('WorldStateSlice paginates beyond 200 rows and filters visibility cleanly', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      for (let index = Suite.One; index <= Suite.OverPageSizeCount; index += Suite.One) {
        fixture.store.worldState.createItem(fixture.campaign.id, {
          name: `${Suite.PaginationItemPrefix}${index}`,
          quantityText: Suite.PaginationQty,
          holderKind: ItemHolderKind.Character,
          holderRef: fixture.lysandra.id,
          holderLabel: Suite.LysandraName,
        });
      }
      fixture.store.worldState.createItem(fixture.campaign.id, {
        name: Suite.HiddenItemName,
        description: Suite.HiddenItemDesc,
        holderKind: ItemHolderKind.Character,
        holderRef: fixture.frost.id,
        holderLabel: Suite.FrostName,
        visibility: WorldStateVisibility.Hidden,
      });

      const allSelection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        viewerRef: null,
      });
      assert.equal(allSelection.items.length, Suite.OverPageSizeCount + Suite.One);

      const morwenSelection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        viewerRef: { kind: EntityRefKind.Character, ref: fixture.morwen.id },
      });
      assert.equal(morwenSelection.items.length, Suite.OverPageSizeCount);
      assert.equal(morwenSelection.hiddenForViewer.items.length, Suite.One);
      assert.equal(morwenSelection.hiddenForViewer.items[Suite.Zero].name, Suite.HiddenItemName);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects unknown and symbol keys with TypeError on WorldStateMigrationService, WorldStateSlice, and StorySlice', async () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: false });
    const badSymbol = Symbol(Suite.SymbolDescription);
    try {
      const scribeService = new ScribeService({ store: fixture.store });
      assert.throws(
        () =>
          new WorldStateMigrationService({
            store: fixture.store,
            scribeService,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          new WorldStateMigrationService({
            store: fixture.store,
            scribeService,
            [badSymbol]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );

      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        scribeService,
      });
      await assert.rejects(
        () => migrationService.preview(fixture.campaign.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () =>
          migrationService.apply(fixture.campaign.id, {
            items: [],
            relationships: [],
            pacts: [],
            retiredFactIds: [],
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );

      assert.throws(
        () =>
          WorldStateSlice.select({
            store: fixture.store,
            campaignId: fixture.campaign.id,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          WorldStateSlice.select({
            store: fixture.store,
            campaignId: fixture.campaign.id,
            [badSymbol]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          WorldStateSlice.formatForPrompt(
            { items: [], relationships: [], pacts: [] },
            { [Suite.UnknownKeyName]: Suite.UnknownKeyValue },
          ),
        TypeError,
      );

      const loaded = scribeService.loadState(fixture.campaign.id);
      const budget = RequestBudget.create({
        contextLength: Suite.ContextLimit,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      assert.throws(
        () =>
          StorySlice.build({
            state: loaded.state,
            viewer: { omniscient: true, subjectId: null },
            scene: null,
            budget,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });
});
