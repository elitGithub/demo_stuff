export class ProseDialOptions {
  static Density = Object.freeze({
    Unset: 'unset',
    Sparse: 'sparse',
    Balanced: 'balanced',
    Dense: 'dense',
    Inherit: 'inherit',
  });

  static Register = Object.freeze({
    Unset: 'unset',
    Plain: 'plain',
    Conversational: 'conversational',
    Hardboiled: 'hardboiled',
    Literary: 'literary',
    Ornate: 'ornate',
  });

  static ShowTell = Object.freeze({
    Unset: 'unset',
    StrictShow: 'strict_show',
    Balanced: 'balanced',
    DirectTell: 'direct_tell',
    Inherit: 'inherit',
  });

  static PovTightness = Object.freeze({
    Unset: 'unset',
    Tight: 'tight',
    Balanced: 'balanced',
    Loose: 'loose',
  });

  static DensityOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.Density.Unset, label: 'Default (unset)' }),
    Object.freeze({ value: ProseDialOptions.Density.Sparse, label: 'Sparse (lean)' }),
    Object.freeze({ value: ProseDialOptions.Density.Balanced, label: 'Balanced' }),
    Object.freeze({ value: ProseDialOptions.Density.Dense, label: 'Dense (atmospheric)' }),
  ]);

  static RegisterOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.Register.Unset, label: 'Default (unset)' }),
    Object.freeze({ value: ProseDialOptions.Register.Plain, label: 'Plain (modern everyday)' }),
    Object.freeze({ value: ProseDialOptions.Register.Conversational, label: 'Conversational' }),
    Object.freeze({ value: ProseDialOptions.Register.Hardboiled, label: 'Hardboiled (punchy)' }),
    Object.freeze({ value: ProseDialOptions.Register.Literary, label: 'Literary' }),
    Object.freeze({ value: ProseDialOptions.Register.Ornate, label: 'Ornate (high fantasy)' }),
  ]);

  static ShowTellOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.ShowTell.Unset, label: 'Default (unset)' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.StrictShow, label: 'Strict show (action & dialogue)' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.Balanced, label: 'Balanced' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.DirectTell, label: 'Direct tell (brisk summary ok)' }),
  ]);

  static PovTightnessOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.PovTightness.Unset, label: 'Default (unset)' }),
    Object.freeze({ value: ProseDialOptions.PovTightness.Tight, label: 'Tight limited (observable only)' }),
    Object.freeze({ value: ProseDialOptions.PovTightness.Balanced, label: 'Balanced' }),
    Object.freeze({ value: ProseDialOptions.PovTightness.Loose, label: 'Loose omniscient (brief glances)' }),
  ]);

  static DensityOverrideOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.Density.Inherit, label: 'Inherit campaign' }),
    Object.freeze({ value: ProseDialOptions.Density.Sparse, label: 'Sparse (lean)' }),
    Object.freeze({ value: ProseDialOptions.Density.Balanced, label: 'Balanced' }),
    Object.freeze({ value: ProseDialOptions.Density.Dense, label: 'Dense (atmospheric)' }),
  ]);

  static ShowTellOverrideOptions = Object.freeze([
    Object.freeze({ value: ProseDialOptions.ShowTell.Inherit, label: 'Inherit campaign' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.StrictShow, label: 'Strict show (action & dialogue)' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.Balanced, label: 'Balanced' }),
    Object.freeze({ value: ProseDialOptions.ShowTell.DirectTell, label: 'Direct tell (brisk summary ok)' }),
  ]);

  static DialField = Object.freeze({
    StyleAnchor: 'styleAnchor',
    ProseDensity: 'proseDensity',
    VocabularyRegister: 'vocabularyRegister',
    ShowTell: 'showTell',
    PovTightness: 'povTightness',
    GenreFlavor: 'genreFlavor',
    AvoidWords: 'avoidWords',
    SessionFocus: 'sessionFocus',
  });

  static DialKeys = Object.freeze([
    ProseDialOptions.DialField.StyleAnchor,
    ProseDialOptions.DialField.ProseDensity,
    ProseDialOptions.DialField.VocabularyRegister,
    ProseDialOptions.DialField.ShowTell,
    ProseDialOptions.DialField.PovTightness,
    ProseDialOptions.DialField.GenreFlavor,
    ProseDialOptions.DialField.AvoidWords,
    ProseDialOptions.DialField.SessionFocus,
  ]);

  static LiveDialKeys = Object.freeze([
    ProseDialOptions.DialField.ProseDensity,
    ProseDialOptions.DialField.ShowTell,
    ProseDialOptions.DialField.PovTightness,
    ProseDialOptions.DialField.SessionFocus,
  ]);

  static ProfileField = Object.freeze({
    Text: 'text',
    ProseDensity: 'proseDensity',
    ShowTell: 'showTell',
    ProseSample: 'proseSample',
  });

  static Limits = Object.freeze({
    MaxStyleAnchorLength: 200,
    MaxGenreFlavorLength: 300,
    MaxSessionFocusLength: 300,
    MaxAvoidWordsLength: 400,
    MaxAvoidWordCount: 20,
    MaxAvoidWordTermLength: 40,
    MaxSceneStyleTextLength: 2000,
    MaxSceneStyleSampleLength: 2000,
  });

  static StarterPresets = Object.freeze([
    Object.freeze({
      id: 'plain_modern',
      label: 'Plain Modern',
      token: 'slate',
      dials: Object.freeze({
        styleAnchor: '',
        proseDensity: ProseDialOptions.Density.Balanced,
        vocabularyRegister: ProseDialOptions.Register.Plain,
        showTell: ProseDialOptions.ShowTell.Balanced,
        povTightness: ProseDialOptions.PovTightness.Tight,
        genreFlavor: 'Contemporary everyday fiction: grounded dialogue, realistic stakes, natural pacing.',
      }),
    }),
    Object.freeze({
      id: 'sparse_noir',
      label: 'Sparse Action / Noir',
      token: 'coral',
      dials: Object.freeze({
        styleAnchor: '',
        proseDensity: ProseDialOptions.Density.Sparse,
        vocabularyRegister: ProseDialOptions.Register.Hardboiled,
        showTell: ProseDialOptions.ShowTell.StrictShow,
        povTightness: ProseDialOptions.PovTightness.Tight,
        genreFlavor: 'Noir & action: crisp momentum, moral ambiguity, sharp sensory cues.',
      }),
    }),
    Object.freeze({
      id: 'lush_fantasy',
      label: 'Lush High Fantasy',
      token: 'indigo',
      dials: Object.freeze({
        styleAnchor: '',
        proseDensity: ProseDialOptions.Density.Dense,
        vocabularyRegister: ProseDialOptions.Register.Ornate,
        showTell: ProseDialOptions.ShowTell.StrictShow,
        povTightness: ProseDialOptions.PovTightness.Balanced,
        genreFlavor: 'High fantasy: atmospheric world texture, weight of history, vivid sensory detail.',
      }),
    }),
    Object.freeze({
      id: 'cozy_slice',
      label: 'Cozy Slice-of-Life',
      token: 'sage',
      dials: Object.freeze({
        styleAnchor: '',
        proseDensity: ProseDialOptions.Density.Balanced,
        vocabularyRegister: ProseDialOptions.Register.Conversational,
        showTell: ProseDialOptions.ShowTell.Balanced,
        povTightness: ProseDialOptions.PovTightness.Tight,
        genreFlavor: 'Cozy slice-of-life: low stakes, warm banter, found family, everyday comfort.',
      }),
    }),
    Object.freeze({
      id: 'direct_explicit',
      label: 'Direct Uninhibited Explicit',
      token: 'rose',
      dials: Object.freeze({
        styleAnchor: '',
        proseDensity: ProseDialOptions.Density.Dense,
        vocabularyRegister: ProseDialOptions.Register.Plain,
        showTell: ProseDialOptions.ShowTell.StrictShow,
        povTightness: ProseDialOptions.PovTightness.Tight,
        genreFlavor: 'Candid adult fiction: direct physical clarity, playful warmth, character-driven chemistry.',
      }),
    }),
  ]);

  static #Sets = Object.freeze({
    Density: new Set(ProseDialOptions.DensityOptions.map((option) => option.value)),
    Register: new Set(ProseDialOptions.RegisterOptions.map((option) => option.value)),
    ShowTell: new Set(ProseDialOptions.ShowTellOptions.map((option) => option.value)),
    PovTightness: new Set(ProseDialOptions.PovTightnessOptions.map((option) => option.value)),
    DensityOverride: new Set(ProseDialOptions.DensityOverrideOptions.map((option) => option.value)),
    ShowTellOverride: new Set(ProseDialOptions.ShowTellOverrideOptions.map((option) => option.value)),
    EnumDialKeys: new Set([
      ProseDialOptions.DialField.ProseDensity,
      ProseDialOptions.DialField.VocabularyRegister,
      ProseDialOptions.DialField.ShowTell,
      ProseDialOptions.DialField.PovTightness,
    ]),
  });

  static #Config = Object.freeze({
    Empty: '',
    Zero: 0,
    One: 1,
    StringType: 'string',
    ObjectType: 'object',
    AllDefaultLabel: 'All default',
    ActiveSuffix: ' active',
    SingleLineForbiddenPattern: /[\p{Cc}\u2028\u2029<>]/u,
    AvoidWordsForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029<>]/u,
    AvoidWordsSplitPattern: /[,;\r\n\t]+/,
    MultilineForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
    Labels: Object.freeze({
      StyleAnchor: 'Style anchor',
      GenreFlavor: 'Genre flavor',
      SessionFocus: 'Session focus',
      SceneStyleText: 'Scene style text',
      SceneStyleSample: 'Scene style prose sample',
    }),
    Errors: Object.freeze({
      InvalidProseDensity: 'Prose density selection is invalid.',
      InvalidVocabularyRegister: 'Vocabulary register selection is invalid.',
      InvalidShowTell: 'Show / tell selection is invalid.',
      InvalidPovTightness: 'POV tightness selection is invalid.',
      InvalidDensityOverride: 'Scene density override is invalid.',
      InvalidShowTellOverride: 'Scene show / tell override is invalid.',
      WellFormedSuffix: ' must be well-formed text.',
      SingleLineForbiddenSuffix: ' must not contain <, >, or control characters.',
      MultilineForbiddenSuffix: ' must not contain NUL or control characters.',
      MaxLengthPrefix: ' must be at most ',
      MaxLengthSuffix: ' characters.',
      AvoidWordsWellFormed: 'Avoid words must be well-formed text.',
      AvoidWordsForbidden: 'Avoid words must not contain <, >, NUL, or control characters.',
      AvoidWordsLength: `Avoid words must be at most ${ProseDialOptions.Limits.MaxAvoidWordsLength} characters.`,
      AvoidWordsCount: `Avoid words must contain at most ${ProseDialOptions.Limits.MaxAvoidWordCount} terms.`,
      AvoidWordsTermLength: `Each avoid-word term must be at most ${ProseDialOptions.Limits.MaxAvoidWordTermLength} characters.`,
    }),
  });

  /**
   * @returns {Readonly<{styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string}>}
   */
  static defaultDialValues() {
    return Object.freeze({
      styleAnchor: ProseDialOptions.#Config.Empty,
      proseDensity: ProseDialOptions.Density.Unset,
      vocabularyRegister: ProseDialOptions.Register.Unset,
      showTell: ProseDialOptions.ShowTell.Unset,
      povTightness: ProseDialOptions.PovTightness.Unset,
      genreFlavor: ProseDialOptions.#Config.Empty,
      avoidWords: ProseDialOptions.#Config.Empty,
      sessionFocus: ProseDialOptions.#Config.Empty,
    });
  }

  /**
   * @param {unknown} [source]
   * @returns {{styleAnchor: string, proseDensity: string, vocabularyRegister: string, showTell: string, povTightness: string, genreFlavor: string, avoidWords: string, sessionFocus: string}}
   */
  static normalizeDialValues(source = null) {
    const cfg = ProseDialOptions.#Config;
    const sets = ProseDialOptions.#Sets;
    const record = source !== null && typeof source === cfg.ObjectType && !Array.isArray(source)
      ? source
      : {};
    return {
      styleAnchor: typeof record.styleAnchor === cfg.StringType ? record.styleAnchor : cfg.Empty,
      proseDensity: sets.Density.has(record.proseDensity) ? record.proseDensity : ProseDialOptions.Density.Unset,
      vocabularyRegister: sets.Register.has(record.vocabularyRegister)
        ? record.vocabularyRegister
        : ProseDialOptions.Register.Unset,
      showTell: sets.ShowTell.has(record.showTell) ? record.showTell : ProseDialOptions.ShowTell.Unset,
      povTightness: sets.PovTightness.has(record.povTightness)
        ? record.povTightness
        : ProseDialOptions.PovTightness.Unset,
      genreFlavor: typeof record.genreFlavor === cfg.StringType ? record.genreFlavor : cfg.Empty,
      avoidWords: typeof record.avoidWords === cfg.StringType ? record.avoidWords : cfg.Empty,
      sessionFocus: typeof record.sessionFocus === cfg.StringType ? record.sessionFocus : cfg.Empty,
    };
  }

  /**
   * @param {Record<string, unknown> | null | undefined} values
   * @param {ReadonlyArray<string>} [keys]
   * @returns {number}
   */
  static countActiveDials(values, keys = ProseDialOptions.DialKeys) {
    const cfg = ProseDialOptions.#Config;
    const sets = ProseDialOptions.#Sets;
    if (values === null || values === undefined || typeof values !== cfg.ObjectType) {
      return cfg.Zero;
    }
    let activeCount = cfg.Zero;
    for (const dialKey of keys) {
      const rawValue = values[dialKey];
      if (typeof rawValue !== cfg.StringType) {
        continue;
      }
      if (sets.EnumDialKeys.has(dialKey)) {
        if (rawValue !== ProseDialOptions.Density.Unset) {
          activeCount += cfg.One;
        }
      } else if (rawValue.trim().length > cfg.Zero) {
        activeCount += cfg.One;
      }
    }
    return activeCount;
  }

  /**
   * @param {number} activeCount
   * @returns {string}
   */
  static formatActiveBadge(activeCount) {
    const cfg = ProseDialOptions.#Config;
    return activeCount > cfg.Zero
      ? `${activeCount}${cfg.ActiveSuffix}`
      : cfg.AllDefaultLabel;
  }

  /**
   * @param {Record<string, unknown> | null | undefined} values
   * @returns {{field: string, message: string} | null}
   */
  static validateProseDials(values) {
    const cfg = ProseDialOptions.#Config;
    const sets = ProseDialOptions.#Sets;
    const limits = ProseDialOptions.Limits;
    const fields = ProseDialOptions.DialField;
    const record = values !== null && values !== undefined && typeof values === cfg.ObjectType
      ? values
      : ProseDialOptions.defaultDialValues();

    const styleAnchorError = ProseDialOptions.#validateSingleLineField(
      record.styleAnchor,
      cfg.Labels.StyleAnchor,
      limits.MaxStyleAnchorLength,
    );
    if (styleAnchorError !== null) {
      return { field: fields.StyleAnchor, message: styleAnchorError };
    }

    const proseDensity = record.proseDensity === undefined ? ProseDialOptions.Density.Unset : record.proseDensity;
    if (!sets.Density.has(proseDensity)) {
      return { field: fields.ProseDensity, message: cfg.Errors.InvalidProseDensity };
    }

    const vocabularyRegister = record.vocabularyRegister === undefined
      ? ProseDialOptions.Register.Unset
      : record.vocabularyRegister;
    if (!sets.Register.has(vocabularyRegister)) {
      return { field: fields.VocabularyRegister, message: cfg.Errors.InvalidVocabularyRegister };
    }

    const showTell = record.showTell === undefined ? ProseDialOptions.ShowTell.Unset : record.showTell;
    if (!sets.ShowTell.has(showTell)) {
      return { field: fields.ShowTell, message: cfg.Errors.InvalidShowTell };
    }

    const povTightness = record.povTightness === undefined ? ProseDialOptions.PovTightness.Unset : record.povTightness;
    if (!sets.PovTightness.has(povTightness)) {
      return { field: fields.PovTightness, message: cfg.Errors.InvalidPovTightness };
    }

    const genreFlavorError = ProseDialOptions.#validateSingleLineField(
      record.genreFlavor,
      cfg.Labels.GenreFlavor,
      limits.MaxGenreFlavorLength,
    );
    if (genreFlavorError !== null) {
      return { field: fields.GenreFlavor, message: genreFlavorError };
    }

    const sessionFocusError = ProseDialOptions.#validateSingleLineField(
      record.sessionFocus,
      cfg.Labels.SessionFocus,
      limits.MaxSessionFocusLength,
    );
    if (sessionFocusError !== null) {
      return { field: fields.SessionFocus, message: sessionFocusError };
    }

    const rawAvoidWords = record.avoidWords === undefined ? cfg.Empty : record.avoidWords;
    if (typeof rawAvoidWords !== cfg.StringType || !rawAvoidWords.isWellFormed()) {
      return { field: fields.AvoidWords, message: cfg.Errors.AvoidWordsWellFormed };
    }
    if (Array.from(rawAvoidWords).length > limits.MaxAvoidWordsLength) {
      return { field: fields.AvoidWords, message: cfg.Errors.AvoidWordsLength };
    }
    if (cfg.AvoidWordsForbiddenPattern.test(rawAvoidWords)) {
      return { field: fields.AvoidWords, message: cfg.Errors.AvoidWordsForbidden };
    }
    const seenLower = new Set();
    for (const part of rawAvoidWords.split(cfg.AvoidWordsSplitPattern)) {
      const trimmed = part.trim();
      if (trimmed.length === cfg.Zero) {
        continue;
      }
      if (Array.from(trimmed).length > limits.MaxAvoidWordTermLength) {
        return { field: fields.AvoidWords, message: cfg.Errors.AvoidWordsTermLength };
      }
      const lowerKey = trimmed.toLowerCase();
      if (seenLower.has(lowerKey)) {
        continue;
      }
      seenLower.add(lowerKey);
      if (seenLower.size > limits.MaxAvoidWordCount) {
        return { field: fields.AvoidWords, message: cfg.Errors.AvoidWordsCount };
      }
    }

    return null;
  }

  /**
   * @param {Record<string, unknown> | null | undefined} profile
   * @returns {{field: string, message: string} | null}
   */
  static validateSceneStyleProfile(profile) {
    const cfg = ProseDialOptions.#Config;
    const sets = ProseDialOptions.#Sets;
    const limits = ProseDialOptions.Limits;
    const fields = ProseDialOptions.ProfileField;
    const record = profile !== null && profile !== undefined && typeof profile === cfg.ObjectType
      ? profile
      : {};

    const textError = ProseDialOptions.#validateMultilineField(
      record.text,
      cfg.Labels.SceneStyleText,
      limits.MaxSceneStyleTextLength,
    );
    if (textError !== null) {
      return { field: fields.Text, message: textError };
    }

    const proseDensity = record.proseDensity === undefined ? ProseDialOptions.Density.Inherit : record.proseDensity;
    if (!sets.DensityOverride.has(proseDensity)) {
      return { field: fields.ProseDensity, message: cfg.Errors.InvalidDensityOverride };
    }

    const showTell = record.showTell === undefined ? ProseDialOptions.ShowTell.Inherit : record.showTell;
    if (!sets.ShowTellOverride.has(showTell)) {
      return { field: fields.ShowTell, message: cfg.Errors.InvalidShowTellOverride };
    }

    const sampleError = ProseDialOptions.#validateMultilineField(
      record.proseSample,
      cfg.Labels.SceneStyleSample,
      limits.MaxSceneStyleSampleLength,
    );
    if (sampleError !== null) {
      return { field: fields.ProseSample, message: sampleError };
    }

    return null;
  }

  /**
   * @param {{value: string, defaultText: string}} styleOption
   * @param {Record<string, unknown> | null | undefined} [profilesMap]
   * @param {Record<string, unknown> | null | undefined} [fallbackTextsMap]
   * @returns {{text: string, proseDensity: string, showTell: string, proseSample: string}}
   */
  static normalizeSceneStyleProfile(styleOption, profilesMap = null, fallbackTextsMap = null) {
    const cfg = ProseDialOptions.#Config;
    const sets = ProseDialOptions.#Sets;
    const rawProfile = profilesMap !== null && profilesMap !== undefined && typeof profilesMap === cfg.ObjectType
      ? profilesMap[styleOption.value]
      : null;
    const rawFallbackText = fallbackTextsMap !== null && fallbackTextsMap !== undefined && typeof fallbackTextsMap === cfg.ObjectType
      ? fallbackTextsMap[styleOption.value]
      : null;
    if (rawProfile !== null && rawProfile !== undefined && typeof rawProfile === cfg.ObjectType && !Array.isArray(rawProfile)) {
      return {
        text: typeof rawProfile.text === cfg.StringType
          ? rawProfile.text
          : (typeof rawFallbackText === cfg.StringType ? rawFallbackText : styleOption.defaultText),
        proseDensity: sets.DensityOverride.has(rawProfile.proseDensity)
          ? rawProfile.proseDensity
          : ProseDialOptions.Density.Inherit,
        showTell: sets.ShowTellOverride.has(rawProfile.showTell)
          ? rawProfile.showTell
          : ProseDialOptions.ShowTell.Inherit,
        proseSample: typeof rawProfile.proseSample === cfg.StringType ? rawProfile.proseSample : cfg.Empty,
      };
    }
    return {
      text: typeof rawFallbackText === cfg.StringType ? rawFallbackText : styleOption.defaultText,
      proseDensity: ProseDialOptions.Density.Inherit,
      showTell: ProseDialOptions.ShowTell.Inherit,
      proseSample: cfg.Empty,
    };
  }

  /**
   * @param {{defaultText: string}} styleOption
   * @param {{text: string, proseDensity: string, showTell: string, proseSample: string}} profile
   * @returns {boolean}
   */
  static isProfileCustomized(styleOption, profile) {
    const cfg = ProseDialOptions.#Config;
    return (
      profile.text !== styleOption.defaultText ||
      profile.proseDensity !== ProseDialOptions.Density.Inherit ||
      profile.showTell !== ProseDialOptions.ShowTell.Inherit ||
      profile.proseSample.trim().length > cfg.Zero
    );
  }

  /**
   * @param {{text: string, proseDensity: string, showTell: string, proseSample: string}} firstProfile
   * @param {{text: string, proseDensity: string, showTell: string, proseSample: string}} secondProfile
   * @returns {boolean}
   */
  static areProfilesEqual(firstProfile, secondProfile) {
    return (
      firstProfile.text === secondProfile.text &&
      firstProfile.proseDensity === secondProfile.proseDensity &&
      firstProfile.showTell === secondProfile.showTell &&
      firstProfile.proseSample === secondProfile.proseSample
    );
  }

  /**
   * @param {unknown} rawValue
   * @param {string} label
   * @param {number} maxLength
   * @returns {string | null}
   */
  static #validateSingleLineField(rawValue, label, maxLength) {
    const cfg = ProseDialOptions.#Config;
    const text = rawValue === undefined ? cfg.Empty : rawValue;
    if (typeof text !== cfg.StringType || !text.isWellFormed()) {
      return `${label}${cfg.Errors.WellFormedSuffix}`;
    }
    if (cfg.SingleLineForbiddenPattern.test(text)) {
      return `${label}${cfg.Errors.SingleLineForbiddenSuffix}`;
    }
    if (Array.from(text).length > maxLength) {
      return `${label}${cfg.Errors.MaxLengthPrefix}${maxLength}${cfg.Errors.MaxLengthSuffix}`;
    }
    return null;
  }

  /**
   * @param {unknown} rawValue
   * @param {string} label
   * @param {number} maxLength
   * @returns {string | null}
   */
  static #validateMultilineField(rawValue, label, maxLength) {
    const cfg = ProseDialOptions.#Config;
    const text = rawValue === undefined ? cfg.Empty : rawValue;
    if (typeof text !== cfg.StringType || !text.isWellFormed()) {
      return `${label}${cfg.Errors.WellFormedSuffix}`;
    }
    if (cfg.MultilineForbiddenPattern.test(text)) {
      return `${label}${cfg.Errors.MultilineForbiddenSuffix}`;
    }
    if (Array.from(text).length > maxLength) {
      return `${label}${cfg.Errors.MaxLengthPrefix}${maxLength}${cfg.Errors.MaxLengthSuffix}`;
    }
    return null;
  }

  static {
    Object.freeze(this);
  }
}
