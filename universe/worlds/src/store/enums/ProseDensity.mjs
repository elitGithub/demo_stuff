export const ProseDensity = Object.freeze({
  Unset: 'unset',
  Sparse: 'sparse',
  Balanced: 'balanced',
  Dense: 'dense',
  Default: 'unset',
  Inherit: 'inherit',
  AllValues: Object.freeze(['unset', 'sparse', 'balanced', 'dense']),
  OverrideValues: Object.freeze(['inherit', 'sparse', 'balanced', 'dense']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown ProseDensity: ',
    UnknownOverrideMessage: 'Unknown ProseDensity override: ',
    Labels: Object.freeze({
      Unset: 'Default (unset)',
      Sparse: 'Sparse (lean)',
      Balanced: 'Balanced',
      Dense: 'Dense (atmospheric)',
      Inherit: 'Inherit campaign',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === ProseDensity.Settings.StringType &&
      ProseDensity.AllValues.includes(value)
    );
  },

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValidOverride(value) {
    return (
      typeof value === ProseDensity.Settings.StringType &&
      ProseDensity.OverrideValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ProseDensity.Settings.Labels;
    switch (value) {
      case ProseDensity.Unset: {
        return labels.Unset;
      }
      case ProseDensity.Sparse: {
        return labels.Sparse;
      }
      case ProseDensity.Balanced: {
        return labels.Balanced;
      }
      case ProseDensity.Dense: {
        return labels.Dense;
      }
      default: {
        throw new RangeError(`${ProseDensity.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  overrideLabel(value) {
    if (value === ProseDensity.Inherit) {
      return ProseDensity.Settings.Labels.Inherit;
    }
    if (value !== ProseDensity.Unset && ProseDensity.isValidOverride(value)) {
      return ProseDensity.label(value);
    }
    throw new RangeError(`${ProseDensity.Settings.UnknownOverrideMessage}${String(value)}`);
  },
});
