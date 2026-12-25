export const ImageProviderOptionView = Object.freeze({
  ModerationKey: 'moderation',
  SafetyToleranceKey: 'safety_tolerance',
  DefaultOptionValue: '',
  DefaultOptionLabel: 'Provider default',
  ModerationLabel: 'OpenAI image moderation',
  SafetyToleranceLabel: 'Black Forest Labs safety tolerance',
  HelperText: 'Sent only to models that accept it. The scene and avatar windows show when it is sent.',
  ModerationOptions: Object.freeze([
    Object.freeze({ value: '', label: 'Provider default' }),
    Object.freeze({ value: 'auto', label: 'Auto' }),
    Object.freeze({ value: 'low', label: 'Low' }),
  ]),
  SafetyToleranceOptions: Object.freeze([
    Object.freeze({ value: '', label: 'Provider default' }),
    Object.freeze({ value: '0', label: '0' }),
    Object.freeze({ value: '1', label: '1' }),
    Object.freeze({ value: '2', label: '2' }),
    Object.freeze({ value: '3', label: '3' }),
    Object.freeze({ value: '4', label: '4' }),
    Object.freeze({ value: '5', label: '5' }),
    Object.freeze({ value: '6', label: '6' }),
  ]),
  Settings: Object.freeze({
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',
    SentSuffix: ' sent: ',
    NoticeSeparator: ' · ',
  }),

  /**
   * @param {{catalog?: {openrouter?: ReadonlyArray<{id: string, imageProviderOptions?: ReadonlyArray<{providerSlug: string, optionKeys: ReadonlyArray<string>}>}>} | null, modelId?: string, settings?: {imageModeration?: string | null, imageSafetyTolerance?: number | null} | null}} [options]
   * @returns {string}
   */
  formatSentNotice(options = {}) {
    const viewSettings = ImageProviderOptionView.Settings;
    const safeOptions = options !== null && typeof options === viewSettings.ObjectType ? options : {};
    const {
      catalog = null,
      modelId = ImageProviderOptionView.DefaultOptionValue,
      settings = null,
    } = safeOptions;
    if (
      catalog === null ||
      catalog === undefined ||
      typeof catalog !== viewSettings.ObjectType ||
      !Array.isArray(catalog.openrouter) ||
      typeof modelId !== viewSettings.StringType ||
      settings === null ||
      settings === undefined ||
      typeof settings !== viewSettings.ObjectType
    ) {
      return ImageProviderOptionView.DefaultOptionValue;
    }
    const trimmedModelId = modelId.trim();
    if (trimmedModelId.length === viewSettings.Zero) {
      return ImageProviderOptionView.DefaultOptionValue;
    }
    const matchedModel = catalog.openrouter.find(
      (entry) => entry !== null && typeof entry === viewSettings.ObjectType && entry.id === trimmedModelId,
    ) ?? null;
    if (matchedModel === null || !Array.isArray(matchedModel.imageProviderOptions)) {
      return ImageProviderOptionView.DefaultOptionValue;
    }

    const activeOptionKeys = new Set();
    for (const providerEntry of matchedModel.imageProviderOptions) {
      if (
        providerEntry === null ||
        typeof providerEntry !== viewSettings.ObjectType ||
        !Array.isArray(providerEntry.optionKeys)
      ) {
        continue;
      }
      for (const optionKey of providerEntry.optionKeys) {
        if (typeof optionKey === viewSettings.StringType) {
          activeOptionKeys.add(optionKey);
        }
      }
    }

    const noticeParts = [];
    for (const optionKey of activeOptionKeys) {
      if (optionKey === ImageProviderOptionView.ModerationKey) {
        if (typeof settings.imageModeration === viewSettings.StringType) {
          const matchedOption = ImageProviderOptionView.ModerationOptions.find(
            (optionEntry) =>
              optionEntry.value !== ImageProviderOptionView.DefaultOptionValue &&
              optionEntry.value === settings.imageModeration,
          ) ?? null;
          if (matchedOption !== null) {
            noticeParts.push(
              `${ImageProviderOptionView.ModerationLabel}${viewSettings.SentSuffix}${matchedOption.label}`,
            );
          }
        }
      } else if (optionKey === ImageProviderOptionView.SafetyToleranceKey) {
        if (Number.isInteger(settings.imageSafetyTolerance)) {
          const toleranceText = String(settings.imageSafetyTolerance);
          const matchedOption = ImageProviderOptionView.SafetyToleranceOptions.find(
            (optionEntry) =>
              optionEntry.value !== ImageProviderOptionView.DefaultOptionValue &&
              optionEntry.value === toleranceText,
          ) ?? null;
          if (matchedOption !== null) {
            noticeParts.push(
              `${ImageProviderOptionView.SafetyToleranceLabel}${viewSettings.SentSuffix}${matchedOption.label}`,
            );
          }
        }
      }
    }

    return noticeParts.join(viewSettings.NoticeSeparator);
  },
});
