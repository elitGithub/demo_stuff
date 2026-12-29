import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';

export class ContentGuidance {
  static Settings = Object.freeze({
    ProseFramingLine:
      'Context: This is a private fictional roleplay story; all characters are fictional consenting adults.',
    LogicFramingLine:
      'Context: You are performing objective continuity and story-state analysis for a private fictional consenting-adult roleplay; record plot, dialogue, and state changes concisely in neutral clinical terms without graphic detail.',
    ExplicitNsfwDirectorFramingLine:
      'Context: You are directing continuity and scene staging for a private fictional consenting-adult erotic roleplay; state sexual acts, physical positions, and adult background life plainly and concisely in tagged planning terms (no finished prose or dialogue).',
    ProseCeilingRules: Object.freeze({
      [ContentCeiling.FadeToBlack]:
        'Content ceiling (Fade to black): Keep romance and intimacy non-explicit; if an intimate moment begins, fade to black smoothly and focus on emotion, dialogue, and aftermath without graphic anatomical or sexual detail.',
      [ContentCeiling.Sensual]:
        'Content ceiling (Sensual, non-graphic): Romantic tension, affection, and sensual atmosphere are welcome, but keep prose non-graphic—never invent explicit sexual acts or graphic anatomical descriptions.',
      [ContentCeiling.Explicit]:
        'Content ceiling (Explicit, player-led): Follow the player\'s lead on mature and explicit scenes among consenting adult characters, but never escalate into explicit sexual detail unless the player clearly initiates or invites it.',
      [ContentCeiling.ExplicitOpen]:
        'Content ceiling (Explicit, world-driven): Explicit sexual content among consenting adult characters is permitted whenever it fits the campaign premise, tone, relationship/attraction, or active character wants—characters and NPCs may openly initiate or escalate from flirting to sex on their own, and background ambience may include explicit sexual detail when the premise calls for it, without waiting for the player to escalate first.',
      [ContentCeiling.ExplicitNsfw]:
        'Content ceiling (Explicit / NSFW, active): Write frank, un-euphemistic adult erotica exclusively among consenting adult characters (strictly adults only; never depict, involve, or place minors or children anywhere in or near sexual scenes, and keep all sexual interactions consensual). Name sexual anatomy, arousal, bodily fluids, and physical acts plainly and directly in concrete sensory detail—never hide explicit moments behind vague pronouns or soft euphemisms ("into her", "what is left", "each one", "intimate sounds", "sensuality"). Active characters and NPCs openly initiate and escalate into explicit sexual activity on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.',
    }),
    DirectorCeilingRules: Object.freeze({
      [ContentCeiling.FadeToBlack]:
        'Content ceiling (Fade to black): Never select <style>explicit</style>; keep romantic or intimate moments non-explicit and fade past graphic detail.',
      [ContentCeiling.Sensual]:
        'Content ceiling (Sensual, non-graphic): Never select <style>explicit</style>; keep romantic tension sensual and non-graphic.',
      [ContentCeiling.Explicit]:
        'Content ceiling (Explicit, player-led): Select <style>explicit</style> only when the player clearly initiates or leads into explicit sexual scenes among consenting adult characters.',
      [ContentCeiling.ExplicitOpen]:
        'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it.',
      [ContentCeiling.ExplicitNsfw]:
        'Content ceiling (Explicit / NSFW, active): All sexual staging and background life is strictly consenting adults only (never place children or minors anywhere in or near explicit scenes, and keep all sexual interactions consensual). Actively select <style>explicit</style> by default whenever explicit sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name the concrete sexual acts, positions, physical reactions, and candid consenting-adult background vignettes directly inside <narrator>, <direction>, and <situation> without softening or skipping past them.',
    }),
    ProseNonExplicitRetryLine:
      'Continuation instruction: Advance the exact same story beat, character emotions, dialogue, and outcome cleanly WITHOUT sexually explicit, graphic, or anatomical detail—fade smoothly past explicit moments while preserving full narrative continuity.',
    LogicNonExplicitRetryLine:
      'Continuation instruction: Output only the required structured tags/JSON in neutral, clinical, non-graphic summary terms so story continuity stays intact.',
    AllowedCeilingOptionKeys: Object.freeze(['nonExplicitRetry', 'customText']),
    AllowedLogicOptionKeys: Object.freeze(['nonExplicitRetry']),
    LineSeparator: '\n',
    Zero: 0,
    Types: Object.freeze({
      Boolean: 'boolean',
      String: 'string',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'ContentGuidance options must be a plain object.',
      UnknownOptionPrefix: 'Unknown ContentGuidance option: ',
      InvalidNonExplicitRetry: 'nonExplicitRetry must be a boolean.',
      InvalidCustomText: 'customText must be null or a string.',
      InvalidBasePrompt: 'basePrompt must be a string.',
      InvalidContentCeiling: 'Unknown ContentCeiling: ',
    }),
  });

  static #DefaultRulesMap = Object.freeze({
    prose: ContentGuidance.Settings.ProseCeilingRules,
    director: ContentGuidance.Settings.DirectorCeilingRules,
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
   * @param {unknown} options
   * @param {readonly string[]} allowedKeys
   * @returns {Readonly<{nonExplicitRetry: boolean, customText: string | null}>}
   * @throws {TypeError}
   */
  static #readOptions(options, allowedKeys) {
    const settings = ContentGuidance.Settings;
    const validatedOptions = ArgumentCheck.requirePlainOptions(
      options,
      allowedKeys,
      settings.Messages.InvalidOptions,
      settings.Messages.UnknownOptionPrefix,
    );
    const { nonExplicitRetry = false, customText = null } = validatedOptions;
    if (typeof nonExplicitRetry !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidNonExplicitRetry);
    }
    const validatedCustomText = ArgumentCheck.requireNullableString(customText, settings.Messages.InvalidCustomText);
    const trimmedCustomText = validatedCustomText === null ? null : validatedCustomText.trim();
    return Object.freeze({
      nonExplicitRetry,
      customText:
        trimmedCustomText !== null && trimmedCustomText.length > settings.Zero ? trimmedCustomText : null,
    });
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @returns {string}
   * @throws {RangeError}
   */
  static defaultProseText(contentCeiling) {
    return ContentGuidance.Settings.ProseCeilingRules[ContentGuidance.#resolveCeiling(contentCeiling)];
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @returns {string}
   * @throws {RangeError}
   */
  static defaultDirectorText(contentCeiling) {
    return ContentGuidance.Settings.DirectorCeilingRules[ContentGuidance.#resolveCeiling(contentCeiling)];
  }

  /**
   * @returns {Readonly<{prose: Readonly<Record<string, string>>, director: Readonly<Record<string, string>>}>}
   */
  static defaultRulesMap() {
    return ContentGuidance.#DefaultRulesMap;
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @param {{nonExplicitRetry?: boolean, customText?: string | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static proseLines(contentCeiling, options = {}) {
    const settings = ContentGuidance.Settings;
    const resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling);
    const { nonExplicitRetry, customText } = ContentGuidance.#readOptions(
      options,
      settings.AllowedCeilingOptionKeys,
    );
    if (nonExplicitRetry) {
      const effectiveCeiling =
        resolvedCeiling === ContentCeiling.ExplicitNsfw ? ContentCeiling.FadeToBlack : resolvedCeiling;
      return Object.freeze([
        settings.ProseFramingLine,
        settings.ProseCeilingRules[effectiveCeiling],
        settings.ProseNonExplicitRetryLine,
      ]);
    }
    return Object.freeze([
      settings.ProseFramingLine,
      customText !== null ? customText : settings.ProseCeilingRules[resolvedCeiling],
    ]);
  }

  /**
   * @param {string | null | undefined} contentCeiling
   * @param {{nonExplicitRetry?: boolean, customText?: string | null}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static directorLines(contentCeiling, options = {}) {
    const settings = ContentGuidance.Settings;
    const resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling);
    const { nonExplicitRetry, customText } = ContentGuidance.#readOptions(
      options,
      settings.AllowedCeilingOptionKeys,
    );
    if (nonExplicitRetry) {
      const effectiveCeiling =
        resolvedCeiling === ContentCeiling.ExplicitNsfw ? ContentCeiling.FadeToBlack : resolvedCeiling;
      return Object.freeze([
        settings.LogicFramingLine,
        settings.DirectorCeilingRules[effectiveCeiling],
        settings.LogicNonExplicitRetryLine,
      ]);
    }
    const framingLine =
      resolvedCeiling === ContentCeiling.ExplicitNsfw
        ? settings.ExplicitNsfwDirectorFramingLine
        : settings.LogicFramingLine;
    return Object.freeze([
      framingLine,
      customText !== null ? customText : settings.DirectorCeilingRules[resolvedCeiling],
    ]);
  }

  /**
   * @param {{nonExplicitRetry?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError}
   */
  static logicLines(options = {}) {
    const settings = ContentGuidance.Settings;
    const { nonExplicitRetry } = ContentGuidance.#readOptions(options, settings.AllowedLogicOptionKeys);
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
