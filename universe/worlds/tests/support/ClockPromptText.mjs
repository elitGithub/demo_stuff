import { Director } from '../../src/engine/Director.mjs';

export class ClockPromptText {
  static Settings = Object.freeze({
    RuleNumberSeparator: '. ',
  });

  /**
   * @param {string} systemText
   * @param {number} ruleNumber
   * @returns {boolean}
   * @throws {TypeError}
   */
  static hasOnce(systemText, ruleNumber) {
    const numberedRule = `${ruleNumber}${ClockPromptText.Settings.RuleNumberSeparator}${Director.Settings.TimeRule}`;
    return systemText.split(Director.Settings.LineSeparator).includes(numberedRule)
      && [Director.Settings.TimeRule, ...Director.Settings.ClockFormatLines].every((part) => (
        systemText.includes(part) && systemText.indexOf(part) === systemText.lastIndexOf(part)
      ));
  }

  static {
    Object.freeze(this);
  }
}
