import { CampaignLines } from './CampaignLines.mjs';
import { TagBlock } from './TagBlock.mjs';

export class ToneBlock {
  static Settings = Object.freeze({
    BlockTag: 'tone_and_style',
    FixedLine: "The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed and matter-of-fact where it is casual).",
    LengthHierarchyLine:
      'Scene style and campaign tone steer mood, diction, and emotional texture only—never override the paragraph and word-range length target in this stage note.',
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
    return Object.freeze([settings.FixedLine, settings.LengthHierarchyLine, ...labeled, ...styleRuleLines]);
  }

  static {
    Object.freeze(this);
  }
}
