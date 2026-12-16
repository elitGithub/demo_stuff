export class VisualStylePresets {
  static DefaultStylePreset = 'painterly_fantasy';
  static CustomPresetId = 'custom';
  static DefaultAspectRatio = '16:9';
  static MaxCustomStyleChars = 500;
  static NegativeGuardrail = 'No text, no speech bubbles, no UI overlays, no captions, no watermarks.';

  static Presets = Object.freeze([
    Object.freeze({
      id: 'painterly_fantasy',
      label: 'Painterly Fantasy',
      portraitSuffix: 'Painterly fantasy portrait, rich brushwork, warm rim lighting, detailed face',
      sceneSuffix: 'Painterly fantasy illustration, rich brushwork, atmospheric rim lighting, expressive composition',
    }),
    Object.freeze({
      id: 'cinematic_portrait',
      label: 'Cinematic',
      portraitSuffix: 'Cinematic portrait, dramatic film lighting, shallow depth of field, 85mm lens',
      sceneSuffix: 'Cinematic film still, dramatic lighting, shallow depth of field, 35mm cinema lens',
    }),
    Object.freeze({
      id: 'anime_cel',
      label: 'Anime / Cel',
      portraitSuffix: 'Anime cel-shaded portrait, crisp linework, luminous shading, expressive eyes',
      sceneSuffix: 'Anime cel-shaded key visual, crisp linework, luminous shading, detailed background art',
    }),
    Object.freeze({
      id: 'dark_oil',
      label: 'Dark Oil Painting',
      portraitSuffix: 'Dark oil painting portrait, chiaroscuro lighting, textured canvas, moody palette',
      sceneSuffix: 'Dark oil painting illustration, chiaroscuro lighting, textured canvas, moody rich palette',
    }),
    Object.freeze({
      id: 'photorealistic',
      label: 'Photorealistic',
      portraitSuffix: 'Photorealistic studio portrait, natural skin texture, soft directional lighting, sharp focus',
      sceneSuffix: 'Photorealistic cinematic still, natural textures, directional lighting, sharp depth of field',
    }),
    Object.freeze({
      id: 'custom',
      label: 'Custom',
      portraitSuffix: '',
      sceneSuffix: '',
    }),
  ]);

  static AspectRatios = Object.freeze([
    Object.freeze({ value: '16:9', label: '16:9 Widescreen' }),
    Object.freeze({ value: '4:3', label: '4:3 Classic' }),
    Object.freeze({ value: '1:1', label: '1:1 Square' }),
    Object.freeze({ value: '3:4', label: '3:4 Portrait' }),
    Object.freeze({ value: '9:16', label: '9:16 Vertical' }),
  ]);

  static #PresetById = Object.freeze(
    new Map(VisualStylePresets.Presets.map((preset) => [preset.id, preset])),
  );

  static #AspectRatioSet = Object.freeze(
    new Set(VisualStylePresets.AspectRatios.map((ratio) => ratio.value)),
  );

  static #Settings = Object.freeze({
    Empty: '',
    Space: ' ',
    Period: '.',
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',
    EndingPunctuationPattern: /[.!?]$/,
    NulBytePattern: /\0/,
  });

  /**
   * @param {unknown} presetId
   * @returns {boolean}
   */
  static isValidStylePreset(presetId) {
    return typeof presetId === VisualStylePresets.#Settings.StringType &&
      VisualStylePresets.#PresetById.has(presetId);
  }

  /**
   * @param {unknown} aspectRatio
   * @returns {boolean}
   */
  static isValidAspectRatio(aspectRatio) {
    return typeof aspectRatio === VisualStylePresets.#Settings.StringType &&
      VisualStylePresets.#AspectRatioSet.has(aspectRatio);
  }

  /**
   * @param {unknown} rawVisualStyle
   * @returns {Readonly<{stylePreset: string, customStyle: string, aspectRatio: string}>}
   */
  static normalizeVisualStyle(rawVisualStyle) {
    const cfg = VisualStylePresets.#Settings;
    const source = rawVisualStyle !== null &&
      typeof rawVisualStyle === cfg.ObjectType &&
      !Array.isArray(rawVisualStyle)
      ? rawVisualStyle
      : null;
    const stylePreset = source !== null && VisualStylePresets.isValidStylePreset(source.stylePreset)
      ? source.stylePreset
      : VisualStylePresets.DefaultStylePreset;
    let customStyle = cfg.Empty;
    if (
      source !== null &&
      typeof source.customStyle === cfg.StringType &&
      !cfg.NulBytePattern.test(source.customStyle)
    ) {
      const trimmedCustom = source.customStyle.trim();
      if (trimmedCustom.length <= VisualStylePresets.MaxCustomStyleChars) {
        customStyle = trimmedCustom;
      }
    }
    const aspectRatio = source !== null && VisualStylePresets.isValidAspectRatio(source.aspectRatio)
      ? source.aspectRatio
      : VisualStylePresets.DefaultAspectRatio;
    return Object.freeze({
      stylePreset,
      customStyle,
      aspectRatio,
    });
  }

  /**
   * @param {{stylePreset?: string, customStyle?: string}} [options]
   * @returns {string}
   */
  static resolveSceneStyleSuffix({
    stylePreset = VisualStylePresets.DefaultStylePreset,
    customStyle = VisualStylePresets.#Settings.Empty,
  } = {}) {
    const cfg = VisualStylePresets.#Settings;
    const resolvedPreset = VisualStylePresets.isValidStylePreset(stylePreset)
      ? VisualStylePresets.#PresetById.get(stylePreset)
      : VisualStylePresets.#PresetById.get(VisualStylePresets.DefaultStylePreset);
    const rawParts = [];
    if (
      resolvedPreset !== undefined &&
      resolvedPreset.id !== VisualStylePresets.CustomPresetId &&
      resolvedPreset.sceneSuffix.length > cfg.Zero
    ) {
      rawParts.push(resolvedPreset.sceneSuffix);
    }
    const trimmedCustom = typeof customStyle === cfg.StringType
      ? customStyle.trim()
      : cfg.Empty;
    if (trimmedCustom.length > cfg.Zero) {
      rawParts.push(trimmedCustom);
    }
    rawParts.push(VisualStylePresets.NegativeGuardrail);
    const punctuatedParts = rawParts.map((part) => {
      return cfg.EndingPunctuationPattern.test(part)
        ? part
        : `${part}${cfg.Period}`;
    });
    return punctuatedParts.join(cfg.Space);
  }
}
