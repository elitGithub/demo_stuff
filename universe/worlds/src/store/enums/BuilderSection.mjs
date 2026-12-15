import { EnumNames } from '../EnumNames.mjs';

export const BuilderSection = Object.freeze({
  Scenario: 'scenario',
  Player: 'player',
  Cast: 'cast',
  World: 'world',
  Opening: 'opening',
  AllValues: Object.freeze(['scenario', 'player', 'cast', 'world', 'opening']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown BuilderSection: ',
    Labels: Object.freeze({
      Scenario: 'Scenario',
      Player: 'Player',
      Cast: 'Cast',
      World: 'World',
      Opening: 'Opening',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = BuilderSection.Settings.Labels;
    switch (value) {
      case BuilderSection.Scenario: {
        return labels.Scenario;
      }
      case BuilderSection.Player: {
        return labels.Player;
      }
      case BuilderSection.Cast: {
        return labels.Cast;
      }
      case BuilderSection.World: {
        return labels.World;
      }
      case BuilderSection.Opening: {
        return labels.Opening;
      }
      default: {
        throw new RangeError(`${BuilderSection.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(BuilderSection.AllValues, BuilderSection.label, text);
  },
});
