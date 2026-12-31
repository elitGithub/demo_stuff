import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../scribe/ScribeReplay.mjs';
import { ScribeText } from '../scribe/ScribeText.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { GlossaryMatcher } from './GlossaryMatcher.mjs';
import { RequestBudget } from './RequestBudget.mjs';
import { WorldStateSlice } from './WorldStateSlice.mjs';

export class StorySlice {
  static Settings = Object.freeze({
    OpenTag: '<story_state>',
    CloseTag: '</story_state>',
    LocationPrefix: 'Location: ',
    TimeDayPrefix: 'Time: Day ',
    TimeFlashbackPrefix: 'Time: Flashback (',
    TimeFlashbackSuffix: ')',
    BusyPrefix: 'Busy: ',
    SettingPrefix: 'Setting: ',
    SceneFactsHeading: 'Scene facts:',
    DayOfWeekOpen: ' (',
    DayOfWeekClose: ')',
    PresentPrefix: 'Present: ',
    RemotePrefix: 'Remote: ',
    SituationPrefix: 'Situation: ',
    ItemsPrefix: ' | Items: ',
    ItemsHeading: 'Items:',
    RelationsHeading: 'Relations:',
    StructuredRelationsHeading: 'Relationships:',
    PactsHeading: 'Pacts & Oaths:',
    OpenThreadsHeading: 'Open threads:',
    KnownFactsHeading: 'Known facts:',
    BulletPrefix: '- ',
    ArrowSeparator: ' -> ',
    SemicolonSeparator: '; ',
    PipeSeparator: ' | ',
    CommaSeparator: ', ',
    ColonSeparator: ': ',
    OriginallyPrefix: ' (originally ',
    OriginallySuffix: ')',
    LineSeparator: '\n',
    EmptyText: '',
    Zero: 0,
    StringType: 'string',
    BooleanType: 'boolean',
    BelongingCategory: 'belonging',
    AllowedBuildOptionKeys: Object.freeze([
      'state',
      'viewer',
      'scene',
      'presentSubjectIds',
      'remoteSubjectIds',
      'namedText',
      'playerName',
      'budget',
      'usedTokens',
      'turnsById',
      'worldStateSelection',
      'suppressLegacyBelongingRelation',
      'includeWorldStateIds',
      'capFactsPerCategory',
    ]),
    OptionsSymbolsError: 'StorySlice options must not have symbol keys.',
    UnknownOptionKeyPrefix: 'Unsupported StorySlice option key: ',
    SuppressLegacyBooleanError: 'suppressLegacyBelongingRelation must be a boolean.',
    IncludeWorldStateIdsBooleanError: 'includeWorldStateIds must be a boolean.',
    CapFactsBooleanError: 'capFactsPerCategory must be a boolean.',
    UncappedCategories: Object.freeze(new Set([
      'kind',
      'age',
      'eyes',
      'hair',
      'build',
      'skin',
      'status',
      'location',
      'role',
      'aka',
      'title',
      'appearance',
      'rule',
      'belonging',
    ])),
    CategoryFactCaps: Object.freeze({
      condition: 4,
      trait: 5,
      ability: 5,
      feature: 5,
      background: 5,
    }),
    DefaultListFactCap: 4,
    KeywordMinTokenLength: 4,
    KeywordStopWords: Object.freeze(new Set([
      'this',
      'that',
      'these',
      'those',
      'with',
      'without',
      'from',
      'they',
      'them',
      'their',
      'there',
      'where',
      'when',
      'what',
      'which',
      'have',
      'been',
      'were',
      'will',
      'would',
      'could',
      'should',
      'does',
      'done',
      'into',
      'onto',
      'over',
      'under',
      'about',
      'after',
      'before',
      'through',
      'while',
      'against',
      'across',
      'behind',
      'between',
      'within',
      'inside',
      'outside',
      'toward',
      'towards',
      'until',
      'upon',
      'still',
      'just',
      'only',
      'also',
      'very',
      'more',
      'most',
      'some',
      'such',
      'than',
      'then',
      'each',
      'both',
      'every',
      'other',
      'another',
      'always',
      'never',
      'your',
      'ours',
      'hers',
      'himself',
      'herself',
      'itself',
      'around',
      'down',
      'back',
      'here',
      'even',
    ])),
    DayOfWeekTypeError: 'scene.dayOfWeek must be null or a string.',
    FlashbackEraLabelTypeError: 'scene.flashbackEraLabel must be null or a string.',
    BusyLevelTypeError: 'scene.busyLevel must be null or a string.',
    SettingTypeError: 'scene.setting must be null or a string.',
    FactsArrayError: 'scene.facts must be an array.',
    FactEntryError: 'Each scene.facts entry must be a plain object with string key and text.',
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {object} state
   * @param {{omniscient: boolean, subjectId: string | null}} viewer
   * @param {object} fact
   * @returns {boolean}
   */
  static #isFactVisible(state, viewer, fact) {
    if (viewer.omniscient) {
      return !fact.hidden;
    }
    return ScribeKnowledge.knows(state, viewer.subjectId, fact);
  }

  /**
   * @param {object} turn
   * @param {string} characterId
   * @returns {boolean}
   */
  static #turnWitnessedBy(turn, characterId) {
    if (Array.isArray(turn.witnessIds) && turn.witnessIds.includes(characterId)) {
      return true;
    }
    return (
      Array.isArray(turn.beats) &&
      turn.beats.some(
        (beat) =>
          beat !== null &&
          typeof beat === 'object' &&
          Array.isArray(beat.witnessIds) &&
          beat.witnessIds.includes(characterId),
      )
    );
  }

  /**
   * @param {string} text
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static #tokenizePhrase(text) {
    return ScribeText.words(
      ScribeText.normaliseName(text.replace(ScribeText.Settings.StrippedMarks, ScribeText.Settings.Space)),
    );
  }

  /**
   * @param {string} label
   * @param {ReadonlyArray<object>} facts
   * @param {ReadonlyMap<object, string>} formattedTexts
   * @returns {string}
   */
  static #formatSubjectLine(label, facts, formattedTexts) {
    const settings = StorySlice.Settings;
    const attributeParts = [];
    const itemParts = [];
    for (const fact of facts) {
      const valueText = formattedTexts.get(fact);
      if (fact.category === settings.BelongingCategory) {
        itemParts.push(valueText);
      } else {
        attributeParts.push(`${fact.category}${settings.ColonSeparator}${valueText}`);
      }
    }
    const prefix = `${settings.BulletPrefix}${label}${settings.ColonSeparator}`;
    if (attributeParts.length === 0) {
      const itemsLabel = settings.ItemsPrefix.slice(settings.PipeSeparator.length);
      return `${prefix}${itemsLabel}${itemParts.join(settings.CommaSeparator)}`;
    }
    const attributesJoined = attributeParts.join(settings.SemicolonSeparator);
    if (itemParts.length === 0) {
      return `${prefix}${attributesJoined}`;
    }
    return `${prefix}${attributesJoined}${settings.ItemsPrefix}${itemParts.join(settings.CommaSeparator)}`;
  }

  /**
   * @param {ReadonlyArray<string>} lines
   * @returns {string}
   */
  static #wrapLines(lines) {
    const settings = StorySlice.Settings;
    if (lines.length === 0) {
      return settings.EmptyText;
    }
    return `${settings.OpenTag}${settings.LineSeparator}${lines.join(settings.LineSeparator)}${settings.LineSeparator}${settings.CloseTag}`;
  }

  /**
   * @param {{subjects: ReadonlyArray<object>, factsBySubject: ReadonlyMap<string, ReadonlyArray<object>>, formattedTexts: ReadonlyMap<object, string>, budget: {fits: (usedTokens: number, text: string) => boolean}, usedTokens: number, acceptedLines: string[], heading?: string | null}} options
   * @returns {boolean}
   * @throws {TypeError | RangeError | Error}
   */
  static #appendSubjectLines({
    subjects,
    factsBySubject,
    formattedTexts,
    budget,
    usedTokens,
    acceptedLines,
    heading = null,
  }) {
    let headingEmitted = heading === null;
    for (const subject of subjects) {
      const subjectFacts = factsBySubject.get(subject.id);
      if (subjectFacts === undefined || subjectFacts.length === 0) {
        continue;
      }
      const pendingHeading = headingEmitted ? [] : [heading];
      const fullLine = StorySlice.#formatSubjectLine(subject.label, subjectFacts, formattedTexts);
      if (budget.fits(usedTokens, StorySlice.#wrapLines([...acceptedLines, ...pendingHeading, fullLine]))) {
        if (!headingEmitted) {
          acceptedLines.push(heading);
          headingEmitted = true;
        }
        acceptedLines.push(fullLine);
        continue;
      }

      const chosenFacts = [];
      for (const fact of subjectFacts) {
        const nextChosen = [...chosenFacts, fact];
        const candidateLine = StorySlice.#formatSubjectLine(subject.label, nextChosen, formattedTexts);
        if (!budget.fits(usedTokens, StorySlice.#wrapLines([...acceptedLines, ...pendingHeading, candidateLine]))) {
          break;
        }
        chosenFacts.push(fact);
      }
      if (chosenFacts.length > 0) {
        if (!headingEmitted) {
          acceptedLines.push(heading);
        }
        acceptedLines.push(StorySlice.#formatSubjectLine(subject.label, chosenFacts, formattedTexts));
      }
      return true;
    }
    return false;
  }

  /**
   * @param {{heading: string, lines: ReadonlyArray<string>, budget: {fits: (usedTokens: number, text: string) => boolean}, usedTokens: number, acceptedLines: string[]}} options
   * @returns {boolean}
   * @throws {TypeError | RangeError | Error}
   */
  static #appendHeadedLines({ heading, lines, budget, usedTokens, acceptedLines }) {
    if (lines.length === 0) {
      return false;
    }
    for (let index = 0; index < lines.length; index += 1) {
      const pending = index === 0 ? [heading, lines[index]] : [lines[index]];
      if (!budget.fits(usedTokens, StorySlice.#wrapLines([...acceptedLines, ...pending]))) {
        return true;
      }
      acceptedLines.push(...pending);
    }
    return false;
  }

  /**
   * @param {object | null | undefined} state
   * @param {object} fact
   * @returns {boolean}
   */
  static isRulingFact(state, fact) {
    return (
      fact.pinned === true ||
      fact.made === true ||
      fact.origin === ScribeLogCore.Origin.Operator ||
      fact.origin === ScribeLogCore.Origin.Notes ||
      (state?.editOrigins !== undefined && Object.hasOwn(state.editOrigins, fact.id)) ||
      (state?.decidedFacts !== undefined && Object.hasOwn(state.decidedFacts, fact.id))
    );
  }

  /**
   * @param {unknown} text
   * @param {ReadonlySet<string> | null | undefined} tokenSet
   * @returns {boolean}
   * @throws {TypeError}
   */
  static hasKeywordOverlap(text, tokenSet) {
    const settings = StorySlice.Settings;
    if (typeof text !== settings.StringType || !(tokenSet instanceof Set) || tokenSet.size === settings.Zero) {
      return false;
    }
    for (const token of StorySlice.#tokenizePhrase(text)) {
      if (
        token.length >= settings.KeywordMinTokenLength &&
        !settings.KeywordStopWords.has(token) &&
        tokenSet.has(token)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * @param {{state: object, viewer: {omniscient: boolean, subjectId: string | null, characterId?: string | null}, scene: {location: string, day: number, dayOfWeek?: string | null, timeLabel: string, sceneType: string, busyLevel?: string | null, setting?: string | null, facts?: ReadonlyArray<{key: string, text: string}>, situation: string, flashbackEraLabel?: string | null} | null, presentSubjectIds?: ReadonlyArray<string>, remoteSubjectIds?: ReadonlyArray<string>, namedText?: string, playerName?: string | null, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number, turnsById?: ReadonlyMap<string, object> | Record<string, object> | null, worldStateSelection?: {items: ReadonlyArray<object>, relationships: ReadonlyArray<object>, pacts: ReadonlyArray<object>} | null, suppressLegacyBelongingRelation?: boolean, includeWorldStateIds?: boolean, capFactsPerCategory?: boolean}} [options]
   * @returns {Readonly<{text: string, tokens: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  static build(options = {}) {
    if (!StorySlice.#isPlainObject(options)) {
      throw new TypeError('StorySlice options must be a plain object.');
    }

    const settings = StorySlice.Settings;
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(settings.OptionsSymbolsError);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedBuildOptionKeys.includes(optionKey)) {
        throw new TypeError(`${settings.UnknownOptionKeyPrefix}${optionKey}`);
      }
    }

    const {
      state,
      viewer,
      scene,
      presentSubjectIds = [],
      remoteSubjectIds = [],
      namedText = settings.EmptyText,
      playerName = null,
      budget,
      usedTokens = 0,
      turnsById = null,
      worldStateSelection = null,
      suppressLegacyBelongingRelation = false,
      includeWorldStateIds = false,
      capFactsPerCategory = true,
    } = options;

    if (typeof suppressLegacyBelongingRelation !== settings.BooleanType) {
      throw new TypeError(settings.SuppressLegacyBooleanError);
    }
    if (typeof includeWorldStateIds !== settings.BooleanType) {
      throw new TypeError(settings.IncludeWorldStateIdsBooleanError);
    }
    if (typeof capFactsPerCategory !== settings.BooleanType) {
      throw new TypeError(settings.CapFactsBooleanError);
    }
    const structuredFormatted = worldStateSelection === null
      ? null
      : WorldStateSlice.formatForPrompt(worldStateSelection, {
          includeIds: includeWorldStateIds,
          includeHiddenTag: true,
        });

    if (
      !StorySlice.#isPlainObject(state) ||
      !Array.isArray(state.subjects) ||
      !Array.isArray(state.facts) ||
      !Array.isArray(state.threads) ||
      !Array.isArray(state.scenes)
    ) {
      throw new TypeError('state must be a plain object with subjects, facts, threads, and scenes arrays.');
    }
    if (!StorySlice.#isPlainObject(viewer)) {
      throw new TypeError('viewer must be a plain object.');
    }
    if (typeof viewer.omniscient !== 'boolean') {
      throw new TypeError('viewer.omniscient must be a boolean.');
    }
    let trimmedSubjectId = null;
    if (viewer.subjectId !== null) {
      if (typeof viewer.subjectId !== 'string') {
        throw new TypeError('viewer.subjectId must be null or a non-empty string.');
      }
      trimmedSubjectId = viewer.subjectId.trim();
      if (trimmedSubjectId.length === 0) {
        throw new RangeError('viewer.subjectId must be null or a non-empty string.');
      }
    }
    let trimmedCharacterId = null;
    if (viewer.characterId !== undefined && viewer.characterId !== null) {
      if (typeof viewer.characterId !== 'string') {
        throw new TypeError('viewer.characterId must be undefined, null, or a non-empty string.');
      }
      trimmedCharacterId = viewer.characterId.trim();
      if (trimmedCharacterId.length === 0) {
        throw new RangeError('viewer.characterId must be undefined, null, or a non-empty string.');
      }
    }
    if (scene !== null) {
      if (!StorySlice.#isPlainObject(scene)) {
        throw new TypeError('scene must be a plain object.');
      }
      if (typeof scene.location !== 'string') {
        throw new TypeError('scene.location must be a string.');
      }
      if (typeof scene.day !== 'number') {
        throw new TypeError('scene.day must be a positive integer.');
      }
      if (!Number.isInteger(scene.day) || scene.day < 1) {
        throw new RangeError('scene.day must be a positive integer.');
      }
      if (typeof scene.timeLabel !== 'string') {
        throw new TypeError('scene.timeLabel must be a string.');
      }
      SceneType.label(scene.sceneType);
      if (typeof scene.situation !== 'string') {
        throw new TypeError('scene.situation must be a string.');
      }
      if (scene.dayOfWeek !== undefined && scene.dayOfWeek !== null && typeof scene.dayOfWeek !== settings.StringType) {
        throw new TypeError(settings.DayOfWeekTypeError);
      }
      if (
        scene.flashbackEraLabel !== undefined &&
        scene.flashbackEraLabel !== null &&
        typeof scene.flashbackEraLabel !== settings.StringType
      ) {
        throw new TypeError(settings.FlashbackEraLabelTypeError);
      }
      if (scene.busyLevel !== undefined && scene.busyLevel !== null) {
        if (typeof scene.busyLevel !== settings.StringType) {
          throw new TypeError(settings.BusyLevelTypeError);
        }
        BusyLevel.label(scene.busyLevel);
      }
      if (scene.setting !== undefined && scene.setting !== null) {
        if (typeof scene.setting !== settings.StringType) {
          throw new TypeError(settings.SettingTypeError);
        }
        SceneSetting.label(scene.setting);
      }
      if (scene.facts !== undefined) {
        if (!Array.isArray(scene.facts)) {
          throw new TypeError(settings.FactsArrayError);
        }
        for (const factEntry of scene.facts) {
          if (
            !StorySlice.#isPlainObject(factEntry) ||
            typeof factEntry.key !== settings.StringType ||
            typeof factEntry.text !== settings.StringType
          ) {
            throw new TypeError(settings.FactEntryError);
          }
        }
      }
    }
    if (!Array.isArray(presentSubjectIds) || presentSubjectIds.some((subjectId) => typeof subjectId !== 'string')) {
      throw new TypeError('presentSubjectIds must be an array of strings.');
    }
    if (!Array.isArray(remoteSubjectIds) || remoteSubjectIds.some((subjectId) => typeof subjectId !== 'string')) {
      throw new TypeError('remoteSubjectIds must be an array of strings.');
    }
    if (typeof namedText !== 'string') {
      throw new TypeError('namedText must be a string.');
    }
    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError('playerName must be null or a string.');
    }
    RequestBudget.validateUsage(budget, usedTokens);
    let turnsMap = null;
    if (turnsById !== null) {
      if (turnsById instanceof Map) {
        turnsMap = turnsById;
      } else if (StorySlice.#isPlainObject(turnsById)) {
        turnsMap = new Map(Object.entries(turnsById));
      } else {
        throw new TypeError('turnsById must be null, a Map, or a plain object.');
      }
    }

    const effectiveViewer = { omniscient: viewer.omniscient, subjectId: trimmedSubjectId };
    const viewerSurvivor = trimmedSubjectId === null ? null : ScribeKnowledge.survivor(state, trimmedSubjectId);

    const survivingSubjects = [];
    const survivingById = new Map();
    const mergedLabelsBySurvivor = new Map();
    for (const subject of state.subjects) {
      if (subject.mergedInto === null) {
        survivingSubjects.push(subject);
        survivingById.set(subject.id, subject);
      } else {
        const survivorId = ScribeKnowledge.survivor(state, subject.mergedInto);
        const bucket = mergedLabelsBySurvivor.get(survivorId);
        const mergedEntries = [subject.label, subject.name];
        if (bucket === undefined) {
          mergedLabelsBySurvivor.set(survivorId, mergedEntries);
        } else {
          bucket.push(...mergedEntries);
        }
      }
    }

    const presentSurvivors = [];
    const presentSet = new Set();
    for (const rawId of presentSubjectIds) {
      const candidateId = rawId.trim();
      if (candidateId.length === 0) {
        continue;
      }
      const survivorId = ScribeKnowledge.survivor(state, candidateId);
      const subject = survivingById.get(survivorId);
      if (subject !== undefined && !presentSet.has(survivorId)) {
        presentSet.add(survivorId);
        presentSurvivors.push(subject);
      }
    }

    const remoteSurvivors = [];
    const remoteSet = new Set();
    for (const rawId of remoteSubjectIds) {
      const candidateId = rawId.trim();
      if (candidateId.length === 0) {
        continue;
      }
      const survivorId = ScribeKnowledge.survivor(state, candidateId);
      const subject = survivingById.get(survivorId);
      if (subject !== undefined && !presentSet.has(survivorId) && !remoteSet.has(survivorId)) {
        remoteSet.add(survivorId);
        remoteSurvivors.push(subject);
      }
    }

    const section1Lines = [];
    let sceneFactLines = [];
    if (scene !== null) {
      const trimmedSituation = scene.situation.trim();
      const trimmedFlashbackEra = typeof scene.flashbackEraLabel === settings.StringType
        ? scene.flashbackEraLabel.trim()
        : settings.EmptyText;
      let timeSegment;
      if (trimmedFlashbackEra.length > settings.Zero) {
        timeSegment = `${settings.TimeFlashbackPrefix}${trimmedFlashbackEra}${settings.TimeFlashbackSuffix}`;
      } else {
        const trimmedTimeLabel = scene.timeLabel.trim();
        const trimmedDayOfWeek = typeof scene.dayOfWeek === settings.StringType
          ? scene.dayOfWeek.trim()
          : settings.EmptyText;
        const dayDisplay = trimmedDayOfWeek.length > settings.Zero
          ? `${scene.day}${settings.DayOfWeekOpen}${trimmedDayOfWeek}${settings.DayOfWeekClose}`
          : `${scene.day}`;
        timeSegment = `${settings.TimeDayPrefix}${dayDisplay}${trimmedTimeLabel.length > settings.Zero ? `${settings.CommaSeparator}${trimmedTimeLabel}` : settings.EmptyText}`;
      }
      section1Lines.push(
        `${settings.LocationPrefix}${scene.location.trim()}${settings.PipeSeparator}${timeSegment}${settings.PipeSeparator}${scene.sceneType}`,
      );
      const environmentParts = [];
      if (scene.busyLevel !== undefined && scene.busyLevel !== null) {
        environmentParts.push(`${settings.BusyPrefix}${BusyLevel.label(scene.busyLevel)}`);
      }
      if (scene.setting !== undefined && scene.setting !== null) {
        environmentParts.push(`${settings.SettingPrefix}${SceneSetting.label(scene.setting)}`);
      }
      if (environmentParts.length > settings.Zero) {
        section1Lines.push(environmentParts.join(settings.PipeSeparator));
      }
      if (Array.isArray(scene.facts)) {
        sceneFactLines = scene.facts
          .filter((fact) => fact.key.trim().length > settings.Zero && fact.text.trim().length > settings.Zero)
          .map((fact) => `${settings.BulletPrefix}${fact.key.trim()}${settings.ColonSeparator}${fact.text.trim()}`);
      }
      if (presentSurvivors.length > 0) {
        section1Lines.push(
          `${settings.PresentPrefix}${presentSurvivors.map((subject) => subject.label).join(settings.CommaSeparator)}`,
        );
      }
      if (remoteSurvivors.length > 0) {
        section1Lines.push(
          `${settings.RemotePrefix}${remoteSurvivors.map((subject) => subject.label).join(settings.CommaSeparator)}`,
        );
      }
      if (trimmedSituation.length > 0) {
        section1Lines.push(`${settings.SituationPrefix}${trimmedSituation}`);
      }
    }

    const acceptedLines = [];
    for (const headerLine of section1Lines) {
      if (!budget.fits(usedTokens, StorySlice.#wrapLines([...acceptedLines, headerLine]))) {
        const stoppedText = StorySlice.#wrapLines(acceptedLines);
        return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
      }
      acceptedLines.push(headerLine);
    }

    if (
      StorySlice.#appendHeadedLines({
        heading: settings.SceneFactsHeading,
        lines: sceneFactLines,
        budget,
        usedTokens,
        acceptedLines,
      })
    ) {
      const stoppedText = StorySlice.#wrapLines(acceptedLines);
      return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
    }

    const activeIndexed = [];
    for (let index = 0; index < state.facts.length; index += 1) {
      const fact = state.facts[index];
      if (
        suppressLegacyBelongingRelation &&
        (fact.category === settings.BelongingCategory || fact.category === ScribeCategory.Settings.RelationCategory)
      ) {
        continue;
      }
      if (fact.status === ScribeReplay.Status.InForce && StorySlice.#isFactVisible(state, effectiveViewer, fact)) {
        const isRuling = StorySlice.isRulingFact(state, fact);
        activeIndexed.push({ fact, isRuling, index });
      }
    }
    activeIndexed.sort((left, right) => {
      const rulingDiff = Number(right.isRuling) - Number(left.isRuling);
      if (rulingDiff !== 0) {
        return rulingDiff;
      }
      const positionDiff = right.fact.position - left.fact.position;
      if (positionDiff !== 0) {
        return positionDiff;
      }
      return left.index - right.index;
    });

    const formattedTexts = new Map();
    const factsBySubject = new Map();
    const activeRelations = [];
    for (const { fact } of activeIndexed) {
      const currentText = CharacterCard.requestValue(ScribeCategory.displayValue(fact));
      let displayText = currentText;
      if (
        ScribeCategory.Settings.Words.Fixed.includes(fact.category) &&
        state.decidedFacts !== undefined
      ) {
        const factSurvivor = ScribeKnowledge.survivor(state, fact.subject);
        const normalizedFact = fact.subject === factSurvivor ? fact : { ...fact, subject: factSurvivor };
        const currentSlot = fact.pinned === true
          ? ScribeReplay.decisionBase(state, normalizedFact)
          : ScribeReplay.decisionField(state, normalizedFact);
        const currentSequence = Object.hasOwn(state.decidedFacts, fact.id)
          ? state.decidedFacts[fact.id]
          : null;
        let earliestCandidate = null;
        let earliestSequence = 0;
        let earliestPriorText = settings.EmptyText;
        for (const candidate of state.facts) {
          if (
            candidate.id === fact.id ||
            candidate.status !== ScribeReplay.Status.Reported ||
            !Object.hasOwn(state.decidedFacts, candidate.id) ||
            candidate.category !== fact.category ||
            ScribeKnowledge.survivor(state, candidate.subject) !== factSurvivor
          ) {
            continue;
          }
          const candidateSequence = state.decidedFacts[candidate.id];
          if (
            currentSequence !== null &&
            (candidateSequence > currentSequence ||
              (candidateSequence === currentSequence && candidate.position >= fact.position))
          ) {
            continue;
          }
          const normalizedCandidate = candidate.subject === factSurvivor
            ? candidate
            : { ...candidate, subject: factSurvivor };
          const candidateSlot = fact.pinned === true
            ? ScribeReplay.decisionBase(state, normalizedCandidate)
            : ScribeReplay.decisionField(state, normalizedCandidate);
          if (candidateSlot !== currentSlot || !StorySlice.#isFactVisible(state, effectiveViewer, candidate)) {
            continue;
          }
          const candidateText = CharacterCard.requestValue(ScribeCategory.displayValue(candidate));
          if (
            earliestCandidate === null ||
            candidateSequence < earliestSequence ||
            (candidateSequence === earliestSequence && candidate.position < earliestCandidate.position)
          ) {
            earliestCandidate = candidate;
            earliestSequence = candidateSequence;
            earliestPriorText = candidateText;
          }
        }
        if (earliestCandidate !== null && !ScribeCategory.same(earliestPriorText, currentText)) {
          displayText = `${currentText}${settings.OriginallyPrefix}${earliestPriorText}${settings.OriginallySuffix}`;
        }
      }
      formattedTexts.set(fact, displayText);

      if (fact.category === ScribeCategory.Settings.RelationCategory) {
        activeRelations.push(fact);
      } else {
        const ownerId = ScribeKnowledge.survivor(state, fact.subject);
        const bucket = factsBySubject.get(ownerId);
        if (bucket === undefined) {
          factsBySubject.set(ownerId, [fact]);
        } else {
          bucket.push(fact);
        }
      }
    }

    if (capFactsPerCategory) {
      const relevanceTokenSet = new Set();
      for (const rawSource of [namedText, scene?.location, scene?.situation]) {
        if (typeof rawSource !== settings.StringType || rawSource.trim().length === settings.Zero) {
          continue;
        }
        for (const token of StorySlice.#tokenizePhrase(rawSource)) {
          if (token.length >= settings.KeywordMinTokenLength && !settings.KeywordStopWords.has(token)) {
            relevanceTokenSet.add(token);
          }
        }
      }
      for (const [ownerId, subjectFacts] of factsBySubject.entries()) {
        const keptFacts = new Set();
        const cappedByCategory = new Map();
        for (const fact of subjectFacts) {
          const normalizedCategory = typeof fact.category === settings.StringType
            ? fact.category.trim().toLowerCase()
            : settings.EmptyText;
          if (StorySlice.isRulingFact(state, fact) || settings.UncappedCategories.has(normalizedCategory)) {
            keptFacts.add(fact);
            continue;
          }
          let categoryBucket = cappedByCategory.get(normalizedCategory);
          if (categoryBucket === undefined) {
            categoryBucket = { matched: [], unmatched: [] };
            cappedByCategory.set(normalizedCategory, categoryBucket);
          }
          if (StorySlice.hasKeywordOverlap(fact.text, relevanceTokenSet)) {
            categoryBucket.matched.push(fact);
          } else {
            categoryBucket.unmatched.push(fact);
          }
        }
        for (const [normalizedCategory, categoryBucket] of cappedByCategory.entries()) {
          const categoryCap = Object.hasOwn(settings.CategoryFactCaps, normalizedCategory)
            ? settings.CategoryFactCaps[normalizedCategory]
            : settings.DefaultListFactCap;
          const prioritized = [...categoryBucket.matched, ...categoryBucket.unmatched];
          for (const fact of prioritized.slice(settings.Zero, categoryCap)) {
            keptFacts.add(fact);
          }
        }
        factsBySubject.set(ownerId, subjectFacts.filter((fact) => keptFacts.has(fact)));
      }
    }

    let renderedViewerInSection2 = false;
    if (!effectiveViewer.omniscient && viewerSurvivor !== null) {
      const viewerSubject = survivingById.get(viewerSurvivor);
      if (viewerSubject !== undefined) {
        const viewerFacts = factsBySubject.get(viewerSurvivor);
        if (viewerFacts !== undefined && viewerFacts.length > 0) {
          renderedViewerInSection2 = true;
          if (
            StorySlice.#appendSubjectLines({
              subjects: [viewerSubject],
              factsBySubject,
              formattedTexts,
              budget,
              usedTokens,
              acceptedLines,
            })
          ) {
            const stoppedText = StorySlice.#wrapLines(acceptedLines);
            return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
          }
        }
      }
    }

    const section3Subjects = [...presentSurvivors, ...remoteSurvivors].filter((subject) => {
      return !(renderedViewerInSection2 && subject.id === viewerSurvivor);
    });
    if (
      StorySlice.#appendSubjectLines({
        subjects: section3Subjects,
        factsBySubject,
        formattedTexts,
        budget,
        usedTokens,
        acceptedLines,
      })
    ) {
      const stoppedText = StorySlice.#wrapLines(acceptedLines);
      return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
    }

    const aliasesBySurvivor = new Map();
    const invisibleAliasesBySurvivor = new Map();
    if (Array.isArray(state.aliases)) {
      for (const aliasEntry of state.aliases) {
        if (
          aliasEntry !== null &&
          typeof aliasEntry === 'object' &&
          typeof aliasEntry.subject === 'string' &&
          typeof aliasEntry.name === 'string'
        ) {
          const survivorId = ScribeKnowledge.survivor(state, aliasEntry.subject);
          let aliasVisible = true;
          if (
            !effectiveViewer.omniscient &&
            trimmedCharacterId !== null &&
            turnsMap !== null &&
            typeof aliasEntry.cite === 'string'
          ) {
            const aliasTurn = turnsMap.get(aliasEntry.cite);
            if (
              aliasTurn !== undefined &&
              aliasTurn !== null &&
              typeof aliasTurn === 'object' &&
              !StorySlice.#turnWitnessedBy(aliasTurn, trimmedCharacterId)
            ) {
              aliasVisible = false;
            }
          }
          if (aliasVisible) {
            const bucket = aliasesBySurvivor.get(survivorId);
            if (bucket === undefined) {
              aliasesBySurvivor.set(survivorId, [aliasEntry.name]);
            } else {
              bucket.push(aliasEntry.name);
            }
          } else {
            const normalizedAlias = ScribeText.normaliseName(aliasEntry.name);
            if (normalizedAlias.length > 0) {
              const hiddenBucket = invisibleAliasesBySurvivor.get(survivorId);
              if (hiddenBucket === undefined) {
                invisibleAliasesBySurvivor.set(survivorId, new Set([normalizedAlias]));
              } else {
                hiddenBucket.add(normalizedAlias);
              }
            }
          }
        }
      }
    }

    const akaFactsBySurvivor = new Map();
    for (const fact of state.facts) {
      if (
        fact.category === ScribeLogCore.Settings.AkaCategory &&
        (ScribeReplay.live(fact) || fact.status === ScribeReplay.Status.Replaced)
      ) {
        const survivorId = ScribeKnowledge.survivor(state, fact.subject);
        const bucket = akaFactsBySurvivor.get(survivorId);
        if (bucket === undefined) {
          akaFactsBySurvivor.set(survivorId, [fact]);
        } else {
          bucket.push(fact);
        }
      }
    }

    const visibleNamesBySubject = new Map();
    for (const subject of survivingSubjects) {
      const names = [];
      const seenRawNames = new Set();
      const nonFactNormalized = new Set();
      const mergedLabels = mergedLabelsBySurvivor.get(subject.id);
      const aliasNames = aliasesBySurvivor.get(subject.id);
      const nonFactList = [
        subject.label,
        subject.name,
        ...(mergedLabels === undefined ? [] : mergedLabels),
        ...(aliasNames === undefined ? [] : aliasNames),
      ];
      for (const rawName of nonFactList) {
        if (typeof rawName === 'string' && rawName.length > 0) {
          if (!seenRawNames.has(rawName)) {
            seenRawNames.add(rawName);
            names.push(rawName);
          }
          const normalized = ScribeText.normaliseName(rawName);
          if (normalized.length > 0) {
            nonFactNormalized.add(normalized);
          }
        }
      }

      const visibleAkaNormalized = new Set();
      const invisibleAkaNormalized = new Set();
      const subjectAkaFacts = akaFactsBySurvivor.get(subject.id);
      if (subjectAkaFacts !== undefined) {
        for (const akaFact of subjectAkaFacts) {
          const visible = StorySlice.#isFactVisible(state, effectiveViewer, akaFact);
          const normalized = typeof akaFact.text === 'string'
            ? ScribeText.normaliseName(akaFact.text)
            : settings.EmptyText;
          if (ScribeReplay.live(akaFact) && visible) {
            if (typeof akaFact.text === 'string' && akaFact.text.length > 0 && !seenRawNames.has(akaFact.text)) {
              seenRawNames.add(akaFact.text);
              names.push(akaFact.text);
            }
            if (normalized.length > 0) {
              visibleAkaNormalized.add(normalized);
            }
          } else if (!visible && normalized.length > 0) {
            invisibleAkaNormalized.add(normalized);
          }
        }
      }

      const invisibleAliasNormalized = invisibleAliasesBySurvivor.get(subject.id);
      if (Array.isArray(subject.aka)) {
        for (const entry of subject.aka) {
          if (typeof entry !== 'string' || entry.length === 0) {
            continue;
          }
          const normalized = ScribeText.normaliseName(entry);
          const isInvisibleAlias =
            invisibleAliasNormalized !== undefined && invisibleAliasNormalized.has(normalized);
          if (
            (invisibleAkaNormalized.has(normalized) || isInvisibleAlias) &&
            !visibleAkaNormalized.has(normalized) &&
            !nonFactNormalized.has(normalized)
          ) {
            continue;
          }
          if (!seenRawNames.has(entry)) {
            seenRawNames.add(entry);
            names.push(entry);
          }
        }
      }
      visibleNamesBySubject.set(subject.id, names);
    }

    const sceneParticipants = [...presentSurvivors, ...remoteSurvivors];
    const sceneParticipantIds = new Set(sceneParticipants.map((subject) => subject.id));
    const sceneParticipantNamesBySubject = new Map();
    for (const participant of sceneParticipants) {
      const nameSet = new Set();
      for (const rawName of visibleNamesBySubject.get(participant.id)) {
        const normalized = ScribeText.normaliseName(rawName);
        if (normalized.length > 0) {
          nameSet.add(normalized);
        }
      }
      sceneParticipantNamesBySubject.set(participant.id, nameSet);
    }

    const viewerNames = new Set();
    if (!effectiveViewer.omniscient && viewerSurvivor !== null) {
      const viewerVisibleNames = visibleNamesBySubject.get(viewerSurvivor);
      if (viewerVisibleNames !== undefined) {
        for (const rawName of viewerVisibleNames) {
          const normalized = ScribeText.normaliseName(rawName);
          if (normalized.length > 0) {
            viewerNames.add(normalized);
          }
        }
      }
    }

    const relationLines = [];
    for (const fact of activeRelations) {
      const fromId = ScribeKnowledge.survivor(state, fact.subject);
      const toId = fact.target === null ? null : ScribeKnowledge.survivor(state, fact.target);
      const normalizedTargetText = fact.target === null && fact.targetText !== null
        ? ScribeText.normaliseName(fact.targetText)
        : settings.EmptyText;

      let matchesRelation = false;
      if (effectiveViewer.omniscient) {
        if (sceneParticipantIds.has(fromId)) {
          if (toId !== null) {
            matchesRelation = toId !== fromId && sceneParticipantIds.has(toId);
          } else if (normalizedTargetText.length > 0) {
            for (const [participantId, participantNames] of sceneParticipantNamesBySubject.entries()) {
              if (participantId !== fromId && participantNames.has(normalizedTargetText)) {
                matchesRelation = true;
                break;
              }
            }
          }
        }
      } else if (viewerSurvivor !== null) {
        if (fromId === viewerSurvivor) {
          if (toId !== null) {
            matchesRelation = toId !== viewerSurvivor && sceneParticipantIds.has(toId);
          } else if (normalizedTargetText.length > 0) {
            for (const [participantId, participantNames] of sceneParticipantNamesBySubject.entries()) {
              if (participantId !== viewerSurvivor && participantNames.has(normalizedTargetText)) {
                matchesRelation = true;
                break;
              }
            }
          }
        } else if (sceneParticipantIds.has(fromId)) {
          if (toId !== null) {
            matchesRelation = toId === viewerSurvivor;
          } else if (normalizedTargetText.length > 0) {
            matchesRelation = viewerNames.has(normalizedTargetText);
          }
        }
      }

      if (!matchesRelation) {
        continue;
      }
      const fromSubject = survivingById.get(fromId);
      const fromLabel = fromSubject === undefined ? fromId : fromSubject.label;
      let toLabel;
      if (toId !== null) {
        const toSubject = survivingById.get(toId);
        toLabel = toSubject === undefined ? toId : toSubject.label;
      } else {
        toLabel = fact.targetText === null ? settings.EmptyText : fact.targetText;
      }
      relationLines.push(
        `${settings.BulletPrefix}${fromLabel}${settings.ArrowSeparator}${toLabel}${settings.ColonSeparator}${formattedTexts.get(fact)}`,
      );
    }

    if (
      StorySlice.#appendHeadedLines({
        heading: settings.RelationsHeading,
        lines: relationLines,
        budget,
        usedTokens,
        acceptedLines,
      })
    ) {
      const stoppedText = StorySlice.#wrapLines(acceptedLines);
      return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
    }

    if (structuredFormatted !== null) {
      const structuredBlocks = [
        { heading: settings.ItemsHeading, lines: structuredFormatted.itemsLines },
        { heading: settings.StructuredRelationsHeading, lines: structuredFormatted.relationsLines },
        { heading: settings.PactsHeading, lines: structuredFormatted.pactsLines },
      ];
      for (const structuredBlock of structuredBlocks) {
        if (
          StorySlice.#appendHeadedLines({
            heading: structuredBlock.heading,
            lines: structuredBlock.lines,
            budget,
            usedTokens,
            acceptedLines,
          })
        ) {
          const stoppedText = StorySlice.#wrapLines(acceptedLines);
          return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
        }
      }
    }

    const touchedSubjectIds = new Set(sceneParticipantIds);
    if (!effectiveViewer.omniscient && viewerSurvivor !== null) {
      touchedSubjectIds.add(viewerSurvivor);
    }
    const touchedTokenPhrases = [];
    for (const subjectId of touchedSubjectIds) {
      const visibleNames = visibleNamesBySubject.get(subjectId);
      if (visibleNames !== undefined) {
        for (const rawName of visibleNames) {
          const phraseTokens = StorySlice.#tokenizePhrase(rawName);
          if (phraseTokens.length > 0) {
            touchedTokenPhrases.push(phraseTokens);
          }
        }
      }
    }

    const visibleThreadsIndexed = [];
    for (let index = 0; index < state.threads.length; index += 1) {
      const thread = state.threads[index];
      if (thread.closed !== null) {
        continue;
      }
      let isVisible = effectiveViewer.omniscient;
      if (!isVisible) {
        if (
          thread.position === 0 ||
          thread.origin === ScribeLogCore.Origin.Operator ||
          thread.origin === ScribeLogCore.Origin.Notes
        ) {
          isVisible = true;
        }
      }
      let resolvedByTurn = false;
      if (!isVisible && trimmedCharacterId !== null && turnsMap !== null && typeof thread.cite === 'string') {
        const openingTurn = turnsMap.get(thread.cite);
        if (openingTurn !== undefined && openingTurn !== null && typeof openingTurn === 'object') {
          resolvedByTurn = true;
          if (StorySlice.#turnWitnessedBy(openingTurn, trimmedCharacterId)) {
            isVisible = true;
          }
        }
      }
      if (!isVisible && !resolvedByTurn) {
        const { closed, open } = ScribeKnowledge.covering(state, thread.position);
        if (closed.length > 0) {
          isVisible =
            viewerSurvivor !== null &&
            closed.every((coveringScene) => {
              return coveringScene.present.some((entry) => {
                return (
                  ScribeKnowledge.survivor(state, entry.subject) === viewerSurvivor &&
                  ScribeKnowledge.within(entry, thread.position)
                );
              });
            });
        } else if (open.length > 0) {
          isVisible = true;
        }
      }
      if (!isVisible) {
        continue;
      }

      let touches =
        typeof thread.subject === 'string' &&
        touchedSubjectIds.has(ScribeKnowledge.survivor(state, thread.subject));
      if (!touches && typeof thread.text === 'string') {
        const threadTokens = StorySlice.#tokenizePhrase(thread.text);
        touches = touchedTokenPhrases.some((phraseTokens) => GlossaryMatcher.containsTokenPhrase(threadTokens, phraseTokens));
      }
      if (touches) {
        const isPriority =
          thread.origin === ScribeLogCore.Origin.Operator || thread.origin === ScribeLogCore.Origin.Notes;
        visibleThreadsIndexed.push({ thread, isPriority, index });
      }
    }

    visibleThreadsIndexed.sort((left, right) => {
      const priorityDiff = Number(right.isPriority) - Number(left.isPriority);
      if (priorityDiff !== 0) {
        return priorityDiff;
      }
      const positionDiff = right.thread.position - left.thread.position;
      if (positionDiff !== 0) {
        return positionDiff;
      }
      return left.index - right.index;
    });

    const threadLines = visibleThreadsIndexed.map(
      ({ thread }) => `${settings.BulletPrefix}${CharacterCard.requestValue(thread.text)}`,
    );
    if (
      StorySlice.#appendHeadedLines({
        heading: settings.OpenThreadsHeading,
        lines: threadLines,
        budget,
        usedTokens,
        acceptedLines,
      })
    ) {
      const stoppedText = StorySlice.#wrapLines(acceptedLines);
      return Object.freeze({ text: stoppedText, tokens: budget.estimate(stoppedText) });
    }

    const coveredIds = new Set(sceneParticipantIds);
    if (!effectiveViewer.omniscient && viewerSurvivor !== null) {
      coveredIds.add(viewerSurvivor);
    }
    const namedTokens = StorySlice.#tokenizePhrase(namedText);
    const namedMatchedSubjects = [];
    if (namedTokens.length > 0) {
      for (const subject of survivingSubjects) {
        if (coveredIds.has(subject.id)) {
          continue;
        }
        const subjectFacts = factsBySubject.get(subject.id);
        if (subjectFacts === undefined || subjectFacts.length === 0) {
          continue;
        }
        const matchesName = visibleNamesBySubject.get(subject.id).some((rawName) => {
          const phraseTokens = StorySlice.#tokenizePhrase(rawName);
          return phraseTokens.length > 0 && GlossaryMatcher.containsTokenPhrase(namedTokens, phraseTokens);
        });
        if (matchesName) {
          namedMatchedSubjects.push(subject);
        }
      }
    }

    StorySlice.#appendSubjectLines({
      subjects: namedMatchedSubjects,
      factsBySubject,
      formattedTexts,
      budget,
      usedTokens,
      acceptedLines,
      heading: settings.KnownFactsHeading,
    });

    const finalText = StorySlice.#wrapLines(acceptedLines);
    return Object.freeze({ text: finalText, tokens: budget.estimate(finalText) });
  }

  static {
    Object.freeze(this);
  }
}
