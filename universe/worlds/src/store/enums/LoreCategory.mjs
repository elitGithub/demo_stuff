import { EnumNames } from '../EnumNames.mjs';

export const LoreCategory = Object.freeze({
  Faction: 'faction',
  Location: 'location',
  Lore: 'lore',
  Rule: 'rule',
  Item: 'item',
  Other: 'other',
  Default: 'lore',
  AllValues: Object.freeze(['faction', 'location', 'lore', 'rule', 'item', 'other']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown LoreCategory: ',
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case LoreCategory.Faction: {
        return 'Faction';
      }
      case LoreCategory.Location: {
        return 'Location';
      }
      case LoreCategory.Lore: {
        return 'Lore';
      }
      case LoreCategory.Rule: {
        return 'Rule';
      }
      case LoreCategory.Item: {
        return 'Item';
      }
      case LoreCategory.Other: {
        return 'Other';
      }
      default: {
        throw new RangeError(`${LoreCategory.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(LoreCategory.AllValues, LoreCategory.label, text);
  },
});
