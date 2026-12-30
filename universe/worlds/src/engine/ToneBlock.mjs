import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { ProseDials } from './ProseDials.mjs';
import { TagBlock } from './TagBlock.mjs';

export class ToneBlock {
  static Settings = Object.freeze({
    BlockTag: 'tone_and_style',
    FixedLine: "The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed, lively, or playful where it is casual).",
    LengthHierarchyLine:
      'Scene style and campaign tone steer mood, diction, and emotional texture only—never override how much this stage note asks for.',
    StyleAnchorPrecedenceLine:
      'Style anchor precedence: Match the active prose dials, scene style, and sample cadence here over any drifted phrasing or repetitive rhythm in earlier turns.',
    AllowedKeys: Object.freeze([
      'styleNotes',
      'worldDirection',
      'styleText',
      'contentGuidanceLine',
      'dialLines',
      'proseSample',
      'proseSampleStage',
      'styleRuleLines',
    ]),
    Label: Object.freeze({
      Tone: 'Campaign tone',
      WorldDirection: 'World direction',
      SceneStyle: 'Scene style',
      ContentGuidance: 'Content guidance',
    }),
    Field: Object.freeze({
      ContentGuidanceLine: 'contentGuidanceLine',
      ProseSample: 'proseSample',
      ProseSampleStage: 'proseSampleStage',
    }),
    ProseSampleHeader: Object.freeze({
      [ProseDials.Settings.StageNarrator]:
        'Style reference (target narrative prose voice, cadence, and diction only—not part of the current scene or canon):',
      [ProseDials.Settings.StageCharacter]:
        "Style reference (target prose texture, rhythm, and diction only—not part of the current scene; preserve this character's own voice from <identity> and voice calibration):",
    }),
    ProseSampleFence: '"""',
    LineSeparator: '\n',
    EmptyText: '',
    EmptyLines: Object.freeze([]),
    Zero: 0,
    StringType: 'string',
    InvalidInputError: 'ToneBlock input must be a plain object.',
    UnknownOptionPrefix: 'Unknown ToneBlock option: ',
    DialLinesTypeError: 'dialLines must be an array of strings.',
    ProseSampleStageRangeError: 'proseSampleStage must be narrator or character.',
  });

  /**
   * @param {{styleNotes?: string, worldDirection?: string, styleText?: string, contentGuidanceLine?: string, dialLines?: ReadonlyArray<string>, proseSample?: string, proseSampleStage?: string, styleRuleLines?: ReadonlyArray<string>}} input
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  static lines(input) {
    const settings = ToneBlock.Settings;
    const validatedInput = ArgumentCheck.requirePlainOptions(
      input,
      settings.AllowedKeys,
      settings.InvalidInputError,
      settings.UnknownOptionPrefix,
    );
    const {
      styleNotes,
      worldDirection,
      styleText = settings.EmptyText,
      contentGuidanceLine,
      dialLines = settings.EmptyLines,
      proseSample = settings.EmptyText,
      proseSampleStage = ProseDials.Settings.StageNarrator,
      styleRuleLines = settings.EmptyLines,
    } = validatedInput;
    if (contentGuidanceLine !== undefined) {
      ArgumentCheck.requireString(contentGuidanceLine, settings.Field.ContentGuidanceLine);
    }
    if (!Array.isArray(dialLines) || dialLines.some((entry) => typeof entry !== settings.StringType)) {
      throw new TypeError(settings.DialLinesTypeError);
    }
    const activeDialLines = dialLines
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > settings.Zero);
    const trimmedProseSample = ArgumentCheck.requireString(proseSample, settings.Field.ProseSample).trim();
    ArgumentCheck.requireString(proseSampleStage, settings.Field.ProseSampleStage);
    if (!ProseDials.Settings.StageValues.includes(proseSampleStage)) {
      throw new RangeError(settings.ProseSampleStageRangeError);
    }
    const labeled = CampaignLines.labeled([
      [settings.Label.Tone, styleNotes],
      [settings.Label.WorldDirection, worldDirection],
      [settings.Label.SceneStyle, styleText],
      [settings.Label.ContentGuidance, contentGuidanceLine],
    ]);
    if (
      labeled.length === settings.Zero &&
      activeDialLines.length === settings.Zero &&
      trimmedProseSample.length === settings.Zero &&
      styleRuleLines.length === settings.Zero
    ) {
      return TagBlock.Settings.NoLines;
    }
    const output = [settings.FixedLine, settings.LengthHierarchyLine, ...labeled, ...activeDialLines];
    if (activeDialLines.length > settings.Zero || trimmedProseSample.length > settings.Zero) {
      output.push(settings.StyleAnchorPrecedenceLine);
    }
    if (trimmedProseSample.length > settings.Zero) {
      output.push(
        [
          settings.ProseSampleHeader[proseSampleStage],
          settings.ProseSampleFence,
          trimmedProseSample,
          settings.ProseSampleFence,
        ].join(settings.LineSeparator),
      );
    }
    output.push(...styleRuleLines);
    return Object.freeze(output);
  }

  static {
    Object.freeze(this);
  }
}
