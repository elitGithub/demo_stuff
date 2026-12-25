import { EnumNames } from '../EnumNames.mjs';

export const CharacterTemplateRole = Object.freeze({
  Player: 'player',
  Cast: 'cast',
  AllValues: Object.freeze(['player', 'cast']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown CharacterTemplateRole: ',
    Labels: Object.freeze({
      Player: 'Player Persona',
      Cast: 'Cast Card',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = CharacterTemplateRole.Settings.Labels;
    switch (value) {
      case CharacterTemplateRole.Player: {
        return labels.Player;
      }
      case CharacterTemplateRole.Cast: {
        return labels.Cast;
      }
      default: {
        throw new RangeError(`${CharacterTemplateRole.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(CharacterTemplateRole.AllValues, CharacterTemplateRole.label, text);
  },
});
