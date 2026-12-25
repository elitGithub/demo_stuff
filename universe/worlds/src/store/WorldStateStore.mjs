import { randomUUID } from 'node:crypto';
import { ConflictError } from './ConflictError.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { StorePagination } from './StorePagination.mjs';
import { WorldStateEntityResolver } from './WorldStateEntityResolver.mjs';
import { EntityRefKind } from './enums/EntityRefKind.mjs';
import { ItemHolderKind } from './enums/ItemHolderKind.mjs';
import { ItemStatus } from './enums/ItemStatus.mjs';
import { PactStatus } from './enums/PactStatus.mjs';
import { RelationshipFacetKind } from './enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from './enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from './enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from './enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from './enums/WorldStateVisibility.mjs';

export class WorldStateStore {
  static DeltaType = Object.freeze({
    ItemAdd: 'ItemAdd',
    ItemMove: 'ItemMove',
    ItemSplit: 'ItemSplit',
    ItemUpdate: 'ItemUpdate',
    ItemRemove: 'ItemRemove',
    ItemReveal: 'ItemReveal',
    ItemConceal: 'ItemConceal',
    RelationRoot: 'RelationRoot',
    RelationFacetAdd: 'RelationFacetAdd',
    RelationFacetUpdate: 'RelationFacetUpdate',
    RelationFacetFade: 'RelationFacetFade',
    RelationMilestone: 'RelationMilestone',
    RelationReveal: 'RelationReveal',
    RelationConceal: 'RelationConceal',
    PactAdd: 'PactAdd',
    PactUpdate: 'PactUpdate',
    PactEnd: 'PactEnd',
    PactReveal: 'PactReveal',
    PactConceal: 'PactConceal',
  });

  static #MarkedByPlaySql = '((source_turn_id IS NOT NULL OR round_character_id IS NOT NULL) AND created_at >= ?)';

  static #ExtractedByPlaySql = 'source_turn_id IS NOT NULL AND created_at >= ?';

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    DefaultPage: 1,
    DefaultPageSize: 50,
    MaxPageSize: 200,
    MaxNameLength: 200,
    MaxDescriptionLength: 1000,
    MaxQuantityLength: 200,
    MaxLabelLength: 200,
    MaxRefLength: 200,
    MaxEndReasonLength: 300,
    MaxBondLength: 600,
    MaxTemperatureLength: 600,
    MaxFacetTextLength: 400,
    MaxMilestoneSummaryLength: 600,
    MaxSummaryLength: 800,
    EmptyText: '',
    Colon: ':',
    StringType: 'string',
    BooleanType: 'boolean',
    FunctionType: 'function',
    ObjectType: 'object',
    SplitEndReason: 'split',
    HolderRemovedReason: 'holder removed',
    PublicKeyword: 'public',
    HistoryStatusFilter: 'history',
    AllStatusFilter: 'all',
    LegacyStanceKey: 'stance',
    OpenContainer: ' (',
    CloseContainer: ')',
    RetiredRemainingValues: Object.freeze(['', '0', 'none', 'empty']),
    CounterKinds: Object.freeze({
      Item: 'item',
      Relationship: 'relationship',
      Pact: 'pact',
      RelationshipFacet: 'relationship_facet',
      RelationshipMilestone: 'relationship_milestone',
    }),
    CodePrefixes: Object.freeze({
      item: 'I',
      relationship: 'R',
      pact: 'P',
      relationship_facet: 'RF',
      relationship_milestone: 'RM',
    }),
    CodePatterns: Object.freeze({
      item: /^I(\d+)$/i,
      relationship: /^R(\d+)$/i,
      pact: /^P(\d+)$/i,
      relationship_facet: /^RF(\d+)$/i,
      relationship_milestone: /^RM(\d+)$/i,
    }),
    AllowedConstructorKeys: Object.freeze(['db', 'bumpChangeSeq', 'runTransaction']),
    AllowedKnowerKeys: Object.freeze(['knowerKind', 'knowerRef', 'knowerLabel']),
    AllowedListItemKeys: Object.freeze(['status', 'holderKind', 'holderRef', 'q', 'page', 'pageSize']),
    AllowedCreateItemKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceTurnId',
    ]),
    AllowedUpdateItemKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceTurnId',
      'respectPinned',
    ]),
    ProtectedItemKeys: Object.freeze([
      'name',
      'description',
      'quantityText',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'pinned',
    ]),
    AllowedSplitKeys: Object.freeze(['remainingQuantityText', 'branches', 'sourceTurnId', 'respectPinned']),
    AllowedSplitBranchKeys: Object.freeze([
      'holderKind',
      'holderRef',
      'holderLabel',
      'quantityText',
      'name',
      'description',
      'visibility',
      'knowers',
      'pinned',
    ]),
    AllowedListRelationshipKeys: Object.freeze(['q', 'fromKind', 'fromRef', 'includeFaded', 'page', 'pageSize']),
    AllowedListOutgoingRelationshipKeys: Object.freeze(['fromKind', 'includeFaded']),
    AllowedUpsertRelationshipKeys: Object.freeze([
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'bond',
      'temperature',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'respectPinned',
    ]),
    AllowedCreateFacetKeys: Object.freeze([
      'kind',
      'text',
      'strength',
      'status',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
    ]),
    AllowedUpdateFacetKeys: Object.freeze([
      'kind',
      'text',
      'strength',
      'status',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'respectPinned',
    ]),
    ProtectedFacetKeys: Object.freeze(['kind', 'text', 'strength', 'status', 'pinned']),
    AllowedFadeFacetKeys: Object.freeze(['roundCharacterId', 'sourceTurnId', 'respectPinned', 'needsReview']),
    AllowedCreateMilestoneKeys: Object.freeze([
      'facetId',
      'day',
      'sceneNumber',
      'turnSeq',
      'summary',
      'weight',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
    ]),
    AllowedUpdateMilestoneKeys: Object.freeze([
      'facetId',
      'day',
      'sceneNumber',
      'turnSeq',
      'summary',
      'weight',
      'visibility',
      'knowers',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'respectPinned',
    ]),
    ProtectedMilestoneKeys: Object.freeze(['facetId', 'day', 'sceneNumber', 'turnSeq', 'summary', 'weight', 'pinned']),
    AllowedListPactKeys: Object.freeze(['status', 'q', 'page', 'pageSize']),
    AllowedCreatePactKeys: Object.freeze([
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceTurnId',
    ]),
    AllowedUpdatePactKeys: Object.freeze([
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'status',
      'endReason',
      'visibility',
      'knowers',
      'pinned',
      'sourceTurnId',
      'respectPinned',
    ]),
    ProtectedPactKeys: Object.freeze([
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'status',
      'endReason',
      'pinned',
    ]),
    AllowedApplyDeltaOptionsKeys: Object.freeze(['deltas', 'context', 'snapshotTurnId', 'sceneAttendees']),
    AllowedSnapshotKeys: Object.freeze(['items', 'relationships', 'relationshipFacets', 'relationshipMilestones', 'pacts']),
    AllowedSnapshotItemKeys: Object.freeze([
      'id',
      'campaignId',
      'code',
      'name',
      'description',
      'quantityText',
      'holderKind',
      'holderRef',
      'holderLabel',
      'status',
      'endReason',
      'visibility',
      'pinned',
      'sourceTurnId',
      'knowers',
      'createdAt',
      'updatedAt',
    ]),
    AllowedSnapshotRelationshipKeys: Object.freeze([
      'id',
      'campaignId',
      'code',
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'bond',
      'temperature',
      'visibility',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'knowers',
      'createdAt',
      'updatedAt',
    ]),
    AllowedSnapshotFacetKeys: Object.freeze([
      'id',
      'campaignId',
      'relationshipId',
      'code',
      'kind',
      'text',
      'strength',
      'status',
      'visibility',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'knowers',
      'createdAt',
      'updatedAt',
    ]),
    AllowedSnapshotMilestoneKeys: Object.freeze([
      'id',
      'campaignId',
      'relationshipId',
      'code',
      'facetId',
      'day',
      'sceneNumber',
      'turnSeq',
      'summary',
      'weight',
      'visibility',
      'pinned',
      'needsReview',
      'roundCharacterId',
      'sourceTurnId',
      'knowers',
      'createdAt',
      'updatedAt',
    ]),
    AllowedSnapshotPactKeys: Object.freeze([
      'id',
      'campaignId',
      'code',
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'summary',
      'status',
      'endReason',
      'visibility',
      'pinned',
      'sourceTurnId',
      'knowers',
      'createdAt',
      'updatedAt',
    ]),
    AllowedAttendeeKeys: Object.freeze(['kind', 'ref', 'label', 'knowerKind', 'knowerRef', 'knowerLabel']),
    AllowedDeltaKeysByType: Object.freeze({
      ItemAdd: Object.freeze([
        'type',
        'name',
        'holder',
        'holderKind',
        'holderRef',
        'holderLabel',
        'quantityText',
        'description',
        'notes',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      ItemMove: Object.freeze([
        'type',
        'code',
        'itemId',
        'holder',
        'holderKind',
        'holderRef',
        'holderLabel',
        'notes',
        'description',
        'quantityText',
        'sourceTurnId',
      ]),
      ItemSplit: Object.freeze([
        'type',
        'code',
        'itemId',
        'remainingQuantityText',
        'remaining',
        'branches',
        'sourceTurnId',
      ]),
      ItemUpdate: Object.freeze([
        'type',
        'code',
        'itemId',
        'name',
        'description',
        'quantityText',
        'notes',
        'sourceTurnId',
      ]),
      ItemRemove: Object.freeze(['type', 'code', 'itemId', 'status', 'reason', 'endReason', 'sourceTurnId']),
      ItemReveal: Object.freeze(['type', 'code', 'itemId', 'target', 'knower', 'public']),
      ItemConceal: Object.freeze(['type', 'code', 'itemId', 'reason', 'knowers']),
      RelationRoot: Object.freeze([
        'type',
        'from',
        'to',
        'bond',
        'temperature',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      RelationFacetAdd: Object.freeze([
        'type',
        'from',
        'to',
        'relationshipId',
        'code',
        'kind',
        'text',
        'strength',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      RelationFacetUpdate: Object.freeze([
        'type',
        'code',
        'facetId',
        'kind',
        'text',
        'strength',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      RelationFacetFade: Object.freeze([
        'type',
        'code',
        'facetId',
        'sourceTurnId',
      ]),
      RelationMilestone: Object.freeze([
        'type',
        'from',
        'to',
        'relationshipId',
        'code',
        'facetCode',
        'facetId',
        'day',
        'sceneNumber',
        'turnSeq',
        'summary',
        'weight',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      RelationReveal: Object.freeze([
        'type',
        'code',
        'relationshipId',
        'from',
        'to',
        'target',
        'knower',
        'public',
      ]),
      RelationConceal: Object.freeze([
        'type',
        'code',
        'relationshipId',
        'from',
        'to',
        'reason',
        'knowers',
      ]),
      PactAdd: Object.freeze([
        'type',
        'from',
        'to',
        'summary',
        'hidden',
        'visibility',
        'knowers',
        'sourceTurnId',
      ]),
      PactUpdate: Object.freeze(['type', 'code', 'pactId', 'summary', 'sourceTurnId']),
      PactEnd: Object.freeze(['type', 'code', 'pactId', 'status', 'reason', 'endReason', 'sourceTurnId']),
      PactReveal: Object.freeze(['type', 'code', 'pactId', 'target', 'knower', 'public']),
      PactConceal: Object.freeze(['type', 'code', 'pactId', 'reason', 'knowers']),
    }),
    AllowedDeltaBranchKeys: Object.freeze([
      'holder',
      'holderKind',
      'holderRef',
      'holderLabel',
      'quantityText',
      'notes',
      'name',
      'description',
      'visibility',
      'knowers',
    ]),
    Fields: Object.freeze({
      Constructor: 'WorldStateStore dependencies',
      CampaignId: 'campaignId',
      ItemIdOrCode: 'itemIdOrCode',
      RelationshipIdOrCode: 'relationshipIdOrCode',
      FacetIdOrCode: 'facetIdOrCode',
      MilestoneIdOrCode: 'milestoneIdOrCode',
      PactIdOrCode: 'pactIdOrCode',
      TargetCode: 'targetCode',
      Knower: 'knower',
      Knowers: 'knowers',
      ListItemsOptions: 'listItems options',
      CreateItemInput: 'createItem input',
      UpdateItemPatch: 'updateItem patch',
      SplitItemOptions: 'splitItem options',
      SplitBranch: 'splitItem branch',
      ListRelationshipsOptions: 'listRelationships options',
      ListOutgoingRelationshipsOptions: 'listAllOutgoingRelationships options',
      UpsertRelationshipInput: 'upsertRelationship input',
      CreateFacetInput: 'createFacet input',
      UpdateFacetPatch: 'updateFacet patch',
      FadeFacetOptions: 'fadeFacet options',
      CreateMilestoneInput: 'createMilestone input',
      UpdateMilestonePatch: 'updateMilestone patch',
      ListPactsOptions: 'listPacts options',
      CreatePactInput: 'createPact input',
      UpdatePactPatch: 'updatePact patch',
      ApplyDeltasOptions: 'applyStructuredDeltas options',
      Delta: 'structured delta',
      DeltaBranch: 'structured delta split branch',
      Snapshot: 'world state snapshot',
      SnapshotItem: 'snapshot item',
      SnapshotRelationship: 'snapshot relationship',
      SnapshotFacet: 'snapshot relationship facet',
      SnapshotMilestone: 'snapshot relationship milestone',
      SnapshotPact: 'snapshot pact',
      Attendee: 'scene attendee',
      Name: 'name',
      Description: 'description',
      QuantityText: 'quantityText',
      HolderRef: 'holderRef',
      HolderLabel: 'holderLabel',
      EndReason: 'endReason',
      SourceTurnId: 'sourceTurnId',
      RoundCharacterId: 'roundCharacterId',
      SnapshotTurnId: 'snapshotTurnId',
      FromRef: 'fromRef',
      FromLabel: 'fromLabel',
      ToRef: 'toRef',
      ToLabel: 'toLabel',
      Bond: 'bond',
      Temperature: 'temperature',
      Text: 'text',
      Summary: 'summary',
      FacetId: 'facetId',
      RelationshipId: 'relationshipId',
      Day: 'day',
      SceneNumber: 'sceneNumber',
      TurnSeq: 'turnSeq',
      KnowerRef: 'knowerRef',
      KnowerLabel: 'knowerLabel',
      CharacterId: 'characterId',
      EntityRef: 'ref',
      NewLabel: 'newLabel',
      Id: 'id',
      Code: 'code',
      CreatedAt: 'createdAt',
      UpdatedAt: 'updatedAt',
      Pinned: 'pinned',
      NeedsReview: 'needsReview',
      IncludeFaded: 'includeFaded',
      RespectPinned: 'respectPinned',
      KeptSeq: 'keptSeq',
      PlayBeganAt: 'playBeganAt',
    }),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      DbDependencyInvalid: 'WorldStateStore requires a SQLite db dependency.',
      BumpChangeSeqInvalid: 'WorldStateStore requires a bumpChangeSeq function.',
      RunTransactionInvalid: 'WorldStateStore runTransaction must be a function when provided.',
      StringTypeSuffix: ' must be a string.',
      NonEmptySuffix: ' must be a non-empty string.',
      MaxLengthJoin: ' must be at most ',
      MaxLengthSuffix: ' characters.',
      BooleanTypeSuffix: ' must be a boolean.',
      ArrayTypeSuffix: ' must be an array.',
      NonEmptyArraySuffix: ' must be a non-empty array.',
      IntegerMinJoin: ' must be an integer >= ',
      IntegerMinSuffix: '.',
      PageInvalid: 'page must be a positive integer.',
      PageSizeInvalid: 'pageSize must be an integer between 1 and 200.',
      PinnedItemConflict: 'Cannot mutate pinned item under respectPinned.',
      PinnedRelationshipConflict: 'Cannot mutate pinned relationship under respectPinned.',
      PinnedFacetConflict: 'Cannot mutate pinned relationship facet under respectPinned.',
      PinnedMilestoneConflict: 'Cannot mutate pinned relationship milestone under respectPinned.',
      PinnedPactConflict: 'Cannot mutate pinned pact under respectPinned.',
      FacetNotOnRelationship: 'facetId does not belong to the target relationship.',
      UnknownDeltaTypePrefix: 'Unsupported structured delta type: ',
      InvalidStatusFilterPrefix: 'Unsupported status filter: ',
      InvalidCodeFormatPrefix: 'Invalid code format: ',
      InvalidTargetCodePrefix: 'Unsupported target code: ',
      InvalidRevealTarget: 'Reveal target must be a non-empty string or knower object.',
      MissingRelationIdentifier: 'Relation delta requires relationshipId, code, or both from and to.',
      KeptSeqInvalid: 'keptSeq must be a non-negative integer.',
    }),
    Sql: Object.freeze({
      BeginImmediate: 'BEGIN IMMEDIATE',
      Commit: 'COMMIT',
      Rollback: 'ROLLBACK',
      SavepointPrefix: 'SAVEPOINT ws_tx_',
      ReleaseSavepointPrefix: 'RELEASE SAVEPOINT ws_tx_',
      RollbackSavepointPrefix: 'ROLLBACK TO SAVEPOINT ws_tx_',
      WherePrefix: 'WHERE ',
      AndJoin: ' AND ',
      SelectCounter: 'SELECT last_number FROM world_state_counters WHERE campaign_id = ? AND counter_kind = ?',
      UpsertCounter: `INSERT INTO world_state_counters (campaign_id, counter_kind, last_number)
        VALUES (?, ?, ?)
        ON CONFLICT(campaign_id, counter_kind) DO UPDATE SET last_number = MAX(last_number, excluded.last_number)`,
      SelectMaxCodeByKind: Object.freeze({
        item: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, ?) AS INTEGER)), 0) AS max_num FROM campaign_items WHERE campaign_id = ?',
        relationship: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, ?) AS INTEGER)), 0) AS max_num FROM character_relationships WHERE campaign_id = ?',
        pact: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, ?) AS INTEGER)), 0) AS max_num FROM character_pacts WHERE campaign_id = ?',
        relationship_facet: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, ?) AS INTEGER)), 0) AS max_num FROM relationship_facets WHERE campaign_id = ?',
        relationship_milestone: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, ?) AS INTEGER)), 0) AS max_num FROM relationship_milestones WHERE campaign_id = ?',
      }),
      SelectKnowersByKind: Object.freeze({
        item: `SELECT item_id AS parent_id, knower_kind, knower_ref, knower_label
          FROM campaign_item_knowers
          WHERE item_id IN (SELECT value FROM json_each(?))
          ORDER BY knower_kind ASC, knower_ref ASC`,
        relationship: `SELECT relationship_id AS parent_id, knower_kind, knower_ref, knower_label
          FROM character_relationship_knowers
          WHERE relationship_id IN (SELECT value FROM json_each(?))
          ORDER BY knower_kind ASC, knower_ref ASC`,
        pact: `SELECT pact_id AS parent_id, knower_kind, knower_ref, knower_label
          FROM character_pact_knowers
          WHERE pact_id IN (SELECT value FROM json_each(?))
          ORDER BY knower_kind ASC, knower_ref ASC`,
        relationship_facet: `SELECT facet_id AS parent_id, knower_kind, knower_ref, knower_label
          FROM relationship_facet_knowers
          WHERE facet_id IN (SELECT value FROM json_each(?))
          ORDER BY knower_kind ASC, knower_ref ASC`,
        relationship_milestone: `SELECT milestone_id AS parent_id, knower_kind, knower_ref, knower_label
          FROM relationship_milestone_knowers
          WHERE milestone_id IN (SELECT value FROM json_each(?))
          ORDER BY knower_kind ASC, knower_ref ASC`,
      }),
      DeleteKnowersByKind: Object.freeze({
        item: 'DELETE FROM campaign_item_knowers WHERE item_id = ?',
        relationship: 'DELETE FROM character_relationship_knowers WHERE relationship_id = ?',
        pact: 'DELETE FROM character_pact_knowers WHERE pact_id = ?',
        relationship_facet: 'DELETE FROM relationship_facet_knowers WHERE facet_id = ?',
        relationship_milestone: 'DELETE FROM relationship_milestone_knowers WHERE milestone_id = ?',
      }),
      InsertKnowerByKind: Object.freeze({
        item: `INSERT OR IGNORE INTO campaign_item_knowers (item_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        relationship: `INSERT OR IGNORE INTO character_relationship_knowers (relationship_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        pact: `INSERT OR IGNORE INTO character_pact_knowers (pact_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        relationship_facet: `INSERT OR IGNORE INTO relationship_facet_knowers (facet_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        relationship_milestone: `INSERT OR IGNORE INTO relationship_milestone_knowers (milestone_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
      }),
      UpdateVisibilityByKind: Object.freeze({
        item: 'UPDATE campaign_items SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        relationship: 'UPDATE character_relationships SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        pact: 'UPDATE character_pacts SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        relationship_facet: 'UPDATE relationship_facets SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        relationship_milestone: 'UPDATE relationship_milestones SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
      }),
      CountItemsPrefix: 'SELECT COUNT(*) AS total FROM campaign_items ',
      SelectItemsPrefix: 'SELECT * FROM campaign_items ',
      ItemsOrderLimitSuffix: ` ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,
        CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC LIMIT ? OFFSET ?`,
      SelectItemByIdOrCode: 'SELECT * FROM campaign_items WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      SelectAllItemsForCampaign: `SELECT * FROM campaign_items
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC`,
      InsertItem: `INSERT INTO campaign_items (
        id, campaign_id, code, name, description, quantity_text,
        holder_kind, holder_ref, holder_label, status, end_reason,
        visibility, pinned, source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateItem: `UPDATE campaign_items
        SET name = ?, description = ?, quantity_text = ?,
            holder_kind = ?, holder_ref = ?, holder_label = ?,
            status = ?, end_reason = ?, visibility = ?, pinned = ?,
            source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteItem: 'DELETE FROM campaign_items WHERE campaign_id = ? AND id = ?',
      DeleteAllItemsForCampaign: 'DELETE FROM campaign_items WHERE campaign_id = ?',
      ItemStatusEqClause: 'status = ?',
      ItemStatusHistoryClause: "status <> 'active'",
      ItemHolderKindClause: 'holder_kind = ?',
      ItemHolderRefClause: 'holder_ref = ?',
      ItemSearchClause: `(lower(name) LIKE ? ESCAPE '\\' OR lower(description) LIKE ? ESCAPE '\\'
        OR lower(quantity_text) LIKE ? ESCAPE '\\' OR lower(holder_label) LIKE ? ESCAPE '\\'
        OR lower(code) LIKE ? ESCAPE '\\')`,
      CampaignIdClause: 'campaign_id = ?',
      CountRelationshipsPrefix: 'SELECT COUNT(*) AS total FROM character_relationships ',
      SelectRelationshipsPrefix: 'SELECT * FROM character_relationships ',
      RelationshipsOrderLimitSuffix: ' ORDER BY CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC LIMIT ? OFFSET ?',
      RelationshipFromKindClause: 'from_kind = ?',
      RelationshipFromRefClause: 'from_ref = ?',
      RelationshipSearchClause: `(lower(from_label) LIKE ? ESCAPE '\\' OR lower(to_label) LIKE ? ESCAPE '\\'
        OR lower(bond) LIKE ? ESCAPE '\\' OR lower(temperature) LIKE ? ESCAPE '\\' OR lower(code) LIKE ? ESCAPE '\\')`,
      SelectRelationshipByIdOrCode:
        'SELECT * FROM character_relationships WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      SelectRelationshipByPair: `SELECT * FROM character_relationships
        WHERE campaign_id = ? AND from_kind = ? AND from_ref = ? AND to_kind = ? AND to_ref = ?`,
      SelectRoundCharacterExists: 'SELECT 1 FROM brain_round_characters WHERE id = ?',
      SelectAllRelationshipsForCampaign: `SELECT * FROM character_relationships
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC`,
      InsertRelationship: `INSERT INTO character_relationships (
        id, campaign_id, code, from_kind, from_ref, from_label,
        to_kind, to_ref, to_label, bond, temperature, visibility, pinned,
        needs_review, round_character_id, source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateRelationship: `UPDATE character_relationships
        SET from_label = ?, to_label = ?, bond = ?, temperature = ?, visibility = ?,
            pinned = ?, needs_review = ?, round_character_id = ?, source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteRelationship: 'DELETE FROM character_relationships WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      DeleteAllRelationshipsForCampaign: 'DELETE FROM character_relationships WHERE campaign_id = ?',
      SelectFacetsByRelationshipIds: `SELECT * FROM relationship_facets
        WHERE relationship_id IN (SELECT value FROM json_each(?))
        ORDER BY CAST(SUBSTR(code, 3) AS INTEGER) ASC, id ASC`,
      SelectAllFacetsForCampaign: `SELECT * FROM relationship_facets
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 3) AS INTEGER) ASC, id ASC`,
      SelectFacetByIdOrCode:
        'SELECT * FROM relationship_facets WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      InsertFacet: `INSERT INTO relationship_facets (
        id, campaign_id, relationship_id, code, kind, text, strength, status,
        visibility, pinned, needs_review, round_character_id, source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateFacet: `UPDATE relationship_facets
        SET kind = ?, text = ?, strength = ?, status = ?, visibility = ?, pinned = ?,
            needs_review = ?, round_character_id = ?, source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteFacet: 'DELETE FROM relationship_facets WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      DeleteAllFacetsForCampaign: 'DELETE FROM relationship_facets WHERE campaign_id = ?',
      SelectMilestonesByRelationshipIds: `SELECT * FROM relationship_milestones
        WHERE relationship_id IN (SELECT value FROM json_each(?))
        ORDER BY CASE weight WHEN 'core' THEN 0 ELSE 1 END,
          CASE WHEN turn_seq IS NULL THEN 1 ELSE 0 END,
          turn_seq DESC, created_at DESC, id DESC`,
      SelectAllMilestonesForCampaign: `SELECT * FROM relationship_milestones
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 3) AS INTEGER) ASC, id ASC`,
      SelectMilestoneByIdOrCode:
        'SELECT * FROM relationship_milestones WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      InsertMilestone: `INSERT INTO relationship_milestones (
        id, campaign_id, relationship_id, code, facet_id, day, scene_number, turn_seq,
        summary, weight, visibility, pinned, needs_review, round_character_id, source_turn_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateMilestone: `UPDATE relationship_milestones
        SET facet_id = ?, day = ?, scene_number = ?, turn_seq = ?, summary = ?, weight = ?,
            visibility = ?, pinned = ?, needs_review = ?, round_character_id = ?, source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteMilestone: 'DELETE FROM relationship_milestones WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      DeleteAllMilestonesForCampaign: 'DELETE FROM relationship_milestones WHERE campaign_id = ?',
      CountPactsPrefix: 'SELECT COUNT(*) AS total FROM character_pacts ',
      SelectPactsPrefix: 'SELECT * FROM character_pacts ',
      PactsOrderLimitSuffix: ` ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,
        CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC LIMIT ? OFFSET ?`,
      PactSearchClause: `(lower(from_label) LIKE ? ESCAPE '\\' OR lower(to_label) LIKE ? ESCAPE '\\'
        OR lower(summary) LIKE ? ESCAPE '\\' OR lower(code) LIKE ? ESCAPE '\\')`,
      SelectPactByIdOrCode: 'SELECT * FROM character_pacts WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      SelectAllPactsForCampaign: `SELECT * FROM character_pacts
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC`,
      InsertPact: `INSERT INTO character_pacts (
        id, campaign_id, code, from_kind, from_ref, from_label,
        to_kind, to_ref, to_label, summary, status, end_reason,
        visibility, pinned, source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdatePact: `UPDATE character_pacts
        SET from_kind = ?, from_ref = ?, from_label = ?,
            to_kind = ?, to_ref = ?, to_label = ?,
            summary = ?, status = ?, end_reason = ?, visibility = ?,
            pinned = ?, source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeletePact: 'DELETE FROM character_pacts WHERE campaign_id = ? AND id = ?',
      DeleteAllPactsForCampaign: 'DELETE FROM character_pacts WHERE campaign_id = ?',
      SelectTurnSnapshot: 'SELECT world_state_before_json FROM turns WHERE campaign_id = ? AND id = ?',
      SetTurnSnapshotIfNull:
        'UPDATE turns SET world_state_before_json = ? WHERE campaign_id = ? AND id = ? AND world_state_before_json IS NULL',
      ClearTurnSnapshots: 'UPDATE turns SET world_state_before_json = NULL WHERE campaign_id = ?',
      DeletePlayMadeMilestones: `DELETE FROM relationship_milestones
        WHERE campaign_id = ? AND (turn_seq > ? OR ${WorldStateStore.#MarkedByPlaySql})`,
      DeletePlayMadeFacets: `DELETE FROM relationship_facets
        WHERE campaign_id = ? AND ${WorldStateStore.#MarkedByPlaySql}`,
      DeletePlayMadeRelationships: `DELETE FROM character_relationships
        WHERE campaign_id = ? AND ${WorldStateStore.#MarkedByPlaySql}`,
      DeletePlayMadeItems: `DELETE FROM campaign_items
        WHERE campaign_id = ? AND ${WorldStateStore.#ExtractedByPlaySql}`,
      DeletePlayMadePacts: `DELETE FROM character_pacts
        WHERE campaign_id = ? AND ${WorldStateStore.#ExtractedByPlaySql}`,
      ClearRelationshipReview: 'UPDATE character_relationships SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1',
      ClearFacetReview: 'UPDATE relationship_facets SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1',
      ClearMilestoneReview: 'UPDATE relationship_milestones SET needs_review = 0 WHERE campaign_id = ? AND needs_review = 1',
      HasAnyRecords: `SELECT (
        EXISTS (SELECT 1 FROM campaign_items WHERE campaign_id = ?)
        OR EXISTS (SELECT 1 FROM character_relationships WHERE campaign_id = ?)
        OR EXISTS (SELECT 1 FROM character_pacts WHERE campaign_id = ?)
      ) AS has_any`,
      SyncDirectHolderLabel: `UPDATE campaign_items
        SET holder_label = ?, updated_at = ?
        WHERE campaign_id = ? AND holder_kind = ? AND holder_ref = ?`,
      SelectStorageItemsByOwnerPrefix: `SELECT id, holder_ref, holder_label FROM campaign_items
        WHERE campaign_id = ? AND holder_kind = 'storage' AND substr(holder_ref, 1, ?) = ?`,
      UpdateItemHolderLabelById: 'UPDATE campaign_items SET holder_label = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
      SyncItemKnowerLabel: `UPDATE campaign_item_knowers
        SET knower_label = ?
        WHERE knower_kind = ? AND knower_ref = ?
          AND item_id IN (SELECT id FROM campaign_items WHERE campaign_id = ?)`,
      SyncRelationshipKnowerLabel: `UPDATE character_relationship_knowers
        SET knower_label = ?
        WHERE knower_kind = ? AND knower_ref = ?
          AND relationship_id IN (SELECT id FROM character_relationships WHERE campaign_id = ?)`,
      SyncRelationshipFacetKnowerLabel: `UPDATE relationship_facet_knowers
        SET knower_label = ?
        WHERE knower_kind = ? AND knower_ref = ?
          AND facet_id IN (SELECT id FROM relationship_facets WHERE campaign_id = ?)`,
      SyncRelationshipMilestoneKnowerLabel: `UPDATE relationship_milestone_knowers
        SET knower_label = ?
        WHERE knower_kind = ? AND knower_ref = ?
          AND milestone_id IN (SELECT id FROM relationship_milestones WHERE campaign_id = ?)`,
      SyncPactKnowerLabel: `UPDATE character_pact_knowers
        SET knower_label = ?
        WHERE knower_kind = ? AND knower_ref = ?
          AND pact_id IN (SELECT id FROM character_pacts WHERE campaign_id = ?)`,
      SyncRelationshipFromLabel: `UPDATE character_relationships
        SET from_label = ?, updated_at = ?
        WHERE campaign_id = ? AND from_kind = ? AND from_ref = ?`,
      SyncRelationshipToLabel: `UPDATE character_relationships
        SET to_label = ?, updated_at = ?
        WHERE campaign_id = ? AND to_kind = ? AND to_ref = ?`,
      SyncPactFromLabel: `UPDATE character_pacts
        SET from_label = ?, updated_at = ?
        WHERE campaign_id = ? AND from_kind = ? AND from_ref = ?`,
      SyncPactToLabel: `UPDATE character_pacts
        SET to_label = ?, updated_at = ?
        WHERE campaign_id = ? AND to_kind = ? AND to_ref = ?`,
      DeleteCharacterItemKnowers: `DELETE FROM campaign_item_knowers
        WHERE knower_kind = 'character' AND knower_ref = ?
          AND item_id IN (SELECT id FROM campaign_items WHERE campaign_id = ?)`,
      DeleteCharacterRelationshipKnowers: `DELETE FROM character_relationship_knowers
        WHERE knower_kind = 'character' AND knower_ref = ?
          AND relationship_id IN (SELECT id FROM character_relationships WHERE campaign_id = ?)`,
      DeleteCharacterRelationshipFacetKnowers: `DELETE FROM relationship_facet_knowers
        WHERE knower_kind = 'character' AND knower_ref = ?
          AND facet_id IN (SELECT id FROM relationship_facets WHERE campaign_id = ?)`,
      DeleteCharacterRelationshipMilestoneKnowers: `DELETE FROM relationship_milestone_knowers
        WHERE knower_kind = 'character' AND knower_ref = ?
          AND milestone_id IN (SELECT id FROM relationship_milestones WHERE campaign_id = ?)`,
      DeleteCharacterPactKnowers: `DELETE FROM character_pact_knowers
        WHERE knower_kind = 'character' AND knower_ref = ?
          AND pact_id IN (SELECT id FROM character_pacts WHERE campaign_id = ?)`,
      DeleteCharacterRelationships: `DELETE FROM character_relationships
        WHERE campaign_id = ?
          AND ((from_kind = 'character' AND from_ref = ?) OR (to_kind = 'character' AND to_ref = ?))`,
      DeleteCharacterPacts: `DELETE FROM character_pacts
        WHERE campaign_id = ?
          AND ((from_kind = 'character' AND from_ref = ?) OR (to_kind = 'character' AND to_ref = ?))`,
      MarkDeletedCharacterItemsLost: `UPDATE campaign_items
        SET status = ?, end_reason = ?, updated_at = ?
        WHERE campaign_id = ?
          AND status = ?
          AND (
            (holder_kind = 'character' AND holder_ref = ?)
            OR (holder_kind = 'storage' AND substr(holder_ref, 1, ?) = ?)
          )`,
    }),
  });

  #db;
  #bumpChangeSeq;
  #runTransaction;
  #savepointCounter = 0;

  /**
   * @param {{db: import('node:sqlite').DatabaseSync, bumpChangeSeq: () => void, runTransaction?: (operation: () => unknown) => unknown}} dependencies
   * @throws {TypeError}
   */
  constructor(dependencies) {
    const settings = WorldStateStore.Settings;
    this.#assertPlainObject(dependencies, settings.Fields.Constructor, settings.AllowedConstructorKeys);
    if (
      dependencies.db === null ||
      typeof dependencies.db !== settings.ObjectType ||
      typeof dependencies.db.prepare !== settings.FunctionType ||
      typeof dependencies.db.exec !== settings.FunctionType
    ) {
      throw new TypeError(settings.Messages.DbDependencyInvalid);
    }
    if (typeof dependencies.bumpChangeSeq !== settings.FunctionType) {
      throw new TypeError(settings.Messages.BumpChangeSeqInvalid);
    }
    if (
      dependencies.runTransaction !== undefined &&
      typeof dependencies.runTransaction !== settings.FunctionType
    ) {
      throw new TypeError(settings.Messages.RunTransactionInvalid);
    }
    this.#db = dependencies.db;
    this.#bumpChangeSeq = dependencies.bumpChangeSeq;
    this.#runTransaction = dependencies.runTransaction ?? null;
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string | null, holderKind?: string | null, holderRef?: string | null, q?: string | null, page?: number, pageSize?: number}} [options]
   * @returns {{items: Array<object>, total: number, page: number, pageSize: number}}
   * @throws {TypeError | RangeError}
   */
  listItems(campaignId, options = {}) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.ListItemsOptions, settings.AllowedListItemKeys);
    const {
      status = null,
      holderKind = null,
      holderRef = null,
      q = settings.EmptyText,
      page = settings.DefaultPage,
      pageSize = settings.DefaultPageSize,
    } = options;
    const pagination = this.#validatePagination(page, pageSize);
    const clauses = [settings.Sql.CampaignIdClause];
    const params = [cleanCampaignId];

    if (status !== null && status !== settings.AllStatusFilter) {
      if (status === settings.HistoryStatusFilter) {
        clauses.push(settings.Sql.ItemStatusHistoryClause);
      } else if (ItemStatus.isValid(status)) {
        clauses.push(settings.Sql.ItemStatusEqClause);
        params.push(status);
      } else {
        throw new RangeError(`${settings.Messages.InvalidStatusFilterPrefix}${String(status)}`);
      }
    }
    if (holderKind !== null) {
      ItemHolderKind.label(holderKind);
      clauses.push(settings.Sql.ItemHolderKindClause);
      params.push(holderKind);
    }
    if (holderRef !== null) {
      const cleanRef = this.#validateNonEmptyText(holderRef, settings.Fields.HolderRef, settings.MaxRefLength);
      clauses.push(settings.Sql.ItemHolderRefClause);
      params.push(cleanRef);
    }
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      clauses.push(settings.Sql.ItemSearchClause);
      params.push(likePattern, likePattern, likePattern, likePattern, likePattern);
    }

    const whereSql = `${settings.Sql.WherePrefix}${clauses.join(settings.Sql.AndJoin)}`;
    const totalRow = this.#db.prepare(`${settings.Sql.CountItemsPrefix}${whereSql}`).get(...params);
    const rows = this.#db.prepare(
      `${settings.Sql.SelectItemsPrefix}${whereSql}${settings.Sql.ItemsOrderLimitSuffix}`,
    ).all(...params, pagination.pageSize, pagination.offset);
    return {
      items: this.#mapItems(rows),
      total: Number(totalRow.total),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} itemIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getItem(campaignId, itemIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(itemIdOrCode, settings.Fields.ItemIdOrCode, settings.MaxRefLength);
    const row = this.#db.prepare(settings.Sql.SelectItemByIdOrCode).get(cleanCampaignId, cleanLookup, cleanLookup);
    if (row === undefined) {
      return null;
    }
    return this.#mapItems([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {{name: string, description?: string, quantityText?: string, holderKind: string, holderRef: string, holderLabel: string, status?: string, endReason?: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, sourceTurnId?: string | null}} input
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createItem(campaignId, input) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(input, settings.Fields.CreateItemInput, settings.AllowedCreateItemKeys);
    const name = this.#validateNonEmptyText(input.name, settings.Fields.Name, settings.MaxNameLength);
    const description = this.#validateOptionalText(input.description, settings.Fields.Description, settings.MaxDescriptionLength);
    const quantityText = this.#validateOptionalText(input.quantityText, settings.Fields.QuantityText, settings.MaxQuantityLength);
    ItemHolderKind.label(input.holderKind);
    const holderRef = this.#validateNonEmptyText(input.holderRef, settings.Fields.HolderRef, settings.MaxRefLength);
    const holderLabel = this.#validateNonEmptyText(input.holderLabel, settings.Fields.HolderLabel, settings.MaxLabelLength);
    const status = input.status === undefined ? ItemStatus.Active : input.status;
    ItemStatus.label(status);
    const endReason = this.#validateOptionalText(input.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
    const visibility = input.visibility === undefined ? WorldStateVisibility.Public : input.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = this.#validateBoolean(input.pinned, false, settings.Fields.Pinned);
    const sourceTurnId = this.#validateOptionalId(input.sourceTurnId, settings.Fields.SourceTurnId);
    const knowers = this.#normalizeKnowers(input.knowers, settings.Fields.Knowers);

    return this.#runTx(() => {
      const code = this.#allocateCode(cleanCampaignId, settings.CounterKinds.Item);
      const itemId = randomUUID();
      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.InsertItem).run(
        itemId,
        cleanCampaignId,
        code,
        name,
        description,
        quantityText,
        input.holderKind,
        holderRef,
        holderLabel,
        status,
        endReason,
        visibility,
        pinned ? settings.One : settings.Zero,
        sourceTurnId,
        now,
        now,
      );
      this.#replaceKnowers(settings.CounterKinds.Item, itemId, knowers);
      this.#bumpChangeSeq();
      return this.getItem(cleanCampaignId, itemId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} itemIdOrCode
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  updateItem(campaignId, itemIdOrCode, patch) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(itemIdOrCode, settings.Fields.ItemIdOrCode, settings.MaxRefLength);
    this.#assertPlainObject(patch, settings.Fields.UpdateItemPatch, settings.AllowedUpdateItemKeys);
    const respectPinned = this.#validateBoolean(patch.respectPinned, false, settings.Fields.RespectPinned);

    return this.#runTx(() => {
      const existing = this.getItem(cleanCampaignId, cleanLookup);
      if (existing === null) {
        return null;
      }
      if (
        respectPinned &&
        existing.pinned &&
        settings.ProtectedItemKeys.some((protectedKey) => patch[protectedKey] !== undefined)
      ) {
        throw new ConflictError(settings.Messages.PinnedItemConflict);
      }

      const name = patch.name === undefined
        ? existing.name
        : this.#validateNonEmptyText(patch.name, settings.Fields.Name, settings.MaxNameLength);
      const description = patch.description === undefined
        ? existing.description
        : this.#validateOptionalText(patch.description, settings.Fields.Description, settings.MaxDescriptionLength);
      const quantityText = patch.quantityText === undefined
        ? existing.quantityText
        : this.#validateOptionalText(patch.quantityText, settings.Fields.QuantityText, settings.MaxQuantityLength);
      const holderKind = patch.holderKind === undefined ? existing.holderKind : patch.holderKind;
      ItemHolderKind.label(holderKind);
      const holderRef = patch.holderRef === undefined
        ? existing.holderRef
        : this.#validateNonEmptyText(patch.holderRef, settings.Fields.HolderRef, settings.MaxRefLength);
      const holderLabel = patch.holderLabel === undefined
        ? existing.holderLabel
        : this.#validateNonEmptyText(patch.holderLabel, settings.Fields.HolderLabel, settings.MaxLabelLength);
      const status = patch.status === undefined ? existing.status : patch.status;
      ItemStatus.label(status);
      const endReason = patch.endReason === undefined
        ? existing.endReason
        : this.#validateOptionalText(patch.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
      const visibility = patch.visibility === undefined ? existing.visibility : patch.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = this.#validateBoolean(patch.pinned, existing.pinned, settings.Fields.Pinned);
      const sourceTurnId = patch.sourceTurnId === undefined
        ? existing.sourceTurnId
        : this.#validateOptionalId(patch.sourceTurnId, settings.Fields.SourceTurnId);
      const nextKnowers = patch.knowers === undefined
        ? null
        : this.#normalizeKnowers(patch.knowers, settings.Fields.Knowers);

      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.UpdateItem).run(
        name,
        description,
        quantityText,
        holderKind,
        holderRef,
        holderLabel,
        status,
        endReason,
        visibility,
        pinned ? settings.One : settings.Zero,
        sourceTurnId,
        now,
        cleanCampaignId,
        existing.id,
      );
      if (nextKnowers !== null) {
        this.#replaceKnowers(settings.CounterKinds.Item, existing.id, nextKnowers);
      }
      this.#bumpChangeSeq();
      return this.getItem(cleanCampaignId, existing.id);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} itemIdOrCode
   * @param {{remainingQuantityText?: string, branches: ReadonlyArray<object>, sourceTurnId?: string | null, respectPinned?: boolean}} options
   * @returns {{parent: object, createdItems: Array<object>} | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  splitItem(campaignId, itemIdOrCode, options) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(itemIdOrCode, settings.Fields.ItemIdOrCode, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.SplitItemOptions, settings.AllowedSplitKeys);

    const remainingQuantityText = this.#validateOptionalText(
      options.remainingQuantityText,
      settings.Fields.QuantityText,
      settings.MaxQuantityLength,
    );
    const sourceTurnId = this.#validateOptionalId(options.sourceTurnId, settings.Fields.SourceTurnId);
    const respectPinned = this.#validateBoolean(options.respectPinned, false, settings.Fields.RespectPinned);
    if (!Array.isArray(options.branches)) {
      throw new TypeError(`${settings.Fields.SplitBranch}${settings.Messages.ArrayTypeSuffix}`);
    }
    if (options.branches.length === settings.Zero) {
      throw new RangeError(`${settings.Fields.SplitBranch}${settings.Messages.NonEmptyArraySuffix}`);
    }

    const validatedBranches = options.branches.map((branch) => {
      this.#assertPlainObject(branch, settings.Fields.SplitBranch, settings.AllowedSplitBranchKeys);
      ItemHolderKind.label(branch.holderKind);
      const holderRef = this.#validateNonEmptyText(branch.holderRef, settings.Fields.HolderRef, settings.MaxRefLength);
      const holderLabel = this.#validateNonEmptyText(branch.holderLabel, settings.Fields.HolderLabel, settings.MaxLabelLength);
      const quantityText = this.#validateOptionalText(branch.quantityText, settings.Fields.QuantityText, settings.MaxQuantityLength);
      const name = branch.name === undefined
        ? null
        : this.#validateNonEmptyText(branch.name, settings.Fields.Name, settings.MaxNameLength);
      const description = branch.description === undefined
        ? null
        : this.#validateOptionalText(branch.description, settings.Fields.Description, settings.MaxDescriptionLength);
      let visibility = null;
      if (branch.visibility !== undefined) {
        WorldStateVisibility.label(branch.visibility);
        visibility = branch.visibility;
      }
      const knowers = branch.knowers === undefined
        ? null
        : this.#normalizeKnowers(branch.knowers, settings.Fields.Knowers);
      const pinned = this.#validateBoolean(branch.pinned, false, settings.Fields.Pinned);
      return {
        holderKind: branch.holderKind,
        holderRef,
        holderLabel,
        quantityText,
        name,
        description,
        visibility,
        knowers,
        pinned,
      };
    });

    return this.#runTx(() => {
      const parent = this.getItem(cleanCampaignId, cleanLookup);
      if (parent === null) {
        return null;
      }
      if (respectPinned && parent.pinned) {
        throw new ConflictError(settings.Messages.PinnedItemConflict);
      }

      const retiresParent = settings.RetiredRemainingValues.includes(remainingQuantityText.toLowerCase());
      const nextParentStatus = retiresParent ? ItemStatus.Consumed : parent.status;
      const nextParentEndReason = retiresParent ? settings.SplitEndReason : parent.endReason;
      const nextParentQuantity = retiresParent ? settings.EmptyText : remainingQuantityText;
      const nextSourceTurnId = sourceTurnId ?? parent.sourceTurnId;
      const now = new Date().toISOString();

      this.#db.prepare(settings.Sql.UpdateItem).run(
        parent.name,
        parent.description,
        nextParentQuantity,
        parent.holderKind,
        parent.holderRef,
        parent.holderLabel,
        nextParentStatus,
        nextParentEndReason,
        parent.visibility,
        parent.pinned ? settings.One : settings.Zero,
        nextSourceTurnId,
        now,
        cleanCampaignId,
        parent.id,
      );

      const createdItems = [];
      const insertStmt = this.#db.prepare(settings.Sql.InsertItem);
      for (const branch of validatedBranches) {
        const childCode = this.#allocateCode(cleanCampaignId, settings.CounterKinds.Item);
        const childId = randomUUID();
        const childKnowers = branch.knowers ?? parent.knowers;
        insertStmt.run(
          childId,
          cleanCampaignId,
          childCode,
          branch.name ?? parent.name,
          branch.description ?? parent.description,
          branch.quantityText,
          branch.holderKind,
          branch.holderRef,
          branch.holderLabel,
          ItemStatus.Active,
          settings.EmptyText,
          branch.visibility ?? parent.visibility,
          branch.pinned ? settings.One : settings.Zero,
          nextSourceTurnId,
          now,
          now,
        );
        this.#replaceKnowers(settings.CounterKinds.Item, childId, childKnowers);
        createdItems.push(this.getItem(cleanCampaignId, childId));
      }

      this.#bumpChangeSeq();
      return {
        parent: this.getItem(cleanCampaignId, parent.id),
        createdItems,
      };
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} itemId
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deleteItem(campaignId, itemId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanItemId = this.#validateNonEmptyText(itemId, settings.Fields.ItemIdOrCode, settings.MaxRefLength);
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeleteItem).run(cleanCampaignId, cleanItemId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{q?: string | null, fromKind?: string | null, fromRef?: string | null, includeFaded?: boolean, page?: number, pageSize?: number}} [options]
   * @returns {{relationships: Array<object>, total: number, page: number, pageSize: number}}
   * @throws {TypeError | RangeError}
   */
  listRelationships(campaignId, options = {}) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.ListRelationshipsOptions, settings.AllowedListRelationshipKeys);
    const {
      q = settings.EmptyText,
      fromKind = null,
      fromRef = null,
      includeFaded = true,
      page = settings.DefaultPage,
      pageSize = settings.DefaultPageSize,
    } = options;
    const cleanIncludeFaded = this.#validateBoolean(includeFaded, true, settings.Fields.IncludeFaded);
    const pagination = this.#validatePagination(page, pageSize);
    const clauses = [settings.Sql.CampaignIdClause];
    const params = [cleanCampaignId];
    if (fromKind !== null) {
      EntityRefKind.label(fromKind);
      clauses.push(settings.Sql.RelationshipFromKindClause);
      params.push(fromKind);
    }
    if (fromRef !== null) {
      const cleanFromRef = this.#validateNonEmptyText(fromRef, settings.Fields.FromRef, settings.MaxRefLength);
      clauses.push(settings.Sql.RelationshipFromRefClause);
      params.push(cleanFromRef);
    }
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      clauses.push(settings.Sql.RelationshipSearchClause);
      params.push(likePattern, likePattern, likePattern, likePattern, likePattern);
    }
    const whereSql = `${settings.Sql.WherePrefix}${clauses.join(settings.Sql.AndJoin)}`;
    const totalRow = this.#db.prepare(`${settings.Sql.CountRelationshipsPrefix}${whereSql}`).get(...params);
    const rows = this.#db.prepare(
      `${settings.Sql.SelectRelationshipsPrefix}${whereSql}${settings.Sql.RelationshipsOrderLimitSuffix}`,
    ).all(...params, pagination.pageSize, pagination.offset);
    return {
      relationships: this.#mapRelationships(rows, { includeTree: true, includeFaded: cleanIncludeFaded }),
      total: Number(totalRow.total),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} fromRef
   * @param {{fromKind?: string, includeFaded?: boolean}} [options]
   * @returns {Array<object>}
   * @throws {TypeError | RangeError}
   */
  listAllOutgoingRelationships(campaignId, fromRef, options = {}) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanFromRef = this.#validateNonEmptyText(fromRef, settings.Fields.FromRef, settings.MaxRefLength);
    this.#assertPlainObject(
      options,
      settings.Fields.ListOutgoingRelationshipsOptions,
      settings.AllowedListOutgoingRelationshipKeys,
    );
    const {
      fromKind = EntityRefKind.Character,
      includeFaded = false,
    } = options;
    EntityRefKind.label(fromKind);
    const cleanIncludeFaded = this.#validateBoolean(includeFaded, false, settings.Fields.IncludeFaded);
    const collected = [];
    let page = settings.DefaultPage;
    while (true) {
      const pageResult = this.listRelationships(cleanCampaignId, {
        fromKind,
        fromRef: cleanFromRef,
        includeFaded: cleanIncludeFaded,
        page,
        pageSize: settings.MaxPageSize,
      });
      collected.push(...pageResult.relationships);
      if (
        collected.length >= pageResult.total ||
        pageResult.relationships.length === settings.Zero
      ) {
        break;
      }
      page += settings.One;
    }
    return collected;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getRelationship(campaignId, relationshipIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      relationshipIdOrCode,
      settings.Fields.RelationshipIdOrCode,
      settings.MaxRefLength,
    );
    const row = this.#db.prepare(settings.Sql.SelectRelationshipByIdOrCode).get(
      cleanCampaignId,
      cleanLookup,
      cleanLookup,
    );
    if (row === undefined) {
      return null;
    }
    return this.#mapRelationships([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getRelationshipTree(campaignId, relationshipIdOrCode) {
    return this.getRelationship(campaignId, relationshipIdOrCode);
  }

  /**
   * @param {string} campaignId
   * @param {string} fromKind
   * @param {string} fromRef
   * @param {string} toKind
   * @param {string} toRef
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getRelationshipByPair(campaignId, fromKind, fromRef, toKind, toRef) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    EntityRefKind.label(fromKind);
    const cleanFromRef = this.#validateNonEmptyText(fromRef, settings.Fields.FromRef, settings.MaxRefLength);
    EntityRefKind.label(toKind);
    const cleanToRef = this.#validateNonEmptyText(toRef, settings.Fields.ToRef, settings.MaxRefLength);
    const row = this.#db.prepare(settings.Sql.SelectRelationshipByPair).get(
      cleanCampaignId,
      fromKind,
      cleanFromRef,
      toKind,
      cleanToRef,
    );
    if (row === undefined) {
      return null;
    }
    return this.#mapRelationships([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {{fromKind: string, fromRef: string, fromLabel: string, toKind: string, toRef: string, toLabel: string, bond: string, temperature?: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, needsReview?: boolean, roundCharacterId?: string | null, sourceTurnId?: string | null, respectPinned?: boolean}} input
   * @returns {object}
   * @throws {TypeError | RangeError | ConflictError}
   */
  upsertRelationship(campaignId, input) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(input, settings.Fields.UpsertRelationshipInput, settings.AllowedUpsertRelationshipKeys);
    EntityRefKind.label(input.fromKind);
    const fromRef = this.#validateNonEmptyText(input.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
    const fromLabel = this.#validateNonEmptyText(input.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
    EntityRefKind.label(input.toKind);
    const toRef = this.#validateNonEmptyText(input.toRef, settings.Fields.ToRef, settings.MaxRefLength);
    const toLabel = this.#validateNonEmptyText(input.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
    const bond = this.#validateNonEmptyText(input.bond, settings.Fields.Bond, settings.MaxBondLength);
    const temperature = input.temperature === undefined
      ? undefined
      : this.#validateOptionalText(input.temperature, settings.Fields.Temperature, settings.MaxTemperatureLength);
    const respectPinned = this.#validateBoolean(input.respectPinned, false, settings.Fields.RespectPinned);
    const inputNeedsReview = input.needsReview === undefined
      ? undefined
      : this.#validateBoolean(input.needsReview, false, settings.Fields.NeedsReview);
    const roundCharacterId = input.roundCharacterId === undefined
      ? undefined
      : this.#validateOptionalId(input.roundCharacterId, settings.Fields.RoundCharacterId);
    const sourceTurnId = input.sourceTurnId === undefined
      ? undefined
      : this.#validateOptionalId(input.sourceTurnId, settings.Fields.SourceTurnId);
    let visibility = undefined;
    if (input.visibility !== undefined) {
      WorldStateVisibility.label(input.visibility);
      visibility = input.visibility;
    }
    const knowers = input.knowers === undefined
      ? null
      : this.#normalizeKnowers(input.knowers, settings.Fields.Knowers);

    return this.#runTx(() => {
      const existingRow = this.#db.prepare(settings.Sql.SelectRelationshipByPair).get(
        cleanCampaignId,
        input.fromKind,
        fromRef,
        input.toKind,
        toRef,
      );
      const now = new Date().toISOString();
      if (existingRow !== undefined) {
        const existing = this.#mapRelationships([existingRow], { includeTree: false })[settings.Zero];
        if (respectPinned && existing.pinned) {
          throw new ConflictError(settings.Messages.PinnedRelationshipConflict);
        }
        const nextPinned = this.#validateBoolean(input.pinned, existing.pinned, settings.Fields.Pinned);
        const nextNeedsReview = inputNeedsReview === undefined ? existing.needsReview : inputNeedsReview;
        const nextVisibility = visibility ?? existing.visibility;
        const nextTemperature = temperature === undefined ? existing.temperature : temperature;
        const nextRoundCharacterId = roundCharacterId === undefined ? existing.roundCharacterId : roundCharacterId;
        const nextSourceTurnId = sourceTurnId === undefined ? existing.sourceTurnId : sourceTurnId;
        this.#db.prepare(settings.Sql.UpdateRelationship).run(
          fromLabel,
          toLabel,
          bond,
          nextTemperature,
          nextVisibility,
          nextPinned ? settings.One : settings.Zero,
          nextNeedsReview ? settings.One : settings.Zero,
          nextRoundCharacterId,
          nextSourceTurnId,
          now,
          cleanCampaignId,
          existing.id,
        );
        if (knowers !== null) {
          this.#replaceKnowers(settings.CounterKinds.Relationship, existing.id, knowers);
        }
        this.#bumpChangeSeq();
        return this.getRelationship(cleanCampaignId, existing.id);
      }

      const relationshipId = randomUUID();
      const code = this.#allocateCode(cleanCampaignId, settings.CounterKinds.Relationship);
      const nextPinned = this.#validateBoolean(input.pinned, false, settings.Fields.Pinned);
      const nextNeedsReview = inputNeedsReview === undefined ? false : inputNeedsReview;
      const nextVisibility = visibility ?? WorldStateVisibility.Public;
      this.#db.prepare(settings.Sql.InsertRelationship).run(
        relationshipId,
        cleanCampaignId,
        code,
        input.fromKind,
        fromRef,
        fromLabel,
        input.toKind,
        toRef,
        toLabel,
        bond,
        temperature ?? settings.EmptyText,
        nextVisibility,
        nextPinned ? settings.One : settings.Zero,
        nextNeedsReview ? settings.One : settings.Zero,
        roundCharacterId ?? null,
        sourceTurnId ?? null,
        now,
        now,
      );
      this.#replaceKnowers(settings.CounterKinds.Relationship, relationshipId, knowers ?? []);
      this.#bumpChangeSeq();
      return this.getRelationship(cleanCampaignId, relationshipId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipIdOrCode
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deleteRelationship(campaignId, relationshipIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanRelationshipId = this.#validateNonEmptyText(
      relationshipIdOrCode,
      settings.Fields.RelationshipIdOrCode,
      settings.MaxRefLength,
    );
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeleteRelationship).run(
        cleanCampaignId,
        cleanRelationshipId,
        cleanRelationshipId,
      );
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} facetIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getFacet(campaignId, facetIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      facetIdOrCode,
      settings.Fields.FacetIdOrCode,
      settings.MaxRefLength,
    );
    const row = this.#db.prepare(settings.Sql.SelectFacetByIdOrCode).get(cleanCampaignId, cleanLookup, cleanLookup);
    if (row === undefined) {
      return null;
    }
    return this.#mapFacets([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipIdOrCode
   * @param {{kind: string, text: string, strength?: string, status?: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, needsReview?: boolean, roundCharacterId?: string | null, sourceTurnId?: string | null}} input
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  createFacet(campaignId, relationshipIdOrCode, input) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanRelLookup = this.#validateNonEmptyText(
      relationshipIdOrCode,
      settings.Fields.RelationshipIdOrCode,
      settings.MaxRefLength,
    );
    this.#assertPlainObject(input, settings.Fields.CreateFacetInput, settings.AllowedCreateFacetKeys);
    RelationshipFacetKind.label(input.kind);
    const text = this.#validateNonEmptyText(input.text, settings.Fields.Text, settings.MaxFacetTextLength);
    const strength = input.strength === undefined ? RelationshipFacetStrength.Steady : input.strength;
    RelationshipFacetStrength.label(strength);
    const status = input.status === undefined ? RelationshipFacetStatus.Active : input.status;
    RelationshipFacetStatus.label(status);
    const visibility = input.visibility === undefined ? WorldStateVisibility.Hidden : input.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = this.#validateBoolean(input.pinned, false, settings.Fields.Pinned);
    const needsReview = this.#validateBoolean(input.needsReview, false, settings.Fields.NeedsReview);
    const roundCharacterId = this.#validateOptionalId(input.roundCharacterId, settings.Fields.RoundCharacterId);
    const sourceTurnId = this.#validateOptionalId(input.sourceTurnId, settings.Fields.SourceTurnId);
    const knowers = this.#normalizeKnowers(input.knowers, settings.Fields.Knowers);

    return this.#runTx(() => {
      const relRow = this.#db.prepare(settings.Sql.SelectRelationshipByIdOrCode).get(
        cleanCampaignId,
        cleanRelLookup,
        cleanRelLookup,
      );
      if (relRow === undefined) {
        return null;
      }
      const facetId = randomUUID();
      const code = this.#allocateCode(cleanCampaignId, settings.CounterKinds.RelationshipFacet);
      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.InsertFacet).run(
        facetId,
        cleanCampaignId,
        relRow.id,
        code,
        input.kind,
        text,
        strength,
        status,
        visibility,
        pinned ? settings.One : settings.Zero,
        needsReview ? settings.One : settings.Zero,
        roundCharacterId,
        sourceTurnId,
        now,
        now,
      );
      this.#replaceKnowers(settings.CounterKinds.RelationshipFacet, facetId, knowers);
      this.#bumpChangeSeq();
      return this.getFacet(cleanCampaignId, facetId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} facetIdOrCode
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  updateFacet(campaignId, facetIdOrCode, patch) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      facetIdOrCode,
      settings.Fields.FacetIdOrCode,
      settings.MaxRefLength,
    );
    this.#assertPlainObject(patch, settings.Fields.UpdateFacetPatch, settings.AllowedUpdateFacetKeys);
    const respectPinned = this.#validateBoolean(patch.respectPinned, false, settings.Fields.RespectPinned);

    return this.#runTx(() => {
      const existing = this.getFacet(cleanCampaignId, cleanLookup);
      if (existing === null) {
        return null;
      }
      if (
        respectPinned &&
        existing.pinned &&
        settings.ProtectedFacetKeys.some((protectedKey) => patch[protectedKey] !== undefined)
      ) {
        throw new ConflictError(settings.Messages.PinnedFacetConflict);
      }

      const kind = patch.kind === undefined ? existing.kind : patch.kind;
      RelationshipFacetKind.label(kind);
      const text = patch.text === undefined
        ? existing.text
        : this.#validateNonEmptyText(patch.text, settings.Fields.Text, settings.MaxFacetTextLength);
      const strength = patch.strength === undefined ? existing.strength : patch.strength;
      RelationshipFacetStrength.label(strength);
      const status = patch.status === undefined ? existing.status : patch.status;
      RelationshipFacetStatus.label(status);
      const visibility = patch.visibility === undefined ? existing.visibility : patch.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = this.#validateBoolean(patch.pinned, existing.pinned, settings.Fields.Pinned);
      const needsReview = this.#validateBoolean(patch.needsReview, existing.needsReview, settings.Fields.NeedsReview);
      const roundCharacterId = patch.roundCharacterId === undefined
        ? existing.roundCharacterId
        : this.#validateOptionalId(patch.roundCharacterId, settings.Fields.RoundCharacterId);
      const sourceTurnId = patch.sourceTurnId === undefined
        ? existing.sourceTurnId
        : this.#validateOptionalId(patch.sourceTurnId, settings.Fields.SourceTurnId);
      const nextKnowers = patch.knowers === undefined
        ? null
        : this.#normalizeKnowers(patch.knowers, settings.Fields.Knowers);

      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.UpdateFacet).run(
        kind,
        text,
        strength,
        status,
        visibility,
        pinned ? settings.One : settings.Zero,
        needsReview ? settings.One : settings.Zero,
        roundCharacterId,
        sourceTurnId,
        now,
        cleanCampaignId,
        existing.id,
      );
      if (nextKnowers !== null) {
        this.#replaceKnowers(settings.CounterKinds.RelationshipFacet, existing.id, nextKnowers);
      }
      this.#bumpChangeSeq();
      return this.getFacet(cleanCampaignId, existing.id);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} facetIdOrCode
   * @param {{roundCharacterId?: string | null, sourceTurnId?: string | null, respectPinned?: boolean, needsReview?: boolean}} [options]
   * @returns {object | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  fadeFacet(campaignId, facetIdOrCode, options = {}) {
    const settings = WorldStateStore.Settings;
    this.#assertPlainObject(options, settings.Fields.FadeFacetOptions, settings.AllowedFadeFacetKeys);
    const patch = {
      status: RelationshipFacetStatus.Faded,
      respectPinned: this.#validateBoolean(options.respectPinned, false, settings.Fields.RespectPinned),
    };
    if (options.roundCharacterId !== undefined) {
      patch.roundCharacterId = options.roundCharacterId;
    }
    if (options.sourceTurnId !== undefined) {
      patch.sourceTurnId = options.sourceTurnId;
    }
    if (options.needsReview !== undefined) {
      patch.needsReview = options.needsReview;
    }
    return this.updateFacet(campaignId, facetIdOrCode, patch);
  }

  /**
   * @param {string} campaignId
   * @param {string} facetIdOrCode
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deleteFacet(campaignId, facetIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      facetIdOrCode,
      settings.Fields.FacetIdOrCode,
      settings.MaxRefLength,
    );
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeleteFacet).run(cleanCampaignId, cleanLookup, cleanLookup);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} milestoneIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getMilestone(campaignId, milestoneIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      milestoneIdOrCode,
      settings.Fields.MilestoneIdOrCode,
      settings.MaxRefLength,
    );
    const row = this.#db.prepare(settings.Sql.SelectMilestoneByIdOrCode).get(cleanCampaignId, cleanLookup, cleanLookup);
    if (row === undefined) {
      return null;
    }
    return this.#mapMilestones([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipIdOrCode
   * @param {{facetId?: string | null, day?: number | null, sceneNumber?: number | null, turnSeq?: number | null, summary: string, weight?: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, needsReview?: boolean, roundCharacterId?: string | null, sourceTurnId?: string | null}} input
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  createMilestone(campaignId, relationshipIdOrCode, input) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanRelLookup = this.#validateNonEmptyText(
      relationshipIdOrCode,
      settings.Fields.RelationshipIdOrCode,
      settings.MaxRefLength,
    );
    this.#assertPlainObject(input, settings.Fields.CreateMilestoneInput, settings.AllowedCreateMilestoneKeys);
    const summary = this.#validateNonEmptyText(
      input.summary,
      settings.Fields.Summary,
      settings.MaxMilestoneSummaryLength,
    );
    const weight = input.weight === undefined ? RelationshipMilestoneWeight.Notable : input.weight;
    RelationshipMilestoneWeight.label(weight);
    const visibility = input.visibility === undefined ? WorldStateVisibility.Hidden : input.visibility;
    WorldStateVisibility.label(visibility);
    const day = this.#validateOptionalInteger(input.day, settings.One, settings.Fields.Day);
    const sceneNumber = this.#validateOptionalInteger(input.sceneNumber, settings.One, settings.Fields.SceneNumber);
    const turnSeq = this.#validateOptionalInteger(input.turnSeq, settings.Zero, settings.Fields.TurnSeq);
    const pinned = this.#validateBoolean(input.pinned, false, settings.Fields.Pinned);
    const needsReview = this.#validateBoolean(input.needsReview, false, settings.Fields.NeedsReview);
    const roundCharacterId = this.#validateOptionalId(input.roundCharacterId, settings.Fields.RoundCharacterId);
    const sourceTurnId = this.#validateOptionalId(input.sourceTurnId, settings.Fields.SourceTurnId);
    const rawFacetId = this.#validateOptionalId(input.facetId, settings.Fields.FacetId);
    const knowers = this.#normalizeKnowers(input.knowers, settings.Fields.Knowers);

    return this.#runTx(() => {
      const relRow = this.#db.prepare(settings.Sql.SelectRelationshipByIdOrCode).get(
        cleanCampaignId,
        cleanRelLookup,
        cleanRelLookup,
      );
      if (relRow === undefined) {
        return null;
      }
      const resolvedFacetId = this.#resolveFacetOnRelationship(cleanCampaignId, relRow.id, rawFacetId);
      const milestoneId = randomUUID();
      const code = this.#allocateCode(cleanCampaignId, settings.CounterKinds.RelationshipMilestone);
      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.InsertMilestone).run(
        milestoneId,
        cleanCampaignId,
        relRow.id,
        code,
        resolvedFacetId,
        day,
        sceneNumber,
        turnSeq,
        summary,
        weight,
        visibility,
        pinned ? settings.One : settings.Zero,
        needsReview ? settings.One : settings.Zero,
        roundCharacterId,
        sourceTurnId,
        now,
        now,
      );
      this.#replaceKnowers(settings.CounterKinds.RelationshipMilestone, milestoneId, knowers);
      this.#bumpChangeSeq();
      return this.getMilestone(cleanCampaignId, milestoneId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} milestoneIdOrCode
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  updateMilestone(campaignId, milestoneIdOrCode, patch) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      milestoneIdOrCode,
      settings.Fields.MilestoneIdOrCode,
      settings.MaxRefLength,
    );
    this.#assertPlainObject(patch, settings.Fields.UpdateMilestonePatch, settings.AllowedUpdateMilestoneKeys);
    const respectPinned = this.#validateBoolean(patch.respectPinned, false, settings.Fields.RespectPinned);

    return this.#runTx(() => {
      const existing = this.getMilestone(cleanCampaignId, cleanLookup);
      if (existing === null) {
        return null;
      }
      if (
        respectPinned &&
        existing.pinned &&
        settings.ProtectedMilestoneKeys.some((protectedKey) => patch[protectedKey] !== undefined)
      ) {
        throw new ConflictError(settings.Messages.PinnedMilestoneConflict);
      }

      const facetId = patch.facetId === undefined
        ? existing.facetId
        : this.#resolveFacetOnRelationship(
            cleanCampaignId,
            existing.relationshipId,
            this.#validateOptionalId(patch.facetId, settings.Fields.FacetId),
          );
      const day = patch.day === undefined
        ? existing.day
        : this.#validateOptionalInteger(patch.day, settings.One, settings.Fields.Day);
      const sceneNumber = patch.sceneNumber === undefined
        ? existing.sceneNumber
        : this.#validateOptionalInteger(patch.sceneNumber, settings.One, settings.Fields.SceneNumber);
      const turnSeq = patch.turnSeq === undefined
        ? existing.turnSeq
        : this.#validateOptionalInteger(patch.turnSeq, settings.Zero, settings.Fields.TurnSeq);
      const summary = patch.summary === undefined
        ? existing.summary
        : this.#validateNonEmptyText(patch.summary, settings.Fields.Summary, settings.MaxMilestoneSummaryLength);
      const weight = patch.weight === undefined ? existing.weight : patch.weight;
      RelationshipMilestoneWeight.label(weight);
      const visibility = patch.visibility === undefined ? existing.visibility : patch.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = this.#validateBoolean(patch.pinned, existing.pinned, settings.Fields.Pinned);
      const needsReview = this.#validateBoolean(patch.needsReview, existing.needsReview, settings.Fields.NeedsReview);
      const roundCharacterId = patch.roundCharacterId === undefined
        ? existing.roundCharacterId
        : this.#validateOptionalId(patch.roundCharacterId, settings.Fields.RoundCharacterId);
      const sourceTurnId = patch.sourceTurnId === undefined
        ? existing.sourceTurnId
        : this.#validateOptionalId(patch.sourceTurnId, settings.Fields.SourceTurnId);
      const nextKnowers = patch.knowers === undefined
        ? null
        : this.#normalizeKnowers(patch.knowers, settings.Fields.Knowers);

      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.UpdateMilestone).run(
        facetId,
        day,
        sceneNumber,
        turnSeq,
        summary,
        weight,
        visibility,
        pinned ? settings.One : settings.Zero,
        needsReview ? settings.One : settings.Zero,
        roundCharacterId,
        sourceTurnId,
        now,
        cleanCampaignId,
        existing.id,
      );
      if (nextKnowers !== null) {
        this.#replaceKnowers(settings.CounterKinds.RelationshipMilestone, existing.id, nextKnowers);
      }
      this.#bumpChangeSeq();
      return this.getMilestone(cleanCampaignId, existing.id);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} milestoneIdOrCode
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deleteMilestone(campaignId, milestoneIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(
      milestoneIdOrCode,
      settings.Fields.MilestoneIdOrCode,
      settings.MaxRefLength,
    );
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeleteMilestone).run(cleanCampaignId, cleanLookup, cleanLookup);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{status?: string | null, q?: string | null, page?: number, pageSize?: number}} [options]
   * @returns {{pacts: Array<object>, total: number, page: number, pageSize: number}}
   * @throws {TypeError | RangeError}
   */
  listPacts(campaignId, options = {}) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.ListPactsOptions, settings.AllowedListPactKeys);
    const {
      status = null,
      q = settings.EmptyText,
      page = settings.DefaultPage,
      pageSize = settings.DefaultPageSize,
    } = options;
    const pagination = this.#validatePagination(page, pageSize);
    const clauses = [settings.Sql.CampaignIdClause];
    const params = [cleanCampaignId];

    if (status !== null && status !== settings.AllStatusFilter) {
      if (status === settings.HistoryStatusFilter) {
        clauses.push(settings.Sql.ItemStatusHistoryClause);
      } else if (PactStatus.isValid(status)) {
        clauses.push(settings.Sql.ItemStatusEqClause);
        params.push(status);
      } else {
        throw new RangeError(`${settings.Messages.InvalidStatusFilterPrefix}${String(status)}`);
      }
    }
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      clauses.push(settings.Sql.PactSearchClause);
      params.push(likePattern, likePattern, likePattern, likePattern);
    }

    const whereSql = `${settings.Sql.WherePrefix}${clauses.join(settings.Sql.AndJoin)}`;
    const totalRow = this.#db.prepare(`${settings.Sql.CountPactsPrefix}${whereSql}`).get(...params);
    const rows = this.#db.prepare(
      `${settings.Sql.SelectPactsPrefix}${whereSql}${settings.Sql.PactsOrderLimitSuffix}`,
    ).all(...params, pagination.pageSize, pagination.offset);
    return {
      pacts: this.#mapPacts(rows),
      total: Number(totalRow.total),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
  }

  /**
   * @param {string} campaignId
   * @param {string} pactIdOrCode
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  getPact(campaignId, pactIdOrCode) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(pactIdOrCode, settings.Fields.PactIdOrCode, settings.MaxRefLength);
    const row = this.#db.prepare(settings.Sql.SelectPactByIdOrCode).get(cleanCampaignId, cleanLookup, cleanLookup);
    if (row === undefined) {
      return null;
    }
    return this.#mapPacts([row])[settings.Zero];
  }

  /**
   * @param {string} campaignId
   * @param {{fromKind: string, fromRef: string, fromLabel: string, toKind: string, toRef: string, toLabel: string, summary: string, status?: string, endReason?: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, sourceTurnId?: string | null}} input
   * @returns {object}
   * @throws {TypeError | RangeError}
   */
  createPact(campaignId, input) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(input, settings.Fields.CreatePactInput, settings.AllowedCreatePactKeys);
    EntityRefKind.label(input.fromKind);
    const fromRef = this.#validateNonEmptyText(input.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
    const fromLabel = this.#validateNonEmptyText(input.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
    EntityRefKind.label(input.toKind);
    const toRef = this.#validateNonEmptyText(input.toRef, settings.Fields.ToRef, settings.MaxRefLength);
    const toLabel = this.#validateNonEmptyText(input.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
    const summary = this.#validateNonEmptyText(input.summary, settings.Fields.Summary, settings.MaxSummaryLength);
    const status = input.status === undefined ? PactStatus.Active : input.status;
    PactStatus.label(status);
    const endReason = this.#validateOptionalText(input.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
    const visibility = input.visibility === undefined ? WorldStateVisibility.Public : input.visibility;
    WorldStateVisibility.label(visibility);
    const pinned = this.#validateBoolean(input.pinned, false, settings.Fields.Pinned);
    const sourceTurnId = this.#validateOptionalId(input.sourceTurnId, settings.Fields.SourceTurnId);
    const knowers = this.#normalizeKnowers(input.knowers, settings.Fields.Knowers);

    return this.#runTx(() => {
      const pactId = randomUUID();
      const code = this.#allocateCode(cleanCampaignId, settings.CounterKinds.Pact);
      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.InsertPact).run(
        pactId,
        cleanCampaignId,
        code,
        input.fromKind,
        fromRef,
        fromLabel,
        input.toKind,
        toRef,
        toLabel,
        summary,
        status,
        endReason,
        visibility,
        pinned ? settings.One : settings.Zero,
        sourceTurnId,
        now,
        now,
      );
      this.#replaceKnowers(settings.CounterKinds.Pact, pactId, knowers);
      this.#bumpChangeSeq();
      return this.getPact(cleanCampaignId, pactId);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} pactIdOrCode
   * @param {Record<string, unknown>} patch
   * @returns {object | null}
   * @throws {TypeError | RangeError | ConflictError}
   */
  updatePact(campaignId, pactIdOrCode, patch) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanLookup = this.#validateNonEmptyText(pactIdOrCode, settings.Fields.PactIdOrCode, settings.MaxRefLength);
    this.#assertPlainObject(patch, settings.Fields.UpdatePactPatch, settings.AllowedUpdatePactKeys);
    const respectPinned = this.#validateBoolean(patch.respectPinned, false, settings.Fields.RespectPinned);

    return this.#runTx(() => {
      const existing = this.getPact(cleanCampaignId, cleanLookup);
      if (existing === null) {
        return null;
      }
      if (
        respectPinned &&
        existing.pinned &&
        settings.ProtectedPactKeys.some((protectedKey) => patch[protectedKey] !== undefined)
      ) {
        throw new ConflictError(settings.Messages.PinnedPactConflict);
      }

      const fromKind = patch.fromKind === undefined ? existing.fromKind : patch.fromKind;
      EntityRefKind.label(fromKind);
      const fromRef = patch.fromRef === undefined
        ? existing.fromRef
        : this.#validateNonEmptyText(patch.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
      const fromLabel = patch.fromLabel === undefined
        ? existing.fromLabel
        : this.#validateNonEmptyText(patch.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
      const toKind = patch.toKind === undefined ? existing.toKind : patch.toKind;
      EntityRefKind.label(toKind);
      const toRef = patch.toRef === undefined
        ? existing.toRef
        : this.#validateNonEmptyText(patch.toRef, settings.Fields.ToRef, settings.MaxRefLength);
      const toLabel = patch.toLabel === undefined
        ? existing.toLabel
        : this.#validateNonEmptyText(patch.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
      const summary = patch.summary === undefined
        ? existing.summary
        : this.#validateNonEmptyText(patch.summary, settings.Fields.Summary, settings.MaxSummaryLength);
      const status = patch.status === undefined ? existing.status : patch.status;
      PactStatus.label(status);
      const endReason = patch.endReason === undefined
        ? existing.endReason
        : this.#validateOptionalText(patch.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
      const visibility = patch.visibility === undefined ? existing.visibility : patch.visibility;
      WorldStateVisibility.label(visibility);
      const pinned = this.#validateBoolean(patch.pinned, existing.pinned, settings.Fields.Pinned);
      const sourceTurnId = patch.sourceTurnId === undefined
        ? existing.sourceTurnId
        : this.#validateOptionalId(patch.sourceTurnId, settings.Fields.SourceTurnId);
      const nextKnowers = patch.knowers === undefined
        ? null
        : this.#normalizeKnowers(patch.knowers, settings.Fields.Knowers);

      const now = new Date().toISOString();
      this.#db.prepare(settings.Sql.UpdatePact).run(
        fromKind,
        fromRef,
        fromLabel,
        toKind,
        toRef,
        toLabel,
        summary,
        status,
        endReason,
        visibility,
        pinned ? settings.One : settings.Zero,
        sourceTurnId,
        now,
        cleanCampaignId,
        existing.id,
      );
      if (nextKnowers !== null) {
        this.#replaceKnowers(settings.CounterKinds.Pact, existing.id, nextKnowers);
      }
      this.#bumpChangeSeq();
      return this.getPact(cleanCampaignId, existing.id);
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} pactId
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deletePact(campaignId, pactId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanPactId = this.#validateNonEmptyText(pactId, settings.Fields.PactIdOrCode, settings.MaxRefLength);
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeletePact).run(cleanCampaignId, cleanPactId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
        return true;
      }
      return false;
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} targetCode
   * @param {{knowerKind: string, knowerRef: string, knowerLabel: string}} knower
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  addKnower(campaignId, targetCode, knower) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanCode = this.#validateNonEmptyText(targetCode, settings.Fields.TargetCode, settings.MaxRefLength);
    const [validatedKnower] = this.#normalizeKnowers([knower], settings.Fields.Knower);
    let targetKind = null;
    if (settings.CodePatterns.item.test(cleanCode)) {
      targetKind = settings.CounterKinds.Item;
    } else if (settings.CodePatterns.relationship_facet.test(cleanCode)) {
      targetKind = settings.CounterKinds.RelationshipFacet;
    } else if (settings.CodePatterns.relationship_milestone.test(cleanCode)) {
      targetKind = settings.CounterKinds.RelationshipMilestone;
    } else if (settings.CodePatterns.relationship.test(cleanCode)) {
      targetKind = settings.CounterKinds.Relationship;
    } else if (settings.CodePatterns.pact.test(cleanCode)) {
      targetKind = settings.CounterKinds.Pact;
    } else {
      throw new RangeError(`${settings.Messages.InvalidTargetCodePrefix}${cleanCode}`);
    }

    return this.#runTx(() => {
      let targetRow = null;
      if (targetKind === settings.CounterKinds.Item) {
        targetRow = this.getItem(cleanCampaignId, cleanCode);
      } else if (targetKind === settings.CounterKinds.RelationshipFacet) {
        targetRow = this.getFacet(cleanCampaignId, cleanCode);
      } else if (targetKind === settings.CounterKinds.RelationshipMilestone) {
        targetRow = this.getMilestone(cleanCampaignId, cleanCode);
      } else if (targetKind === settings.CounterKinds.Relationship) {
        targetRow = this.getRelationship(cleanCampaignId, cleanCode);
      } else {
        targetRow = this.getPact(cleanCampaignId, cleanCode);
      }
      if (targetRow === null) {
        return false;
      }
      const result = this.#db.prepare(settings.Sql.InsertKnowerByKind[targetKind]).run(
        targetRow.id,
        validatedKnower.knowerKind,
        validatedKnower.knowerRef,
        validatedKnower.knowerLabel,
      );
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
      }
      return true;
    });
  }

  /**
   * @param {string} campaignId
   * @param {{deltas: ReadonlyArray<object>, context?: {characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>}, snapshotTurnId?: string | null, sceneAttendees?: ReadonlyArray<object>}} options
   * @returns {Readonly<{appliedCount: number, skippedPinnedCount: number, skippedMissingCount: number}>}
   * @throws {TypeError | RangeError}
   */
  applyStructuredDeltas(campaignId, options) {
    const settings = WorldStateStore.Settings;
    const deltaTypes = WorldStateStore.DeltaType;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.ApplyDeltasOptions, settings.AllowedApplyDeltaOptionsKeys);
    if (!Array.isArray(options.deltas)) {
      throw new TypeError(`${settings.Fields.Delta}${settings.Messages.ArrayTypeSuffix}`);
    }
    const validatedContext = WorldStateEntityResolver.normalizeContext(options.context);
    const snapshotTurnId = this.#validateOptionalId(options.snapshotTurnId, settings.Fields.SnapshotTurnId);
    const rawAttendees = options.sceneAttendees === undefined ? [] : options.sceneAttendees;
    if (!Array.isArray(rawAttendees)) {
      throw new TypeError(`${settings.Fields.Attendee}${settings.Messages.ArrayTypeSuffix}`);
    }
    const defaultHiddenKnowers = [];
    const seenAttendeeKeys = new Set();
    for (const rawAttendee of rawAttendees) {
      this.#assertPlainObject(rawAttendee, settings.Fields.Attendee, settings.AllowedAttendeeKeys);
      const attendeeKind = rawAttendee.knowerKind ?? rawAttendee.kind;
      const attendeeRef = rawAttendee.knowerRef ?? rawAttendee.ref;
      const attendeeLabel = rawAttendee.knowerLabel ?? rawAttendee.label;
      EntityRefKind.label(attendeeKind);
      const cleanRef = this.#validateNonEmptyText(attendeeRef, settings.Fields.KnowerRef, settings.MaxRefLength);
      const cleanLabel = this.#validateNonEmptyText(attendeeLabel, settings.Fields.KnowerLabel, settings.MaxLabelLength);
      const dedupeKey = `${attendeeKind}${settings.Colon}${cleanRef}`;
      if (!seenAttendeeKeys.has(dedupeKey)) {
        seenAttendeeKeys.add(dedupeKey);
        defaultHiddenKnowers.push(Object.freeze({
          knowerKind: attendeeKind,
          knowerRef: cleanRef,
          knowerLabel: cleanLabel,
        }));
      }
    }

    for (const delta of options.deltas) {
      this.#assertPlainObject(delta, settings.Fields.Delta, null);
      if (typeof delta.type !== settings.StringType || !Object.hasOwn(settings.AllowedDeltaKeysByType, delta.type)) {
        throw new RangeError(`${settings.Messages.UnknownDeltaTypePrefix}${String(delta.type)}`);
      }
      this.#assertPlainObject(delta, settings.Fields.Delta, settings.AllowedDeltaKeysByType[delta.type]);
    }

    if (options.deltas.length === settings.Zero) {
      return Object.freeze({
        appliedCount: settings.Zero,
        skippedPinnedCount: settings.Zero,
        skippedMissingCount: settings.Zero,
      });
    }

    return this.#runTx(() => {
      if (snapshotTurnId !== null) {
        const turnRow = this.#db.prepare(settings.Sql.SelectTurnSnapshot).get(cleanCampaignId, snapshotTurnId);
        if (turnRow !== undefined && turnRow.world_state_before_json === null) {
          const snapshotJson = JSON.stringify(this.captureSnapshot(cleanCampaignId));
          this.#db.prepare(settings.Sql.SetTurnSnapshotIfNull).run(snapshotJson, cleanCampaignId, snapshotTurnId);
        }
      }

      let appliedCount = settings.Zero;
      let skippedPinnedCount = settings.Zero;
      let skippedMissingCount = settings.Zero;

      for (const delta of options.deltas) {
        const effectiveTurnId = delta.sourceTurnId ?? snapshotTurnId;
        switch (delta.type) {
          case deltaTypes.ItemAdd: {
            const resolvedHolder = delta.holder !== undefined
              ? WorldStateEntityResolver.resolveHolder(delta.holder, validatedContext)
              : {
                  holderKind: delta.holderKind,
                  holderRef: delta.holderRef,
                  holderLabel: delta.holderLabel,
                };
            const visibility = delta.visibility ?? (
              delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
            );
            const knowers = delta.knowers !== undefined
              ? this.#normalizeKnowers(delta.knowers, settings.Fields.Knowers)
              : (visibility === WorldStateVisibility.Hidden ? defaultHiddenKnowers : []);
            this.createItem(cleanCampaignId, {
              name: delta.name,
              description: delta.description ?? delta.notes ?? settings.EmptyText,
              quantityText: delta.quantityText ?? settings.EmptyText,
              holderKind: resolvedHolder.holderKind,
              holderRef: resolvedHolder.holderRef,
              holderLabel: resolvedHolder.holderLabel,
              visibility,
              knowers,
              sourceTurnId: effectiveTurnId,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.ItemMove: {
            const targetItem = this.getItem(cleanCampaignId, delta.itemId ?? delta.code);
            if (targetItem === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetItem.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            const resolvedHolder = delta.holder !== undefined
              ? WorldStateEntityResolver.resolveHolder(delta.holder, validatedContext)
              : {
                  holderKind: delta.holderKind,
                  holderRef: delta.holderRef,
                  holderLabel: delta.holderLabel,
                };
            const movePatch = {
              holderKind: resolvedHolder.holderKind,
              holderRef: resolvedHolder.holderRef,
              holderLabel: resolvedHolder.holderLabel,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            };
            if (delta.description !== undefined) {
              movePatch.description = delta.description;
            } else if (delta.notes !== undefined) {
              movePatch.description = delta.notes;
            }
            if (delta.quantityText !== undefined) {
              movePatch.quantityText = delta.quantityText;
            }
            this.updateItem(cleanCampaignId, targetItem.id, movePatch);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.ItemSplit: {
            const targetItem = this.getItem(cleanCampaignId, delta.itemId ?? delta.code);
            if (targetItem === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetItem.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            if (!Array.isArray(delta.branches)) {
              throw new TypeError(`${settings.Fields.DeltaBranch}${settings.Messages.ArrayTypeSuffix}`);
            }
            const resolvedBranches = delta.branches.map((branch) => {
              this.#assertPlainObject(branch, settings.Fields.DeltaBranch, settings.AllowedDeltaBranchKeys);
              const resolvedHolder = branch.holder !== undefined
                ? WorldStateEntityResolver.resolveHolder(branch.holder, validatedContext)
                : {
                    holderKind: branch.holderKind,
                    holderRef: branch.holderRef,
                    holderLabel: branch.holderLabel,
                  };
              const mappedBranch = {
                holderKind: resolvedHolder.holderKind,
                holderRef: resolvedHolder.holderRef,
                holderLabel: resolvedHolder.holderLabel,
                quantityText: branch.quantityText ?? branch.notes ?? settings.EmptyText,
              };
              if (branch.name !== undefined) {
                mappedBranch.name = branch.name;
              }
              if (branch.description !== undefined) {
                mappedBranch.description = branch.description;
              }
              if (branch.visibility !== undefined) {
                mappedBranch.visibility = branch.visibility;
              }
              if (branch.knowers !== undefined) {
                mappedBranch.knowers = branch.knowers;
              }
              return mappedBranch;
            });
            this.splitItem(cleanCampaignId, targetItem.id, {
              remainingQuantityText: delta.remainingQuantityText ?? delta.remaining ?? settings.EmptyText,
              branches: resolvedBranches,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.ItemUpdate: {
            const targetItem = this.getItem(cleanCampaignId, delta.itemId ?? delta.code);
            if (targetItem === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetItem.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            const updatePatch = {
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            };
            if (delta.name !== undefined) {
              updatePatch.name = delta.name;
            }
            if (delta.description !== undefined) {
              updatePatch.description = delta.description;
            } else if (delta.notes !== undefined && delta.quantityText === undefined) {
              updatePatch.description = delta.notes;
            }
            if (delta.quantityText !== undefined) {
              updatePatch.quantityText = delta.quantityText;
            }
            this.updateItem(cleanCampaignId, targetItem.id, updatePatch);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.ItemRemove: {
            const targetItem = this.getItem(cleanCampaignId, delta.itemId ?? delta.code);
            if (targetItem === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetItem.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            this.updateItem(cleanCampaignId, targetItem.id, {
              status: delta.status,
              endReason: delta.endReason ?? delta.reason ?? settings.EmptyText,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.ItemReveal:
          case deltaTypes.ItemConceal: {
            const targetItem = this.getItem(cleanCampaignId, delta.itemId ?? delta.code);
            if (targetItem === null) {
              skippedMissingCount += settings.One;
              break;
            }
            this.#applyVisibilityDelta(
              settings.CounterKinds.Item,
              cleanCampaignId,
              targetItem,
              delta,
              validatedContext,
            );
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationRoot: {
            const fromEntity = WorldStateEntityResolver.resolveEntity(delta.from, validatedContext);
            const toEntity = WorldStateEntityResolver.resolveEntity(delta.to, validatedContext);
            const existingRow = this.#db.prepare(settings.Sql.SelectRelationshipByPair).get(
              cleanCampaignId,
              fromEntity.kind,
              fromEntity.ref,
              toEntity.kind,
              toEntity.ref,
            );
            if (existingRow !== undefined && Number(existingRow.pinned) === settings.One) {
              skippedPinnedCount += settings.One;
              break;
            }
            const relationInput = {
              fromKind: fromEntity.kind,
              fromRef: fromEntity.ref,
              fromLabel: fromEntity.label,
              toKind: toEntity.kind,
              toRef: toEntity.ref,
              toLabel: toEntity.label,
              bond: delta.bond,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            };
            if (delta.temperature !== undefined) {
              relationInput.temperature = delta.temperature;
            }
            if (existingRow === undefined || delta.visibility !== undefined || delta.hidden !== undefined) {
              relationInput.visibility = delta.visibility ?? (
                delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
              );
            }
            if (delta.knowers !== undefined) {
              relationInput.knowers = delta.knowers;
            } else if (existingRow === undefined && relationInput.visibility === WorldStateVisibility.Hidden) {
              relationInput.knowers = defaultHiddenKnowers;
            }
            this.upsertRelationship(cleanCampaignId, relationInput);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationFacetAdd: {
            const targetRelationship = this.#resolveRelationshipTarget(cleanCampaignId, delta, validatedContext);
            if (targetRelationship === null) {
              skippedMissingCount += settings.One;
              break;
            }
            const visibility = delta.visibility ?? (
              delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
            );
            const knowers = delta.knowers !== undefined
              ? this.#normalizeKnowers(delta.knowers, settings.Fields.Knowers)
              : (visibility === WorldStateVisibility.Hidden ? defaultHiddenKnowers : []);
            const facetInput = {
              kind: delta.kind,
              text: delta.text,
              visibility,
              knowers,
              sourceTurnId: effectiveTurnId,
            };
            if (delta.strength !== undefined) {
              facetInput.strength = delta.strength;
            }
            this.createFacet(cleanCampaignId, targetRelationship.id, facetInput);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationFacetUpdate: {
            const targetFacet = this.getFacet(cleanCampaignId, delta.facetId ?? delta.code);
            if (targetFacet === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetFacet.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            const facetPatch = {
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            };
            if (delta.kind !== undefined) {
              facetPatch.kind = delta.kind;
            }
            if (delta.text !== undefined) {
              facetPatch.text = delta.text;
            }
            if (delta.strength !== undefined) {
              facetPatch.strength = delta.strength;
            }
            if (delta.visibility !== undefined || delta.hidden !== undefined) {
              facetPatch.visibility = delta.visibility ?? (
                delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
              );
            }
            if (delta.knowers !== undefined) {
              facetPatch.knowers = delta.knowers;
            }
            this.updateFacet(cleanCampaignId, targetFacet.id, facetPatch);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationFacetFade: {
            const targetFacet = this.getFacet(cleanCampaignId, delta.facetId ?? delta.code);
            if (targetFacet === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetFacet.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            this.fadeFacet(cleanCampaignId, targetFacet.id, {
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationMilestone: {
            const targetRelationship = this.#resolveRelationshipTarget(cleanCampaignId, delta, validatedContext);
            if (targetRelationship === null) {
              skippedMissingCount += settings.One;
              break;
            }
            const visibility = delta.visibility ?? (
              delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
            );
            const knowers = delta.knowers !== undefined
              ? this.#normalizeKnowers(delta.knowers, settings.Fields.Knowers)
              : (visibility === WorldStateVisibility.Hidden ? defaultHiddenKnowers : []);
            let resolvedFacetId = null;
            const rawFacetLookup = delta.facetId ?? delta.facetCode;
            if (typeof rawFacetLookup === settings.StringType && rawFacetLookup.trim().length > settings.Zero) {
              const foundFacet = this.getFacet(cleanCampaignId, rawFacetLookup);
              if (foundFacet !== null && foundFacet.relationshipId === targetRelationship.id) {
                resolvedFacetId = foundFacet.id;
              }
            }
            const milestoneInput = {
              summary: delta.summary,
              facetId: resolvedFacetId,
              visibility,
              knowers,
              sourceTurnId: effectiveTurnId,
            };
            if (delta.weight !== undefined) {
              milestoneInput.weight = delta.weight;
            }
            if (delta.day !== undefined) {
              milestoneInput.day = delta.day;
            }
            if (delta.sceneNumber !== undefined) {
              milestoneInput.sceneNumber = delta.sceneNumber;
            }
            if (delta.turnSeq !== undefined) {
              milestoneInput.turnSeq = delta.turnSeq;
            }
            this.createMilestone(cleanCampaignId, targetRelationship.id, milestoneInput);
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.RelationReveal:
          case deltaTypes.RelationConceal: {
            const codeLookup = typeof delta.code === settings.StringType ? delta.code.trim() : settings.EmptyText;
            let targetKind = settings.CounterKinds.Relationship;
            let targetRow = null;
            if (codeLookup.length > settings.Zero && settings.CodePatterns.relationship_facet.test(codeLookup)) {
              targetKind = settings.CounterKinds.RelationshipFacet;
              targetRow = this.getFacet(cleanCampaignId, codeLookup);
            } else if (codeLookup.length > settings.Zero && settings.CodePatterns.relationship_milestone.test(codeLookup)) {
              targetKind = settings.CounterKinds.RelationshipMilestone;
              targetRow = this.getMilestone(cleanCampaignId, codeLookup);
            } else {
              targetRow = this.#resolveRelationshipTarget(cleanCampaignId, delta, validatedContext);
            }
            if (targetRow === null) {
              skippedMissingCount += settings.One;
              break;
            }
            this.#applyVisibilityDelta(
              targetKind,
              cleanCampaignId,
              targetRow,
              delta,
              validatedContext,
            );
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.PactAdd: {
            const fromEntity = WorldStateEntityResolver.resolveEntity(delta.from, validatedContext);
            const toEntity = WorldStateEntityResolver.resolveEntity(delta.to, validatedContext);
            const visibility = delta.visibility ?? (
              delta.hidden === true ? WorldStateVisibility.Hidden : WorldStateVisibility.Public
            );
            const knowers = delta.knowers !== undefined
              ? this.#normalizeKnowers(delta.knowers, settings.Fields.Knowers)
              : (visibility === WorldStateVisibility.Hidden ? defaultHiddenKnowers : []);
            this.createPact(cleanCampaignId, {
              fromKind: fromEntity.kind,
              fromRef: fromEntity.ref,
              fromLabel: fromEntity.label,
              toKind: toEntity.kind,
              toRef: toEntity.ref,
              toLabel: toEntity.label,
              summary: delta.summary,
              visibility,
              knowers,
              sourceTurnId: effectiveTurnId,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.PactUpdate: {
            const targetPact = this.getPact(cleanCampaignId, delta.pactId ?? delta.code);
            if (targetPact === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetPact.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            this.updatePact(cleanCampaignId, targetPact.id, {
              summary: delta.summary,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.PactEnd: {
            const targetPact = this.getPact(cleanCampaignId, delta.pactId ?? delta.code);
            if (targetPact === null) {
              skippedMissingCount += settings.One;
              break;
            }
            if (targetPact.pinned) {
              skippedPinnedCount += settings.One;
              break;
            }
            this.updatePact(cleanCampaignId, targetPact.id, {
              status: delta.status,
              endReason: delta.endReason ?? delta.reason ?? settings.EmptyText,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            });
            appliedCount += settings.One;
            break;
          }
          case deltaTypes.PactReveal:
          case deltaTypes.PactConceal: {
            const targetPact = this.getPact(cleanCampaignId, delta.pactId ?? delta.code);
            if (targetPact === null) {
              skippedMissingCount += settings.One;
              break;
            }
            this.#applyVisibilityDelta(
              settings.CounterKinds.Pact,
              cleanCampaignId,
              targetPact,
              delta,
              validatedContext,
            );
            appliedCount += settings.One;
            break;
          }
          default: {
            throw new RangeError(`${settings.Messages.UnknownDeltaTypePrefix}${String(delta.type)}`);
          }
        }
      }

      return Object.freeze({
        appliedCount,
        skippedPinnedCount,
        skippedMissingCount,
      });
    });
  }

  /**
   * @param {string} campaignId
   * @returns {{items: Array<object>, relationships: Array<object>, relationshipFacets: Array<object>, relationshipMilestones: Array<object>, pacts: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  captureSnapshot(campaignId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const itemRows = this.#db.prepare(settings.Sql.SelectAllItemsForCampaign).all(cleanCampaignId);
    const relationshipRows = this.#db.prepare(settings.Sql.SelectAllRelationshipsForCampaign).all(cleanCampaignId);
    const facetRows = this.#db.prepare(settings.Sql.SelectAllFacetsForCampaign).all(cleanCampaignId);
    const milestoneRows = this.#db.prepare(settings.Sql.SelectAllMilestonesForCampaign).all(cleanCampaignId);
    const pactRows = this.#db.prepare(settings.Sql.SelectAllPactsForCampaign).all(cleanCampaignId);
    return {
      items: this.#mapItems(itemRows),
      relationships: this.#mapRelationships(relationshipRows, { includeTree: false }),
      relationshipFacets: this.#mapFacets(facetRows),
      relationshipMilestones: this.#mapMilestones(milestoneRows),
      pacts: this.#mapPacts(pactRows),
    };
  }

  /**
   * @param {string} campaignId
   * @param {{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, relationshipFacets?: ReadonlyArray<object>, relationshipMilestones?: ReadonlyArray<object>, pacts: ReadonlyArray<object>}} snapshot
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  restoreSnapshot(campaignId, snapshot) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(snapshot, settings.Fields.Snapshot, settings.AllowedSnapshotKeys);
    if (!Array.isArray(snapshot.items)) {
      throw new TypeError(`${settings.Fields.SnapshotItem}${settings.Messages.ArrayTypeSuffix}`);
    }
    if (!Array.isArray(snapshot.relationships)) {
      throw new TypeError(`${settings.Fields.SnapshotRelationship}${settings.Messages.ArrayTypeSuffix}`);
    }
    const rawFacets = snapshot.relationshipFacets === undefined ? [] : snapshot.relationshipFacets;
    if (!Array.isArray(rawFacets)) {
      throw new TypeError(`${settings.Fields.SnapshotFacet}${settings.Messages.ArrayTypeSuffix}`);
    }
    const rawMilestones = snapshot.relationshipMilestones === undefined ? [] : snapshot.relationshipMilestones;
    if (!Array.isArray(rawMilestones)) {
      throw new TypeError(`${settings.Fields.SnapshotMilestone}${settings.Messages.ArrayTypeSuffix}`);
    }
    if (!Array.isArray(snapshot.pacts)) {
      throw new TypeError(`${settings.Fields.SnapshotPact}${settings.Messages.ArrayTypeSuffix}`);
    }

    const validatedItems = snapshot.items.map((rawItem) => {
      this.#assertPlainObject(rawItem, settings.Fields.SnapshotItem, settings.AllowedSnapshotItemKeys);
      const id = this.#validateNonEmptyText(rawItem.id, settings.Fields.Id, settings.MaxRefLength);
      const code = this.#validateCodeFormat(rawItem.code, settings.CounterKinds.Item);
      const name = this.#validateNonEmptyText(rawItem.name, settings.Fields.Name, settings.MaxNameLength);
      const description = this.#validateOptionalText(rawItem.description, settings.Fields.Description, settings.MaxDescriptionLength);
      const quantityText = this.#validateOptionalText(rawItem.quantityText, settings.Fields.QuantityText, settings.MaxQuantityLength);
      ItemHolderKind.label(rawItem.holderKind);
      const holderRef = this.#validateNonEmptyText(rawItem.holderRef, settings.Fields.HolderRef, settings.MaxRefLength);
      const holderLabel = this.#validateNonEmptyText(rawItem.holderLabel, settings.Fields.HolderLabel, settings.MaxLabelLength);
      ItemStatus.label(rawItem.status);
      const endReason = this.#validateOptionalText(rawItem.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
      WorldStateVisibility.label(rawItem.visibility);
      const pinned = this.#validateBoolean(rawItem.pinned, false, settings.Fields.Pinned);
      const sourceTurnId = this.#validateOptionalId(rawItem.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(rawItem.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(rawItem.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = this.#validateNonEmptyText(rawItem.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        code,
        name,
        description,
        quantityText,
        holderKind: rawItem.holderKind,
        holderRef,
        holderLabel,
        status: rawItem.status,
        endReason,
        visibility: rawItem.visibility,
        pinned,
        sourceTurnId,
        knowers,
        createdAt,
        updatedAt,
      };
    });

    const validatedRelationships = snapshot.relationships.map((rawRel) => {
      let normalizedRel = rawRel;
      if (
        EncounterConfig.isPlainObject(rawRel) &&
        Object.getOwnPropertySymbols(rawRel).length === settings.Zero &&
        Object.hasOwn(rawRel, settings.LegacyStanceKey) &&
        !Object.hasOwn(rawRel, settings.Fields.Bond)
      ) {
        normalizedRel = {
          ...rawRel,
          bond: rawRel[settings.LegacyStanceKey],
          temperature: settings.EmptyText,
          needsReview: false,
          roundCharacterId: null,
        };
        delete normalizedRel[settings.LegacyStanceKey];
      }
      this.#assertPlainObject(normalizedRel, settings.Fields.SnapshotRelationship, settings.AllowedSnapshotRelationshipKeys);
      const id = this.#validateNonEmptyText(normalizedRel.id, settings.Fields.Id, settings.MaxRefLength);
      const code = this.#validateCodeFormat(normalizedRel.code, settings.CounterKinds.Relationship);
      EntityRefKind.label(normalizedRel.fromKind);
      const fromRef = this.#validateNonEmptyText(normalizedRel.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
      const fromLabel = this.#validateNonEmptyText(normalizedRel.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
      EntityRefKind.label(normalizedRel.toKind);
      const toRef = this.#validateNonEmptyText(normalizedRel.toRef, settings.Fields.ToRef, settings.MaxRefLength);
      const toLabel = this.#validateNonEmptyText(normalizedRel.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
      const bond = this.#validateNonEmptyText(normalizedRel.bond, settings.Fields.Bond, settings.MaxBondLength);
      const temperature = this.#validateOptionalText(
        normalizedRel.temperature,
        settings.Fields.Temperature,
        settings.MaxTemperatureLength,
      );
      WorldStateVisibility.label(normalizedRel.visibility);
      const pinned = this.#validateBoolean(normalizedRel.pinned, false, settings.Fields.Pinned);
      const needsReview = this.#validateBoolean(normalizedRel.needsReview, false, settings.Fields.NeedsReview);
      const roundCharacterId = this.#validateOptionalId(
        normalizedRel.roundCharacterId,
        settings.Fields.RoundCharacterId,
      );
      const sourceTurnId = this.#validateOptionalId(normalizedRel.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(normalizedRel.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(normalizedRel.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = this.#validateNonEmptyText(normalizedRel.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        code,
        fromKind: normalizedRel.fromKind,
        fromRef,
        fromLabel,
        toKind: normalizedRel.toKind,
        toRef,
        toLabel,
        bond,
        temperature,
        visibility: normalizedRel.visibility,
        pinned,
        needsReview,
        roundCharacterId,
        sourceTurnId,
        knowers,
        createdAt,
        updatedAt,
      };
    });

    const validatedFacets = rawFacets.map((rawFacet) => {
      this.#assertPlainObject(rawFacet, settings.Fields.SnapshotFacet, settings.AllowedSnapshotFacetKeys);
      const id = this.#validateNonEmptyText(rawFacet.id, settings.Fields.Id, settings.MaxRefLength);
      const relationshipId = this.#validateNonEmptyText(
        rawFacet.relationshipId,
        settings.Fields.RelationshipId,
        settings.MaxRefLength,
      );
      const code = this.#validateCodeFormat(rawFacet.code, settings.CounterKinds.RelationshipFacet);
      RelationshipFacetKind.label(rawFacet.kind);
      const text = this.#validateNonEmptyText(rawFacet.text, settings.Fields.Text, settings.MaxFacetTextLength);
      RelationshipFacetStrength.label(rawFacet.strength);
      RelationshipFacetStatus.label(rawFacet.status);
      WorldStateVisibility.label(rawFacet.visibility);
      const pinned = this.#validateBoolean(rawFacet.pinned, false, settings.Fields.Pinned);
      const needsReview = this.#validateBoolean(rawFacet.needsReview, false, settings.Fields.NeedsReview);
      const roundCharacterId = this.#validateOptionalId(rawFacet.roundCharacterId, settings.Fields.RoundCharacterId);
      const sourceTurnId = this.#validateOptionalId(rawFacet.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(rawFacet.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(rawFacet.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = this.#validateNonEmptyText(rawFacet.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        relationshipId,
        code,
        kind: rawFacet.kind,
        text,
        strength: rawFacet.strength,
        status: rawFacet.status,
        visibility: rawFacet.visibility,
        pinned,
        needsReview,
        roundCharacterId,
        sourceTurnId,
        knowers,
        createdAt,
        updatedAt,
      };
    });

    const validatedMilestones = rawMilestones.map((rawMilestone) => {
      this.#assertPlainObject(rawMilestone, settings.Fields.SnapshotMilestone, settings.AllowedSnapshotMilestoneKeys);
      const id = this.#validateNonEmptyText(rawMilestone.id, settings.Fields.Id, settings.MaxRefLength);
      const relationshipId = this.#validateNonEmptyText(
        rawMilestone.relationshipId,
        settings.Fields.RelationshipId,
        settings.MaxRefLength,
      );
      const code = this.#validateCodeFormat(rawMilestone.code, settings.CounterKinds.RelationshipMilestone);
      const facetId = this.#validateOptionalId(rawMilestone.facetId, settings.Fields.FacetId);
      const day = this.#validateOptionalInteger(rawMilestone.day, settings.One, settings.Fields.Day);
      const sceneNumber = this.#validateOptionalInteger(
        rawMilestone.sceneNumber,
        settings.One,
        settings.Fields.SceneNumber,
      );
      const turnSeq = this.#validateOptionalInteger(rawMilestone.turnSeq, settings.Zero, settings.Fields.TurnSeq);
      const summary = this.#validateNonEmptyText(
        rawMilestone.summary,
        settings.Fields.Summary,
        settings.MaxMilestoneSummaryLength,
      );
      RelationshipMilestoneWeight.label(rawMilestone.weight);
      WorldStateVisibility.label(rawMilestone.visibility);
      const pinned = this.#validateBoolean(rawMilestone.pinned, false, settings.Fields.Pinned);
      const needsReview = this.#validateBoolean(rawMilestone.needsReview, false, settings.Fields.NeedsReview);
      const roundCharacterId = this.#validateOptionalId(
        rawMilestone.roundCharacterId,
        settings.Fields.RoundCharacterId,
      );
      const sourceTurnId = this.#validateOptionalId(rawMilestone.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(rawMilestone.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(rawMilestone.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = rawMilestone.updatedAt === undefined
        ? createdAt
        : this.#validateNonEmptyText(rawMilestone.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        relationshipId,
        code,
        facetId,
        day,
        sceneNumber,
        turnSeq,
        summary,
        weight: rawMilestone.weight,
        visibility: rawMilestone.visibility,
        pinned,
        needsReview,
        roundCharacterId,
        sourceTurnId,
        knowers,
        createdAt,
        updatedAt,
      };
    });

    const validatedPacts = snapshot.pacts.map((rawPact) => {
      this.#assertPlainObject(rawPact, settings.Fields.SnapshotPact, settings.AllowedSnapshotPactKeys);
      const id = this.#validateNonEmptyText(rawPact.id, settings.Fields.Id, settings.MaxRefLength);
      const code = this.#validateCodeFormat(rawPact.code, settings.CounterKinds.Pact);
      EntityRefKind.label(rawPact.fromKind);
      const fromRef = this.#validateNonEmptyText(rawPact.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
      const fromLabel = this.#validateNonEmptyText(rawPact.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
      EntityRefKind.label(rawPact.toKind);
      const toRef = this.#validateNonEmptyText(rawPact.toRef, settings.Fields.ToRef, settings.MaxRefLength);
      const toLabel = this.#validateNonEmptyText(rawPact.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
      const summary = this.#validateNonEmptyText(rawPact.summary, settings.Fields.Summary, settings.MaxSummaryLength);
      PactStatus.label(rawPact.status);
      const endReason = this.#validateOptionalText(rawPact.endReason, settings.Fields.EndReason, settings.MaxEndReasonLength);
      WorldStateVisibility.label(rawPact.visibility);
      const pinned = this.#validateBoolean(rawPact.pinned, false, settings.Fields.Pinned);
      const sourceTurnId = this.#validateOptionalId(rawPact.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(rawPact.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(rawPact.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = this.#validateNonEmptyText(rawPact.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        code,
        fromKind: rawPact.fromKind,
        fromRef,
        fromLabel,
        toKind: rawPact.toKind,
        toRef,
        toLabel,
        summary,
        status: rawPact.status,
        endReason,
        visibility: rawPact.visibility,
        pinned,
        sourceTurnId,
        knowers,
        createdAt,
        updatedAt,
      };
    });

    this.#runTx(() => {
      this.#db.prepare(settings.Sql.DeleteAllMilestonesForCampaign).run(cleanCampaignId);
      this.#db.prepare(settings.Sql.DeleteAllFacetsForCampaign).run(cleanCampaignId);
      this.#db.prepare(settings.Sql.DeleteAllRelationshipsForCampaign).run(cleanCampaignId);
      this.#db.prepare(settings.Sql.DeleteAllItemsForCampaign).run(cleanCampaignId);
      this.#db.prepare(settings.Sql.DeleteAllPactsForCampaign).run(cleanCampaignId);

      const insertItemStmt = this.#db.prepare(settings.Sql.InsertItem);
      for (const item of validatedItems) {
        insertItemStmt.run(
          item.id,
          cleanCampaignId,
          item.code,
          item.name,
          item.description,
          item.quantityText,
          item.holderKind,
          item.holderRef,
          item.holderLabel,
          item.status,
          item.endReason,
          item.visibility,
          item.pinned ? settings.One : settings.Zero,
          item.sourceTurnId,
          item.createdAt,
          item.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.Item, item.id, item.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.Item, item.code);
      }

      const selectRoundCharStmt = this.#db.prepare(settings.Sql.SelectRoundCharacterExists);
      const roundCharExistsCache = new Map();
      /**
       * @param {string | null} candidateId
       * @returns {string | null}
       */
      const resolveRoundCharacterId = (candidateId) => {
        if (candidateId === null) {
          return null;
        }
        if (!roundCharExistsCache.has(candidateId)) {
          roundCharExistsCache.set(candidateId, selectRoundCharStmt.get(candidateId) !== undefined);
        }
        return roundCharExistsCache.get(candidateId) ? candidateId : null;
      };

      const insertRelStmt = this.#db.prepare(settings.Sql.InsertRelationship);
      for (const rel of validatedRelationships) {
        insertRelStmt.run(
          rel.id,
          cleanCampaignId,
          rel.code,
          rel.fromKind,
          rel.fromRef,
          rel.fromLabel,
          rel.toKind,
          rel.toRef,
          rel.toLabel,
          rel.bond,
          rel.temperature,
          rel.visibility,
          rel.pinned ? settings.One : settings.Zero,
          rel.needsReview ? settings.One : settings.Zero,
          resolveRoundCharacterId(rel.roundCharacterId),
          rel.sourceTurnId,
          rel.createdAt,
          rel.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.Relationship, rel.id, rel.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.Relationship, rel.code);
      }

      const insertFacetStmt = this.#db.prepare(settings.Sql.InsertFacet);
      for (const facet of validatedFacets) {
        insertFacetStmt.run(
          facet.id,
          cleanCampaignId,
          facet.relationshipId,
          facet.code,
          facet.kind,
          facet.text,
          facet.strength,
          facet.status,
          facet.visibility,
          facet.pinned ? settings.One : settings.Zero,
          facet.needsReview ? settings.One : settings.Zero,
          resolveRoundCharacterId(facet.roundCharacterId),
          facet.sourceTurnId,
          facet.createdAt,
          facet.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.RelationshipFacet, facet.id, facet.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.RelationshipFacet, facet.code);
      }

      const insertMilestoneStmt = this.#db.prepare(settings.Sql.InsertMilestone);
      for (const milestone of validatedMilestones) {
        insertMilestoneStmt.run(
          milestone.id,
          cleanCampaignId,
          milestone.relationshipId,
          milestone.code,
          milestone.facetId,
          milestone.day,
          milestone.sceneNumber,
          milestone.turnSeq,
          milestone.summary,
          milestone.weight,
          milestone.visibility,
          milestone.pinned ? settings.One : settings.Zero,
          milestone.needsReview ? settings.One : settings.Zero,
          resolveRoundCharacterId(milestone.roundCharacterId),
          milestone.sourceTurnId,
          milestone.createdAt,
          milestone.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.RelationshipMilestone, milestone.id, milestone.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.RelationshipMilestone, milestone.code);
      }

      const insertPactStmt = this.#db.prepare(settings.Sql.InsertPact);
      for (const pact of validatedPacts) {
        insertPactStmt.run(
          pact.id,
          cleanCampaignId,
          pact.code,
          pact.fromKind,
          pact.fromRef,
          pact.fromLabel,
          pact.toKind,
          pact.toRef,
          pact.toLabel,
          pact.summary,
          pact.status,
          pact.endReason,
          pact.visibility,
          pact.pinned ? settings.One : settings.Zero,
          pact.sourceTurnId,
          pact.createdAt,
          pact.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.Pact, pact.id, pact.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.Pact, pact.code);
      }

      this.#bumpChangeSeq();
    });
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  clearTurnSnapshots(campaignId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.ClearTurnSnapshots).run(cleanCampaignId);
      if (Number(result.changes) > settings.Zero) {
        this.#bumpChangeSeq();
      }
    });
  }

  /**
   * @param {string} campaignId
   * @param {number} keptSeq
   * @param {string} playBeganAt
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  removePlayMadeRows(campaignId, keptSeq, playBeganAt) {
    const settings = WorldStateStore.Settings;
    const sql = settings.Sql;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    if (!Number.isSafeInteger(keptSeq) || keptSeq < settings.Zero) {
      throw new RangeError(settings.Messages.KeptSeqInvalid);
    }
    const cleanPlayBeganAt = this.#validateNonEmptyText(playBeganAt, settings.Fields.PlayBeganAt, settings.MaxRefLength);
    this.#runTx(() => {
      const results = [
        this.#db.prepare(sql.DeletePlayMadeMilestones).run(cleanCampaignId, keptSeq, cleanPlayBeganAt),
        this.#db.prepare(sql.DeletePlayMadeFacets).run(cleanCampaignId, cleanPlayBeganAt),
        this.#db.prepare(sql.DeletePlayMadeRelationships).run(cleanCampaignId, cleanPlayBeganAt),
        this.#db.prepare(sql.DeletePlayMadeItems).run(cleanCampaignId, cleanPlayBeganAt),
        this.#db.prepare(sql.DeletePlayMadePacts).run(cleanCampaignId, cleanPlayBeganAt),
        this.#db.prepare(sql.ClearRelationshipReview).run(cleanCampaignId),
        this.#db.prepare(sql.ClearFacetReview).run(cleanCampaignId),
        this.#db.prepare(sql.ClearMilestoneReview).run(cleanCampaignId),
      ];
      if (results.some((result) => Number(result.changes) > settings.Zero)) {
        this.#bumpChangeSeq();
      }
    });
  }

  /**
   * @param {string} campaignId
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  hasAnyRecords(campaignId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const row = this.#db.prepare(settings.Sql.HasAnyRecords).get(cleanCampaignId, cleanCampaignId, cleanCampaignId);
    return Number(row.has_any) === settings.One;
  }

  /**
   * @param {string} campaignId
   * @param {string} kind
   * @param {string} ref
   * @param {string} newLabel
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  syncEntityLabel(campaignId, kind, ref, newLabel) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    EntityRefKind.label(kind);
    const cleanRef = this.#validateNonEmptyText(ref, settings.Fields.EntityRef, settings.MaxRefLength);
    const cleanNewLabel = this.#validateNonEmptyText(newLabel, settings.Fields.NewLabel, null);
    const storagePrefix = WorldStateEntityResolver.ownerPrefixForEntity(kind, cleanRef);

    this.#runTx(() => {
      const now = new Date().toISOString();
      let totalChanges = settings.Zero;

      if (kind === EntityRefKind.Character || kind === EntityRefKind.Npc) {
        totalChanges += Number(
          this.#db.prepare(settings.Sql.SyncDirectHolderLabel).run(
            cleanNewLabel,
            now,
            cleanCampaignId,
            kind,
            cleanRef,
          ).changes,
        );
      }

      const storageRows = this.#db.prepare(settings.Sql.SelectStorageItemsByOwnerPrefix).all(
        cleanCampaignId,
        Array.from(storagePrefix).length,
        storagePrefix,
      );
      if (storageRows.length > settings.Zero) {
        const updateHolderStmt = this.#db.prepare(settings.Sql.UpdateItemHolderLabelById);
        for (const storageRow of storageRows) {
          const existingLabel = typeof storageRow.holder_label === settings.StringType
            ? storageRow.holder_label
            : settings.EmptyText;
          const openIndex = existingLabel.indexOf(settings.OpenContainer);
          const closeIndex = existingLabel.endsWith(settings.CloseContainer)
            ? existingLabel.length - settings.CloseContainer.length
            : -settings.One;
          const containerText = openIndex >= settings.Zero && closeIndex > openIndex
            ? existingLabel.slice(openIndex + settings.OpenContainer.length, closeIndex)
            : storageRow.holder_ref.slice(storagePrefix.length);
          const nextStorageLabel = `${cleanNewLabel}${settings.OpenContainer}${containerText}${settings.CloseContainer}`;
          totalChanges += Number(updateHolderStmt.run(nextStorageLabel, now, cleanCampaignId, storageRow.id).changes);
        }
      }

      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncItemKnowerLabel).run(
          cleanNewLabel,
          kind,
          cleanRef,
          cleanCampaignId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncRelationshipKnowerLabel).run(
          cleanNewLabel,
          kind,
          cleanRef,
          cleanCampaignId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncRelationshipFacetKnowerLabel).run(
          cleanNewLabel,
          kind,
          cleanRef,
          cleanCampaignId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncRelationshipMilestoneKnowerLabel).run(
          cleanNewLabel,
          kind,
          cleanRef,
          cleanCampaignId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncPactKnowerLabel).run(
          cleanNewLabel,
          kind,
          cleanRef,
          cleanCampaignId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncRelationshipFromLabel).run(
          cleanNewLabel,
          now,
          cleanCampaignId,
          kind,
          cleanRef,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncRelationshipToLabel).run(
          cleanNewLabel,
          now,
          cleanCampaignId,
          kind,
          cleanRef,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncPactFromLabel).run(
          cleanNewLabel,
          now,
          cleanCampaignId,
          kind,
          cleanRef,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.SyncPactToLabel).run(
          cleanNewLabel,
          now,
          cleanCampaignId,
          kind,
          cleanRef,
        ).changes,
      );

      this.clearTurnSnapshots(cleanCampaignId);

      if (totalChanges > settings.Zero) {
        this.#bumpChangeSeq();
      }
    });
  }

  /**
   * @param {string} campaignId
   * @param {string} characterId
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  cleanupDeletedCharacter(campaignId, characterId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanCharId = this.#validateNonEmptyText(characterId, settings.Fields.CharacterId, settings.MaxRefLength);
    const storagePrefix = WorldStateEntityResolver.ownerPrefixForEntity(EntityRefKind.Character, cleanCharId);

    this.#runTx(() => {
      const now = new Date().toISOString();
      let totalChanges = settings.Zero;

      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterItemKnowers).run(cleanCharId, cleanCampaignId).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterRelationshipKnowers).run(cleanCharId, cleanCampaignId).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterRelationshipFacetKnowers).run(cleanCharId, cleanCampaignId).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterRelationshipMilestoneKnowers).run(cleanCharId, cleanCampaignId).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterPactKnowers).run(cleanCharId, cleanCampaignId).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterRelationships).run(
          cleanCampaignId,
          cleanCharId,
          cleanCharId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.DeleteCharacterPacts).run(
          cleanCampaignId,
          cleanCharId,
          cleanCharId,
        ).changes,
      );
      totalChanges += Number(
        this.#db.prepare(settings.Sql.MarkDeletedCharacterItemsLost).run(
          ItemStatus.Lost,
          settings.HolderRemovedReason,
          now,
          cleanCampaignId,
          ItemStatus.Active,
          cleanCharId,
          storagePrefix.length,
          storagePrefix,
        ).changes,
      );

      this.clearTurnSnapshots(cleanCampaignId);

      if (totalChanges > settings.Zero) {
        this.#bumpChangeSeq();
      }
    });
  }

  /**
   * @template ResultType
   * @param {() => ResultType} operation
   * @returns {ResultType}
   * @throws {Error}
   */
  #runTx(operation) {
    if (this.#runTransaction !== null) {
      return this.#runTransaction(operation);
    }
    const sql = WorldStateStore.Settings.Sql;
    if (!this.#db.isTransaction) {
      this.#db.exec(sql.BeginImmediate);
      try {
        const result = operation();
        this.#db.exec(sql.Commit);
        return result;
      } catch (error) {
        if (this.#db.isTransaction) {
          this.#db.exec(sql.Rollback);
        }
        throw error;
      }
    }
    this.#savepointCounter += WorldStateStore.Settings.One;
    const savepointId = this.#savepointCounter;
    this.#db.exec(`${sql.SavepointPrefix}${savepointId}`);
    try {
      const result = operation();
      this.#db.exec(`${sql.ReleaseSavepointPrefix}${savepointId}`);
      return result;
    } catch (error) {
      if (this.#db.isTransaction) {
        this.#db.exec(`${sql.RollbackSavepointPrefix}${savepointId}`);
        this.#db.exec(`${sql.ReleaseSavepointPrefix}${savepointId}`);
      }
      throw error;
    }
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string> | null} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainObject(value, label, allowedKeys) {
    const settings = WorldStateStore.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.MustNotHaveSymbolsSuffix}`);
    }
    if (allowedKeys !== null) {
      const allowedSet = new Set(allowedKeys);
      for (const key of Object.keys(value)) {
        if (!allowedSet.has(key)) {
          throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${key}`);
        }
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number | null} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateNonEmptyText(value, fieldName, maxLength) {
    const settings = WorldStateStore.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.StringTypeSuffix}`);
    }
    const trimmed = value.trim();
    if (trimmed.length === settings.Zero) {
      throw new RangeError(`${fieldName}${messages.NonEmptySuffix}`);
    }
    if (maxLength !== null && Array.from(trimmed).length > maxLength) {
      throw new RangeError(`${fieldName}${messages.MaxLengthJoin}${maxLength}${messages.MaxLengthSuffix}`);
    }
    return trimmed;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateOptionalText(value, fieldName, maxLength) {
    const settings = WorldStateStore.Settings;
    const messages = settings.Messages;
    if (value === undefined || value === null) {
      return settings.EmptyText;
    }
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.StringTypeSuffix}`);
    }
    const trimmed = value.trim();
    if (Array.from(trimmed).length > maxLength) {
      throw new RangeError(`${fieldName}${messages.MaxLengthJoin}${maxLength}${messages.MaxLengthSuffix}`);
    }
    return trimmed;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  #validateOptionalId(value, fieldName) {
    if (value === undefined || value === null) {
      return null;
    }
    return this.#validateNonEmptyText(value, fieldName, WorldStateStore.Settings.MaxRefLength);
  }

  /**
   * @param {unknown} value
   * @param {boolean} fallback
   * @param {string} fieldName
   * @returns {boolean}
   * @throws {TypeError}
   */
  #validateBoolean(value, fallback, fieldName) {
    const settings = WorldStateStore.Settings;
    if (value === undefined) {
      return fallback;
    }
    if (typeof value !== settings.BooleanType) {
      throw new TypeError(`${fieldName}${settings.Messages.BooleanTypeSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} page
   * @param {unknown} pageSize
   * @returns {{page: number, pageSize: number, offset: number}}
   * @throws {RangeError}
   */
  #validatePagination(page, pageSize) {
    const settings = WorldStateStore.Settings;
    if (!Number.isInteger(page) || page < settings.One) {
      throw new RangeError(settings.Messages.PageInvalid);
    }
    if (!Number.isInteger(pageSize) || pageSize < settings.One || pageSize > settings.MaxPageSize) {
      throw new RangeError(settings.Messages.PageSizeInvalid);
    }
    return {
      page,
      pageSize,
      offset: (page - settings.One) * pageSize,
    };
  }

  /**
   * @param {unknown} code
   * @param {string} counterKind
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  #validateCodeFormat(code, counterKind) {
    const settings = WorldStateStore.Settings;
    const cleanCode = this.#validateNonEmptyText(code, settings.Fields.Code, settings.MaxRefLength).toUpperCase();
    const match = settings.CodePatterns[counterKind].exec(cleanCode);
    if (match === null || Number.parseInt(match[settings.One], settings.DecimalRadix) < settings.One) {
      throw new RangeError(`${settings.Messages.InvalidCodeFormatPrefix}${cleanCode}`);
    }
    return cleanCode;
  }

  /**
   * @param {unknown} value
   * @param {number} minValue
   * @param {string} fieldName
   * @returns {number | null}
   * @throws {RangeError}
   */
  #validateOptionalInteger(value, minValue, fieldName) {
    const settings = WorldStateStore.Settings;
    if (value === undefined || value === null) {
      return null;
    }
    if (!Number.isInteger(value) || value < minValue) {
      throw new RangeError(`${fieldName}${settings.Messages.IntegerMinJoin}${minValue}${settings.Messages.IntegerMinSuffix}`);
    }
    return value;
  }

  /**
   * @param {string} campaignId
   * @param {string} relationshipId
   * @param {string | null} rawFacetId
   * @returns {string | null}
   * @throws {RangeError}
   */
  #resolveFacetOnRelationship(campaignId, relationshipId, rawFacetId) {
    if (rawFacetId === null) {
      return null;
    }
    const facet = this.getFacet(campaignId, rawFacetId);
    if (facet === null || facet.relationshipId !== relationshipId) {
      throw new RangeError(WorldStateStore.Settings.Messages.FacetNotOnRelationship);
    }
    return facet.id;
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, unknown>} delta
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} context
   * @returns {object | null}
   * @throws {TypeError | RangeError}
   */
  #resolveRelationshipTarget(campaignId, delta, context) {
    const settings = WorldStateStore.Settings;
    if (delta.relationshipId !== undefined || delta.code !== undefined) {
      return this.getRelationship(campaignId, delta.relationshipId ?? delta.code);
    }
    if (delta.from !== undefined && delta.to !== undefined) {
      const fromEntity = WorldStateEntityResolver.resolveEntity(delta.from, context);
      const toEntity = WorldStateEntityResolver.resolveEntity(delta.to, context);
      const pairRow = this.#db.prepare(settings.Sql.SelectRelationshipByPair).get(
        campaignId,
        fromEntity.kind,
        fromEntity.ref,
        toEntity.kind,
        toEntity.ref,
      );
      if (pairRow === undefined) {
        return null;
      }
      return this.#mapRelationships([pairRow], { includeTree: false })[settings.Zero];
    }
    throw new TypeError(settings.Messages.MissingRelationIdentifier);
  }

  /**
   * @param {string} campaignId
   * @param {string} counterKind
   * @returns {string}
   */
  #allocateCode(campaignId, counterKind) {
    const settings = WorldStateStore.Settings;
    const prefixStart = settings.CodePrefixes[counterKind].length + settings.One;
    const counterRow = this.#db.prepare(settings.Sql.SelectCounter).get(campaignId, counterKind);
    const maxRow = this.#db.prepare(settings.Sql.SelectMaxCodeByKind[counterKind]).get(prefixStart, campaignId);
    const currentCounter = counterRow === undefined ? settings.Zero : Number(counterRow.last_number);
    const existingMax = Number(maxRow.max_num);
    const nextNumber = Math.max(currentCounter, existingMax) + settings.One;
    this.#db.prepare(settings.Sql.UpsertCounter).run(campaignId, counterKind, nextNumber);
    return `${settings.CodePrefixes[counterKind]}${nextNumber}`;
  }

  /**
   * @param {string} campaignId
   * @param {string} counterKind
   * @param {string} code
   * @returns {void}
   */
  #syncCounterFloor(campaignId, counterKind, code) {
    const settings = WorldStateStore.Settings;
    const match = settings.CodePatterns[counterKind].exec(code);
    if (match === null) {
      return;
    }
    const numericSuffix = Number.parseInt(match[settings.One], settings.DecimalRadix);
    if (Number.isInteger(numericSuffix) && numericSuffix > settings.Zero) {
      this.#db.prepare(settings.Sql.UpsertCounter).run(campaignId, counterKind, numericSuffix);
    }
  }

  /**
   * @param {unknown} rawKnowers
   * @param {string} fieldName
   * @returns {ReadonlyArray<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>}
   * @throws {TypeError | RangeError}
   */
  #normalizeKnowers(rawKnowers, fieldName) {
    const settings = WorldStateStore.Settings;
    if (rawKnowers === undefined) {
      return Object.freeze([]);
    }
    if (!Array.isArray(rawKnowers)) {
      throw new TypeError(`${fieldName}${settings.Messages.ArrayTypeSuffix}`);
    }
    const seen = new Set();
    const normalized = [];
    for (const rawEntry of rawKnowers) {
      this.#assertPlainObject(rawEntry, fieldName, settings.AllowedKnowerKeys);
      EntityRefKind.label(rawEntry.knowerKind);
      const knowerRef = this.#validateNonEmptyText(rawEntry.knowerRef, settings.Fields.KnowerRef, settings.MaxRefLength);
      const knowerLabel = this.#validateNonEmptyText(rawEntry.knowerLabel, settings.Fields.KnowerLabel, settings.MaxLabelLength);
      const key = `${rawEntry.knowerKind}${settings.Colon}${knowerRef}`;
      if (!seen.has(key)) {
        seen.add(key);
        normalized.push(Object.freeze({
          knowerKind: rawEntry.knowerKind,
          knowerRef,
          knowerLabel,
        }));
      }
    }
    return Object.freeze(normalized);
  }

  /**
   * @param {string} tableKind
   * @param {string} parentId
   * @param {ReadonlyArray<{knowerKind: string, knowerRef: string, knowerLabel: string}>} knowers
   * @returns {void}
   */
  #replaceKnowers(tableKind, parentId, knowers) {
    const settings = WorldStateStore.Settings;
    this.#db.prepare(settings.Sql.DeleteKnowersByKind[tableKind]).run(parentId);
    if (knowers.length === settings.Zero) {
      return;
    }
    const insertStmt = this.#db.prepare(settings.Sql.InsertKnowerByKind[tableKind]);
    for (const knower of knowers) {
      insertStmt.run(parentId, knower.knowerKind, knower.knowerRef, knower.knowerLabel);
    }
  }

  /**
   * @param {string} tableKind
   * @param {string} campaignId
   * @param {{id: string}} targetRow
   * @param {Record<string, unknown>} delta
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} context
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  #applyVisibilityDelta(tableKind, campaignId, targetRow, delta, context) {
    const settings = WorldStateStore.Settings;
    const deltaTypes = WorldStateStore.DeltaType;
    const now = new Date().toISOString();
    const isConceal =
      delta.type === deltaTypes.ItemConceal ||
      delta.type === deltaTypes.RelationConceal ||
      delta.type === deltaTypes.PactConceal;

    if (isConceal) {
      this.#db.prepare(settings.Sql.UpdateVisibilityByKind[tableKind]).run(
        WorldStateVisibility.Hidden,
        now,
        campaignId,
        targetRow.id,
      );
      if (delta.knowers !== undefined) {
        const knowers = this.#normalizeKnowers(delta.knowers, settings.Fields.Knowers);
        this.#replaceKnowers(tableKind, targetRow.id, knowers);
      }
      this.#bumpChangeSeq();
      return;
    }

    const isPublic =
      delta.public === true ||
      (typeof delta.target === settings.StringType &&
        delta.target.trim().toLowerCase() === settings.PublicKeyword);
    if (isPublic) {
      this.#db.prepare(settings.Sql.UpdateVisibilityByKind[tableKind]).run(
        WorldStateVisibility.Public,
        now,
        campaignId,
        targetRow.id,
      );
      this.#bumpChangeSeq();
      return;
    }

    let knower;
    if (delta.knower !== undefined) {
      [knower] = this.#normalizeKnowers([delta.knower], settings.Fields.Knower);
    } else if (typeof delta.target === settings.StringType && delta.target.trim().length > settings.Zero) {
      const resolved = WorldStateEntityResolver.resolveEntity(delta.target, context);
      knower = Object.freeze({
        knowerKind: resolved.kind,
        knowerRef: resolved.ref,
        knowerLabel: resolved.label,
      });
    } else {
      throw new RangeError(settings.Messages.InvalidRevealTarget);
    }

    const result = this.#db.prepare(settings.Sql.InsertKnowerByKind[tableKind]).run(
      targetRow.id,
      knower.knowerKind,
      knower.knowerRef,
      knower.knowerLabel,
    );
    if (Number(result.changes) > settings.Zero) {
      this.#bumpChangeSeq();
    }
  }

  /**
   * @param {string} tableKind
   * @param {ReadonlyArray<string>} parentIds
   * @returns {Map<string, Array<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>>}
   */
  #loadKnowersByParentIds(tableKind, parentIds) {
    const settings = WorldStateStore.Settings;
    const knowersByParent = new Map();
    if (parentIds.length === settings.Zero) {
      return knowersByParent;
    }
    const rows = this.#db.prepare(settings.Sql.SelectKnowersByKind[tableKind]).all(JSON.stringify(parentIds));
    for (const row of rows) {
      let bucket = knowersByParent.get(row.parent_id);
      if (bucket === undefined) {
        bucket = [];
        knowersByParent.set(row.parent_id, bucket);
      }
      bucket.push(Object.freeze({
        knowerKind: row.knower_kind,
        knowerRef: row.knower_ref,
        knowerLabel: row.knower_label,
      }));
    }
    return knowersByParent;
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   */
  #mapItems(rows) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const knowersByItem = this.#loadKnowersByParentIds(
      settings.CounterKinds.Item,
      rows.map((row) => row.id),
    );
    return rows.map((row) => ({
      id: row.id,
      campaignId: row.campaign_id,
      code: row.code,
      name: row.name,
      description: row.description,
      quantityText: row.quantity_text,
      holderKind: row.holder_kind,
      holderRef: row.holder_ref,
      holderLabel: row.holder_label,
      status: row.status,
      endReason: row.end_reason,
      visibility: row.visibility,
      pinned: Number(row.pinned) === settings.One,
      sourceTurnId: row.source_turn_id ?? null,
      knowers: Object.freeze(knowersByItem.get(row.id) ?? []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   */
  #mapFacets(rows) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const knowersByFacet = this.#loadKnowersByParentIds(
      settings.CounterKinds.RelationshipFacet,
      rows.map((row) => row.id),
    );
    return rows.map((row) => ({
      id: row.id,
      campaignId: row.campaign_id,
      relationshipId: row.relationship_id,
      code: row.code,
      kind: row.kind,
      text: row.text,
      strength: row.strength,
      status: row.status,
      visibility: row.visibility,
      pinned: Number(row.pinned) === settings.One,
      needsReview: Number(row.needs_review) === settings.One,
      roundCharacterId: row.round_character_id ?? null,
      sourceTurnId: row.source_turn_id ?? null,
      knowers: Object.freeze(knowersByFacet.get(row.id) ?? []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   */
  #mapMilestones(rows) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const knowersByMilestone = this.#loadKnowersByParentIds(
      settings.CounterKinds.RelationshipMilestone,
      rows.map((row) => row.id),
    );
    return rows.map((row) => ({
      id: row.id,
      campaignId: row.campaign_id,
      relationshipId: row.relationship_id,
      code: row.code,
      facetId: row.facet_id ?? null,
      day: row.day === null || row.day === undefined ? null : Number(row.day),
      sceneNumber: row.scene_number === null || row.scene_number === undefined ? null : Number(row.scene_number),
      turnSeq: row.turn_seq === null || row.turn_seq === undefined ? null : Number(row.turn_seq),
      summary: row.summary,
      weight: row.weight,
      visibility: row.visibility,
      pinned: Number(row.pinned) === settings.One,
      needsReview: Number(row.needs_review) === settings.One,
      roundCharacterId: row.round_character_id ?? null,
      sourceTurnId: row.source_turn_id ?? null,
      knowers: Object.freeze(knowersByMilestone.get(row.id) ?? []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @param {{includeTree?: boolean, includeFaded?: boolean}} [options]
   * @returns {Array<object>}
   */
  #mapRelationships(rows, { includeTree = true, includeFaded = true } = {}) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const relIds = rows.map((row) => row.id);
    const knowersByRel = this.#loadKnowersByParentIds(settings.CounterKinds.Relationship, relIds);
    let facetsByRel = null;
    let milestonesByRel = null;
    if (includeTree) {
      const idsJson = JSON.stringify(relIds);
      const mappedFacets = this.#mapFacets(
        this.#db.prepare(settings.Sql.SelectFacetsByRelationshipIds).all(idsJson),
      );
      facetsByRel = new Map();
      for (const facet of mappedFacets) {
        if (!includeFaded && facet.status === RelationshipFacetStatus.Faded) {
          continue;
        }
        let bucket = facetsByRel.get(facet.relationshipId);
        if (bucket === undefined) {
          bucket = [];
          facetsByRel.set(facet.relationshipId, bucket);
        }
        bucket.push(facet);
      }
      const kindRank = new Map(
        RelationshipFacetKind.AllValues.map((kindValue, index) => [kindValue, index]),
      );
      for (const bucket of facetsByRel.values()) {
        bucket.sort((first, second) => {
          const firstStatusRank = first.status === RelationshipFacetStatus.Active ? settings.Zero : settings.One;
          const secondStatusRank = second.status === RelationshipFacetStatus.Active ? settings.Zero : settings.One;
          if (firstStatusRank !== secondStatusRank) {
            return firstStatusRank - secondStatusRank;
          }
          const firstKindRank = kindRank.get(first.kind) ?? RelationshipFacetKind.AllValues.length;
          const secondKindRank = kindRank.get(second.kind) ?? RelationshipFacetKind.AllValues.length;
          if (firstKindRank !== secondKindRank) {
            return firstKindRank - secondKindRank;
          }
          if (first.createdAt !== second.createdAt) {
            return first.createdAt.localeCompare(second.createdAt);
          }
          return first.id.localeCompare(second.id);
        });
      }

      const mappedMilestones = this.#mapMilestones(
        this.#db.prepare(settings.Sql.SelectMilestonesByRelationshipIds).all(idsJson),
      );
      milestonesByRel = new Map();
      for (const milestone of mappedMilestones) {
        let bucket = milestonesByRel.get(milestone.relationshipId);
        if (bucket === undefined) {
          bucket = [];
          milestonesByRel.set(milestone.relationshipId, bucket);
        }
        bucket.push(milestone);
      }
    }

    return rows.map((row) => {
      const mapped = {
        id: row.id,
        campaignId: row.campaign_id,
        code: row.code,
        fromKind: row.from_kind,
        fromRef: row.from_ref,
        fromLabel: row.from_label,
        toKind: row.to_kind,
        toRef: row.to_ref,
        toLabel: row.to_label,
        bond: row.bond,
        temperature: row.temperature,
        visibility: row.visibility,
        pinned: Number(row.pinned) === settings.One,
        needsReview: Number(row.needs_review) === settings.One,
        roundCharacterId: row.round_character_id ?? null,
        sourceTurnId: row.source_turn_id ?? null,
        knowers: Object.freeze(knowersByRel.get(row.id) ?? []),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
      if (includeTree) {
        mapped.facets = Object.freeze(facetsByRel.get(row.id) ?? []);
        mapped.milestones = Object.freeze(milestonesByRel.get(row.id) ?? []);
      }
      return mapped;
    });
  }

  /**
   * @param {ReadonlyArray<Record<string, unknown>>} rows
   * @returns {Array<object>}
   */
  #mapPacts(rows) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const knowersByPact = this.#loadKnowersByParentIds(
      settings.CounterKinds.Pact,
      rows.map((row) => row.id),
    );
    return rows.map((row) => ({
      id: row.id,
      campaignId: row.campaign_id,
      code: row.code,
      fromKind: row.from_kind,
      fromRef: row.from_ref,
      fromLabel: row.from_label,
      toKind: row.to_kind,
      toRef: row.to_ref,
      toLabel: row.to_label,
      summary: row.summary,
      status: row.status,
      endReason: row.end_reason,
      visibility: row.visibility,
      pinned: Number(row.pinned) === settings.One,
      sourceTurnId: row.source_turn_id ?? null,
      knowers: Object.freeze(knowersByPact.get(row.id) ?? []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }
}
