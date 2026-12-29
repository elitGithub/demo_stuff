import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { TagBlock } from './TagBlock.mjs';

export class ToneBlock {
  static Settings = Object.freeze({
    BlockTag: 'tone_and_style',
    FixedLine: "The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed, lively, or playful where it is casual).",
    LengthHierarchyLine:
      'Scene style and campaign tone steer mood, diction, and emotional texture only—never override how much this stage note asks for.',
    AllowedKeys: Object.freeze(['styleNotes', 'worldDirection', 'styleText', 'contentGuidanceLine', 'styleRuleLines']),
    Label: Object.freeze({
      Tone: 'Campaign tone',
      WorldDirection: 'World direction',
      SceneStyle: 'Scene style',
      ContentGuidance: 'Content guidance',
    }),
    Field: Object.freeze({
      ContentGuidanceLine: 'contentGuidanceLine',
    }),
    Zero: 0,
    InvalidInputError: 'ToneBlock input must be a plain object.',
    UnknownOptionPrefix: 'Unknown ToneBlock option: ',
  });

  /**
   * @param {{styleNotes?: string, worldDirection?: string, styleText: string, contentGuidanceLine?: string, styleRuleLines: ReadonlyArray<string>}} input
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
    const { styleNotes, worldDirection, styleText, contentGuidanceLine, styleRuleLines } = validatedInput;
    if (contentGuidanceLine !== undefined) {
      ArgumentCheck.requireString(contentGuidanceLine, settings.Field.ContentGuidanceLine);
    }
    const labeled = CampaignLines.labeled([
      [settings.Label.Tone, styleNotes],
      [settings.Label.WorldDirection, worldDirection],
      [settings.Label.SceneStyle, styleText],
      [settings.Label.ContentGuidance, contentGuidanceLine],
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
