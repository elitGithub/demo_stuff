import { CharacterCard } from '../store/CharacterCard.mjs';
import { FlashbackMode } from '../store/enums/FlashbackMode.mjs';
import { TagBlock } from './TagBlock.mjs';

export class FlashbackFrame {
  static Settings = Object.freeze({
    TagName: 'flashback_frame',
    DefaultEraLabel: 'Past',
    ModePrefix: 'Mode: ',
    ToldModePrefix: 'Told by ',
    PrivateModePrefix: 'Private memory / dream of ',
    EraPrefix: 'Era: ',
    LocationPrefix: 'Location: ',
    RuleLine: 'Rule: Play this past scene directly in its own era. Never reference suspended present-day bystanders or present-day events that have not happened yet.',
    EmptyText: '',
    Zero: 0,
    StringType: 'string',
    AllowedKeys: Object.freeze(['mode', 'povName', 'eraLabel', 'location']),
    Errors: Object.freeze({
      FrameObject: 'flashbackFrame must be null or a plain object.',
      UnknownKeyPrefix: 'Unexpected flashbackFrame key: ',
      ModeType: 'flashbackFrame.mode must be a string.',
      PovName: 'flashbackFrame.povName must be a non-empty string.',
      EraLabelType: 'flashbackFrame.eraLabel must be a string.',
      Location: 'flashbackFrame.location must be a non-empty string.',
    }),
  });

  /**
   * @param {unknown} frame
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static formatBlock(frame) {
    const settings = FlashbackFrame.Settings;
    if (frame === null || frame === undefined) {
      return settings.EmptyText;
    }
    if (!CharacterCard.isPlainObject(frame)) {
      throw new TypeError(settings.Errors.FrameObject);
    }
    for (const key of Object.keys(frame)) {
      if (!settings.AllowedKeys.includes(key)) {
        throw new TypeError(`${settings.Errors.UnknownKeyPrefix}${key}`);
      }
    }
    if (typeof frame.mode !== settings.StringType) {
      throw new TypeError(settings.Errors.ModeType);
    }
    FlashbackMode.label(frame.mode);
    if (typeof frame.povName !== settings.StringType || frame.povName.trim().length === settings.Zero) {
      throw new RangeError(settings.Errors.PovName);
    }
    const rawEraLabel = frame.eraLabel === undefined ? settings.EmptyText : frame.eraLabel;
    if (typeof rawEraLabel !== settings.StringType) {
      throw new TypeError(settings.Errors.EraLabelType);
    }
    if (typeof frame.location !== settings.StringType || frame.location.trim().length === settings.Zero) {
      throw new RangeError(settings.Errors.Location);
    }

    const trimmedPovName = frame.povName.trim();
    const trimmedEraLabel = rawEraLabel.trim();
    const trimmedLocation = frame.location.trim();
    const modeDescription = frame.mode === FlashbackMode.Told
      ? `${settings.ToldModePrefix}${trimmedPovName}`
      : `${settings.PrivateModePrefix}${trimmedPovName}`;
    const eraDisplay = trimmedEraLabel.length > settings.Zero ? trimmedEraLabel : settings.DefaultEraLabel;

    return TagBlock.wrap(settings.TagName, [
      `${settings.ModePrefix}${modeDescription}`,
      `${settings.EraPrefix}${eraDisplay}`,
      `${settings.LocationPrefix}${trimmedLocation}`,
      settings.RuleLine,
    ]);
  }

  static {
    Object.freeze(this);
  }
}
