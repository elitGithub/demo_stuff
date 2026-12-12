import { CharacterCard } from './CharacterCard.mjs';
import { ReasoningEffort } from './enums/ReasoningEffort.mjs';

export class CampaignModelSettings {
  static #SamplingFields = Object.freeze({
    Temperature: 'temperature',
    MinP: 'minP',
    FrequencyPenalty: 'frequencyPenalty',
    PresencePenalty: 'presencePenalty',
    Reasoning: 'reasoning',
  });

  static #SamplingBounds = Object.freeze({
    MinTemperature: 0,
    MaxTemperature: 2,
    MinPMin: 0,
    MinPMax: 1,
    MinPenalty: -2,
    MaxPenalty: 2,
  });

  static #SlotNames = Object.freeze({
    Director: 'director',
    Composer: 'composer',
    Main: 'main',
    Recurring: 'recurring',
    Scribe: 'scribe',
    Pedant: 'pedant',
    Muse: 'muse',
    BookPass: 'bookPass',
    BrainRound: 'brainRound',
    ProseFallback: 'proseFallback',
    LogicFallback: 'logicFallback',
  });

  static Settings = Object.freeze({
    ModelsKey: 'models',
    SamplingKey: 'sampling',
    SlotNames: CampaignModelSettings.#SlotNames,
    Slots: Object.freeze([
      CampaignModelSettings.#SlotNames.Director,
      CampaignModelSettings.#SlotNames.Composer,
      CampaignModelSettings.#SlotNames.Main,
      CampaignModelSettings.#SlotNames.Recurring,
      CampaignModelSettings.#SlotNames.Scribe,
      CampaignModelSettings.#SlotNames.Pedant,
      CampaignModelSettings.#SlotNames.Muse,
      CampaignModelSettings.#SlotNames.BookPass,
      CampaignModelSettings.#SlotNames.BrainRound,
      CampaignModelSettings.#SlotNames.ProseFallback,
      CampaignModelSettings.#SlotNames.LogicFallback,
    ]),
    SlotSet: Object.freeze(new Set([
      CampaignModelSettings.#SlotNames.Director,
      CampaignModelSettings.#SlotNames.Composer,
      CampaignModelSettings.#SlotNames.Main,
      CampaignModelSettings.#SlotNames.Recurring,
      CampaignModelSettings.#SlotNames.Scribe,
      CampaignModelSettings.#SlotNames.Pedant,
      CampaignModelSettings.#SlotNames.Muse,
      CampaignModelSettings.#SlotNames.BookPass,
      CampaignModelSettings.#SlotNames.BrainRound,
      CampaignModelSettings.#SlotNames.ProseFallback,
      CampaignModelSettings.#SlotNames.LogicFallback,
    ])),
    OptionalSlotSet: Object.freeze(new Set([
      CampaignModelSettings.#SlotNames.ProseFallback,
      CampaignModelSettings.#SlotNames.LogicFallback,
    ])),
    SamplingFields: CampaignModelSettings.#SamplingFields,
    SamplingFieldKeys: Object.freeze([
      CampaignModelSettings.#SamplingFields.Temperature,
      CampaignModelSettings.#SamplingFields.MinP,
      CampaignModelSettings.#SamplingFields.FrequencyPenalty,
      CampaignModelSettings.#SamplingFields.PresencePenalty,
      CampaignModelSettings.#SamplingFields.Reasoning,
    ]),
    SamplingFieldSet: Object.freeze(new Set([
      CampaignModelSettings.#SamplingFields.Temperature,
      CampaignModelSettings.#SamplingFields.MinP,
      CampaignModelSettings.#SamplingFields.FrequencyPenalty,
      CampaignModelSettings.#SamplingFields.PresencePenalty,
      CampaignModelSettings.#SamplingFields.Reasoning,
    ])),
    SamplingBounds: CampaignModelSettings.#SamplingBounds,
    NumericFieldBounds: Object.freeze({
      [CampaignModelSettings.#SamplingFields.Temperature]: Object.freeze([
        CampaignModelSettings.#SamplingBounds.MinTemperature,
        CampaignModelSettings.#SamplingBounds.MaxTemperature,
      ]),
      [CampaignModelSettings.#SamplingFields.MinP]: Object.freeze([
        CampaignModelSettings.#SamplingBounds.MinPMin,
        CampaignModelSettings.#SamplingBounds.MinPMax,
      ]),
      [CampaignModelSettings.#SamplingFields.FrequencyPenalty]: Object.freeze([
        CampaignModelSettings.#SamplingBounds.MinPenalty,
        CampaignModelSettings.#SamplingBounds.MaxPenalty,
      ]),
      [CampaignModelSettings.#SamplingFields.PresencePenalty]: Object.freeze([
        CampaignModelSettings.#SamplingBounds.MinPenalty,
        CampaignModelSettings.#SamplingBounds.MaxPenalty,
      ]),
    }),
    ReasoningSet: Object.freeze(new Set(ReasoningEffort.AllValues)),
    DefaultSampling: Object.freeze({
      director: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      composer: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      main: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      recurring: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.None,
      }),
      [CampaignModelSettings.#SlotNames.Scribe]: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      [CampaignModelSettings.#SlotNames.Pedant]: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      [CampaignModelSettings.#SlotNames.Muse]: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      [CampaignModelSettings.#SlotNames.BookPass]: Object.freeze({
        temperature: 0.2,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Low,
      }),
      [CampaignModelSettings.#SlotNames.BrainRound]: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
      [CampaignModelSettings.#SlotNames.ProseFallback]: Object.freeze({
        temperature: 0.7,
        minP: 0.06,
        frequencyPenalty: 0.15,
        presencePenalty: 0.15,
        reasoning: ReasoningEffort.Minimal,
      }),
      [CampaignModelSettings.#SlotNames.LogicFallback]: Object.freeze({
        temperature: 0.3,
        minP: null,
        frequencyPenalty: null,
        presencePenalty: null,
        reasoning: ReasoningEffort.Minimal,
      }),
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
      /**
       * @param {string} fieldPath
       * @returns {string}
       */
      reasoningType(fieldPath) {
        return `${fieldPath} must be a string.`;
      },
    }),
  });

  /**
   * @returns {{director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string, proseFallback: string, logicFallback: string}}
   */
  static emptyModels() {
    const emptyText = CampaignModelSettings.Settings.EmptyText;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    return {
      [slotNames.Director]: emptyText,
      [slotNames.Composer]: emptyText,
      [slotNames.Main]: emptyText,
      [slotNames.Recurring]: emptyText,
      [slotNames.Scribe]: emptyText,
      [slotNames.Pedant]: emptyText,
      [slotNames.Muse]: emptyText,
      [slotNames.BookPass]: emptyText,
      [slotNames.BrainRound]: emptyText,
      [slotNames.ProseFallback]: emptyText,
      [slotNames.LogicFallback]: emptyText,
    };
  }

  /**
   * @returns {{director: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, composer: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, main: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, recurring: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, scribe: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, pedant: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, muse: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, bookPass: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, brainRound: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, proseFallback: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, logicFallback: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}}}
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
   * @returns {{director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string, proseFallback: string, logicFallback: string}}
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
        const candidate = rawValue[slotKey];
        const inheritsOptionalFallback =
          baseModels !== null &&
          settings.OptionalSlotSet.has(slotKey) &&
          candidate.trim().length === settings.Zero;
        if (!inheritsOptionalFallback) {
          normalized[slotKey] = candidate;
        }
      }
    }
    return normalized;
  }

  /**
   * @param {unknown} rawValue
   * @param {Record<string, {temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string}> | null} [fallbackSampling]
   * @returns {{director: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, composer: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, main: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, recurring: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, scribe: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, pedant: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, muse: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, bookPass: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, brainRound: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}}}
   */
  static normalizeSampling(rawValue, fallbackSampling = null) {
    const settings = CampaignModelSettings.Settings;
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
        for (const [fieldKey, [minValue, maxValue]] of Object.entries(settings.NumericFieldBounds)) {
          if (CampaignModelSettings.isValidSamplingValue(candidateSlot[fieldKey], minValue, maxValue)) {
            normalized[slotKey][fieldKey] = candidateSlot[fieldKey] === settings.Zero
              ? settings.Zero
              : candidateSlot[fieldKey];
          }
        }
        const candidateReasoning = candidateSlot[fields.Reasoning];
        if (typeof candidateReasoning === settings.TypeNames.String && settings.ReasoningSet.has(candidateReasoning)) {
          normalized[slotKey][fields.Reasoning] = candidateReasoning;
        }
      }
    }
    return normalized;
  }

  /**
   * @param {Record<string, string>} currentModels
   * @param {unknown} patchValue
   * @returns {{models: {director: string, composer: string, main: string, recurring: string, scribe: string, pedant: string, muse: string, bookPass: string, brainRound: string}, changed: boolean}}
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
   * @param {Record<string, {temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string}>} currentSampling
   * @param {unknown} patchValue
   * @returns {{sampling: {director: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, composer: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, main: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, recurring: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, scribe: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, pedant: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, muse: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, bookPass: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}, brainRound: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}}, changed: boolean}}
   * @throws {TypeError | RangeError}
   */
  static mergeSamplingPatch(currentSampling, patchValue) {
    const settings = CampaignModelSettings.Settings;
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
        const fieldPath = `${settings.SamplingKey}${settings.Dot}${slotName}${settings.Dot}${fieldKey}`;
        if (fieldKey === settings.SamplingFields.Reasoning) {
          if (typeof fieldValue !== settings.TypeNames.String) {
            throw new TypeError(messages.reasoningType(fieldPath));
          }
          ReasoningEffort.label(fieldValue);
          nextSampling[slotName][fieldKey] = fieldValue;
          changed = true;
          continue;
        }
        const [minValue, maxValue] = settings.NumericFieldBounds[fieldKey];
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
   * @param {{models?: Record<string, string>, sampling?: Record<string, {temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string}>} | null} [globalSettings]
   * @returns {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>}}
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
        ? CampaignModelSettings.normalizeModels(campaign.models, baseSettings.models)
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
