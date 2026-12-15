import { EncounterConfig } from './EncounterConfig.mjs';

export class StorePagination {
  static Settings = Object.freeze({
    DefaultLimit: 25,
    MinLimit: 1,
    MaxLimit: 50,
    MaxQueryLength: 100,
    Zero: 0,
    EmptyText: '',
    StringType: 'string',
    Utf8Encoding: 'utf8',
    Base64UrlEncoding: 'base64url',
    LikeEscapeChar: '\\',
    LikeWildcard: '%',
    LikeUnderscore: '_',
    CopySuffix: ' (Copy)',
    ControlCharPattern: /\p{Cc}/u,
    AsciiUpperPattern: /[A-Z]/g,
    Base64UrlPattern: /^[A-Za-z0-9_-]+$/,
    CursorKeys: Object.freeze(['updatedAt', 'id']),
    Messages: Object.freeze({
      NonEmptyStringSuffix: ' must be a non-empty string.',
      LimitInvalidPrefix: 'limit must be an integer between ',
      LimitInvalidMid: ' and ',
      LimitInvalidColon: ': ',
      QueryType: 'q must be null or a string.',
      QueryMaxPrefix: 'q must be at most ',
      QueryMaxSuffix: ' characters.',
      QueryControl: 'q must not contain control characters.',
      BadCursor: 'Invalid pagination cursor.',
    }),
  });

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {void}
   * @throws {RangeError}
   */
  static validateNonEmptyString(value, fieldName) {
    const settings = StorePagination.Settings;
    if (typeof value !== settings.StringType || value.trim().length === settings.Zero) {
      throw new RangeError(`${fieldName}${settings.Messages.NonEmptyStringSuffix}`);
    }
  }

  /**
   * @param {unknown} limit
   * @returns {number}
   * @throws {RangeError}
   */
  static validateLimit(limit) {
    const settings = StorePagination.Settings;
    if (!Number.isInteger(limit) || limit < settings.MinLimit || limit > settings.MaxLimit) {
      throw new RangeError(
        `${settings.Messages.LimitInvalidPrefix}${settings.MinLimit}${settings.Messages.LimitInvalidMid}${settings.MaxLimit}${settings.Messages.LimitInvalidColon}${String(limit)}`,
      );
    }
    return limit;
  }

  /**
   * @param {unknown} query
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static normalizeSearchQuery(query) {
    const settings = StorePagination.Settings;
    if (query === null || query === undefined) {
      return null;
    }
    if (typeof query !== settings.StringType) {
      throw new TypeError(settings.Messages.QueryType);
    }
    if (query.length > settings.MaxQueryLength) {
      throw new RangeError(
        `${settings.Messages.QueryMaxPrefix}${settings.MaxQueryLength}${settings.Messages.QueryMaxSuffix}`,
      );
    }
    if (settings.ControlCharPattern.test(query)) {
      throw new RangeError(settings.Messages.QueryControl);
    }
    const trimmed = query.trim();
    return trimmed.length > settings.Zero ? trimmed : null;
  }

  /**
   * @param {string} normalizedQuery
   * @returns {string}
   */
  static buildLikePattern(normalizedQuery) {
    const settings = StorePagination.Settings;
    const escapeChar = settings.LikeEscapeChar;
    const foldedQuery = normalizedQuery.replace(
      settings.AsciiUpperPattern,
      (letter) => letter.toLowerCase(),
    );
    const escapedQuery = foldedQuery
      .replaceAll(escapeChar, `${escapeChar}${escapeChar}`)
      .replaceAll(settings.LikeWildcard, `${escapeChar}${settings.LikeWildcard}`)
      .replaceAll(settings.LikeUnderscore, `${escapeChar}${settings.LikeUnderscore}`);
    return `${settings.LikeWildcard}${escapedQuery}${settings.LikeWildcard}`;
  }

  /**
   * @param {Record<string, string>} payload
   * @returns {string}
   */
  static encodeCursor(payload) {
    const settings = StorePagination.Settings;
    return Buffer.from(JSON.stringify(payload), settings.Utf8Encoding).toString(settings.Base64UrlEncoding);
  }

  /**
   * @param {string} cursor
   * @returns {Record<string, string>}
   * @throws {RangeError}
   */
  static decodeCursor(cursor) {
    const settings = StorePagination.Settings;
    if (typeof cursor !== settings.StringType || !settings.Base64UrlPattern.test(cursor)) {
      throw new RangeError(settings.Messages.BadCursor);
    }
    let decoded;
    try {
      const rawBuffer = Buffer.from(cursor, settings.Base64UrlEncoding);
      if (rawBuffer.toString(settings.Base64UrlEncoding) !== cursor) {
        throw new RangeError(settings.Messages.BadCursor);
      }
      decoded = JSON.parse(rawBuffer.toString(settings.Utf8Encoding));
    } catch {
      throw new RangeError(settings.Messages.BadCursor);
    }
    if (
      !EncounterConfig.isPlainObject(decoded) ||
      Object.getOwnPropertySymbols(decoded).length > settings.Zero ||
      Object.keys(decoded).length !== settings.CursorKeys.length
    ) {
      throw new RangeError(settings.Messages.BadCursor);
    }
    for (const requiredKey of settings.CursorKeys) {
      if (
        !Object.hasOwn(decoded, requiredKey) ||
        typeof decoded[requiredKey] !== settings.StringType ||
        decoded[requiredKey].length === settings.Zero
      ) {
        throw new RangeError(settings.Messages.BadCursor);
      }
    }
    return decoded;
  }

  /**
   * @param {string} baseText
   * @param {string} suffix
   * @param {number} maxLength
   * @returns {string}
   */
  static clampCopyLabel(baseText, suffix, maxLength) {
    const settings = StorePagination.Settings;
    const suffixLength = Array.from(suffix).length;
    const maxBaseLength = maxLength - suffixLength;
    const clampedBase = Array.from(baseText)
      .slice(settings.Zero, maxBaseLength)
      .join(settings.EmptyText)
      .trim();
    return `${clampedBase}${suffix}`;
  }
}
