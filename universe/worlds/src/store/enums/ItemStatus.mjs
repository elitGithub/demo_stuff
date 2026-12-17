import { EnumNames } from '../EnumNames.mjs';

export const ItemStatus = Object.freeze({
  Active: 'active',
  Consumed: 'consumed',
  Destroyed: 'destroyed',
  Lost: 'lost',
  AllValues: Object.freeze(['active', 'consumed', 'destroyed', 'lost']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown ItemStatus: ',
    Labels: Object.freeze({
      Active: 'Active',
      Consumed: 'Consumed',
      Destroyed: 'Destroyed',
      Lost: 'Lost',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === ItemStatus.Settings.StringType &&
      ItemStatus.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ItemStatus.Settings.Labels;
    switch (value) {
      case ItemStatus.Active: {
        return labels.Active;
      }
      case ItemStatus.Consumed: {
        return labels.Consumed;
      }
      case ItemStatus.Destroyed: {
        return labels.Destroyed;
      }
      case ItemStatus.Lost: {
        return labels.Lost;
      }
      default: {
        throw new RangeError(`${ItemStatus.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(ItemStatus.AllValues, ItemStatus.label, text);
  },
});
