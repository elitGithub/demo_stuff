import assert from 'node:assert/strict';
import { Narrator } from '../../src/engine/Narrator.mjs';
import { TurnRole } from '../../src/store/enums/TurnRole.mjs';

export class NarratorMessageShape {
  static Settings = Object.freeze({
    SystemIndex: 0,
    FirstHistoryIndex: 1,
    FinalOffset: -1,
    PairSize: 2,
    UserSlot: 0,
    Zero: 0,
    StageOpenOffset: Narrator.Settings.StageNoteOpen.length,
  });

  /**
   * @param {ReadonlyArray<{role: string, content: string}>} messages
   * @returns {void}
   * @throws {Error}
   */
  static assertAlternates(messages) {
    const settings = NarratorMessageShape.Settings;
    assert.equal(messages[settings.SystemIndex].role, Narrator.Settings.RoleSystem);
    messages.slice(settings.FirstHistoryIndex).forEach((message, messageIndex) => {
      const expectedRole = messageIndex % settings.PairSize === settings.UserSlot ? TurnRole.User : TurnRole.Assistant;
      assert.equal(message.role, expectedRole);
    });
    assert.equal(messages.at(settings.FinalOffset).role, TurnRole.User);
  }

  /**
   * @param {ReadonlyArray<{role: string, content: string}>} messages
   * @returns {readonly {role: string, content: string}[]}
   */
  static history(messages) {
    const settings = NarratorMessageShape.Settings;
    return messages.slice(settings.FirstHistoryIndex, settings.FinalOffset);
  }

  /**
   * @param {ReadonlyArray<{role: string, content: string}>} messages
   * @returns {string}
   * @throws {TypeError}
   */
  static finalUserContent(messages) {
    return messages.at(NarratorMessageShape.Settings.FinalOffset).content;
  }

  /**
   * @param {string} content
   * @returns {string | null}
   * @throws {TypeError}
   */
  static stageNoteBody(content) {
    const settings = NarratorMessageShape.Settings;
    const openIndex = content.indexOf(Narrator.Settings.StageNoteOpen);
    const closeIndex = content.indexOf(Narrator.Settings.StageNoteClose);
    if (openIndex < settings.Zero || closeIndex <= openIndex) {
      return null;
    }
    return content.slice(openIndex + settings.StageOpenOffset, closeIndex).trim();
  }

  static {
    Object.freeze(this);
  }
}
