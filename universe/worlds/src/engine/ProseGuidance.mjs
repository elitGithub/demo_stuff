import { ProsePov } from '../store/enums/ProsePov.mjs';
import { ProseTense } from '../store/enums/ProseTense.mjs';
import { ReplyLength } from '../store/enums/ReplyLength.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';

export class ProseGuidance {
  static Settings = Object.freeze({
    EmptyText: '',
    One: 1,
    Two: 2,
    BooleanType: 'boolean',
    NumberType: 'number',
    ObjectType: 'object',
    SourceObjectError: 'ProseGuidance source must be a plain object.',
    HasCastRespondersTypeError: 'hasCastResponders must be a boolean.',
    SpeakerCountTypeError: 'speakerCount must be a positive integer.',
    Field: Object.freeze({
      ProseSample: 'proseSample',
    }),
    NarratorCalibrationUserLine:
      '[Style calibration — sample of the target narrative prose voice, cadence, and diction; not part of the current scene or canon.]',
    SoloParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 paragraphs (~120–200 words)',
      [ReplyLength.Standard]: '2–3 paragraphs (~250–380 words)',
      [ReplyLength.Detailed]: '3–5 full paragraphs (~400–580 words)',
      [ReplyLength.Novelistic]: '5–8 rich paragraphs (~650–900 words)',
    }),
    EnsembleNarratorWithCastParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1 short paragraph (~50–90 words)',
      [ReplyLength.Standard]: '1 paragraph (~80–130 words)',
      [ReplyLength.Detailed]: '1–2 paragraphs (~110–190 words)',
      [ReplyLength.Novelistic]: '2 paragraphs (~180–260 words)',
    }),
    EnsembleNarratorStandaloneParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 paragraphs (~120–200 words)',
      [ReplyLength.Standard]: '2–3 paragraphs (~220–340 words)',
      [ReplyLength.Detailed]: '3–4 full paragraphs (~320–460 words)',
      [ReplyLength.Novelistic]: '4–6 rich paragraphs (~480–700 words)',
    }),
    CharacterBrainParagraphTargets: Object.freeze({
      OneSpeaker: Object.freeze({
        [ReplyLength.Compact]: '1–2 short paragraphs (~80–140 words)',
        [ReplyLength.Standard]: '1–2 full paragraphs (~140–220 words)',
        [ReplyLength.Detailed]: '2–3 full, expressive paragraphs (~210–320 words)',
        [ReplyLength.Novelistic]: '3–4 rich paragraphs (~320–460 words)',
      }),
      TwoSpeakers: Object.freeze({
        [ReplyLength.Compact]: '1 paragraph (~60–100 words)',
        [ReplyLength.Standard]: '1–2 paragraphs (~100–160 words)',
        [ReplyLength.Detailed]: '1–2 full paragraphs (~140–220 words)',
        [ReplyLength.Novelistic]: '2–3 paragraphs (~220–320 words)',
      }),
      ThreePlusSpeakers: Object.freeze({
        [ReplyLength.Compact]: '1 crisp paragraph (~45–80 words)',
        [ReplyLength.Standard]: '1–2 short paragraphs (~70–115 words)',
        [ReplyLength.Detailed]: '1–2 crisp paragraphs (~95–155 words)',
        [ReplyLength.Novelistic]: '2 paragraphs (~150–220 words)',
      }),
    }),
    NarratorRuleVoices: Object.freeze({
      [ProsePov.ThirdPerson]: Object.freeze({
        [ProseTense.Past]: 'third-person past-tense',
        [ProseTense.Present]: 'third-person present-tense',
      }),
      [ProsePov.SecondPerson]: Object.freeze({
        [ProseTense.Past]: 'second-person ("you" for the player character) past-tense',
        [ProseTense.Present]: 'second-person ("you" for the player character) present-tense',
      }),
    }),
    NarratorStageVoices: Object.freeze({
      [ProsePov.ThirdPerson]: Object.freeze({
        [ProseTense.Past]: 'third-person past',
        [ProseTense.Present]: 'third-person present',
      }),
      [ProsePov.SecondPerson]: Object.freeze({
        [ProseTense.Past]: 'second-person past',
        [ProseTense.Present]: 'second-person present',
      }),
    }),
    SoloDialogueExamples: Object.freeze({
      [ProseTense.Past]: '"Another curiosity," she said, tilting her head as the chain clanked',
      [ProseTense.Present]: '"Another curiosity," she says, tilting her head as the chain clanks',
    }),
    CharacterRuleVoices: Object.freeze({
      [ProseTense.Past]: 'third-person past-tense',
      [ProseTense.Present]: 'third-person present-tense',
    }),
    CharacterStageVoices: Object.freeze({
      [ProseTense.Past]: 'third-person past',
      [ProseTense.Present]: 'third-person present',
    }),
    CharacterDialogueExamples: Object.freeze({
      [ProseTense.Past]: '"Nine," she said, setting the brush down on the wet stone',
      [ProseTense.Present]: '"Nine," she says, setting the brush down on the wet stone',
    }),
  });

  /**
   * @param {Readonly<Record<string, string>>} table
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static #lookupByReplyLength(table, replyLength) {
    ReplyLength.label(replyLength);
    return table[replyLength];
  }

  /**
   * @param {Readonly<Record<string, string>>} table
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static #lookupByTense(table, proseTense) {
    ProseTense.label(proseTense);
    return table[proseTense];
  }

  /**
   * @param {Readonly<Record<string, Readonly<Record<string, string>>>>} table
   * @param {string} prosePov
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static #lookupByPovAndTense(table, prosePov, proseTense) {
    ProsePov.label(prosePov);
    ProseTense.label(proseTense);
    return table[prosePov][proseTense];
  }

  /**
   * @param {{replyLength?: unknown, prosePov?: unknown, proseTense?: unknown, proseSample?: unknown}} [source]
   * @returns {Readonly<{replyLength: string, prosePov: string, proseTense: string, proseSample: string, trimmedProseSample: string}>}
   * @throws {TypeError | RangeError}
   */
  static resolve(source = {}) {
    const settings = ProseGuidance.Settings;
    if (
      source === null ||
      typeof source !== settings.ObjectType ||
      Array.isArray(source) ||
      (Object.getPrototypeOf(source) !== Object.prototype && Object.getPrototypeOf(source) !== null)
    ) {
      throw new TypeError(settings.SourceObjectError);
    }

    const replyLength = source.replyLength === undefined ? ReplyLength.Default : source.replyLength;
    ReplyLength.label(replyLength);
    const prosePov = source.prosePov === undefined ? ProsePov.Default : source.prosePov;
    ProsePov.label(prosePov);
    const proseTense = source.proseTense === undefined ? ProseTense.Default : source.proseTense;
    ProseTense.label(proseTense);
    const proseSample = source.proseSample === undefined
      ? settings.EmptyText
      : ArgumentCheck.requireString(source.proseSample, settings.Field.ProseSample);

    return Object.freeze({
      replyLength,
      prosePov,
      proseTense,
      proseSample,
      trimmedProseSample: proseSample.trim(),
    });
  }

  /**
   * @param {string} replyLength
   * @param {boolean} hasCastResponders
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #lookupEnsembleNarratorParagraphTarget(replyLength, hasCastResponders) {
    const settings = ProseGuidance.Settings;
    if (typeof hasCastResponders !== settings.BooleanType) {
      throw new TypeError(settings.HasCastRespondersTypeError);
    }
    const table = hasCastResponders
      ? settings.EnsembleNarratorWithCastParagraphTargets
      : settings.EnsembleNarratorStandaloneParagraphTargets;
    return ProseGuidance.#lookupByReplyLength(table, replyLength);
  }

  /**
   * @param {string} replyLength
   * @param {number} speakerCount
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #lookupCharacterBrainParagraphTarget(replyLength, speakerCount) {
    const settings = ProseGuidance.Settings;
    if (typeof speakerCount !== settings.NumberType) {
      throw new TypeError(settings.SpeakerCountTypeError);
    }
    if (!Number.isInteger(speakerCount) || speakerCount < settings.One) {
      throw new RangeError(settings.SpeakerCountTypeError);
    }
    let table;
    if (speakerCount === settings.One) {
      table = settings.CharacterBrainParagraphTargets.OneSpeaker;
    } else if (speakerCount === settings.Two) {
      table = settings.CharacterBrainParagraphTargets.TwoSpeakers;
    } else {
      table = settings.CharacterBrainParagraphTargets.ThreePlusSpeakers;
    }
    return ProseGuidance.#lookupByReplyLength(table, replyLength);
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static soloRuleParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.SoloParagraphTargets, replyLength);
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static soloStageParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.SoloParagraphTargets, replyLength);
  }

  /**
   * @param {string} replyLength
   * @param {boolean} [hasCastResponders]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleNarratorRuleParagraphTarget(replyLength, hasCastResponders = false) {
    return ProseGuidance.#lookupEnsembleNarratorParagraphTarget(replyLength, hasCastResponders);
  }

  /**
   * @param {string} replyLength
   * @param {boolean} [hasCastResponders]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleNarratorStageParagraphTarget(replyLength, hasCastResponders = false) {
    return ProseGuidance.#lookupEnsembleNarratorParagraphTarget(replyLength, hasCastResponders);
  }

  /**
   * @param {string} replyLength
   * @param {number} [speakerCount]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterBrainRuleParagraphTarget(replyLength, speakerCount = ProseGuidance.Settings.One) {
    return ProseGuidance.#lookupCharacterBrainParagraphTarget(replyLength, speakerCount);
  }

  /**
   * @param {string} replyLength
   * @param {number} [speakerCount]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterBrainStageParagraphTarget(replyLength, speakerCount = ProseGuidance.Settings.One) {
    return ProseGuidance.#lookupCharacterBrainParagraphTarget(replyLength, speakerCount);
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleStageParagraphTarget(replyLength) {
    return ProseGuidance.ensembleNarratorStageParagraphTarget(replyLength, false);
  }

  /**
   * @param {string} prosePov
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static narratorRuleVoice(prosePov, proseTense) {
    return ProseGuidance.#lookupByPovAndTense(ProseGuidance.Settings.NarratorRuleVoices, prosePov, proseTense);
  }

  /**
   * @param {string} prosePov
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static narratorStageVoice(prosePov, proseTense) {
    return ProseGuidance.#lookupByPovAndTense(ProseGuidance.Settings.NarratorStageVoices, prosePov, proseTense);
  }

  /**
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static soloDialogueExample(proseTense) {
    return ProseGuidance.#lookupByTense(ProseGuidance.Settings.SoloDialogueExamples, proseTense);
  }

  /**
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static characterRuleVoice(proseTense) {
    return ProseGuidance.#lookupByTense(ProseGuidance.Settings.CharacterRuleVoices, proseTense);
  }

  /**
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static characterStageVoice(proseTense) {
    return ProseGuidance.#lookupByTense(ProseGuidance.Settings.CharacterStageVoices, proseTense);
  }

  /**
   * @param {string} proseTense
   * @returns {string}
   * @throws {RangeError}
   */
  static characterDialogueExample(proseTense) {
    return ProseGuidance.#lookupByTense(ProseGuidance.Settings.CharacterDialogueExamples, proseTense);
  }

  static {
    Object.freeze(this);
  }
}
