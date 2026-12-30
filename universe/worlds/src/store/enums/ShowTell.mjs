export const ShowTell = Object.freeze({
  Unset: 'unset',
  StrictShow: 'strict_show',
  Balanced: 'balanced',
  DirectTell: 'direct_tell',
  Default: 'unset',
  Inherit: 'inherit',
  AllValues: Object.freeze(['unset', 'strict_show', 'balanced', 'direct_tell']),
  OverrideValues: Object.freeze(['inherit', 'strict_show', 'balanced', 'direct_tell']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown ShowTell: ',
    UnknownOverrideMessage: 'Unknown ShowTell override: ',
    Labels: Object.freeze({
      Unset: 'Default (unset)',
      StrictShow: 'Strict show (action & dialogue)',
      Balanced: 'Balanced',
      DirectTell: 'Direct tell (brisk summary ok)',
      Inherit: 'Inherit campaign',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === ShowTell.Settings.StringType &&
      ShowTell.AllValues.includes(value)
    );
  },

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValidOverride(value) {
    return (
      typeof value === ShowTell.Settings.StringType &&
      ShowTell.OverrideValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ShowTell.Settings.Labels;
    switch (value) {
      case ShowTell.Unset: {
        return labels.Unset;
      }
      case ShowTell.StrictShow: {
        return labels.StrictShow;
      }
      case ShowTell.Balanced: {
        return labels.Balanced;
      }
      case ShowTell.DirectTell: {
        return labels.DirectTell;
      }
      default: {
        throw new RangeError(`${ShowTell.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  overrideLabel(value) {
    if (value === ShowTell.Inherit) {
      return ShowTell.Settings.Labels.Inherit;
    }
    if (value !== ShowTell.Unset && ShowTell.isValidOverride(value)) {
      return ShowTell.label(value);
    }
    throw new RangeError(`${ShowTell.Settings.UnknownOverrideMessage}${String(value)}`);
  },
});
