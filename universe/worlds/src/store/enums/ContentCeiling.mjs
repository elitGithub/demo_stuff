import { EnumNames } from '../EnumNames.mjs';

export const ContentCeiling = Object.freeze({
  FadeToBlack: 'fade_to_black',
  Sensual: 'sensual',
  Explicit: 'explicit',
  ExplicitOpen: 'explicit_open',
  ExplicitNsfw: 'explicit_nsfw',
  Default: 'sensual',
  AllValues: Object.freeze(['fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown ContentCeiling: ',
    Labels: Object.freeze({
      FadeToBlack: 'Fade to black',
      Sensual: 'Sensual (non-graphic)',
      Explicit: 'Explicit (player-led)',
      ExplicitOpen: 'Explicit (world-driven)',
      ExplicitNsfw: 'Explicit / NSFW',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === ContentCeiling.Settings.StringType &&
      ContentCeiling.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ContentCeiling.Settings.Labels;
    switch (value) {
      case ContentCeiling.FadeToBlack: {
        return labels.FadeToBlack;
      }
      case ContentCeiling.Sensual: {
        return labels.Sensual;
      }
      case ContentCeiling.Explicit: {
        return labels.Explicit;
      }
      case ContentCeiling.ExplicitOpen: {
        return labels.ExplicitOpen;
      }
      case ContentCeiling.ExplicitNsfw: {
        return labels.ExplicitNsfw;
      }
      default: {
        throw new RangeError(`${ContentCeiling.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  allowsExplicit(value) {
    return (
      value === ContentCeiling.Explicit ||
      value === ContentCeiling.ExplicitOpen ||
      value === ContentCeiling.ExplicitNsfw
    );
  },

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  usesExplicitWorldDefaults(value) {
    return value === ContentCeiling.ExplicitOpen || value === ContentCeiling.ExplicitNsfw;
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(ContentCeiling.AllValues, ContentCeiling.label, text);
  },
});
