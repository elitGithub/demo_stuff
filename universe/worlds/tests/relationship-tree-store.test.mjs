import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { WorldStateSlice } from '../src/engine/WorldStateSlice.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { EntryAuthor } from '../src/store/enums/EntryAuthor.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ProposalState } from '../src/store/enums/ProposalState.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';

const SUITE = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-rel-tree-v27-',
  DbFileName: 'test.sqlite',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Eleven: 11,
  SceneOne: 1,
  DayOne: 1,
  DayThree: 3,
  TurnSeqTen: 10,
  SchemaV27: 27,
  LatestSchema: 35,
  BrainModel: 'openai/gpt-4.1',
  TypeofString: 'string',
  EmptyText: '',
  FacetsKey: 'facets',
  MilestonesKey: 'milestones',
  CheckProposalPrefix: 'check-',
  UnknownEnumValue: 'unknown-rel-enum',
  CampaignTitle: 'Finally Unsealed',
  EmptyCampaignTitle: 'Fresh Frontier',
  CampaignPremise: 'An ancient seal weakens in the winter citadel.',
  UserTurnText: 'Frost steps close by the hearth.',
  AssistantTurnText: 'Taryn watches Sylphira across the hall.',
  SnapshotBeforeJson: '{"items":[],"relationships":[],"pacts":[]}',
  TimestampEarly: '2026-12-01T10:00:00.000Z',
  TimestampMidOne: '2026-12-02T10:00:00.000Z',
  TimestampMidTwo: '2026-12-03T10:00:00.000Z',
  TimestampLate: '2026-12-04T10:00:00.000Z',
  TimestampLater: '2026-12-05T10:00:00.000Z',
  Characters: Object.freeze({
    FrostSlug: 'frost',
    FrostName: 'Frost',
    FrostAlias: 'Greywolf',
    TarynSlug: 'taryn',
    TarynName: 'Taryn',
    SylphiraSlug: 'sylphira',
    SylphiraName: 'Sylphira',
    SylphiraRenamed: 'Lady Sylphira',
    SylphiraOldName: 'Sylph',
    TralliskaSlug: 'tralliska',
    TralliskaName: 'Tralliska',
    LysandraSlug: 'lysandra',
    LysandraName: 'Lysandra',
    LysandraRenamed: 'Lysandra the Warden',
    MorwenSlug: 'morwen',
    MorwenName: 'Morwen',
    SubjectMerchantName: 'Master Corvin',
    SubjectKindCharacter: 'character',
  }),
  Ids: Object.freeze({
    RelFlat: 'rel-flat-1',
    RelFlatCode: 'R1',
    RelLegacySnap: 'rel-legacy-snap-1',
    EntryBaseline: 'entry-rel-1',
    EntryMidOne: 'entry-rel-2',
    EntryMidTwo: 'entry-rel-3',
    EntryCurrent: 'entry-rel-4',
    EntryAliasTarget: 'entry-rel-alias',
    EntrySubjectTarget: 'entry-rel-subj',
    EntryKeepWant: 'entry-want-keep',
    RoundOne: 'round-v26-1',
    RoundCharOne: 'rc-v26-1',
    PropPendingRel: 'prop-rel-pending',
    PropAcceptedRel: 'prop-rel-accepted',
    PropDroppedRel: 'prop-rel-dropped',
    PropKeepWant: 'prop-want-keep',
    PropOrderedFacet: '000-prop-facet',
    PropOrderedMilestone: '001-prop-milestone',
    PropOrderedRoot: 'zzz-prop-root',
    DeletedRoundCharId: 'deleted-round-char-999',
    TemplateOne: 'tpl-v26-1',
    DraftOne: 'draft-v26-1',
  }),
  Texts: Object.freeze({
    FlatStance: 'Longstanding oath-bound allies since the siege.',
    BaselineBond: 'Taryn swore to shield Sylphira from the council.',
    MidOneText: 'Taryn grew uneasy when Sylphira hid the seal.',
    MidTwoText: 'Taryn confronted Sylphira in the archive.',
    CurrentTemp: 'Raw truce after the archive confrontation.',
    AliasRelText: 'Taryn respects Frost under fire.',
    SubjectRelText: 'Taryn owes Master Corvin safe passage.',
    KeepWantText: 'Keep the western gate sealed.',
    TemplateRelText: 'Tralliska quietly watches over Frost.',
    TemplateWantText: 'Find warm quarters.',
    DraftRelText: 'Tralliska tests Frost at every turn.',
    DraftLikeText: 'Spiced cider.',
    PresetBond: 'Tralliska treats Frost as an exasperating equal.',
    PresetTemp: 'Testing his nerve after the watchtower debate.',
    PresetFacetText: 'Respects Frost for holding the line without flinching.',
    PresetMilestoneText: 'Frost held the gate when the wards cracked.',
    FacetPrefix: 'Facet observation number ',
    MilestonePrefix: 'Milestone record number ',
    FacetUpdatedText: 'Trusts Frost enough to hand him the ward key.',
    MilestoneSummaryOne: 'Shared firelight confession in the northern tower.',
    RelRootBond: 'Deep mutual reliance forged in winter.',
    RelRootTemp: 'Warming after the council truce.',
    RelRootEditedBond: 'Operator-edited core bond between Taryn and Frost.',
    RelRootEditedTemp: 'Operator-edited current temperature.',
    PinnedBond: 'Unshakeable sworn protector.',
    PinnedFacetText: 'Never abandons an ally in battle.',
    InvalidRelActionText: 'Should be rejected for card_entries.',
    UnknownFacetCode: 'RF999',
    LegacyStanceKey: 'stance',
    LegacyStanceValue: 'Old pre-v27 stance value.',
    BadProposalBond: '   ',
    WantProposalText: 'Check the southern parapet at dusk.',
    LongStance550: 'S'.repeat(550),
    BlankTimestamp: '   ',
    RestructuredAtFieldName: 'relationshipsRestructuredAt',
    NotAnObjectValue: 'not-an-object',
    MisspelledVisibilityKey: 'visibilty',
    UnknownPresetKey: 'unknownKey',
    LegacyFriendText: 'Friend',
    ExtraSymbol: Symbol('extra'),
    NonStringAbout: 123,
  }),
  Codes: Object.freeze({
    Rf1: 'RF1',
    Rf11: 'RF11',
    Rm1: 'RM1',
    Rm11: 'RM11',
  }),
  ExpectedFacetKinds: Object.freeze([
    'likes',
    'loves',
    'desires',
    'trusts',
    'respects',
    'protects',
    'distrusts',
    'resents',
    'hates',
    'fears',
  ]),
  ExpectedFacetStrengths: Object.freeze(['faint', 'steady', 'deep']),
  ExpectedFacetStatuses: Object.freeze(['active', 'faded']),
  ExpectedMilestoneWeights: Object.freeze(['core', 'notable']),
  Sql: Object.freeze({
    PragmaFkOff: 'PRAGMA foreign_keys = OFF',
    PragmaFkOn: 'PRAGMA foreign_keys = ON',
    PragmaFkCheck: 'PRAGMA foreign_key_check',
    PragmaUserVersion: 'PRAGMA user_version',
    SetUserVersion26: 'PRAGMA user_version = 26',
    SetUserVersion0: 'PRAGMA user_version = 0',
    DropV27Tables: `
      DROP TABLE IF EXISTS relationship_milestone_knowers;
      DROP TABLE IF EXISTS relationship_milestones;
      DROP TABLE IF EXISTS relationship_facet_knowers;
      DROP TABLE IF EXISTS relationship_facets;
      ALTER TABLE campaigns DROP COLUMN relationships_restructured_at;
      ALTER TABLE character_templates DROP COLUMN preset_relationships_json;
      DROP TABLE IF EXISTS character_relationships;
      CREATE TABLE character_relationships (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        code TEXT NOT NULL,
        from_kind TEXT NOT NULL CHECK (from_kind IN ('character', 'npc', 'subject')),
        from_ref TEXT NOT NULL,
        from_label TEXT NOT NULL,
        to_kind TEXT NOT NULL CHECK (to_kind IN ('character', 'npc', 'subject')),
        to_ref TEXT NOT NULL,
        to_label TEXT NOT NULL,
        stance TEXT NOT NULL,
        visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden')),
        pinned INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
        source_turn_id TEXT REFERENCES turns(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (campaign_id, code),
        UNIQUE (campaign_id, from_kind, from_ref, to_kind, to_ref)
      );
      DROP TABLE IF EXISTS world_state_counters;
      CREATE TABLE world_state_counters (
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        counter_kind TEXT NOT NULL CHECK (counter_kind IN ('item', 'relationship', 'pact')),
        last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0),
        PRIMARY KEY (campaign_id, counter_kind)
      );
      DROP TABLE IF EXISTS brain_proposals;
      DROP TABLE IF EXISTS card_entries;
      CREATE TABLE card_entries (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('direction', 'status', 'relationship', 'knowledge', 'want', 'belief', 'like', 'dislike', 'sexual_preference', 'trait', 'habit', 'ability', 'other')),
        about_name TEXT,
        about_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
        text TEXT NOT NULL,
        state TEXT NOT NULL CHECK (state IN ('current', 'replaced', 'retired')),
        author TEXT NOT NULL CHECK (author IN ('operator', 'round')),
        round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
        retired_by_round_character_id TEXT REFERENCES brain_round_characters(id) ON DELETE SET NULL,
        replaces_entry_id TEXT REFERENCES card_entries(id) ON DELETE SET NULL,
        needs_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_review IN (0, 1)),
        position INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        CHECK (
          (kind = 'relationship' AND about_name IS NOT NULL)
          OR (kind = 'knowledge')
          OR (kind NOT IN ('relationship', 'knowledge') AND about_name IS NULL AND about_character_id IS NULL)
        )
      );
      CREATE TABLE brain_proposals (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        round_character_id TEXT NOT NULL REFERENCES brain_round_characters(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
        action TEXT NOT NULL CHECK (action IN ('add', 'replace', 'retire', 'field')),
        entry_id TEXT REFERENCES card_entries(id) ON DELETE CASCADE,
        kind TEXT CHECK (kind IS NULL OR kind IN ('status', 'relationship', 'knowledge', 'want', 'belief', 'like', 'dislike', 'sexual_preference', 'trait', 'habit', 'ability', 'other')),
        about_name TEXT,
        field TEXT,
        text TEXT,
        state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'dropped')),
        created_at TEXT NOT NULL,
        decided_at TEXT
      );
    `,
    InsertV26Rel: `
      INSERT INTO character_relationships (
        id, campaign_id, code, from_kind, from_ref, from_label, to_kind, to_ref, to_label,
        stance, visibility, pinned, source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)
    `,
    InsertV26RelKnower: `
      INSERT INTO character_relationship_knowers (relationship_id, knower_kind, knower_ref, knower_label)
      VALUES (?, ?, ?, ?)
    `,
    InsertV26Counter: `
      INSERT INTO world_state_counters (campaign_id, counter_kind, last_number)
      VALUES (?, ?, ?)
    `,
    InsertV26Round: `
      INSERT INTO brain_rounds (id, campaign_id, state, model, to_seq, started_at, finished_at)
      VALUES (?, ?, 'done', 'openai/gpt-4.1', 2, ?, ?)
    `,
    InsertV26RoundChar: `
      INSERT INTO brain_round_characters (
        id, round_id, character_id, state, from_seq, to_seq, draft, read_from_seq, read_to_seq,
        read_turns, summarised_turns, skipped_turns, dropped_tags, truncated, stale, started_at, finished_at
      ) VALUES (?, ?, ?, 'done', 1, 2, 0, 1, 2, 2, 0, 0, 0, 0, 0, ?, ?)
    `,
    InsertV26CardEntry: `
      INSERT INTO card_entries (
        id, campaign_id, character_id, kind, about_name, about_character_id, text, state, author,
        round_character_id, retired_by_round_character_id, replaces_entry_id, needs_review,
        position, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)
    `,
    InsertV26Proposal: `
      INSERT INTO brain_proposals (
        id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
        field, text, state, created_at, decided_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)
    `,
    InsertV26Template: `
      INSERT INTO character_templates (
        id, role, label, name, slug, aliases_json, tier, card_json, knowledge_domains_json,
        lorebook_entries_json, avatar_token, avatar_initials, created_at, updated_at
      ) VALUES (?, 'cast', ?, ?, ?, '[]', 'main', '{}', '[]', ?, 'teal', 'TR', ?, ?)
    `,
    InsertV26Draft: `
      INSERT INTO campaign_builder_drafts (
        id, title, campaign_type, active_section, draft_json, created_at, updated_at
      ) VALUES (?, ?, 'ensemble', 'cast', ?, ?, ?)
    `,
    UpdateTurnSnapshot: 'UPDATE turns SET world_state_before_json = ? WHERE campaign_id = ?',
    SelectTurnSnapshots: 'SELECT id, world_state_before_json FROM turns WHERE campaign_id = ?',
    SelectProposalIds: 'SELECT id, action, kind, state FROM brain_proposals ORDER BY id ASC',
    SelectCardEntryKinds: 'SELECT id, kind FROM card_entries ORDER BY id ASC',
    SelectTemplateById: 'SELECT lorebook_entries_json, preset_relationships_json FROM character_templates WHERE id = ?',
    SelectDraftById: 'SELECT draft_json FROM campaign_builder_drafts WHERE id = ?',
    SelectCounters: 'SELECT counter_kind, last_number FROM world_state_counters WHERE campaign_id = ? ORDER BY counter_kind ASC',
    SelectFacetKnowers: 'SELECT knower_kind, knower_ref, knower_label FROM relationship_facet_knowers WHERE facet_id = ?',
    SelectMilestoneKnowers: 'SELECT knower_kind, knower_ref, knower_label FROM relationship_milestone_knowers WHERE milestone_id = ?',
    InsertV27CheckRelCard: `
      INSERT INTO card_entries (
        id, campaign_id, character_id, kind, about_name, about_character_id, text, state, author,
        needs_review, position, created_at, updated_at
      ) VALUES ('check-fail', ?, ?, 'relationship', 'Frost', NULL, 'bad', 'current', 'operator', 0, 1, ?, ?)
    `,
    InsertV27RelProposal: `
      INSERT INTO brain_proposals (
        id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name,
        field, text, payload_json, state, created_at
      ) VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, NULL, ?, ?, 'pending', ?)
    `,
    SelectRelNeedsReview: 'SELECT needs_review FROM character_relationships WHERE id = ?',
    SelectFacetNeedsReview: 'SELECT needs_review FROM relationship_facets WHERE id = ?',
    SelectMilestoneNeedsReview: 'SELECT needs_review FROM relationship_milestones WHERE id = ?',
    UpdateProposalId: 'UPDATE brain_proposals SET id = ? WHERE id = ?',
    MarkRelNeedsReview: 'UPDATE character_relationships SET needs_review = 1 WHERE id = ?',
    MarkFacetNeedsReview: 'UPDATE relationship_facets SET needs_review = 1 WHERE id = ?',
    MarkMilestoneNeedsReview: 'UPDATE relationship_milestones SET needs_review = 1 WHERE id = ?',
  }),
});

/**
 * @returns {{tempDir: string, dbPath: string}}
 * @throws {Error}
 */
function createTempDbPath() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), SUITE.TempPrefix));
  return { tempDir, dbPath: path.join(tempDir, SUITE.DbFileName) };
}

/**
 * @param {SqliteStore} store
 * @param {object} campaign
 * @param {string} playerCharId
 * @param {string} npcCharId
 * @param {string} npcName
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function commitSampleTurn(store, campaign, playerCharId, npcCharId, npcName) {
  return store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.UserTurnText,
      sceneNumber: SUITE.SceneOne,
      witnessIds: [playerCharId, npcCharId],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: playerCharId,
      speakerName: SUITE.Characters.FrostName,
      text: SUITE.UserTurnText,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.AssistantTurnText,
      sceneNumber: SUITE.SceneOne,
      witnessIds: [playerCharId, npcCharId],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: npcCharId,
        speakerName: npcName,
        text: SUITE.AssistantTurnText,
        witnessIds: [playerCharId, npcCharId],
      },
    ],
    nextSceneState: {
      ...campaign.sceneState,
      sceneNumber: SUITE.SceneOne,
      day: SUITE.DayOne,
      sceneType: SceneType.Public,
      presentIds: [playerCharId, npcCharId],
    },
  });
}

describe('Task 1: Relationship Tree Enums, Schema v27 Upgrade, WorldStateStore & SqliteStore Seams', () => {
  it('freezes all 4 relationship enums, exposes AllValues/isValid, and throws RangeError on unknown label', () => {
    assert.equal(Object.isFrozen(RelationshipFacetKind), true);
    assert.deepEqual(RelationshipFacetKind.AllValues, SUITE.ExpectedFacetKinds);
    for (const kindValue of RelationshipFacetKind.AllValues) {
      assert.equal(RelationshipFacetKind.isValid(kindValue), true);
      assert.equal(typeof RelationshipFacetKind.label(kindValue), SUITE.TypeofString);
    }
    assert.equal(RelationshipFacetKind.isValid(SUITE.UnknownEnumValue), false);
    assert.throws(() => RelationshipFacetKind.label(SUITE.UnknownEnumValue), RangeError);

    assert.equal(Object.isFrozen(RelationshipFacetStrength), true);
    assert.deepEqual(RelationshipFacetStrength.AllValues, SUITE.ExpectedFacetStrengths);
    for (const strengthValue of RelationshipFacetStrength.AllValues) {
      assert.equal(RelationshipFacetStrength.isValid(strengthValue), true);
      assert.equal(typeof RelationshipFacetStrength.label(strengthValue), SUITE.TypeofString);
    }
    assert.equal(RelationshipFacetStrength.isValid(SUITE.UnknownEnumValue), false);
    assert.throws(() => RelationshipFacetStrength.label(SUITE.UnknownEnumValue), RangeError);

    assert.equal(Object.isFrozen(RelationshipFacetStatus), true);
    assert.deepEqual(RelationshipFacetStatus.AllValues, SUITE.ExpectedFacetStatuses);
    for (const statusValue of RelationshipFacetStatus.AllValues) {
      assert.equal(RelationshipFacetStatus.isValid(statusValue), true);
      assert.equal(typeof RelationshipFacetStatus.label(statusValue), SUITE.TypeofString);
    }
    assert.equal(RelationshipFacetStatus.isValid(SUITE.UnknownEnumValue), false);
    assert.throws(() => RelationshipFacetStatus.label(SUITE.UnknownEnumValue), RangeError);

    assert.equal(Object.isFrozen(RelationshipMilestoneWeight), true);
    assert.deepEqual(RelationshipMilestoneWeight.AllValues, SUITE.ExpectedMilestoneWeights);
    for (const weightValue of RelationshipMilestoneWeight.AllValues) {
      assert.equal(RelationshipMilestoneWeight.isValid(weightValue), true);
      assert.equal(typeof RelationshipMilestoneWeight.label(weightValue), SUITE.TypeofString);
    }
    assert.equal(RelationshipMilestoneWeight.isValid(SUITE.UnknownEnumValue), false);
    assert.throws(() => RelationshipMilestoneWeight.label(SUITE.UnknownEnumValue), RangeError);
  });

  it('upgrades a realistic v26 database to v27 with zero lost history, clean FKs, snapshot clear, and idempotent re-entry', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaign = seedStore.createCampaign({
        title: SUITE.CampaignTitle,
        campaignType: CampaignType.Ensemble,
        premise: SUITE.CampaignPremise,
      });
      const emptyCampaign = seedStore.createCampaign({
        title: SUITE.EmptyCampaignTitle,
        campaignType: CampaignType.Ensemble,
      });
      const frost = seedStore.createCharacter(campaign.id, {
        slug: SUITE.Characters.FrostSlug,
        name: SUITE.Characters.FrostName,
        aliases: [SUITE.Characters.FrostAlias],
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      const taryn = seedStore.createCharacter(campaign.id, {
        slug: SUITE.Characters.TarynSlug,
        name: SUITE.Characters.TarynName,
        tier: CharacterTier.Main,
      });
      const sylphira = seedStore.createCharacter(campaign.id, {
        slug: SUITE.Characters.SylphiraSlug,
        name: SUITE.Characters.SylphiraRenamed,
        tier: CharacterTier.Main,
      });
      const committedTurns = commitSampleTurn(seedStore, campaign, frost.id, taryn.id, taryn.name);

      const scribeLog = ScribeLogCore.create();
      const replayOrder = [
        { id: committedTurns.userTurn.id, position: committedTurns.userTurn.seq },
        { id: committedTurns.assistantTurn.id, position: committedTurns.assistantTurn.seq },
      ];
      const initialReplay = ScribeReplay.run(scribeLog, replayOrder);
      const merchantSubject = ScribeLogCore.syncCharacterSubject(scribeLog, initialReplay, {
        name: SUITE.Characters.SubjectMerchantName,
        kind: SUITE.Characters.SubjectKindCharacter,
      });
      seedStore.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(scribeLog),
        lastTurnSeq: SUITE.Two,
        dirty: false,
      });
      seedStore.close();

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(SUITE.Sql.PragmaFkOff);
        rawDb.exec(SUITE.Sql.DropV27Tables);
        rawDb.prepare(SUITE.Sql.UpdateTurnSnapshot).run(SUITE.SnapshotBeforeJson, campaign.id);

        rawDb.prepare(SUITE.Sql.InsertV26Rel).run(
          SUITE.Ids.RelFlat,
          campaign.id,
          SUITE.Ids.RelFlatCode,
          EntityRefKind.Character,
          taryn.id,
          taryn.name,
          EntityRefKind.Character,
          sylphira.id,
          sylphira.name,
          SUITE.Texts.FlatStance,
          WorldStateVisibility.Public,
          SUITE.Zero,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.prepare(SUITE.Sql.InsertV26RelKnower).run(
          SUITE.Ids.RelFlat,
          EntityRefKind.Character,
          frost.id,
          frost.name,
        );
        rawDb.prepare(SUITE.Sql.InsertV26Counter).run(campaign.id, WorldStateStore.Settings.CounterKinds.Relationship, SUITE.One);

        rawDb.prepare(SUITE.Sql.InsertV26Round).run(SUITE.Ids.RoundOne, campaign.id, SUITE.TimestampEarly, SUITE.TimestampMidOne);
        rawDb.prepare(SUITE.Sql.InsertV26RoundChar).run(
          SUITE.Ids.RoundCharOne,
          SUITE.Ids.RoundOne,
          taryn.id,
          SUITE.TimestampEarly,
          SUITE.TimestampMidOne,
        );

        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryBaseline,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          sylphira.id,
          SUITE.Texts.BaselineBond,
          EntryState.Replaced,
          EntryAuthor.Operator,
          null,
          null,
          SUITE.Zero,
          SUITE.One,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryMidOne,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          sylphira.id,
          SUITE.Texts.MidOneText,
          EntryState.Replaced,
          EntryAuthor.Round,
          SUITE.Ids.RoundCharOne,
          SUITE.Ids.EntryBaseline,
          SUITE.Zero,
          SUITE.Two,
          SUITE.TimestampMidOne,
          SUITE.TimestampMidOne,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryMidTwo,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          sylphira.id,
          SUITE.Texts.MidTwoText,
          EntryState.Retired,
          EntryAuthor.Round,
          SUITE.Ids.RoundCharOne,
          SUITE.Ids.EntryMidOne,
          SUITE.Zero,
          SUITE.Three,
          SUITE.TimestampMidTwo,
          SUITE.TimestampMidTwo,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryCurrent,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          sylphira.id,
          SUITE.Texts.CurrentTemp,
          EntryState.Current,
          EntryAuthor.Round,
          SUITE.Ids.RoundCharOne,
          SUITE.Ids.EntryMidTwo,
          SUITE.One,
          SUITE.Four,
          SUITE.TimestampLate,
          SUITE.TimestampLate,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryAliasTarget,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.FrostAlias,
          null,
          SUITE.Texts.AliasRelText,
          EntryState.Current,
          EntryAuthor.Operator,
          null,
          null,
          SUITE.Zero,
          SUITE.One,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntrySubjectTarget,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          SUITE.Characters.SubjectMerchantName,
          null,
          SUITE.Texts.SubjectRelText,
          EntryState.Current,
          EntryAuthor.Round,
          SUITE.Ids.RoundCharOne,
          null,
          SUITE.Zero,
          SUITE.One,
          SUITE.TimestampMidOne,
          SUITE.TimestampMidOne,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryKeepWant,
          campaign.id,
          taryn.id,
          EntryKind.Want,
          null,
          null,
          SUITE.Texts.KeepWantText,
          EntryState.Current,
          EntryAuthor.Operator,
          null,
          null,
          SUITE.Zero,
          SUITE.One,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );

        rawDb.prepare(SUITE.Sql.InsertV26Proposal).run(
          SUITE.Ids.PropPendingRel,
          campaign.id,
          SUITE.Ids.RoundCharOne,
          taryn.id,
          ProposalAction.Replace,
          SUITE.Ids.EntryCurrent,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          SUITE.Texts.CurrentTemp,
          ProposalState.Pending,
          SUITE.TimestampLate,
          null,
        );
        rawDb.prepare(SUITE.Sql.InsertV26Proposal).run(
          SUITE.Ids.PropAcceptedRel,
          campaign.id,
          SUITE.Ids.RoundCharOne,
          taryn.id,
          ProposalAction.Add,
          SUITE.Ids.EntryMidOne,
          EntryKind.Relationship,
          SUITE.Characters.SylphiraOldName,
          SUITE.Texts.MidOneText,
          ProposalState.Accepted,
          SUITE.TimestampMidOne,
          SUITE.TimestampMidOne,
        );
        rawDb.prepare(SUITE.Sql.InsertV26Proposal).run(
          SUITE.Ids.PropDroppedRel,
          campaign.id,
          SUITE.Ids.RoundCharOne,
          taryn.id,
          ProposalAction.Retire,
          SUITE.Ids.EntryMidTwo,
          null,
          null,
          null,
          ProposalState.Dropped,
          SUITE.TimestampMidTwo,
          SUITE.TimestampMidTwo,
        );
        rawDb.prepare(SUITE.Sql.InsertV26Proposal).run(
          SUITE.Ids.PropKeepWant,
          campaign.id,
          SUITE.Ids.RoundCharOne,
          taryn.id,
          ProposalAction.Add,
          null,
          EntryKind.Want,
          null,
          SUITE.Texts.KeepWantText,
          ProposalState.Pending,
          SUITE.TimestampLate,
          null,
        );

        rawDb.prepare(SUITE.Sql.InsertV26Template).run(
          SUITE.Ids.TemplateOne,
          SUITE.Characters.TralliskaName,
          SUITE.Characters.TralliskaName,
          SUITE.Characters.TralliskaSlug,
          JSON.stringify([
            { kind: EntryKind.Relationship, about: SUITE.Characters.FrostName, text: SUITE.Texts.TemplateRelText },
            { kind: EntryKind.Want, text: SUITE.Texts.TemplateWantText },
          ]),
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.prepare(SUITE.Sql.InsertV26Draft).run(
          SUITE.Ids.DraftOne,
          SUITE.CampaignTitle,
          JSON.stringify({
            cast: [
              {
                name: SUITE.Characters.TralliskaName,
                lorebookEntries: [
                  { kind: EntryKind.Relationship, about: SUITE.Characters.FrostName, text: SUITE.Texts.DraftRelText },
                  { kind: EntryKind.Like, text: SUITE.Texts.DraftLikeText },
                ],
              },
            ],
          }),
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );

        rawDb.exec(SUITE.Sql.SetUserVersion26);
        rawDb.exec(SUITE.Sql.PragmaFkOn);
      } finally {
        rawDb.close();
      }

      const upgradedStore = new SqliteStore(dbPath);
      try {
        const migratedCampaign = upgradedStore.getCampaign(campaign.id);
        const untouchedEmptyCampaign = upgradedStore.getCampaign(emptyCampaign.id);
        assert.equal(migratedCampaign.relationshipsRestructuredAt, null);
        assert.notEqual(untouchedEmptyCampaign.relationshipsRestructuredAt, null);

        const relationships = upgradedStore.worldState.listRelationships(campaign.id, { pageSize: WorldStateStore.Settings.MaxPageSize }).relationships;
        assert.equal(relationships.length, SUITE.Three);

        const tarynToSylphira = upgradedStore.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          taryn.id,
          EntityRefKind.Character,
          sylphira.id,
        );
        assert.notEqual(tarynToSylphira, null);
        assert.equal(tarynToSylphira.id, SUITE.Ids.RelFlat);
        assert.equal(tarynToSylphira.code, SUITE.Ids.RelFlatCode);
        assert.equal(tarynToSylphira.bond, SUITE.Texts.BaselineBond);
        assert.equal(tarynToSylphira.temperature, SUITE.Texts.CurrentTemp);
        assert.equal(tarynToSylphira.needsReview, true);
        assert.equal(tarynToSylphira.pinned, true);
        assert.equal(tarynToSylphira.knowers.some((knower) => knower.knowerRef === frost.id), true);

        const milestoneSummaries = tarynToSylphira.milestones.map((milestone) => milestone.summary);
        assert.equal(milestoneSummaries.includes(SUITE.Texts.FlatStance), true);
        assert.equal(milestoneSummaries.includes(SUITE.Texts.MidOneText), true);
        assert.equal(milestoneSummaries.includes(SUITE.Texts.MidTwoText), true);
        for (const milestone of tarynToSylphira.milestones) {
          assert.equal(typeof milestone.updatedAt, SUITE.TypeofString);
          assert.ok(milestone.updatedAt.length > SUITE.Zero);
        }

        const tarynToFrost = upgradedStore.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          taryn.id,
          EntityRefKind.Character,
          frost.id,
        );
        assert.notEqual(tarynToFrost, null);
        assert.equal(tarynToFrost.bond, SUITE.Texts.AliasRelText);
        assert.equal(tarynToFrost.pinned, true);
        assert.equal(tarynToFrost.visibility, WorldStateVisibility.Hidden);

        const tarynToMerchant = upgradedStore.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          taryn.id,
          EntityRefKind.Subject,
          merchantSubject.subjectId,
        );
        assert.notEqual(tarynToMerchant, null);
        assert.equal(tarynToMerchant.bond, SUITE.Texts.SubjectRelText);
        assert.equal(tarynToMerchant.toLabel, SUITE.Characters.SubjectMerchantName);
      } finally {
        upgradedStore.close();
      }

      const inspectDb = new DatabaseSync(dbPath);
      try {
        assert.equal(inspectDb.prepare(SUITE.Sql.PragmaUserVersion).get().user_version, SUITE.LatestSchema);
        assert.deepEqual(inspectDb.prepare(SUITE.Sql.PragmaFkCheck).all(), []);

        const turnRows = inspectDb.prepare(SUITE.Sql.SelectTurnSnapshots).all(campaign.id);
        assert.ok(turnRows.length > SUITE.Zero);
        for (const turnRow of turnRows) {
          assert.equal(turnRow.world_state_before_json, null);
        }

        const proposals = inspectDb.prepare(SUITE.Sql.SelectProposalIds).all();
        assert.deepEqual(proposals.map((proposal) => proposal.id), [SUITE.Ids.PropKeepWant]);

        const remainingEntries = inspectDb.prepare(SUITE.Sql.SelectCardEntryKinds).all().map((row) => ({
          id: row.id,
          kind: row.kind,
        }));
        assert.deepEqual(remainingEntries, [{ id: SUITE.Ids.EntryKeepWant, kind: EntryKind.Want }]);

        const templateRow = inspectDb.prepare(SUITE.Sql.SelectTemplateById).get(SUITE.Ids.TemplateOne);
        const templateLore = JSON.parse(templateRow.lorebook_entries_json);
        const templatePresets = JSON.parse(templateRow.preset_relationships_json);
        assert.equal(templateLore.length, SUITE.One);
        assert.equal(templateLore[SUITE.Zero].kind, EntryKind.Want);
        assert.equal(templatePresets.length, SUITE.One);
        assert.equal(templatePresets[SUITE.Zero].toLabel, SUITE.Characters.FrostName);
        assert.equal(templatePresets[SUITE.Zero].bond, SUITE.Texts.TemplateRelText);

        const draftRow = inspectDb.prepare(SUITE.Sql.SelectDraftById).get(SUITE.Ids.DraftOne);
        const parsedDraft = JSON.parse(draftRow.draft_json);
        assert.equal(parsedDraft.cast[SUITE.Zero].lorebookEntries.length, SUITE.One);
        assert.equal(parsedDraft.cast[SUITE.Zero].presetRelationships.length, SUITE.One);
        assert.equal(parsedDraft.cast[SUITE.Zero].presetRelationships[SUITE.Zero].toLabel, SUITE.Characters.FrostName);
        assert.equal(parsedDraft.cast[SUITE.Zero].presetRelationships[SUITE.Zero].bond, SUITE.Texts.DraftRelText);

        const counters = inspectDb.prepare(SUITE.Sql.SelectCounters).all(campaign.id);
        const counterMap = new Map(counters.map((row) => [row.counter_kind, row.last_number]));
        assert.equal(counterMap.get(WorldStateStore.Settings.CounterKinds.RelationshipFacet), SUITE.Zero);
        assert.equal(counterMap.get(WorldStateStore.Settings.CounterKinds.RelationshipMilestone), SUITE.Three);

        assert.throws(() => {
          inspectDb.prepare(SUITE.Sql.InsertV27CheckRelCard).run(
            campaign.id,
            taryn.id,
            SUITE.TimestampLater,
            SUITE.TimestampLater,
          );
        });

        for (const relAction of [
          ProposalAction.RelRoot,
          ProposalAction.RelFacetAdd,
          ProposalAction.RelFacetUpdate,
          ProposalAction.RelFacetFade,
          ProposalAction.RelMilestone,
        ]) {
          inspectDb.prepare(SUITE.Sql.InsertV27RelProposal).run(
            `${SUITE.CheckProposalPrefix}${relAction}`,
            campaign.id,
            SUITE.Ids.RoundCharOne,
            taryn.id,
            relAction,
            SUITE.Characters.FrostName,
            SUITE.Texts.RelRootBond,
            JSON.stringify({ toKind: EntityRefKind.Character, toRef: frost.id, toLabel: frost.name }),
            SUITE.TimestampLater,
          );
        }

        const step27 = SchemaUpgrades.steps.find((step) => step.version === SUITE.SchemaV27);
        step27.apply(inspectDb);
        assert.deepEqual(inspectDb.prepare(SUITE.Sql.PragmaFkCheck).all(), []);
        inspectDb.exec(SUITE.Sql.SetUserVersion0);
      } finally {
        inspectDb.close();
      }

      const reopenedStore = new SqliteStore(dbPath);
      try {
        const afterReopen = reopenedStore.worldState.listRelationships(campaign.id, { pageSize: WorldStateStore.Settings.MaxPageSize }).relationships;
        assert.equal(afterReopen.length, SUITE.Three);
      } finally {
        reopenedStore.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rejects EntryKind.Relationship in createCardEntry with RangeError and rejects stance in upsertRelationship with TypeError', () => {
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });

      assert.throws(
        () => store.createCardEntry(campaign.id, taryn.id, {
          kind: EntryKind.Relationship,
          about: frost.name,
          text: SUITE.Texts.InvalidRelActionText,
        }),
        RangeError,
      );

      assert.throws(
        () => store.worldState.upsertRelationship(campaign.id, {
          fromKind: EntityRefKind.Character,
          fromRef: taryn.id,
          fromLabel: taryn.name,
          toKind: EntityRefKind.Character,
          toRef: frost.id,
          toLabel: frost.name,
          [SUITE.Texts.LegacyStanceKey]: SUITE.Texts.LegacyStanceValue,
        }),
        TypeError,
      );
    } finally {
      store.close();
    }
  });

  it('allocates RF1..RF11 and RM1..RM11 monotonically past 9 and reveals/conceals RF# and RM# cleanly', () => {
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const lysandra = store.createCharacter(campaign.id, { slug: SUITE.Characters.LysandraSlug, name: SUITE.Characters.LysandraName });

      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootBond,
        visibility: WorldStateVisibility.Hidden,
      });

      const facetCodes = [];
      const milestoneCodes = [];
      for (let count = SUITE.One; count <= SUITE.Eleven; count += SUITE.One) {
        const facet = store.worldState.createFacet(campaign.id, root.id, {
          kind: RelationshipFacetKind.Trusts,
          text: `${SUITE.Texts.FacetPrefix}${count}`,
          strength: RelationshipFacetStrength.Steady,
          visibility: WorldStateVisibility.Hidden,
        });
        facetCodes.push(facet.code);

        const milestone = store.worldState.createMilestone(campaign.id, root.id, {
          summary: `${SUITE.Texts.MilestonePrefix}${count}`,
          weight: RelationshipMilestoneWeight.Notable,
          visibility: WorldStateVisibility.Hidden,
        });
        milestoneCodes.push(milestone.code);
      }

      assert.equal(facetCodes[SUITE.Zero], SUITE.Codes.Rf1);
      assert.equal(facetCodes[SUITE.Eleven - SUITE.One], SUITE.Codes.Rf11);
      assert.equal(new Set(facetCodes).size, SUITE.Eleven);
      assert.equal(milestoneCodes[SUITE.Zero], SUITE.Codes.Rm1);
      assert.equal(milestoneCodes[SUITE.Eleven - SUITE.One], SUITE.Codes.Rm11);
      assert.equal(new Set(milestoneCodes).size, SUITE.Eleven);

      const revealResult = store.worldState.applyStructuredDeltas(campaign.id, {
        deltas: [
          { type: WorldStateStore.DeltaType.RelationReveal, code: SUITE.Codes.Rm1, public: true },
          { type: WorldStateStore.DeltaType.RelationReveal, code: SUITE.Codes.Rf1, public: true },
        ],
      });
      assert.equal(revealResult.appliedCount, SUITE.Two);
      assert.equal(store.worldState.getMilestone(campaign.id, SUITE.Codes.Rm1).visibility, WorldStateVisibility.Public);
      assert.equal(store.worldState.getFacet(campaign.id, SUITE.Codes.Rf1).visibility, WorldStateVisibility.Public);

      const concealResult = store.worldState.applyStructuredDeltas(campaign.id, {
        deltas: [
          { type: WorldStateStore.DeltaType.RelationConceal, code: SUITE.Codes.Rm1 },
          { type: WorldStateStore.DeltaType.RelationConceal, code: SUITE.Codes.Rf1 },
        ],
      });
      assert.equal(concealResult.appliedCount, SUITE.Two);
      assert.equal(store.worldState.getMilestone(campaign.id, SUITE.Codes.Rm1).visibility, WorldStateVisibility.Hidden);
      assert.equal(store.worldState.getFacet(campaign.id, SUITE.Codes.Rf1).visibility, WorldStateVisibility.Hidden);

      const lysandraKnower = {
        knowerKind: EntityRefKind.Character,
        knowerRef: lysandra.id,
        knowerLabel: lysandra.name,
      };
      assert.equal(store.worldState.addKnower(campaign.id, SUITE.Codes.Rf1, lysandraKnower), true);
      assert.equal(store.worldState.addKnower(campaign.id, SUITE.Codes.Rm1, lysandraKnower), true);
      assert.equal(store.worldState.getFacet(campaign.id, SUITE.Codes.Rf1).knowers.some((knower) => knower.knowerRef === lysandra.id), true);
      assert.equal(store.worldState.getMilestone(campaign.id, SUITE.Codes.Rm1).knowers.some((knower) => knower.knowerRef === lysandra.id), true);
    } finally {
      store.close();
    }
  });

  it('captures flat roots in snapshots, restores legacy pre-v27 stance snapshots, and syncs/cleans facet and milestone knowers', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const store = new SqliteStore(dbPath);
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const lysandra = store.createCharacter(campaign.id, { slug: SUITE.Characters.LysandraSlug, name: SUITE.Characters.LysandraName });

      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootBond,
        temperature: SUITE.Texts.RelRootTemp,
      });
      const facet = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Respects,
        text: SUITE.Texts.PresetFacetText,
        knowers: [{ knowerKind: EntityRefKind.Character, knowerRef: lysandra.id, knowerLabel: lysandra.name }],
      });
      const milestone = store.worldState.createMilestone(campaign.id, root.id, {
        summary: SUITE.Texts.MilestoneSummaryOne,
        weight: RelationshipMilestoneWeight.Core,
        facetId: facet.id,
        day: SUITE.DayThree,
        sceneNumber: SUITE.SceneOne,
        turnSeq: SUITE.TurnSeqTen,
        knowers: [{ knowerKind: EntityRefKind.Character, knowerRef: lysandra.id, knowerLabel: lysandra.name }],
      });

      const snapshot = store.worldState.captureSnapshot(campaign.id);
      assert.equal(snapshot.relationships.length, SUITE.One);
      assert.equal(Object.hasOwn(snapshot.relationships[SUITE.Zero], SUITE.FacetsKey), false);
      assert.equal(Object.hasOwn(snapshot.relationships[SUITE.Zero], SUITE.MilestonesKey), false);
      assert.equal(snapshot.relationshipFacets.length, SUITE.One);
      assert.equal(snapshot.relationshipMilestones.length, SUITE.One);

      store.worldState.syncEntityLabel(campaign.id, EntityRefKind.Character, lysandra.id, SUITE.Characters.LysandraRenamed);
      assert.equal(store.worldState.getFacet(campaign.id, facet.id).knowers[SUITE.Zero].knowerLabel, SUITE.Characters.LysandraRenamed);
      assert.equal(store.worldState.getMilestone(campaign.id, milestone.id).knowers[SUITE.Zero].knowerLabel, SUITE.Characters.LysandraRenamed);

      store.deleteCharacter(campaign.id, lysandra.id);
      assert.deepEqual(store.worldState.getFacet(campaign.id, facet.id).knowers, []);
      assert.deepEqual(store.worldState.getMilestone(campaign.id, milestone.id).knowers, []);

      const legacyPreV27Snapshot = {
        items: [],
        relationships: [
          {
            id: SUITE.Ids.RelLegacySnap,
            code: SUITE.Ids.RelFlatCode,
            fromKind: EntityRefKind.Character,
            fromRef: taryn.id,
            fromLabel: taryn.name,
            toKind: EntityRefKind.Character,
            toRef: frost.id,
            toLabel: frost.name,
            [SUITE.Texts.LegacyStanceKey]: SUITE.Texts.LegacyStanceValue,
            visibility: WorldStateVisibility.Public,
            pinned: false,
            sourceTurnId: null,
            knowers: [],
            createdAt: SUITE.TimestampEarly,
            updatedAt: SUITE.TimestampEarly,
          },
        ],
        pacts: [],
      };
      store.worldState.restoreSnapshot(campaign.id, legacyPreV27Snapshot);
      const restored = store.worldState.getRelationship(campaign.id, SUITE.Ids.RelLegacySnap);
      assert.notEqual(restored, null);
      assert.equal(restored.bond, SUITE.Texts.LegacyStanceValue);
      assert.equal(restored.temperature, SUITE.EmptyText);
      assert.deepEqual(restored.facets, []);
      assert.deepEqual(restored.milestones, []);

      store.close();
      const rawCheck = new DatabaseSync(dbPath);
      try {
        assert.deepEqual(rawCheck.prepare(SUITE.Sql.SelectFacetKnowers).all(facet.id), []);
        assert.deepEqual(rawCheck.prepare(SUITE.Sql.SelectMilestoneKnowers).all(milestone.id), []);
      } finally {
        rawCheck.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('seeds presetRelationships via alias in createCampaignFromWizard with zero relationship card_entries', () => {
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const created = store.createCampaignFromWizard({
        title: SUITE.CampaignTitle,
        campaignType: CampaignType.Ensemble,
        premise: SUITE.CampaignPremise,
        player: {
          slug: SUITE.Characters.FrostSlug,
          name: SUITE.Characters.FrostName,
          aliases: [SUITE.Characters.FrostAlias],
        },
        cast: [
          {
            slug: SUITE.Characters.TralliskaSlug,
            name: SUITE.Characters.TralliskaName,
            tier: CharacterTier.Main,
            presetRelationships: [
              {
                toLabel: SUITE.Characters.FrostAlias,
                bond: SUITE.Texts.PresetBond,
                temperature: SUITE.Texts.PresetTemp,
                facets: [
                  {
                    kind: RelationshipFacetKind.Respects,
                    text: SUITE.Texts.PresetFacetText,
                    strength: RelationshipFacetStrength.Deep,
                  },
                ],
                milestones: [
                  {
                    summary: SUITE.Texts.PresetMilestoneText,
                    weight: RelationshipMilestoneWeight.Core,
                  },
                ],
              },
            ],
            lorebookEntries: [
              { kind: EntryKind.Want, text: SUITE.Texts.KeepWantText },
            ],
          },
        ],
      });

      const frost = created.characters.find((character) => character.slug === SUITE.Characters.FrostSlug);
      const tralliska = created.characters.find((character) => character.slug === SUITE.Characters.TralliskaSlug);
      const seededRel = store.worldState.getRelationshipByPair(
        created.campaign.id,
        EntityRefKind.Character,
        tralliska.id,
        EntityRefKind.Character,
        frost.id,
      );
      assert.notEqual(seededRel, null);
      assert.equal(seededRel.bond, SUITE.Texts.PresetBond);
      assert.equal(seededRel.temperature, SUITE.Texts.PresetTemp);
      assert.equal(seededRel.pinned, true);
      assert.equal(seededRel.facets.length, SUITE.One);
      assert.equal(seededRel.facets[SUITE.Zero].kind, RelationshipFacetKind.Respects);
      assert.equal(seededRel.milestones.length, SUITE.One);
      assert.equal(seededRel.milestones[SUITE.Zero].weight, RelationshipMilestoneWeight.Core);

      const tralliskaEntries = store.listCardEntries(created.campaign.id, tralliska.id).items;
      assert.equal(tralliskaEntries.some((entry) => entry.kind === EntryKind.Relationship), false);
      assert.equal(tralliskaEntries.length, SUITE.One);
    } finally {
      store.close();
    }
  });

  it('applies all 5 rel_* brain proposals, supports independent bond/temperature editing, refuses pinned targets, clears snapshots, skips bad rows in acceptAll, and marks needs_review on turn edit', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const store = new SqliteStore(dbPath);
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const sylphira = store.createCharacter(campaign.id, { slug: SUITE.Characters.SylphiraSlug, name: SUITE.Characters.SylphiraName });

      const committed = commitSampleTurn(store, campaign, frost.id, taryn.id, taryn.name);

      const pinnedRoot = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: sylphira.id,
        toLabel: sylphira.name,
        bond: SUITE.Texts.PinnedBond,
        pinned: true,
      });
      const pinnedFacet = store.worldState.createFacet(campaign.id, pinnedRoot.id, {
        kind: RelationshipFacetKind.Protects,
        text: SUITE.Texts.PinnedFacetText,
        pinned: true,
      });

      const roundOne = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const roundCharOneId = roundOne.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(roundCharOneId);
      store.finishBrainRoundCharacter(roundCharOneId, {
        proposals: [
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: sylphira.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              relationshipId: pinnedRoot.id,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
          {
            action: ProposalAction.RelFacetUpdate,
            entryId: null,
            kind: null,
            aboutName: sylphira.name,
            field: null,
            text: SUITE.Texts.FacetUpdatedText,
            payload: {
              facetCode: pinnedFacet.code,
              text: SUITE.Texts.FacetUpdatedText,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(roundOne.round.id, RoundState.Done);

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(SUITE.Sql.UpdateTurnSnapshot).run(SUITE.SnapshotBeforeJson, campaign.id);
      } finally {
        rawDb.close();
      }

      const pendingOne = store.listPendingBrainProposals(campaign.id).items;
      assert.equal(pendingOne.length, SUITE.Three);
      const rootCreateProp = pendingOne.find((prop) => prop.action === ProposalAction.RelRoot && prop.aboutName === frost.name);
      const pinnedRootProp = pendingOne.find((prop) => prop.action === ProposalAction.RelRoot && prop.aboutName === sylphira.name);
      const pinnedFacetProp = pendingOne.find((prop) => prop.action === ProposalAction.RelFacetUpdate);
      assert.equal(rootCreateProp.refusal, null);
      assert.notEqual(pinnedRootProp.refusal, null);
      assert.notEqual(pinnedFacetProp.refusal, null);
      assert.equal(pinnedFacetProp.currentText, SUITE.Texts.PinnedFacetText);

      const acceptedRoot = store.acceptBrainProposal(campaign.id, rootCreateProp.id, {
        bond: SUITE.Texts.RelRootEditedBond,
        temperature: SUITE.Texts.RelRootEditedTemp,
      });
      assert.equal(acceptedRoot.proposal.state, ProposalState.Accepted);
      assert.equal(acceptedRoot.entry, null);
      assert.notEqual(acceptedRoot.relationship, null);
      assert.equal(acceptedRoot.relationship.bond, SUITE.Texts.RelRootEditedBond);
      assert.equal(acceptedRoot.relationship.temperature, SUITE.Texts.RelRootEditedTemp);

      assert.throws(() => store.acceptBrainProposal(campaign.id, pinnedRootProp.id), ConflictError);
      assert.throws(() => store.acceptBrainProposal(campaign.id, pinnedFacetProp.id), ConflictError);

      const checkSnapDb = new DatabaseSync(dbPath);
      try {
        const snapRows = checkSnapDb.prepare(SUITE.Sql.SelectTurnSnapshots).all(campaign.id);
        for (const snapRow of snapRows) {
          assert.equal(snapRow.world_state_before_json, null);
        }
      } finally {
        checkSnapDb.close();
      }

      const targetRelId = acceptedRoot.relationship.id;
      const roundTwo = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const roundCharTwoId = roundTwo.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(roundCharTwoId);
      store.finishBrainRoundCharacter(roundCharTwoId, {
        proposals: [
          {
            action: ProposalAction.RelFacetAdd,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.PresetFacetText,
            payload: {
              relationshipId: targetRelId,
              facetKind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.Texts.PresetFacetText,
            },
          },
          {
            action: ProposalAction.RelMilestone,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.MilestoneSummaryOne,
            payload: {
              relationshipId: targetRelId,
              weight: RelationshipMilestoneWeight.Core,
              summary: SUITE.Texts.MilestoneSummaryOne,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.BadProposalBond,
            payload: {
              relationshipId: targetRelId,
              bond: SUITE.Texts.BadProposalBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
          {
            action: ProposalAction.Add,
            entryId: null,
            kind: EntryKind.Want,
            aboutName: null,
            field: null,
            text: SUITE.Texts.WantProposalText,
            payload: null,
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(roundTwo.round.id, RoundState.Done);

      const resetSnapDb = new DatabaseSync(dbPath);
      try {
        resetSnapDb.prepare(SUITE.Sql.UpdateTurnSnapshot).run(SUITE.SnapshotBeforeJson, campaign.id);
      } finally {
        resetSnapDb.close();
      }

      const pendingTwo = store.listPendingBrainProposals(campaign.id).items.filter(
        (prop) => prop.id !== pinnedRootProp.id && prop.id !== pinnedFacetProp.id,
      );
      const acceptAllResult = store.acceptAllBrainProposals(campaign.id, {
        proposalIds: pendingTwo.map((prop) => prop.id),
      });
      assert.equal(acceptAllResult.accepted, SUITE.Three);
      assert.equal(acceptAllResult.skipped, SUITE.One);

      const relAfterBatch = store.worldState.getRelationship(campaign.id, targetRelId);
      assert.equal(relAfterBatch.facets.length, SUITE.One);
      assert.equal(relAfterBatch.milestones.length, SUITE.One);
      const createdFacet = relAfterBatch.facets[SUITE.Zero];
      const createdMilestone = relAfterBatch.milestones[SUITE.Zero];

      const roundThree = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const roundCharThreeId = roundThree.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(roundCharThreeId);
      store.finishBrainRoundCharacter(roundCharThreeId, {
        proposals: [
          {
            action: ProposalAction.RelFacetUpdate,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.FacetUpdatedText,
            payload: {
              facetCode: createdFacet.code,
              strength: RelationshipFacetStrength.Deep,
              text: SUITE.Texts.FacetUpdatedText,
            },
          },
          {
            action: ProposalAction.RelFacetFade,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: null,
            payload: {
              facetCode: createdFacet.code,
            },
          },
          {
            action: ProposalAction.RelFacetFade,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: null,
            payload: {
              facetCode: SUITE.Texts.UnknownFacetCode,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(roundThree.round.id, RoundState.Done);

      const pendingThree = store.listPendingBrainProposals(campaign.id).items;
      const updateProp = pendingThree.find((prop) => prop.action === ProposalAction.RelFacetUpdate && prop.id !== pinnedFacetProp.id);
      const fadeProp = pendingThree.find((prop) => prop.action === ProposalAction.RelFacetFade && prop.payload.facetCode === createdFacet.code);
      const missingFadeProp = pendingThree.find((prop) => prop.action === ProposalAction.RelFacetFade && prop.payload.facetCode === SUITE.Texts.UnknownFacetCode);
      assert.equal(updateProp.currentText, SUITE.Texts.PresetFacetText);
      assert.notEqual(missingFadeProp.refusal, null);

      store.acceptBrainProposal(campaign.id, updateProp.id);
      const updatedFacet = store.worldState.getFacet(campaign.id, createdFacet.id);
      assert.equal(updatedFacet.text, SUITE.Texts.FacetUpdatedText);
      assert.equal(updatedFacet.strength, RelationshipFacetStrength.Deep);

      store.acceptBrainProposal(campaign.id, fadeProp.id);
      const fadedFacet = store.worldState.getFacet(campaign.id, createdFacet.id);
      assert.equal(fadedFacet.status, RelationshipFacetStatus.Faded);

      store.reportChangedTurns(campaign.id, {
        turns: [{ seq: committed.assistantTurn.seq, witnessIds: [frost.id, taryn.id] }],
        removed: false,
      });

      const verifyReviewDb = new DatabaseSync(dbPath);
      try {
        assert.equal(verifyReviewDb.prepare(SUITE.Sql.SelectRelNeedsReview).get(targetRelId).needs_review, SUITE.One);
        assert.equal(verifyReviewDb.prepare(SUITE.Sql.SelectFacetNeedsReview).get(createdFacet.id).needs_review, SUITE.One);
        assert.equal(verifyReviewDb.prepare(SUITE.Sql.SelectMilestoneNeedsReview).get(createdMilestone.id).needs_review, SUITE.One);
      } finally {
        verifyReviewDb.close();
      }
      store.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('Fix Round 1 H1: allows pending sibling rel_root in listPendingBrainProposals, refuses out-of-order single accept, and orders acceptAllBrainProposals root-first', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const store = new SqliteStore(dbPath);
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      commitSampleTurn(store, campaign, frost.id, taryn.id, taryn.name);

      const round = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const roundCharId = round.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(roundCharId);
      store.finishBrainRoundCharacter(roundCharId, {
        proposals: [
          {
            action: ProposalAction.RelFacetAdd,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.PresetFacetText,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              facetKind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.Texts.PresetFacetText,
            },
          },
          {
            action: ProposalAction.RelMilestone,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.MilestoneSummaryOne,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              weight: RelationshipMilestoneWeight.Core,
              summary: SUITE.Texts.MilestoneSummaryOne,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(round.round.id, RoundState.Done);

      const initialPending = store.listPendingBrainProposals(campaign.id).items;
      assert.equal(initialPending.length, SUITE.Three);
      for (const proposal of initialPending) {
        assert.equal(proposal.refusal, null);
      }

      const facetProp = initialPending.find((prop) => prop.action === ProposalAction.RelFacetAdd);
      const milestoneProp = initialPending.find((prop) => prop.action === ProposalAction.RelMilestone);
      const rootProp = initialPending.find((prop) => prop.action === ProposalAction.RelRoot);

      assert.throws(
        () => store.acceptBrainProposal(campaign.id, facetProp.id),
        (error) => error instanceof ConflictError && error.message === SqliteStore.Settings.BrainMessages.RelationshipMissing,
      );

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(SUITE.Sql.UpdateProposalId).run(SUITE.Ids.PropOrderedFacet, facetProp.id);
        rawDb.prepare(SUITE.Sql.UpdateProposalId).run(SUITE.Ids.PropOrderedMilestone, milestoneProp.id);
        rawDb.prepare(SUITE.Sql.UpdateProposalId).run(SUITE.Ids.PropOrderedRoot, rootProp.id);
      } finally {
        rawDb.close();
      }

      const acceptAllResult = store.acceptAllBrainProposals(campaign.id, {
        proposalIds: [SUITE.Ids.PropOrderedFacet, SUITE.Ids.PropOrderedMilestone, SUITE.Ids.PropOrderedRoot],
      });
      assert.equal(acceptAllResult.accepted, SUITE.Three);
      assert.equal(acceptAllResult.skipped, SUITE.Zero);

      const createdRel = store.worldState.getRelationshipByPair(
        campaign.id,
        EntityRefKind.Character,
        taryn.id,
        EntityRefKind.Character,
        frost.id,
      );
      assert.notEqual(createdRel, null);
      assert.equal(createdRel.bond, SUITE.Texts.RelRootBond);
      assert.equal(createdRel.facets.length, SUITE.One);
      assert.equal(createdRel.milestones.length, SUITE.One);
      store.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('Fix Round 1 H2: preserves 550-char displaced v26 stance in milestone summary and restores cleanly from snapshot', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaign = seedStore.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = seedStore.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = seedStore.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      seedStore.close();

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(SUITE.Sql.PragmaFkOff);
        rawDb.exec(SUITE.Sql.DropV27Tables);
        rawDb.prepare(SUITE.Sql.InsertV26Rel).run(
          SUITE.Ids.RelFlat,
          campaign.id,
          SUITE.Ids.RelFlatCode,
          EntityRefKind.Character,
          taryn.id,
          taryn.name,
          EntityRefKind.Character,
          frost.id,
          frost.name,
          SUITE.Texts.LongStance550,
          WorldStateVisibility.Public,
          SUITE.Zero,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.prepare(SUITE.Sql.InsertV26CardEntry).run(
          SUITE.Ids.EntryBaseline,
          campaign.id,
          taryn.id,
          EntryKind.Relationship,
          frost.name,
          frost.id,
          SUITE.Texts.BaselineBond,
          EntryState.Current,
          EntryAuthor.Operator,
          null,
          null,
          SUITE.Zero,
          SUITE.One,
          SUITE.TimestampEarly,
          SUITE.TimestampEarly,
        );
        rawDb.exec(SUITE.Sql.SetUserVersion26);
        rawDb.exec(SUITE.Sql.PragmaFkOn);
      } finally {
        rawDb.close();
      }

      const upgradedStore = new SqliteStore(dbPath);
      try {
        const rel = upgradedStore.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          taryn.id,
          EntityRefKind.Character,
          frost.id,
        );
        assert.notEqual(rel, null);
        assert.equal(rel.bond, SUITE.Texts.BaselineBond);
        assert.equal(rel.milestones.some((milestone) => milestone.summary === SUITE.Texts.LongStance550), true);

        const snapshot = upgradedStore.worldState.captureSnapshot(campaign.id);
        upgradedStore.worldState.restoreSnapshot(campaign.id, snapshot);
        const restored = upgradedStore.worldState.getRelationship(campaign.id, rel.id);
        assert.equal(restored.milestones.some((milestone) => milestone.summary === SUITE.Texts.LongStance550), true);
      } finally {
        upgradedStore.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('Fix Round 1 M1 & M2: names relationshipsRestructuredAt on validation error and preserves needsReview on partial updates unless explicitly cleared', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const store = new SqliteStore(dbPath);
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });

      assert.throws(
        () => store.setCampaignRelationshipsRestructuredAt(campaign.id, SUITE.Texts.BlankTimestamp),
        (error) => error instanceof RangeError && error.message.includes(SUITE.Texts.RestructuredAtFieldName),
      );

      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootBond,
        visibility: WorldStateVisibility.Hidden,
      });
      const facet = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Trusts,
        text: SUITE.Texts.PresetFacetText,
        visibility: WorldStateVisibility.Hidden,
      });
      const milestone = store.worldState.createMilestone(campaign.id, root.id, {
        summary: SUITE.Texts.MilestoneSummaryOne,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Hidden,
      });

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(SUITE.Sql.MarkRelNeedsReview).run(root.id);
        rawDb.prepare(SUITE.Sql.MarkFacetNeedsReview).run(facet.id);
        rawDb.prepare(SUITE.Sql.MarkMilestoneNeedsReview).run(milestone.id);
      } finally {
        rawDb.close();
      }

      const relPartial = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootEditedBond,
      });
      assert.equal(relPartial.needsReview, true);

      const facetPartial = store.worldState.updateFacet(campaign.id, facet.id, {
        visibility: WorldStateVisibility.Public,
      });
      assert.equal(facetPartial.needsReview, true);

      const facetFaded = store.worldState.fadeFacet(campaign.id, facet.id);
      assert.equal(facetFaded.needsReview, true);

      const milestonePartial = store.worldState.updateMilestone(campaign.id, milestone.id, {
        visibility: WorldStateVisibility.Public,
      });
      assert.equal(milestonePartial.needsReview, true);

      const relCleared = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootEditedBond,
        needsReview: false,
      });
      assert.equal(relCleared.needsReview, false);

      const facetCleared = store.worldState.updateFacet(campaign.id, facet.id, {
        needsReview: false,
      });
      assert.equal(facetCleared.needsReview, false);

      const milestoneCleared = store.worldState.updateMilestone(campaign.id, milestone.id, {
        needsReview: false,
      });
      assert.equal(milestoneCleared.needsReview, false);

      store.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('Fix Round 1 M3: rejects malformed presetRelationships and legacy relationship lorebook entries with explicit TypeError/RangeError', () => {
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      assert.throws(
        () => CharacterTemplate.validateInput({
          role: CharacterTemplateRole.Cast,
          label: SUITE.Characters.TralliskaName,
          name: SUITE.Characters.TralliskaName,
          presetRelationships: [SUITE.Texts.NotAnObjectValue],
        }),
        TypeError,
      );
      assert.throws(
        () => CharacterTemplate.validateInput({
          role: CharacterTemplateRole.Cast,
          label: SUITE.Characters.TralliskaName,
          name: SUITE.Characters.TralliskaName,
          presetRelationships: [
            {
              toLabel: SUITE.Characters.FrostName,
              bond: SUITE.Texts.PresetBond,
              [SUITE.Texts.UnknownPresetKey]: true,
            },
          ],
        }),
        TypeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          title: SUITE.CampaignTitle,
          campaignType: CampaignType.Ensemble,
          player: { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName },
          cast: [
            {
              slug: SUITE.Characters.TralliskaSlug,
              name: SUITE.Characters.TralliskaName,
              presetRelationships: [
                {
                  toLabel: SUITE.Characters.FrostName,
                  bond: SUITE.Texts.PresetBond,
                  [SUITE.Texts.MisspelledVisibilityKey]: WorldStateVisibility.Public,
                },
              ],
            },
          ],
        }),
        TypeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          title: SUITE.CampaignTitle,
          campaignType: CampaignType.Ensemble,
          player: { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName },
          cast: [
            {
              slug: SUITE.Characters.TralliskaSlug,
              name: SUITE.Characters.TralliskaName,
              presetRelationships: [
                {
                  toLabel: SUITE.Characters.FrostName,
                  bond: SUITE.Texts.PresetBond,
                  facets: SUITE.Texts.NotAnObjectValue,
                },
              ],
            },
          ],
        }),
        TypeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          title: SUITE.CampaignTitle,
          campaignType: CampaignType.Ensemble,
          player: { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName },
          cast: [
            {
              slug: SUITE.Characters.TralliskaSlug,
              name: SUITE.Characters.TralliskaName,
              lorebookEntries: [
                {
                  kind: EntryKind.Relationship,
                  about: SUITE.EmptyText,
                  text: SUITE.Texts.LegacyFriendText,
                },
              ],
            },
          ],
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('Fix Round 1 M4: clears turn snapshots on deleteCharacter and nulls deleted roundCharacterId during restoreSnapshot', () => {
    const { tempDir, dbPath } = createTempDbPath();
    try {
      const store = new SqliteStore(dbPath);
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const morwen = store.createCharacter(campaign.id, { slug: SUITE.Characters.MorwenSlug, name: SUITE.Characters.MorwenName });

      commitSampleTurn(store, campaign, frost.id, taryn.id, taryn.name);

      const round = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: morwen.id, fromSeq: SUITE.One, draft: true }],
      });
      const morwenRoundCharId = round.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(morwenRoundCharId);
      store.finishBrainRoundCharacter(morwenRoundCharId, {
        proposals: [
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
        autoApply: true,
      });
      store.endBrainRound(round.round.id, RoundState.Done);

      const snapshotBeforeDelete = store.worldState.captureSnapshot(campaign.id);
      const seedSnapDb = new DatabaseSync(dbPath);
      try {
        seedSnapDb.prepare(SUITE.Sql.UpdateTurnSnapshot).run(JSON.stringify(snapshotBeforeDelete), campaign.id);
      } finally {
        seedSnapDb.close();
      }

      store.deleteCharacter(campaign.id, morwen.id);

      const checkSnapDb = new DatabaseSync(dbPath);
      try {
        const snapRows = checkSnapDb.prepare(SUITE.Sql.SelectTurnSnapshots).all(campaign.id);
        assert.ok(snapRows.length > SUITE.Zero);
        for (const snapRow of snapRows) {
          assert.equal(snapRow.world_state_before_json, null);
        }
      } finally {
        checkSnapDb.close();
      }

      const root = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: SUITE.Texts.RelRootBond,
      });
      const facet = store.worldState.createFacet(campaign.id, root.id, {
        kind: RelationshipFacetKind.Trusts,
        text: SUITE.Texts.PresetFacetText,
      });
      const milestone = store.worldState.createMilestone(campaign.id, root.id, {
        summary: SUITE.Texts.MilestoneSummaryOne,
        weight: RelationshipMilestoneWeight.Core,
      });
      const liveSnapshot = store.worldState.captureSnapshot(campaign.id);
      const staleSnapshot = {
        ...liveSnapshot,
        relationships: liveSnapshot.relationships.map((item) => ({
          ...item,
          roundCharacterId: SUITE.Ids.DeletedRoundCharId,
        })),
        relationshipFacets: liveSnapshot.relationshipFacets.map((item) => ({
          ...item,
          roundCharacterId: SUITE.Ids.DeletedRoundCharId,
        })),
        relationshipMilestones: liveSnapshot.relationshipMilestones.map((item) => ({
          ...item,
          roundCharacterId: SUITE.Ids.DeletedRoundCharId,
        })),
      };

      store.worldState.restoreSnapshot(campaign.id, staleSnapshot);
      assert.equal(store.worldState.getRelationship(campaign.id, root.id).roundCharacterId, null);
      assert.equal(store.worldState.getFacet(campaign.id, facet.id).roundCharacterId, null);
      assert.equal(store.worldState.getMilestone(campaign.id, milestone.id).roundCharacterId, null);
      store.close();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('Fix Round 2: orders autoApply proposals root-first, rejects symbol keys on preset DTOs, allows child proposal without toLabel beside sibling root, and throws TypeError on non-string legacy about', () => {
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const sylphira = store.createCharacter(campaign.id, { slug: SUITE.Characters.SylphiraSlug, name: SUITE.Characters.SylphiraName });

      const autoRound = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const autoRowId = autoRound.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(autoRowId);
      store.finishBrainRoundCharacter(autoRowId, {
        proposals: [
          {
            action: ProposalAction.RelFacetAdd,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.PresetFacetText,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              facetKind: RelationshipFacetKind.Trusts,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.Texts.PresetFacetText,
            },
          },
          {
            action: ProposalAction.RelMilestone,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.MilestoneSummaryOne,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              weight: RelationshipMilestoneWeight.Core,
              summary: SUITE.Texts.MilestoneSummaryOne,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
        autoApply: true,
      });
      store.endBrainRound(autoRound.round.id, RoundState.Done);

      const autoRel = store.worldState.getRelationshipByPair(
        campaign.id,
        EntityRefKind.Character,
        taryn.id,
        EntityRefKind.Character,
        frost.id,
      );
      assert.notEqual(autoRel, null);
      assert.equal(autoRel.bond, SUITE.Texts.RelRootBond);
      assert.equal(autoRel.facets.length, SUITE.One);
      assert.equal(autoRel.milestones.length, SUITE.One);

      const pendingRound = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: SUITE.Two,
        characters: [{ characterId: taryn.id, fromSeq: SUITE.One, draft: false }],
      });
      const pendingRowId = pendingRound.rows[SUITE.Zero].id;
      store.startBrainRoundCharacter(pendingRowId);
      store.finishBrainRoundCharacter(pendingRowId, {
        proposals: [
          {
            action: ProposalAction.RelFacetAdd,
            entryId: null,
            kind: null,
            aboutName: sylphira.name,
            field: null,
            text: SUITE.Texts.PresetFacetText,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: sylphira.id,
              facetKind: RelationshipFacetKind.Respects,
              strength: RelationshipFacetStrength.Steady,
              text: SUITE.Texts.PresetFacetText,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: sylphira.name,
            field: null,
            text: SUITE.Texts.RelRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: sylphira.id,
              toLabel: sylphira.name,
              bond: SUITE.Texts.RelRootBond,
              temperature: SUITE.Texts.RelRootTemp,
            },
          },
        ],
        readFromSeq: SUITE.One,
        readToSeq: SUITE.Two,
        readTurns: SUITE.Two,
        summarisedTurns: SUITE.Zero,
        skippedTurns: SUITE.Zero,
        droppedTags: SUITE.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(pendingRound.round.id, RoundState.Done);

      const pendingNoToLabel = store.listPendingBrainProposals(campaign.id).items;
      const childWithoutToLabel = pendingNoToLabel.find((prop) => prop.action === ProposalAction.RelFacetAdd);
      assert.notEqual(childWithoutToLabel, undefined);
      assert.equal(childWithoutToLabel.refusal, null);

      assert.throws(
        () => CharacterTemplate.validatePresetRelationships([
          {
            toLabel: SUITE.Characters.FrostName,
            bond: SUITE.Texts.PresetBond,
            [SUITE.Texts.ExtraSymbol]: true,
          },
        ]),
        TypeError,
      );
      assert.throws(
        () => CharacterTemplate.validatePresetRelationships([
          {
            toLabel: SUITE.Characters.FrostName,
            bond: SUITE.Texts.PresetBond,
            facets: [
              {
                kind: RelationshipFacetKind.Trusts,
                text: SUITE.Texts.PresetFacetText,
                [SUITE.Texts.ExtraSymbol]: true,
              },
            ],
          },
        ]),
        TypeError,
      );
      assert.throws(
        () => CharacterTemplate.validatePresetRelationships([
          {
            toLabel: SUITE.Characters.FrostName,
            bond: SUITE.Texts.PresetBond,
            milestones: [
              {
                summary: SUITE.Texts.MilestoneSummaryOne,
                [SUITE.Texts.ExtraSymbol]: true,
              },
            ],
          },
        ]),
        TypeError,
      );

      assert.throws(
        () => CharacterTemplate.validateInput({
          role: CharacterTemplateRole.Cast,
          label: SUITE.Characters.TralliskaName,
          name: SUITE.Characters.TralliskaName,
          lorebookEntries: [
            {
              kind: EntryKind.Relationship,
              about: SUITE.Texts.NonStringAbout,
              text: SUITE.Texts.LegacyFriendText,
            },
          ],
        }),
        TypeError,
      );
    } finally {
      store.close();
    }
  });

  it('Task 2: seeds Tralliska -> Frost preset relationship with alias resolution, off-cast fallback, template round-trip, and strict TypeError key checks', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Four: 4,
      DayOne: 1,
      SceneOne: 1,
      TurnSeqZero: 0,
      CampaignOneTitle: 'Finally Unsealed First Run',
      CampaignTwoTitle: 'Finally Unsealed Second Run',
      PremiseText: 'Winter seals fail across the northern march.',
      PlayerSlug: 'frost-stormcrown',
      PlayerName: 'Frost Stormcrown',
      PlayerAliasFrost: 'Frost',
      TralliskaSlug: 'tralliska-the-gray',
      TralliskaName: 'Tralliska the Gray',
      OffCastTargetName: 'Lord Veymar',
      OffCastExpectedSlug: 'lord-veymar',
      TralliskaBond: 'Former lovers who chose to remain sworn brother and sister.',
      TralliskaTemp: 'Wary tenderness after reuniting at the hearth.',
      FacetLovesText: 'Still loves Frost with fierce unspoken devotion.',
      FacetTrustsText: 'Trusts Frost with her true name and her back.',
      CoreMilestoneText: 'Frost broke the binding ward to save Tralliska from exile.',
      OffCastBond: 'Owes Lord Veymar a blood-debt from the border war.',
      SavedTemplateLabel: 'Tralliska Preset Snapshot',
      UnknownPresetField: 'bogusPresetField',
      UnknownFacetField: 'bogusFacetField',
      UnknownMilestoneField: 'bogusMilestoneField',
      PunctuationTarget: '---',
      UnicodeCampaignTitle: 'Unicode Off-Cast Presets',
      KoreanTargetOne: '서준',
      KoreanTargetTwo: '민호',
      KoreanBondOne: 'Old friend from the southern market.',
      KoreanBondTwo: 'Rival courier along the river road.',
      DevanagariTargetOne: 'राम',
      DevanagariTargetTwo: 'रीम',
      DevanagariBondOne: 'Trusted guide from the mountain pass.',
      DevanagariBondTwo: 'Wary trader from the eastern bazaar.',
    });

    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        {
          toLabel: suite.PlayerAliasFrost,
          bond: suite.TralliskaBond,
          [suite.UnknownPresetField]: true,
        },
      ]),
      TypeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        {
          toLabel: suite.PlayerAliasFrost,
          bond: suite.TralliskaBond,
          facets: [
            {
              kind: RelationshipFacetKind.Loves,
              text: suite.FacetLovesText,
              [suite.UnknownFacetField]: true,
            },
          ],
        },
      ]),
      TypeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        {
          toLabel: suite.PlayerAliasFrost,
          bond: suite.TralliskaBond,
          milestones: [
            {
              summary: suite.CoreMilestoneText,
              [suite.UnknownMilestoneField]: true,
            },
          ],
        },
      ]),
      TypeError,
    );

    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const createdFirst = store.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: suite.CampaignOneTitle,
        premise: suite.PremiseText,
        player: {
          slug: suite.PlayerSlug,
          name: suite.PlayerName,
          aliases: [suite.PlayerAliasFrost],
        },
        cast: [
          {
            slug: suite.TralliskaSlug,
            name: suite.TralliskaName,
            tier: CharacterTier.Main,
            present: true,
            presetRelationships: [
              {
                toLabel: suite.PlayerAliasFrost,
                bond: suite.TralliskaBond,
                temperature: suite.TralliskaTemp,
                visibility: WorldStateVisibility.Hidden,
                pinned: true,
                facets: [
                  {
                    kind: RelationshipFacetKind.Loves,
                    text: suite.FacetLovesText,
                    strength: RelationshipFacetStrength.Deep,
                    visibility: WorldStateVisibility.Hidden,
                    pinned: true,
                  },
                  {
                    kind: RelationshipFacetKind.Trusts,
                    text: suite.FacetTrustsText,
                    strength: RelationshipFacetStrength.Deep,
                    visibility: WorldStateVisibility.Hidden,
                    pinned: true,
                  },
                ],
                milestones: [
                  {
                    summary: suite.CoreMilestoneText,
                    weight: RelationshipMilestoneWeight.Core,
                    day: suite.DayOne,
                    sceneNumber: suite.SceneOne,
                    turnSeq: suite.TurnSeqZero,
                    visibility: WorldStateVisibility.Hidden,
                    pinned: true,
                  },
                ],
              },
              {
                toLabel: suite.OffCastTargetName,
                bond: suite.OffCastBond,
              },
            ],
          },
        ],
      });

      const frostFirst = createdFirst.characters.find((character) => character.slug === suite.PlayerSlug);
      const tralliskaFirst = createdFirst.characters.find((character) => character.slug === suite.TralliskaSlug);
      const firstRels = store.worldState.listRelationships(createdFirst.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliskaFirst.id,
      }).relationships;
      assert.equal(firstRels.length, suite.Two);

      const frostRel = firstRels.find((rel) => rel.toRef === frostFirst.id);
      assert.notEqual(frostRel, undefined);
      assert.equal(frostRel.toKind, EntityRefKind.Character);
      assert.equal(frostRel.toLabel, suite.PlayerName);
      assert.equal(frostRel.bond, suite.TralliskaBond);
      assert.equal(frostRel.temperature, suite.TralliskaTemp);
      assert.equal(frostRel.visibility, WorldStateVisibility.Hidden);
      assert.equal(frostRel.pinned, true);
      assert.equal(frostRel.knowers.length, suite.One);
      assert.equal(frostRel.knowers[suite.Zero].knowerRef, tralliskaFirst.id);
      assert.equal(frostRel.facets.length, suite.Two);
      assert.equal(frostRel.facets[suite.Zero].kind, RelationshipFacetKind.Loves);
      assert.equal(frostRel.facets[suite.Zero].strength, RelationshipFacetStrength.Deep);
      assert.equal(frostRel.facets[suite.Zero].visibility, WorldStateVisibility.Hidden);
      assert.equal(frostRel.facets[suite.Zero].pinned, true);
      assert.equal(frostRel.facets[suite.One].kind, RelationshipFacetKind.Trusts);
      assert.equal(frostRel.facets[suite.One].strength, RelationshipFacetStrength.Deep);
      assert.equal(frostRel.facets[suite.One].pinned, true);
      assert.equal(frostRel.milestones.length, suite.One);
      assert.equal(frostRel.milestones[suite.Zero].summary, suite.CoreMilestoneText);
      assert.equal(frostRel.milestones[suite.Zero].weight, RelationshipMilestoneWeight.Core);
      assert.equal(frostRel.milestones[suite.Zero].pinned, true);

      const offCastRel = firstRels.find((rel) => rel.toKind === EntityRefKind.Subject);
      assert.notEqual(offCastRel, undefined);
      assert.equal(offCastRel.toRef, suite.OffCastExpectedSlug);
      assert.equal(offCastRel.toLabel, suite.OffCastTargetName);
      assert.equal(offCastRel.bond, suite.OffCastBond);
      assert.equal(offCastRel.visibility, WorldStateVisibility.Hidden);
      assert.equal(offCastRel.pinned, true);

      const legacyCardEntries = store.listCardEntries(createdFirst.campaign.id, tralliskaFirst.id, {});
      assert.equal(
        legacyCardEntries.items.some((entry) => entry.kind === EntryKind.Relationship),
        false,
      );

      const exportedTemplate = store.saveCharacterTemplateFromCampaign(
        createdFirst.campaign.id,
        tralliskaFirst.id,
        { label: suite.SavedTemplateLabel },
      );
      assert.equal(exportedTemplate.presetRelationships.length, suite.Two);

      const createdSecond = store.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: suite.CampaignTwoTitle,
        premise: suite.PremiseText,
        player: {
          slug: suite.PlayerSlug,
          name: suite.PlayerName,
          aliases: [suite.PlayerAliasFrost],
        },
        cast: [
          {
            slug: exportedTemplate.slug,
            name: exportedTemplate.name,
            tier: exportedTemplate.tier,
            present: true,
            sourceTemplateId: exportedTemplate.id,
            presetRelationships: exportedTemplate.presetRelationships,
          },
        ],
      });

      const frostSecond = createdSecond.characters.find((character) => character.slug === suite.PlayerSlug);
      const tralliskaSecond = createdSecond.characters.find((character) => character.slug === suite.TralliskaSlug);
      const secondRels = store.worldState.listRelationships(createdSecond.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliskaSecond.id,
      }).relationships;
      assert.equal(secondRels.length, suite.Two);
      const roundTrippedFrost = secondRels.find((rel) => rel.toRef === frostSecond.id);
      assert.notEqual(roundTrippedFrost, undefined);
      assert.equal(roundTrippedFrost.bond, suite.TralliskaBond);
      assert.equal(roundTrippedFrost.temperature, suite.TralliskaTemp);
      assert.equal(roundTrippedFrost.facets.length, suite.Two);
      assert.equal(roundTrippedFrost.milestones.length, suite.One);
      assert.equal(roundTrippedFrost.milestones[suite.Zero].summary, suite.CoreMilestoneText);

      const campaignsBeforeDuplicate = store.listCampaigns().total;
      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Ensemble,
          title: suite.CampaignTwoTitle,
          premise: suite.PremiseText,
          player: {
            slug: suite.PlayerSlug,
            name: suite.PlayerName,
            aliases: [suite.PlayerAliasFrost],
          },
          cast: [
            {
              slug: suite.TralliskaSlug,
              name: suite.TralliskaName,
              tier: CharacterTier.Main,
              present: true,
              presetRelationships: [
                { toLabel: suite.PlayerAliasFrost, bond: suite.TralliskaBond },
                { toLabel: suite.PlayerName, bond: suite.OffCastBond },
              ],
            },
          ],
        }),
        RangeError,
      );
      assert.equal(store.listCampaigns().total, campaignsBeforeDuplicate);

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Ensemble,
          title: suite.CampaignTwoTitle,
          premise: suite.PremiseText,
          player: {
            slug: suite.PlayerSlug,
            name: suite.PlayerName,
            aliases: [suite.PlayerAliasFrost],
          },
          cast: [
            {
              slug: suite.TralliskaSlug,
              name: suite.TralliskaName,
              tier: CharacterTier.Main,
              present: true,
              lorebookEntries: [
                {
                  kind: EntryKind.Relationship,
                  about: suite.PunctuationTarget,
                  text: suite.TralliskaBond,
                },
              ],
            },
          ],
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Ensemble,
          title: suite.CampaignTwoTitle,
          premise: suite.PremiseText,
          player: {
            slug: suite.PlayerSlug,
            name: suite.PlayerName,
            aliases: [suite.PlayerAliasFrost],
          },
          cast: [
            {
              slug: suite.TralliskaSlug,
              name: suite.TralliskaName,
              tier: CharacterTier.Main,
              present: true,
              presetRelationships: [
                { toLabel: suite.PlayerAliasFrost, bond: suite.TralliskaBond },
              ],
              lorebookEntries: [
                {
                  kind: EntryKind.Relationship,
                  about: suite.PlayerAliasFrost,
                  text: suite.OffCastBond,
                },
              ],
            },
          ],
        }),
        RangeError,
      );
      assert.equal(store.listCampaigns().total, campaignsBeforeDuplicate);

      const unicodeCampaign = store.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: suite.UnicodeCampaignTitle,
        premise: suite.PremiseText,
        cast: [
          {
            slug: suite.TralliskaSlug,
            name: suite.TralliskaName,
            tier: CharacterTier.Main,
            present: true,
            presetRelationships: [
              { toLabel: suite.KoreanTargetOne, bond: suite.KoreanBondOne },
              { toLabel: suite.KoreanTargetTwo, bond: suite.KoreanBondTwo },
              { toLabel: suite.DevanagariTargetOne, bond: suite.DevanagariBondOne },
              { toLabel: suite.DevanagariTargetTwo, bond: suite.DevanagariBondTwo },
            ],
          },
        ],
      });
      const unicodeRels = store.worldState.listRelationships(unicodeCampaign.campaign.id).relationships;
      assert.equal(unicodeRels.length, suite.Four);
      const koreanOneRel = unicodeRels.find((rel) => rel.toRef === suite.KoreanTargetOne);
      const koreanTwoRel = unicodeRels.find((rel) => rel.toRef === suite.KoreanTargetTwo);
      const devOneRel = unicodeRels.find((rel) => rel.toRef === suite.DevanagariTargetOne);
      const devTwoRel = unicodeRels.find((rel) => rel.toRef === suite.DevanagariTargetTwo);
      assert.notEqual(koreanOneRel, undefined);
      assert.notEqual(koreanTwoRel, undefined);
      assert.notEqual(devOneRel, undefined);
      assert.notEqual(devTwoRel, undefined);
      assert.equal(koreanOneRel.toKind, EntityRefKind.Subject);
      assert.equal(koreanTwoRel.toKind, EntityRefKind.Subject);
      assert.equal(devOneRel.toKind, EntityRefKind.Subject);
      assert.equal(devTwoRel.toKind, EntityRefKind.Subject);
      assert.equal(koreanOneRel.bond, suite.KoreanBondOne);
      assert.equal(koreanTwoRel.bond, suite.KoreanBondTwo);
      assert.equal(devOneRel.bond, suite.DevanagariBondOne);
      assert.equal(devTwoRel.bond, suite.DevanagariBondTwo);
    } finally {
      store.close();
    }
  });

  it('Task 6 Fix Round 1 H1: listPendingBrainProposals exposes currentBond and currentTemperature on existing rel_root proposals and null for new roots', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      ExistingBond: 'Sworn shieldmates across two winters.',
      ExistingTemp: 'Steady warmth after the watch.',
      TempOnlyUpdate: 'Wary after the ambush at the gate.',
      EditedTempUpdate: 'Cautious but still loyal after the ambush.',
      BondOnlyUpdate: 'Guarded allies who share a secret.',
      NewRootBond: 'Curious newcomer from the southern abbey.',
      NewRootTemp: 'Polite reserve.',
    });
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const sylphira = store.createCharacter(campaign.id, { slug: SUITE.Characters.SylphiraSlug, name: SUITE.Characters.SylphiraName });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: suite.ExistingBond,
        temperature: suite.ExistingTemp,
        visibility: WorldStateVisibility.Hidden,
        pinned: false,
      });

      const round = store.createBrainRound(campaign.id, {
        model: SUITE.BrainModel,
        toSeq: suite.Two,
        characters: [{ characterId: taryn.id, fromSeq: suite.One, draft: false }],
      });
      const rowId = round.rows[suite.Zero].id;
      store.startBrainRoundCharacter(rowId);
      store.finishBrainRoundCharacter(rowId, {
        proposals: [
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: suite.TempOnlyUpdate,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              temperature: suite.TempOnlyUpdate,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: frost.name,
            field: null,
            text: suite.BondOnlyUpdate,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: frost.id,
              toLabel: frost.name,
              bond: suite.BondOnlyUpdate,
            },
          },
          {
            action: ProposalAction.RelRoot,
            entryId: null,
            kind: null,
            aboutName: sylphira.name,
            field: null,
            text: suite.NewRootBond,
            payload: {
              toKind: EntityRefKind.Character,
              toRef: sylphira.id,
              toLabel: sylphira.name,
              bond: suite.NewRootBond,
              temperature: suite.NewRootTemp,
            },
          },
        ],
        readFromSeq: suite.One,
        readToSeq: suite.Two,
        readTurns: suite.Two,
        summarisedTurns: suite.Zero,
        skippedTurns: suite.Zero,
        droppedTags: suite.Zero,
        truncated: false,
        spendId: null,
      });
      store.endBrainRound(round.round.id, RoundState.Done);

      const pending = store.listPendingBrainProposals(campaign.id).items;
      const tempOnly = pending.find((item) => item.text === suite.TempOnlyUpdate);
      const bondOnly = pending.find((item) => item.text === suite.BondOnlyUpdate);
      const newRoot = pending.find((item) => item.aboutName === sylphira.name);

      assert.notEqual(tempOnly, undefined);
      assert.equal(tempOnly.currentBond, suite.ExistingBond);
      assert.equal(tempOnly.currentTemperature, suite.ExistingTemp);
      assert.equal(tempOnly.payload.bond, undefined);

      assert.notEqual(bondOnly, undefined);
      assert.equal(bondOnly.currentBond, suite.ExistingBond);
      assert.equal(bondOnly.currentTemperature, suite.ExistingTemp);
      assert.equal(bondOnly.payload.temperature, undefined);

      assert.notEqual(newRoot, undefined);
      assert.equal(newRoot.currentBond, null);
      assert.equal(newRoot.currentTemperature, null);

      const accepted = store.acceptBrainProposal(campaign.id, tempOnly.id, {
        bond: tempOnly.currentBond,
        temperature: suite.EditedTempUpdate,
      });
      assert.equal(accepted.relationship.bond, suite.ExistingBond);
      assert.equal(accepted.relationship.temperature, suite.EditedTempUpdate);
    } finally {
      store.close();
    }
  });
});

const RP44_TASK1_SLICE_SUITE = Object.freeze({
  SuiteTitle: 'RP #44 Task 1: WorldStateSlice.capFacets and relationshipScopeRefs',
  TestCapFacetsOrderAndPinning: 'caps unpinned facets by strength, updatedAt, numeric RF# code, and id while preserving all pinned facets and validating inputs',
  TestSelectStrictScopeAndHiddenCap: 'enforces strict kind:ref both-ends matching via relationshipScopeRefs and caps visible and hidden RF# facets per pair',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  NegativeOne: -1,
  NonIntegerCap: 1.5,
  StringCap: '4',
  InvalidScopeValue: 'not-an-array',
  UnknownStrength: 'unknown',
  TimeEarly: '2026-12-01T10:00:00.000Z',
  TimeMid: '2026-12-02T10:00:00.000Z',
  TimeLate: '2026-12-03T10:00:00.000Z',
  CodeRf2: 'RF2',
  CodeRf10: 'RF10',
  CodeRf3: 'RF3',
  CodeRf4: 'RF4',
  CodeRf5: 'RF5',
  CodeRf6: 'RF6',
  CodeRf7: 'RF7',
  CodeCustomA: 'CUSTOM-A',
  CodeCustomB: 'CUSTOM-B',
  IdA: 'id-a',
  IdB: 'id-b',
  IdPinned1: 'pin-1',
  IdPinned2: 'pin-2',
  IdPinned3: 'pin-3',
  IdDeepEarly: 'deep-early',
  IdDeepLateRf2: 'deep-late-rf2',
  IdDeepLateRf10: 'deep-late-rf10',
  IdSteady: 'steady-1',
  IdFaint: 'faint-1',
  IdUnknown: 'unknown-1',
  KaelRef: 'kael',
  KaelName: 'Kael',
  WifeRef: 'his-wife',
  WifeName: 'His Wife',
  DockHandHandle: 'dock-hand',
  DockHandName: 'Dock Hand',
  SiphonRef: 'brass-siphon',
  SiphonName: 'Brass Siphon-Rig',
  SylphiraItemName: 'Silver Seal Ring',
  PactSummary: 'Share northern pass tolls.',
  BondPresent: 'Present pair bond.',
  BondWalkOn: 'Active walk-on pair bond.',
  BondHomonym: 'Departed homonym walk-on bond.',
  BondOffsceneSubject: 'Off-scene subject bond.',
  BondWalkOnSubject: 'Walk-on to off-scene object bond.',
  BondAbsentCast: 'Absent named cast bond.',
  BondHiddenRoot: 'Hidden root bond.',
  FacetTextPrefix: 'Facet note #',
  HiddenFacetTextPrefix: 'Hidden facet note #',
  RootHiddenFacetTextPrefix: 'Root hidden facet note #',
  MilestoneSummary: 'Key milestone preserved across facet cap.',
  HiddenMilestoneSummary: 'Hidden milestone preserved across hidden facet cap.',
  ExtraFacetCount: 6,
});

describe(RP44_TASK1_SLICE_SUITE.SuiteTitle, () => {
  it(RP44_TASK1_SLICE_SUITE.TestCapFacetsOrderAndPinning, () => {
    const suite = RP44_TASK1_SLICE_SUITE;
    const pinnedOne = {
      id: suite.IdPinned1,
      code: suite.CodeRf3,
      strength: RelationshipFacetStrength.Faint,
      updatedAt: suite.TimeEarly,
      pinned: true,
    };
    const pinnedTwo = {
      id: suite.IdPinned2,
      code: suite.CodeRf4,
      strength: RelationshipFacetStrength.Faint,
      updatedAt: suite.TimeEarly,
      pinned: true,
    };
    const pinnedThree = {
      id: suite.IdPinned3,
      code: suite.CodeRf5,
      strength: RelationshipFacetStrength.Faint,
      updatedAt: suite.TimeEarly,
      pinned: true,
    };
    const deepLateRf2 = {
      id: suite.IdDeepLateRf2,
      code: suite.CodeRf2,
      strength: RelationshipFacetStrength.Deep,
      updatedAt: suite.TimeLate,
      pinned: false,
    };
    const deepLateRf10 = {
      id: suite.IdDeepLateRf10,
      code: suite.CodeRf10,
      strength: RelationshipFacetStrength.Deep,
      updatedAt: suite.TimeLate,
      pinned: false,
    };
    const deepEarly = {
      id: suite.IdDeepEarly,
      code: suite.CodeRf6,
      strength: RelationshipFacetStrength.Deep,
      updatedAt: suite.TimeMid,
      pinned: false,
    };
    const steadyOne = {
      id: suite.IdSteady,
      code: suite.CodeRf7,
      strength: RelationshipFacetStrength.Steady,
      updatedAt: suite.TimeLate,
      pinned: false,
    };
    const faintOne = {
      id: suite.IdFaint,
      code: suite.CodeCustomA,
      strength: RelationshipFacetStrength.Faint,
      updatedAt: suite.TimeLate,
      pinned: false,
    };
    const unknownOne = {
      id: suite.IdUnknown,
      code: suite.CodeCustomB,
      strength: suite.UnknownStrength,
      updatedAt: suite.TimeLate,
      pinned: false,
    };

    const inputFacets = [
      unknownOne,
      faintOne,
      pinnedOne,
      deepLateRf2,
      steadyOne,
      pinnedTwo,
      deepEarly,
      deepLateRf10,
      pinnedThree,
    ];
    const originalOrder = inputFacets.map((facet) => facet.id);

    const uncapped = WorldStateSlice.capFacets(inputFacets, null);
    assert.equal(Object.isFrozen(uncapped), true);
    assert.deepEqual(uncapped.map((facet) => facet.id), originalOrder);

    const cappedToTwo = WorldStateSlice.capFacets(inputFacets, suite.Two);
    assert.equal(Object.isFrozen(cappedToTwo), true);
    assert.deepEqual(
      cappedToTwo.map((facet) => facet.id),
      [suite.IdPinned1, suite.IdPinned2, suite.IdPinned3, suite.IdDeepLateRf10, suite.IdDeepLateRf2],
    );
    assert.deepEqual(inputFacets.map((facet) => facet.id), originalOrder);

    const cappedToFive = WorldStateSlice.capFacets(inputFacets, suite.Five);
    assert.deepEqual(
      cappedToFive.map((facet) => facet.id),
      [
        suite.IdPinned1,
        suite.IdPinned2,
        suite.IdPinned3,
        suite.IdDeepLateRf10,
        suite.IdDeepLateRf2,
        suite.IdDeepEarly,
        suite.IdSteady,
        suite.IdFaint,
      ],
    );

    const idTieA = {
      id: suite.IdA,
      code: suite.CodeCustomA,
      strength: RelationshipFacetStrength.Steady,
      updatedAt: suite.TimeMid,
      pinned: false,
    };
    const idTieB = {
      id: suite.IdB,
      code: suite.CodeCustomB,
      strength: RelationshipFacetStrength.Steady,
      updatedAt: suite.TimeMid,
      pinned: false,
    };
    const tieWinner = WorldStateSlice.capFacets([idTieA, idTieB], suite.One);
    assert.deepEqual(tieWinner.map((facet) => facet.id), [suite.IdB]);

    assert.throws(
      () => WorldStateSlice.capFacets(null, suite.Four),
      new TypeError(WorldStateSlice.Settings.Messages.FacetsArrayInvalid),
    );
    assert.throws(
      () => WorldStateSlice.capFacets(suite.InvalidScopeValue, suite.Four),
      new TypeError(WorldStateSlice.Settings.Messages.FacetsArrayInvalid),
    );
    for (const badType of [suite.StringCap, suite.NonIntegerCap, Number.NaN, undefined, Number.POSITIVE_INFINITY]) {
      assert.throws(
        () => WorldStateSlice.capFacets(inputFacets, badType),
        new TypeError(WorldStateSlice.Settings.Messages.MaxFacetsInvalid),
      );
    }
    for (const badRange of [suite.Zero, suite.NegativeOne]) {
      assert.throws(
        () => WorldStateSlice.capFacets(inputFacets, badRange),
        new RangeError(WorldStateSlice.Settings.Messages.MaxFacetsInvalid),
      );
    }
  });

  it(RP44_TASK1_SLICE_SUITE.TestSelectStrictScopeAndHiddenCap, () => {
    const suite = RP44_TASK1_SLICE_SUITE;
    const store = new SqliteStore(SUITE.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: SUITE.CampaignTitle, campaignType: CampaignType.Ensemble });
      const frost = store.createCharacter(campaign.id, { slug: SUITE.Characters.FrostSlug, name: SUITE.Characters.FrostName, isPlayer: true });
      const taryn = store.createCharacter(campaign.id, { slug: SUITE.Characters.TarynSlug, name: SUITE.Characters.TarynName });
      const sylphira = store.createCharacter(campaign.id, { slug: SUITE.Characters.SylphiraSlug, name: SUITE.Characters.SylphiraName });

      assert.throws(
        () => WorldStateSlice.select({
          store,
          campaignId: campaign.id,
          relationshipScopeRefs: suite.InvalidScopeValue,
        }),
        new TypeError(WorldStateSlice.Settings.Messages.RelationshipScopeRefsArray),
      );
      assert.throws(
        () => WorldStateSlice.select({
          store,
          campaignId: campaign.id,
          maxFacetsPerRelationship: suite.Zero,
        }),
        new RangeError(WorldStateSlice.Settings.Messages.MaxFacetsInvalid),
      );
      assert.throws(
        () => WorldStateSlice.select({
          store,
          campaignId: campaign.id,
          maxFacetsPerRelationship: suite.StringCap,
        }),
        new TypeError(WorldStateSlice.Settings.Messages.MaxFacetsInvalid),
      );

      const presentRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: taryn.id,
        fromLabel: taryn.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: suite.BondPresent,
        visibility: WorldStateVisibility.Public,
      });
      const walkOnRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Npc,
        toRef: suite.DockHandHandle,
        toLabel: suite.DockHandName,
        bond: suite.BondWalkOn,
        visibility: WorldStateVisibility.Public,
      });
      const homonymRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Npc,
        fromRef: suite.KaelRef,
        fromLabel: suite.KaelName,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: suite.BondHomonym,
        visibility: WorldStateVisibility.Public,
      });
      const offsceneSubjectRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.WifeRef,
        toLabel: suite.WifeName,
        bond: suite.BondOffsceneSubject,
        visibility: WorldStateVisibility.Public,
      });
      const walkOnSubjectRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Npc,
        fromRef: suite.DockHandHandle,
        fromLabel: suite.DockHandName,
        toKind: EntityRefKind.Subject,
        toRef: suite.SiphonRef,
        toLabel: suite.SiphonName,
        bond: suite.BondWalkOnSubject,
        visibility: WorldStateVisibility.Public,
      });
      const absentCastRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Character,
        toRef: sylphira.id,
        toLabel: sylphira.name,
        bond: suite.BondAbsentCast,
        visibility: WorldStateVisibility.Public,
      });
      const hiddenRootRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Character,
        toRef: taryn.id,
        toLabel: taryn.name,
        bond: suite.BondHiddenRoot,
        visibility: WorldStateVisibility.Hidden,
      });

      const sylphiraItem = store.worldState.createItem(campaign.id, {
        name: suite.SylphiraItemName,
        holderKind: ItemHolderKind.Character,
        holderRef: sylphira.id,
        holderLabel: sylphira.name,
        visibility: WorldStateVisibility.Public,
      });
      const absentPact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Character,
        toRef: sylphira.id,
        toLabel: sylphira.name,
        summary: suite.PactSummary,
        visibility: WorldStateVisibility.Public,
      });

      const publicStrengths = [
        RelationshipFacetStrength.Faint,
        RelationshipFacetStrength.Steady,
        RelationshipFacetStrength.Deep,
        RelationshipFacetStrength.Deep,
        RelationshipFacetStrength.Steady,
        RelationshipFacetStrength.Faint,
      ];
      for (let index = suite.Zero; index < suite.ExtraFacetCount; index += suite.One) {
        store.worldState.createFacet(campaign.id, presentRel.id, {
          kind: RelationshipFacetKind.Trusts,
          strength: publicStrengths[index],
          text: `${suite.FacetTextPrefix}${index + suite.One}`,
          visibility: WorldStateVisibility.Public,
          pinned: index === suite.Zero,
        });
        store.worldState.createFacet(campaign.id, presentRel.id, {
          kind: RelationshipFacetKind.Distrusts,
          strength: publicStrengths[index],
          text: `${suite.HiddenFacetTextPrefix}${index + suite.One}`,
          visibility: WorldStateVisibility.Hidden,
          pinned: false,
        });
        store.worldState.createFacet(campaign.id, hiddenRootRel.id, {
          kind: RelationshipFacetKind.Fears,
          strength: publicStrengths[index],
          text: `${suite.RootHiddenFacetTextPrefix}${index + suite.One}`,
          visibility: WorldStateVisibility.Hidden,
          pinned: false,
        });
      }
      const visibleMilestone = store.worldState.createMilestone(campaign.id, presentRel.id, {
        weight: RelationshipMilestoneWeight.Core,
        summary: suite.MilestoneSummary,
        visibility: WorldStateVisibility.Hidden,
      });
      const hiddenRootMilestone = store.worldState.createMilestone(campaign.id, hiddenRootRel.id, {
        weight: RelationshipMilestoneWeight.Core,
        summary: suite.HiddenMilestoneSummary,
        visibility: WorldStateVisibility.Hidden,
      });

      const subjectRefs = [
        { kind: EntityRefKind.Character, ref: frost.id },
        { kind: EntityRefKind.Character, ref: taryn.id },
        { kind: EntityRefKind.Character, ref: sylphira.id },
        { kind: EntityRefKind.Npc, ref: suite.DockHandHandle },
        { kind: EntityRefKind.Subject, ref: suite.KaelRef },
      ];
      const presentScopeRefs = [
        { kind: EntityRefKind.Character, ref: frost.id },
        { kind: EntityRefKind.Character, ref: taryn.id },
        { kind: EntityRefKind.Npc, ref: suite.DockHandHandle },
        { kind: EntityRefKind.Subject, ref: suite.KaelRef },
      ];

      const omniscient = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs,
        relationshipScopeRefs: presentScopeRefs,
        maxFacetsPerRelationship: suite.Two,
      });
      const includedIds = omniscient.relationships.map((relationship) => relationship.id).sort();
      assert.deepEqual(includedIds, [hiddenRootRel.id, presentRel.id, walkOnRel.id].sort());
      for (const excluded of [homonymRel, offsceneSubjectRel, walkOnSubjectRel, absentCastRel]) {
        assert.equal(includedIds.includes(excluded.id), false);
      }
      assert.equal(omniscient.items.some((item) => item.id === sylphiraItem.id), true);
      assert.equal(omniscient.pacts.some((pact) => pact.id === absentPact.id), true);

      const omniPresent = omniscient.relationships.find((relationship) => relationship.id === presentRel.id);
      assert.equal(omniPresent.facets.length, suite.Three);
      assert.equal(omniPresent.facets.filter((facet) => facet.pinned === true).length, suite.One);
      assert.equal(omniPresent.milestones.length, suite.One);

      const publicOnly = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs,
        relationshipScopeRefs: presentScopeRefs,
        relationshipsPublicOnly: true,
        maxFacetsPerRelationship: suite.Two,
      });
      const publicPresent = publicOnly.relationships.find((relationship) => relationship.id === presentRel.id);
      assert.equal(publicPresent.facets.length, suite.Three);
      const hiddenPublicOnlyEntries = publicOnly.hiddenForViewer.relationships;
      const hiddenPublicRoots = hiddenPublicOnlyEntries.filter((entry) => entry.id === hiddenRootRel.id);
      const hiddenPublicMilestones = hiddenPublicOnlyEntries.filter(
        (entry) => entry.id === visibleMilestone.id || entry.id === hiddenRootMilestone.id,
      );
      const hiddenPublicFacets = hiddenPublicOnlyEntries.filter(
        (entry) => WorldStateSlice.Settings.FacetCodePattern.test(entry.code),
      );
      assert.equal(hiddenPublicRoots.length, suite.One);
      assert.equal(hiddenPublicMilestones.length, suite.Two);
      assert.equal(hiddenPublicFacets.length, suite.Four);

      const viewerSelection = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs,
        relationshipScopeRefs: presentScopeRefs,
        viewerRef: { kind: EntityRefKind.Character, ref: frost.id },
        maxFacetsPerRelationship: suite.Two,
      });
      const viewerPresent = viewerSelection.relationships.find((relationship) => relationship.id === presentRel.id);
      assert.equal(viewerPresent.facets.length, suite.Three);
      const viewerHiddenFacets = viewerSelection.hiddenForViewer.relationships.filter(
        (entry) => WorldStateSlice.Settings.FacetCodePattern.test(entry.code),
      );
      const viewerHiddenMilestones = viewerSelection.hiddenForViewer.relationships.filter(
        (entry) => entry.id === visibleMilestone.id,
      );
      assert.equal(viewerHiddenFacets.length, suite.Two);
      assert.equal(viewerHiddenMilestones.length, suite.One);

      const viewerTarynSelection = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs,
        relationshipScopeRefs: presentScopeRefs,
        viewerRef: { kind: EntityRefKind.Character, ref: taryn.id },
        maxFacetsPerRelationship: suite.Two,
      });
      const tarynHiddenRoots = viewerTarynSelection.hiddenForViewer.relationships.filter(
        (entry) => entry.id === hiddenRootRel.id,
      );
      const tarynHiddenFacets = viewerTarynSelection.hiddenForViewer.relationships.filter(
        (entry) => WorldStateSlice.Settings.FacetCodePattern.test(entry.code),
      );
      const tarynHiddenMilestones = viewerTarynSelection.hiddenForViewer.relationships.filter(
        (entry) => entry.id === hiddenRootMilestone.id,
      );
      assert.equal(tarynHiddenRoots.length, suite.One);
      assert.equal(tarynHiddenFacets.length, suite.Two);
      assert.equal(tarynHiddenMilestones.length, suite.One);

      const emptyScope = WorldStateSlice.select({
        store,
        campaignId: campaign.id,
        subjectRefs,
        relationshipScopeRefs: [],
        relationshipsPublicOnly: true,
        maxFacetsPerRelationship: suite.Two,
      });
      assert.equal(emptyScope.relationships.length, suite.Zero);
      assert.equal(emptyScope.hiddenForViewer.relationships.length, suite.Zero);
      assert.equal(emptyScope.items.some((item) => item.id === sylphiraItem.id), true);
    } finally {
      store.close();
    }
  });

  it('WorldStateSlice.resolveActiveNpcSubjectRefs resolves homonym-safe character subjects, falls back to handle slug when unnamed, blocks archived Cast and place collisions, and rejects unknown option keys', () => {
    const npcRefSuite = Object.freeze({
      CharKind: 'character',
      PlaceKind: 'place',
      ArchivedKaelId: 'char-kael',
      ArchivedKaelName: 'Kael',
      ArchivedKaelSlug: 'kael',
      ArchivedKaelAlias: 'kael-alias',
      ArchivedKaelSubjectId: 'S1',
      PilotSubjectId: 'S2',
      PilotLabel: 'Canal Pilot',
      PilotAka: 'canal-pilot',
      RookPlaceId: 'S3',
      RookLabel: 'Rook',
      VaneHandle: 'sub-factor-vane',
      VaneName: 'Sub-Factor Vane',
      VaneSlug: 'sub-factor-vane',
      UnnamedHandle: 'dock-runner',
      HomonymHandle: 'kael-porter',
      RookHandle: 'rook-scout',
      BadString: 'not-an-array',
      BadState: 'not-a-state',
      EmptyText: '',
      UnknownKeyValue: true,
    });

    assert.throws(
      () =>
        WorldStateSlice.resolveActiveNpcSubjectRefs({
          characters: [],
          scribeState: null,
          activeNpcs: [],
          extraKey: npcRefSuite.UnknownKeyValue,
        }),
      TypeError,
    );
    assert.throws(
      () =>
        WorldStateSlice.resolveActiveNpcSubjectRefs({
          characters: npcRefSuite.BadString,
          scribeState: null,
          activeNpcs: [],
        }),
      TypeError,
    );
    assert.throws(
      () =>
        WorldStateSlice.resolveActiveNpcSubjectRefs({
          characters: [],
          scribeState: npcRefSuite.BadState,
          activeNpcs: [],
        }),
      TypeError,
    );
    assert.throws(
      () =>
        WorldStateSlice.resolveActiveNpcSubjectRefs({
          characters: [],
          scribeState: null,
          activeNpcs: npcRefSuite.BadString,
        }),
      TypeError,
    );

    const characters = [
      {
        id: npcRefSuite.ArchivedKaelId,
        name: npcRefSuite.ArchivedKaelName,
        slug: npcRefSuite.ArchivedKaelSlug,
        aliases: [npcRefSuite.ArchivedKaelAlias],
        scribeSubjectId: npcRefSuite.ArchivedKaelSubjectId,
        archived: true,
      },
    ];
    const scribeState = {
      subjects: [
        {
          id: npcRefSuite.ArchivedKaelSubjectId,
          label: npcRefSuite.ArchivedKaelName,
          name: npcRefSuite.ArchivedKaelName,
          kind: npcRefSuite.CharKind,
          aka: [npcRefSuite.HomonymHandle],
          mergedInto: null,
        },
        {
          id: npcRefSuite.PilotSubjectId,
          label: npcRefSuite.PilotLabel,
          name: npcRefSuite.PilotLabel,
          kind: npcRefSuite.CharKind,
          aka: [npcRefSuite.PilotAka],
          mergedInto: null,
        },
        {
          id: npcRefSuite.RookPlaceId,
          label: npcRefSuite.RookLabel,
          name: npcRefSuite.RookLabel,
          kind: npcRefSuite.PlaceKind,
          aka: [],
          mergedInto: null,
        },
      ],
    };
    const activeNpcs = [
      { handle: npcRefSuite.HomonymHandle, name: npcRefSuite.ArchivedKaelName },
      { handle: npcRefSuite.VaneHandle, name: npcRefSuite.VaneName },
      { handle: npcRefSuite.PilotAka, name: npcRefSuite.PilotLabel },
      { handle: npcRefSuite.UnnamedHandle, name: npcRefSuite.EmptyText },
      { handle: npcRefSuite.RookHandle, name: npcRefSuite.RookLabel },
    ];

    const resolved = WorldStateSlice.resolveActiveNpcSubjectRefs({
      characters,
      scribeState,
      activeNpcs,
    });
    assert.equal(Object.isFrozen(resolved), true);
    assert.equal(resolved.includes(npcRefSuite.VaneSlug), true);
    assert.equal(resolved.includes(npcRefSuite.PilotSubjectId), true);
    assert.equal(resolved.includes(npcRefSuite.UnnamedHandle), true);
    assert.equal(resolved.includes(npcRefSuite.ArchivedKaelSubjectId), false);
    assert.equal(resolved.includes(npcRefSuite.ArchivedKaelSlug), false);
    assert.equal(resolved.includes(npcRefSuite.RookPlaceId), false);
  });
});
