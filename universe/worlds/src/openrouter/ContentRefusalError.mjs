export class ContentRefusalError extends Error {
  static Settings = Object.freeze({
    Name: 'ContentRefusalError',
    DefaultMessagePrefix: 'Model refused to generate content for stage ',
    DefaultMessageFallback: 'Model refused to generate content.',
    ModelsLabel: ' (tried: ',
    ModelsSuffix: ')',
    ModelsSeparator: ', ',
    NonExplicitSuffix: '; non-explicit retry also refused',
    Period: '.',
    EmptyText: '',
    Zero: 0,
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
    }),
  });

  /**
   * @param {unknown} rawList
   * @returns {ReadonlyArray<string>}
   */
  static #normalizeStringList(rawList) {
    const settings = ContentRefusalError.Settings;
    if (!Array.isArray(rawList)) {
      return Object.freeze([]);
    }
    return Object.freeze(
      rawList
        .filter(
          (entry) =>
            typeof entry === settings.Types.String &&
            entry.trim().length > settings.Zero,
        )
        .map((entry) => entry.trim()),
    );
  }

  /**
   * @param {{message?: string | null, stage?: string | null, reason?: string | null, attemptedModels?: ReadonlyArray<string>, attemptedNonExplicit?: boolean, spendIds?: ReadonlyArray<string>}} [options]
   */
  constructor(options = {}) {
    const settings = ContentRefusalError.Settings;
    const normalizedOptions =
      options !== null && typeof options === settings.Types.Object && !Array.isArray(options)
        ? options
        : {};
    const stage =
      typeof normalizedOptions.stage === settings.Types.String &&
      normalizedOptions.stage.trim().length > settings.Zero
        ? normalizedOptions.stage.trim()
        : null;
    const reason =
      typeof normalizedOptions.reason === settings.Types.String &&
      normalizedOptions.reason.trim().length > settings.Zero
        ? normalizedOptions.reason.trim()
        : null;
    const attemptedModels = ContentRefusalError.#normalizeStringList(normalizedOptions.attemptedModels);
    const spendIds = ContentRefusalError.#normalizeStringList(normalizedOptions.spendIds);
    const attemptedNonExplicit = Boolean(normalizedOptions.attemptedNonExplicit);

    let resolvedMessage;
    if (
      typeof normalizedOptions.message === settings.Types.String &&
      normalizedOptions.message.trim().length > settings.Zero
    ) {
      resolvedMessage = normalizedOptions.message.trim();
    } else if (stage !== null) {
      const nonExplicitClause = attemptedNonExplicit ? settings.NonExplicitSuffix : settings.EmptyText;
      const modelsClause = attemptedModels.length > settings.Zero
        ? `${settings.ModelsLabel}${attemptedModels.join(settings.ModelsSeparator)}${nonExplicitClause}${settings.ModelsSuffix}`
        : settings.EmptyText;
      resolvedMessage = `${settings.DefaultMessagePrefix}${stage}${modelsClause}${settings.Period}`;
    } else {
      resolvedMessage = settings.DefaultMessageFallback;
    }

    super(resolvedMessage);
    this.name = settings.Name;
    this.retryable = false;
    this.isContentRefusal = true;
    this.stage = stage;
    this.reason = reason;
    this.attemptedModels = attemptedModels;
    this.attemptedNonExplicit = attemptedNonExplicit;
    this.spendIds = spendIds;
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  static is(error) {
    return (
      error instanceof ContentRefusalError ||
      (error instanceof Error && error.name === ContentRefusalError.Settings.Name)
    );
  }

  static {
    Object.freeze(this);
  }
}
