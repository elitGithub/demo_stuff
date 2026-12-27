import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { SceneGate } from './SceneGate.mjs';

export class StreetLifeDealer {
  static GuardReason = Object.freeze({
    Ok: 'ok',
    Disabled: 'disabled',
    Flashback: 'flashback',
    NoPool: 'no_pool',
    EmptyScene: 'empty_scene',
    SettingMismatch: 'setting_mismatch',
  });

  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    NoMatchIndex: -1,
    MinInferTokenLength: 3,
    UnicodeNfd: 'NFD',
    DiacriticPattern: /\p{M}+/gu,
    TrailingSettingSuffixPattern: /\s*\((?:indoors|outdoors)\)\s*$/i,
    EsPluralEndingPattern: /(?:s|x|z|ch|sh)$/,
    ConsonantYEndingPattern: /[^aeiou]y$/,
    EmptyText: '',
    PluralS: 's',
    PluralEs: 'es',
    PluralIes: 'ies',
    SettingTokens: Object.freeze(new Set([...SceneSetting.AllValues, 'indoor', 'outdoor'])),
    EmptyLines: Object.freeze([]),
    StringType: 'string',
    ObjectType: 'object',
    NumberType: 'number',
    FunctionType: 'function',
    EvaluateGuardKeys: Object.freeze(['pool', 'setting', 'busyLevel']),
    InferPoolKeys: Object.freeze(['pools', 'location', 'setting']),
    DealOpeningKeys: Object.freeze(['pool', 'setting', 'busyLevel', 'count', 'random']),
    DealTurnKeys: Object.freeze([
      'pool',
      'setting',
      'busyLevel',
      'remainingDeck',
      'lastTurnStrokes',
      'count',
      'random',
    ]),
    Errors: Object.freeze({
      PoolsType: 'pools must be an array.',
      PoolEntryType: 'Each pool entry must be an object with string label and setting.',
      LocationType: 'location must be a string.',
      PlaceTypeType: 'placeType must be null, undefined, or a string.',
      OptionsType: 'StreetLifeDealer options must be a plain object.',
      UnknownOptionKeyPrefix: 'Unknown StreetLifeDealer option: ',
      PoolType: 'pool must be null or a pool object with setting and lines.',
      SettingType: 'setting must be null or a string.',
      BusyLevelType: 'busyLevel must be null or a string.',
      PoolLinesType: 'pool.lines must be an array of strings.',
      RemainingDeckType: 'remainingDeck must be an array of strings.',
      LastTurnStrokesType: 'lastTurnStrokes must be an array of strings.',
      CountType: 'count must be a number.',
      CountRange: 'count must be a positive integer.',
      RandomType: 'random must be a function.',
    }),
  });

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys) {
    const settings = StreetLifeDealer.Settings;
    if (
      options === null ||
      typeof options !== settings.ObjectType ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
      throw new TypeError(settings.Errors.OptionsType);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey !== settings.StringType || !allowedKeys.includes(optionKey)) {
        throw new TypeError(`${settings.Errors.UnknownOptionKeyPrefix}${String(optionKey)}`);
      }
    }
  }

  /**
   * @param {unknown} values
   * @param {string} message
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireStringArray(values, message) {
    const settings = StreetLifeDealer.Settings;
    if (!Array.isArray(values)) {
      throw new TypeError(message);
    }
    for (let index = settings.Zero; index < values.length; index += settings.One) {
      if (typeof values[index] !== settings.StringType) {
        throw new TypeError(message);
      }
    }
  }

  /**
   * @param {ReadonlyArray<string>} lines
   * @returns {Array<string>}
   * @throws {TypeError}
   */
  static #uniquePoolLines(lines) {
    const settings = StreetLifeDealer.Settings;
    StreetLifeDealer.#requireStringArray(lines, settings.Errors.PoolLinesType);
    const seen = new Set();
    const unique = [];
    for (let index = settings.Zero; index < lines.length; index += settings.One) {
      const trimmed = lines[index].trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      const folded = trimmed.toLowerCase();
      if (seen.has(folded)) {
        continue;
      }
      seen.add(folded);
      unique.push(trimmed);
    }
    return unique;
  }

  /**
   * @param {unknown} count
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requirePositiveInteger(count) {
    const settings = StreetLifeDealer.Settings;
    if (typeof count !== settings.NumberType) {
      throw new TypeError(settings.Errors.CountType);
    }
    if (!Number.isInteger(count) || count < settings.One) {
      throw new RangeError(settings.Errors.CountRange);
    }
  }

  /**
   * @param {unknown} random
   * @returns {void}
   * @throws {TypeError}
   */
  static #requireRandom(random) {
    const settings = StreetLifeDealer.Settings;
    if (typeof random !== settings.FunctionType) {
      throw new TypeError(settings.Errors.RandomType);
    }
  }

  /**
   * @param {ReadonlyArray<string>} items
   * @param {() => number} random
   * @returns {Array<string>}
   */
  static #shuffle(items, random) {
    const settings = StreetLifeDealer.Settings;
    const copy = [...items];
    for (let index = copy.length - settings.One; index > settings.Zero; index -= settings.One) {
      const rawRoll = random();
      const clampedRoll = Number.isFinite(rawRoll) ? Math.max(settings.Zero, rawRoll) : settings.Zero;
      const swapIndex = Math.min(index, Math.floor(clampedRoll * (index + settings.One)));
      const swapValue = copy[index];
      copy[index] = copy[swapIndex];
      copy[swapIndex] = swapValue;
    }
    return copy;
  }

  /**
   * @param {ReadonlyArray<{label: string, setting: string, lines: ReadonlyArray<string>}>} pools
   * @param {string | null | undefined} placeType
   * @returns {{label: string, setting: string, lines: ReadonlyArray<string>} | null}
   * @throws {TypeError}
   */
  static matchPool(pools, placeType) {
    const settings = StreetLifeDealer.Settings;
    if (!Array.isArray(pools)) {
      throw new TypeError(settings.Errors.PoolsType);
    }
    if (placeType === null || placeType === undefined) {
      return null;
    }
    if (typeof placeType !== settings.StringType) {
      throw new TypeError(settings.Errors.PlaceTypeType);
    }
    const normalizedPlace = placeType.trim().toLowerCase();
    if (normalizedPlace.length === settings.Zero) {
      return null;
    }
    for (const pool of pools) {
      if (
        pool !== null &&
        typeof pool === settings.ObjectType &&
        typeof pool.label === settings.StringType &&
        pool.label.trim().toLowerCase() === normalizedPlace
      ) {
        return pool;
      }
    }
    return null;
  }

  /**
   * @param {{pools: ReadonlyArray<{label: string, setting: string, lines?: ReadonlyArray<string>}>, location: string, setting?: string | null}} [options]
   * @returns {{label: string, setting: string, lines?: ReadonlyArray<string>} | null}
   * @throws {TypeError | RangeError}
   */
  static inferPool(options = {}) {
    const settings = StreetLifeDealer.Settings;
    StreetLifeDealer.#assertPlainOptions(options, settings.InferPoolKeys);
    const {
      pools,
      location,
      setting = null,
    } = options;

    if (!Array.isArray(pools)) {
      throw new TypeError(settings.Errors.PoolsType);
    }
    for (let index = settings.Zero; index < pools.length; index += settings.One) {
      const entry = pools[index];
      if (
        entry === null ||
        typeof entry !== settings.ObjectType ||
        Array.isArray(entry) ||
        typeof entry.label !== settings.StringType ||
        typeof entry.setting !== settings.StringType
      ) {
        throw new TypeError(settings.Errors.PoolEntryType);
      }
    }
    if (typeof location !== settings.StringType) {
      throw new TypeError(settings.Errors.LocationType);
    }
    if (setting !== null) {
      if (typeof setting !== settings.StringType) {
        throw new TypeError(settings.Errors.SettingType);
      }
      SceneSetting.label(setting);
    }
    if (setting === null || pools.length === settings.Zero) {
      return null;
    }

    const settingPools = pools.filter((pool) => pool.setting === setting);
    if (settingPools.length === settings.Zero) {
      return null;
    }

    const locationTokens = GlossaryMatcher.tokenize(
      location.normalize(settings.UnicodeNfd).replace(settings.DiacriticPattern, settings.EmptyText),
    );
    if (locationTokens.length === settings.Zero) {
      return null;
    }

    const lastIndexByToken = new Map();
    for (let index = settings.Zero; index < locationTokens.length; index += settings.One) {
      lastIndexByToken.set(locationTokens[index], index);
    }

    let winningPool = null;
    let winningIndex = settings.NoMatchIndex;
    let tied = false;

    for (let poolIndex = settings.Zero; poolIndex < settingPools.length; poolIndex += settings.One) {
      const pool = settingPools[poolIndex];
      const strippedLabel = pool.label.replace(settings.TrailingSettingSuffixPattern, settings.EmptyText);
      const labelTokens = GlossaryMatcher.tokenize(
        strippedLabel.normalize(settings.UnicodeNfd).replace(settings.DiacriticPattern, settings.EmptyText),
      );
      let poolBestIndex = settings.NoMatchIndex;
      for (let tokenIndex = settings.Zero; tokenIndex < labelTokens.length; tokenIndex += settings.One) {
        const token = labelTokens[tokenIndex];
        if (
          token.length < settings.MinInferTokenLength ||
          SceneGate.Settings.StopWords.has(token) ||
          settings.SettingTokens.has(token)
        ) {
          continue;
        }
        const candidateVariants = [token, `${token}${settings.PluralS}`];
        if (settings.EsPluralEndingPattern.test(token)) {
          candidateVariants.push(`${token}${settings.PluralEs}`);
        }
        if (settings.ConsonantYEndingPattern.test(token)) {
          candidateVariants.push(`${token.slice(settings.Zero, -settings.One)}${settings.PluralIes}`);
        }
        for (let variantIndex = settings.Zero; variantIndex < candidateVariants.length; variantIndex += settings.One) {
          const matchedIndex = lastIndexByToken.get(candidateVariants[variantIndex]);
          if (matchedIndex !== undefined && matchedIndex > poolBestIndex) {
            poolBestIndex = matchedIndex;
          }
        }
      }
      if (poolBestIndex > winningIndex) {
        winningPool = pool;
        winningIndex = poolBestIndex;
        tied = false;
      } else if (poolBestIndex === winningIndex && poolBestIndex >= settings.Zero) {
        tied = true;
      }
    }

    return !tied && winningIndex >= settings.Zero ? winningPool : null;
  }

  /**
   * @param {{pool?: {label?: string, setting: string, lines: ReadonlyArray<string>} | null, setting?: string | null, busyLevel?: string | null}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static evaluateGuard(options = {}) {
    const settings = StreetLifeDealer.Settings;
    StreetLifeDealer.#assertPlainOptions(options, settings.EvaluateGuardKeys);
    const {
      pool = null,
      setting = null,
      busyLevel = null,
    } = options;

    if (setting !== null) {
      if (typeof setting !== settings.StringType) {
        throw new TypeError(settings.Errors.SettingType);
      }
      SceneSetting.label(setting);
    }
    if (busyLevel !== null) {
      if (typeof busyLevel !== settings.StringType) {
        throw new TypeError(settings.Errors.BusyLevelType);
      }
      BusyLevel.label(busyLevel);
    }
    if (pool === null) {
      return StreetLifeDealer.GuardReason.NoPool;
    }
    if (
      typeof pool !== settings.ObjectType ||
      Array.isArray(pool) ||
      typeof pool.setting !== settings.StringType ||
      !Array.isArray(pool.lines)
    ) {
      throw new TypeError(settings.Errors.PoolType);
    }
    SceneSetting.label(pool.setting);

    if (setting !== null && pool.setting !== setting) {
      return StreetLifeDealer.GuardReason.SettingMismatch;
    }
    if (busyLevel === BusyLevel.Empty) {
      return StreetLifeDealer.GuardReason.EmptyScene;
    }
    return StreetLifeDealer.GuardReason.Ok;
  }

  /**
   * @param {{pool?: {label?: string, setting: string, lines: ReadonlyArray<string>} | null, setting?: string | null, busyLevel?: string | null, count: number, random?: () => number}} [options]
   * @returns {Readonly<{dealt: ReadonlyArray<string>, remainingDeck: ReadonlyArray<string>, guardReason: string}>}
   * @throws {TypeError | RangeError}
   */
  static dealOpening(options = {}) {
    const settings = StreetLifeDealer.Settings;
    StreetLifeDealer.#assertPlainOptions(options, settings.DealOpeningKeys);
    const {
      pool = null,
      setting = null,
      busyLevel = null,
      count,
      random = Math.random,
    } = options;

    StreetLifeDealer.#requirePositiveInteger(count);
    StreetLifeDealer.#requireRandom(random);
    const guardReason = StreetLifeDealer.evaluateGuard({ pool, setting, busyLevel });
    if (guardReason !== StreetLifeDealer.GuardReason.Ok) {
      return Object.freeze({
        dealt: settings.EmptyLines,
        remainingDeck: settings.EmptyLines,
        guardReason,
      });
    }

    const uniqueLines = StreetLifeDealer.#uniquePoolLines(pool.lines);
    const shuffled = StreetLifeDealer.#shuffle(uniqueLines, random);
    const dealCount = Math.min(count, shuffled.length);
    return Object.freeze({
      dealt: Object.freeze(shuffled.slice(settings.Zero, dealCount)),
      remainingDeck: Object.freeze(shuffled.slice(dealCount)),
      guardReason: StreetLifeDealer.GuardReason.Ok,
    });
  }

  /**
   * @param {{pool?: {label?: string, setting: string, lines: ReadonlyArray<string>} | null, setting?: string | null, busyLevel?: string | null, remainingDeck?: ReadonlyArray<string>, lastTurnStrokes?: ReadonlyArray<string>, count: number, random?: () => number}} [options]
   * @returns {Readonly<{dealt: ReadonlyArray<string>, remainingDeck: ReadonlyArray<string>, guardReason: string}>}
   * @throws {TypeError | RangeError}
   */
  static dealTurn(options = {}) {
    const settings = StreetLifeDealer.Settings;
    StreetLifeDealer.#assertPlainOptions(options, settings.DealTurnKeys);
    const {
      pool = null,
      setting = null,
      busyLevel = null,
      remainingDeck = settings.EmptyLines,
      lastTurnStrokes = settings.EmptyLines,
      count,
      random = Math.random,
    } = options;

    StreetLifeDealer.#requireStringArray(remainingDeck, settings.Errors.RemainingDeckType);
    StreetLifeDealer.#requireStringArray(lastTurnStrokes, settings.Errors.LastTurnStrokesType);
    StreetLifeDealer.#requirePositiveInteger(count);
    StreetLifeDealer.#requireRandom(random);

    const guardReason = StreetLifeDealer.evaluateGuard({ pool, setting, busyLevel });
    if (guardReason !== StreetLifeDealer.GuardReason.Ok) {
      return Object.freeze({
        dealt: settings.EmptyLines,
        remainingDeck: Object.freeze([...remainingDeck]),
        guardReason,
      });
    }

    const uniqueLines = StreetLifeDealer.#uniquePoolLines(pool.lines);
    const poolLineSet = new Set(uniqueLines);
    const seenValidDeck = new Set();
    const validDeck = [];
    for (const deckLine of remainingDeck) {
      if (poolLineSet.has(deckLine) && !seenValidDeck.has(deckLine)) {
        seenValidDeck.add(deckLine);
        validDeck.push(deckLine);
      }
    }

    const target = Math.min(count, uniqueLines.length);
    const deckCursor = Math.min(target, validDeck.length);
    const dealt = validDeck.slice(settings.Zero, deckCursor);
    let nextRemainingDeck = validDeck.slice(deckCursor);

    if (dealt.length < target) {
      const dealtSet = new Set(dealt);
      const lastTurnSet = new Set(lastTurnStrokes);
      const preferred = [];
      const deferred = [];
      for (const poolLine of uniqueLines) {
        if (dealtSet.has(poolLine)) {
          continue;
        }
        if (lastTurnSet.has(poolLine)) {
          deferred.push(poolLine);
        } else {
          preferred.push(poolLine);
        }
      }
      const refill = [
        ...StreetLifeDealer.#shuffle(preferred, random),
        ...StreetLifeDealer.#shuffle(deferred, random),
      ];
      const needed = target - dealt.length;
      for (let index = settings.Zero; index < needed && index < refill.length; index += settings.One) {
        dealt.push(refill[index]);
      }
      nextRemainingDeck = refill.slice(needed);
    }

    return Object.freeze({
      dealt: Object.freeze(dealt),
      remainingDeck: Object.freeze(nextRemainingDeck),
      guardReason: StreetLifeDealer.GuardReason.Ok,
    });
  }

  static {
    Object.freeze(this);
  }
}
