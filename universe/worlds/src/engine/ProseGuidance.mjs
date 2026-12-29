import { ProsePov } from '../store/enums/ProsePov.mjs';
import { ProseTense } from '../store/enums/ProseTense.mjs';
import { ReplyLength } from '../store/enums/ReplyLength.mjs';
import { TurnSize } from '../store/enums/TurnSize.mjs';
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
    SoloBeatSpans: Object.freeze({
      [ReplyLength.Compact]: 'a short paragraph',
      [ReplyLength.Standard]: 'a short paragraph or two',
      [ReplyLength.Detailed]: 'two to three full paragraphs',
      [ReplyLength.Novelistic]: 'three to four rich paragraphs',
    }),
    EnsembleNarratorWithCastBeatSpans: Object.freeze({
      [ReplyLength.Compact]: 'a short paragraph',
      [ReplyLength.Standard]: 'a short paragraph',
      [ReplyLength.Detailed]: 'a paragraph',
      [ReplyLength.Novelistic]: 'a short paragraph or two',
    }),
    CharacterBrainBeatSpans: Object.freeze({
      OneSpeaker: Object.freeze({
        [ReplyLength.Compact]: 'a short paragraph',
        [ReplyLength.Standard]: 'a short paragraph',
        [ReplyLength.Detailed]: 'one to two full paragraphs',
        [ReplyLength.Novelistic]: 'two to three rich paragraphs',
      }),
      TwoSpeakers: Object.freeze({
        [ReplyLength.Compact]: 'a short paragraph',
        [ReplyLength.Standard]: 'a short paragraph',
        [ReplyLength.Detailed]: 'a full paragraph',
        [ReplyLength.Novelistic]: 'one to two paragraphs',
      }),
      ThreePlusSpeakers: Object.freeze({
        [ReplyLength.Compact]: 'a short paragraph',
        [ReplyLength.Standard]: 'a short paragraph',
        [ReplyLength.Detailed]: 'a crisp paragraph',
        [ReplyLength.Novelistic]: 'a full paragraph',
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
    SizeOptionsObjectError: 'ProseGuidance size line options must be a plain object.',
    UnknownSizeOptionError: 'Unknown ProseGuidance size line option: ',
    SizeFlagTypeError: ' must be a boolean.',
    SizeKey: 'size',
    BeatSpanKey: 'beatSpan',
    NarratorSizeKeys: Object.freeze([
      'size',
      'isSolo',
      'continueScene',
      'includePlayer',
      'hasIntent',
      'voice',
      'beatSpan',
      'target',
      'playerShort',
    ]),
    NarratorSizeFlags: Object.freeze([
      'isSolo',
      'continueScene',
      'includePlayer',
      'hasIntent',
    ]),
    CharacterSizeKeys: Object.freeze(['size', 'hasIntent', 'characterName', 'voice', 'beatSpan', 'target']),
    CharacterSizeFlags: Object.freeze(['hasIntent']),
    PlaceholderPattern: /\{\w+\}/g,
    CeilingSubject: Object.freeze({
      Reply: 'a reply',
      Part: 'your part',
    }),
    CeilingSentence:
      'The Turn size line of [Stage note] says how much this turn holds; it outranks every rule and campaign rule that asks for more, and {subject} never runs past {target}.',
    ContinueLeadIn: 'Continue the scene from the previous beat. ',
    SoloSizeLines: Object.freeze({
      [TurnSize.Answer]:
        'Turn size — answer: write only {named}, in a few sentences of {voice} prose, and {stop}. Add no other event, person, or hook.{tail}',
      [TurnSize.Beat]:
        'Turn size — beat: write {named} and let the place move once, in {span} of {voice} prose, and {stop}.{tail}',
      [TurnSize.Scene]:
        'Turn size — scene: play out {named} in up to {target} of {voice} prose, with NPC dialogue and grounded world follow-through, and {stop}.{tail}',
    }),
    EnsembleSizeLines: Object.freeze({
      [TurnSize.Answer]:
        'Turn size — answer: write only {named} (any walk-on beats included), in a few sentences of {voice} prose.{tail}',
      [TurnSize.Beat]:
        'Turn size — beat: write {named} (any walk-on beats included) and let the room move once, in {span} of {voice} prose.{tail}',
      [TurnSize.Scene]:
        'Turn size — scene: play out {named} in up to {target} of {voice} prose total (room texture plus any walk-on beats in the scene).{tail}',
    }),
    SoloSizeTails: Object.freeze({
      PlayerTurn: '',
      ContinueWithoutPlayer: ' Do not speak, act, or decide for {player}.',
      ContinueWithPlayer:
        ' Weave in a brief, natural in-character reaction or short response (1–2 sentences) from {player} grounded in their voice.',
    }),
    EnsembleSizeTails: Object.freeze({
      PlayerTurn: ' Leave named cast replies and {player}\'s next move open.',
      ContinueWithoutPlayer:
        ' Do not speak, act, or decide for {player}; leave named cast replies and {player}\'s next move open.',
      ContinueWithPlayer:
        ' Weave in a brief, natural in-character reaction or short response (1–2 sentences) from {player} grounded in their voice, leaving named cast replies and {player}\'s next move open.',
    }),
    IntentNames: 'what the Intent names',
    UnnamedPlayerTurn: 'the direct answer or reaction to {player}\'s latest move',
    UnnamedContinue: 'what follows from the previous beat',
    NarratorStop: 'stop where it says',
    UnnamedStop: 'stop there',
    CharacterSizeLines: Object.freeze({
      [TurnSize.Answer]:
        'Turn size — answer: give only {name}\'s direct answer or reaction{aside} and nothing around it—a plain line gets a plain line back, with no more staging than the answer needs—in {voice} prose in {name}\'s voice. Add no new topic, offer, or hook, and stop.',
      [TurnSize.Beat]:
        'Turn size — beat: give {name}\'s answer or reaction{aside} and one thing of {name}\'s own—a move, a remark, a look—in {span} of {voice} prose, and {stop}.',
      [TurnSize.Scene]:
        'Turn size — scene: play {name}\'s part out in up to {target} of {voice} prose—build on established scene details through {name}\'s own perspective without re-inventorying the room—and {stop}.',
    }),
    CharacterIntentAside: ' (what the Intent names)',
    CharacterStop: 'stop where the Intent says',
  });

  /**
   * @param {unknown} source
   * @param {string} errorMessage
   * @returns {void}
   * @throws {TypeError}
   */
  static #requirePlainObject(source, errorMessage) {
    if (
      source === null ||
      typeof source !== ProseGuidance.Settings.ObjectType ||
      Array.isArray(source) ||
      (Object.getPrototypeOf(source) !== Object.prototype && Object.getPrototypeOf(source) !== null)
    ) {
      throw new TypeError(errorMessage);
    }
  }

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {ReadonlyArray<string>} flagKeys
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #requireSizeOptions(options, allowedKeys, flagKeys) {
    const settings = ProseGuidance.Settings;
    ProseGuidance.#requirePlainObject(options, settings.SizeOptionsObjectError);
    for (const key of Reflect.ownKeys(options)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${settings.UnknownSizeOptionError}${String(key)}`);
      }
    }
    for (const key of allowedKeys) {
      if (flagKeys.includes(key)) {
        if (typeof options[key] !== settings.BooleanType) {
          throw new TypeError(`${key}${settings.SizeFlagTypeError}`);
        }
      } else if (key === settings.SizeKey) {
        TurnSize.label(options[key]);
      } else if (key === settings.BeatSpanKey) {
        ArgumentCheck.requireNonEmptyString(options[key], key);
      } else {
        ArgumentCheck.requireString(options[key], key);
      }
    }
  }

  /**
   * @param {string} template
   * @param {Readonly<Record<string, string>>} values
   * @returns {string}
   */
  static #fill(template, values) {
    const settings = ProseGuidance.Settings;
    return template.replace(
      settings.PlaceholderPattern,
      (placeholder) => values[placeholder.slice(settings.One, -settings.One)],
    );
  }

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
    ProseGuidance.#requirePlainObject(source, settings.SourceObjectError);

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
   * @param {Readonly<Record<string, string>>} withCastTable
   * @param {Readonly<Record<string, string>>} standaloneTable
   * @param {string} replyLength
   * @param {boolean} hasCastResponders
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #lookupEnsembleNarratorByPresence(withCastTable, standaloneTable, replyLength, hasCastResponders) {
    const settings = ProseGuidance.Settings;
    if (typeof hasCastResponders !== settings.BooleanType) {
      throw new TypeError(settings.HasCastRespondersTypeError);
    }
    const table = hasCastResponders ? withCastTable : standaloneTable;
    return ProseGuidance.#lookupByReplyLength(table, replyLength);
  }

  /**
   * @param {Readonly<{OneSpeaker: Readonly<Record<string, string>>, TwoSpeakers: Readonly<Record<string, string>>, ThreePlusSpeakers: Readonly<Record<string, string>>}>} tierTable
   * @param {string} replyLength
   * @param {number} speakerCount
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #lookupCharacterBrainByTier(tierTable, replyLength, speakerCount) {
    const settings = ProseGuidance.Settings;
    if (typeof speakerCount !== settings.NumberType) {
      throw new TypeError(settings.SpeakerCountTypeError);
    }
    if (!Number.isInteger(speakerCount) || speakerCount < settings.One) {
      throw new RangeError(settings.SpeakerCountTypeError);
    }
    let table;
    if (speakerCount === settings.One) {
      table = tierTable.OneSpeaker;
    } else if (speakerCount === settings.Two) {
      table = tierTable.TwoSpeakers;
    } else {
      table = tierTable.ThreePlusSpeakers;
    }
    return ProseGuidance.#lookupByReplyLength(table, replyLength);
  }

  /**
   * @param {string} subject
   * @param {string} target
   * @returns {string}
   */
  static ceilingSentence(subject, target) {
    return ProseGuidance.#fill(ProseGuidance.Settings.CeilingSentence, { subject, target });
  }

  /**
   * @param {{size: string, isSolo: boolean, continueScene: boolean, includePlayer: boolean, hasIntent: boolean, voice: string, beatSpan: string, target: string, playerShort: string}} options
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static narratorSizeLine(options) {
    const settings = ProseGuidance.Settings;
    ProseGuidance.#requireSizeOptions(options, settings.NarratorSizeKeys, settings.NarratorSizeFlags);
    const {
      size,
      isSolo,
      continueScene,
      includePlayer,
      hasIntent,
      voice,
      beatSpan,
      target,
      playerShort,
    } = options;
    const lines = isSolo ? settings.SoloSizeLines : settings.EnsembleSizeLines;
    const tails = isSolo ? settings.SoloSizeTails : settings.EnsembleSizeTails;
    let leadIn = settings.EmptyText;
    let tail = tails.PlayerTurn;
    let unnamed = settings.UnnamedPlayerTurn;
    if (continueScene) {
      leadIn = settings.ContinueLeadIn;
      tail = includePlayer ? tails.ContinueWithPlayer : tails.ContinueWithoutPlayer;
      unnamed = settings.UnnamedContinue;
    }
    const playerValues = { player: playerShort };
    const line = ProseGuidance.#fill(lines[size], {
      named: hasIntent ? settings.IntentNames : ProseGuidance.#fill(unnamed, playerValues),
      stop: hasIntent ? settings.NarratorStop : settings.UnnamedStop,
      span: beatSpan,
      tail: ProseGuidance.#fill(tail, playerValues),
      voice,
      target,
    });
    return `${leadIn}${line}`;
  }

  /**
   * @param {{size: string, hasIntent: boolean, characterName: string, voice: string, beatSpan: string, target: string}} options
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterSizeLine(options) {
    const settings = ProseGuidance.Settings;
    ProseGuidance.#requireSizeOptions(options, settings.CharacterSizeKeys, settings.CharacterSizeFlags);
    const { size, hasIntent, characterName, voice, beatSpan, target } = options;
    return ProseGuidance.#fill(settings.CharacterSizeLines[size], {
      name: characterName,
      aside: hasIntent ? settings.CharacterIntentAside : settings.EmptyText,
      stop: hasIntent ? settings.CharacterStop : settings.UnnamedStop,
      span: beatSpan,
      voice,
      target,
    });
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
   * @returns {string}
   * @throws {RangeError}
   */
  static soloBeatSpan(replyLength) {
    return ProseGuidance.#lookupByReplyLength(ProseGuidance.Settings.SoloBeatSpans, replyLength);
  }

  /**
   * @param {string} replyLength
   * @param {boolean} [hasCastResponders]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleNarratorRuleParagraphTarget(replyLength, hasCastResponders = false) {
    const settings = ProseGuidance.Settings;
    return ProseGuidance.#lookupEnsembleNarratorByPresence(
      settings.EnsembleNarratorWithCastParagraphTargets,
      settings.EnsembleNarratorStandaloneParagraphTargets,
      replyLength,
      hasCastResponders,
    );
  }

  /**
   * @param {string} replyLength
   * @param {boolean} [hasCastResponders]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleNarratorStageParagraphTarget(replyLength, hasCastResponders = false) {
    const settings = ProseGuidance.Settings;
    return ProseGuidance.#lookupEnsembleNarratorByPresence(
      settings.EnsembleNarratorWithCastParagraphTargets,
      settings.EnsembleNarratorStandaloneParagraphTargets,
      replyLength,
      hasCastResponders,
    );
  }

  /**
   * @param {string} replyLength
   * @param {boolean} [hasCastResponders]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static ensembleNarratorBeatSpan(replyLength, hasCastResponders = false) {
    const settings = ProseGuidance.Settings;
    return ProseGuidance.#lookupEnsembleNarratorByPresence(
      settings.EnsembleNarratorWithCastBeatSpans,
      settings.SoloBeatSpans,
      replyLength,
      hasCastResponders,
    );
  }

  /**
   * @param {string} replyLength
   * @param {number} [speakerCount]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterBrainRuleParagraphTarget(replyLength, speakerCount = ProseGuidance.Settings.One) {
    return ProseGuidance.#lookupCharacterBrainByTier(
      ProseGuidance.Settings.CharacterBrainParagraphTargets,
      replyLength,
      speakerCount,
    );
  }

  /**
   * @param {string} replyLength
   * @param {number} [speakerCount]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterBrainStageParagraphTarget(replyLength, speakerCount = ProseGuidance.Settings.One) {
    return ProseGuidance.#lookupCharacterBrainByTier(
      ProseGuidance.Settings.CharacterBrainParagraphTargets,
      replyLength,
      speakerCount,
    );
  }

  /**
   * @param {string} replyLength
   * @param {number} [speakerCount]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static characterBrainBeatSpan(replyLength, speakerCount = ProseGuidance.Settings.One) {
    return ProseGuidance.#lookupCharacterBrainByTier(
      ProseGuidance.Settings.CharacterBrainBeatSpans,
      replyLength,
      speakerCount,
    );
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
