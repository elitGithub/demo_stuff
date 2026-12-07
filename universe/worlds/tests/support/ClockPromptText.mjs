import { Clock } from '../../src/engine/Clock.mjs';
import { Director } from '../../src/engine/Director.mjs';
import { NarratorMessageShape } from './NarratorMessageShape.mjs';

export class ClockPromptText {
  static Settings = Object.freeze({
    RuleNumberSeparator: '. ',
    LastIndex: -1,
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

  /**
   * @param {ReadonlyArray<{role: string, content: string}>} messages
   * @param {string} clockLine
   * @returns {boolean}
   * @throws {TypeError}
   */
  static hasLineInStageNote(messages, clockLine) {
    const lastContent = messages.at(ClockPromptText.Settings.LastIndex).content;
    const stageBlock = NarratorMessageShape.stageNoteBody(lastContent);
    if (stageBlock === null) {
      return false;
    }
    return stageBlock.includes(clockLine) && !lastContent.includes(`<${Clock.Settings.BlockTag}>`);
  }

  /**
   * @param {ReadonlyArray<{role: string, content: string}>} messages
   * @returns {boolean}
   * @throws {TypeError}
   */
  static hasNoBlock(messages) {
    return messages.every((message) => !message.content.includes(`<${Clock.Settings.BlockTag}>`));
  }

  static {
    Object.freeze(this);
  }
}
