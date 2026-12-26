import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { HttpError } from './HttpError.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class ModelChecks {
  static InvalidOverrideMessage = 'modelOverride must be a string or null.';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['modelAvailability']),
    OptionsLabel: 'ModelChecks',
    Zero: 0,
    Space: ' ',
    Messages: Object.freeze({
      ModelsNotObject: 'models must be an object.',
      /**
       * @param {string} slotName
       * @returns {string}
       */
      unknownModelSlot(slotName) {
        return `models.${slotName} is not a model slot.`;
      },
      /**
       * @param {string} slotName
       * @returns {string}
       */
      slotModelNotString(slotName) {
        return `models.${slotName} must be a string.`;
      },
    }),
  });

  #modelAvailability;

  /**
   * @param {{modelAvailability: object}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = ModelChecks.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#modelAvailability = options.modelAvailability;
  }

  /**
   * @param {unknown} modelOverride
   * @returns {void}
   * @throws {Error}
   */
  static assertOverrideType(modelOverride) {
    if (
      modelOverride !== undefined &&
      modelOverride !== null &&
      typeof modelOverride !== CampaignModelSettings.Settings.TypeNames.String
    ) {
      throw HttpError.create(HttpStatus.BadRequest, ModelChecks.InvalidOverrideMessage);
    }
  }

  /**
   * @param {unknown} modelsPayload
   * @param {{signal: AbortSignal, storedModels?: Record<string, string> | null}} options
   * @returns {Promise<string[]>}
   * @throws {Error}
   */
  async validateAndCheckSlotModels(modelsPayload, { signal, storedModels = null }) {
    const settings = ModelChecks.#Settings;
    if (!CharacterCard.isPlainObject(modelsPayload)) {
      throw HttpError.create(HttpStatus.BadRequest, settings.Messages.ModelsNotObject);
    }
    for (const [slotName, slotModel] of Object.entries(modelsPayload)) {
      if (!CampaignModelSettings.Settings.SlotSet.has(slotName)) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.unknownModelSlot(slotName));
      }
      if (typeof slotModel !== CampaignModelSettings.Settings.TypeNames.String) {
        throw HttpError.create(HttpStatus.BadRequest, settings.Messages.slotModelNotString(slotName));
      }
    }
    const slotChecks = await this.#modelAvailability.checkSlotChanges(modelsPayload, { signal, storedModels });
    return ModelChecks.requireAccepted(slotChecks);
  }

  /**
   * @param {{refusals: string[], warnings: string[]}} checks
   * @returns {string[]}
   * @throws {Error}
   */
  static requireAccepted(checks) {
    const settings = ModelChecks.#Settings;
    if (checks.refusals.length > settings.Zero) {
      throw HttpError.create(HttpStatus.BadRequest, checks.refusals.join(settings.Space));
    }
    return checks.warnings;
  }

  /**
   * @param {unknown} modelsPayload
   * @param {{signal: AbortSignal, storedModels?: Record<string, string> | null}} options
   * @returns {Promise<string[] | null>}
   * @throws {Error}
   */
  async checkOptionalSlotModels(modelsPayload, options) {
    return modelsPayload !== undefined ? await this.validateAndCheckSlotModels(modelsPayload, options) : null;
  }

  /**
   * @param {string} campaignId
   * @param {{slots?: ReadonlyArray<string>, includeOverrides?: boolean}} [availabilityOptions]
   * @returns {void}
   * @throws {Error}
   */
  assertModelsAvailable(campaignId, availabilityOptions = undefined) {
    const blockingMessage = this.#modelAvailability.blockingMessage(campaignId, availabilityOptions);
    if (blockingMessage !== null) {
      throw HttpError.create(HttpStatus.Conflict, blockingMessage);
    }
  }
}
