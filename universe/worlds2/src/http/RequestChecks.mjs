import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { EncounterConfig } from '../store/EncounterConfig.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { StorePagination } from '../store/StorePagination.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { HttpError } from './HttpError.mjs';
import { Security } from './Security.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class RequestChecks {
  static NotFoundMessage = 'Not found.';
  static SceneStateNotObjectMessage = 'sceneState must be a plain object.';
  static TrueText = 'true';
  static FalseText = 'false';
  static LimitParam = 'limit';
  static TextTypeMessage = 'text must be a string.';
  static NoKeys = Object.freeze([]);
  static CursorParam = 'after';
  static QueryParam = 'q';
  static UnsupportedPrefix = 'Unsupported ';
  static Field = Object.freeze({
    Action: 'action',
    Bond: 'bond',
    CampaignType: 'campaignType',
    Day: 'day',
    EncounterConfig: 'encounterConfig',
    FlashbackDraft: 'flashbackDraft',
    Kind: 'kind',
    ModelOverride: 'modelOverride',
    SceneNumber: 'sceneNumber',
    Temperature: 'temperature',
    Text: 'text',
    Tier: 'tier',
  });

  static #Settings = Object.freeze({
    ObjectType: 'object',
    StringType: 'string',
    Zero: 0,
    DecimalRadix: 10,
    DigitsPattern: /^\d+$/,
    ListLimitRule: Object.freeze({
      name: RequestChecks.LimitParam,
      min: StorePagination.Settings.MinLimit,
      max: StorePagination.Settings.MaxLimit,
      defaultValue: StorePagination.Settings.DefaultLimit,
    }),
    FiledFactIdsField: 'filedFactIds',
    MustBeObjectSuffix: ' must be a plain object.',
    NoSymbolsSuffix: ' must not contain symbol keys.',
    UnsupportedFieldJoin: ' field: ',
    IntegerRangeJoin: ' must be an integer between ',
    IntegerRangeAnd: ' and ',
    Period: '.',
    EmptyCursorMessage: 'after cursor must not be empty.',
    ClientFiledFactIdsMessage: 'card.filedFactIds is not accepted from clients.',
    NameTooLongPrefix: 'Character name exceeds maximum length (',
    NameTooLongSuffix: ').',
    ScenePinnedStyleInvalidMessage: 'sceneState.pinnedStyle must be null or a valid SceneStyle.',
    SceneStyleInvalidMessage: 'sceneState.style must be a valid SceneStyle.',
    QueryTooLongPrefix: 'q must be at most ',
    QueryTooLongSuffix: ' characters without control characters.',
  });

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  static assertOptionalBoolean(value, message) {
    if (value !== undefined && typeof value !== SqliteStore.Settings.BooleanType) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @param {boolean} defaultValue
   * @param {string} message
   * @returns {boolean}
   * @throws {Error}
   */
  static parseBooleanParam(searchParams, name, defaultValue, message) {
    if (!searchParams.has(name)) {
      return defaultValue;
    }
    const rawValue = searchParams.get(name);
    if (rawValue === RequestChecks.TrueText) {
      return true;
    }
    if (rawValue === RequestChecks.FalseText) {
      return false;
    }
    throw HttpError.create(HttpStatus.BadRequest, message);
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static isNonBlankString(value) {
    const settings = RequestChecks.#Settings;
    return typeof value === settings.StringType && value.trim().length > settings.Zero;
  }

  /**
   * @param {number} maxLength
   * @returns {string}
   */
  static queryTooLongMessage(maxLength) {
    const settings = RequestChecks.#Settings;
    return `${settings.QueryTooLongPrefix}${maxLength}${settings.QueryTooLongSuffix}`;
  }

  /**
   * @param {string | null} rawQuery
   * @param {number} maxLength
   * @returns {void}
   * @throws {Error}
   */
  static assertQueryWithinLimit(rawQuery, maxLength) {
    if (
      rawQuery !== null &&
      (rawQuery.length > maxLength || SqliteStore.Settings.ControlCharPattern.test(rawQuery))
    ) {
      throw HttpError.create(HttpStatus.BadRequest, RequestChecks.queryTooLongMessage(maxLength));
    }
  }

  /**
   * @param {unknown} value
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  static assertPlainObject(value, message) {
    if (value === null || typeof value !== RequestChecks.#Settings.ObjectType || Array.isArray(value)) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
  }

  /**
   * @param {unknown} body
   * @param {readonly string[]} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {Error}
   */
  static assertAllowedKeys(body, allowedKeys, contextLabel) {
    const settings = RequestChecks.#Settings;
    if (!EncounterConfig.isPlainObject(body)) {
      throw HttpError.create(HttpStatus.BadRequest, `${contextLabel}${settings.MustBeObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(body).length > settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, `${contextLabel}${settings.NoSymbolsSuffix}`);
    }
    const allowedSet = new Set(allowedKeys);
    for (const key of Object.keys(body)) {
      if (!allowedSet.has(key)) {
        throw HttpError.create(
          HttpStatus.BadRequest,
          `${RequestChecks.UnsupportedPrefix}${contextLabel}${settings.UnsupportedFieldJoin}${key}`,
        );
      }
    }
  }

  /**
   * @param {import('node:http').IncomingMessage} rawRequest
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @param {{maxBytes?: number, allowEmpty?: boolean}} [readOptions]
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  static async readCheckedBody(rawRequest, allowedKeys, label, readOptions = {}) {
    const body = await Security.readJsonBody(rawRequest, readOptions);
    RequestChecks.assertAllowedKeys(body, allowedKeys, label);
    return body;
  }

  /**
   * @param {string | null} rawValue
   * @param {{name: string, min: number, max: number, defaultValue: number | null}} options
   * @returns {number | null}
   * @throws {Error}
   */
  static parseIntParam(rawValue, { name, min, max, defaultValue }) {
    const settings = RequestChecks.#Settings;
    if (rawValue === null) {
      return defaultValue;
    }
    const message = `${name}${settings.IntegerRangeJoin}${min}${settings.IntegerRangeAnd}${max}${settings.Period}`;
    if (typeof rawValue !== settings.StringType || !settings.DigitsPattern.test(rawValue)) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
    const parsedValue = Number.parseInt(rawValue, settings.DecimalRadix);
    if (!Number.isSafeInteger(parsedValue) || parsedValue < min || parsedValue > max) {
      throw HttpError.create(HttpStatus.BadRequest, message);
    }
    return parsedValue;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @returns {string | null}
   * @throws {Error}
   */
  static parseCursorParam(searchParams) {
    const settings = RequestChecks.#Settings;
    if (!searchParams.has(RequestChecks.CursorParam)) {
      return null;
    }
    const cursorValue = searchParams.get(RequestChecks.CursorParam);
    if (typeof cursorValue !== settings.StringType || cursorValue.length === settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, settings.EmptyCursorMessage);
    }
    return cursorValue;
  }

  /**
   * @param {URLSearchParams} searchParams
   * @returns {number}
   * @throws {Error}
   */
  static parseListLimit(searchParams) {
    const settings = RequestChecks.#Settings;
    return RequestChecks.parseIntParam(searchParams.get(settings.ListLimitRule.name), settings.ListLimitRule);
  }

  /**
   * @param {URLSearchParams} searchParams
   * @returns {{limit: number, after: string | null, q: string | null}}
   * @throws {Error}
   */
  static parseListQuery(searchParams) {
    const limit = RequestChecks.parseListLimit(searchParams);
    const after = RequestChecks.parseCursorParam(searchParams);
    return { limit, after, q: searchParams.get(RequestChecks.QueryParam) };
  }

  /**
   * @param {URLSearchParams} searchParams
   * @param {string} name
   * @returns {string | null}
   */
  static parseOptionalTextParam(searchParams, name) {
    const settings = RequestChecks.#Settings;
    const rawValue = searchParams.get(name);
    if (typeof rawValue !== settings.StringType) {
      return null;
    }
    const trimmedValue = rawValue.trim();
    return trimmedValue.length > settings.Zero ? trimmedValue : null;
  }

  /**
   * @template ResultType
   * @param {ResultType | null} result
   * @param {string} [message]
   * @returns {ResultType}
   * @throws {Error}
   */
  static requireFound(result, message = RequestChecks.NotFoundMessage) {
    if (result === null) {
      throw HttpError.create(HttpStatus.NotFound, message);
    }
    return result;
  }

  /**
   * @param {object | null} service
   * @param {string} message
   * @returns {void}
   * @throws {Error}
   */
  static requireService(service, message) {
    if (service === null) {
      throw HttpError.create(HttpStatus.ServiceUnavailable, message);
    }
  }

  /**
   * @param {boolean} deleted
   * @param {string} [message]
   * @returns {void}
   * @throws {Error}
   */
  static requireDeleted(deleted, message = RequestChecks.NotFoundMessage) {
    if (!deleted) {
      throw HttpError.create(HttpStatus.NotFound, message);
    }
  }

  /**
   * @param {Record<string, unknown>} characterPayload
   * @returns {void}
   * @throws {Error}
   */
  static assertCharacterIdentity(characterPayload) {
    const settings = RequestChecks.#Settings;
    const card = characterPayload.card;
    if (card !== undefined) {
      CharacterCard.fromObject(card);
      if (Object.hasOwn(card, settings.FiledFactIdsField)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.ClientFiledFactIdsMessage);
      }
    }
    if (characterPayload.slug === ScribeAnswer.Settings.NarratorName) {
      throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.SoloMessages.ReservedNarratorSlug);
    }
    if (typeof characterPayload.name === settings.StringType) {
      const trimmedName = characterPayload.name.trim();
      if (trimmedName.length > ScribeAnswer.Settings.MaxLabel) {
        throw HttpError.create(
          HttpStatus.BadRequest,
          `${settings.NameTooLongPrefix}${ScribeAnswer.Settings.MaxLabel}${settings.NameTooLongSuffix}`,
        );
      }
      if (ScribeText.normaliseName(trimmedName) === ScribeAnswer.Settings.NarratorName) {
        throw HttpError.create(HttpStatus.BadRequest, SqliteStore.Settings.SoloMessages.ReservedNarratorName);
      }
    }
  }

  /**
   * @param {unknown} sceneState
   * @returns {void}
   * @throws {Error}
   */
  static assertSceneStateObject(sceneState) {
    RequestChecks.assertPlainObject(sceneState, RequestChecks.SceneStateNotObjectMessage);
  }

  /**
   * @param {unknown} sceneState
   * @returns {void}
   * @throws {Error}
   */
  static assertSceneStateStyles(sceneState) {
    const settings = RequestChecks.#Settings;
    RequestChecks.assertSceneStateObject(sceneState);
    if (sceneState.pinnedStyle !== undefined && sceneState.pinnedStyle !== null) {
      if (!RequestChecks.#isSceneStyle(sceneState.pinnedStyle)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.ScenePinnedStyleInvalidMessage);
      }
    }
    if (sceneState.style !== undefined) {
      if (!RequestChecks.#isSceneStyle(sceneState.style)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.SceneStyleInvalidMessage);
      }
    }
  }

  /**
   * @param {unknown} style
   * @returns {boolean}
   */
  static #isSceneStyle(style) {
    return typeof style === RequestChecks.#Settings.StringType && SceneStyle.AllValues.includes(style);
  }
}
