import { HistoryWindow } from '../../src/engine/HistoryWindow.mjs';

export class HistoryMessageText {
  /**
   * @param {string} text
   * @returns {string}
   */
  static narration(text) {
    const settings = HistoryWindow.Settings;
    return `<${settings.NarrationTag}>${settings.LineSeparator}${text}${settings.LineSeparator}</${settings.NarrationTag}>`;
  }

  /**
   * @param {string} name
   * @param {string} text
   * @returns {string}
   */
  static speakerLine(name, text) {
    return `${name}${HistoryWindow.Settings.SpeakerSeparator}${text}`;
  }

  static {
    Object.freeze(this);
  }
}
