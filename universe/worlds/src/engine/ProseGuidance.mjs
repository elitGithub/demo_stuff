import { ProsePov } from '../store/enums/ProsePov.mjs';
import { ProseTense } from '../store/enums/ProseTense.mjs';
import { ReplyLength } from '../store/enums/ReplyLength.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';

export class ProseGuidance {
  static Settings = Object.freeze({
    EmptyText: '',
    SourceObjectError: 'ProseGuidance source must be a plain object.',
    Field: Object.freeze({
      ProseSample: 'proseSample',
    }),
    NarratorCalibrationUserLine:
      '[Style calibration — sample of the target narrative prose voice, cadence, and diction; not part of the current scene or canon.]',
    SoloRuleParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 paragraphs',
      [ReplyLength.Standard]: '2–3 paragraphs',
      [ReplyLength.Detailed]: '3–5 full, lively paragraphs',
      [ReplyLength.Novelistic]: '5–8 rich paragraphs',
    }),
    SoloStageParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 paragraphs',
      [ReplyLength.Standard]: '2–3 paragraphs',
      [ReplyLength.Detailed]: '3–5 full paragraphs',
      [ReplyLength.Novelistic]: '5–8 rich paragraphs',
    }),
    EnsembleNarratorRuleParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 short paragraphs',
      [ReplyLength.Standard]: '1–2 full paragraphs',
      [ReplyLength.Detailed]: '2–3 full, lively paragraphs',
      [ReplyLength.Novelistic]: '3–5 rich paragraphs',
    }),
    CharacterBrainRuleParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 short paragraphs',
      [ReplyLength.Standard]: '1–2 full paragraphs',
      [ReplyLength.Detailed]: '2–3 full, expressive paragraphs',
      [ReplyLength.Novelistic]: '3–5 rich paragraphs',
    }),
    EnsembleStageParagraphTargets: Object.freeze({
      [ReplyLength.Compact]: '1–2 short paragraphs',
      [ReplyLength.Standard]: '1–2 full paragraphs',
      [ReplyLength.Detailed]: '2–3 full paragraphs',
      [ReplyLength.Novelistic]: '3–5 rich paragraphs',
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
      typeof source !== 'object' ||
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
   * @returns {string}
   * @throws {RangeError}
   */
  static soloRuleParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.SoloRuleParagraphTargets, replyLength);
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static soloStageParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.SoloStageParagraphTargets, replyLength);
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static ensembleNarratorRuleParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(
      ProseGuidance.Settings.EnsembleNarratorRuleParagraphTargets,
      replyLength,
    );
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static characterBrainRuleParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(
      ProseGuidance.Settings.CharacterBrainRuleParagraphTargets,
      replyLength,
    );
  }

  /**
   * @param {string} replyLength
   * @returns {string}
   * @throws {RangeError}
   */
  static ensembleStageParagraphTarget(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.EnsembleStageParagraphTargets, replyLength);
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
