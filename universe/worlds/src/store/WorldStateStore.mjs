import { randomUUID } from 'node:crypto';
import { ConflictError } from './ConflictError.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { StorePagination } from './StorePagination.mjs';
import { WorldStateEntityResolver } from './WorldStateEntityResolver.mjs';
import { EntityRefKind } from './enums/EntityRefKind.mjs';
import { ItemHolderKind } from './enums/ItemHolderKind.mjs';
import { ItemStatus } from './enums/ItemStatus.mjs';
import { PactStatus } from './enums/PactStatus.mjs';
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
    RelationSet: 'RelationSet',
    RelationReveal: 'RelationReveal',
    RelationConceal: 'RelationConceal',
    PactAdd: 'PactAdd',
    PactUpdate: 'PactUpdate',
    PactEnd: 'PactEnd',
    PactReveal: 'PactReveal',
    PactConceal: 'PactConceal',
  });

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
    MaxStanceLength: 600,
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
    OpenContainer: ' (',
    CloseContainer: ')',
    RetiredRemainingValues: Object.freeze(['', '0', 'none', 'empty']),
    CounterKinds: Object.freeze({
      Item: 'item',
      Relationship: 'relationship',
      Pact: 'pact',
    }),
    CodePrefixes: Object.freeze({
      item: 'I',
      relationship: 'R',
      pact: 'P',
    }),
    CodePatterns: Object.freeze({
      item: /^I(\d+)$/i,
      relationship: /^R(\d+)$/i,
      pact: /^P(\d+)$/i,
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
    AllowedListRelationshipKeys: Object.freeze(['q', 'page', 'pageSize']),
    AllowedUpsertRelationshipKeys: Object.freeze([
      'fromKind',
      'fromRef',
      'fromLabel',
      'toKind',
      'toRef',
      'toLabel',
      'stance',
      'visibility',
      'knowers',
      'pinned',
      'sourceTurnId',
      'respectPinned',
    ]),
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
    AllowedSnapshotKeys: Object.freeze(['items', 'relationships', 'pacts']),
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
      'stance',
      'visibility',
      'pinned',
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
      RelationSet: Object.freeze([
        'type',
        'from',
        'to',
        'stance',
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
      UpsertRelationshipInput: 'upsertRelationship input',
      ListPactsOptions: 'listPacts options',
      CreatePactInput: 'createPact input',
      UpdatePactPatch: 'updatePact patch',
      ApplyDeltasOptions: 'applyStructuredDeltas options',
      Delta: 'structured delta',
      DeltaBranch: 'structured delta split branch',
      Snapshot: 'world state snapshot',
      SnapshotItem: 'snapshot item',
      SnapshotRelationship: 'snapshot relationship',
      SnapshotPact: 'snapshot pact',
      Attendee: 'scene attendee',
      Name: 'name',
      Description: 'description',
      QuantityText: 'quantityText',
      HolderRef: 'holderRef',
      HolderLabel: 'holderLabel',
      EndReason: 'endReason',
      SourceTurnId: 'sourceTurnId',
      SnapshotTurnId: 'snapshotTurnId',
      FromRef: 'fromRef',
      FromLabel: 'fromLabel',
      ToRef: 'toRef',
      ToLabel: 'toLabel',
      Stance: 'stance',
      Summary: 'summary',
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
      RespectPinned: 'respectPinned',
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
      PageInvalid: 'page must be a positive integer.',
      PageSizeInvalid: 'pageSize must be an integer between 1 and 200.',
      PinnedItemConflict: 'Cannot mutate pinned item under respectPinned.',
      PinnedRelationshipConflict: 'Cannot mutate pinned relationship under respectPinned.',
      PinnedPactConflict: 'Cannot mutate pinned pact under respectPinned.',
      UnknownDeltaTypePrefix: 'Unsupported structured delta type: ',
      InvalidStatusFilterPrefix: 'Unsupported status filter: ',
      InvalidCodeFormatPrefix: 'Invalid code format: ',
      InvalidTargetCodePrefix: 'Unsupported target code: ',
      InvalidRevealTarget: 'Reveal target must be a non-empty string or knower object.',
      MissingRelationIdentifier: 'RelationReveal/RelationConceal requires relationshipId, code, or both from and to.',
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
        item: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, 2) AS INTEGER)), 0) AS max_num FROM campaign_items WHERE campaign_id = ?',
        relationship: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, 2) AS INTEGER)), 0) AS max_num FROM character_relationships WHERE campaign_id = ?',
        pact: 'SELECT COALESCE(MAX(CAST(SUBSTR(code, 2) AS INTEGER)), 0) AS max_num FROM character_pacts WHERE campaign_id = ?',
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
      }),
      DeleteKnowersByKind: Object.freeze({
        item: 'DELETE FROM campaign_item_knowers WHERE item_id = ?',
        relationship: 'DELETE FROM character_relationship_knowers WHERE relationship_id = ?',
        pact: 'DELETE FROM character_pact_knowers WHERE pact_id = ?',
      }),
      InsertKnowerByKind: Object.freeze({
        item: `INSERT OR IGNORE INTO campaign_item_knowers (item_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        relationship: `INSERT OR IGNORE INTO character_relationship_knowers (relationship_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
        pact: `INSERT OR IGNORE INTO character_pact_knowers (pact_id, knower_kind, knower_ref, knower_label)
          VALUES (?, ?, ?, ?)`,
      }),
      UpdateVisibilityByKind: Object.freeze({
        item: 'UPDATE campaign_items SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        relationship: 'UPDATE character_relationships SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
        pact: 'UPDATE character_pacts SET visibility = ?, updated_at = ? WHERE campaign_id = ? AND id = ?',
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
      RelationshipSearchClause: `(lower(from_label) LIKE ? ESCAPE '\\' OR lower(to_label) LIKE ? ESCAPE '\\'
        OR lower(stance) LIKE ? ESCAPE '\\' OR lower(code) LIKE ? ESCAPE '\\')`,
      SelectRelationshipByIdOrCode:
        'SELECT * FROM character_relationships WHERE campaign_id = ? AND (id = ? OR upper(code) = upper(?))',
      SelectRelationshipByPair: `SELECT * FROM character_relationships
        WHERE campaign_id = ? AND from_kind = ? AND from_ref = ? AND to_kind = ? AND to_ref = ?`,
      SelectAllRelationshipsForCampaign: `SELECT * FROM character_relationships
        WHERE campaign_id = ?
        ORDER BY CAST(SUBSTR(code, 2) AS INTEGER) ASC, id ASC`,
      InsertRelationship: `INSERT INTO character_relationships (
        id, campaign_id, code, from_kind, from_ref, from_label,
        to_kind, to_ref, to_label, stance, visibility, pinned,
        source_turn_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      UpdateRelationship: `UPDATE character_relationships
        SET from_label = ?, to_label = ?, stance = ?, visibility = ?,
            pinned = ?, source_turn_id = ?, updated_at = ?
        WHERE campaign_id = ? AND id = ?`,
      DeleteRelationship: 'DELETE FROM character_relationships WHERE campaign_id = ? AND id = ?',
      DeleteAllRelationshipsForCampaign: 'DELETE FROM character_relationships WHERE campaign_id = ?',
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
   * @param {{q?: string | null, page?: number, pageSize?: number}} [options]
   * @returns {{relationships: Array<object>, total: number, page: number, pageSize: number}}
   * @throws {TypeError | RangeError}
   */
  listRelationships(campaignId, options = {}) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    this.#assertPlainObject(options, settings.Fields.ListRelationshipsOptions, settings.AllowedListRelationshipKeys);
    const {
      q = settings.EmptyText,
      page = settings.DefaultPage,
      pageSize = settings.DefaultPageSize,
    } = options;
    const pagination = this.#validatePagination(page, pageSize);
    const clauses = [settings.Sql.CampaignIdClause];
    const params = [cleanCampaignId];
    const normalizedQuery = StorePagination.normalizeSearchQuery(q);
    if (normalizedQuery !== null) {
      const likePattern = StorePagination.buildLikePattern(normalizedQuery);
      clauses.push(settings.Sql.RelationshipSearchClause);
      params.push(likePattern, likePattern, likePattern, likePattern);
    }
    const whereSql = `${settings.Sql.WherePrefix}${clauses.join(settings.Sql.AndJoin)}`;
    const totalRow = this.#db.prepare(`${settings.Sql.CountRelationshipsPrefix}${whereSql}`).get(...params);
    const rows = this.#db.prepare(
      `${settings.Sql.SelectRelationshipsPrefix}${whereSql}${settings.Sql.RelationshipsOrderLimitSuffix}`,
    ).all(...params, pagination.pageSize, pagination.offset);
    return {
      relationships: this.#mapRelationships(rows),
      total: Number(totalRow.total),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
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
   * @param {{fromKind: string, fromRef: string, fromLabel: string, toKind: string, toRef: string, toLabel: string, stance: string, visibility?: string, knowers?: ReadonlyArray<object>, pinned?: boolean, sourceTurnId?: string | null, respectPinned?: boolean}} input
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
    const stance = this.#validateNonEmptyText(input.stance, settings.Fields.Stance, settings.MaxStanceLength);
    const respectPinned = this.#validateBoolean(input.respectPinned, false, settings.Fields.RespectPinned);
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
        const existing = this.#mapRelationships([existingRow])[settings.Zero];
        if (respectPinned && existing.pinned) {
          throw new ConflictError(settings.Messages.PinnedRelationshipConflict);
        }
        const nextPinned = this.#validateBoolean(input.pinned, existing.pinned, settings.Fields.Pinned);
        const nextVisibility = visibility ?? existing.visibility;
        const nextSourceTurnId = sourceTurnId === undefined ? existing.sourceTurnId : sourceTurnId;
        this.#db.prepare(settings.Sql.UpdateRelationship).run(
          fromLabel,
          toLabel,
          stance,
          nextVisibility,
          nextPinned ? settings.One : settings.Zero,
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
        stance,
        nextVisibility,
        nextPinned ? settings.One : settings.Zero,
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
   * @param {string} relationshipId
   * @returns {boolean}
   * @throws {TypeError | RangeError}
   */
  deleteRelationship(campaignId, relationshipId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const cleanRelationshipId = this.#validateNonEmptyText(
      relationshipId,
      settings.Fields.RelationshipIdOrCode,
      settings.MaxRefLength,
    );
    return this.#runTx(() => {
      const result = this.#db.prepare(settings.Sql.DeleteRelationship).run(cleanCampaignId, cleanRelationshipId);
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
          case deltaTypes.RelationSet: {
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
              stance: delta.stance,
              sourceTurnId: effectiveTurnId,
              respectPinned: true,
            };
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
          case deltaTypes.RelationReveal:
          case deltaTypes.RelationConceal: {
            let targetRelationship = null;
            if (delta.relationshipId !== undefined || delta.code !== undefined) {
              targetRelationship = this.getRelationship(cleanCampaignId, delta.relationshipId ?? delta.code);
            } else if (delta.from !== undefined && delta.to !== undefined) {
              const fromEntity = WorldStateEntityResolver.resolveEntity(delta.from, validatedContext);
              const toEntity = WorldStateEntityResolver.resolveEntity(delta.to, validatedContext);
              const pairRow = this.#db.prepare(settings.Sql.SelectRelationshipByPair).get(
                cleanCampaignId,
                fromEntity.kind,
                fromEntity.ref,
                toEntity.kind,
                toEntity.ref,
              );
              if (pairRow !== undefined) {
                targetRelationship = this.#mapRelationships([pairRow])[settings.Zero];
              }
            } else {
              throw new TypeError(settings.Messages.MissingRelationIdentifier);
            }
            if (targetRelationship === null) {
              skippedMissingCount += settings.One;
              break;
            }
            this.#applyVisibilityDelta(
              settings.CounterKinds.Relationship,
              cleanCampaignId,
              targetRelationship,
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
   * @returns {{items: Array<object>, relationships: Array<object>, pacts: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  captureSnapshot(campaignId) {
    const settings = WorldStateStore.Settings;
    const cleanCampaignId = this.#validateNonEmptyText(campaignId, settings.Fields.CampaignId, settings.MaxRefLength);
    const itemRows = this.#db.prepare(settings.Sql.SelectAllItemsForCampaign).all(cleanCampaignId);
    const relationshipRows = this.#db.prepare(settings.Sql.SelectAllRelationshipsForCampaign).all(cleanCampaignId);
    const pactRows = this.#db.prepare(settings.Sql.SelectAllPactsForCampaign).all(cleanCampaignId);
    return {
      items: this.#mapItems(itemRows),
      relationships: this.#mapRelationships(relationshipRows),
      pacts: this.#mapPacts(pactRows),
    };
  }

  /**
   * @param {string} campaignId
   * @param {{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>}} snapshot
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
      this.#assertPlainObject(rawRel, settings.Fields.SnapshotRelationship, settings.AllowedSnapshotRelationshipKeys);
      const id = this.#validateNonEmptyText(rawRel.id, settings.Fields.Id, settings.MaxRefLength);
      const code = this.#validateCodeFormat(rawRel.code, settings.CounterKinds.Relationship);
      EntityRefKind.label(rawRel.fromKind);
      const fromRef = this.#validateNonEmptyText(rawRel.fromRef, settings.Fields.FromRef, settings.MaxRefLength);
      const fromLabel = this.#validateNonEmptyText(rawRel.fromLabel, settings.Fields.FromLabel, settings.MaxLabelLength);
      EntityRefKind.label(rawRel.toKind);
      const toRef = this.#validateNonEmptyText(rawRel.toRef, settings.Fields.ToRef, settings.MaxRefLength);
      const toLabel = this.#validateNonEmptyText(rawRel.toLabel, settings.Fields.ToLabel, settings.MaxLabelLength);
      const stance = this.#validateNonEmptyText(rawRel.stance, settings.Fields.Stance, settings.MaxStanceLength);
      WorldStateVisibility.label(rawRel.visibility);
      const pinned = this.#validateBoolean(rawRel.pinned, false, settings.Fields.Pinned);
      const sourceTurnId = this.#validateOptionalId(rawRel.sourceTurnId, settings.Fields.SourceTurnId);
      const knowers = this.#normalizeKnowers(rawRel.knowers, settings.Fields.Knowers);
      const createdAt = this.#validateNonEmptyText(rawRel.createdAt, settings.Fields.CreatedAt, settings.MaxRefLength);
      const updatedAt = this.#validateNonEmptyText(rawRel.updatedAt, settings.Fields.UpdatedAt, settings.MaxRefLength);
      return {
        id,
        code,
        fromKind: rawRel.fromKind,
        fromRef,
        fromLabel,
        toKind: rawRel.toKind,
        toRef,
        toLabel,
        stance,
        visibility: rawRel.visibility,
        pinned,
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
      this.#db.prepare(settings.Sql.DeleteAllItemsForCampaign).run(cleanCampaignId);
      this.#db.prepare(settings.Sql.DeleteAllRelationshipsForCampaign).run(cleanCampaignId);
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
          rel.stance,
          rel.visibility,
          rel.pinned ? settings.One : settings.Zero,
          rel.sourceTurnId,
          rel.createdAt,
          rel.updatedAt,
        );
        this.#replaceKnowers(settings.CounterKinds.Relationship, rel.id, rel.knowers);
        this.#syncCounterFloor(cleanCampaignId, settings.CounterKinds.Relationship, rel.code);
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
        storagePrefix.length,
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
   * @param {string} campaignId
   * @param {string} counterKind
   * @returns {string}
   */
  #allocateCode(campaignId, counterKind) {
    const settings = WorldStateStore.Settings;
    const counterRow = this.#db.prepare(settings.Sql.SelectCounter).get(campaignId, counterKind);
    const maxRow = this.#db.prepare(settings.Sql.SelectMaxCodeByKind[counterKind]).get(campaignId);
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
  #mapRelationships(rows) {
    const settings = WorldStateStore.Settings;
    if (rows.length === settings.Zero) {
      return [];
    }
    const knowersByRel = this.#loadKnowersByParentIds(
      settings.CounterKinds.Relationship,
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
      stance: row.stance,
      visibility: row.visibility,
      pinned: Number(row.pinned) === settings.One,
      sourceTurnId: row.source_turn_id ?? null,
      knowers: Object.freeze(knowersByRel.get(row.id) ?? []),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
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
