import { EnumNames } from '../EnumNames.mjs';

export const ItemHolderKind = Object.freeze({
  Character: 'character',
  Npc: 'npc',
  Place: 'place',
  Storage: 'storage',
  AllValues: Object.freeze(['character', 'npc', 'place', 'storage']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown ItemHolderKind: ',
    Labels: Object.freeze({
      Character: 'Character',
      Npc: 'NPC',
      Place: 'Place',
      Storage: 'Storage',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === ItemHolderKind.Settings.StringType &&
      ItemHolderKind.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ItemHolderKind.Settings.Labels;
    switch (value) {
      case ItemHolderKind.Character: {
        return labels.Character;
      }
      case ItemHolderKind.Npc: {
        return labels.Npc;
      }
      case ItemHolderKind.Place: {
        return labels.Place;
      }
      case ItemHolderKind.Storage: {
        return labels.Storage;
      }
      default: {
        throw new RangeError(`${ItemHolderKind.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(ItemHolderKind.AllValues, ItemHolderKind.label, text);
  },
});
