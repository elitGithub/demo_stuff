import { ArgumentCheck } from '../engine/ArgumentCheck.mjs';
import { ProseDensity } from './enums/ProseDensity.mjs';
import { SceneStyle } from './enums/SceneStyle.mjs';
import { ShowTell } from './enums/ShowTell.mjs';

export class SceneStyleProfile {
  static Settings = Object.freeze({
    MaxTextLength: 2000,
    MaxProseSampleLength: 2000,
    MultilineForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/,
    AllowedKeys: Object.freeze(['text', 'proseDensity', 'showTell', 'proseSample']),
    EmptyText: '',
    Zero: 0,
    CustomizedFlag: 1,
    StringType: 'string',
    Fields: Object.freeze({
      Text: 'text',
      ProseDensity: 'proseDensity',
      ShowTell: 'showTell',
      ProseSample: 'proseSample',
    }),
    Messages: Object.freeze({
      InvalidProfile: 'Scene style profile must be a plain object.',
      UnknownKeyPrefix: 'Unknown scene style profile key: ',
      MustBeStringSuffix: ' must be a string.',
      MustBeWellFormedSuffix: ' must be well-formed text.',
      ForbiddenCharsSuffix: ' must not contain NUL or control characters.',
      MaxLengthPrefix: ' must be at most ',
      MaxLengthSuffix: ' characters.',
    }),
  });

  /**
   * @param {string} style
   * @returns {Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>}
   * @throws {RangeError}
   */
  static defaultProfile(style) {
    SceneStyle.label(style);
    return Object.freeze({
      text: SceneStyle.Defaults[style],
      proseDensity: ProseDensity.Inherit,
      showTell: ShowTell.Inherit,
      proseSample: SceneStyleProfile.Settings.EmptyText,
    });
  }

  /**
   * @param {string} style
   * @param {unknown} text
   * @returns {Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>}
   * @throws {TypeError | RangeError}
   */
  static fromText(style, text) {
    const settings = SceneStyleProfile.Settings;
    SceneStyle.label(style);
    const validText = SceneStyleProfile.validateMultilineText(text, settings.Fields.Text, settings.MaxTextLength);
    return Object.freeze({
      text: validText,
      proseDensity: ProseDensity.Inherit,
      showTell: ShowTell.Inherit,
      proseSample: settings.EmptyText,
    });
  }

  /**
   * @param {string} style
   * @param {{text: string, proseDensity: string, showTell: string, proseSample: string}} profile
   * @returns {boolean}
   * @throws {RangeError}
   */
  static isDefaultProfile(style, profile) {
    SceneStyle.label(style);
    return (
      profile.text === SceneStyle.Defaults[style] &&
      profile.proseDensity === ProseDensity.Inherit &&
      profile.showTell === ShowTell.Inherit &&
      profile.proseSample.trim().length === SceneStyleProfile.Settings.Zero
    );
  }

  /**
   * @param {{customized: number, prose_density: string, show_tell: string, prose_sample?: string | null}} row
   * @returns {boolean}
   */
  static isCustomizedRow(row) {
    const settings = SceneStyleProfile.Settings;
    return (
      Number(row.customized) === settings.CustomizedFlag ||
      row.prose_density !== ProseDensity.Inherit ||
      row.show_tell !== ShowTell.Inherit ||
      String(row.prose_sample ?? settings.EmptyText).trim().length > settings.Zero
    );
  }

  /**
   * @param {string} style
   * @param {unknown} raw
   * @param {Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>} [fallback]
   * @returns {Readonly<{text: string, proseDensity: string, showTell: string, proseSample: string}>}
   * @throws {TypeError | RangeError}
   */
  static validate(style, raw, fallback = SceneStyleProfile.defaultProfile(style)) {
    const settings = SceneStyleProfile.Settings;
    const fields = settings.Fields;
    const messages = settings.Messages;
    SceneStyle.label(style);
    ArgumentCheck.requirePlainOptions(raw, settings.AllowedKeys, messages.InvalidProfile, messages.UnknownKeyPrefix);

    const rawText = raw.text === undefined ? fallback.text : raw.text;
    const text = SceneStyleProfile.validateMultilineText(rawText, fields.Text, settings.MaxTextLength);

    const proseDensity = raw.proseDensity === undefined ? fallback.proseDensity : raw.proseDensity;
    if (typeof proseDensity !== settings.StringType) {
      throw new TypeError(`${fields.ProseDensity}${messages.MustBeStringSuffix}`);
    }
    ProseDensity.overrideLabel(proseDensity);

    const showTell = raw.showTell === undefined ? fallback.showTell : raw.showTell;
    if (typeof showTell !== settings.StringType) {
      throw new TypeError(`${fields.ShowTell}${messages.MustBeStringSuffix}`);
    }
    ShowTell.overrideLabel(showTell);

    const rawProseSample = raw.proseSample === undefined ? fallback.proseSample : raw.proseSample;
    const proseSample = SceneStyleProfile.validateMultilineText(
      rawProseSample,
      fields.ProseSample,
      settings.MaxProseSampleLength,
    );

    return Object.freeze({
      text,
      proseDensity,
      showTell,
      proseSample,
    });
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static validateMultilineText(value, fieldName, maxLength) {
    const settings = SceneStyleProfile.Settings;
    const messages = settings.Messages;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.MustBeStringSuffix}`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.MustBeWellFormedSuffix}`);
    }
    if (settings.MultilineForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName}${messages.ForbiddenCharsSuffix}`);
    }
    if (Array.from(value).length > maxLength) {
      throw new RangeError(`${fieldName}${messages.MaxLengthPrefix}${maxLength}${messages.MaxLengthSuffix}`);
    }
    return value;
  }

  static {
    Object.freeze(this);
  }
}
