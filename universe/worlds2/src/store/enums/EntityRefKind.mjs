import { EnumNames } from '../EnumNames.mjs';

export const EntityRefKind = Object.freeze({
  Character: 'character',
  Npc: 'npc',
  Subject: 'subject',
  AllValues: Object.freeze(['character', 'npc', 'subject']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown EntityRefKind: ',
    Labels: Object.freeze({
      Character: 'Character',
      Npc: 'NPC',
      Subject: 'Subject',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === EntityRefKind.Settings.StringType &&
      EntityRefKind.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = EntityRefKind.Settings.Labels;
    switch (value) {
      case EntityRefKind.Character: {
        return labels.Character;
      }
      case EntityRefKind.Npc: {
        return labels.Npc;
      }
      case EntityRefKind.Subject: {
        return labels.Subject;
      }
      default: {
        throw new RangeError(`${EntityRefKind.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(EntityRefKind.AllValues, EntityRefKind.label, text);
  },
});
