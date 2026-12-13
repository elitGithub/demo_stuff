export class AvatarPromptBuilder {
  static MaxPromptChars = 2000;
  static #CustomPresetId = 'custom';

  static StylePresets = Object.freeze([
    Object.freeze({
      id: 'painterly_fantasy',
      label: 'Painterly Fantasy',
      promptSuffix: 'Painterly fantasy portrait, rich brushwork, warm rim lighting, detailed face',
    }),
    Object.freeze({
      id: 'cinematic_portrait',
      label: 'Cinematic Portrait',
      promptSuffix: 'Cinematic portrait, dramatic film lighting, shallow depth of field, 85mm lens',
    }),
    Object.freeze({
      id: 'anime_cel',
      label: 'Anime / Cel',
      promptSuffix: 'Anime cel-shaded portrait, crisp linework, luminous shading, expressive eyes',
    }),
    Object.freeze({
      id: 'dark_oil',
      label: 'Dark Oil Painting',
      promptSuffix: 'Dark oil painting portrait, chiaroscuro lighting, textured canvas, moody palette',
    }),
    Object.freeze({
      id: 'photorealistic',
      label: 'Photorealistic',
      promptSuffix: 'Photorealistic studio portrait, natural skin texture, soft directional lighting, sharp focus',
    }),
    Object.freeze({
      id: AvatarPromptBuilder.#CustomPresetId,
      label: 'Custom',
      promptSuffix: '',
    }),
  ]);

  static #Numbers = Object.freeze({
    Zero: 0,
    One: 1,
    Three: 3,
    HalfDivisor: 2,
    MoodMaxChars: 180,
    ToneMaxChars: 140,
  });

  static #Copy = Object.freeze({
    Empty: '',
    Space: ' ',
    Comma: ',',
    Period: '.',
    DoublePeriod: '..',
    CommaSpace: ', ',
    SentenceSeparator: '. ',
    Ellipsis: '...',
    UnknownValue: '?',
    SubjectPrefix: 'Head-and-shoulders character portrait of ',
    SubjectDefault: 'Head-and-shoulders character portrait',
    AgePrefix: 'age ',
    HeightPrefix: 'height ',
    BuildPrefix: 'build: ',
    HairPrefix: 'hair: ',
    EyesPrefix: 'eyes: ',
    FacePrefix: 'face: ',
    FeaturesPrefix: 'features: ',
    MoodPrefix: 'expression and mood: ',
    TonePrefix: 'setting tone: ',
  });

  static #Type = Object.freeze({
    Object: 'object',
    String: 'string',
  });

  static #WhitespacePattern = /\s+/g;
  static #EndingPunctuationPattern = /[.!?]$/;
  static #TrailingCommaPattern = /,$/;

  /**
   * @param {unknown} rawValue
   * @returns {string}
   */
  static #cleanValue(rawValue) {
    if (typeof rawValue !== AvatarPromptBuilder.#Type.String) {
      return AvatarPromptBuilder.#Copy.Empty;
    }
    const normalized = rawValue.trim().replace(AvatarPromptBuilder.#WhitespacePattern, AvatarPromptBuilder.#Copy.Space);
    if (
      normalized.length === AvatarPromptBuilder.#Numbers.Zero ||
      normalized === AvatarPromptBuilder.#Copy.UnknownValue
    ) {
      return AvatarPromptBuilder.#Copy.Empty;
    }
    return normalized;
  }

  /**
   * @param {string} text
   * @param {number} maxChars
   * @returns {string}
   */
  static #truncateAtWord(text, maxChars) {
    if (maxChars <= AvatarPromptBuilder.#Numbers.Zero) {
      return AvatarPromptBuilder.#Copy.Empty;
    }
    if (text.length <= maxChars) {
      return text;
    }
    if (maxChars <= AvatarPromptBuilder.#Numbers.Three) {
      return text.slice(AvatarPromptBuilder.#Numbers.Zero, maxChars);
    }
    const budget = maxChars - AvatarPromptBuilder.#Numbers.Three;
    const sliced = text.slice(AvatarPromptBuilder.#Numbers.Zero, budget).trimEnd();
    const lastSpace = sliced.lastIndexOf(AvatarPromptBuilder.#Copy.Space);
    const trimmedWord = lastSpace >= Math.floor(budget / AvatarPromptBuilder.#Numbers.HalfDivisor)
      ? sliced.slice(AvatarPromptBuilder.#Numbers.Zero, lastSpace).trimEnd()
      : sliced;
    return `${trimmedWord}${AvatarPromptBuilder.#Copy.Ellipsis}`;
  }

  /**
   * @param {string} baseText
   * @param {string} suffixText
   * @returns {string}
   */
  static #joinWithClamp(baseText, suffixText) {
    if (suffixText.length === AvatarPromptBuilder.#Numbers.Zero) {
      return baseText.length <= AvatarPromptBuilder.MaxPromptChars
        ? baseText
        : AvatarPromptBuilder.#truncateAtWord(baseText, AvatarPromptBuilder.MaxPromptChars);
    }
    if (baseText.length === AvatarPromptBuilder.#Numbers.Zero) {
      return suffixText.slice(AvatarPromptBuilder.#Numbers.Zero, AvatarPromptBuilder.MaxPromptChars);
    }
    const normalizedBase = AvatarPromptBuilder.#TrailingCommaPattern.test(baseText)
      ? baseText.slice(AvatarPromptBuilder.#Numbers.Zero, baseText.length - AvatarPromptBuilder.#Numbers.One).trimEnd()
      : baseText;
    const separator = AvatarPromptBuilder.#EndingPunctuationPattern.test(normalizedBase)
      ? AvatarPromptBuilder.#Copy.Space
      : AvatarPromptBuilder.#Copy.SentenceSeparator;
    const combined = `${normalizedBase}${separator}${suffixText}`;
    if (combined.length <= AvatarPromptBuilder.MaxPromptChars) {
      return combined;
    }
    const remainingForBase = AvatarPromptBuilder.MaxPromptChars - separator.length - suffixText.length;
    if (remainingForBase <= AvatarPromptBuilder.#Numbers.Zero) {
      return suffixText.slice(AvatarPromptBuilder.#Numbers.Zero, AvatarPromptBuilder.MaxPromptChars);
    }
    const clampedBase = AvatarPromptBuilder.#truncateAtWord(normalizedBase, remainingForBase);
    return `${clampedBase}${separator}${suffixText}`;
  }

  /**
   * @param {string} stylePresetId
   * @returns {Readonly<{id: string, label: string, promptSuffix: string}> | null}
   */
  static #findPreset(stylePresetId) {
    return AvatarPromptBuilder.StylePresets.find((preset) => preset.id === stylePresetId) ?? null;
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #stripTrailingSeparator(text) {
    const trimmed = text.trimEnd();
    if (trimmed.endsWith(AvatarPromptBuilder.#Copy.Ellipsis)) {
      return trimmed;
    }
    if (
      trimmed.endsWith(AvatarPromptBuilder.#Copy.Comma) ||
      (trimmed.endsWith(AvatarPromptBuilder.#Copy.Period) &&
        !trimmed.endsWith(AvatarPromptBuilder.#Copy.DoublePeriod))
    ) {
      return trimmed
        .slice(AvatarPromptBuilder.#Numbers.Zero, trimmed.length - AvatarPromptBuilder.#Numbers.One)
        .trimEnd();
    }
    return trimmed;
  }

  /**
   * @param {unknown} promptText
   * @returns {string}
   */
  static detectStylePreset(promptText) {
    const trimmed = typeof promptText === AvatarPromptBuilder.#Type.String
      ? promptText.trim()
      : AvatarPromptBuilder.#Copy.Empty;
    if (trimmed.length === AvatarPromptBuilder.#Numbers.Zero) {
      return AvatarPromptBuilder.#CustomPresetId;
    }
    for (const preset of AvatarPromptBuilder.StylePresets) {
      if (
        preset.promptSuffix.length > AvatarPromptBuilder.#Numbers.Zero &&
        trimmed.endsWith(preset.promptSuffix)
      ) {
        return preset.id;
      }
    }
    return AvatarPromptBuilder.#CustomPresetId;
  }

  /**
   * @param {{character?: object | null, campaign?: object | null, stylePresetId?: string}} [options]
   * @returns {string}
   */
  static build({ character = null, campaign = null, stylePresetId = 'painterly_fantasy' } = {}) {
    const validCharacter = character !== null && typeof character === AvatarPromptBuilder.#Type.Object
      ? character
      : null;
    const validCard = validCharacter !== null &&
      validCharacter.card !== null &&
      typeof validCharacter.card === AvatarPromptBuilder.#Type.Object
      ? validCharacter.card
      : {};
    const validCampaign = campaign !== null && typeof campaign === AvatarPromptBuilder.#Type.Object
      ? campaign
      : null;

    const charName = AvatarPromptBuilder.#cleanValue(validCharacter?.name);
    const parts = [
      charName.length > AvatarPromptBuilder.#Numbers.Zero
        ? `${AvatarPromptBuilder.#Copy.SubjectPrefix}${charName}`
        : AvatarPromptBuilder.#Copy.SubjectDefault,
    ];

    const fieldSpecs = [
      [validCard.age, AvatarPromptBuilder.#Copy.AgePrefix],
      [validCard.height, AvatarPromptBuilder.#Copy.HeightPrefix],
      [validCard.body, AvatarPromptBuilder.#Copy.BuildPrefix],
      [validCard.hair, AvatarPromptBuilder.#Copy.HairPrefix],
      [validCard.eyes, AvatarPromptBuilder.#Copy.EyesPrefix],
      [validCard.face, AvatarPromptBuilder.#Copy.FacePrefix],
      [validCard.features, AvatarPromptBuilder.#Copy.FeaturesPrefix],
    ];
    for (const [rawField, prefix] of fieldSpecs) {
      const cleaned = AvatarPromptBuilder.#cleanValue(rawField);
      if (cleaned.length > AvatarPromptBuilder.#Numbers.Zero) {
        parts.push(`${prefix}${cleaned}`);
      }
    }

    const mood = AvatarPromptBuilder.#cleanValue(validCard.personalitySummary);
    if (mood.length > AvatarPromptBuilder.#Numbers.Zero) {
      parts.push(
        `${AvatarPromptBuilder.#Copy.MoodPrefix}${AvatarPromptBuilder.#truncateAtWord(mood, AvatarPromptBuilder.#Numbers.MoodMaxChars)}`,
      );
    }

    const rawPremise = AvatarPromptBuilder.#cleanValue(validCampaign?.premise);
    const rawStyleNotes = AvatarPromptBuilder.#cleanValue(validCampaign?.styleNotes);
    const toneSource = rawPremise.length > AvatarPromptBuilder.#Numbers.Zero ? rawPremise : rawStyleNotes;
    if (toneSource.length > AvatarPromptBuilder.#Numbers.Zero) {
      parts.push(
        `${AvatarPromptBuilder.#Copy.TonePrefix}${AvatarPromptBuilder.#truncateAtWord(toneSource, AvatarPromptBuilder.#Numbers.ToneMaxChars)}`,
      );
    }

    const baseText = parts.join(AvatarPromptBuilder.#Copy.CommaSpace);
    const preset = AvatarPromptBuilder.#findPreset(stylePresetId) ??
      AvatarPromptBuilder.StylePresets[AvatarPromptBuilder.#Numbers.Zero];
    return AvatarPromptBuilder.#joinWithClamp(baseText, preset.promptSuffix);
  }

  /**
   * @param {string} currentPrompt
   * @param {string} previousStyleId
   * @param {string} nextStyleId
   * @returns {string}
   */
  static swapStyleSuffix(currentPrompt, previousStyleId, nextStyleId) {
    const trimmed = typeof currentPrompt === AvatarPromptBuilder.#Type.String
      ? currentPrompt.trim()
      : AvatarPromptBuilder.#Copy.Empty;
    const prevPreset = AvatarPromptBuilder.#findPreset(previousStyleId);
    const nextPreset = AvatarPromptBuilder.#findPreset(nextStyleId);
    const prevSuffix = prevPreset !== null ? prevPreset.promptSuffix : AvatarPromptBuilder.#Copy.Empty;
    const nextSuffix = nextPreset !== null ? nextPreset.promptSuffix : AvatarPromptBuilder.#Copy.Empty;

    let baseText = trimmed;
    if (prevSuffix.length > AvatarPromptBuilder.#Numbers.Zero && baseText.endsWith(prevSuffix)) {
      const withoutSuffix = baseText.slice(AvatarPromptBuilder.#Numbers.Zero, baseText.length - prevSuffix.length);
      baseText = AvatarPromptBuilder.#stripTrailingSeparator(withoutSuffix);
    } else if (nextSuffix.length > AvatarPromptBuilder.#Numbers.Zero && baseText.endsWith(nextSuffix)) {
      return AvatarPromptBuilder.#joinWithClamp(
        AvatarPromptBuilder.#stripTrailingSeparator(
          baseText.slice(AvatarPromptBuilder.#Numbers.Zero, baseText.length - nextSuffix.length),
        ),
        nextSuffix,
      );
    }

    return AvatarPromptBuilder.#joinWithClamp(baseText, nextSuffix);
  }
}
