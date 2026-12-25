import fs from 'node:fs';
import path from 'node:path';
import { ScribeAnswer } from '../scribe/ScribeAnswer.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { AvatarToken } from '../store/enums/AvatarToken.mjs';
import { CharacterTier } from '../store/enums/CharacterTier.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';

export class ZetaPlotReader {
  static Settings = Object.freeze({
    ExpectedFormat: 'zeta-scribe-plot',
    ExpectedVersion: 1,
    DefaultAllowedRoot: '/var/www',
    MaxTitleLength: 120,
    MaxNameLength: ScribeAnswer.Settings.MaxLabel,
    MaxBaseSlugLength: 42,
    MaxSlugLength: 48,
    CharacterSlugPrefix: 'char-',
    NarratorSlug: 'narrator',
    NarratorSpeakerName: 'Narrator',
    PlayerDisambiguationSuffix: '-player',
    CastDisambiguationSuffix: '-character',
    UserSenderType: 'USER',
    ContentTypeText: 'TEXT',
    NarratorPosition: 'NARRATOR',
    PlayerPosition: 'RIGHT',
    NulCharacter: '\0',
    EmptyString: '',
    Space: ' ',
    Newline: '\n',
    DoubleNewline: '\n\n',
    Hyphen: '-',
    ListSeparator: ', ',
    StoryNotesHeader: 'Story notes:\n',
    UnnamedLorePack: 'unnamed',
    MinDuplicateSuffix: 2,
    PlayerLabel: 'player',
    CastLabel: 'cast character',
    TitleOverrideField: 'titleOverride',
    PlayerNameOverrideField: 'playerNameOverride',
    AvatarTokens: Object.freeze([
      AvatarToken.Sage,
      AvatarToken.Rose,
      AvatarToken.Amber,
      AvatarToken.Slate,
      AvatarToken.Plum,
      AvatarToken.Teal,
      AvatarToken.Indigo,
      AvatarToken.Coral,
    ]),

    /**
     * @returns {RegExp}
     */
    get UserPlaceholderPattern() {
      return /\{\{?user\}?\}/gi;
    },

    /**
     * @returns {RegExp}
     */
    get SystemInstructionPattern() {
      return /\[System\s+Instruction\s*:[^\]]*\]/gi;
    },

    /**
     * @returns {RegExp}
     */
    get TrailingHighSurrogatePattern() {
      return /[\uD800-\uDBFF]$/;
    },

    /**
     * @returns {RegExp}
     */
    get SlugStripPattern() {
      return /[^a-z0-9_-]+/g;
    },

    /**
     * @returns {RegExp}
     */
    get SlugTrimPattern() {
      return /^[-_]+|[-_]+$/g;
    },

    /**
     * @returns {RegExp}
     */
    get TrailingHyphenPattern() {
      return /-+$/;
    },

    /**
     * @returns {RegExp}
     */
    get StartsAlnumPattern() {
      return /^[a-z0-9]/;
    },

    /**
     * @returns {RegExp}
     */
    get ControlOrAnglePattern() {
      return /[\p{Cc}<>]/gu;
    },

    /**
     * @returns {RegExp}
     */
    get WhitespaceRunPattern() {
      return /\s+/g;
    },

    /**
     * @returns {RegExp}
     */
    get LineBreakNormalizePattern() {
      return /\r\n?/g;
    },

    /**
     * @returns {RegExp}
     */
    get LineTrailingSpacePattern() {
      return /[ \t]+\n/g;
    },

    /**
     * @returns {RegExp}
     */
    get MultiBlankLinePattern() {
      return /\n{3,}/g;
    },

    Messages: Object.freeze({
      InvalidExportPath: 'Export file path must be a non-empty valid filesystem path.',
      EmptyAllowedRoots: 'allowedRoots must be a non-empty array of directory paths.',
      InvalidAllowedRoot: 'Every allowedRoots entry must be a non-empty valid directory path.',
      CannotReadExportPrefix: 'Cannot read export file at "',
      NotRegularFilePrefix: 'Export path is not a regular file: "',
      CannotResolveRootPrefix: 'Cannot resolve allowed root "',
      PathOutsideRootsPrefix: 'Security check failed: export path "',
      PathOutsideRootsSuffix: '" resolves outside allowed root directories.',
      QuotedErrorJoiner: '": ',
      ClosingQuotePeriod: '".',
      Period: '.',
      TextMustBeString: 'text must be a string.',
      LimitMustBeNonNegativeInteger: 'limit must be a non-negative integer.',
      PlayerNameMustBeStringOrNull: 'playerName must be a string or null.',
      OptionsMustBeObject: 'options must be a plain object.',
      WithHistoryMustBeBoolean: 'options.withHistory must be a boolean.',
      OverrideMustBeStringPrefix: 'options.',
      OverrideMustBeStringSuffix: ' must be a string or null.',
      OverrideCannotBeEmptySuffix: ' must not be empty or whitespace-only when provided.',
      RawJsonMustBeString: 'rawJsonText must be a non-empty string.',
      RawJsonEmpty: 'rawJsonText must not be empty or whitespace-only.',
      InvalidJsonPrefix: 'Export file is not valid JSON: ',
      RootMustBeObject: 'Export root must be a plain JSON object.',
      InvalidFormatPrefix: 'Unsupported export format; expected "',
      InvalidVersionPrefix: 'Unsupported export version; expected ',
      PlotMustBeObject: 'Export plot must be a plain object.',
      PlotNameRequired: 'Export plot.name must be a non-empty string.',
      PlotCharactersRequired: 'Export plot.characters must be an array.',
      PlotOpeningInvalid: 'Export plot.opening must be an array when provided.',
      TitleEmptyAfterSubstitution: 'Campaign title is empty after placeholder substitution.',
      CharacterMustBeObjectPrefix: 'Export plot.characters[',
      CharacterMustBeObjectSuffix: '] must be a plain object.',
      CharacterNameMustBeStringSuffix: '].name must be a string.',
      CharacterNameEmptySuffix: '].name must not be empty.',
      ChatRequiredForHistory: 'Export does not contain chat.messages for --with-history import.',
      ChatMessageMustBeObjectPrefix: 'Export chat.messages[',
      NoHistoryTurnsRemaining: 'Export chat.messages contains no importable text turns.',
      StrippedSystemInstructionPrefix: 'Stripped [System Instruction: ...] block from player description: ',
      SkippedPlayerMissingName: 'Skipped player profile because player name is missing or placeholder-only; pass --player-name <name> to include it.',
      NarratorDisambiguatedPrefix: 'Disambiguated reserved Narrator ',
      NarratorDisambiguatedMiddle: ' name "',
      NarratorDisambiguatedArrow: '" to "',
      RenamedCharacterPrefix: 'Renamed colliding character "',
      CreatorCommentExcluded: 'Excluded plot.creatorComment from campaign premise.',
      LorePacksSkippedPrefix: 'Skipped plot.lore prompt packs (not imported as glossary): ',
      NoOpeningBeats: 'Export plot.opening produced zero non-empty opening beats.',
      IncompleteChatHistory: 'Export chat.completeHistory is not true; imported partial chat history.',
      UnresolvedUserPlaceholder: 'Unresolved {{user}}/{user} placeholder remains in plot text because no player name was resolved; pass --player-name <name> to substitute it.',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string | null}
   * @throws {TypeError | Error}
   */
  static #validateOverrideString(value, fieldName) {
    const messages = ZetaPlotReader.Settings.Messages;
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new TypeError(`${messages.OverrideMustBeStringPrefix}${fieldName}${messages.OverrideMustBeStringSuffix}`);
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      throw new Error(`${messages.OverrideMustBeStringPrefix}${fieldName}${messages.OverrideCannotBeEmptySuffix}`);
    }
    return trimmed;
  }

  /**
   * @param {string} baseText
   * @param {string} suffix
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #appendSuffixWithinLimit(baseText, suffix, maxLength) {
    const settings = ZetaPlotReader.Settings;
    const maxBaseLength = Math.max(0, maxLength - suffix.length);
    const clippedBase = baseText
      .slice(0, maxBaseLength)
      .replace(settings.TrailingHighSurrogatePattern, settings.EmptyString)
      .trim();
    return ZetaPlotReader.clampText(`${clippedBase}${suffix}`, maxLength);
  }

  /**
   * @param {string} name
   * @param {string} suffix
   * @param {string[]} warnings
   * @param {string} roleLabel
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #guardNarratorName(name, suffix, warnings, roleLabel) {
    const settings = ZetaPlotReader.Settings;
    const messages = settings.Messages;
    if (ScribeText.normaliseName(name) !== ScribeAnswer.Settings.NarratorName) {
      return name;
    }
    const disambiguated = ZetaPlotReader.#appendSuffixWithinLimit(name, suffix, settings.MaxNameLength);
    warnings.push(
      `${messages.NarratorDisambiguatedPrefix}${roleLabel}${messages.NarratorDisambiguatedMiddle}${name}`
      + `${messages.NarratorDisambiguatedArrow}${disambiguated}${messages.ClosingQuotePeriod}`,
    );
    return disambiguated;
  }

  /**
   * @param {string} name
   * @param {Set<string>} usedSlugs
   * @param {string} narratorSuffix
   * @returns {string}
   */
  static #allocateSlug(name, usedSlugs, narratorSuffix) {
    const settings = ZetaPlotReader.Settings;
    let baseSlug = name
      .toLowerCase()
      .replace(settings.SlugStripPattern, settings.Hyphen)
      .replace(settings.SlugTrimPattern, settings.EmptyString);
    if (!settings.StartsAlnumPattern.test(baseSlug)) {
      baseSlug = `${settings.CharacterSlugPrefix}${baseSlug}`.replace(settings.TrailingHyphenPattern, settings.EmptyString);
    }
    baseSlug = baseSlug.slice(0, settings.MaxBaseSlugLength);
    if (baseSlug === settings.NarratorSlug) {
      baseSlug = `${baseSlug}${narratorSuffix}`.slice(0, settings.MaxBaseSlugLength);
    }
    let uniqueSlug = baseSlug;
    let slugSuffix = settings.MinDuplicateSuffix;
    while (uniqueSlug === settings.NarratorSlug || usedSlugs.has(uniqueSlug)) {
      const suffixTail = `${settings.Hyphen}${slugSuffix}`;
      uniqueSlug = `${baseSlug.slice(0, settings.MaxSlugLength - suffixTail.length)}${suffixTail}`;
      slugSuffix += 1;
    }
    usedSlugs.add(uniqueSlug);
    return uniqueSlug;
  }

  /**
   * @param {string} text
   * @param {string | null} playerName
   * @param {{hadUnresolved: boolean}} tracker
   * @returns {string}
   * @throws {TypeError}
   */
  static #substituteText(text, playerName, tracker) {
    const result = ZetaPlotReader.replaceUserPlaceholder(text, playerName);
    if (result.hadUnresolved) {
      tracker.hadUnresolved = true;
    }
    return result.text;
  }

  /**
   * @param {unknown} value
   * @param {string | null} playerName
   * @param {{hadUnresolved: boolean}} tracker
   * @returns {string}
   * @throws {TypeError}
   */
  static #readOptionalText(value, playerName, tracker) {
    const settings = ZetaPlotReader.Settings;
    if (typeof value !== 'string') {
      return settings.EmptyString;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return settings.EmptyString;
    }
    return ZetaPlotReader.#substituteText(trimmed, playerName, tracker).trim();
  }

  /**
   * @param {string} rawPath
   * @param {readonly string[]} [allowedRoots]
   * @returns {string}
   * @throws {Error}
   */
  static resolveSafeExportPath(rawPath, allowedRoots = [ZetaPlotReader.Settings.DefaultAllowedRoot]) {
    const settings = ZetaPlotReader.Settings;
    const messages = settings.Messages;
    if (typeof rawPath !== 'string' || rawPath.trim().length === 0 || rawPath.includes(settings.NulCharacter)) {
      throw new Error(messages.InvalidExportPath);
    }
    if (!Array.isArray(allowedRoots) || allowedRoots.length === 0) {
      throw new Error(messages.EmptyAllowedRoots);
    }
    for (const root of allowedRoots) {
      if (typeof root !== 'string' || root.trim().length === 0 || root.includes(settings.NulCharacter)) {
        throw new Error(messages.InvalidAllowedRoot);
      }
    }
    const candidatePath = path.resolve(rawPath.trim());
    let realCandidate;
    try {
      realCandidate = fs.realpathSync(candidatePath);
    } catch (error) {
      throw new Error(`${messages.CannotReadExportPrefix}${candidatePath}${messages.QuotedErrorJoiner}${error.message}`, { cause: error });
    }
    const candidateStats = fs.statSync(realCandidate);
    if (!candidateStats.isFile()) {
      throw new Error(`${messages.NotRegularFilePrefix}${realCandidate}${messages.ClosingQuotePeriod}`);
    }
    for (const root of allowedRoots) {
      let realRoot;
      try {
        realRoot = fs.realpathSync(path.resolve(root.trim()));
      } catch (error) {
        throw new Error(`${messages.CannotResolveRootPrefix}${root}${messages.QuotedErrorJoiner}${error.message}`, { cause: error });
      }
      const rootPrefix = realRoot.endsWith(path.sep) ? realRoot : `${realRoot}${path.sep}`;
      if (realCandidate === realRoot || realCandidate.startsWith(rootPrefix)) {
        return realCandidate;
      }
    }
    throw new Error(`${messages.PathOutsideRootsPrefix}${realCandidate}${messages.PathOutsideRootsSuffix}`);
  }

  /**
   * @param {string} text
   * @param {number} limit
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static clampText(text, limit) {
    const settings = ZetaPlotReader.Settings;
    if (typeof text !== 'string') {
      throw new TypeError(settings.Messages.TextMustBeString);
    }
    if (!Number.isInteger(limit) || limit < 0) {
      throw new RangeError(settings.Messages.LimitMustBeNonNegativeInteger);
    }
    return text
      .trim()
      .slice(0, limit)
      .replace(settings.TrailingHighSurrogatePattern, settings.EmptyString)
      .trim();
  }

  /**
   * @param {string} text
   * @param {number} limit
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static sanitizeStoreText(text, limit) {
    const settings = ZetaPlotReader.Settings;
    if (typeof text !== 'string') {
      throw new TypeError(settings.Messages.TextMustBeString);
    }
    if (!Number.isInteger(limit) || limit < 0) {
      throw new RangeError(settings.Messages.LimitMustBeNonNegativeInteger);
    }
    const cleaned = text
      .toWellFormed()
      .replace(settings.ControlOrAnglePattern, settings.Space)
      .replace(settings.WhitespaceRunPattern, settings.Space)
      .trim();
    return ZetaPlotReader.clampText(cleaned, limit);
  }

  /**
   * @param {string} text
   * @returns {Readonly<{text: string, stripped: readonly string[]}>}
   * @throws {TypeError}
   */
  static stripSystemInstructions(text) {
    const settings = ZetaPlotReader.Settings;
    if (typeof text !== 'string') {
      throw new TypeError(settings.Messages.TextMustBeString);
    }
    const stripped = [];
    const removed = text.replace(settings.SystemInstructionPattern, (matchedBlock) => {
      stripped.push(matchedBlock);
      return settings.EmptyString;
    });
    const cleaned = removed
      .replace(settings.LineBreakNormalizePattern, settings.Newline)
      .replace(settings.LineTrailingSpacePattern, settings.Newline)
      .replace(settings.MultiBlankLinePattern, settings.DoubleNewline)
      .trim();
    return Object.freeze({
      text: cleaned,
      stripped: Object.freeze(stripped),
    });
  }

  /**
   * @param {string} text
   * @param {string | null} playerName
   * @returns {Readonly<{text: string, hadUnresolved: boolean}>}
   * @throws {TypeError}
   */
  static replaceUserPlaceholder(text, playerName) {
    const settings = ZetaPlotReader.Settings;
    if (typeof text !== 'string') {
      throw new TypeError(settings.Messages.TextMustBeString);
    }
    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError(settings.Messages.PlayerNameMustBeStringOrNull);
    }
    if (playerName !== null && playerName.trim().length > 0) {
      return Object.freeze({
        text: text.replace(settings.UserPlaceholderPattern, () => playerName),
        hadUnresolved: false,
      });
    }
    return Object.freeze({
      text,
      hadUnresolved: settings.UserPlaceholderPattern.test(text),
    });
  }

  /**
   * @param {string} rawJsonText
   * @param {{titleOverride?: string | null, playerNameOverride?: string | null, withHistory?: boolean}} [options]
   * @returns {Readonly<{title: string, shortDescription: string, longDescription: string, about: string, notes: string, deterministicPremise: string, player: Readonly<{name: string, slug: string, description: string, avatarToken: string}> | null, cast: readonly Readonly<{name: string, slug: string, description: string, tier: string, present: boolean, avatarToken: string}>[], openingBeats: readonly Readonly<{speakerName: string, positionTag: string, text: string}>[], historyTurns: readonly Readonly<{role: string, createdAt: string | null, beats: readonly Readonly<{speakerName: string, positionTag: string, text: string}>[]}>[], warnings: readonly string[]}>}
   * @throws {TypeError | Error}
   */
  static parse(rawJsonText, options = {}) {
    const settings = ZetaPlotReader.Settings;
    const messages = settings.Messages;
    if (!ZetaPlotReader.#isRecord(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const titleOverride = ZetaPlotReader.#validateOverrideString(options.titleOverride, settings.TitleOverrideField);
    const playerNameOverride = ZetaPlotReader.#validateOverrideString(options.playerNameOverride, settings.PlayerNameOverrideField);
    const withHistory = options.withHistory === undefined ? false : options.withHistory;
    if (typeof withHistory !== 'boolean') {
      throw new TypeError(messages.WithHistoryMustBeBoolean);
    }
    if (typeof rawJsonText !== 'string') {
      throw new TypeError(messages.RawJsonMustBeString);
    }
    if (rawJsonText.trim().length === 0) {
      throw new Error(messages.RawJsonEmpty);
    }
    let parsed;
    try {
      parsed = JSON.parse(rawJsonText);
    } catch (error) {
      throw new Error(`${messages.InvalidJsonPrefix}${error.message}`, { cause: error });
    }
    if (!ZetaPlotReader.#isRecord(parsed)) {
      throw new Error(messages.RootMustBeObject);
    }
    if (parsed.format !== settings.ExpectedFormat) {
      throw new Error(`${messages.InvalidFormatPrefix}${settings.ExpectedFormat}${messages.ClosingQuotePeriod}`);
    }
    if (parsed.version !== settings.ExpectedVersion) {
      throw new Error(`${messages.InvalidVersionPrefix}${settings.ExpectedVersion}${messages.Period}`);
    }
    if (!ZetaPlotReader.#isRecord(parsed.plot)) {
      throw new Error(messages.PlotMustBeObject);
    }
    const plot = parsed.plot;
    if (!ZetaPlotReader.#isNonEmptyString(plot.name)) {
      throw new Error(messages.PlotNameRequired);
    }
    if (!Array.isArray(plot.characters)) {
      throw new Error(messages.PlotCharactersRequired);
    }
    if (plot.opening !== undefined && plot.opening !== null && !Array.isArray(plot.opening)) {
      throw new Error(messages.PlotOpeningInvalid);
    }
    const rawOpening = Array.isArray(plot.opening) ? plot.opening : [];

    const warnings = [];
    const placeholderTracker = { hadUnresolved: false };
    const usedSlugs = new Set();
    const seenLowerNames = new Set();
    const seenNormalisedNames = new Set();

    let playerSource = null;
    if (
      ZetaPlotReader.#isRecord(parsed.profile)
      && (ZetaPlotReader.#isNonEmptyString(parsed.profile.name) || ZetaPlotReader.#isNonEmptyString(parsed.profile.description))
    ) {
      playerSource = parsed.profile;
    } else if (Array.isArray(plot.chatProfiles)) {
      for (const entry of plot.chatProfiles) {
        if (
          ZetaPlotReader.#isRecord(entry)
          && (ZetaPlotReader.#isNonEmptyString(entry.name) || ZetaPlotReader.#isNonEmptyString(entry.description))
        ) {
          playerSource = entry;
          break;
        }
      }
    }

    const rawPlayerDescription = playerSource !== null && typeof playerSource.description === 'string'
      ? playerSource.description
      : settings.EmptyString;
    const stripResult = ZetaPlotReader.stripSystemInstructions(rawPlayerDescription);
    for (const strippedBlock of stripResult.stripped) {
      warnings.push(`${messages.StrippedSystemInstructionPrefix}${strippedBlock}`);
    }
    const cleanedPlayerDescription = stripResult.text;

    let candidatePlayerName = null;
    if (playerNameOverride !== null) {
      candidatePlayerName = playerNameOverride;
    } else if (playerSource !== null && typeof playerSource.name === 'string') {
      const trimmedProfileName = playerSource.name.trim();
      const withoutPlaceholder = trimmedProfileName
        .replace(settings.UserPlaceholderPattern, settings.EmptyString)
        .trim();
      if (trimmedProfileName.length > 0 && withoutPlaceholder.length > 0) {
        candidatePlayerName = trimmedProfileName;
      }
    }

    let player = null;
    if (candidatePlayerName === null) {
      if (cleanedPlayerDescription.length > 0) {
        warnings.push(messages.SkippedPlayerMissingName);
      }
    } else {
      let playerName = ZetaPlotReader.clampText(candidatePlayerName, settings.MaxNameLength);
      playerName = ZetaPlotReader.#guardNarratorName(
        playerName,
        settings.PlayerDisambiguationSuffix,
        warnings,
        settings.PlayerLabel,
      );
      seenLowerNames.add(playerName.toLowerCase());
      seenNormalisedNames.add(ScribeText.normaliseName(playerName));
      const playerSlug = ZetaPlotReader.#allocateSlug(playerName, usedSlugs, settings.PlayerDisambiguationSuffix);
      const playerDescription = ZetaPlotReader.#substituteText(
        cleanedPlayerDescription,
        playerName,
        placeholderTracker,
      ).trim();
      player = Object.freeze({
        name: playerName,
        slug: playerSlug,
        description: playerDescription,
        avatarToken: settings.AvatarTokens[0],
      });
    }

    const playerNameForSub = player !== null ? player.name : null;
    const rawTitle = titleOverride !== null ? titleOverride : plot.name.trim();
    const title = ZetaPlotReader.clampText(
      ZetaPlotReader.#substituteText(rawTitle, playerNameForSub, placeholderTracker),
      settings.MaxTitleLength,
    );
    if (title.length === 0) {
      throw new Error(messages.TitleEmptyAfterSubstitution);
    }

    const shortDescription = ZetaPlotReader.#readOptionalText(plot.shortDescription, playerNameForSub, placeholderTracker);
    const longDescription = ZetaPlotReader.#readOptionalText(plot.longDescription, playerNameForSub, placeholderTracker);
    const about = ZetaPlotReader.#readOptionalText(plot.about, playerNameForSub, placeholderTracker);
    const notes = ZetaPlotReader.#readOptionalText(parsed.notes, playerNameForSub, placeholderTracker);

    const premiseParts = [shortDescription, longDescription, about].filter((part) => part.length > 0);
    if (notes.length > 0) {
      premiseParts.push(`${settings.StoryNotesHeader}${notes}`);
    }
    const deterministicPremise = premiseParts.join(settings.DoubleNewline);

    if (ZetaPlotReader.#isNonEmptyString(plot.creatorComment)) {
      warnings.push(messages.CreatorCommentExcluded);
    }

    if (Array.isArray(plot.lore) && plot.lore.length > 0) {
      const lorePackNames = plot.lore.map((entry) => (
        ZetaPlotReader.#isRecord(entry) && ZetaPlotReader.#isNonEmptyString(entry.name)
          ? entry.name.trim()
          : settings.UnnamedLorePack
      ));
      warnings.push(`${messages.LorePacksSkippedPrefix}${lorePackNames.join(settings.ListSeparator)}`);
    }

    const cast = [];
    const avatarOffset = player !== null ? 1 : 0;
    for (let index = 0; index < plot.characters.length; index += 1) {
      const rawCharacter = plot.characters[index];
      if (!ZetaPlotReader.#isRecord(rawCharacter)) {
        throw new TypeError(`${messages.CharacterMustBeObjectPrefix}${index}${messages.CharacterMustBeObjectSuffix}`);
      }
      if (typeof rawCharacter.name !== 'string') {
        throw new TypeError(`${messages.CharacterMustBeObjectPrefix}${index}${messages.CharacterNameMustBeStringSuffix}`);
      }
      const substitutedCharacterName = ZetaPlotReader.#substituteText(
        rawCharacter.name.trim(),
        playerNameForSub,
        placeholderTracker,
      ).trim();
      if (substitutedCharacterName.length === 0) {
        throw new Error(`${messages.CharacterMustBeObjectPrefix}${index}${messages.CharacterNameEmptySuffix}`);
      }
      let characterName = ZetaPlotReader.clampText(substitutedCharacterName, settings.MaxNameLength);
      if (characterName.length === 0) {
        throw new Error(`${messages.CharacterMustBeObjectPrefix}${index}${messages.CharacterNameEmptySuffix}`);
      }
      characterName = ZetaPlotReader.#guardNarratorName(
        characterName,
        settings.CastDisambiguationSuffix,
        warnings,
        settings.CastLabel,
      );

      const baseCandidateName = characterName;
      let duplicateNumber = settings.MinDuplicateSuffix;
      while (
        seenLowerNames.has(characterName.toLowerCase())
        || seenNormalisedNames.has(ScribeText.normaliseName(characterName))
      ) {
        characterName = ZetaPlotReader.#appendSuffixWithinLimit(
          baseCandidateName,
          `${settings.Space}${duplicateNumber}`,
          settings.MaxNameLength,
        );
        duplicateNumber += 1;
      }
      if (characterName !== baseCandidateName) {
        warnings.push(
          `${messages.RenamedCharacterPrefix}${baseCandidateName}${messages.NarratorDisambiguatedArrow}${characterName}${messages.ClosingQuotePeriod}`,
        );
      }
      seenLowerNames.add(characterName.toLowerCase());
      seenNormalisedNames.add(ScribeText.normaliseName(characterName));

      const characterSlug = ZetaPlotReader.#allocateSlug(
        characterName,
        usedSlugs,
        settings.CastDisambiguationSuffix,
      );
      const characterDescription = ZetaPlotReader.#readOptionalText(
        rawCharacter.description,
        playerNameForSub,
        placeholderTracker,
      );
      const avatarToken = settings.AvatarTokens[(index + avatarOffset) % settings.AvatarTokens.length];
      cast.push(Object.freeze({
        name: characterName,
        slug: characterSlug,
        description: characterDescription,
        tier: CharacterTier.Main,
        present: true,
        avatarToken,
      }));
    }

    const openingBeats = [];
    const historyTurns = [];

    if (!withHistory) {
      for (const entry of rawOpening) {
        if (!ZetaPlotReader.#isRecord(entry) || typeof entry.text !== 'string') {
          continue;
        }
        const beatText = ZetaPlotReader.#substituteText(entry.text, playerNameForSub, placeholderTracker).trim();
        if (beatText.length === 0) {
          continue;
        }
        const speakerName = ZetaPlotReader.#readOptionalText(entry.speaker, playerNameForSub, placeholderTracker);
        openingBeats.push(Object.freeze({
          speakerName,
          positionTag: settings.EmptyString,
          text: beatText,
        }));
      }
      if (openingBeats.length === 0) {
        warnings.push(messages.NoOpeningBeats);
      }
    } else {
      if (!ZetaPlotReader.#isRecord(parsed.chat) || !Array.isArray(parsed.chat.messages) || parsed.chat.messages.length === 0) {
        throw new Error(messages.ChatRequiredForHistory);
      }
      if (parsed.chat.completeHistory !== true) {
        warnings.push(messages.IncompleteChatHistory);
      }
      for (let messageIndex = 0; messageIndex < parsed.chat.messages.length; messageIndex += 1) {
        const message = parsed.chat.messages[messageIndex];
        if (!ZetaPlotReader.#isRecord(message)) {
          throw new TypeError(`${messages.ChatMessageMustBeObjectPrefix}${messageIndex}${messages.CharacterMustBeObjectSuffix}`);
        }
        const rawContents = Array.isArray(message.contents) ? message.contents : [];
        const mergedBeats = [];
        for (const contentEntry of rawContents) {
          if (!ZetaPlotReader.#isRecord(contentEntry)) {
            continue;
          }
          if (contentEntry.type !== undefined && contentEntry.type !== null) {
            if (typeof contentEntry.type !== 'string' || contentEntry.type.trim().toUpperCase() !== settings.ContentTypeText) {
              continue;
            }
          }
          if (typeof contentEntry.text !== 'string') {
            continue;
          }
          const positionTag = typeof contentEntry.position === 'string'
            ? contentEntry.position.trim().toUpperCase()
            : settings.EmptyString;
          const speakerName = ZetaPlotReader.#readOptionalText(
            contentEntry.speakerName,
            playerNameForSub,
            placeholderTracker,
          );
          const previousBeat = mergedBeats.at(-1) ?? null;
          if (
            previousBeat !== null
            && previousBeat.positionTag === positionTag
            && previousBeat.speakerName === speakerName
          ) {
            const needsSeparator = previousBeat.text.length > 0
              && !previousBeat.text.endsWith(settings.Newline)
              && !contentEntry.text.startsWith(settings.Newline);
            previousBeat.text = needsSeparator
              ? `${previousBeat.text}${settings.Newline}${contentEntry.text}`
              : `${previousBeat.text}${contentEntry.text}`;
          } else {
            mergedBeats.push({
              positionTag,
              speakerName,
              text: contentEntry.text,
            });
          }
        }
        const cleanedBeats = [];
        for (const beat of mergedBeats) {
          const beatText = ZetaPlotReader.#substituteText(beat.text, playerNameForSub, placeholderTracker).trim();
          if (beatText.length > 0) {
            cleanedBeats.push(Object.freeze({
              speakerName: beat.speakerName,
              positionTag: beat.positionTag,
              text: beatText,
            }));
          }
        }
        if (cleanedBeats.length === 0) {
          continue;
        }
        const senderType = ZetaPlotReader.#isRecord(message.sender) && typeof message.sender.type === 'string'
          ? message.sender.type.trim().toUpperCase()
          : settings.EmptyString;
        const role = senderType === settings.UserSenderType ? TurnRole.User : TurnRole.Assistant;
        const createdAt = typeof message.messageTime === 'string' && !Number.isNaN(Date.parse(message.messageTime))
          ? new Date(message.messageTime).toISOString()
          : null;
        historyTurns.push(Object.freeze({
          role,
          createdAt,
          beats: Object.freeze(cleanedBeats),
        }));
      }
      if (historyTurns.length === 0) {
        throw new Error(messages.NoHistoryTurnsRemaining);
      }
    }

    if (player === null && placeholderTracker.hadUnresolved) {
      warnings.push(messages.UnresolvedUserPlaceholder);
    }

    return Object.freeze({
      title,
      shortDescription,
      longDescription,
      about,
      notes,
      deterministicPremise,
      player,
      cast: Object.freeze(cast),
      openingBeats: Object.freeze(openingBeats),
      historyTurns: Object.freeze(historyTurns),
      warnings: Object.freeze(warnings),
    });
  }

  static {
    Object.freeze(this);
  }
}
