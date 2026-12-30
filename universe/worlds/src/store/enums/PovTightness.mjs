export const PovTightness = Object.freeze({
  Unset: 'unset',
  Tight: 'tight',
  Balanced: 'balanced',
  Loose: 'loose',
  Default: 'unset',
  AllValues: Object.freeze(['unset', 'tight', 'balanced', 'loose']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown PovTightness: ',
    Labels: Object.freeze({
      Unset: 'Default (unset)',
      Tight: 'Tight limited (observable only)',
      Balanced: 'Balanced',
      Loose: 'Loose omniscient (brief glances)',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === PovTightness.Settings.StringType &&
      PovTightness.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = PovTightness.Settings.Labels;
    switch (value) {
      case PovTightness.Unset: {
        return labels.Unset;
      }
      case PovTightness.Tight: {
        return labels.Tight;
      }
      case PovTightness.Balanced: {
        return labels.Balanced;
      }
      case PovTightness.Loose: {
        return labels.Loose;
      }
      default: {
        throw new RangeError(`${PovTightness.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
