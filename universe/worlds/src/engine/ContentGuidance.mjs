import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';

export class ContentGuidance {
  static Settings = Object.freeze({
    ProseFramingLine:
      'Context: This is a private fictional roleplay story; all characters are fictional consenting adults.',
    LogicFramingLine:
      'Context: You are performing objective continuity and story-state analysis for a private fictional consenting-adult roleplay; record plot, dialogue, and state changes concisely in neutral clinical terms without graphic detail.',
    ProseCeilingRules: Object.freeze({
      [ContentCeiling.FadeToBlack]:
        'Content ceiling (Fade to black): Keep romance and intimacy non-explicit; if an intimate moment begins, fade to black smoothly and focus on emotion, dialogue, and aftermath without graphic anatomical or sexual detail.',
      [ContentCeiling.Sensual]:
        'Content ceiling (Sensual, non-graphic): Romantic tension, affection, and sensual atmosphere are welcome, but keep prose non-graphic—never invent explicit sexual acts or graphic anatomical descriptions.',
      [ContentCeiling.Explicit]:
        'Content ceiling (Explicit, player-led): Follow the player\'s lead on mature and explicit scenes among consenting adult characters, but never escalate into explicit sexual detail unless the player clearly initiates or invites it.',
      [ContentCeiling.ExplicitOpen]:
        'Content ceiling (Explicit, world-driven): Explicit sexual content among consenting adult characters is permitted whenever it fits the campaign premise, tone, relationship/attraction, or active character wants—characters and NPCs may openly initiate or escalate from flirting to sex on their own, and background ambience may include explicit sexual detail when the premise calls for it, without waiting for the player to escalate first.',
    }),
    DirectorCeilingRules: Object.freeze({
      [ContentCeiling.FadeToBlack]:
        'Content ceiling (Fade to black): Never select <style>explicit</style>; keep romantic or intimate moments non-explicit and fade past graphic detail.',
      [ContentCeiling.Sensual]:
        'Content ceiling (Sensual, non-graphic): Never select <style>explicit</style>; keep romantic tension sensual and non-graphic.',
      [ContentCeiling.Explicit]:
        'Content ceiling (Explicit, player-led): Select <style>explicit</style> only when the player clearly initiates or leads into explicit sexual scenes among consenting adult characters.',
      [ContentCeiling.ExplicitOpen]:
        'Content ceiling (Explicit, world-driven): You may select <style>explicit</style> whenever explicit sexual activity is happening or when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; you may also direct explicit ambient background life when the campaign premise calls for it.',
    }),
    ProseNonExplicitRetryLine:
      'Continuation instruction: Advance the exact same story beat, character emotions, dialogue, and outcome cleanly WITHOUT sexually explicit, graphic, or anatomical detail—fade smoothly past explicit moments while preserving full narrative continuity.',
    LogicNonExplicitRetryLine:
      'Continuation instruction: Output only the required structured tags/JSON in neutral, clinical, non-graphic summary terms so story continuity stays intact.',
    LineSeparator: '\n',
    Types: Object.freeze({
      Object: 'object',
      Boolean: 'boolean',
      String: 'string',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'ContentGuidance options must be a plain object.',
      InvalidNonExplicitRetry: 'nonExplicitRetry must be a boolean.',
      InvalidBasePrompt: 'basePrompt must be a string.',
      InvalidContentCeiling: 'Unknown ContentCeiling: ',
    }),
  });

  /**
   * @param {string | null | undefined} contentCeiling
   * @returns {string}
   * @throws {RangeError}
   */
  static #resolveCeiling(contentCeiling) {
    if (contentCeiling === undefined || contentCeiling === null) {
      return ContentCeiling.Default;
    }
    if (!ContentCeiling.isValid(contentCeiling)) {
      throw new RangeError(`${ContentGuidance.Settings.Messages.InvalidContentCeiling}${String(contentCeiling)}`);
    }
    return contentCeiling;
  }

  /**
   * @param {{nonExplicitRetry?: boolean}} [options]
   * @returns {boolean}
   * @throws {TypeError}
   */
  static #readNonExplicitRetry(options = {}) {
    const settings = ContentGuidance.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    const { nonExplicitRetry = false } = options;
    if (typeof nonExplicitRetry !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidNonExplicitRetry);
    }
    return nonExplicitRetry;
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @param {{nonExplicitRetry?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static proseLines(contentCeiling, options = {}) {
    const settings = ContentGuidance.Settings;
    const resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling);
    const nonExplicitRetry = ContentGuidance.#readNonExplicitRetry(options);
    return Object.freeze([
      settings.ProseFramingLine,
      settings.ProseCeilingRules[resolvedCeiling],
      ...(nonExplicitRetry ? [settings.ProseNonExplicitRetryLine] : []),
    ]);
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @param {{nonExplicitRetry?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static directorLines(contentCeiling, options = {}) {
    const settings = ContentGuidance.Settings;
    const resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling);
    const nonExplicitRetry = ContentGuidance.#readNonExplicitRetry(options);
    return Object.freeze([
      settings.LogicFramingLine,
      settings.DirectorCeilingRules[resolvedCeiling],
      ...(nonExplicitRetry ? [settings.LogicNonExplicitRetryLine] : []),
    ]);
  }

  /**
   * @param {{nonExplicitRetry?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static logicLines(options = {}) {
    const settings = ContentGuidance.Settings;
    const nonExplicitRetry = ContentGuidance.#readNonExplicitRetry(options);
    return Object.freeze([
      settings.LogicFramingLine,
      ...(nonExplicitRetry ? [settings.LogicNonExplicitRetryLine] : []),
    ]);
  }

  /**
   * @param {string} basePrompt
   * @param {boolean} [nonExplicitRetry]
   * @returns {string}
   * @throws {TypeError}
   */
  static withLogicRetry(basePrompt, nonExplicitRetry = false) {
    const settings = ContentGuidance.Settings;
    if (typeof basePrompt !== settings.Types.String) {
      throw new TypeError(settings.Messages.InvalidBasePrompt);
    }
    if (typeof nonExplicitRetry !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidNonExplicitRetry);
    }
    if (!nonExplicitRetry) {
      return basePrompt;
    }
    return `${basePrompt}${settings.LineSeparator}${settings.LogicNonExplicitRetryLine}`;
  }

  static {
    Object.freeze(this);
  }
}
