import { EnumNames } from '../EnumNames.mjs';

export const TemplateVariableType = Object.freeze({
  Text: 'text',
  Select: 'select',
  Multiline: 'multiline',
  AllValues: Object.freeze(['text', 'select', 'multiline']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown TemplateVariableType: ',
    Labels: Object.freeze({
      Text: 'Text',
      Select: 'Select',
      Multiline: 'Multiline',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = TemplateVariableType.Settings.Labels;
    switch (value) {
      case TemplateVariableType.Text: {
        return labels.Text;
      }
      case TemplateVariableType.Select: {
        return labels.Select;
      }
      case TemplateVariableType.Multiline: {
        return labels.Multiline;
      }
      default: {
        throw new RangeError(`${TemplateVariableType.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} text
   * @returns {string | null}
   * @throws {TypeError}
   */
  fromName(text) {
    return EnumNames.find(TemplateVariableType.AllValues, TemplateVariableType.label, text);
  },
});
