export const ImageProviderOptionKey = Object.freeze({
  Moderation: 'moderation',
  SafetyTolerance: 'safety_tolerance',
  AllValues: Object.freeze(['moderation', 'safety_tolerance']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown ImageProviderOptionKey: ',
    Labels: Object.freeze({
      Moderation: 'OpenAI image moderation',
      SafetyTolerance: 'Black Forest Labs safety tolerance',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ImageProviderOptionKey.Settings.Labels;
    switch (value) {
      case ImageProviderOptionKey.Moderation: {
        return labels.Moderation;
      }
      case ImageProviderOptionKey.SafetyTolerance: {
        return labels.SafetyTolerance;
      }
      default: {
        throw new RangeError(`${ImageProviderOptionKey.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
