import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../store/enums/ItemStatus.mjs';
import { PactStatus } from '../store/enums/PactStatus.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';

export class WorldStateSlice {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    NegativeOne: -1,
    NumericRadix: 10,
    DefaultMaxFacetsPerRelationship: 4,
    FacetStrengthRank: Object.freeze({
      deep: 3,
      steady: 2,
      faint: 1,
    }),
    FacetCodePattern: /^RF(\d+)$/i,
    MinPlacePrefixSlugLength: 3,
    MaxPageSize: WorldStateStore.Settings.MaxPageSize,
    MaxNotableMilestonesPerPair: 5,
    MaxDirectionRefs: 8,
    MaxDirectionFocusLength: 300,
    ZeroPaddedRefPattern: /^(RF|RM)0*([1-9]\d*)$/i,
    PositiveRefCodePattern: /^(?:RF|RM)[1-9]\d*$/,
    WhitespaceCollapsePattern: /\s+/g,
    RefDroppedLogEvent: 'relationship.ref_dropped',
    EmptyText: '',
    Space: ' ',
    Comma: ',',
    Colon: ':',
    Hyphen: '-',
    CommaSpace: ', ',
    SemicolonSpace: '; ',
    Joiner: ' | ',
    ColonSpace: ': ',
    BulletPrefix: '- ',
    ChildBulletPrefix: '  - ',
    HolderPrefix: 'holder: ',
    OpenParen: ' (',
    CloseParen: ')',
    OpenBracket: '[',
    CloseBracket: ']',
    PlaceHolderTag: ' (place)',
    StorageHolderTag: ' (storage)',
    RelationArrow: ' -> ',
    PactArrow: ' <-> ',
    NowJoiner: ' | now: ',
    EmDashBondPrefix: ' — Bond: ',
    ProseNowJoiner: ' | Now: ',
    ProseFeelsPrefix: '  Feels: ',
    ProseKeyMomentsPrefix: '  Key moments: ',
    ProseDash: ' — ',
    DayPrefix: 'Day ',
    ScenePrefix: 'Scene #',
    TurnPrefix: 'Turn #',
    FacetRefPrefix: ' | facet: ',
    MilestoneTurnTagPrefix: ', Turn #',
    RefAnchorOpen: ' (',
    RefAnchorClose: '): ',
    HiddenPromptSuffix: ' (hidden)',
    HiddenMarker: 'hidden',
    HiddenKnownByPrefix: 'hidden (known by: ',
    HiddenKnownBySuffix: ')',
    PinnedTag: 'pinned',
    DropReason: Object.freeze({
      InvalidCode: 'invalid_code',
      NotFound: 'not_found',
      FadedFacet: 'faded_facet',
      NotVisible: 'not_visible',
      MaxRefsExceeded: 'max_refs_exceeded',
    }),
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
      Number: 'number',
      Object: 'object',
      Function: 'function',
    }),
    AllowedSelectOptionKeys: Object.freeze([
      'store',
      'campaignId',
      'subjectRefs',
      'relationshipScopeRefs',
      'maxFacetsPerRelationship',
      'sceneLocation',
      'sceneLocations',
      'mentionedPlaceSlugs',
      'viewerRef',
      'includeRetiredForTurnIds',
      'relationshipsPublicOnly',
      'relationshipsInScopePeopleOnly',
    ]),
    AllowedEntityRefKeys: Object.freeze(['kind', 'ref', 'label']),
    AllowedFormatOptionKeys: Object.freeze(['includeIds', 'includeHiddenTag']),
    AllowedResolveRefsOptionKeys: Object.freeze([
      'store',
      'campaignId',
      'targetCharacter',
      'refs',
      'maxRefs',
      'serverLog',
    ]),
    AllowedResolveActiveNpcSubjectRefsOptionKeys: Object.freeze([
      'characters',
      'scribeState',
      'activeNpcs',
    ]),
    Labels: Object.freeze({
      SelectOptions: 'WorldStateSlice.select options',
      SubjectRef: 'subjectRefs entry',
      RelationshipScopeRef: 'relationshipScopeRefs entry',
      ViewerRef: 'viewerRef',
      FormatOptions: 'WorldStateSlice.formatForPrompt options',
      ResolveRefsOptions: 'WorldStateSlice.resolveDirectionRefs options',
      ResolveActiveNpcSubjectRefsOptions: 'WorldStateSlice.resolveActiveNpcSubjectRefs options',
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
      RelationshipScopeRefsArray: 'relationshipScopeRefs must be null or an array.',
      MaxFacetsInvalid: 'maxFacets must be null or a positive safe integer.',
      FacetsArrayInvalid: 'facets must be an array.',
      CharactersArrayInvalid: 'characters must be an array.',
      ScribeStateInvalid: 'scribeState must be null or a plain object.',
      ActiveNpcsArrayInvalid: 'activeNpcs must be an array.',
      RefStringType: 'ref must be a string.',
      RefNonEmpty: 'ref must be a non-empty string.',
      SceneLocationType: 'sceneLocation must be null or a string.',
      SceneLocationsArray: 'sceneLocations must be an array of strings.',
      MentionedPlacesArray: 'mentionedPlaceSlugs must be an array of strings.',
      IncludeRetiredArray: 'includeRetiredForTurnIds must be an array of strings.',
      RelationshipsPublicOnlyBoolean: 'relationshipsPublicOnly must be a boolean.',
      RelationshipsInScopePeopleOnlyBoolean: 'relationshipsInScopePeopleOnly must be a boolean.',
      SelectionInvalid: 'selection must be a plain object with items, relationships, and pacts arrays.',
      IncludeIdsBoolean: 'includeIds must be a boolean.',
      IncludeHiddenTagBoolean: 'includeHiddenTag must be a boolean.',
      TargetCharacterInvalid: 'targetCharacter must be an object with a non-empty string id.',
      RawRefsInvalid: 'refs must be a string or an array of strings.',
      MaxRefsType: 'maxRefs must be a positive integer.',
      MaxRefsRange: 'maxRefs must be a positive integer.',
      ServerLogInvalid: 'serverLog must be null or provide warn().',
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
   * @param {{knowers?: ReadonlyArray<{knowerKind: string, knowerRef: string}>}} entry
   * @param {string} viewerKind
   * @param {string} viewerRef
   * @returns {boolean}
   */
  static #viewerInKnowers(entry, viewerKind, viewerRef) {
    return (
      Array.isArray(entry.knowers) &&
      entry.knowers.some((knower) => knower.knowerKind === viewerKind && knower.knowerRef === viewerRef)
    );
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
    } else if (entryKind === settings.EntryKind.Pact) {
      if (
        (entry.fromKind === viewerRef.kind && entry.fromRef === viewerRef.ref) ||
        (entry.toKind === viewerRef.kind && entry.toRef === viewerRef.ref)
      ) {
        return true;
      }
    } else if (entry.fromKind === viewerRef.kind && entry.fromRef === viewerRef.ref) {
      return true;
    }
    return WorldStateSlice.#viewerInKnowers(entry, viewerRef.kind, viewerRef.ref);
  }

  /**
   * @param {{characters: ReadonlyArray<object>, scribeState?: object | null, activeNpcs: ReadonlyArray<object>}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static resolveActiveNpcSubjectRefs(options = {}) {
    const settings = WorldStateSlice.Settings;
    const types = settings.Types;
    WorldStateSlice.#assertPlainOptions(
      options,
      settings.AllowedResolveActiveNpcSubjectRefsOptionKeys,
      settings.Labels.ResolveActiveNpcSubjectRefsOptions,
    );
    const { characters, scribeState = null, activeNpcs } = options;
    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Messages.CharactersArrayInvalid);
    }
    if (scribeState !== null && !EncounterConfig.isPlainObject(scribeState)) {
      throw new TypeError(settings.Messages.ScribeStateInvalid);
    }
    if (!Array.isArray(activeNpcs)) {
      throw new TypeError(settings.Messages.ActiveNpcsArrayInvalid);
    }

    const characterOwnedSubjectIds = new Set();
    const characterNameSlugs = new Set();
    for (const character of characters) {
      if (character === null || typeof character !== types.Object) {
        continue;
      }
      if (
        typeof character.scribeSubjectId === types.String &&
        character.scribeSubjectId.trim().length > settings.Zero
      ) {
        const ownedSurvivorId = scribeState !== null
          ? ScribeKnowledge.survivor(scribeState, character.scribeSubjectId.trim())
          : character.scribeSubjectId.trim();
        characterOwnedSubjectIds.add(ownedSurvivorId);
      }
      const identityLabels = [
        character.name,
        character.slug,
        ...(Array.isArray(character.aliases) ? character.aliases : []),
      ];
      for (const rawLabel of identityLabels) {
        if (typeof rawLabel !== types.String || rawLabel.trim().length === settings.Zero) {
          continue;
        }
        const normalizedLabel = ScribeText.normaliseName(rawLabel);
        if (normalizedLabel.length > settings.Zero) {
          characterNameSlugs.add(normalizedLabel);
        }
        const normalizedSlug = WorldStateEntityResolver.normalizeSlug(rawLabel);
        if (normalizedSlug.length > settings.Zero) {
          characterNameSlugs.add(normalizedSlug);
        }
      }
    }

    const nonCharSubjectIdsByKey = new Map();
    if (scribeState !== null && Array.isArray(scribeState.subjects)) {
      for (const subject of scribeState.subjects) {
        if (
          subject === null ||
          typeof subject !== types.Object ||
          subject.mergedInto !== null ||
          characterOwnedSubjectIds.has(subject.id) ||
          (
            typeof subject.kind === types.String &&
            subject.kind.trim().length > settings.Zero &&
            subject.kind.trim().toLowerCase() !== ScribeCategory.SubjectKinds.Character
          )
        ) {
          continue;
        }
        const subjectLabels = [subject.label, subject.name, ...(Array.isArray(subject.aka) ? subject.aka : [])];
        for (const rawSubjectLabel of subjectLabels) {
          if (typeof rawSubjectLabel !== types.String || rawSubjectLabel.trim().length === settings.Zero) {
            continue;
          }
          for (const candidateKey of [
            ScribeText.normaliseName(rawSubjectLabel),
            WorldStateEntityResolver.normalizeSlug(rawSubjectLabel),
          ]) {
            if (candidateKey.length === settings.Zero) {
              continue;
            }
            let matchedIds = nonCharSubjectIdsByKey.get(candidateKey);
            if (matchedIds === undefined) {
              matchedIds = new Set();
              nonCharSubjectIdsByKey.set(candidateKey, matchedIds);
            }
            matchedIds.add(subject.id);
          }
        }
      }
    }

    const resolvedRefs = [];
    const seenRefs = new Set();
    /**
     * @param {string} rawRef
     * @returns {void}
     */
    const addResolvedRef = (rawRef) => {
      if (typeof rawRef !== types.String) {
        return;
      }
      const trimmedRef = rawRef.trim();
      if (trimmedRef.length > settings.Zero && !seenRefs.has(trimmedRef)) {
        seenRefs.add(trimmedRef);
        resolvedRefs.push(trimmedRef);
      }
    };

    for (const npc of activeNpcs) {
      if (npc === null || typeof npc !== types.Object) {
        continue;
      }
      const npcLookupKeys = new Set();
      const hasNpcName = typeof npc.name === types.String && npc.name.trim().length > settings.Zero;
      if (hasNpcName) {
        const npcNameNorm = ScribeText.normaliseName(npc.name);
        const npcNameSlug = WorldStateEntityResolver.normalizeSlug(npc.name);
        const nameCollidesWithCharacter =
          (npcNameNorm.length > settings.Zero && characterNameSlugs.has(npcNameNorm)) ||
          (npcNameSlug.length > settings.Zero && characterNameSlugs.has(npcNameSlug));
        if (!nameCollidesWithCharacter) {
          if (npcNameNorm.length > settings.Zero) {
            npcLookupKeys.add(npcNameNorm);
          }
          if (npcNameSlug.length > settings.Zero) {
            npcLookupKeys.add(npcNameSlug);
            addResolvedRef(npcNameSlug);
          }
        }
      }
      if (typeof npc.handle === types.String && npc.handle.trim().length > settings.Zero) {
        const npcHandleNorm = ScribeText.normaliseName(npc.handle);
        const npcHandleSlug = WorldStateEntityResolver.normalizeSlug(npc.handle);
        const handleCollidesWithCharacter =
          (npcHandleNorm.length > settings.Zero && characterNameSlugs.has(npcHandleNorm)) ||
          (npcHandleSlug.length > settings.Zero && characterNameSlugs.has(npcHandleSlug));
        if (!handleCollidesWithCharacter) {
          if (npcHandleNorm.length > settings.Zero) {
            npcLookupKeys.add(npcHandleNorm);
          }
          if (npcHandleSlug.length > settings.Zero) {
            npcLookupKeys.add(npcHandleSlug);
            if (!hasNpcName) {
              addResolvedRef(npcHandleSlug);
            }
          }
        }
      }
      for (const lookupKey of npcLookupKeys) {
        const matchedSubjectIds = nonCharSubjectIdsByKey.get(lookupKey);
        if (matchedSubjectIds !== undefined) {
          for (const matchedSubjectId of matchedSubjectIds) {
            addResolvedRef(matchedSubjectId);
          }
        }
      }
    }

    return Object.freeze(resolvedRefs);
  }

  /**
   * @param {string | ReadonlyArray<string>} rawRefs
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static parseDirectionRefCodes(rawRefs) {
    const settings = WorldStateSlice.Settings;
    const rawItems = typeof rawRefs === settings.Types.String
      ? [rawRefs]
      : Array.isArray(rawRefs)
        ? rawRefs
        : null;
    if (rawItems === null) {
      throw new TypeError(settings.Messages.RawRefsInvalid);
    }
    const seen = new Set();
    const parsed = [];
    for (const rawItem of rawItems) {
      if (typeof rawItem !== settings.Types.String) {
        throw new TypeError(settings.Messages.RawRefsInvalid);
      }
      for (const rawPart of rawItem.split(settings.Comma)) {
        const upperCode = rawPart.trim().toUpperCase();
        if (upperCode.length === settings.Zero) {
          continue;
        }
        const zeroPaddedMatch = settings.ZeroPaddedRefPattern.exec(upperCode);
        const cleanCode = zeroPaddedMatch !== null
          ? `${zeroPaddedMatch[settings.One]}${zeroPaddedMatch[settings.Two]}`
          : upperCode;
        if (!seen.has(cleanCode)) {
          seen.add(cleanCode);
          parsed.push(cleanCode);
        }
      }
    }
    return Object.freeze(parsed);
  }

  /**
   * @param {unknown} rawFocus
   * @returns {string}
   */
  static normalizeDirectionFocus(rawFocus) {
    const settings = WorldStateSlice.Settings;
    if (typeof rawFocus !== settings.Types.String) {
      return settings.EmptyText;
    }
    return rawFocus
      .replace(settings.WhitespaceCollapsePattern, settings.Space)
      .trim()
      .slice(settings.Zero, settings.MaxDirectionFocusLength)
      .trim();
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
   * @param {unknown} maxFacets
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #validateMaxFacets(maxFacets) {
    const settings = WorldStateSlice.Settings;
    if (maxFacets === null) {
      return;
    }
    if (typeof maxFacets !== settings.Types.Number || !Number.isSafeInteger(maxFacets)) {
      throw new TypeError(settings.Messages.MaxFacetsInvalid);
    }
    if (maxFacets <= settings.Zero) {
      throw new RangeError(settings.Messages.MaxFacetsInvalid);
    }
  }

  /**
   * @param {ReadonlyArray<object>} facets
   * @param {number | null} maxFacets
   * @returns {ReadonlyArray<object>}
   * @throws {TypeError | RangeError}
   */
  static capFacets(facets, maxFacets) {
    const settings = WorldStateSlice.Settings;
    const types = settings.Types;
    if (!Array.isArray(facets)) {
      throw new TypeError(settings.Messages.FacetsArrayInvalid);
    }
    WorldStateSlice.#validateMaxFacets(maxFacets);
    if (maxFacets === null) {
      return Object.freeze([...facets]);
    }
    const pinnedFacets = [];
    const unpinnedFacets = [];
    for (const facet of facets) {
      if (facet !== null && typeof facet === types.Object && facet.pinned === true) {
        pinnedFacets.push(facet);
      } else {
        unpinnedFacets.push(facet);
      }
    }
    const strengthRank = settings.FacetStrengthRank;
    unpinnedFacets.sort((left, right) => {
      const leftRank = left !== null && typeof left === types.Object && typeof left.strength === types.String && Object.hasOwn(strengthRank, left.strength)
        ? strengthRank[left.strength]
        : settings.Zero;
      const rightRank = right !== null && typeof right === types.Object && typeof right.strength === types.String && Object.hasOwn(strengthRank, right.strength)
        ? strengthRank[right.strength]
        : settings.Zero;
      if (rightRank !== leftRank) {
        return rightRank - leftRank;
      }
      const leftUpdated = left !== null && typeof left === types.Object && typeof left.updatedAt === types.String
        ? left.updatedAt
        : settings.EmptyText;
      const rightUpdated = right !== null && typeof right === types.Object && typeof right.updatedAt === types.String
        ? right.updatedAt
        : settings.EmptyText;
      if (rightUpdated > leftUpdated) {
        return settings.One;
      }
      if (rightUpdated < leftUpdated) {
        return settings.NegativeOne;
      }
      const leftMatch = left !== null && typeof left === types.Object && typeof left.code === types.String
        ? settings.FacetCodePattern.exec(left.code)
        : null;
      const rightMatch = right !== null && typeof right === types.Object && typeof right.code === types.String
        ? settings.FacetCodePattern.exec(right.code)
        : null;
      const leftCodeNum = leftMatch !== null
        ? Number.parseInt(leftMatch[settings.One], settings.NumericRadix)
        : settings.Zero;
      const rightCodeNum = rightMatch !== null
        ? Number.parseInt(rightMatch[settings.One], settings.NumericRadix)
        : settings.Zero;
      if (rightCodeNum !== leftCodeNum) {
        return rightCodeNum - leftCodeNum;
      }
      const leftId = left !== null && typeof left === types.Object && typeof left.id === types.String
        ? left.id
        : settings.EmptyText;
      const rightId = right !== null && typeof right === types.Object && typeof right.id === types.String
        ? right.id
        : settings.EmptyText;
      if (rightId > leftId) {
        return settings.One;
      }
      if (rightId < leftId) {
        return settings.NegativeOne;
      }
      return settings.Zero;
    });
    return Object.freeze([...pinnedFacets, ...unpinnedFacets.slice(settings.Zero, maxFacets)]);
  }

  /**
   * @param {{store: object, campaignId: string, subjectRefs?: ReadonlyArray<{kind: string, ref: string, label?: string}>, relationshipScopeRefs?: ReadonlyArray<{kind: string, ref: string, label?: string}> | null, maxFacetsPerRelationship?: number | null, sceneLocation?: string | null, sceneLocations?: ReadonlyArray<string>, mentionedPlaceSlugs?: ReadonlyArray<string>, viewerRef?: {kind: string, ref: string, label?: string} | null, includeRetiredForTurnIds?: ReadonlyArray<string>, relationshipsPublicOnly?: boolean, relationshipsInScopePeopleOnly?: boolean}} [options]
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
      relationshipScopeRefs = null,
      maxFacetsPerRelationship = null,
      sceneLocation = settings.EmptyText,
      sceneLocations = [],
      mentionedPlaceSlugs = [],
      viewerRef = null,
      includeRetiredForTurnIds = [],
      relationshipsPublicOnly = false,
      relationshipsInScopePeopleOnly = false,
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
    if (relationshipScopeRefs !== null && !Array.isArray(relationshipScopeRefs)) {
      throw new TypeError(messages.RelationshipScopeRefsArray);
    }
    const validatedRelationshipScopeRefs = relationshipScopeRefs === null
      ? null
      : relationshipScopeRefs.map((entry) =>
          WorldStateSlice.#validateEntityRef(entry, settings.Labels.RelationshipScopeRef),
        );
    WorldStateSlice.#validateMaxFacets(maxFacetsPerRelationship);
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
    if (typeof relationshipsPublicOnly !== types.Boolean) {
      throw new TypeError(messages.RelationshipsPublicOnlyBoolean);
    }
    if (typeof relationshipsInScopePeopleOnly !== types.Boolean) {
      throw new TypeError(messages.RelationshipsInScopePeopleOnlyBoolean);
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

    const relEntityKeys = validatedRelationshipScopeRefs === null
      ? null
      : new Set(
          validatedRelationshipScopeRefs.map((refEntry) => `${refEntry.kind}${settings.Colon}${refEntry.ref}`),
        );

    const visibleRelationships = [];
    const hiddenRelationships = [];
    for (const relationship of allRelationships) {
      const fromKey = `${relationship.fromKind}${settings.Colon}${relationship.fromRef}`;
      const toKey = `${relationship.toKind}${settings.Colon}${relationship.toRef}`;
      if (relEntityKeys !== null) {
        if (!relEntityKeys.has(fromKey) || !relEntityKeys.has(toKey)) {
          continue;
        }
      } else {
        const fromInScope = entityKeys.has(fromKey) || subjectIdSet.has(relationship.fromRef);
        const toInScope = entityKeys.has(toKey) || subjectIdSet.has(relationship.toRef);
        if (!fromInScope && !toInScope) {
          continue;
        }
        if (
          relationshipsInScopePeopleOnly &&
          ((!fromInScope && relationship.fromKind !== EntityRefKind.Subject) ||
            (!toInScope && relationship.toKind !== EntityRefKind.Subject))
        ) {
          continue;
        }
      }
      const activeFacets = Array.isArray(relationship.facets)
        ? relationship.facets.filter((facet) => facet.status === RelationshipFacetStatus.Active)
        : [];
      const rawMilestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];

      if (validatedViewerRef === null && !relationshipsPublicOnly) {
        visibleRelationships.push(
          Object.freeze({
            ...relationship,
            facets: WorldStateSlice.capFacets(activeFacets, maxFacetsPerRelationship),
            milestones: Object.freeze(rawMilestones),
          }),
        );
        continue;
      }

      if (relationshipsPublicOnly) {
        if (relationship.visibility !== WorldStateVisibility.Public) {
          hiddenRelationships.push(relationship);
          hiddenRelationships.push(...WorldStateSlice.capFacets(activeFacets, maxFacetsPerRelationship));
          hiddenRelationships.push(...rawMilestones);
          continue;
        }
        const visibleFacets = [];
        const hiddenFacets = [];
        for (const facet of activeFacets) {
          if (facet.visibility === WorldStateVisibility.Public) {
            visibleFacets.push(facet);
          } else {
            hiddenFacets.push(facet);
          }
        }
        hiddenRelationships.push(...WorldStateSlice.capFacets(hiddenFacets, maxFacetsPerRelationship));
        const visibleMilestones = [];
        for (const milestone of rawMilestones) {
          if (milestone.visibility === WorldStateVisibility.Public) {
            visibleMilestones.push(milestone);
          } else {
            hiddenRelationships.push(milestone);
          }
        }
        visibleRelationships.push(
          Object.freeze({
            ...relationship,
            facets: WorldStateSlice.capFacets(visibleFacets, maxFacetsPerRelationship),
            milestones: Object.freeze(visibleMilestones),
          }),
        );
        continue;
      }

      const rootVisible = WorldStateSlice.#isVisibleToViewer(
        relationship,
        settings.EntryKind.Relationship,
        validatedViewerRef,
        viewerStoragePrefix,
      );
      if (!rootVisible) {
        hiddenRelationships.push(relationship);
        const hiddenFacets = [];
        for (const facet of activeFacets) {
          if (!WorldStateSlice.#viewerInKnowers(facet, validatedViewerRef.kind, validatedViewerRef.ref)) {
            hiddenFacets.push(facet);
          }
        }
        hiddenRelationships.push(...WorldStateSlice.capFacets(hiddenFacets, maxFacetsPerRelationship));
        for (const milestone of rawMilestones) {
          if (!WorldStateSlice.#viewerInKnowers(milestone, validatedViewerRef.kind, validatedViewerRef.ref)) {
            hiddenRelationships.push(milestone);
          }
        }
        continue;
      }
      const isOwner =
        relationship.fromKind === validatedViewerRef.kind &&
        relationship.fromRef === validatedViewerRef.ref;
      const visibleFacets = [];
      const hiddenFacets = [];
      for (const facet of activeFacets) {
        if (
          isOwner ||
          facet.visibility === WorldStateVisibility.Public ||
          WorldStateSlice.#viewerInKnowers(facet, validatedViewerRef.kind, validatedViewerRef.ref)
        ) {
          visibleFacets.push(facet);
        } else {
          hiddenFacets.push(facet);
        }
      }
      hiddenRelationships.push(...WorldStateSlice.capFacets(hiddenFacets, maxFacetsPerRelationship));
      const visibleMilestones = [];
      for (const milestone of rawMilestones) {
        if (
          isOwner ||
          milestone.visibility === WorldStateVisibility.Public ||
          WorldStateSlice.#viewerInKnowers(milestone, validatedViewerRef.kind, validatedViewerRef.ref)
        ) {
          visibleMilestones.push(milestone);
        } else {
          hiddenRelationships.push(milestone);
        }
      }
      visibleRelationships.push(
        Object.freeze({
          ...relationship,
          facets: WorldStateSlice.capFacets(visibleFacets, maxFacetsPerRelationship),
          milestones: Object.freeze(visibleMilestones),
        }),
      );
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
      const trimmedTemperature =
        typeof relationship.temperature === types.String ? relationship.temperature.trim() : settings.EmptyText;
      const rawFacets = Array.isArray(relationship.facets) ? relationship.facets : [];
      const activeFacets = rawFacets.filter((facet) => facet.status === RelationshipFacetStatus.Active);
      const facetCodeById = new Map(
        activeFacets
          .filter((facet) => typeof facet.id === types.String && typeof facet.code === types.String)
          .map((facet) => [facet.id, facet.code]),
      );
      const rawMilestones = Array.isArray(relationship.milestones) ? relationship.milestones : [];
      const selectedMilestones = WorldStateEntityResolver.selectMilestonesForPrompt(
        rawMilestones,
        settings.MaxNotableMilestonesPerPair,
      );

      if (includeIds) {
        const temperatureSuffix = trimmedTemperature.length > settings.Zero
          ? `${settings.NowJoiner}${trimmedTemperature}`
          : settings.EmptyText;
        const summaryText = `${relationship.bond}${temperatureSuffix}`;
        relationsLines.push(
          `${settings.BulletPrefix}${relationship.code}${settings.Joiner}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.Joiner}${summaryText}${visibilitySuffix}`,
        );
        for (const facet of activeFacets) {
          const facetVisSuffix = WorldStateSlice.#formatVisibilitySuffix(facet, true, includeHiddenTag);
          relationsLines.push(
            `${settings.ChildBulletPrefix}${facet.code}${settings.Joiner}${facet.kind}${settings.OpenParen}${facet.strength}${settings.CloseParen}${settings.Joiner}${facet.text}${facetVisSuffix}`,
          );
        }
        for (const milestone of selectedMilestones) {
          const milestoneVisSuffix = WorldStateSlice.#formatVisibilitySuffix(milestone, true, includeHiddenTag);
          const provenanceParts = [];
          if (Number.isInteger(milestone.day)) {
            provenanceParts.push(`${settings.DayPrefix}${milestone.day}`);
          }
          if (Number.isInteger(milestone.sceneNumber)) {
            provenanceParts.push(`${settings.ScenePrefix}${milestone.sceneNumber}`);
          }
          if (Number.isInteger(milestone.turnSeq)) {
            provenanceParts.push(`${settings.TurnPrefix}${milestone.turnSeq}`);
          }
          const provenancePrefix = provenanceParts.length > settings.Zero
            ? `${settings.OpenBracket}${provenanceParts.join(settings.CommaSpace)}${settings.CloseBracket}${settings.Space}`
            : settings.EmptyText;
          const facetCode = typeof milestone.facetId === types.String ? facetCodeById.get(milestone.facetId) : undefined;
          const facetSuffix = facetCode !== undefined ? `${settings.FacetRefPrefix}${facetCode}` : settings.EmptyText;
          relationsLines.push(
            `${settings.ChildBulletPrefix}${milestone.code}${settings.Joiner}${milestone.weight}${settings.Joiner}${provenancePrefix}${milestone.summary}${facetSuffix}${milestoneVisSuffix}`,
          );
        }
      } else {
        const proseTempSuffix = trimmedTemperature.length > settings.Zero
          ? `${settings.ProseNowJoiner}${trimmedTemperature}`
          : settings.EmptyText;
        relationsLines.push(
          `${settings.BulletPrefix}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.EmDashBondPrefix}${relationship.bond}${proseTempSuffix}${visibilitySuffix}`,
        );
        if (activeFacets.length > settings.Zero) {
          const facetParts = activeFacets.map((facet) => {
            const facetVisSuffix = WorldStateSlice.#formatVisibilitySuffix(facet, false, includeHiddenTag);
            return `${facet.kind}${settings.OpenParen}${facet.strength}${settings.CloseParen}${settings.ProseDash}${facet.text}${facetVisSuffix}`;
          });
          relationsLines.push(`${settings.ProseFeelsPrefix}${facetParts.join(settings.SemicolonSpace)}`);
        }
        if (selectedMilestones.length > settings.Zero) {
          const milestoneParts = selectedMilestones.map((milestone) => {
            const milestoneVisSuffix = WorldStateSlice.#formatVisibilitySuffix(milestone, false, includeHiddenTag);
            const turnTag = Number.isInteger(milestone.turnSeq)
              ? `${settings.MilestoneTurnTagPrefix}${milestone.turnSeq}`
              : settings.EmptyText;
            return `${milestone.summary}${settings.OpenParen}${milestone.weight}${turnTag}${settings.CloseParen}${milestoneVisSuffix}`;
          });
          relationsLines.push(`${settings.ProseKeyMomentsPrefix}${milestoneParts.join(settings.SemicolonSpace)}`);
        }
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

  /**
   * @param {{store: object, campaignId: string, targetCharacter: {id: string}, refs: string | ReadonlyArray<string>, maxRefs?: number, serverLog?: {warn: (scope: string, fields?: Record<string, unknown>) => void} | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static resolveDirectionRefs(options = {}) {
    const settings = WorldStateSlice.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    WorldStateSlice.#assertPlainOptions(
      options,
      settings.AllowedResolveRefsOptionKeys,
      settings.Labels.ResolveRefsOptions,
    );

    const {
      store,
      campaignId,
      targetCharacter,
      refs,
      maxRefs = settings.MaxDirectionRefs,
      serverLog = null,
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
    if (
      targetCharacter === null ||
      targetCharacter === undefined ||
      typeof targetCharacter !== types.Object ||
      Array.isArray(targetCharacter) ||
      typeof targetCharacter.id !== types.String ||
      targetCharacter.id.trim().length === settings.Zero
    ) {
      throw new TypeError(messages.TargetCharacterInvalid);
    }
    const cleanCharacterId = targetCharacter.id.trim();
    const allParsedCodes = WorldStateSlice.parseDirectionRefCodes(refs);
    if (typeof maxRefs !== types.Number) {
      throw new TypeError(messages.MaxRefsType);
    }
    if (!Number.isInteger(maxRefs) || maxRefs < settings.One) {
      throw new RangeError(messages.MaxRefsRange);
    }
    if (
      serverLog !== null &&
      (typeof serverLog !== types.Object || Array.isArray(serverLog) || typeof serverLog.warn !== types.Function)
    ) {
      throw new TypeError(messages.ServerLogInvalid);
    }

    const worldState = typeof store.getFacet === types.Function ? store : store.worldState;
    if (
      worldState === null ||
      worldState === undefined ||
      typeof worldState !== types.Object ||
      typeof worldState.getFacet !== types.Function ||
      typeof worldState.getMilestone !== types.Function ||
      typeof worldState.getRelationship !== types.Function
    ) {
      return Object.freeze([]);
    }

    /**
     * @param {string} code
     * @param {string} reason
     * @returns {void}
     */
    const logDrop = (code, reason) => {
      if (serverLog !== null) {
        serverLog.warn(settings.RefDroppedLogEvent, {
          campaignId: cleanCampaignId,
          characterId: cleanCharacterId,
          code,
          reason,
        });
      }
    };

    const keptCodes = allParsedCodes.slice(settings.Zero, maxRefs);
    for (const excessCode of allParsedCodes.slice(maxRefs)) {
      logDrop(excessCode, settings.DropReason.MaxRefsExceeded);
    }

    const codePatterns = WorldStateStore.Settings.CodePatterns;
    const resolvedLines = [];
    for (const code of keptCodes) {
      if (
        code.length > WorldStateStore.Settings.MaxRefLength ||
        !settings.PositiveRefCodePattern.test(code)
      ) {
        logDrop(code, settings.DropReason.InvalidCode);
        continue;
      }
      const isFacet = codePatterns.relationship_facet.test(code);

      const row = isFacet
        ? worldState.getFacet(cleanCampaignId, code)
        : worldState.getMilestone(cleanCampaignId, code);
      if (row === null) {
        logDrop(code, settings.DropReason.NotFound);
        continue;
      }
      if (isFacet && row.status !== RelationshipFacetStatus.Active) {
        logDrop(code, settings.DropReason.FadedFacet);
        continue;
      }

      const parentRoot = worldState.getRelationship(cleanCampaignId, row.relationshipId);
      if (parentRoot === null) {
        logDrop(code, settings.DropReason.NotFound);
        continue;
      }

      const parentIsOwned =
        parentRoot.fromKind === EntityRefKind.Character &&
        parentRoot.fromRef === cleanCharacterId;
      const parentVisible =
        parentIsOwned ||
        parentRoot.visibility === WorldStateVisibility.Public ||
        WorldStateSlice.#viewerInKnowers(parentRoot, EntityRefKind.Character, cleanCharacterId);
      const rowAccessible =
        parentIsOwned ||
        (parentVisible && row.visibility === WorldStateVisibility.Public) ||
        WorldStateSlice.#viewerInKnowers(row, EntityRefKind.Character, cleanCharacterId);
      if (!rowAccessible) {
        logDrop(code, settings.DropReason.NotVisible);
        continue;
      }

      if (isFacet) {
        resolvedLines.push(
          `${parentRoot.fromLabel}${settings.RelationArrow}${parentRoot.toLabel}${settings.RefAnchorOpen}${row.kind}${settings.CommaSpace}${row.strength}${settings.RefAnchorClose}${row.text}`,
        );
      } else {
        const turnTag = Number.isInteger(row.turnSeq)
          ? `${settings.MilestoneTurnTagPrefix}${row.turnSeq}`
          : settings.EmptyText;
        resolvedLines.push(
          `${parentRoot.fromLabel}${settings.RelationArrow}${parentRoot.toLabel}${settings.RefAnchorOpen}${row.weight}${turnTag}${settings.RefAnchorClose}${row.summary}`,
        );
      }
    }

    return Object.freeze(resolvedLines);
  }

  static {
    Object.freeze(this);
  }
}
