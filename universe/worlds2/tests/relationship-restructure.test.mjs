import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Router } from '../src/http/Router.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { RelationshipRestructureService } from '../src/scribe/RelationshipRestructureService.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const SUITE = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Eight: 8,
  Ten: 10,
  NegativeOne: -1,
  FractionalIndex: 0.5,
  ExpectedMaxTokens: 4000,
  ExpectedReasoningHeadroom: 6000,
  PromptTokens: 120,
  CompletionTokens: 80,
  CostUsd: 0.001,
  RouterPort: 3210,
  EmptyText: '',
  BlankText: '   ',
  OverlongChar: 'x',
  CodeOne: 'R1',
  CodeTwo: 'R2',
  CodeUnknown: 'R999',
  CampaignTitle: 'Citadel Bonds',
  CampaignPremise: 'Old alliances tested beneath winter wards.',
  ScribeModel: 'test/scribe-model',
  UserTranscriptSentinel: 'TRANSCRIPT_SENTINEL_USER_TURN_DO_NOT_READ',
  AssistantTranscriptSentinel: 'TRANSCRIPT_SENTINEL_ASSISTANT_TURN_DO_NOT_READ',
  ListTurnsForbiddenError: 'listTurns must never be called by RelationshipRestructureService.',
  UnexpectedCallPrefix: 'Unexpected LLM call at index ',
  ClearSnapshotsMethod: 'clearTurnSnapshots',
  CastSlugPrefix: 'cast-',
  CastNamePrefix: 'Warden ',
  NpcHandle: 'corvin',
  NpcName: 'Master Corvin',
  NpcRole: 'Quartermaster',
  InitialBondPrefix: 'Initial prose bond for pair ',
  InitialTempPrefix: 'Guarded truce for pair ',
  MigratedMilestonePrefix: 'Migrated prose chain entry for pair ',
  PinnedMilestoneText: 'Swore a blood oath on the ramparts.',
  ExistingFacetText: 'Quietly relies on steady nerves in battle.',
  ExistingFacetUpperText: '  QUIETLY RELIES ON STEADY NERVES IN BATTLE.  ',
  NewFacetText: 'Resents the secrecy around the ledger vault.',
  RestructuredBondPrefix: 'Restructured core bond for ',
  RestructuredTempPrefix: 'Warming respect for ',
  RestructuredFacetPrefix: 'Structured trust facet for ',
  RestructuredMilestonePrefix: 'Key turning point for ',
  MilestoneSummaryOne: 'Stood watch together when the western gate cracked.',
  MilestoneSummaryTwo: 'Argued over the hidden cipher ledger at midnight.',
  MilestoneSummaryUnlinked: 'Shared rations during the three-day thaw.',
  BrokenJsonText: '{"pairs": [not-valid-json',
  TruncatedJsonText: '{"pairs": [{"code": "R1", "bond": "cut off',
  BatchOneTag: 'batch 1/1',
  BatchOneAnalyzing: 'batch 1 of 2',
  BatchTwoAnalyzing: 'batch 2 of 2',
  SnapshotItemName: 'Signal Lantern',
  SnapshotPlaceHolder: 'place:North Watch',
  UnknownEnumValue: 'not-a-valid-enum',
  UnknownKeyValue: 'unexpected',
  NotAnObjectValue: 'not-an-object',
  NonStringValue: 42,
  NonBooleanValue: 'yes',
  PublicDir: '/tmp',
  CsrfToken: 'test-csrf-token-value',
  ExtraSymbol: Symbol('extraKey'),
  FenceOpen: '```json\n',
  FenceClose: '\n```',
  TargetCodePattern: /^(R\d+)\s*\|/gmu,
  CodeGroupIndex: 1,
  TarynSlug: 'taryn',
  TarynName: 'Taryn Vance',
  HiddenMilestoneSummary: 'Confided the secret key location in the archive.',
  HiddenFacetText: 'Quietly guards the archive cipher together.',
  HiddenNewMilestoneSummary: 'Agreed to meet only behind locked doors.',
  PromptPrivacyRuleMarker: 'Preserve privacy:',
  PromptHiddenMilestoneMarker: '"visibility": "hidden", "pinned": false, "facetIndex": 0',
  ClampWarningMarker: 'Clamped public',
  PostRestructureItemName: 'Silver Compass',
  PostRestructureHolder: 'place:East Gate',
  PinnedFacetText: 'Never breaks a sworn watch vow.',
  PinnedFacetUpperText: '  NEVER BREAKS A SWORN WATCH VOW.  ',
  PinnedMilestoneUpperText: '  SWORE A BLOOD OATH ON THE RAMPARTS.  ',
  UnpinnedReviewFacetText: 'Doubts the council quartermaster.',
  UnpinnedReviewFacetUpperText: '  DOUBTS THE COUNCIL QUARTERMASTER.  ',
  PreambleProseWithBraces: 'Here is the restructure result. For unchanged pairs use { "code": "R2", "skip": true } as noted.\n',
  TrailingProseWithBraces: '\nSummary note: { "done": true }.',
  DigitOnlyCode: '12345',
  LeadingZeroCodeOne: 'R01',
});

/**
 * @param {ReadonlyArray<{knowerKind: string, knowerRef: string, knowerLabel: string}>} knowers
 * @returns {Array<{knowerKind: string, knowerRef: string, knowerLabel: string}>}
 */
function projectKnowers(knowers) {
  return knowers.map((knower) => ({
    knowerKind: knower.knowerKind,
    knowerRef: knower.knowerRef,
    knowerLabel: knower.knowerLabel,
  }));
}

/**
 * @param {number} pairCount
 * @returns {{store: SqliteStore, campaign: object, characters: Array<object>, relationships: Array<object>, assistantTurn: object}}
 * @throws {Error}
 */
function createRestructureFixture(pairCount) {
  const store = new SqliteStore(SUITE.MemoryDb);
  store.updateSettings({
    models: {
      scribe: SUITE.ScribeModel,
    },
  });
  const campaign = store.createCampaign({
    title: SUITE.CampaignTitle,
    premise: SUITE.CampaignPremise,
    campaignType: CampaignType.Ensemble,
  });
  store.setCampaignRelationshipsRestructuredAt(campaign.id, null);

  const characterCount = Math.max(SUITE.Two, pairCount + SUITE.One);
  const characters = [];
  for (let index = SUITE.Zero; index < characterCount; index += SUITE.One) {
    const character = store.createCharacter(campaign.id, {
      slug: `${SUITE.CastSlugPrefix}${index + SUITE.One}`,
      name: `${SUITE.CastNamePrefix}${index + SUITE.One}`,
      tier: index === SUITE.Zero ? CharacterTier.Main : CharacterTier.Recurring,
      isPlayer: index === SUITE.Zero,
    });
    characters.push(character);
  }

  store.createEncounterNpc(campaign.id, {
    handle: SUITE.NpcHandle,
    name: SUITE.NpcName,
    role: SUITE.NpcRole,
  });

  const committed = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.UserTranscriptSentinel,
      sceneNumber: SUITE.One,
      witnessIds: [characters[SUITE.Zero].id, characters[SUITE.One].id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: characters[SUITE.Zero].id,
      speakerName: characters[SUITE.Zero].name,
      text: SUITE.UserTranscriptSentinel,
      witnessIds: [characters[SUITE.Zero].id, characters[SUITE.One].id],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.AssistantTranscriptSentinel,
      sceneNumber: SUITE.One,
      witnessIds: [characters[SUITE.Zero].id, characters[SUITE.One].id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: characters[SUITE.One].id,
        speakerName: characters[SUITE.One].name,
        text: SUITE.AssistantTranscriptSentinel,
        witnessIds: [characters[SUITE.Zero].id, characters[SUITE.One].id],
      },
    ],
    nextSceneState: campaign.sceneState,
  });
  const { assistantTurn } = committed;

  const relationships = [];
  for (let pairIndex = SUITE.Zero; pairIndex < pairCount; pairIndex += SUITE.One) {
    const fromChar = characters[SUITE.Zero];
    const toChar = characters[pairIndex + SUITE.One];
    const isHidden = pairIndex === SUITE.One;
    const rel = store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: fromChar.id,
      fromLabel: fromChar.name,
      toKind: EntityRefKind.Character,
      toRef: toChar.id,
      toLabel: toChar.name,
      bond: `${SUITE.InitialBondPrefix}${pairIndex + SUITE.One}`,
      temperature: `${SUITE.InitialTempPrefix}${pairIndex + SUITE.One}`,
      visibility: isHidden ? WorldStateVisibility.Hidden : WorldStateVisibility.Public,
      knowers: isHidden
        ? [
            {
              knowerKind: EntityRefKind.Character,
              knowerRef: fromChar.id,
              knowerLabel: fromChar.name,
            },
          ]
        : [],
      needsReview: true,
    });
    const knowersCopy = projectKnowers(rel.knowers);
    store.worldState.createMilestone(campaign.id, rel.id, {
      summary: `${SUITE.MigratedMilestonePrefix}${pairIndex + SUITE.One}`,
      weight: RelationshipMilestoneWeight.Notable,
      visibility: rel.visibility,
      knowers: knowersCopy,
      pinned: false,
      needsReview: true,
    });
    if (pairIndex === SUITE.One) {
      store.worldState.createFacet(campaign.id, rel.id, {
        kind: RelationshipFacetKind.Trusts,
        strength: RelationshipFacetStrength.Steady,
        text: SUITE.ExistingFacetText,
        visibility: rel.visibility,
        knowers: knowersCopy,
        pinned: false,
        needsReview: false,
      });
      store.worldState.createMilestone(campaign.id, rel.id, {
        summary: SUITE.PinnedMilestoneText,
        weight: RelationshipMilestoneWeight.Core,
        visibility: rel.visibility,
        knowers: knowersCopy,
        pinned: true,
        needsReview: false,
      });
    }
    relationships.push(store.worldState.getRelationship(campaign.id, rel.id));
  }

  store.worldState.applyStructuredDeltas(campaign.id, {
    deltas: [
      {
        type: WorldStateStore.DeltaType.ItemAdd,
        name: SUITE.SnapshotItemName,
        holder: SUITE.SnapshotPlaceHolder,
      },
    ],
    snapshotTurnId: assistantTurn.id,
  });

  return {
    store,
    campaign,
    characters,
    relationships,
    assistantTurn,
  };
}

/**
 * @param {string} userPrompt
 * @returns {Array<string>}
 */
function extractTargetCodes(userPrompt) {
  const codes = [];
  for (const match of userPrompt.matchAll(SUITE.TargetCodePattern)) {
    codes.push(match[SUITE.CodeGroupIndex]);
  }
  return codes;
}

/**
 * @param {ReadonlyArray<string>} codes
 * @param {boolean} [wrapFence]
 * @returns {string}
 */
function buildBatchResponseJson(codes, wrapFence = false) {
  const payload = {
    pairs: codes.map((code, index) => {
      if (index === SUITE.Zero && codes.length === SUITE.Two) {
        return { code, skip: true };
      }
      const childVisibility = code === SUITE.CodeTwo
        ? WorldStateVisibility.Hidden
        : WorldStateVisibility.Public;
      return {
        code,
        bond: `${SUITE.RestructuredBondPrefix}${code}`,
        temperature: `${SUITE.RestructuredTempPrefix}${code}`,
        facets: [
          {
            kind: RelationshipFacetKind.Trusts,
            strength: RelationshipFacetStrength.Deep,
            text: `${SUITE.RestructuredFacetPrefix}${code}`,
            visibility: childVisibility,
            pinned: false,
          },
        ],
        milestones: [
          {
            summary: `${SUITE.RestructuredMilestonePrefix}${code}`,
            weight: RelationshipMilestoneWeight.Core,
            visibility: childVisibility,
            pinned: false,
            facetIndex: SUITE.Zero,
          },
        ],
      };
    }),
    warnings: [],
  };
  const serialized = JSON.stringify(payload);
  return wrapFence ? `${SUITE.FenceOpen}${serialized}${SUITE.FenceClose}` : serialized;
}

/**
 * @param {Array<(request: object) => object>} handlers
 * @returns {{client: {complete: (request: object) => Promise<object>}, calls: Array<object>}}
 * @throws {Error}
 */
function createScriptedClient(handlers) {
  const queue = [...handlers];
  const calls = [];
  const client = {
    /**
     * @param {object} request
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async complete(request) {
      calls.push(request);
      const handler = queue.shift();
      if (handler === undefined) {
        throw new Error(`${SUITE.UnexpectedCallPrefix}${calls.length}`);
      }
      const response = handler(request);
      return {
        text: response.text ?? SUITE.EmptyText,
        truncated: response.truncated === true,
        usage: {
          promptTokens: SUITE.PromptTokens,
          completionTokens: SUITE.CompletionTokens,
          costUsd: SUITE.CostUsd,
        },
      };
    },
  };
  return { client, calls };
}

describe('RelationshipRestructureService', () => {
  it('batches 10 pairs into 8 + 2 with ordered progress events, 100% coverage, zero transcript reads, and short-circuits', async () => {
    const fixture = createRestructureFixture(SUITE.Ten);
    try {
      fixture.store.listTurns = () => {
        throw new Error(SUITE.ListTurnsForbiddenError);
      };

      const scripted = createScriptedClient([
        (request) => {
          const codes = extractTargetCodes(request.messages[SUITE.One].content);
          assert.equal(codes.length, SUITE.Eight);
          return { text: buildBatchResponseJson(codes, true) };
        },
        (request) => {
          const codes = extractTargetCodes(request.messages[SUITE.One].content);
          assert.equal(codes.length, SUITE.Two);
          return { text: buildBatchResponseJson(codes, false) };
        },
      ]);

      const service = new RelationshipRestructureService({
        store: fixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });

      const progressEvents = [];
      const preview = await service.previewStream({
        campaignId: fixture.campaign.id,
        onProgress: (event) => {
          progressEvents.push(event);
        },
      });

      assert.equal(preview.alreadyRestructured, false);
      assert.equal(preview.pairs.length, SUITE.Ten);
      assert.equal(preview.warnings.length, SUITE.Zero);
      assert.equal(scripted.calls.length, SUITE.Two);

      for (const call of scripted.calls) {
        assert.equal(call.maxTokens, SUITE.ExpectedMaxTokens);
        assert.equal(call.maxReasoningHeadroom, SUITE.ExpectedReasoningHeadroom);
        assert.equal(call.stage, SpendStage.Scribe);
        assert.equal(call.logContext.action, ReplyLogAction.RelationshipRestructure);
        const userText = call.messages[SUITE.One].content;
        assert.equal(userText.includes(SUITE.UserTranscriptSentinel), false);
        assert.equal(userText.includes(SUITE.AssistantTranscriptSentinel), false);
      }

      assert.equal(progressEvents.length, SUITE.Four);
      assert.equal(progressEvents[SUITE.Zero].batchIndex, SUITE.One);
      assert.equal(progressEvents[SUITE.Zero].totalBatches, SUITE.Two);
      assert.equal(progressEvents[SUITE.Zero].completedPairs, SUITE.Zero);
      assert.equal(progressEvents[SUITE.Zero].totalPairs, SUITE.Ten);
      assert.equal(progressEvents[SUITE.Zero].message.includes(SUITE.BatchOneAnalyzing), true);
      assert.equal(progressEvents[SUITE.One].completedPairs, SUITE.Eight);
      assert.equal(progressEvents[SUITE.Two].batchIndex, SUITE.Two);
      assert.equal(progressEvents[SUITE.Two].completedPairs, SUITE.Eight);
      assert.equal(progressEvents[SUITE.Two].message.includes(SUITE.BatchTwoAnalyzing), true);
      assert.equal(progressEvents[SUITE.Three].completedPairs, SUITE.Ten);

      const firstPair = preview.pairs[SUITE.Zero];
      assert.equal(firstPair.code, SUITE.CodeOne);
      assert.equal(firstPair.relationshipId, fixture.relationships[SUITE.Zero].id);
      assert.equal(firstPair.fromLabel, fixture.relationships[SUITE.Zero].fromLabel);
      assert.equal(firstPair.toLabel, fixture.relationships[SUITE.Zero].toLabel);
      assert.equal(firstPair.currentBond, fixture.relationships[SUITE.Zero].bond);
      assert.equal(firstPair.currentTemperature, fixture.relationships[SUITE.Zero].temperature);
      assert.equal(firstPair.visibility, fixture.relationships[SUITE.Zero].visibility);
      assert.equal(firstPair.pinned, fixture.relationships[SUITE.Zero].pinned);
      assert.equal(firstPair.skip, false);
      assert.equal(firstPair.facets.length, SUITE.One);
      assert.equal(firstPair.milestones.length, SUITE.One);

      const skippedPair = preview.pairs[SUITE.Eight];
      assert.equal(skippedPair.skip, true);
      assert.equal(skippedPair.facets.length, SUITE.Zero);
      assert.equal(skippedPair.milestones.length, SUITE.Zero);

      fixture.store.setCampaignRelationshipsRestructuredAt(fixture.campaign.id, new Date().toISOString());
      const alreadyDone = await service.previewStream({ campaignId: fixture.campaign.id });
      assert.equal(alreadyDone.alreadyRestructured, true);
      assert.equal(alreadyDone.pairs.length, SUITE.Zero);
      assert.equal(scripted.calls.length, SUITE.Two);
    } finally {
      fixture.store.close();
    }

    const emptyFixture = createRestructureFixture(SUITE.Zero);
    try {
      const emptyScripted = createScriptedClient([]);
      const emptyService = new RelationshipRestructureService({
        store: emptyFixture.store,
        client: emptyScripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });
      const emptyPreview = await emptyService.previewStream({ campaignId: emptyFixture.campaign.id });
      assert.equal(emptyPreview.alreadyRestructured, false);
      assert.equal(emptyPreview.pairs.length, SUITE.Zero);
      assert.equal(emptyScripted.calls.length, SUITE.Zero);
    } finally {
      emptyFixture.store.close();
    }
  });

  it('triggers 1-shot FormatRepair on truncation, malformed JSON, or coverage miss and throws descriptive batch error on double failure', async () => {
    const truncatedFixture = createRestructureFixture(SUITE.Two);
    try {
      const scripted = createScriptedClient([
        () => ({ text: SUITE.TruncatedJsonText, truncated: true }),
        (request) => {
          const codes = extractTargetCodes(request.messages[SUITE.One].content);
          return { text: buildBatchResponseJson(codes) };
        },
      ]);
      const service = new RelationshipRestructureService({
        store: truncatedFixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });
      const result = await service.previewStream({ campaignId: truncatedFixture.campaign.id });
      assert.equal(result.pairs.length, SUITE.Two);
      assert.equal(scripted.calls.length, SUITE.Two);
      assert.equal(scripted.calls[SUITE.Zero].logContext.action, ReplyLogAction.RelationshipRestructure);
      assert.equal(scripted.calls[SUITE.One].logContext.action, ReplyLogAction.RelationshipRestructureRepair);
      assert.equal(scripted.calls[SUITE.One].maxTokens, SUITE.ExpectedMaxTokens);
      assert.equal(scripted.calls[SUITE.One].maxReasoningHeadroom, SUITE.ExpectedReasoningHeadroom);
    } finally {
      truncatedFixture.store.close();
    }

    const coverageFixture = createRestructureFixture(SUITE.Two);
    try {
      const scripted = createScriptedClient([
        () => ({
          text: JSON.stringify({
            pairs: [{ code: SUITE.CodeOne, skip: true }],
            warnings: [],
          }),
        }),
        () => ({
          text: buildBatchResponseJson([SUITE.CodeOne, SUITE.CodeTwo]),
        }),
      ]);
      const service = new RelationshipRestructureService({
        store: coverageFixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });
      const result = await service.previewStream({ campaignId: coverageFixture.campaign.id });
      assert.equal(result.pairs.length, SUITE.Two);
      assert.equal(scripted.calls[SUITE.One].logContext.action, ReplyLogAction.RelationshipRestructureRepair);
    } finally {
      coverageFixture.store.close();
    }

    const doubleFailFixture = createRestructureFixture(SUITE.Two);
    try {
      const scripted = createScriptedClient([
        () => ({ text: SUITE.BrokenJsonText }),
        () => ({ text: SUITE.BrokenJsonText }),
      ]);
      const service = new RelationshipRestructureService({
        store: doubleFailFixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });
      await assert.rejects(
        () => service.previewStream({ campaignId: doubleFailFixture.campaign.id }),
        (error) => error instanceof Error && error.message.includes(SUITE.BatchOneTag),
      );
      assert.equal(scripted.calls.length, SUITE.Two);
      assert.equal(scripted.calls[SUITE.One].logContext.action, ReplyLogAction.RelationshipRestructureRepair);
    } finally {
      doubleFailFixture.store.close();
    }
  });

  it('apply() skips skipped pairs, preserves pinned milestones, deduplicates facets, links facetIndex, clears snapshots, sets timestamp, and rejects repeat apply with ConflictError', () => {
    const fixture = createRestructureFixture(SUITE.Two);
    try {
      const clearSpy = mock.method(fixture.store.worldState, SUITE.ClearSnapshotsMethod);
      const service = new RelationshipRestructureService({ store: fixture.store });
      const relOneBefore = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeOne);
      const relTwoBefore = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeTwo);
      const existingFacetId = relTwoBefore.facets[SUITE.Zero].id;
      const pinnedMilestoneBefore = relTwoBefore.milestones.find((milestone) => milestone.pinned);

      const applied = service.apply(fixture.campaign.id, {
        pairs: [
          { code: SUITE.CodeOne, skip: true },
          {
            code: SUITE.CodeTwo,
            skip: false,
            bond: `${SUITE.RestructuredBondPrefix}${SUITE.CodeTwo}`,
            temperature: `${SUITE.RestructuredTempPrefix}${SUITE.CodeTwo}`,
            facets: [
              {
                kind: RelationshipFacetKind.Trusts,
                strength: RelationshipFacetStrength.Deep,
                text: SUITE.ExistingFacetUpperText,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
              },
              {
                kind: RelationshipFacetKind.Resents,
                strength: RelationshipFacetStrength.Steady,
                text: SUITE.NewFacetText,
                visibility: WorldStateVisibility.Hidden,
                pinned: true,
              },
            ],
            milestones: [
              {
                summary: SUITE.MilestoneSummaryOne,
                weight: RelationshipMilestoneWeight.Core,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
                facetIndex: SUITE.Zero,
              },
              {
                summary: SUITE.MilestoneSummaryTwo,
                weight: RelationshipMilestoneWeight.Notable,
                visibility: WorldStateVisibility.Public,
                pinned: false,
                facetIndex: SUITE.One,
              },
              {
                summary: SUITE.MilestoneSummaryUnlinked,
                weight: RelationshipMilestoneWeight.Notable,
                visibility: WorldStateVisibility.Public,
                pinned: false,
                facetIndex: null,
              },
            ],
          },
        ],
      });

      assert.equal(applied.pairsUpdated, SUITE.One);
      assert.equal(applied.pairsSkipped, SUITE.One);
      assert.equal(applied.facetsCreated, SUITE.One);
      assert.equal(applied.milestonesCreated, SUITE.Three);
      assert.equal(applied.milestonesReplaced, SUITE.One);
      assert.equal(typeof applied.relationshipsRestructuredAt, typeof SUITE.EmptyText);
      assert.equal(clearSpy.mock.callCount(), SUITE.One);

      const relOneAfter = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeOne);
      assert.equal(relOneAfter.bond, relOneBefore.bond);
      assert.equal(relOneAfter.temperature, relOneBefore.temperature);
      assert.equal(relOneAfter.needsReview, true);
      assert.equal(relOneAfter.milestones.length, relOneBefore.milestones.length);

      const relTwoAfter = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeTwo);
      assert.equal(relTwoAfter.bond, `${SUITE.RestructuredBondPrefix}${SUITE.CodeTwo}`);
      assert.equal(relTwoAfter.temperature, `${SUITE.RestructuredTempPrefix}${SUITE.CodeTwo}`);
      assert.equal(relTwoAfter.needsReview, false);
      assert.equal(relTwoAfter.visibility, WorldStateVisibility.Hidden);
      assert.equal(relTwoAfter.knowers.length, SUITE.One);

      assert.equal(relTwoAfter.facets.length, SUITE.Two);
      const createdFacet = relTwoAfter.facets.find((facet) => facet.text === SUITE.NewFacetText);
      assert.notEqual(createdFacet, undefined);
      assert.equal(createdFacet.needsReview, false);
      assert.equal(createdFacet.pinned, true);
      assert.equal(createdFacet.knowers.length, SUITE.One);

      assert.equal(relTwoAfter.milestones.length, SUITE.Four);
      const survivingPinned = relTwoAfter.milestones.find((milestone) => milestone.id === pinnedMilestoneBefore.id);
      assert.notEqual(survivingPinned, undefined);
      assert.equal(survivingPinned.pinned, true);

      const milestoneOne = relTwoAfter.milestones.find((milestone) => milestone.summary === SUITE.MilestoneSummaryOne);
      assert.equal(milestoneOne.facetId, existingFacetId);
      assert.equal(milestoneOne.day, null);
      assert.equal(milestoneOne.sceneNumber, null);
      assert.equal(milestoneOne.turnSeq, null);
      assert.equal(milestoneOne.needsReview, false);
      assert.equal(milestoneOne.knowers.length, SUITE.One);

      const milestoneTwo = relTwoAfter.milestones.find((milestone) => milestone.summary === SUITE.MilestoneSummaryTwo);
      assert.equal(milestoneTwo.facetId, createdFacet.id);
      assert.equal(milestoneTwo.knowers.length, SUITE.Zero);

      const milestoneThree = relTwoAfter.milestones.find((milestone) => milestone.summary === SUITE.MilestoneSummaryUnlinked);
      assert.equal(milestoneThree.facetId, null);

      const updatedCampaign = fixture.store.getCampaign(fixture.campaign.id);
      assert.equal(updatedCampaign.relationshipsRestructuredAt, applied.relationshipsRestructuredAt);

      fixture.store.deleteLastAssistantTurn(fixture.campaign.id);
      const relTwoAfterDeleteTurn = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeTwo);
      assert.equal(relTwoAfterDeleteTurn.bond, `${SUITE.RestructuredBondPrefix}${SUITE.CodeTwo}`);

      assert.throws(
        () => service.apply(fixture.campaign.id, { pairs: [] }),
        ConflictError,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('dismiss() clears turn snapshots and sets relationshipsRestructuredAt without modifying relationships', () => {
    const fixture = createRestructureFixture(SUITE.Two);
    try {
      const clearSpy = mock.method(fixture.store.worldState, SUITE.ClearSnapshotsMethod);
      const service = new RelationshipRestructureService({ store: fixture.store });
      const beforeList = fixture.store.worldState.listRelationships(fixture.campaign.id).relationships;

      const dismissed = service.dismiss(fixture.campaign.id);
      assert.equal(dismissed.dismissed, true);
      assert.equal(typeof dismissed.relationshipsRestructuredAt, typeof SUITE.EmptyText);
      assert.equal(clearSpy.mock.callCount(), SUITE.One);

      const updatedCampaign = fixture.store.getCampaign(fixture.campaign.id);
      assert.equal(updatedCampaign.relationshipsRestructuredAt, dismissed.relationshipsRestructuredAt);

      const afterList = fixture.store.worldState.listRelationships(fixture.campaign.id).relationships;
      assert.equal(afterList.length, beforeList.length);
      for (let index = SUITE.Zero; index < beforeList.length; index += SUITE.One) {
        assert.equal(afterList[index].bond, beforeList[index].bond);
        assert.equal(afterList[index].temperature, beforeList[index].temperature);
        assert.equal(afterList[index].needsReview, beforeList[index].needsReview);
        assert.equal(afterList[index].facets.length, beforeList[index].facets.length);
        assert.equal(afterList[index].milestones.length, beforeList[index].milestones.length);
      }

      fixture.store.deleteLastAssistantTurn(fixture.campaign.id);
      assert.equal(fixture.store.worldState.listItems(fixture.campaign.id).items.length, SUITE.One);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects unknown/symbol keys with TypeError and invalid enums, indices, duplicates, and unknown codes with RangeError', async () => {
    const fixture = createRestructureFixture(SUITE.Two);
    try {
      assert.throws(
        () => new RelationshipRestructureService({ store: fixture.store, extraKey: SUITE.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => new RelationshipRestructureService({ store: fixture.store, [SUITE.ExtraSymbol]: SUITE.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => new RelationshipRestructureService(SUITE.NotAnObjectValue),
        TypeError,
      );

      const service = new RelationshipRestructureService({ store: fixture.store });

      await assert.rejects(
        () => service.previewStream({ campaignId: fixture.campaign.id, bogusOption: true }),
        TypeError,
      );
      await assert.rejects(
        () => service.previewStream({ campaignId: fixture.campaign.id, [SUITE.ExtraSymbol]: true }),
        TypeError,
      );

      assert.throws(
        () => service.apply(fixture.campaign.id, { pairs: [], bogusTop: true }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, { pairs: [], [SUITE.ExtraSymbol]: true }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, { pairs: [{ code: SUITE.CodeOne, skip: true, bogusPair: true }] }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, { pairs: [{ code: SUITE.CodeOne, skip: true, [SUITE.ExtraSymbol]: true }] }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{
              kind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.NewFacetText,
              bogusFacet: true,
            }],
          }],
        }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{
              kind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.NewFacetText,
              [SUITE.ExtraSymbol]: true,
            }],
          }],
        }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            milestones: [{
              summary: SUITE.MilestoneSummaryOne,
              bogusMilestone: true,
            }],
          }],
        }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            milestones: [{
              summary: SUITE.MilestoneSummaryOne,
              [SUITE.ExtraSymbol]: true,
            }],
          }],
        }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{ code: SUITE.CodeOne, skip: SUITE.NonBooleanValue }],
        }),
        TypeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{ code: SUITE.NonStringValue, skip: true }],
        }),
        TypeError,
      );

      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{ code: SUITE.CodeUnknown, skip: true }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [
            { code: SUITE.CodeOne, skip: true },
            { code: SUITE.CodeOne, skip: true },
          ],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{ kind: SUITE.UnknownEnumValue, text: SUITE.NewFacetText }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{
              kind: RelationshipFacetKind.Trusts,
              strength: SUITE.UnknownEnumValue,
              text: SUITE.NewFacetText,
            }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            milestones: [{
              summary: SUITE.MilestoneSummaryOne,
              weight: SUITE.UnknownEnumValue,
            }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            milestones: [{
              summary: SUITE.MilestoneSummaryOne,
              visibility: SUITE.UnknownEnumValue,
            }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [],
            milestones: [{ summary: SUITE.MilestoneSummaryOne, facetIndex: SUITE.Zero }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{ kind: RelationshipFacetKind.Trusts, text: SUITE.NewFacetText }],
            milestones: [{ summary: SUITE.MilestoneSummaryOne, facetIndex: SUITE.NegativeOne }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.RestructuredBondPrefix,
            facets: [{ kind: RelationshipFacetKind.Trusts, text: SUITE.NewFacetText }],
            milestones: [{ summary: SUITE.MilestoneSummaryOne, facetIndex: SUITE.FractionalIndex }],
          }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{ code: SUITE.CodeOne, bond: SUITE.BlankText }],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{
            code: SUITE.CodeOne,
            bond: SUITE.OverlongChar.repeat(WorldStateStore.Settings.MaxBondLength + SUITE.One),
          }],
        }),
        RangeError,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('Router auto-instantiates RelationshipRestructureService when omitted and rejects invalid overrides', () => {
    const fixture = createRestructureFixture(SUITE.One);
    try {
      const stubRouterDeps = {
        config: {},
        store: fixture.store,
        client: null,
        scribeService: {
          loadState: () => ({}),
          listAllCharacters: () => [],
        },
        pedantService: {},
        museService: {},
        brainRoundService: {
          plan: () => ({}),
          run: () => ({}),
          status: () => ({}),
        },
        turnEngine: {
          isInFlight: () => false,
        },
        publicDir: SUITE.PublicDir,
        csrfToken: SUITE.CsrfToken,
        port: SUITE.RouterPort,
        modelCatalog: createFakeModelCatalog().catalog,
        modelAvailability: {
          checkSlotChanges: () => ({}),
          checkOverrideChange: () => ({}),
          blockingMessage: () => null,
        },
      };

      const router = new Router(stubRouterDeps);
      assert.equal(router.relationshipRestructureService instanceof RelationshipRestructureService, true);

      assert.throws(
        () => new Router({ ...stubRouterDeps, relationshipRestructureService: {} }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });

  it('M1: preserves fromKnower and replaced hidden milestone knowers on new hidden facets/milestones while keeping public root untouched', () => {
    const fixture = createRestructureFixture(SUITE.One);
    try {
      const fromChar = fixture.characters[SUITE.Zero];
      const taryn = fixture.store.createCharacter(fixture.campaign.id, {
        slug: SUITE.TarynSlug,
        name: SUITE.TarynName,
        tier: CharacterTier.Recurring,
        isPlayer: false,
      });
      const relOne = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeOne);
      assert.equal(relOne.visibility, WorldStateVisibility.Public);
      assert.equal(relOne.knowers.length, SUITE.Zero);

      fixture.store.worldState.createMilestone(fixture.campaign.id, relOne.id, {
        summary: SUITE.HiddenMilestoneSummary,
        weight: RelationshipMilestoneWeight.Notable,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          {
            knowerKind: EntityRefKind.Character,
            knowerRef: fromChar.id,
            knowerLabel: fromChar.name,
          },
          {
            knowerKind: EntityRefKind.Character,
            knowerRef: taryn.id,
            knowerLabel: taryn.name,
          },
        ],
        pinned: false,
        needsReview: true,
      });

      const service = new RelationshipRestructureService({ store: fixture.store });
      const applied = service.apply(fixture.campaign.id, {
        pairs: [
          {
            code: SUITE.CodeOne,
            skip: false,
            bond: `${SUITE.RestructuredBondPrefix}${SUITE.CodeOne}`,
            temperature: `${SUITE.RestructuredTempPrefix}${SUITE.CodeOne}`,
            facets: [
              {
                kind: RelationshipFacetKind.Trusts,
                strength: RelationshipFacetStrength.Deep,
                text: SUITE.HiddenFacetText,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
              },
            ],
            milestones: [
              {
                summary: SUITE.HiddenNewMilestoneSummary,
                weight: RelationshipMilestoneWeight.Core,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
                facetIndex: SUITE.Zero,
              },
            ],
          },
        ],
      });

      assert.equal(applied.milestonesReplaced, SUITE.Two);
      const relAfter = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeOne);
      assert.equal(relAfter.visibility, WorldStateVisibility.Public);
      assert.equal(relAfter.knowers.length, SUITE.Zero);

      const newFacet = relAfter.facets.find((facet) => facet.text === SUITE.HiddenFacetText);
      assert.notEqual(newFacet, undefined);
      assert.equal(newFacet.visibility, WorldStateVisibility.Hidden);
      const facetKnowerRefs = newFacet.knowers.map((knower) => knower.knowerRef);
      assert.equal(facetKnowerRefs.length, SUITE.Two);
      assert.equal(facetKnowerRefs.includes(fromChar.id), true);
      assert.equal(facetKnowerRefs.includes(taryn.id), true);

      const newMilestone = relAfter.milestones.find((milestone) => milestone.summary === SUITE.HiddenNewMilestoneSummary);
      assert.notEqual(newMilestone, undefined);
      assert.equal(newMilestone.visibility, WorldStateVisibility.Hidden);
      const milestoneKnowerRefs = newMilestone.knowers.map((knower) => knower.knowerRef);
      assert.equal(milestoneKnowerRefs.length, SUITE.Two);
      assert.equal(milestoneKnowerRefs.includes(fromChar.id), true);
      assert.equal(milestoneKnowerRefs.includes(taryn.id), true);
    } finally {
      fixture.store.close();
    }
  });

  it('M2: SystemPrompt includes hidden milestone example and privacy rule, and previewStream() clamps public children under hidden roots with warnings', async () => {
    assert.equal(RelationshipRestructureService.SystemPrompt.includes(SUITE.PromptHiddenMilestoneMarker), true);
    assert.equal(RelationshipRestructureService.SystemPrompt.includes(SUITE.PromptPrivacyRuleMarker), true);

    const fixture = createRestructureFixture(SUITE.Two);
    try {
      const scripted = createScriptedClient([
        () => ({
          text: JSON.stringify({
            pairs: [
              { code: SUITE.CodeOne, skip: true },
              {
                code: SUITE.CodeTwo,
                bond: `${SUITE.RestructuredBondPrefix}${SUITE.CodeTwo}`,
                temperature: `${SUITE.RestructuredTempPrefix}${SUITE.CodeTwo}`,
                facets: [
                  {
                    kind: RelationshipFacetKind.Trusts,
                    strength: RelationshipFacetStrength.Deep,
                    text: SUITE.HiddenFacetText,
                    visibility: WorldStateVisibility.Public,
                    pinned: false,
                  },
                ],
                milestones: [
                  {
                    summary: SUITE.HiddenNewMilestoneSummary,
                    weight: RelationshipMilestoneWeight.Core,
                    visibility: WorldStateVisibility.Public,
                    pinned: false,
                    facetIndex: SUITE.Zero,
                  },
                ],
              },
            ],
            warnings: [],
          }),
        }),
      ]);

      const service = new RelationshipRestructureService({
        store: fixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });

      const preview = await service.previewStream({ campaignId: fixture.campaign.id });
      const hiddenPair = preview.pairs[SUITE.One];
      assert.equal(hiddenPair.code, SUITE.CodeTwo);
      assert.equal(hiddenPair.visibility, WorldStateVisibility.Hidden);
      assert.equal(hiddenPair.facets[SUITE.Zero].visibility, WorldStateVisibility.Hidden);
      assert.equal(hiddenPair.milestones[SUITE.Zero].visibility, WorldStateVisibility.Hidden);
      assert.equal(preview.warnings.length, SUITE.Two);
      for (const warning of preview.warnings) {
        assert.equal(warning.includes(SUITE.CodeTwo), true);
        assert.equal(warning.includes(SUITE.ClampWarningMarker), true);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('M3: dismiss() is idempotent when already restructured and preserves relationshipsRestructuredAt and post-restructure turn snapshots', () => {
    const fixture = createRestructureFixture(SUITE.One);
    try {
      const service = new RelationshipRestructureService({ store: fixture.store });
      const applied = service.apply(fixture.campaign.id, {
        pairs: [{ code: SUITE.CodeOne, skip: true }],
      });
      const initialTimestamp = applied.relationshipsRestructuredAt;

      fixture.store.worldState.applyStructuredDeltas(fixture.campaign.id, {
        deltas: [
          {
            type: WorldStateStore.DeltaType.ItemAdd,
            name: SUITE.PostRestructureItemName,
            holder: SUITE.PostRestructureHolder,
          },
        ],
        snapshotTurnId: fixture.assistantTurn.id,
      });
      assert.equal(fixture.store.worldState.listItems(fixture.campaign.id).items.length, SUITE.Two);

      const clearSpy = mock.method(fixture.store.worldState, SUITE.ClearSnapshotsMethod);
      const dismissed = service.dismiss(fixture.campaign.id);
      assert.equal(dismissed.dismissed, true);
      assert.equal(dismissed.relationshipsRestructuredAt, initialTimestamp);
      assert.equal(clearSpy.mock.callCount(), SUITE.Zero);

      const campaignAfter = fixture.store.getCampaign(fixture.campaign.id);
      assert.equal(campaignAfter.relationshipsRestructuredAt, initialTimestamp);

      fixture.store.deleteLastAssistantTurn(fixture.campaign.id);
      assert.equal(fixture.store.worldState.listItems(fixture.campaign.id).items.length, SUITE.One);
    } finally {
      fixture.store.close();
    }
  });

  it('M4: apply() updates matched unpinned facets, clears needsReview on pinned facets and surviving pinned milestones, and skips duplicate milestone summaries', () => {
    const fixture = createRestructureFixture(SUITE.Two);
    try {
      const relTwoBefore = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeTwo);
      const fromChar = fixture.characters[SUITE.Zero];
      const taryn = fixture.store.createCharacter(fixture.campaign.id, {
        slug: SUITE.TarynSlug,
        name: SUITE.TarynName,
        tier: CharacterTier.Recurring,
        isPlayer: false,
      });

      const unpinnedFacet = fixture.store.worldState.createFacet(fixture.campaign.id, relTwoBefore.id, {
        kind: RelationshipFacetKind.Resents,
        strength: RelationshipFacetStrength.Faint,
        text: SUITE.UnpinnedReviewFacetText,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          {
            knowerKind: EntityRefKind.Character,
            knowerRef: taryn.id,
            knowerLabel: taryn.name,
          },
        ],
        pinned: false,
        needsReview: true,
      });

      const pinnedFacet = fixture.store.worldState.createFacet(fixture.campaign.id, relTwoBefore.id, {
        kind: RelationshipFacetKind.Trusts,
        strength: RelationshipFacetStrength.Faint,
        text: SUITE.PinnedFacetText,
        visibility: WorldStateVisibility.Hidden,
        knowers: projectKnowers(relTwoBefore.knowers),
        pinned: true,
        needsReview: true,
      });

      const pinnedMilestone = relTwoBefore.milestones.find((milestone) => milestone.pinned);
      fixture.store.worldState.updateMilestone(fixture.campaign.id, pinnedMilestone.id, {
        needsReview: true,
        respectPinned: false,
      });

      const service = new RelationshipRestructureService({ store: fixture.store });
      const applied = service.apply(fixture.campaign.id, {
        pairs: [
          { code: SUITE.CodeOne, skip: true },
          {
            code: SUITE.CodeTwo,
            skip: false,
            bond: `${SUITE.RestructuredBondPrefix}${SUITE.CodeTwo}`,
            temperature: `${SUITE.RestructuredTempPrefix}${SUITE.CodeTwo}`,
            facets: [
              {
                kind: RelationshipFacetKind.Resents,
                strength: RelationshipFacetStrength.Deep,
                text: SUITE.UnpinnedReviewFacetUpperText,
                visibility: WorldStateVisibility.Hidden,
                pinned: true,
              },
              {
                kind: RelationshipFacetKind.Trusts,
                strength: RelationshipFacetStrength.Deep,
                text: SUITE.PinnedFacetUpperText,
                visibility: WorldStateVisibility.Public,
                pinned: false,
              },
            ],
            milestones: [
              {
                summary: SUITE.PinnedMilestoneUpperText,
                weight: RelationshipMilestoneWeight.Notable,
                visibility: WorldStateVisibility.Public,
                pinned: false,
                facetIndex: null,
              },
              {
                summary: SUITE.MilestoneSummaryOne,
                weight: RelationshipMilestoneWeight.Core,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
                facetIndex: SUITE.Zero,
              },
              {
                summary: SUITE.MilestoneSummaryOne,
                weight: RelationshipMilestoneWeight.Core,
                visibility: WorldStateVisibility.Hidden,
                pinned: false,
                facetIndex: SUITE.Zero,
              },
            ],
          },
        ],
      });

      assert.equal(applied.facetsCreated, SUITE.Zero);
      assert.equal(applied.milestonesCreated, SUITE.One);

      const relTwoAfter = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeTwo);
      const unpinnedAfter = relTwoAfter.facets.find((facet) => facet.id === unpinnedFacet.id);
      assert.equal(unpinnedAfter.strength, RelationshipFacetStrength.Deep);
      assert.equal(unpinnedAfter.visibility, WorldStateVisibility.Hidden);
      assert.equal(unpinnedAfter.pinned, true);
      assert.equal(unpinnedAfter.needsReview, false);
      const unpinnedKnowerRefs = unpinnedAfter.knowers.map((knower) => knower.knowerRef);
      assert.equal(unpinnedKnowerRefs.includes(fromChar.id), true);
      assert.equal(unpinnedKnowerRefs.includes(taryn.id), true);

      const pinnedFacetAfter = relTwoAfter.facets.find((facet) => facet.id === pinnedFacet.id);
      assert.equal(pinnedFacetAfter.strength, RelationshipFacetStrength.Faint);
      assert.equal(pinnedFacetAfter.visibility, WorldStateVisibility.Hidden);
      assert.equal(pinnedFacetAfter.pinned, true);
      assert.equal(pinnedFacetAfter.needsReview, false);

      assert.equal(relTwoAfter.milestones.length, SUITE.Two);
      const pinnedMilestoneAfter = relTwoAfter.milestones.find((milestone) => milestone.id === pinnedMilestone.id);
      assert.equal(pinnedMilestoneAfter.needsReview, false);
      assert.equal(pinnedMilestoneAfter.pinned, true);
      assert.equal(pinnedMilestoneAfter.visibility, WorldStateVisibility.Hidden);
    } finally {
      fixture.store.close();
    }
  });

  it('L1: parses fenced JSON cleanly when preamble or trailing prose contains JSON-like braces', async () => {
    const fixture = createRestructureFixture(SUITE.Two);
    try {
      const jsonBody = buildBatchResponseJson([SUITE.CodeOne, SUITE.CodeTwo], false);
      const fencedWithProse = `${SUITE.PreambleProseWithBraces}${SUITE.FenceOpen}${jsonBody}${SUITE.FenceClose}${SUITE.TrailingProseWithBraces}`;
      const scripted = createScriptedClient([
        () => ({ text: fencedWithProse }),
      ]);
      const service = new RelationshipRestructureService({
        store: fixture.store,
        client: scripted.client,
        modelCatalog: createFakeModelCatalog().catalog,
      });

      const preview = await service.previewStream({ campaignId: fixture.campaign.id });
      assert.equal(preview.pairs.length, SUITE.Two);
      assert.equal(scripted.calls.length, SUITE.One);
    } finally {
      fixture.store.close();
    }
  });

  it('L2: apply() rejects non-R# codes such as raw UUIDs or digits and deduplicates by existingRel.id with RangeError', () => {
    const fixture = createRestructureFixture(SUITE.One);
    try {
      const relOne = fixture.store.worldState.getRelationship(fixture.campaign.id, SUITE.CodeOne);
      const service = new RelationshipRestructureService({ store: fixture.store });

      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [
            { code: relOne.id, skip: true },
            { code: SUITE.CodeOne, skip: true },
          ],
        }),
        RangeError,
      );
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [{ code: SUITE.DigitOnlyCode, skip: true }],
        }),
        RangeError,
      );

      const originalGetRelationship = fixture.store.worldState.getRelationship.bind(fixture.store.worldState);
      fixture.store.worldState.getRelationship = (campaignId, lookup) => {
        const normalizedLookup = lookup === SUITE.LeadingZeroCodeOne ? SUITE.CodeOne : lookup;
        return originalGetRelationship(campaignId, normalizedLookup);
      };
      assert.throws(
        () => service.apply(fixture.campaign.id, {
          pairs: [
            { code: SUITE.CodeOne, skip: true },
            { code: SUITE.LeadingZeroCodeOne, skip: true },
          ],
        }),
        RangeError,
      );
    } finally {
      fixture.store.close();
    }
  });
});
