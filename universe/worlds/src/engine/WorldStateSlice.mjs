import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';

export class WorldStateSlice {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MinPlacePrefixSlugLength: 3,
    MaxPageSize: WorldStateStore.Settings.MaxPageSize,
    EmptyText: '',
    Colon: ':',
    Hyphen: '-',
    CommaSpace: ', ',
    Joiner: ' | ',
    ColonSpace: ': ',
    BulletPrefix: '- ',
    HolderPrefix: 'holder: ',
    OpenParen: ' (',
    CloseParen: ')',
    PlaceHolderTag: ' (place)',
    StorageHolderTag: ' (storage)',
    RelationArrow: ' -> ',
    PactArrow: ' <-> ',
    NowJoiner: ' | now: ',
    HiddenPromptSuffix: ' (hidden)',
    HiddenMarker: 'hidden',
    HiddenKnownByPrefix: 'hidden (known by: ',
    HiddenKnownBySuffix: ')',
    PinnedTag: 'pinned',
    ListKeys: Object.freeze({
      Items: 'items',
      Relationships: 'relationships',
      Pacts: 'pacts',
    }),
    EntryKind: Object.freeze({
      Item: 'item',
      Relationship: 'relationship',
      Pact: 'pact',
    }),
    Types: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Object: 'object',
      Function: 'function',
    }),
    AllowedSelectOptionKeys: Object.freeze([
      'store',
      'campaignId',
      'subjectRefs',
      'sceneLocation',
      'sceneLocations',
      'mentionedPlaceSlugs',
      'viewerRef',
      'includeRetiredForTurnIds',
    ]),
    AllowedEntityRefKeys: Object.freeze(['kind', 'ref', 'label']),
    AllowedFormatOptionKeys: Object.freeze(['includeIds', 'includeHiddenTag']),
    Labels: Object.freeze({
      SelectOptions: 'WorldStateSlice.select options',
      SubjectRef: 'subjectRefs entry',
      ViewerRef: 'viewerRef',
      FormatOptions: 'WorldStateSlice.formatForPrompt options',
    }),
    Messages: Object.freeze({
      MustBePlainObjectSuffix: ' must be a plain object.',
      MustNotHaveSymbolsSuffix: ' must not have symbol keys.',
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      StoreInvalid: 'store must be a valid store object.',
      CampaignIdType: 'campaignId must be a string.',
      CampaignIdEmpty: 'campaignId must be a non-empty string.',
      SubjectRefsArray: 'subjectRefs must be an array.',
      RefStringType: 'ref must be a string.',
      RefNonEmpty: 'ref must be a non-empty string.',
      SceneLocationType: 'sceneLocation must be null or a string.',
      SceneLocationsArray: 'sceneLocations must be an array of strings.',
      MentionedPlacesArray: 'mentionedPlaceSlugs must be an array of strings.',
      IncludeRetiredArray: 'includeRetiredForTurnIds must be an array of strings.',
      SelectionInvalid: 'selection must be a plain object with items, relationships, and pacts arrays.',
      IncludeIdsBoolean: 'includeIds must be a boolean.',
      IncludeHiddenTagBoolean: 'includeHiddenTag must be a boolean.',
    }),
  });

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(value, allowedKeys, label) {
    const settings = WorldStateSlice.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(value)) {
      throw new TypeError(`${label}${messages.MustBePlainObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${label}${messages.MustNotHaveSymbolsSuffix}`);
    }
    for (const optionKey of Object.keys(value)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} rawRef
   * @param {string} label
   * @returns {Readonly<{kind: string, ref: string}>}
   * @throws {TypeError | RangeError}
   */
  static #validateEntityRef(rawRef, label) {
    const settings = WorldStateSlice.Settings;
    WorldStateSlice.#assertPlainOptions(rawRef, settings.AllowedEntityRefKeys, label);
    EntityRefKind.label(rawRef.kind);
    if (typeof rawRef.ref !== settings.Types.String) {
      throw new TypeError(settings.Messages.RefStringType);
    }
    const cleanRef = rawRef.ref.trim();
    if (cleanRef.length === settings.Zero) {
      throw new RangeError(settings.Messages.RefNonEmpty);
    }
    return Object.freeze({ kind: rawRef.kind, ref: cleanRef });
  }

  /**
   * @param {(page: number, pageSize: number) => {total: number, items?: Array<object>, relationships?: Array<object>, pacts?: Array<object>}} fetchPage
   * @param {string} listKey
   * @returns {Array<object>}
   */
  static #collectAllPages(fetchPage, listKey) {
    const settings = WorldStateSlice.Settings;
    const collected = [];
    let page = settings.One;
    while (true) {
      const response = fetchPage(page, settings.MaxPageSize);
      const batch = Array.isArray(response[listKey]) ? response[listKey] : [];
      collected.push(...batch);
      if (collected.length >= response.total || batch.length === settings.Zero) {
        break;
      }
      page += settings.One;
    }
    return collected;
  }

  /**
   * @param {object} entry
   * @param {string} entryKind
   * @param {Readonly<{kind: string, ref: string}>} viewerRef
   * @param {string} viewerStoragePrefix
   * @returns {boolean}
   */
  static #isVisibleToViewer(entry, entryKind, viewerRef, viewerStoragePrefix) {
    const settings = WorldStateSlice.Settings;
    if (entry.visibility === WorldStateVisibility.Public) {
      return true;
    }
    if (entryKind === settings.EntryKind.Item) {
      if (entry.holderKind === viewerRef.kind && entry.holderRef === viewerRef.ref) {
        return true;
      }
      if (entry.holderKind === ItemHolderKind.Storage && entry.holderRef.startsWith(viewerStoragePrefix)) {
        return true;
      }
    } else if (
      (entry.fromKind === viewerRef.kind && entry.fromRef === viewerRef.ref) ||
      (entry.toKind === viewerRef.kind && entry.toRef === viewerRef.ref)
    ) {
      return true;
    }
    if (
      Array.isArray(entry.knowers) &&
      entry.knowers.some((knower) => knower.knowerKind === viewerRef.kind && knower.knowerRef === viewerRef.ref)
    ) {
      return true;
    }
    return false;
  }

  /**
   * @param {{visibility: string, knowers?: ReadonlyArray<{knowerLabel: string}>, pinned?: boolean}} entry
   * @param {boolean} includeIds
   * @param {boolean} includeHiddenTag
   * @returns {string}
   */
  static #formatVisibilitySuffix(entry, includeIds, includeHiddenTag) {
    const settings = WorldStateSlice.Settings;
    if (!includeIds) {
      if (includeHiddenTag && entry.visibility === WorldStateVisibility.Hidden) {
        return settings.HiddenPromptSuffix;
      }
      return settings.EmptyText;
    }
    const tags = [];
    if (includeHiddenTag && entry.visibility === WorldStateVisibility.Hidden) {
      const knowerLabels = Array.isArray(entry.knowers)
        ? entry.knowers.map((knower) => knower.knowerLabel).filter((label) => label.length > settings.Zero)
        : [];
      if (knowerLabels.length > settings.Zero) {
        tags.push(`${settings.HiddenKnownByPrefix}${knowerLabels.join(settings.CommaSpace)}${settings.HiddenKnownBySuffix}`);
      } else {
        tags.push(settings.HiddenMarker);
      }
    }
    if (entry.pinned === true) {
      tags.push(settings.PinnedTag);
    }
    return tags.length > settings.Zero ? `${settings.Joiner}${tags.join(settings.Joiner)}` : settings.EmptyText;
  }

  /**
   * @param {{store: object, campaignId: string, subjectRefs?: ReadonlyArray<{kind: string, ref: string, label?: string}>, sceneLocation?: string | null, sceneLocations?: ReadonlyArray<string>, mentionedPlaceSlugs?: ReadonlyArray<string>, viewerRef?: {kind: string, ref: string, label?: string} | null, includeRetiredForTurnIds?: ReadonlyArray<string>}} [options]
   * @returns {Readonly<{items: ReadonlyArray<object>, retiredItems: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>, retiredPacts: ReadonlyArray<object>, hiddenForViewer: Readonly<{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>}>}>}
   * @throws {TypeError | RangeError}
   */
  static select(options = {}) {
    const settings = WorldStateSlice.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateSlice.#assertPlainOptions(options, settings.AllowedSelectOptionKeys, settings.Labels.SelectOptions);

    const {
      store,
      campaignId,
      subjectRefs = [],
      sceneLocation = settings.EmptyText,
      sceneLocations = [],
      mentionedPlaceSlugs = [],
      viewerRef = null,
      includeRetiredForTurnIds = [],
    } = options;

    if (store === null || store === undefined || typeof store !== types.Object || Array.isArray(store)) {
      throw new TypeError(messages.StoreInvalid);
    }
    if (typeof campaignId !== types.String) {
      throw new TypeError(messages.CampaignIdType);
    }
    const cleanCampaignId = campaignId.trim();
    if (cleanCampaignId.length === settings.Zero) {
      throw new RangeError(messages.CampaignIdEmpty);
    }
    if (!Array.isArray(subjectRefs)) {
      throw new TypeError(messages.SubjectRefsArray);
    }
    const validatedSubjectRefs = subjectRefs.map((entry) =>
      WorldStateSlice.#validateEntityRef(entry, settings.Labels.SubjectRef),
    );
    if (sceneLocation !== null && typeof sceneLocation !== types.String) {
      throw new TypeError(messages.SceneLocationType);
    }
    if (!Array.isArray(sceneLocations) || sceneLocations.some((entry) => typeof entry !== types.String)) {
      throw new TypeError(messages.SceneLocationsArray);
    }
    if (!Array.isArray(mentionedPlaceSlugs) || mentionedPlaceSlugs.some((entry) => typeof entry !== types.String)) {
      throw new TypeError(messages.MentionedPlacesArray);
    }
    const validatedViewerRef = viewerRef === null
      ? null
      : WorldStateSlice.#validateEntityRef(viewerRef, settings.Labels.ViewerRef);
    if (
      !Array.isArray(includeRetiredForTurnIds) ||
      includeRetiredForTurnIds.some((entry) => typeof entry !== types.String)
    ) {
      throw new TypeError(messages.IncludeRetiredArray);
    }

    const emptyResult = Object.freeze({
      items: Object.freeze([]),
      retiredItems: Object.freeze([]),
      relationships: Object.freeze([]),
      pacts: Object.freeze([]),
      retiredPacts: Object.freeze([]),
      hiddenForViewer: Object.freeze({
        items: Object.freeze([]),
        relationships: Object.freeze([]),
        pacts: Object.freeze([]),
      }),
    });

    const worldState = typeof store.listItems === types.Function ? store : store.worldState;
    if (
      worldState === null ||
      worldState === undefined ||
      typeof worldState !== types.Object ||
      typeof worldState.listItems !== types.Function ||
      typeof worldState.listRelationships !== types.Function ||
      typeof worldState.listPacts !== types.Function
    ) {
      return emptyResult;
    }
    if (typeof worldState.hasAnyRecords === types.Function && !worldState.hasAnyRecords(cleanCampaignId)) {
      return emptyResult;
    }

    const entityKeys = new Set();
    const subjectIdSet = new Set();
    const storagePrefixes = [];
    for (const refEntry of validatedSubjectRefs) {
      const entityKey = `${refEntry.kind}${settings.Colon}${refEntry.ref}`;
      if (!entityKeys.has(entityKey)) {
        entityKeys.add(entityKey);
        storagePrefixes.push(WorldStateEntityResolver.ownerPrefixForEntity(refEntry.kind, refEntry.ref));
      }
      if (refEntry.kind === EntityRefKind.Subject) {
        subjectIdSet.add(refEntry.ref);
      }
    }

    const placeSlugs = new Set();
    const rawPlaceInputs = [
      ...(typeof sceneLocation === types.String ? [sceneLocation] : []),
      ...sceneLocations,
      ...mentionedPlaceSlugs,
    ];
    for (const rawPlace of rawPlaceInputs) {
      if (rawPlace.trim().length === settings.Zero) {
        continue;
      }
      const normalizedPlace = WorldStateEntityResolver.normalizeSlug(rawPlace);
      if (normalizedPlace.length > settings.Zero) {
        placeSlugs.add(normalizedPlace);
      }
    }
    const placeSlugList = [...placeSlugs];

    const retiredTurnIdSet = new Set(
      includeRetiredForTurnIds
        .map((turnId) => turnId.trim())
        .filter((turnId) => turnId.length > settings.Zero),
    );
    const includeRetired = retiredTurnIdSet.size > settings.Zero;

    const itemStatusFilter = includeRetired
      ? WorldStateStore.Settings.AllStatusFilter
      : ItemStatus.Active;
    const pactStatusFilter = includeRetired
      ? WorldStateStore.Settings.AllStatusFilter
      : PactStatus.Active;

    const allItems = WorldStateSlice.#collectAllPages(
      (page, pageSize) => worldState.listItems(cleanCampaignId, { status: itemStatusFilter, page, pageSize }),
      settings.ListKeys.Items,
    );
    const allRelationships = WorldStateSlice.#collectAllPages(
      (page, pageSize) => worldState.listRelationships(cleanCampaignId, { page, pageSize }),
      settings.ListKeys.Relationships,
    );
    const allPacts = WorldStateSlice.#collectAllPages(
      (page, pageSize) => worldState.listPacts(cleanCampaignId, { status: pactStatusFilter, page, pageSize }),
      settings.ListKeys.Pacts,
    );

    const viewerStoragePrefix = validatedViewerRef === null
      ? settings.EmptyText
      : WorldStateEntityResolver.ownerPrefixForEntity(validatedViewerRef.kind, validatedViewerRef.ref);

    const visibleItems = [];
    const hiddenItems = [];
    const retiredItems = [];
    for (const item of allItems) {
      if (item.status !== ItemStatus.Active) {
        if (
          includeRetired &&
          typeof item.sourceTurnId === types.String &&
          retiredTurnIdSet.has(item.sourceTurnId)
        ) {
          if (
            validatedViewerRef === null ||
            WorldStateSlice.#isVisibleToViewer(item, settings.EntryKind.Item, validatedViewerRef, viewerStoragePrefix)
          ) {
            retiredItems.push(item);
          }
        }
        continue;
      }

      let inScope = false;
      if (item.holderKind === ItemHolderKind.Character || item.holderKind === ItemHolderKind.Npc) {
        inScope =
          entityKeys.has(`${item.holderKind}${settings.Colon}${item.holderRef}`) ||
          subjectIdSet.has(item.holderRef);
      } else if (item.holderKind === ItemHolderKind.Storage) {
        inScope = storagePrefixes.some((prefix) => item.holderRef.startsWith(prefix));
      } else if (item.holderKind === ItemHolderKind.Place) {
        const labelSlug = WorldStateEntityResolver.normalizeSlug(item.holderLabel);
        inScope =
          placeSlugs.has(item.holderRef) ||
          placeSlugs.has(labelSlug) ||
          subjectIdSet.has(item.holderRef) ||
          placeSlugList.some((slug) => {
            const slugMatchesHolderRef =
              (slug.length >= settings.MinPlacePrefixSlugLength &&
                item.holderRef.startsWith(`${slug}${settings.Hyphen}`)) ||
              (item.holderRef.length >= settings.MinPlacePrefixSlugLength &&
                slug.startsWith(`${item.holderRef}${settings.Hyphen}`));
            const slugMatchesLabel =
              (slug.length >= settings.MinPlacePrefixSlugLength &&
                labelSlug.startsWith(`${slug}${settings.Hyphen}`)) ||
              (labelSlug.length >= settings.MinPlacePrefixSlugLength &&
                slug.startsWith(`${labelSlug}${settings.Hyphen}`));
            return slugMatchesHolderRef || slugMatchesLabel;
          });
      }
      if (!inScope) {
        continue;
      }

      if (
        validatedViewerRef === null ||
        WorldStateSlice.#isVisibleToViewer(item, settings.EntryKind.Item, validatedViewerRef, viewerStoragePrefix)
      ) {
        visibleItems.push(item);
      } else {
        hiddenItems.push(item);
      }
    }

    const visibleRelationships = [];
    const hiddenRelationships = [];
    for (const relationship of allRelationships) {
      const fromKey = `${relationship.fromKind}${settings.Colon}${relationship.fromRef}`;
      const toKey = `${relationship.toKind}${settings.Colon}${relationship.toRef}`;
      if (
        !entityKeys.has(fromKey) &&
        !entityKeys.has(toKey) &&
        !subjectIdSet.has(relationship.fromRef) &&
        !subjectIdSet.has(relationship.toRef)
      ) {
        continue;
      }
      if (
        validatedViewerRef === null ||
        WorldStateSlice.#isVisibleToViewer(
          relationship,
          settings.EntryKind.Relationship,
          validatedViewerRef,
          viewerStoragePrefix,
        )
      ) {
        visibleRelationships.push(relationship);
      } else {
        hiddenRelationships.push(relationship);
      }
    }

    const visiblePacts = [];
    const hiddenPacts = [];
    const retiredPacts = [];
    for (const pact of allPacts) {
      if (pact.status !== PactStatus.Active) {
        if (
          includeRetired &&
          typeof pact.sourceTurnId === types.String &&
          retiredTurnIdSet.has(pact.sourceTurnId)
        ) {
          if (
            validatedViewerRef === null ||
            WorldStateSlice.#isVisibleToViewer(pact, settings.EntryKind.Pact, validatedViewerRef, viewerStoragePrefix)
          ) {
            retiredPacts.push(pact);
          }
        }
        continue;
      }

      const fromKey = `${pact.fromKind}${settings.Colon}${pact.fromRef}`;
      const toKey = `${pact.toKind}${settings.Colon}${pact.toRef}`;
      if (
        !entityKeys.has(fromKey) &&
        !entityKeys.has(toKey) &&
        !subjectIdSet.has(pact.fromRef) &&
        !subjectIdSet.has(pact.toRef)
      ) {
        continue;
      }
      if (
        validatedViewerRef === null ||
        WorldStateSlice.#isVisibleToViewer(pact, settings.EntryKind.Pact, validatedViewerRef, viewerStoragePrefix)
      ) {
        visiblePacts.push(pact);
      } else {
        hiddenPacts.push(pact);
      }
    }

    return Object.freeze({
      items: Object.freeze(visibleItems),
      retiredItems: Object.freeze(retiredItems),
      relationships: Object.freeze(visibleRelationships),
      pacts: Object.freeze(visiblePacts),
      retiredPacts: Object.freeze(retiredPacts),
      hiddenForViewer: Object.freeze({
        items: Object.freeze(hiddenItems),
        relationships: Object.freeze(hiddenRelationships),
        pacts: Object.freeze(hiddenPacts),
      }),
    });
  }

  /**
   * @param {{items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>}} selection
   * @param {{includeIds?: boolean, includeHiddenTag?: boolean}} [options]
   * @returns {Readonly<{itemsLines: readonly string[], relationsLines: readonly string[], pactsLines: readonly string[]}>}
   * @throws {TypeError}
   */
  static formatForPrompt(selection, options = {}) {
    const settings = WorldStateSlice.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (
      !EncounterConfig.isPlainObject(selection) ||
      !Array.isArray(selection.items) ||
      !Array.isArray(selection.relationships) ||
      !Array.isArray(selection.pacts)
    ) {
      throw new TypeError(messages.SelectionInvalid);
    }
    WorldStateSlice.#assertPlainOptions(options, settings.AllowedFormatOptionKeys, settings.Labels.FormatOptions);
    const { includeIds = false, includeHiddenTag = true } = options;
    if (typeof includeIds !== types.Boolean) {
      throw new TypeError(messages.IncludeIdsBoolean);
    }
    if (typeof includeHiddenTag !== types.Boolean) {
      throw new TypeError(messages.IncludeHiddenTagBoolean);
    }

    const itemsLines = [];
    for (const item of selection.items) {
      const holderSuffix = item.holderKind === ItemHolderKind.Place
        ? settings.PlaceHolderTag
        : item.holderKind === ItemHolderKind.Storage
          ? settings.StorageHolderTag
          : settings.EmptyText;
      const details = [item.quantityText, item.description]
        .filter((part) => typeof part === types.String && part.trim().length > settings.Zero)
        .join(settings.CommaSpace);
      const visibilitySuffix = WorldStateSlice.#formatVisibilitySuffix(item, includeIds, includeHiddenTag);
      if (includeIds) {
        const detailSegment = details.length > settings.Zero ? `${settings.Joiner}${details}` : settings.EmptyText;
        itemsLines.push(
          `${settings.BulletPrefix}${item.code}${settings.Joiner}${item.name}${settings.Joiner}${settings.HolderPrefix}${item.holderLabel}${holderSuffix}${detailSegment}${visibilitySuffix}`,
        );
      } else {
        const detailSegment = details.length > settings.Zero ? `${settings.ColonSpace}${details}` : settings.EmptyText;
        itemsLines.push(
          `${settings.BulletPrefix}${item.name}${settings.OpenParen}${item.holderLabel}${holderSuffix}${settings.CloseParen}${detailSegment}${visibilitySuffix}`,
        );
      }
    }

    const relationsLines = [];
    for (const relationship of selection.relationships) {
      const visibilitySuffix = WorldStateSlice.#formatVisibilitySuffix(relationship, includeIds, includeHiddenTag);
      const temperatureSuffix =
        typeof relationship.temperature === settings.Types.String && relationship.temperature.trim().length > settings.Zero
          ? `${settings.NowJoiner}${relationship.temperature.trim()}`
          : settings.EmptyText;
      const summaryText = `${relationship.bond}${temperatureSuffix}`;
      if (includeIds) {
        relationsLines.push(
          `${settings.BulletPrefix}${relationship.code}${settings.Joiner}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.Joiner}${summaryText}${visibilitySuffix}`,
        );
      } else {
        relationsLines.push(
          `${settings.BulletPrefix}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.ColonSpace}${summaryText}${visibilitySuffix}`,
        );
      }
    }

    const pactsLines = [];
    for (const pact of selection.pacts) {
      const visibilitySuffix = WorldStateSlice.#formatVisibilitySuffix(pact, includeIds, includeHiddenTag);
      if (includeIds) {
        pactsLines.push(
          `${settings.BulletPrefix}${pact.code}${settings.Joiner}${pact.fromLabel}${settings.PactArrow}${pact.toLabel}${settings.Joiner}${pact.summary}${visibilitySuffix}`,
        );
      } else {
        pactsLines.push(
          `${settings.BulletPrefix}${pact.fromLabel}${settings.PactArrow}${pact.toLabel}${settings.ColonSpace}${pact.summary}${visibilitySuffix}`,
        );
      }
    }

    return Object.freeze({
      itemsLines: Object.freeze(itemsLines),
      relationsLines: Object.freeze(relationsLines),
      pactsLines: Object.freeze(pactsLines),
    });
  }

  static {
    Object.freeze(this);
  }
}
