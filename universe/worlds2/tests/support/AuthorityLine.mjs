import { CharacterBrain } from '../../src/engine/CharacterBrain.mjs';
import { Director } from '../../src/engine/Director.mjs';
import { Narrator } from '../../src/engine/Narrator.mjs';
import { RuleStage } from '../../src/store/enums/RuleStage.mjs';

export class AuthorityLine {
  static Settings = Object.freeze({
    DirectorLineIndex: 2,
    FirstSectionIndex: 0,
    SectionLineIndex: 1,
  });

  /**
   * @param {string} systemText
   * @param {string} stage
   * @returns {string}
   * @throws {TypeError}
   */
  static of(systemText, stage) {
    const settings = AuthorityLine.Settings;
    if (stage === RuleStage.Director) {
      return systemText.split(Director.Settings.LineSeparator)[settings.DirectorLineIndex];
    }
    const sectionSettings = stage === RuleStage.Character ? CharacterBrain.Settings : Narrator.Settings;
    const firstSection = systemText.split(sectionSettings.SectionSeparator)[settings.FirstSectionIndex];
    return firstSection.split(sectionSettings.LineSeparator)[settings.SectionLineIndex];
  }

  static {
    Object.freeze(this);
  }
}
