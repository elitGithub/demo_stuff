import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { TagBlock } from './TagBlock.mjs';

export class ToneBlock {
  static Settings = Object.freeze({
    BlockTag: 'tone_and_style',
    FixedLine: "The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed and matter-of-fact where it is casual).",
    LengthHierarchyLine:
      'Scene style and campaign tone steer mood, diction, and emotional texture only—never override how much this stage note asks for.',
    AllowedKeys: Object.freeze(['styleNotes', 'worldDirection', 'styleText', 'styleRuleLines']),
    Label: Object.freeze({
      Tone: 'Campaign tone',
      WorldDirection: 'World direction',
      SceneStyle: 'Scene style',
    }),
    Zero: 0,
    InvalidInputError: 'ToneBlock input must be a plain object.',
    UnknownOptionPrefix: 'Unknown ToneBlock option: ',
  });

  /**
   * @param {{styleNotes?: string, worldDirection?: string, styleText: string, styleRuleLines: ReadonlyArray<string>}} input
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError}
   */
  static lines(input) {
    const settings = ToneBlock.Settings;
    const validatedInput = ArgumentCheck.requirePlainOptions(
      input,
      settings.AllowedKeys,
      settings.InvalidInputError,
      settings.UnknownOptionPrefix,
    );
    const { styleNotes, worldDirection, styleText, styleRuleLines } = validatedInput;
    const labeled = CampaignLines.labeled([
      [settings.Label.Tone, styleNotes],
      [settings.Label.WorldDirection, worldDirection],
      [settings.Label.SceneStyle, styleText],
    ]);
    if (labeled.length === settings.Zero && styleRuleLines.length === settings.Zero) {
      return TagBlock.Settings.NoLines;
    }
    return Object.freeze([settings.FixedLine, settings.LengthHierarchyLine, ...labeled, ...styleRuleLines]);
  }

  static {
    Object.freeze(this);
  }
}
