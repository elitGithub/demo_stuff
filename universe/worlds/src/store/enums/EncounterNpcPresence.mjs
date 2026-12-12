import { EnumNames } from '../EnumNames.mjs';

export const EncounterNpcPresence = Object.freeze({
  Active: 'active',
  Remote: 'remote',
  Departed: 'departed',
  AllValues: Object.freeze(['active', 'remote', 'departed']),
  OrderRank: Object.freeze({
    active: 2,
    remote: 1,
    departed: 0,
  }),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown EncounterNpcPresence: ',
    Labels: Object.freeze({
      Active: 'In scene',
      Remote: 'Remote',
      Departed: 'Departed',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === EncounterNpcPresence.Settings.StringType &&
      EncounterNpcPresence.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = EncounterNpcPresence.Settings.Labels;
    switch (value) {
      case EncounterNpcPresence.Active: {
        return labels.Active;
      }
      case EncounterNpcPresence.Remote: {
        return labels.Remote;
      }
      case EncounterNpcPresence.Departed: {
        return labels.Departed;
      }
      default: {
        throw new RangeError(`${EncounterNpcPresence.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(EncounterNpcPresence.AllValues, EncounterNpcPresence.label, text);
  },
});
