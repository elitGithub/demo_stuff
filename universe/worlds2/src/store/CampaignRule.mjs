import { ArgumentCheck } from '../engine/ArgumentCheck.mjs';
import { RuleStage } from './enums/RuleStage.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';

export class CampaignRule {
  static Settings = Object.freeze({
    MinPosition: 1,
    ArgumentsMessage: 'CampaignRule arguments must be a plain object.',
    StagesTypeMessage: 'CampaignRule stages must be an array.',
    StagesEmptyMessage: 'CampaignRule stages must not be empty.',
    StagesDuplicateMessage: 'CampaignRule stages must not repeat a stage: ',
    StageUnknownMessage: 'CampaignRule stage is not a RuleStage: ',
    StyleTypeMessage: 'CampaignRule style must be null or a string.',
    StyleUnknownMessage: 'CampaignRule style is not an editable SceneStyle: ',
    EnabledMessage: 'CampaignRule enabled must be a boolean.',
    TextCustomizedMessage: 'CampaignRule textCustomized must be a boolean.',
    PositionTypeMessage: 'CampaignRule position must be an integer.',
    PositionRangeMessage: 'CampaignRule position must be at least 1.',
    StringPrefix: 'CampaignRule ',
    StageTypeMessage: 'CampaignRule stage must be a string: ',
    ListTypeMessage: 'rules must be an array.',
    FieldNames: Object.freeze({
      RuleId: 'ruleId',
      Title: 'title',
      Text: 'text',
      Enabled: 'enabled',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  /**
   * @param {{ruleId: string, title: string, stages: ReadonlyArray<string>, style: ?string, text: string, enabled: boolean, position: number, textCustomized?: boolean}} fields
   * @throws {TypeError | RangeError}
   */
  constructor(fields) {
    if (!CampaignRule.isPlainObject(fields)) {
      throw new TypeError(CampaignRule.Settings.ArgumentsMessage);
    }
    const { ruleId, title, stages, style, text, enabled, position, textCustomized = false } = fields;

    ArgumentCheck.requireNonEmptyStrings(
      [
        [ruleId, CampaignRule.Settings.FieldNames.RuleId],
        [title, CampaignRule.Settings.FieldNames.Title],
        [text, CampaignRule.Settings.FieldNames.Text],
      ],
      CampaignRule.Settings.StringPrefix,
    );
    if (!Array.isArray(stages)) {
      throw new TypeError(CampaignRule.Settings.StagesTypeMessage);
    }
    if (stages.length === 0) {
      throw new RangeError(CampaignRule.Settings.StagesEmptyMessage);
    }
    for (const stage of stages) {
      if (typeof stage !== 'string') {
        throw new TypeError(`${CampaignRule.Settings.StageTypeMessage}${String(stage)}`);
      }
      if (!RuleStage.AllValues.includes(stage)) {
        throw new RangeError(`${CampaignRule.Settings.StageUnknownMessage}${String(stage)}`);
      }
    }
    if (new Set(stages).size !== stages.length) {
      throw new RangeError(`${CampaignRule.Settings.StagesDuplicateMessage}${stages.join(',')}`);
    }
    if (style !== null && typeof style !== 'string') {
      throw new TypeError(CampaignRule.Settings.StyleTypeMessage);
    }
    if (style !== null && !SceneStyle.EditableValues.includes(style)) {
      throw new RangeError(`${CampaignRule.Settings.StyleUnknownMessage}${style}`);
    }
    if (typeof enabled !== 'boolean') {
      throw new TypeError(CampaignRule.Settings.EnabledMessage);
    }
    if (typeof textCustomized !== 'boolean') {
      throw new TypeError(CampaignRule.Settings.TextCustomizedMessage);
    }
    if (!Number.isInteger(position)) {
      throw new TypeError(CampaignRule.Settings.PositionTypeMessage);
    }
    if (position < CampaignRule.Settings.MinPosition) {
      throw new RangeError(CampaignRule.Settings.PositionRangeMessage);
    }

    this.ruleId = ruleId;
    this.title = title;
    this.stages = Object.freeze([...stages]);
    this.style = style;
    this.text = text;
    this.enabled = enabled;
    this.textCustomized = textCustomized;
    this.position = position;
    Object.freeze(this);
  }
}
