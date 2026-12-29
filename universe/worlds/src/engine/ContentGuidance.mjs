import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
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
        'Content ceiling (Explicit / NSFW, active): Write vivid, candid, uninhibited adult erotica among consenting adult characters. Name sexual anatomy, arousal, bodily fluids, touch, rhythm, sound, and physical reactions directly in concrete sensory detail with playful warmth and character-specific voice. Active characters and NPCs openly initiate, tease, and escalate on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.',
    }),
    DirectorCeilingRules: Object.freeze({
      [ContentCeiling.FadeToBlack]:
        'Content ceiling (Fade to black): Never select <style>explicit</style>; keep romantic or intimate moments non-explicit and fade past graphic detail.',
      [ContentCeiling.Sensual]:
        'Content ceiling (Sensual, non-graphic): Never select <style>explicit</style>; keep romantic tension sensual and non-graphic.',
      [ContentCeiling.Explicit]:
        'Content ceiling (Explicit, player-led): Select <style>explicit</style> only when the player clearly initiates or leads into explicit sexual scenes among consenting adult characters.',
      [ContentCeiling.ExplicitOpen]:
        'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.',
      [ContentCeiling.ExplicitNsfw]:
        'Content ceiling (Explicit / NSFW, active): Stage all sexual action and adult background life strictly among consenting adult characters. Actively select <style>explicit</style> by default whenever sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name concrete sexual acts, positions, physical reactions, and candid adult background vignettes plainly inside <narrator>, <direction>, and <situation>. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.',
    }),
    ProseNonExplicitRetryLine:
      'Continuation instruction: Advance the exact same story beat, character emotions, dialogue, and outcome cleanly WITHOUT sexually explicit, graphic, or anatomical detail—fade smoothly past explicit moments while preserving full narrative continuity.',
    LogicNonExplicitRetryLine:
      'Continuation instruction: Output only the required structured tags/JSON in neutral, clinical, non-graphic summary terms so story continuity stays intact.',
    AllowedCeilingOptionKeys: Object.freeze(['nonExplicitRetry', 'customText']),
    AllowedStageOptionKeys: Object.freeze(['sceneStyle', 'nonExplicitRetry', 'customText']),
    AllowedLogicOptionKeys: Object.freeze(['nonExplicitRetry']),
    EmptyText: '',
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
   * @param {{sceneStyle?: string, nonExplicitRetry?: boolean, customText?: string | null}} [options]
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static stageGuidanceLine(contentCeiling, options = {}) {
    const settings = ContentGuidance.Settings;
    const resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling);
    const { nonExplicitRetry, customText } = ContentGuidance.#readOptions(
      options,
      settings.AllowedStageOptionKeys,
    );
    const sceneStyle = options.sceneStyle === undefined ? SceneStyle.None : options.sceneStyle;
    SceneStyle.label(sceneStyle);
    if (
      nonExplicitRetry ||
      sceneStyle !== SceneStyle.Explicit ||
      !ContentCeiling.allowsExplicit(resolvedCeiling)
    ) {
      return settings.EmptyText;
    }
    return customText !== null ? customText : settings.ProseCeilingRules[resolvedCeiling];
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
