import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { SceneStyleProfile } from '../store/SceneStyleProfile.mjs';
import { WorldTemplate } from '../store/WorldTemplate.mjs';
import { PovTightness } from '../store/enums/PovTightness.mjs';
import { ProseDensity } from '../store/enums/ProseDensity.mjs';
import { ShowTell } from '../store/enums/ShowTell.mjs';
import { VocabularyRegister } from '../store/enums/VocabularyRegister.mjs';

export class ProseDials {
  static Settings = Object.freeze({
    DialKeys: Object.freeze([
      'styleAnchor',
      'proseDensity',
      'vocabularyRegister',
      'showTell',
      'povTightness',
      'genreFlavor',
      'avoidWords',
      'sessionFocus',
    ]),
    ResolveOptionKeys: Object.freeze(['campaign', 'sceneProfile', 'stage', 'nonExplicitRetry']),
    StageNarrator: 'narrator',
    StageCharacter: 'character',
    StageValues: Object.freeze(['narrator', 'character']),
    MaxStyleAnchorLength: 200,
    MaxGenreFlavorLength: 300,
    MaxSessionFocusLength: 300,
    MaxAvoidWordsLength: 400,
    MaxAvoidWordCount: 20,
    MaxAvoidWordTermLength: 40,
    SingleLineForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern,
    AvoidWordsForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029<>]/u,
    AvoidWordsSplitPattern: /[,;\r\n\t]+/,
    AvoidWordsJoiner: ', ',
    EmptyText: '',
    Zero: 0,
    StringType: 'string',
    BooleanType: 'boolean',
    Fields: Object.freeze({
      StyleAnchor: 'styleAnchor',
      ProseDensity: 'proseDensity',
      VocabularyRegister: 'vocabularyRegister',
      ShowTell: 'showTell',
      PovTightness: 'povTightness',
      GenreFlavor: 'genreFlavor',
      AvoidWords: 'avoidWords',
      SessionFocus: 'sessionFocus',
      ProseSample: 'proseSample',
      Text: 'text',
    }),
    Messages: Object.freeze({
      InvalidDials: 'Campaign prose dials must be a plain object.',
      UnknownDialKeyPrefix: 'Unknown prose dial key: ',
      InvalidResolveOptions: 'ProseDials.resolveEffective options must be a plain object.',
      UnknownResolveOptionPrefix: 'Unknown ProseDials.resolveEffective option: ',
      InvalidCampaign: 'campaign must be a plain object.',
      InvalidSceneProfile: 'sceneProfile must be a plain object.',
      UnknownSceneProfileKeyPrefix: 'Unknown sceneProfile key: ',
      InvalidStageType: 'stage must be a string.',
      InvalidStageValue: 'stage must be narrator or character.',
      InvalidNonExplicitRetry: 'nonExplicitRetry must be a boolean.',
      MustBeStringSuffix: ' must be a string.',
      MustBeWellFormedSuffix: ' must be well-formed text.',
      ForbiddenSingleLineSuffix: ' must not contain <, >, or control characters.',
      ForbiddenAvoidWordsSuffix: ' must not contain <, >, NUL, or control characters.',
      MaxLengthPrefix: ' must be at most ',
      MaxLengthSuffix: ' characters.',
      MaxAvoidWordsCountPrefix: 'avoidWords must contain at most ',
      MaxAvoidWordsCountSuffix: ' terms.',
      MaxAvoidWordTermPrefix: 'Each avoidWords term must be at most ',
    }),
    Descriptors: Object.freeze({
      ProseDensity: Object.freeze({
        [ProseDensity.Sparse]: 'Prose density: Sparse—lean sentences, one concrete sensory detail per beat, zero padding.',
        [ProseDensity.Balanced]: 'Prose density: Balanced—grounded sensory detail proportional to the beat without clutter.',
        [ProseDensity.Dense]: 'Prose density: Dense—rich, layered sensory atmosphere that lingers on physical texture, light, and environment.',
      }),
      VocabularyRegister: Object.freeze({
        [VocabularyRegister.Plain]: 'Vocabulary register: Plain modern everyday vocabulary at a crisp, natural reading level.',
        [VocabularyRegister.Conversational]: 'Vocabulary register: Conversational, natural spoken cadence with lived-in contractions and phrasing.',
        [VocabularyRegister.Hardboiled]: 'Vocabulary register: Hardboiled—short concrete words, punchy verbs, direct unsentimental phrasing.',
        [VocabularyRegister.Literary]: 'Vocabulary register: Literary—precise imagery, deliberate sentence rhythm, and restrained eloquence.',
        [VocabularyRegister.Ornate]: 'Vocabulary register: Ornate—elevated, period-flavored diction and classical cadence suited to high fantasy.',
      }),
      ShowTell: Object.freeze({
        [ShowTell.StrictShow]: 'Show / tell: Strict show—convey emotion and state purely through physical behavior, action, timing, and dialogue; trust the reader to infer feelings without naming them.',
        [ShowTell.Balanced]: 'Show / tell: Balanced—show key emotional beats through behavior while stating minor transitions plainly.',
        [ShowTell.DirectTell]: 'Show / tell: Direct tell allowed—state minor moods, intent, and transitions briskly in plain narration to keep momentum moving.',
      }),
      PovTightnessNarrator: Object.freeze({
        [PovTightness.Tight]: 'POV tightness: Tight limited—render other characters purely through observable behavior, speech, and posture; never peek into unspoken heads or reveal facts unavailable in the scene.',
        [PovTightness.Balanced]: 'POV tightness: Grounded third-person POV anchored in the immediate room and observable cues.',
        [PovTightness.Loose]: "POV tightness: Loose omniscient—brief, selective glimpses of an NPC's immediate unspoken thought or reaction are welcome when they sharpen irony or tension.",
      }),
      PovTightnessCharacter: Object.freeze({
        [PovTightness.Tight]: "POV tightness: Tight personal POV—perceive others strictly through what you can see and hear; never narrate another character's unspoken thoughts.",
        [PovTightness.Balanced]: 'POV tightness: Personal POV grounded in what you observe and feel in the moment.',
        [PovTightness.Loose]: 'POV tightness: Expressive POV—freely read the room and color your narration with sharp, subjective impressions of the others without deciding their actions.',
      }),
      StyleAnchorPrefix: 'Style anchor: Match the cadence, sentence rhythm, and aesthetic voice of ',
      StyleAnchorSuffix: '.',
      GenreFlavorPrefix: 'Genre flavor: ',
      SessionFocusPrefix: 'Session focus: ',
      AvoidWordsPrefix: 'Avoid stale words: ',
      AvoidWordsSuffix: ' (choose fresher, concrete alternatives).',
    }),
  });

  /**
   * @returns {Readonly<{styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string}>}
   */
  static defaultValues() {
    const settings = ProseDials.Settings;
    return Object.freeze({
      styleAnchor: settings.EmptyText,
      proseDensity: ProseDensity.Default,
      vocabularyRegister: VocabularyRegister.Default,
      showTell: ShowTell.Default,
      povTightness: PovTightness.Default,
      genreFlavor: settings.EmptyText,
      avoidWords: settings.EmptyText,
      sessionFocus: settings.EmptyText,
    });
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static validateSingleLine(value, fieldName, maxLength) {
    const settings = ProseDials.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.MustBeStringSuffix}`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.MustBeWellFormedSuffix}`);
    }
    if (settings.SingleLineForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName}${messages.ForbiddenSingleLineSuffix}`);
    }
    if (Array.from(value).length > maxLength) {
      throw new RangeError(`${fieldName}${messages.MaxLengthPrefix}${maxLength}${messages.MaxLengthSuffix}`);
    }
    return value;
  }

  /**
   * @param {unknown} raw
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static normalizeAvoidWords(raw) {
    const settings = ProseDials.Settings;
    const messages = settings.Messages;
    const fieldName = settings.Fields.AvoidWords;
    if (typeof raw !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.MustBeStringSuffix}`);
    }
    if (!raw.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.MustBeWellFormedSuffix}`);
    }
    if (Array.from(raw).length > settings.MaxAvoidWordsLength) {
      throw new RangeError(
        `${fieldName}${messages.MaxLengthPrefix}${settings.MaxAvoidWordsLength}${messages.MaxLengthSuffix}`,
      );
    }
    if (settings.AvoidWordsForbiddenPattern.test(raw)) {
      throw new RangeError(`${fieldName}${messages.ForbiddenAvoidWordsSuffix}`);
    }
    const seenLower = new Set();
    const terms = [];
    for (const part of raw.split(settings.AvoidWordsSplitPattern)) {
      const trimmed = part.trim();
      if (trimmed.length === settings.Zero) {
        continue;
      }
      if (Array.from(trimmed).length > settings.MaxAvoidWordTermLength) {
        throw new RangeError(
          `${messages.MaxAvoidWordTermPrefix}${settings.MaxAvoidWordTermLength}${messages.MaxLengthSuffix}`,
        );
      }
      const lowerKey = trimmed.toLowerCase();
      if (seenLower.has(lowerKey)) {
        continue;
      }
      seenLower.add(lowerKey);
      terms.push(trimmed);
      if (terms.length > settings.MaxAvoidWordCount) {
        throw new RangeError(
          `${messages.MaxAvoidWordsCountPrefix}${settings.MaxAvoidWordCount}${messages.MaxAvoidWordsCountSuffix}`,
        );
      }
    }
    return terms.join(settings.AvoidWordsJoiner);
  }

  /**
   * @param {unknown} input
   * @param {Readonly<{styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string}>} [fallback]
   * @returns {Readonly<{styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string}>}
   * @throws {TypeError | RangeError}
   */
  static validateCampaignDials(input, fallback = ProseDials.defaultValues()) {
    const settings = ProseDials.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;
    ArgumentCheck.requirePlainOptions(input, settings.DialKeys, messages.InvalidDials, messages.UnknownDialKeyPrefix);

    const rawStyleAnchor = input.styleAnchor === undefined ? fallback.styleAnchor : input.styleAnchor;
    const styleAnchor = ProseDials.validateSingleLine(rawStyleAnchor, fields.StyleAnchor, settings.MaxStyleAnchorLength);

    const proseDensity = input.proseDensity === undefined ? fallback.proseDensity : input.proseDensity;
    if (typeof proseDensity !== settings.StringType) {
      throw new TypeError(`${fields.ProseDensity}${messages.MustBeStringSuffix}`);
    }
    ProseDensity.label(proseDensity);

    const vocabularyRegister = input.vocabularyRegister === undefined
      ? fallback.vocabularyRegister
      : input.vocabularyRegister;
    if (typeof vocabularyRegister !== settings.StringType) {
      throw new TypeError(`${fields.VocabularyRegister}${messages.MustBeStringSuffix}`);
    }
    VocabularyRegister.label(vocabularyRegister);

    const showTell = input.showTell === undefined ? fallback.showTell : input.showTell;
    if (typeof showTell !== settings.StringType) {
      throw new TypeError(`${fields.ShowTell}${messages.MustBeStringSuffix}`);
    }
    ShowTell.label(showTell);

    const povTightness = input.povTightness === undefined ? fallback.povTightness : input.povTightness;
    if (typeof povTightness !== settings.StringType) {
      throw new TypeError(`${fields.PovTightness}${messages.MustBeStringSuffix}`);
    }
    PovTightness.label(povTightness);

    const rawGenreFlavor = input.genreFlavor === undefined ? fallback.genreFlavor : input.genreFlavor;
    const genreFlavor = ProseDials.validateSingleLine(rawGenreFlavor, fields.GenreFlavor, settings.MaxGenreFlavorLength);

    const rawAvoidWords = input.avoidWords === undefined ? fallback.avoidWords : input.avoidWords;
    const avoidWords = ProseDials.normalizeAvoidWords(rawAvoidWords);

    const rawSessionFocus = input.sessionFocus === undefined ? fallback.sessionFocus : input.sessionFocus;
    const sessionFocus = ProseDials.validateSingleLine(rawSessionFocus, fields.SessionFocus, settings.MaxSessionFocusLength);

    return Object.freeze({
      styleAnchor,
      proseDensity,
      vocabularyRegister,
      showTell,
      povTightness,
      genreFlavor,
      avoidWords,
      sessionFocus,
    });
  }

  /**
   * @param {{campaign: Record<string, unknown>, sceneProfile: {text?: string, proseDensity: string, showTell: string, proseSample?: string}, stage: string, nonExplicitRetry?: boolean}} options
   * @returns {Readonly<{dialLines: ReadonlyArray<string>, proseSample: string}>}
   * @throws {TypeError | RangeError}
   */
  static resolveEffective(options) {
    const settings = ProseDials.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;
    const descriptors = settings.Descriptors;
    ArgumentCheck.requirePlainOptions(
      options,
      settings.ResolveOptionKeys,
      messages.InvalidResolveOptions,
      messages.UnknownResolveOptionPrefix,
    );

    const { campaign, sceneProfile, stage, nonExplicitRetry = false } = options;
    if (!CharacterCard.isPlainObject(campaign)) {
      throw new TypeError(messages.InvalidCampaign);
    }
    if (typeof stage !== settings.StringType) {
      throw new TypeError(messages.InvalidStageType);
    }
    if (!settings.StageValues.includes(stage)) {
      throw new RangeError(messages.InvalidStageValue);
    }
    if (typeof nonExplicitRetry !== settings.BooleanType) {
      throw new TypeError(messages.InvalidNonExplicitRetry);
    }

    ArgumentCheck.requirePlainOptions(
      sceneProfile,
      SceneStyleProfile.Settings.AllowedKeys,
      messages.InvalidSceneProfile,
      messages.UnknownSceneProfileKeyPrefix,
    );
    if (sceneProfile.text !== undefined) {
      SceneStyleProfile.validateMultilineText(
        sceneProfile.text,
        fields.Text,
        SceneStyleProfile.Settings.MaxTextLength,
      );
    }
    if (typeof sceneProfile.proseDensity !== settings.StringType) {
      throw new TypeError(`${fields.ProseDensity}${messages.MustBeStringSuffix}`);
    }
    ProseDensity.overrideLabel(sceneProfile.proseDensity);
    if (typeof sceneProfile.showTell !== settings.StringType) {
      throw new TypeError(`${fields.ShowTell}${messages.MustBeStringSuffix}`);
    }
    ShowTell.overrideLabel(sceneProfile.showTell);
    const rawProfileSample = sceneProfile.proseSample === undefined ? settings.EmptyText : sceneProfile.proseSample;
    const profileProseSample = SceneStyleProfile.validateMultilineText(
      rawProfileSample,
      fields.ProseSample,
      SceneStyleProfile.Settings.MaxProseSampleLength,
    );

    const dialInput = {};
    for (const dialKey of settings.DialKeys) {
      if (Object.hasOwn(campaign, dialKey) && campaign[dialKey] !== undefined) {
        dialInput[dialKey] = campaign[dialKey];
      }
    }
    const dials = ProseDials.validateCampaignDials(dialInput);
    const rawCampaignSample =
      Object.hasOwn(campaign, fields.ProseSample) && campaign[fields.ProseSample] !== undefined
        ? campaign[fields.ProseSample]
        : settings.EmptyText;
    const campaignProseSample = SceneStyleProfile.validateMultilineText(
      rawCampaignSample,
      fields.ProseSample,
      SceneStyleProfile.Settings.MaxProseSampleLength,
    );

    const effectiveDensity = sceneProfile.proseDensity !== ProseDensity.Inherit
      ? sceneProfile.proseDensity
      : dials.proseDensity;
    const effectiveShowTell = sceneProfile.showTell !== ShowTell.Inherit
      ? sceneProfile.showTell
      : dials.showTell;

    let effectiveProseSample = settings.EmptyText;
    if (!nonExplicitRetry) {
      const trimmedProfileSample = profileProseSample.trim();
      effectiveProseSample = trimmedProfileSample.length > settings.Zero
        ? trimmedProfileSample
        : campaignProseSample.trim();
    }

    const dialLines = [];
    const trimmedStyleAnchor = dials.styleAnchor.trim();
    if (trimmedStyleAnchor.length > settings.Zero) {
      dialLines.push(`${descriptors.StyleAnchorPrefix}${trimmedStyleAnchor}${descriptors.StyleAnchorSuffix}`);
    }
    if (effectiveDensity !== ProseDensity.Unset) {
      dialLines.push(descriptors.ProseDensity[effectiveDensity]);
    }
    if (dials.vocabularyRegister !== VocabularyRegister.Unset) {
      dialLines.push(descriptors.VocabularyRegister[dials.vocabularyRegister]);
    }
    if (effectiveShowTell !== ShowTell.Unset) {
      dialLines.push(descriptors.ShowTell[effectiveShowTell]);
    }
    if (dials.povTightness !== PovTightness.Unset) {
      const povMap = stage === settings.StageCharacter
        ? descriptors.PovTightnessCharacter
        : descriptors.PovTightnessNarrator;
      dialLines.push(povMap[dials.povTightness]);
    }
    const trimmedGenreFlavor = dials.genreFlavor.trim();
    if (trimmedGenreFlavor.length > settings.Zero) {
      dialLines.push(`${descriptors.GenreFlavorPrefix}${trimmedGenreFlavor}`);
    }
    const trimmedSessionFocus = dials.sessionFocus.trim();
    if (trimmedSessionFocus.length > settings.Zero) {
      dialLines.push(`${descriptors.SessionFocusPrefix}${trimmedSessionFocus}`);
    }
    if (dials.avoidWords.length > settings.Zero) {
      dialLines.push(`${descriptors.AvoidWordsPrefix}${dials.avoidWords}${descriptors.AvoidWordsSuffix}`);
    }

    return Object.freeze({
      dialLines: Object.freeze(dialLines),
      proseSample: effectiveProseSample,
    });
  }

  static {
    Object.freeze(this);
  }
}
