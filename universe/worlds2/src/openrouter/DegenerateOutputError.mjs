export class DegenerateOutputError extends Error {
  static Settings = Object.freeze({
    Name: 'DegenerateOutputError',
    StatusCode: 502,
    DefaultMessagePrefix: 'Model ',
    DefaultMessageInfix: ' returned malformed output (',
    DefaultMessageSuffix: ').',
    DefaultMessageNoReasonSuffix: ' returned malformed output.',
    DefaultMessageFallback: 'Model returned malformed output.',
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
    const settings = DegenerateOutputError.Settings;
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
   * @param {{message?: string | null, stage?: string | null, model?: string | null, reason?: string | null, attemptedModels?: ReadonlyArray<string>, spendIds?: ReadonlyArray<string>}} [options]
   */
  constructor(options = {}) {
    const settings = DegenerateOutputError.Settings;
    const normalizedOptions =
      options !== null && typeof options === settings.Types.Object && !Array.isArray(options)
        ? options
        : {};
    const stage =
      typeof normalizedOptions.stage === settings.Types.String &&
      normalizedOptions.stage.trim().length > settings.Zero
        ? normalizedOptions.stage.trim()
        : null;
    const model =
      typeof normalizedOptions.model === settings.Types.String &&
      normalizedOptions.model.trim().length > settings.Zero
        ? normalizedOptions.model.trim()
        : null;
    const reason =
      typeof normalizedOptions.reason === settings.Types.String &&
      normalizedOptions.reason.trim().length > settings.Zero
        ? normalizedOptions.reason.trim()
        : null;
    const attemptedModels = DegenerateOutputError.#normalizeStringList(normalizedOptions.attemptedModels);
    const spendIds = DegenerateOutputError.#normalizeStringList(normalizedOptions.spendIds);

    let resolvedMessage;
    if (
      typeof normalizedOptions.message === settings.Types.String &&
      normalizedOptions.message.trim().length > settings.Zero
    ) {
      resolvedMessage = normalizedOptions.message.trim();
    } else if (model !== null && reason !== null) {
      resolvedMessage = `${settings.DefaultMessagePrefix}${model}${settings.DefaultMessageInfix}${reason}${settings.DefaultMessageSuffix}`;
    } else if (model !== null) {
      resolvedMessage = `${settings.DefaultMessagePrefix}${model}${settings.DefaultMessageNoReasonSuffix}`;
    } else {
      resolvedMessage = settings.DefaultMessageFallback;
    }

    super(resolvedMessage);
    this.name = settings.Name;
    this.retryable = false;
    this.isDegenerateOutput = true;
    this.statusCode = settings.StatusCode;
    this.stage = stage;
    this.model = model;
    this.reason = reason;
    this.attemptedModels = attemptedModels;
    this.spendIds = spendIds;
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  static is(error) {
    return (
      error instanceof DegenerateOutputError ||
      (error instanceof Error && error.name === DegenerateOutputError.Settings.Name)
    );
  }

  static {
    Object.freeze(this);
  }
}
