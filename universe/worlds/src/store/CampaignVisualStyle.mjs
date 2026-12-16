import { AvatarImage } from './AvatarImage.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { PlainObjectCheck } from './PlainObjectCheck.mjs';
import { ImageAspectRatio } from './enums/ImageAspectRatio.mjs';
import { VisualStylePreset } from './enums/VisualStylePreset.mjs';

export class CampaignVisualStyle {
  static Settings = Object.freeze({
    AllowedKeys: Object.freeze(['stylePreset', 'customStyle', 'aspectRatio']),
    AllowedNormalizeOptionKeys: Object.freeze(['strict']),
    AllowedComposeOptionKeys: Object.freeze(['referenceLegend', 'scenePrompt', 'styleSuffix', 'maxChars']),
    MaxCustomStyleChars: 500,
    DefaultStylePreset: VisualStylePreset.PainterlyFantasy,
    DefaultAspectRatio: ImageAspectRatio.Wide16x9,
    NegativeGuardrail: 'No text, no speech bubbles, no UI overlays, no captions, no watermarks.',
    Zero: 0,
    EmptyText: '',
    Space: ' ',
    Period: '.',
    BlockSeparator: '\n\n',
    StringType: 'string',
    BooleanType: 'boolean',
    NulBytePattern: /\0/,
    EndingPunctuationPattern: /[.!?]$/,
    WhitespaceCharPattern: /\s/,
    TrailingWordBoundaryPattern: /\s+\S*$/,
    Labels: Object.freeze({
      VisualStyle: 'visualStyle',
      NormalizeOptions: 'CampaignVisualStyle.normalize options',
      ComposeOptions: 'CampaignVisualStyle.composeFinalPrompt options',
    }),
    Messages: Object.freeze({
      UnknownKeyPrefix: 'Unsupported ',
      UnknownKeyJoin: ' key: ',
      StrictBoolean: 'strict must be a boolean.',
      StylePresetType: 'visualStyle.stylePreset must be a string.',
      CustomStyleType: 'visualStyle.customStyle must be a string.',
      CustomStyleNul: 'visualStyle.customStyle must not contain NUL characters.',
      CustomStyleLength: 'visualStyle.customStyle must be at most 500 characters.',
      AspectRatioType: 'visualStyle.aspectRatio must be a string.',
      ReferenceLegendType: 'referenceLegend must be a string.',
      ScenePromptType: 'scenePrompt must be a string.',
      ScenePromptEmpty: 'scenePrompt must be a non-empty string.',
      StyleSuffixType: 'styleSuffix must be a string.',
      MaxCharsInvalid: 'maxChars must be a positive integer.',
      StyleSuffixExceedsMax: 'styleSuffix exceeds maxChars.',
    }),
  });

  /**
   * @returns {Readonly<{stylePreset: string, customStyle: string, aspectRatio: string}>}
   */
  static defaults() {
    const settings = CampaignVisualStyle.Settings;
    return Object.freeze({
      stylePreset: settings.DefaultStylePreset,
      customStyle: settings.EmptyText,
      aspectRatio: settings.DefaultAspectRatio,
    });
  }

  /**
   * @param {unknown} rawValue
   * @param {{strict?: boolean}} [options]
   * @returns {Readonly<{stylePreset: string, customStyle: string, aspectRatio: string}>}
   * @throws {TypeError | RangeError}
   */
  static normalize(rawValue, options = {}) {
    const settings = CampaignVisualStyle.Settings;
    const messages = settings.Messages;
    CampaignVisualStyle.#assertAllowedPlainObject(
      options,
      settings.Labels.NormalizeOptions,
      settings.AllowedNormalizeOptionKeys,
    );
    const { strict = true } = options;
    if (typeof strict !== settings.BooleanType) {
      throw new TypeError(messages.StrictBoolean);
    }

    if (rawValue === undefined || rawValue === null) {
      return CampaignVisualStyle.defaults();
    }

    if (!strict) {
      if (!EncounterConfig.isPlainObject(rawValue)) {
        return CampaignVisualStyle.defaults();
      }
      const stylePreset = typeof rawValue.stylePreset === settings.StringType &&
        VisualStylePreset.AllValues.includes(rawValue.stylePreset)
        ? rawValue.stylePreset
        : settings.DefaultStylePreset;
      let customStyle = settings.EmptyText;
      if (
        typeof rawValue.customStyle === settings.StringType &&
        !settings.NulBytePattern.test(rawValue.customStyle)
      ) {
        const trimmedCustom = rawValue.customStyle.trim();
        if (trimmedCustom.length <= settings.MaxCustomStyleChars) {
          customStyle = trimmedCustom;
        }
      }
      const aspectRatio = typeof rawValue.aspectRatio === settings.StringType &&
        ImageAspectRatio.AllValues.includes(rawValue.aspectRatio)
        ? rawValue.aspectRatio
        : settings.DefaultAspectRatio;
      return Object.freeze({
        stylePreset,
        customStyle,
        aspectRatio,
      });
    }

    CampaignVisualStyle.#assertAllowedPlainObject(
      rawValue,
      settings.Labels.VisualStyle,
      settings.AllowedKeys,
    );

    let stylePreset = settings.DefaultStylePreset;
    if (rawValue.stylePreset !== undefined) {
      if (typeof rawValue.stylePreset !== settings.StringType) {
        throw new TypeError(messages.StylePresetType);
      }
      VisualStylePreset.label(rawValue.stylePreset);
      stylePreset = rawValue.stylePreset;
    }

    let customStyle = settings.EmptyText;
    if (rawValue.customStyle !== undefined) {
      if (typeof rawValue.customStyle !== settings.StringType) {
        throw new TypeError(messages.CustomStyleType);
      }
      if (settings.NulBytePattern.test(rawValue.customStyle)) {
        throw new RangeError(messages.CustomStyleNul);
      }
      const trimmedCustom = rawValue.customStyle.trim();
      if (trimmedCustom.length > settings.MaxCustomStyleChars) {
        throw new RangeError(messages.CustomStyleLength);
      }
      customStyle = trimmedCustom;
    }

    let aspectRatio = settings.DefaultAspectRatio;
    if (rawValue.aspectRatio !== undefined) {
      if (typeof rawValue.aspectRatio !== settings.StringType) {
        throw new TypeError(messages.AspectRatioType);
      }
      ImageAspectRatio.label(rawValue.aspectRatio);
      aspectRatio = rawValue.aspectRatio;
    }

    return Object.freeze({
      stylePreset,
      customStyle,
      aspectRatio,
    });
  }

  /**
   * @param {unknown} visualStyle
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static resolveStyleSuffix(visualStyle) {
    const settings = CampaignVisualStyle.Settings;
    const normalized = CampaignVisualStyle.normalize(visualStyle);
    const rawParts = [];
    if (normalized.stylePreset !== VisualStylePreset.Custom) {
      const presetSuffix = VisualStylePreset.sceneSuffix(normalized.stylePreset);
      if (presetSuffix.length > settings.Zero) {
        rawParts.push(presetSuffix);
      }
    }
    if (normalized.customStyle.length > settings.Zero) {
      rawParts.push(normalized.customStyle);
    }
    rawParts.push(settings.NegativeGuardrail);

    const punctuatedParts = rawParts.map((part) => {
      return settings.EndingPunctuationPattern.test(part)
        ? part
        : `${part}${settings.Period}`;
    });
    return punctuatedParts.join(settings.Space);
  }

  /**
   * @param {{referenceLegend?: string, scenePrompt: string, styleSuffix?: string, maxChars?: number}} options
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static composeFinalPrompt(options) {
    const settings = CampaignVisualStyle.Settings;
    const messages = settings.Messages;
    CampaignVisualStyle.#assertAllowedPlainObject(
      options,
      settings.Labels.ComposeOptions,
      settings.AllowedComposeOptionKeys,
    );

    const {
      referenceLegend = settings.EmptyText,
      scenePrompt,
      styleSuffix = settings.EmptyText,
      maxChars = AvatarImage.Settings.MaxScenePromptChars,
    } = options;

    if (typeof referenceLegend !== settings.StringType) {
      throw new TypeError(messages.ReferenceLegendType);
    }
    if (typeof scenePrompt !== settings.StringType) {
      throw new TypeError(messages.ScenePromptType);
    }
    if (typeof styleSuffix !== settings.StringType) {
      throw new TypeError(messages.StyleSuffixType);
    }
    if (!Number.isInteger(maxChars) || maxChars <= settings.Zero) {
      throw new RangeError(messages.MaxCharsInvalid);
    }

    const trimmedLegend = referenceLegend.trim();
    const trimmedStyle = styleSuffix.trim();
    let trimmedScene = scenePrompt.trim();
    if (trimmedScene.length === settings.Zero) {
      throw new RangeError(messages.ScenePromptEmpty);
    }
    if (trimmedStyle.length > maxChars) {
      throw new RangeError(messages.StyleSuffixExceedsMax);
    }

    if (trimmedStyle.length > settings.Zero && trimmedScene.endsWith(trimmedStyle)) {
      trimmedScene = trimmedScene
        .slice(settings.Zero, trimmedScene.length - trimmedStyle.length)
        .trimEnd();
    }

    const separator = settings.BlockSeparator;
    const fullParts = [trimmedLegend, trimmedScene, trimmedStyle].filter(
      (part) => part.length > settings.Zero,
    );
    const fullPrompt = fullParts.join(separator);
    if (fullPrompt.length <= maxChars) {
      return fullPrompt;
    }

    const legendSeparatorLength = trimmedLegend.length > settings.Zero ? separator.length : settings.Zero;
    const styleSeparatorLength = trimmedStyle.length > settings.Zero ? separator.length : settings.Zero;
    const availableForScene = maxChars - trimmedLegend.length - trimmedStyle.length - legendSeparatorLength - styleSeparatorLength;

    if (availableForScene > settings.Zero && trimmedScene.length > settings.Zero) {
      const truncatedScene = CampaignVisualStyle.#truncateAtWordBoundary(trimmedScene, availableForScene);
      const clampedParts = [trimmedLegend, truncatedScene, trimmedStyle].filter(
        (part) => part.length > settings.Zero,
      );
      return clampedParts.join(separator);
    }

    if (trimmedLegend.length === settings.Zero) {
      return trimmedStyle;
    }
    if (trimmedStyle.length === settings.Zero) {
      return CampaignVisualStyle.#truncateAtWordBoundary(trimmedLegend, maxChars);
    }

    const legendBudget = maxChars - trimmedStyle.length - separator.length;
    if (legendBudget <= settings.Zero) {
      return trimmedStyle;
    }
    if (trimmedLegend.length <= legendBudget) {
      return `${trimmedLegend}${separator}${trimmedStyle}`;
    }
    const truncatedLegend = CampaignVisualStyle.#truncateAtWordBoundary(trimmedLegend, legendBudget);
    return truncatedLegend.length > settings.Zero
      ? `${truncatedLegend}${separator}${trimmedStyle}`
      : trimmedStyle;
  }

  /**
   * @param {string} text
   * @param {number} maxLength
   * @returns {string}
   */
  static #truncateAtWordBoundary(text, maxLength) {
    const settings = CampaignVisualStyle.Settings;
    let candidate = text.slice(settings.Zero, maxLength);
    const nextChar = text.charAt(maxLength);
    if (nextChar.length > settings.Zero && !settings.WhitespaceCharPattern.test(nextChar)) {
      const boundaryIndex = candidate.search(settings.TrailingWordBoundaryPattern);
      if (boundaryIndex > settings.Zero) {
        candidate = candidate.slice(settings.Zero, boundaryIndex);
      }
    }
    return candidate.trimEnd();
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlyArray<string>} allowedKeys
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertAllowedPlainObject(value, label, allowedKeys) {
    const messages = CampaignVisualStyle.Settings.Messages;
    PlainObjectCheck.assert(value, label);
    const allowedSet = new Set(allowedKeys);
    for (const key of Object.keys(value)) {
      if (!allowedSet.has(key)) {
        throw new TypeError(`${messages.UnknownKeyPrefix}${label}${messages.UnknownKeyJoin}${key}`);
      }
    }
  }
}
