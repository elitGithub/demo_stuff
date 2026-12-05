import { CampaignLines } from './CampaignLines.mjs';
import { TagBlock } from './TagBlock.mjs';

export class ToneBlock {
  static Settings = Object.freeze({
    BlockTag: 'tone_and_style',
    FixedLine: 'The campaign tone governs how this scene style is written.',
    Label: Object.freeze({
      Tone: 'Campaign tone',
      SceneStyle: 'Scene style',
    }),
  });

  /**
   * @param {{styleNotes?: string, styleText: string, styleRuleLines: ReadonlyArray<string>}} input
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static lines({ styleNotes, styleText, styleRuleLines }) {
    const settings = ToneBlock.Settings;
    const labeled = CampaignLines.labeled([
      [settings.Label.Tone, styleNotes],
      [settings.Label.SceneStyle, styleText],
    ]);
    if (labeled.length === 0 && styleRuleLines.length === 0) {
      return TagBlock.Settings.NoLines;
    }
    return Object.freeze([settings.FixedLine, ...labeled, ...styleRuleLines]);
  }

  static {
    Object.freeze(this);
  }
}
