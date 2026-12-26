import { EnumNames } from '../EnumNames.mjs';

export const DirectorInitiative = Object.freeze({
  WaitForPlayer: 'wait_for_player',
  Balanced: 'balanced',
  PullThePlot: 'pull_the_plot',
  Default: 'balanced',
  AllValues: Object.freeze(['wait_for_player', 'balanced', 'pull_the_plot']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown DirectorInitiative: ',
    Labels: Object.freeze({
      WaitForPlayer: 'Wait for player',
      Balanced: 'Balanced',
      PullThePlot: 'Pull the plot',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === DirectorInitiative.Settings.StringType &&
      DirectorInitiative.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = DirectorInitiative.Settings.Labels;
    switch (value) {
      case DirectorInitiative.WaitForPlayer: {
        return labels.WaitForPlayer;
      }
      case DirectorInitiative.Balanced: {
        return labels.Balanced;
      }
      case DirectorInitiative.PullThePlot: {
        return labels.PullThePlot;
      }
      default: {
        throw new RangeError(`${DirectorInitiative.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(DirectorInitiative.AllValues, DirectorInitiative.label, text);
  },
});
