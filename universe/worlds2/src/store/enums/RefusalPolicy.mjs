import { EnumNames } from '../EnumNames.mjs';

export const RefusalPolicy = Object.freeze({
  NonExplicitThenFallback: 'non_explicit_then_fallback',
  FallbackThenNonExplicit: 'fallback_then_non_explicit',
  NonExplicitOnly: 'non_explicit_only',
  FallbackOnly: 'fallback_only',
  Default: 'non_explicit_then_fallback',
  AllValues: Object.freeze([
    'non_explicit_then_fallback',
    'fallback_then_non_explicit',
    'non_explicit_only',
    'fallback_only',
  ]),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown RefusalPolicy: ',
    Labels: Object.freeze({
      NonExplicitThenFallback: 'Non-explicit retry, then fallback',
      FallbackThenNonExplicit: 'Fallback model, then non-explicit',
      NonExplicitOnly: 'Non-explicit retry only',
      FallbackOnly: 'Fallback model only',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === RefusalPolicy.Settings.StringType &&
      RefusalPolicy.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = RefusalPolicy.Settings.Labels;
    switch (value) {
      case RefusalPolicy.NonExplicitThenFallback: {
        return labels.NonExplicitThenFallback;
      }
      case RefusalPolicy.FallbackThenNonExplicit: {
        return labels.FallbackThenNonExplicit;
      }
      case RefusalPolicy.NonExplicitOnly: {
        return labels.NonExplicitOnly;
      }
      case RefusalPolicy.FallbackOnly: {
        return labels.FallbackOnly;
      }
      default: {
        throw new RangeError(`${RefusalPolicy.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(RefusalPolicy.AllValues, RefusalPolicy.label, text);
  },
});
