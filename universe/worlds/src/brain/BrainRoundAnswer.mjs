import { TagReader } from '../engine/TagReader.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { WorldStateRoster } from '../scribe/WorldStateRoster.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterTemplate } from '../store/CharacterTemplate.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { EntryState } from '../store/enums/EntryState.mjs';
import { ProposalAction } from '../store/enums/ProposalAction.mjs';
import { RelationshipFacetKind } from '../store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../store/enums/RelationshipMilestoneWeight.mjs';
import { WorldStateVisibility } from '../store/enums/WorldStateVisibility.mjs';
import { BrainRoundRequest } from './BrainRoundRequest.mjs';

export class BrainRoundAnswer {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    EmptyText: '',
    Colon: ':',
    Pipe: '|',
    StringType: 'string',
    PositiveIntPattern: /^[1-9]\d*$/,
    Fields: Object.freeze({
      To: 'to',
      Bond: 'bond',
      Temperature: 'temperature',
      FacetText: 'text',
      MilestoneSummary: 'summary',
    }),
  });

  /**
   * @param {string} first
   * @param {string} second
   * @returns {boolean}
   */
  static #sameText(first, second) {
    return first.trim().toLowerCase() === second.trim().toLowerCase();
  }

  /**
   * @param {string | null} first
   * @param {string | null} second
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #sameAbout(first, second) {
    const firstNormalised = first === null ? null : ScribeText.normaliseName(first);
    const secondNormalised = second === null ? null : ScribeText.normaliseName(second);
    return firstNormalised === secondNormalised;
  }

  /**
   * @param {string} action
   * @param {{id: string, kind: string, aboutName: string | null}} target
   * @param {string | null} text
   * @returns {Readonly<{action: string, entryId: string, kind: string, aboutName: string | null, field: null, text: string | null}>}
   */
  static #targetProposal(action, target, text) {
    return Object.freeze({
      action,
      entryId: target.id,
      kind: target.kind,
      aboutName: target.aboutName,
      field: null,
      text,
    });
  }

  /**
   * @param {string} kind
   * @param {string} ref
   * @returns {string}
   */
  static #pairKey(kind, ref) {
    return `${kind}${BrainRoundAnswer.Settings.Colon}${ref}`;
  }

  /**
   * @param {unknown} rawTo
   * @param {{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}} entityContext
   * @param {string | null} characterId
   * @param {object | null} scribeState
   * @returns {Readonly<{kind: string, ref: string, label: string, storeToken: string}> | null}
   * @throws {TypeError}
   */
  static #resolveTarget(rawTo, entityContext, characterId, scribeState) {
    const settings = BrainRoundAnswer.Settings;
    const wsSettings = WorldStateStore.Settings;
    if (typeof rawTo !== settings.StringType) {
      return null;
    }
    const trimmedTo = rawTo.trim();
    if (trimmedTo.length === settings.Zero) {
      return null;
    }
    if (CardEntryRules.findLineProblem(trimmedTo, settings.Fields.To, wsSettings.MaxLabelLength) !== null) {
      return null;
    }
    try {
      if (CharacterTemplate.normalizePresetTarget(trimmedTo) === null) {
        return null;
      }
      const resolved = WorldStateRoster.resolveEntityCanonical(trimmedTo, {
        entityContext,
        state: scribeState,
      });
      if (
        resolved.kind === EntityRefKind.Character &&
        characterId !== null &&
        resolved.ref === characterId
      ) {
        return null;
      }
      return resolved;
    } catch (error) {
      if (error instanceof RangeError) {
        return null;
      }
      throw error;
    }
  }

  /**
   * @param {Readonly<Record<string, string>>} attributes
   * @param {string | undefined} defaultVisibility
   * @returns {{valid: boolean, value: string | undefined}}
   */
  static #parseVisibilityAttr(attributes, defaultVisibility) {
    const attrName = BrainRoundRequest.Settings.Attr.Visibility;
    if (!Object.hasOwn(attributes, attrName)) {
      return { valid: true, value: defaultVisibility };
    }
    const candidate = attributes[attrName].trim().toLowerCase();
    if (!WorldStateVisibility.isValid(candidate)) {
      return { valid: false, value: undefined };
    }
    return { valid: true, value: candidate };
  }

  /**
   * @param {unknown} rawId
   * @param {ReadonlyMap<string, object>} facetByCode
   * @param {ReadonlyMap<string, object>} facetOwnerByCode
   * @param {ReadonlySet<string>} seenFacetCodes
   * @returns {{facet: object, owner: object, upperCode: string} | null}
   */
  static #lookupOwnedActiveFacet(rawId, facetByCode, facetOwnerByCode, seenFacetCodes) {
    const settings = BrainRoundAnswer.Settings;
    if (typeof rawId !== settings.StringType) {
      return null;
    }
    const upperCode = rawId.trim().toUpperCase();
    if (upperCode.length === settings.Zero || seenFacetCodes.has(upperCode)) {
      return null;
    }
    const facet = facetByCode.get(upperCode);
    const owner = facetOwnerByCode.get(upperCode);
    if (
      facet === undefined ||
      owner === undefined ||
      facet.status !== RelationshipFacetStatus.Active ||
      facet.pinned === true
    ) {
      return null;
    }
    return { facet, owner, upperCode };
  }

  /**
   * @param {string} action
   * @param {string} aboutName
   * @param {string | null} text
   * @param {Record<string, unknown>} payload
   * @returns {Readonly<{action: string, entryId: null, kind: null, aboutName: string, field: null, text: string | null, payload: Readonly<Record<string, unknown>>}>}
   */
  static #relProposal(action, aboutName, text, payload) {
    return Object.freeze({
      action,
      entryId: null,
      kind: null,
      aboutName,
      field: null,
      text,
      payload: Object.freeze(payload),
    });
  }

  /**
   * @param {{text: string, aliases: Map<string, string>, entries: ReadonlyArray<{id: string, kind: string, aboutName: string | null, aboutCharacterId: string | null, text: string, state: string}>, draft: boolean, cast?: ReadonlyArray<{id: string, name: string, slug: string, aliases: ReadonlyArray<string>, archived: boolean}>, characterId?: string | null, relationshipTrees?: ReadonlyArray<object>, entityContext?: {characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>} | null, scribeState?: object | null, turnMetaBySeq?: ReadonlyMap<number, {day: number | null, sceneNumber: number | null, turnSeq: number | null}>, defaultTurnMeta?: {day: number | null, sceneNumber: number | null, turnSeq: number | null} | null}} options
   * @returns {Readonly<{proposals: ReadonlyArray<Readonly<{action: string, entryId: string | null, kind: string | null, aboutName: string | null, field: string | null, text: string | null, payload?: Readonly<Record<string, unknown>>}>>, droppedTags: number, none: boolean}>}
   * @throws {TypeError | RangeError}
   */
  static read({
    text,
    aliases,
    entries,
    draft,
    cast = [],
    characterId = null,
    relationshipTrees = [],
    entityContext = null,
    scribeState = null,
    turnMetaBySeq = new Map(),
    defaultTurnMeta = null,
  }) {
    const settings = BrainRoundAnswer.Settings;
    const request = BrainRoundRequest.Settings;
    const rules = CardEntryRules.Settings;
    const wsSettings = WorldStateStore.Settings;
    let droppedTags = settings.Zero;
    const current = entries.filter((entry) => entry.state === EntryState.Current);
    const entryById = new Map(current.map((entry) => [entry.id, entry]));

    const retires = new Map();
    for (const tag of TagReader.read(text, request.AnswerTag.Retire)) {
      const target = entryById.get(aliases.get(tag.attributes[request.Attr.Id]));
      if (target !== undefined && !retires.has(target.id)) {
        retires.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Retire, target, null));
      } else {
        droppedTags += settings.One;
      }
    }

    const replaces = new Map();
    for (const tag of TagReader.read(text, request.AnswerTag.Replace)) {
      const target = entryById.get(aliases.get(tag.attributes[request.Attr.Id]));
      if (
        target !== undefined
        && !retires.has(target.id)
        && !replaces.has(target.id)
        && CardEntryRules.findLineProblem(tag.body, rules.TextField, rules.MaxTextLength) === null
        && !BrainRoundAnswer.#sameText(tag.body, target.text)
      ) {
        replaces.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Replace, target, tag.body.trim()));
      } else {
        droppedTags += settings.One;
      }
    }

    const adds = [];
    const changes = new Map();
    const keptSlots = [];
    for (const tag of TagReader.read(text, request.AnswerTag.Add)) {
      const kind = tag.attributes[request.Attr.Kind];
      const about = tag.attributes[request.Attr.About];
      const isKnowledge = kind === EntryKind.Knowledge;
      const trimmedKnowledgeAbout = isKnowledge && typeof about === rules.StringType
        ? about.trim()
        : settings.EmptyText;
      const knowledgeAboutValid = !isKnowledge
        || about === undefined
        || trimmedKnowledgeAbout.length === rules.ZeroLength
        || CardEntryRules.findAboutProblem(about) === null;
      const isReadable = rules.RoundKinds.includes(kind)
        && CardEntryRules.findLineProblem(tag.body, rules.TextField, rules.MaxTextLength) === null
        && knowledgeAboutValid;
      if (!isReadable) {
        droppedTags += settings.One;
        continue;
      }
      const addText = tag.body.trim();
      const aboutName = isKnowledge && trimmedKnowledgeAbout.length > rules.ZeroLength
        ? trimmedKnowledgeAbout
        : null;
      const target = current.find((entry) => entry.kind === kind && kind === EntryKind.Status);
      if (target !== undefined) {
        if (
          !retires.has(target.id)
          && !replaces.has(target.id)
          && !changes.has(target.id)
          && !BrainRoundAnswer.#sameText(addText, target.text)
        ) {
          changes.set(target.id, BrainRoundAnswer.#targetProposal(ProposalAction.Replace, target, addText));
        } else {
          droppedTags += settings.One;
        }
        continue;
      }
      const slotTaken = rules.SingleSlotKinds.includes(kind) && keptSlots.some((slot) => slot.kind === kind);
      const isRepeat =
        current.some((entry) => entry.kind === kind
          && BrainRoundAnswer.#sameAbout(entry.aboutName, aboutName)
          && BrainRoundAnswer.#sameText(entry.text, addText))
        || adds.some((added) => added.kind === kind
          && BrainRoundAnswer.#sameAbout(added.aboutName, aboutName)
          && BrainRoundAnswer.#sameText(added.text, addText));
      if (slotTaken || isRepeat) {
        droppedTags += settings.One;
        continue;
      }
      keptSlots.push({ kind });
      adds.push(Object.freeze({
        action: ProposalAction.Add,
        entryId: null,
        kind,
        aboutName,
        field: null,
        text: addText,
      }));
    }

    const fields = new Map();
    if (draft) {
      for (const tag of TagReader.read(text, request.AnswerTag.Field)) {
        const fieldName = tag.attributes[request.Attr.Name];
        const fieldText = tag.body.trim();
        if (request.DraftFields.includes(fieldName) && !fields.has(fieldName) && fieldText.length > settings.Zero) {
          fields.set(fieldName, Object.freeze({
            action: ProposalAction.Field,
            entryId: null,
            kind: null,
            aboutName: null,
            field: fieldName,
            text: fieldText,
          }));
        } else {
          droppedTags += settings.One;
        }
      }
    }

    const effectiveEntityContext = entityContext !== null
      ? entityContext
      : Object.freeze({
          characters: cast,
          encounterNpcs: Object.freeze([]),
          subjects: Object.freeze([]),
        });
    const rootByPairKey = new Map();
    const facetByCode = new Map();
    const facetOwnerByCode = new Map();
    for (const relationship of relationshipTrees) {
      rootByPairKey.set(
        BrainRoundAnswer.#pairKey(relationship.toKind, relationship.toRef),
        relationship,
      );
      if (Array.isArray(relationship.facets)) {
        for (const facet of relationship.facets) {
          if (typeof facet.code === settings.StringType) {
            const upperCode = facet.code.trim().toUpperCase();
            facetByCode.set(upperCode, facet);
            facetOwnerByCode.set(upperCode, relationship);
          }
        }
      }
    }

    const relRoots = [];
    const seenRootPairs = new Set();
    const pendingRootPairs = new Set();
    for (const tag of TagReader.read(text, request.AnswerTag.RelRoot)) {
      const toEntity = BrainRoundAnswer.#resolveTarget(
        tag.attributes[request.Attr.To],
        effectiveEntityContext,
        characterId,
        scribeState,
      );
      if (toEntity === null) {
        droppedTags += settings.One;
        continue;
      }
      const pairKey = BrainRoundAnswer.#pairKey(toEntity.kind, toEntity.ref);
      if (seenRootPairs.has(pairKey)) {
        droppedTags += settings.One;
        continue;
      }
      const existingRoot = rootByPairKey.get(pairKey) ?? null;
      if (existingRoot !== null && existingRoot.pinned === true) {
        droppedTags += settings.One;
        continue;
      }
      const rawBond = tag.body.trim();
      const hasBond = rawBond.length > settings.Zero;
      if (hasBond && CardEntryRules.findLineProblem(tag.body, settings.Fields.Bond, wsSettings.MaxBondLength) !== null) {
        droppedTags += settings.One;
        continue;
      }
      if (existingRoot === null && !hasBond) {
        droppedTags += settings.One;
        continue;
      }
      const hasTempAttr = Object.hasOwn(tag.attributes, request.Attr.Temperature);
      let cleanTemperature = undefined;
      if (hasTempAttr) {
        const rawTemp = tag.attributes[request.Attr.Temperature];
        const trimmedTemp = rawTemp.trim();
        if (trimmedTemp.length === settings.Zero) {
          cleanTemperature = settings.EmptyText;
        } else if (
          CardEntryRules.findLineProblem(rawTemp, settings.Fields.Temperature, wsSettings.MaxTemperatureLength) !== null
        ) {
          droppedTags += settings.One;
          continue;
        } else {
          cleanTemperature = trimmedTemp;
        }
      } else if (existingRoot === null) {
        cleanTemperature = settings.EmptyText;
      }
      const visibilityCheck = BrainRoundAnswer.#parseVisibilityAttr(tag.attributes, undefined);
      if (!visibilityCheck.valid) {
        droppedTags += settings.One;
        continue;
      }
      const isNoOpRoot = existingRoot !== null
        && (!hasBond || rawBond === existingRoot.bond)
        && (!hasTempAttr || cleanTemperature === existingRoot.temperature)
        && (visibilityCheck.value === undefined || visibilityCheck.value === existingRoot.visibility);
      if (isNoOpRoot) {
        droppedTags += settings.One;
        continue;
      }

      const payload = {
        ...(existingRoot !== null ? { relationshipId: existingRoot.id } : {}),
        toKind: toEntity.kind,
        toRef: toEntity.ref,
        toLabel: toEntity.label,
      };
      if (hasBond) {
        payload.bond = rawBond;
      }
      if (cleanTemperature !== undefined) {
        payload.temperature = cleanTemperature;
      }
      if (visibilityCheck.value !== undefined) {
        payload.visibility = visibilityCheck.value;
      }

      const rootText = hasBond
        ? rawBond
        : (cleanTemperature !== undefined && cleanTemperature.length > settings.Zero
          ? cleanTemperature
          : existingRoot.bond);
      seenRootPairs.add(pairKey);
      pendingRootPairs.add(pairKey);
      relRoots.push(BrainRoundAnswer.#relProposal(ProposalAction.RelRoot, toEntity.label, rootText, payload));
    }

    const relFacets = [];
    const seenFacetKeys = new Set();
    for (const tag of TagReader.read(text, request.AnswerTag.RelFacet)) {
      const toEntity = BrainRoundAnswer.#resolveTarget(
        tag.attributes[request.Attr.To],
        effectiveEntityContext,
        characterId,
        scribeState,
      );
      if (toEntity === null) {
        droppedTags += settings.One;
        continue;
      }
      const pairKey = BrainRoundAnswer.#pairKey(toEntity.kind, toEntity.ref);
      const existingRoot = rootByPairKey.get(pairKey) ?? null;
      if (existingRoot === null && !pendingRootPairs.has(pairKey)) {
        droppedTags += settings.One;
        continue;
      }
      const rawKind = typeof tag.attributes[request.Attr.Kind] === settings.StringType
        ? tag.attributes[request.Attr.Kind].trim().toLowerCase()
        : settings.EmptyText;
      const rawStrength = typeof tag.attributes[request.Attr.Strength] === settings.StringType
        ? tag.attributes[request.Attr.Strength].trim().toLowerCase()
        : settings.EmptyText;
      if (!RelationshipFacetKind.isValid(rawKind) || !RelationshipFacetStrength.isValid(rawStrength)) {
        droppedTags += settings.One;
        continue;
      }
      const visibilityCheck = BrainRoundAnswer.#parseVisibilityAttr(tag.attributes, WorldStateVisibility.Hidden);
      if (!visibilityCheck.valid) {
        droppedTags += settings.One;
        continue;
      }
      if (CardEntryRules.findLineProblem(tag.body, settings.Fields.FacetText, wsSettings.MaxFacetTextLength) !== null) {
        droppedTags += settings.One;
        continue;
      }
      const cleanBody = tag.body.trim();
      const facetDedupKey = `${pairKey}${settings.Pipe}${rawKind}${settings.Pipe}${cleanBody.toLowerCase()}`;
      const hasExistingActiveFacet = existingRoot !== null
        && Array.isArray(existingRoot.facets)
        && existingRoot.facets.some((facet) => (
          facet.status === RelationshipFacetStatus.Active
          && typeof facet.kind === settings.StringType
          && facet.kind.trim().toLowerCase() === rawKind
          && typeof facet.text === settings.StringType
          && BrainRoundAnswer.#sameText(facet.text, cleanBody)
        ));
      if (seenFacetKeys.has(facetDedupKey) || hasExistingActiveFacet) {
        droppedTags += settings.One;
        continue;
      }
      seenFacetKeys.add(facetDedupKey);
      const payload = {
        ...(existingRoot !== null ? { relationshipId: existingRoot.id } : {}),
        toKind: toEntity.kind,
        toRef: toEntity.ref,
        toLabel: toEntity.label,
        facetKind: rawKind,
        strength: rawStrength,
        visibility: visibilityCheck.value,
        text: cleanBody,
      };
      relFacets.push(BrainRoundAnswer.#relProposal(ProposalAction.RelFacetAdd, toEntity.label, cleanBody, payload));
    }

    const seenFacetCodes = new Set();
    const relFacetUpdates = [];
    for (const tag of TagReader.read(text, request.AnswerTag.RelFacetUpdate)) {
      const matched = BrainRoundAnswer.#lookupOwnedActiveFacet(
        tag.attributes[request.Attr.Id],
        facetByCode,
        facetOwnerByCode,
        seenFacetCodes,
      );
      if (matched === null) {
        droppedTags += settings.One;
        continue;
      }
      if (CardEntryRules.findLineProblem(tag.body, settings.Fields.FacetText, wsSettings.MaxFacetTextLength) !== null) {
        droppedTags += settings.One;
        continue;
      }
      let nextStrength = undefined;
      if (Object.hasOwn(tag.attributes, request.Attr.Strength)) {
        const candidateStrength = tag.attributes[request.Attr.Strength].trim().toLowerCase();
        if (!RelationshipFacetStrength.isValid(candidateStrength)) {
          droppedTags += settings.One;
          continue;
        }
        nextStrength = candidateStrength;
      }
      let nextKind = undefined;
      if (Object.hasOwn(tag.attributes, request.Attr.Kind)) {
        const candidateKind = tag.attributes[request.Attr.Kind].trim().toLowerCase();
        if (!RelationshipFacetKind.isValid(candidateKind)) {
          droppedTags += settings.One;
          continue;
        }
        nextKind = candidateKind;
      }
      const visibilityCheck = BrainRoundAnswer.#parseVisibilityAttr(tag.attributes, undefined);
      if (!visibilityCheck.valid) {
        droppedTags += settings.One;
        continue;
      }
      const cleanBody = tag.body.trim();
      const isNoOp =
        cleanBody === matched.facet.text &&
        (nextStrength === undefined || nextStrength === matched.facet.strength) &&
        (nextKind === undefined || nextKind === matched.facet.kind) &&
        (visibilityCheck.value === undefined || visibilityCheck.value === matched.facet.visibility);
      if (isNoOp) {
        droppedTags += settings.One;
        continue;
      }
      const payload = {
        facetId: matched.facet.id,
        facetCode: matched.facet.code,
        relationshipId: matched.owner.id,
        toKind: matched.owner.toKind,
        toRef: matched.owner.toRef,
        toLabel: matched.owner.toLabel,
        text: cleanBody,
      };
      if (nextStrength !== undefined) {
        payload.strength = nextStrength;
      }
      if (visibilityCheck.value !== undefined) {
        payload.visibility = visibilityCheck.value;
      }
      if (nextKind !== undefined) {
        payload.kind = nextKind;
      }
      seenFacetCodes.add(matched.upperCode);
      relFacetUpdates.push(
        BrainRoundAnswer.#relProposal(ProposalAction.RelFacetUpdate, matched.owner.toLabel, cleanBody, payload),
      );
    }

    const relFacetFades = [];
    for (const tag of TagReader.read(text, request.AnswerTag.RelFacetFade)) {
      const matched = BrainRoundAnswer.#lookupOwnedActiveFacet(
        tag.attributes[request.Attr.Id],
        facetByCode,
        facetOwnerByCode,
        seenFacetCodes,
      );
      if (matched === null) {
        droppedTags += settings.One;
        continue;
      }
      seenFacetCodes.add(matched.upperCode);
      const payload = {
        facetId: matched.facet.id,
        facetCode: matched.facet.code,
        relationshipId: matched.owner.id,
        toKind: matched.owner.toKind,
        toRef: matched.owner.toRef,
        toLabel: matched.owner.toLabel,
      };
      relFacetFades.push(
        BrainRoundAnswer.#relProposal(ProposalAction.RelFacetFade, matched.owner.toLabel, null, payload),
      );
    }

    let latestTurnMeta = defaultTurnMeta !== null
      ? defaultTurnMeta
      : Object.freeze({ day: null, sceneNumber: null, turnSeq: null });
    if (defaultTurnMeta === null) {
      let highestSeq = -settings.One;
      for (const [seqKey, meta] of turnMetaBySeq.entries()) {
        if (Number.isInteger(seqKey) && seqKey > highestSeq) {
          highestSeq = seqKey;
          latestTurnMeta = meta;
        }
      }
    }

    const relMilestones = [];
    const seenMilestoneKeys = new Set();
    for (const tag of TagReader.read(text, request.AnswerTag.RelMilestone)) {
      const toEntity = BrainRoundAnswer.#resolveTarget(
        tag.attributes[request.Attr.To],
        effectiveEntityContext,
        characterId,
        scribeState,
      );
      if (toEntity === null) {
        droppedTags += settings.One;
        continue;
      }
      const pairKey = BrainRoundAnswer.#pairKey(toEntity.kind, toEntity.ref);
      const existingRoot = rootByPairKey.get(pairKey) ?? null;
      if (existingRoot === null && !pendingRootPairs.has(pairKey)) {
        droppedTags += settings.One;
        continue;
      }
      const rawWeight = typeof tag.attributes[request.Attr.Weight] === settings.StringType
        ? tag.attributes[request.Attr.Weight].trim().toLowerCase()
        : settings.EmptyText;
      if (!RelationshipMilestoneWeight.isValid(rawWeight)) {
        droppedTags += settings.One;
        continue;
      }
      const visibilityCheck = BrainRoundAnswer.#parseVisibilityAttr(tag.attributes, WorldStateVisibility.Hidden);
      if (!visibilityCheck.valid) {
        droppedTags += settings.One;
        continue;
      }
      if (
        CardEntryRules.findLineProblem(
          tag.body,
          settings.Fields.MilestoneSummary,
          wsSettings.MaxMilestoneSummaryLength,
        ) !== null
      ) {
        droppedTags += settings.One;
        continue;
      }
      let linkedFacet = null;
      if (Object.hasOwn(tag.attributes, request.Attr.Facet)) {
        const rawFacetCode = tag.attributes[request.Attr.Facet].trim().toUpperCase();
        if (rawFacetCode.length > settings.Zero) {
          const candidateFacet = facetByCode.get(rawFacetCode);
          const candidateOwner = facetOwnerByCode.get(rawFacetCode);
          if (
            candidateFacet === undefined ||
            candidateOwner === undefined ||
            existingRoot === null ||
            candidateOwner.id !== existingRoot.id
          ) {
            droppedTags += settings.One;
            continue;
          }
          linkedFacet = candidateFacet;
        }
      }
      let resolvedTurnMeta = latestTurnMeta;
      if (Object.hasOwn(tag.attributes, request.Attr.Turn)) {
        const rawTurn = tag.attributes[request.Attr.Turn].trim();
        if (rawTurn.length > settings.Zero) {
          if (!settings.PositiveIntPattern.test(rawTurn)) {
            droppedTags += settings.One;
            continue;
          }
          const parsedSeq = Number.parseInt(rawTurn, settings.DecimalRadix);
          const matchedMeta = turnMetaBySeq.get(parsedSeq);
          if (matchedMeta === undefined) {
            droppedTags += settings.One;
            continue;
          }
          resolvedTurnMeta = matchedMeta;
        }
      }
      const cleanBody = tag.body.trim();
      const milestoneDedupKey = `${pairKey}${settings.Pipe}${cleanBody.toLowerCase()}`;
      const hasExistingMilestone = existingRoot !== null
        && Array.isArray(existingRoot.milestones)
        && existingRoot.milestones.some((milestone) => (
          typeof milestone.summary === settings.StringType
          && BrainRoundAnswer.#sameText(milestone.summary, cleanBody)
        ));
      if (seenMilestoneKeys.has(milestoneDedupKey) || hasExistingMilestone) {
        droppedTags += settings.One;
        continue;
      }
      seenMilestoneKeys.add(milestoneDedupKey);
      const payload = {
        ...(existingRoot !== null ? { relationshipId: existingRoot.id } : {}),
        toKind: toEntity.kind,
        toRef: toEntity.ref,
        toLabel: toEntity.label,
        summary: cleanBody,
        weight: rawWeight,
        ...(linkedFacet !== null ? { facetId: linkedFacet.id, facetCode: linkedFacet.code } : {}),
        day: resolvedTurnMeta.day ?? null,
        sceneNumber: resolvedTurnMeta.sceneNumber ?? null,
        turnSeq: resolvedTurnMeta.turnSeq ?? null,
        visibility: visibilityCheck.value,
      };
      relMilestones.push(
        BrainRoundAnswer.#relProposal(ProposalAction.RelMilestone, toEntity.label, cleanBody, payload),
      );
    }

    const none = TagReader.read(text, request.AnswerTag.None).length > settings.Zero;
    return Object.freeze({
      proposals: Object.freeze([
        ...adds,
        ...replaces.values(),
        ...changes.values(),
        ...retires.values(),
        ...fields.values(),
        ...relRoots,
        ...relFacets,
        ...relFacetUpdates,
        ...relFacetFades,
        ...relMilestones,
      ]),
      droppedTags,
      none,
    });
  }

  static {
    Object.freeze(this);
  }
}
