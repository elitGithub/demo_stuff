import { CharacterCard } from './CharacterCard.mjs';

export class CampaignModelSettings {
  static Settings = Object.freeze({
    ModelsKey: 'models',
    SamplingKey: 'sampling',
    Slots: Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe', 'brainRound']),
    SlotSet: Object.freeze(new Set(['director', 'composer', 'main', 'recurring', 'scribe', 'brainRound'])),
    SamplingFields: Object.freeze({
      Temperature: 'temperature',
      MinP: 'minP',
    }),
    SamplingFieldKeys: Object.freeze(['temperature', 'minP']),
    SamplingFieldSet: Object.freeze(new Set(['temperature', 'minP'])),
    SamplingBounds: Object.freeze({
      MinTemperature: 0,
      MaxTemperature: 2,
      MinPMin: 0,
      MinPMax: 1,
    }),
    DefaultSampling: Object.freeze({
      director: Object.freeze({ temperature: 0.3, minP: null }),
      composer: Object.freeze({ temperature: 0.7, minP: 0.06 }),
      main: Object.freeze({ temperature: 0.7, minP: 0.06 }),
      recurring: Object.freeze({ temperature: 0.7, minP: 0.06 }),
      scribe: Object.freeze({ temperature: 0.2, minP: null }),
      brainRound: Object.freeze({ temperature: 0.3, minP: null }),
    }),
    EmptyText: '',
    Zero: 0,
    Dot: '.',
    TypeNames: Object.freeze({
      String: 'string',
      Number: 'number',
      Function: 'function',
    }),
    Messages: Object.freeze({
      ModelsNotObject: 'models must be a plain object.',
      /**
       * @param {string} slotName
       * @returns {string}
       */
      unsupportedSlot(slotName) {
        return `Unsupported model slot: ${slotName}`;
      },
      /**
       * @param {string} slotName
       * @returns {string}
       */
      slotModelNotString(slotName) {
        return `Model slot ${slotName} must be a string.`;
      },
      /**
       * @param {string} label
       * @returns {string}
       */
      notPlainObject(label) {
        return `${label} must be a plain object.`;
      },
      /**
       * @param {string} label
       * @returns {string}
       */
      symbolKeys(label) {
        return `${label} must not have symbol keys.`;
      },
      /**
       * @param {string} label
       * @param {string} key
       * @returns {string}
       */
      unsupportedField(label, key) {
        return `Unsupported ${label} field: ${key}`;
      },
      /**
       * @param {string} fieldPath
       * @returns {string}
       */
      samplingType(fieldPath) {
        return `${fieldPath} must be null or a number.`;
      },
      /**
       * @param {string} fieldPath
       * @param {number} minValue
       * @param {number} maxValue
       * @returns {string}
       */
      samplingRange(fieldPath, minValue, maxValue) {
        return `${fieldPath} must be null or a finite number between ${minValue} and ${maxValue}.`;
      },
    }),
  });

  /**
   * @returns {{director: string, composer: string, main: string, recurring: string, scribe: string, brainRound: string}}
   */
  static emptyModels() {
    const emptyText = CampaignModelSettings.Settings.EmptyText;
    return {
      director: emptyText,
      composer: emptyText,
      main: emptyText,
      recurring: emptyText,
      scribe: emptyText,
      brainRound: emptyText,
    };
  }

  /**
   * @returns {{director: {temperature: number | null, minP: number | null}, composer: {temperature: number | null, minP: number | null}, main: {temperature: number | null, minP: number | null}, recurring: {temperature: number | null, minP: number | null}, scribe: {temperature: number | null, minP: number | null}, brainRound: {temperature: number | null, minP: number | null}}}
   */
  static defaultSampling() {
    const settings = CampaignModelSettings.Settings;
    const cloned = {};
    for (const slotKey of settings.Slots) {
      cloned[slotKey] = { ...settings.DefaultSampling[slotKey] };
    }
    return cloned;
  }

  /**
   * @param {unknown} value
   * @param {number} minValue
   * @param {number} maxValue
   * @returns {boolean}
   */
  static isValidSamplingValue(value, minValue, maxValue) {
    return value === null || (
      typeof value === CampaignModelSettings.Settings.TypeNames.Number &&
      Number.isFinite(value) &&
      value >= minValue &&
      value <= maxValue
    );
  }

  /**
   * @param {unknown} rawValue
   * @param {Record<string, string> | null} [fallbackModels]
   * @returns {{director: string, composer: string, main: string, recurring: string, scribe: string, brainRound: string}}
   */
  static normalizeModels(rawValue, fallbackModels = null) {
    const settings = CampaignModelSettings.Settings;
    const baseModels = fallbackModels !== null && CharacterCard.isPlainObject(fallbackModels)
      ? fallbackModels
      : null;
    const normalized = CampaignModelSettings.emptyModels();
    for (const slotKey of settings.Slots) {
      if (baseModels !== null && typeof baseModels[slotKey] === settings.TypeNames.String) {
        normalized[slotKey] = baseModels[slotKey];
      }
      if (CharacterCard.isPlainObject(rawValue) && typeof rawValue[slotKey] === settings.TypeNames.String) {
        normalized[slotKey] = rawValue[slotKey];
      }
    }
    return normalized;
  }

  /**
   * @param {unknown} rawValue
   * @param {Record<string, {temperature: number | null, minP: number | null}> | null} [fallbackSampling]
   * @returns {{director: {temperature: number | null, minP: number | null}, composer: {temperature: number | null, minP: number | null}, main: {temperature: number | null, minP: number | null}, recurring: {temperature: number | null, minP: number | null}, scribe: {temperature: number | null, minP: number | null}, brainRound: {temperature: number | null, minP: number | null}}}
   */
  static normalizeSampling(rawValue, fallbackSampling = null) {
    const settings = CampaignModelSettings.Settings;
    const bounds = settings.SamplingBounds;
    const fields = settings.SamplingFields;
    const baseSampling = fallbackSampling !== null && CharacterCard.isPlainObject(fallbackSampling)
      ? fallbackSampling
      : null;
    const normalized = CampaignModelSettings.defaultSampling();
    for (const slotKey of settings.Slots) {
      const baseSlot = baseSampling !== null && CharacterCard.isPlainObject(baseSampling[slotKey])
        ? baseSampling[slotKey]
        : null;
      const rawSlot = CharacterCard.isPlainObject(rawValue) && CharacterCard.isPlainObject(rawValue[slotKey])
        ? rawValue[slotKey]
        : null;
      for (const candidateSlot of [baseSlot, rawSlot]) {
        if (candidateSlot === null) {
          continue;
        }
        if (
          CampaignModelSettings.isValidSamplingValue(
            candidateSlot[fields.Temperature],
            bounds.MinTemperature,
            bounds.MaxTemperature,
          )
        ) {
          normalized[slotKey].temperature = candidateSlot[fields.Temperature] === settings.Zero
            ? settings.Zero
            : candidateSlot[fields.Temperature];
        }
        if (
          CampaignModelSettings.isValidSamplingValue(
            candidateSlot[fields.MinP],
            bounds.MinPMin,
            bounds.MinPMax,
          )
        ) {
          normalized[slotKey].minP = candidateSlot[fields.MinP] === settings.Zero
            ? settings.Zero
            : candidateSlot[fields.MinP];
        }
      }
    }
    return normalized;
  }

  /**
   * @param {Record<string, string>} currentModels
   * @param {unknown} patchValue
   * @returns {{models: {director: string, composer: string, main: string, recurring: string, scribe: string, brainRound: string}, changed: boolean}}
   * @throws {TypeError | RangeError}
   */
  static mergeModelsPatch(currentModels, patchValue) {
    const settings = CampaignModelSettings.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(patchValue)) {
      throw new TypeError(messages.ModelsNotObject);
    }
    if (Object.getOwnPropertySymbols(patchValue).length > settings.Zero) {
      throw new TypeError(messages.symbolKeys(settings.ModelsKey));
    }
    const nextModels = CampaignModelSettings.normalizeModels(currentModels);
    let changed = false;
    for (const [slotName, slotModel] of Object.entries(patchValue)) {
      if (!settings.SlotSet.has(slotName)) {
        throw new RangeError(messages.unsupportedSlot(slotName));
      }
      if (slotModel === undefined) {
        continue;
      }
      if (typeof slotModel !== settings.TypeNames.String) {
        throw new TypeError(messages.slotModelNotString(slotName));
      }
      nextModels[slotName] = slotModel.trim();
      changed = true;
    }
    return { models: nextModels, changed };
  }

  /**
   * @param {Record<string, {temperature: number | null, minP: number | null}>} currentSampling
   * @param {unknown} patchValue
   * @returns {{sampling: {director: {temperature: number | null, minP: number | null}, composer: {temperature: number | null, minP: number | null}, main: {temperature: number | null, minP: number | null}, recurring: {temperature: number | null, minP: number | null}, scribe: {temperature: number | null, minP: number | null}, brainRound: {temperature: number | null, minP: number | null}}, changed: boolean}}
   * @throws {TypeError | RangeError}
   */
  static mergeSamplingPatch(currentSampling, patchValue) {
    const settings = CampaignModelSettings.Settings;
    const bounds = settings.SamplingBounds;
    const messages = settings.Messages;
    CampaignModelSettings.#assertPlainObject(patchValue, settings.SamplingKey, settings.SlotSet);
    const nextSampling = CampaignModelSettings.normalizeSampling(currentSampling);
    let changed = false;
    for (const [slotName, slotPatch] of Object.entries(patchValue)) {
      if (slotPatch === undefined) {
        continue;
      }
      CampaignModelSettings.#assertPlainObject(
        slotPatch,
        `${settings.SamplingKey}${settings.Dot}${slotName}`,
        settings.SamplingFieldSet,
      );
      for (const [fieldKey, fieldValue] of Object.entries(slotPatch)) {
        if (fieldValue === undefined) {
          continue;
        }
        const isTemperature = fieldKey === settings.SamplingFields.Temperature;
        const minValue = isTemperature ? bounds.MinTemperature : bounds.MinPMin;
        const maxValue = isTemperature ? bounds.MaxTemperature : bounds.MinPMax;
        const fieldPath = `${settings.SamplingKey}${settings.Dot}${slotName}${settings.Dot}${fieldKey}`;
        if (fieldValue !== null) {
          if (typeof fieldValue !== settings.TypeNames.Number) {
            throw new TypeError(messages.samplingType(fieldPath));
          }
          if (!Number.isFinite(fieldValue) || fieldValue < minValue || fieldValue > maxValue) {
            throw new RangeError(messages.samplingRange(fieldPath, minValue, maxValue));
          }
        }
        nextSampling[slotName][fieldKey] = fieldValue === settings.Zero ? settings.Zero : fieldValue;
        changed = true;
      }
    }
    return { sampling: nextSampling, changed };
  }

  /**
   * @param {object} store
   * @param {string | null | undefined} campaignId
   * @param {{models?: Record<string, string>, sampling?: Record<string, {temperature: number | null, minP: number | null}>} | null} [globalSettings]
   * @returns {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null}>}}
   */
  static resolveForCampaign(store, campaignId, globalSettings = null) {
    const settings = CampaignModelSettings.Settings;
    const baseSettings = globalSettings !== null ? globalSettings : store.getSettings();
    const campaign = (
      typeof campaignId === settings.TypeNames.String &&
      campaignId.trim().length > settings.Zero &&
      typeof store.getCampaign === settings.TypeNames.Function
    )
      ? store.getCampaign(campaignId)
      : null;
    return {
      models: campaign !== null && campaign !== undefined && campaign.models !== undefined
        ? campaign.models
        : baseSettings.models,
      sampling: campaign !== null && campaign !== undefined && campaign.sampling !== undefined
        ? campaign.sampling
        : baseSettings.sampling,
    };
  }

  /**
   * @param {unknown} value
   * @param {string} label
   * @param {ReadonlySet<string>} allowedSet
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static #assertPlainObject(value, label, allowedSet) {
    const settings = CampaignModelSettings.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(value)) {
      throw new TypeError(messages.notPlainObject(label));
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(messages.symbolKeys(label));
    }
    for (const key of Object.keys(value)) {
      if (!allowedSet.has(key)) {
        throw new RangeError(messages.unsupportedField(label, key));
      }
    }
  }

  static {
    Object.freeze(this);
  }
}
