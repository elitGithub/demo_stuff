import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeText } from './ScribeText.mjs';

export class ScribeWorldStateBridge {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MinPlacePrefixSlugLength: 3,
    MaxPageSize: WorldStateStore.Settings.MaxPageSize,
    EmptyText: '',
    Newline: '\n',
    BlankLine: '\n\n',
    Colon: ':',
    Hyphen: '-',
    CommaSpace: ', ',
    Joiner: ' | ',
    ListPrefix: '- ',
    HolderPrefix: 'holder: ',
    PlaceHolderTag: ' (place)',
    StorageHolderTag: ' (storage)',
    RelationArrow: ' -> ',
    PactArrow: ' <-> ',
    HiddenTag: 'hidden',
    HiddenKnownByPrefix: 'hidden (known by: ',
    HiddenKnownBySuffix: ')',
    PinnedTag: 'pinned',
    SourceTurnIdKey: 'sourceTurnId',
    MigratedForbiddenCategories: Object.freeze(['belonging', 'relation']),
    EmptyList: Object.freeze([]),
    Headings: Object.freeze({
      Items: 'ACTIVE ITEMS:',
      Relationships: 'ACTIVE RELATIONSHIPS:',
      Pacts: 'ACTIVE PACTS:',
    }),
    ListKeys: Object.freeze({
      Items: 'items',
      Relationships: 'relationships',
      Pacts: 'pacts',
    }),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
    }),
    AllowedCollectAttendeesKeys: Object.freeze(['turns', 'charactersById', 'encounterNpcs']),
    AllowedBuildScopedKeys: Object.freeze([
      'store',
      'campaignId',
      'characters',
      'encounterNpcs',
      'subjects',
      'chosenSubjectIds',
      'turns',
      'sceneLocations',
      'transcriptText',
    ]),
    OptionLabels: Object.freeze({
      CollectSceneAttendees: 'collectSceneAttendees options',
      BuildScopedWorldStateText: 'buildScopedWorldStateText options',
    }),
    Messages: Object.freeze({
      UnknownDeltaTypePrefix: 'Unsupported structured world-state delta type: ',
      InvalidOptionsSuffix: ' must be a plain object.',
      SymbolKeysSuffix: ' must not have symbol keys.',
      UnknownOptionKeyPrefix: 'Unsupported ',
      UnknownOptionKeyJoin: ' key: ',
    }),
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} label
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, label) {
    const settings = ScribeWorldStateBridge.Settings;
    const messages = settings.Messages;
    if (!EncounterConfig.isPlainObject(options)) {
      throw new TypeError(`${label}${messages.InvalidOptionsSuffix}`);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(`${label}${messages.SymbolKeysSuffix}`);
    }
    for (const optionKey of Object.keys(options)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${label}${messages.UnknownOptionKeyJoin}${optionKey}`);
      }
    }
  }

  /**
   * @param {object | null | undefined} campaign
   * @returns {readonly string[]}
   */
  static forbidCategoriesForCampaign(campaign) {
    const settings = ScribeWorldStateBridge.Settings;
    if (
      campaign !== null &&
      campaign !== undefined &&
      typeof campaign.worldStateMigratedAt === settings.Types.String &&
      campaign.worldStateMigratedAt.trim().length > settings.Zero
    ) {
      return settings.MigratedForbiddenCategories;
    }
    return settings.EmptyList;
  }

  /**
   * @param {ReadonlyArray<object>} operations
   * @returns {Readonly<{scribeOperations: Array<object>, structuredDeltas: Array<object>}>}
   */
  static partitionOperations(operations) {
    const scribeOperations = [];
    const structuredDeltas = [];
    for (const operation of operations) {
      if (ScribeAnswer.StructuredTypes.includes(operation.type)) {
        structuredDeltas.push(operation);
      } else {
        scribeOperations.push(operation);
      }
    }
    return Object.freeze({ scribeOperations, structuredDeltas });
  }

  /**
   * @param {object} operation
   * @param {string | null} [sourceTurnId]
   * @returns {object}
   * @throws {RangeError}
   */
  static toStoreDelta(operation, sourceTurnId = null) {
    const settings = ScribeWorldStateBridge.Settings;
    const types = ScribeAnswer.Type;
    const allowedKeys = WorldStateStore.Settings.AllowedDeltaKeysByType[operation.type];
    if (allowedKeys === undefined) {
      throw new RangeError(`${settings.Messages.UnknownDeltaTypePrefix}${String(operation.type)}`);
    }
    const turnAttachment =
      sourceTurnId !== null && allowedKeys.includes(settings.SourceTurnIdKey)
        ? { sourceTurnId }
        : {};

    switch (operation.type) {
      case types.ItemAdd: {
        return {
          type: operation.type,
          name: operation.name,
          holder: operation.holder,
          ...(typeof operation.notes === settings.Types.String && operation.notes.length > settings.Zero
            ? { notes: operation.notes }
            : {}),
          ...(operation.hidden === true ? { hidden: true } : {}),
          ...turnAttachment,
        };
      }
      case types.ItemMove: {
        return {
          type: operation.type,
          code: operation.code,
          holder: operation.holder,
          ...(typeof operation.notes === settings.Types.String && operation.notes.length > settings.Zero
            ? { notes: operation.notes }
            : {}),
          ...turnAttachment,
        };
      }
      case types.ItemSplit: {
        return {
          type: operation.type,
          code: operation.code,
          remaining: operation.remaining,
          branches: operation.branches.map((branch) => ({
            holder: branch.holder,
            notes: branch.notes,
          })),
          ...turnAttachment,
        };
      }
      case types.ItemUpdate: {
        return {
          type: operation.type,
          code: operation.code,
          notes: operation.notes,
          ...turnAttachment,
        };
      }
      case types.ItemRemove: {
        return {
          type: operation.type,
          code: operation.code,
          status: operation.status,
          ...(typeof operation.reason === settings.Types.String && operation.reason.length > settings.Zero
            ? { reason: operation.reason }
            : {}),
          ...turnAttachment,
        };
      }
      case types.ItemReveal:
      case types.PactReveal: {
        return {
          type: operation.type,
          code: operation.code,
          target: operation.target,
        };
      }
      case types.ItemConceal:
      case types.PactConceal: {
        return {
          type: operation.type,
          code: operation.code,
          ...(typeof operation.reason === settings.Types.String && operation.reason.length > settings.Zero
            ? { reason: operation.reason }
            : {}),
        };
      }
      case types.RelationSet: {
        return {
          type: operation.type,
          from: operation.from,
          to: operation.to,
          stance: operation.stance,
          ...(operation.hidden === true ? { hidden: true } : {}),
          ...turnAttachment,
        };
      }
      case types.RelationReveal: {
        return {
          type: operation.type,
          ...(operation.code !== undefined ? { code: operation.code } : { from: operation.from, to: operation.to }),
          target: operation.target,
        };
      }
      case types.RelationConceal: {
        return {
          type: operation.type,
          ...(operation.code !== undefined ? { code: operation.code } : { from: operation.from, to: operation.to }),
          ...(typeof operation.reason === settings.Types.String && operation.reason.length > settings.Zero
            ? { reason: operation.reason }
            : {}),
        };
      }
      case types.PactAdd: {
        return {
          type: operation.type,
          from: operation.from,
          to: operation.to,
          summary: operation.summary,
          ...(operation.hidden === true ? { hidden: true } : {}),
          ...turnAttachment,
        };
      }
      case types.PactUpdate: {
        return {
          type: operation.type,
          code: operation.code,
          summary: operation.summary,
          ...turnAttachment,
        };
      }
      case types.PactEnd: {
        return {
          type: operation.type,
          code: operation.code,
          status: operation.status,
          ...(typeof operation.reason === settings.Types.String && operation.reason.length > settings.Zero
            ? { reason: operation.reason }
            : {}),
          ...turnAttachment,
        };
      }
      default: {
        throw new RangeError(`${settings.Messages.UnknownDeltaTypePrefix}${String(operation.type)}`);
      }
    }
  }

  /**
   * @param {{turns: ReadonlyArray<object>, charactersById: ReadonlyMap<string, object>, encounterNpcs?: ReadonlyArray<object>}} [options]
   * @returns {ReadonlyArray<Readonly<{kind: string, ref: string, label: string}>>}
   * @throws {TypeError}
   */
  static collectSceneAttendees(options = {}) {
    const settings = ScribeWorldStateBridge.Settings;
    ScribeWorldStateBridge.#assertPlainOptions(
      options,
      settings.AllowedCollectAttendeesKeys,
      settings.OptionLabels.CollectSceneAttendees,
    );
    const { turns, charactersById, encounterNpcs = [] } = options;
    const types = settings.Types;
    const attendees = [];
    const seenKeys = new Set();

    /**
     * @param {string} kind
     * @param {string} ref
     * @param {string} label
     * @returns {void}
     */
    const addAttendee = (kind, ref, label) => {
      const key = `${kind}${settings.Colon}${ref}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        attendees.push(Object.freeze({ kind, ref, label }));
      }
    };

    /**
     * @param {unknown} characterId
     * @returns {void}
     */
    const addCharacterById = (characterId) => {
      if (typeof characterId !== types.String || characterId.trim().length === settings.Zero) {
        return;
      }
      const character = charactersById.get(characterId.trim());
      if (
        character !== undefined &&
        typeof character.id === types.String &&
        typeof character.name === types.String &&
        character.name.trim().length > settings.Zero
      ) {
        addAttendee(EntityRefKind.Character, character.id, character.name.trim());
      }
    };

    const npcByNameLower = new Map();
    for (const npc of encounterNpcs) {
      if (npc === null || typeof npc !== types.Object) {
        continue;
      }
      const handle = typeof npc.handle === types.String ? npc.handle.trim() : settings.EmptyText;
      const name = typeof npc.name === types.String ? npc.name.trim() : settings.EmptyText;
      if (handle.length === settings.Zero) {
        continue;
      }
      const resolvedLabel = name.length > settings.Zero ? name : handle;
      npcByNameLower.set(handle.toLowerCase(), { ref: handle, label: resolvedLabel });
      if (name.length > settings.Zero) {
        npcByNameLower.set(name.toLowerCase(), { ref: handle, label: resolvedLabel });
      }
    }

    for (const turn of turns) {
      for (const snapshot of [turn.sceneStateBefore, turn.sceneStateAfter]) {
        if (snapshot === null || typeof snapshot !== types.Object) {
          continue;
        }
        for (const idList of [snapshot.presentIds, snapshot.remoteIds]) {
          if (Array.isArray(idList)) {
            for (const characterId of idList) {
              addCharacterById(characterId);
            }
          }
        }
      }
      if (Array.isArray(turn.witnessIds)) {
        for (const witnessId of turn.witnessIds) {
          addCharacterById(witnessId);
        }
      }
      if (Array.isArray(turn.beats)) {
        for (const beat of turn.beats) {
          if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
            continue;
          }
          addCharacterById(beat?.characterId);
          if (Array.isArray(beat?.witnessIds)) {
            for (const witnessId of beat.witnessIds) {
              addCharacterById(witnessId);
            }
          }
          if (typeof beat?.speakerName === types.String) {
            const matchedNpc = npcByNameLower.get(beat.speakerName.trim().toLowerCase());
            if (matchedNpc !== undefined) {
              addAttendee(EntityRefKind.Npc, matchedNpc.ref, matchedNpc.label);
            }
          }
        }
      }
    }

    return Object.freeze(attendees);
  }

  /**
   * @param {(page: number, pageSize: number) => {total: number, items?: Array<object>, relationships?: Array<object>, pacts?: Array<object>}} fetchPage
   * @param {string} listKey
   * @returns {Array<object>}
   */
  static #collectAllPages(fetchPage, listKey) {
    const settings = ScribeWorldStateBridge.Settings;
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
   * @param {{visibility: string, knowers?: ReadonlyArray<{knowerLabel: string}>, pinned?: boolean}} entry
   * @returns {string}
   */
  static #formatMarkers(entry) {
    const settings = ScribeWorldStateBridge.Settings;
    const tags = [];
    if (entry.visibility === WorldStateVisibility.Hidden) {
      const knowerLabels = Array.isArray(entry.knowers)
        ? entry.knowers.map((knower) => knower.knowerLabel).filter((label) => label.length > settings.Zero)
        : [];
      if (knowerLabels.length > settings.Zero) {
        tags.push(`${settings.HiddenKnownByPrefix}${knowerLabels.join(settings.CommaSpace)}${settings.HiddenKnownBySuffix}`);
      } else {
        tags.push(settings.HiddenTag);
      }
    }
    if (entry.pinned === true) {
      tags.push(settings.PinnedTag);
    }
    return tags.length > settings.Zero ? `${settings.Joiner}${tags.join(settings.Joiner)}` : settings.EmptyText;
  }

  /**
   * @param {{store: object | null | undefined, campaignId: string, characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>, chosenSubjectIds?: ReadonlyArray<string>, turns?: ReadonlyArray<object>, sceneLocations?: ReadonlyArray<string>, transcriptText?: string}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static buildScopedWorldStateText(options = {}) {
    const settings = ScribeWorldStateBridge.Settings;
    ScribeWorldStateBridge.#assertPlainOptions(
      options,
      settings.AllowedBuildScopedKeys,
      settings.OptionLabels.BuildScopedWorldStateText,
    );
    const {
      store,
      campaignId,
      characters = [],
      encounterNpcs = [],
      subjects = [],
      chosenSubjectIds = [],
      turns = [],
      sceneLocations = [],
      transcriptText = settings.EmptyText,
    } = options;
    const types = settings.Types;
    const worldState = store !== null && store !== undefined ? store.worldState : null;
    if (
      worldState === null ||
      worldState === undefined ||
      typeof worldState !== types.Object ||
      typeof worldState.listItems !== types.Function ||
      typeof worldState.listRelationships !== types.Function ||
      typeof worldState.listPacts !== types.Function
    ) {
      return settings.EmptyText;
    }
    if (typeof worldState.hasAnyRecords === types.Function && !worldState.hasAnyRecords(campaignId)) {
      return settings.EmptyText;
    }

    const foldedTranscript = transcriptText.length > settings.Zero
      ? ScribeAnalyzer.fold(transcriptText).toLowerCase()
      : settings.EmptyText;
    const transcriptIndex = foldedTranscript.length > settings.Zero
      ? ScribeAnalyzer.index(foldedTranscript)
      : null;

    const entityKeys = new Set();
    const storagePrefixes = new Set();
    const subjectIdSet = new Set();
    const placeSlugs = new Set();

    /**
     * @param {string} kind
     * @param {string} ref
     * @returns {void}
     */
    const registerEntity = (kind, ref) => {
      const trimmedRef = ref.trim();
      if (trimmedRef.length === settings.Zero) {
        return;
      }
      entityKeys.add(`${kind}${settings.Colon}${trimmedRef}`);
      storagePrefixes.add(WorldStateEntityResolver.ownerPrefixForEntity(kind, trimmedRef));
    };

    /**
     * @param {unknown} rawPlace
     * @returns {void}
     */
    const registerPlace = (rawPlace) => {
      if (typeof rawPlace !== types.String || rawPlace.trim().length === settings.Zero) {
        return;
      }
      const slug = WorldStateEntityResolver.normalizeSlug(rawPlace);
      if (slug.length > settings.Zero) {
        placeSlugs.add(slug);
      }
    };

    const chosenSubjectSet = new Set(chosenSubjectIds);
    const chosenNormNames = new Set();
    for (const subject of subjects) {
      if (subject === null || typeof subject !== types.Object || subject.mergedInto !== null) {
        continue;
      }
      if (!chosenSubjectSet.has(subject.id)) {
        continue;
      }
      subjectIdSet.add(subject.id);
      registerEntity(EntityRefKind.Subject, subject.id);
      const isPlaceSubject =
        typeof subject.kind === types.String &&
        subject.kind.trim().toLowerCase() === ScribeCategory.SubjectKinds.Place;
      for (const candidateName of [subject.label, subject.name, ...(Array.isArray(subject.aka) ? subject.aka : [])]) {
        if (typeof candidateName === types.String && candidateName.trim().length > settings.Zero) {
          const normName = ScribeText.normaliseName(candidateName);
          if (normName.length > settings.Zero) {
            chosenNormNames.add(normName);
          }
          if (isPlaceSubject) {
            registerPlace(candidateName);
          }
        }
      }
    }

    const charactersById = new Map();
    for (const character of characters) {
      if (character === null || typeof character !== types.Object || typeof character.id !== types.String) {
        continue;
      }
      charactersById.set(character.id, character);
      const linkedChosen =
        typeof character.scribeSubjectId === types.String &&
        chosenSubjectSet.has(character.scribeSubjectId.trim());
      const names = [character.name, ...(Array.isArray(character.aliases) ? character.aliases : [])];
      const matchedName = names.some((candidateName) => {
        if (typeof candidateName !== types.String || candidateName.trim().length === settings.Zero) {
          return false;
        }
        if (chosenNormNames.has(ScribeText.normaliseName(candidateName))) {
          return true;
        }
        return (
          transcriptIndex !== null &&
          ScribeAnalyzer.found(foldedTranscript, transcriptIndex, ScribeAnalyzer.fold(candidateName).toLowerCase())
        );
      });
      if (linkedChosen || matchedName) {
        registerEntity(EntityRefKind.Character, character.id);
      }
    }

    for (const npc of encounterNpcs) {
      if (npc === null || typeof npc !== types.Object || typeof npc.handle !== types.String) {
        continue;
      }
      const handle = npc.handle.trim();
      const name = typeof npc.name === types.String ? npc.name.trim() : settings.EmptyText;
      if (handle.length === settings.Zero) {
        continue;
      }
      const matchedNpc = [handle, name].some((candidateName) => {
        if (candidateName.length === settings.Zero) {
          return false;
        }
        if (chosenNormNames.has(ScribeText.normaliseName(candidateName))) {
          return true;
        }
        return (
          transcriptIndex !== null &&
          ScribeAnalyzer.found(foldedTranscript, transcriptIndex, ScribeAnalyzer.fold(candidateName).toLowerCase())
        );
      });
      if (matchedNpc) {
        registerEntity(EntityRefKind.Npc, handle);
      }
    }

    const turnAttendees = ScribeWorldStateBridge.collectSceneAttendees({
      turns,
      charactersById,
      encounterNpcs,
    });
    for (const attendee of turnAttendees) {
      registerEntity(attendee.kind, attendee.ref);
    }

    for (const rawLocation of sceneLocations) {
      registerPlace(rawLocation);
    }
    for (const turn of turns) {
      registerPlace(turn?.sceneStateBefore?.location);
      registerPlace(turn?.sceneStateAfter?.location);
    }

    const storagePrefixList = [...storagePrefixes];
    const placeSlugList = [...placeSlugs];

    const allItems = ScribeWorldStateBridge.#collectAllPages(
      (page, pageSize) => worldState.listItems(campaignId, { status: ItemStatus.Active, page, pageSize }),
      settings.ListKeys.Items,
    );
    const allRelationships = ScribeWorldStateBridge.#collectAllPages(
      (page, pageSize) => worldState.listRelationships(campaignId, { page, pageSize }),
      settings.ListKeys.Relationships,
    );
    const allPacts = ScribeWorldStateBridge.#collectAllPages(
      (page, pageSize) => worldState.listPacts(campaignId, { status: PactStatus.Active, page, pageSize }),
      settings.ListKeys.Pacts,
    );

    const itemLines = [];
    for (const item of allItems) {
      let inScope = false;
      if (item.holderKind === ItemHolderKind.Character || item.holderKind === ItemHolderKind.Npc) {
        inScope =
          entityKeys.has(`${item.holderKind}${settings.Colon}${item.holderRef}`) ||
          subjectIdSet.has(item.holderRef);
      } else if (item.holderKind === ItemHolderKind.Storage) {
        inScope = storagePrefixList.some((prefix) => item.holderRef.startsWith(prefix));
      } else if (item.holderKind === ItemHolderKind.Place) {
        const labelSlug = WorldStateEntityResolver.normalizeSlug(item.holderLabel);
        inScope =
          placeSlugs.has(item.holderRef) ||
          placeSlugs.has(labelSlug) ||
          subjectIdSet.has(item.holderRef) ||
          placeSlugList.some((slug) => {
            return (
              slug.length >= settings.MinPlacePrefixSlugLength &&
              (item.holderRef.startsWith(`${slug}${settings.Hyphen}`) ||
                slug.startsWith(`${item.holderRef}${settings.Hyphen}`))
            );
          }) ||
          (transcriptIndex !== null &&
            ScribeAnalyzer.found(foldedTranscript, transcriptIndex, ScribeAnalyzer.fold(item.holderLabel).toLowerCase()));
      }
      if (!inScope) {
        continue;
      }
      const holderSuffix = item.holderKind === ItemHolderKind.Place
        ? settings.PlaceHolderTag
        : item.holderKind === ItemHolderKind.Storage
          ? settings.StorageHolderTag
          : settings.EmptyText;
      const details = [item.quantityText, item.description]
        .filter((part) => typeof part === types.String && part.trim().length > settings.Zero)
        .join(settings.CommaSpace);
      const detailSegment = details.length > settings.Zero ? `${settings.Joiner}${details}` : settings.EmptyText;
      itemLines.push(
        `${settings.ListPrefix}${item.code}${settings.Joiner}${item.name}${settings.Joiner}${settings.HolderPrefix}${item.holderLabel}${holderSuffix}${detailSegment}${ScribeWorldStateBridge.#formatMarkers(item)}`,
      );
    }

    const relationLines = [];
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
      relationLines.push(
        `${settings.ListPrefix}${relationship.code}${settings.Joiner}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.Joiner}${relationship.stance}${ScribeWorldStateBridge.#formatMarkers(relationship)}`,
      );
    }

    const pactLines = [];
    for (const pact of allPacts) {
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
      pactLines.push(
        `${settings.ListPrefix}${pact.code}${settings.Joiner}${pact.fromLabel}${settings.PactArrow}${pact.toLabel}${settings.Joiner}${pact.summary}${ScribeWorldStateBridge.#formatMarkers(pact)}`,
      );
    }

    const sections = [];
    if (itemLines.length > settings.Zero) {
      sections.push(`${settings.Headings.Items}${settings.Newline}${itemLines.join(settings.Newline)}`);
    }
    if (relationLines.length > settings.Zero) {
      sections.push(`${settings.Headings.Relationships}${settings.Newline}${relationLines.join(settings.Newline)}`);
    }
    if (pactLines.length > settings.Zero) {
      sections.push(`${settings.Headings.Pacts}${settings.Newline}${pactLines.join(settings.Newline)}`);
    }
    return sections.join(settings.BlankLine);
  }

  static {
    Object.freeze(this);
  }
}
