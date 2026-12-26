import { WorldStateMigrationService } from '../scribe/WorldStateMigrationService.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { StorePagination } from '../store/StorePagination.mjs';
import { WorldStateEntityResolver } from '../store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../store/WorldStateStore.mjs';
import { EntityRefKind } from '../store/enums/EntityRefKind.mjs';
import { HttpError } from './HttpError.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { RequestChecks } from './RequestChecks.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class WorldStateRequest {
  static EmptyPatchMessage = 'At least one field must be provided.';

  static Field = Object.freeze({
    Knowers: 'knowers',
    Pinned: 'pinned',
    Status: 'status',
    Summary: 'summary',
    Visibility: 'visibility',
  });

  static SharingKeys = Object.freeze([
    WorldStateRequest.Field.Visibility,
    WorldStateRequest.Field.Knowers,
    WorldStateRequest.Field.Pinned,
  ]);

  static PageRule = Object.freeze({
    name: 'page',
    min: SqliteStore.Settings.One,
    max: Number.MAX_SAFE_INTEGER,
    defaultValue: WorldStateStore.Settings.DefaultPage,
  });

  static PageSizeRule = Object.freeze({
    name: 'pageSize',
    min: SqliteStore.Settings.One,
    max: WorldStateStore.Settings.MaxPageSize,
    defaultValue: WorldStateStore.Settings.DefaultPageSize,
  });

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['store', 'scribeService', 'campaignGate']),
    OptionsLabel: 'WorldStateRequest',
    ControlPattern: /[\u0000-\u001f\u007f]/,
    KnowerLabel: 'knower',
    SharingCopyFields: Object.freeze([WorldStateRequest.Field.Visibility, WorldStateRequest.Field.Pinned]),
    Messages: Object.freeze({
      InvalidKnowerEntry: 'Each knower must be a non-empty string or a valid knower object.',
      InvalidEndpointConflictPrefix: 'Specify either ',
      InvalidEndpointConflictJoin: ' or ',
      InvalidEndpointConflictSuffix: ', not both.',
      EndpointRequiredPrefix: 'Missing required endpoint: ',
      EndpointTupleSuffix: ' requires non-empty kind, ref, and label.',
      UnknownQueryParamJoin: ' parameter: ',
    }),
  });

  #store;
  #scribeService;
  #campaignGate;

  /**
   * @param {{store: object, scribeService: object, campaignGate: import('./CampaignGate.mjs').CampaignGate}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = WorldStateRequest.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#store = options.store;
    this.#scribeService = options.scribeService;
    this.#campaignGate = options.campaignGate;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {readonly string[]} allowedParams
   * @param {string} label
   * @returns {void}
   * @throws {Error}
   */
  static assertAllowedQueryParams(searchParams, allowedParams, label) {
    const allowedSet = new Set(allowedParams);
    for (const paramName of searchParams.keys()) {
      if (!allowedSet.has(paramName)) {
        throw HttpError.create(
          HttpStatus.BadRequest,
          `${RequestChecks.UnsupportedPrefix}${label}${WorldStateRequest.#Settings.Messages.UnknownQueryParamJoin}${paramName}`,
        );
      }
    }
  }

  /**
   * @param {{label: (value: unknown) => string}} enumeration
   * @param {unknown} value
   * @returns {void}
   * @throws {RangeError}
   */
  static assertOptionalLabel(enumeration, value) {
    if (value !== undefined) {
      enumeration.label(value);
    }
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @param {{isValid: (value: unknown) => boolean}} enumeration
   * @param {string} message
   * @returns {string | null}
   * @throws {Error}
   */
  static parseEnumParam(searchParams, name, enumeration, message) {
    if (!searchParams.has(name)) {
      return null;
    }
    const rawValue = searchParams.get(name);
    if (!enumeration.isValid(rawValue)) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
    return rawValue;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @param {{isValid: (value: unknown) => boolean}} enumeration
   * @param {string} message
   * @returns {string | null}
   * @throws {Error}
   */
  static parseStatusFilter(searchParams, name, enumeration, message) {
    if (!searchParams.has(name)) {
      return null;
    }
    const rawValue = searchParams.get(name);
    if (
      rawValue !== WorldStateStore.Settings.AllStatusFilter &&
      rawValue !== WorldStateStore.Settings.HistoryStatusFilter &&
      !enumeration.isValid(rawValue)
    ) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
    return rawValue;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @param {string} blankMessage
   * @returns {string}
   * @throws {Error}
   */
  static readRequiredTextParam(searchParams, name, blankMessage) {
    const value = RequestChecks.parseOptionalTextParam(searchParams, name);
    if (value === null) {
      throw HttpError.create(HttpStatus.BadRequest, blankMessage);
    }
    return value;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @param {string} blankMessage
   * @returns {string | null}
   * @throws {Error}
   */
  static parsePresentTextParam(searchParams, name, blankMessage) {
    return searchParams.has(name)
      ? WorldStateRequest.readRequiredTextParam(searchParams, name, blankMessage)
      : null;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {{name: string, min: number, max: number, defaultValue: number}} rule
   * @returns {number}
   * @throws {Error}
   */
  static parseRuleParam(searchParams, rule) {
    return RequestChecks.parseIntParam(searchParams.get(rule.name), rule);
  }

  /**
   * @param {Record<string, unknown>} target
   * @param {Record<string, unknown>} source
   * @param {readonly string[]} fieldNames
   * @returns {void}
   */
  static copyDefinedFields(target, source, fieldNames) {
    for (const fieldName of fieldNames) {
      if (source[fieldName] !== undefined) {
        target[fieldName] = source[fieldName];
      }
    }
  }

  /**
   * @param {Record<string, unknown>} target
   * @param {Record<string, unknown>} body
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {void}
   * @throws {Error}
   */
  static copyKnowers(target, body, entityContext) {
    if (body.knowers !== undefined) {
      target.knowers = WorldStateRequest.resolveWorldStateKnowers(body.knowers, entityContext);
    }
  }

  /**
   * @param {Record<string, unknown>} target
   * @param {Record<string, unknown>} body
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {void}
   * @throws {Error}
   */
  static copySharing(target, body, entityContext) {
    WorldStateRequest.copyDefinedFields(target, body, WorldStateRequest.#Settings.SharingCopyFields);
    WorldStateRequest.copyKnowers(target, body, entityContext);
  }

  /**
   * @param {Record<string, unknown>} body
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {{fromKind: string, fromRef: string, fromLabel: string, toKind: string, toRef: string, toLabel: string}}
   * @throws {Error}
   */
  static resolveEndpointPair(body, entityContext) {
    const fromEntity = WorldStateRequest.resolveWorldStateEndpoint(body, true, entityContext);
    const toEntity = WorldStateRequest.resolveWorldStateEndpoint(body, false, entityContext);
    return {
      fromKind: fromEntity.kind,
      fromRef: fromEntity.ref,
      fromLabel: fromEntity.label,
      toKind: toEntity.kind,
      toRef: toEntity.ref,
      toLabel: toEntity.label,
    };
  }

  /**
   * @param {import('./CampaignGate.mjs').CampaignGate} campaignGate
   * @param {import('fastify').FastifyReply} reply
   * @param {string} campaignId
   * @param {() => boolean} remove
   * @param {string} notFoundMessage
   * @returns {Promise<import('fastify').FastifyReply>}
   * @throws {Error}
   */
  static async answerDelete(campaignGate, reply, campaignId, remove, notFoundMessage) {
    campaignGate.requireEnsembleCampaign(campaignId);
    const deleted = await campaignGate.withExclusiveLockAfterBookkeeping(campaignId, remove);
    RequestChecks.requireDeleted(deleted, notFoundMessage);
    reply.code(HttpStatus.Ok).send({ deleted: true });
    return reply;
  }

  /**
   * @param {string | null} rawQuery
   * @returns {string}
   * @throws {Error}
   */
  static validateWorldStateSearchQuery(rawQuery) {
    if (rawQuery === null) {
      return SqliteStore.Settings.EmptyText;
    }
    if (
      rawQuery.length > StorePagination.Settings.MaxQueryLength ||
      WorldStateRequest.#Settings.ControlPattern.test(rawQuery)
    ) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        RequestChecks.queryTooLongMessage(StorePagination.Settings.MaxQueryLength),
      );
    }
    return rawQuery.trim();
  }

  /**
   * @param {Record<string, unknown>} payload
   * @param {boolean} isFrom
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {Error}
   */
  static resolveWorldStateEndpoint(payload, isFrom, entityContext) {
    const messages = WorldStateRequest.#Settings.Messages;
    const keys = WorldStateMigrationService.Settings.EndpointKeys;
    const textKey = isFrom ? keys.FromText : keys.ToText;
    const kindKey = isFrom ? keys.FromKind : keys.ToKind;
    const refKey = isFrom ? keys.FromRef : keys.ToRef;
    const labelKey = isFrom ? keys.FromLabel : keys.ToLabel;
    const hasShorthand = payload[textKey] !== undefined;
    const hasExplicit =
      payload[kindKey] !== undefined ||
      payload[refKey] !== undefined ||
      payload[labelKey] !== undefined;
    if (hasShorthand && hasExplicit) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        `${messages.InvalidEndpointConflictPrefix}${textKey}${messages.InvalidEndpointConflictJoin}${kindKey}/${refKey}/${labelKey}${messages.InvalidEndpointConflictSuffix}`,
      );
    }
    if (hasExplicit) {
      if (
        typeof payload[kindKey] !== SqliteStore.Settings.StringType ||
        !EntityRefKind.isValid(payload[kindKey]) ||
        typeof payload[refKey] !== SqliteStore.Settings.StringType ||
        payload[refKey].trim().length === SqliteStore.Settings.Zero ||
        typeof payload[labelKey] !== SqliteStore.Settings.StringType ||
        payload[labelKey].trim().length === SqliteStore.Settings.Zero
      ) {
        throw HttpError.create(HttpStatus.BadRequest, `${textKey}${messages.EndpointTupleSuffix}`);
      }
      return Object.freeze({
        kind: payload[kindKey],
        ref: payload[refKey].trim(),
        label: payload[labelKey].trim(),
      });
    }
    if (hasShorthand) {
      return WorldStateEntityResolver.resolveEntity(payload[textKey], entityContext);
    }
    throw HttpError.create(HttpStatus.BadRequest, `${messages.EndpointRequiredPrefix}${textKey}`);
  }

  /**
   * @param {unknown} rawKnowers
   * @param {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>} entityContext
   * @returns {ReadonlyArray<Readonly<{knowerKind: string, knowerRef: string, knowerLabel: string}>>}
   * @throws {Error}
   */
  static resolveWorldStateKnowers(rawKnowers, entityContext) {
    const settings = WorldStateRequest.#Settings;
    if (!Array.isArray(rawKnowers)) {
      throw HttpError.create(
        HttpStatus.BadRequest,
        WorldStateMigrationService.Settings.Messages.InvalidKnowersArray,
      );
    }
    const resolved = [];
    const seen = new Set();
    for (const rawEntry of rawKnowers) {
      let normalized;
      if (typeof rawEntry === SqliteStore.Settings.StringType) {
        const trimmed = rawEntry.trim();
        if (trimmed.length === SqliteStore.Settings.Zero) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidKnowerEntry);
        }
        const entity = WorldStateEntityResolver.resolveEntity(trimmed, entityContext);
        normalized = Object.freeze({
          knowerKind: entity.kind,
          knowerRef: entity.ref,
          knowerLabel: entity.label,
        });
      } else if (EncounterConfig.isPlainObject(rawEntry)) {
        RequestChecks.assertAllowedKeys(rawEntry, WorldStateStore.Settings.AllowedKnowerKeys, settings.KnowerLabel);
        if (
          typeof rawEntry.knowerKind !== SqliteStore.Settings.StringType ||
          !EntityRefKind.isValid(rawEntry.knowerKind) ||
          typeof rawEntry.knowerRef !== SqliteStore.Settings.StringType ||
          rawEntry.knowerRef.trim().length === SqliteStore.Settings.Zero ||
          typeof rawEntry.knowerLabel !== SqliteStore.Settings.StringType ||
          rawEntry.knowerLabel.trim().length === SqliteStore.Settings.Zero
        ) {
          throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidKnowerEntry);
        }
        normalized = Object.freeze({
          knowerKind: rawEntry.knowerKind,
          knowerRef: rawEntry.knowerRef.trim(),
          knowerLabel: rawEntry.knowerLabel.trim(),
        });
      } else {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.InvalidKnowerEntry);
      }
      const dedupeKey = `${normalized.knowerKind}${WorldStateStore.Settings.Colon}${normalized.knowerRef}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        resolved.push(normalized);
      }
    }
    return Object.freeze(resolved);
  }

  /**
   * @param {Record<string, unknown>} target
   * @param {Record<string, unknown>} body
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  copyKnowersFromCampaign(target, body, campaignId) {
    if (body.knowers !== undefined) {
      target.knowers = WorldStateRequest.resolveWorldStateKnowers(
        body.knowers,
        this.loadWorldStateEntityContext(campaignId),
      );
    }
  }

  /**
   * @param {string} campaignId
   * @param {import('node:http').IncomingMessage} rawRequest
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async readPatchBody(campaignId, rawRequest, allowedKeys, label) {
    const body = await this.#campaignGate.readEnsembleCampaignBody(campaignId, rawRequest, allowedKeys, label);
    if (Object.keys(body).length === SqliteStore.Settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, WorldStateRequest.EmptyPatchMessage);
    }
    return body;
  }

  /**
   * @param {string} campaignId
   * @returns {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>}
   */
  loadWorldStateEntityContext(campaignId) {
    const characters = typeof this.#scribeService.listAllCharacters === SqliteStore.Settings.FunctionType
      ? this.#scribeService.listAllCharacters(campaignId)
      : [];
    const encounterNpcs = typeof this.#store.listAllEncounterNpcs === SqliteStore.Settings.FunctionType
      ? this.#store.listAllEncounterNpcs(campaignId)
      : [];
    const loadedState = typeof this.#scribeService.loadState === SqliteStore.Settings.FunctionType
      ? this.#scribeService.loadState(campaignId).state
      : null;
    const subjects = Array.isArray(loadedState?.subjects)
      ? loadedState.subjects.filter((subject) => subject.mergedInto === null)
      : [];
    return Object.freeze({ characters, encounterNpcs, subjects });
  }
}
