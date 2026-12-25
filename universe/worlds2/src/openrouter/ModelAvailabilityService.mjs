import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { PlainObjectCheck } from '../store/PlainObjectCheck.mjs';
import { ModelAvailability } from './ModelAvailability.mjs';
import { ModelCatalog } from './ModelCatalog.mjs';

export class ModelAvailabilityService {
  static TurnSlots = Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe']);
  static #Slots = CampaignModelSettings.Settings.Slots;
  static #Status = Object.freeze({
    BadRequest: 400,
    Conflict: 409,
  });
  static #Message = Object.freeze({
    MissingDirectorModel: 'Director model is not configured.',
    EmptyText: '',
    BlockingMessageOptionsLabel: 'blockingMessageForModel options',
    BlockingMessageAllowedKeys: Object.freeze(['modelId', 'label']),
    LabelTypeError: 'label must be a string.',
    LabelEmptyError: 'label must be a non-empty string.',
    ModelIdTypeError: 'modelId must be null, undefined, or a string.',
  });

  #modelCatalog;
  #store;
  #scribeService;

  /**
   * @param {{modelCatalog: ModelCatalog, store: object, scribeService: object}} options
   * @throws {TypeError}
   */
  constructor({ modelCatalog, store, scribeService } = {}) {
    if (
      modelCatalog === null ||
      typeof modelCatalog !== 'object' ||
      typeof modelCatalog.checkModel !== 'function' ||
      typeof modelCatalog.modelStatus !== 'function' ||
      typeof modelCatalog.modelCheckedAt !== 'function'
    ) {
      throw new TypeError('modelCatalog must provide checkModel(), modelStatus() and modelCheckedAt().');
    }
    if (store === null || typeof store !== 'object' || typeof store.getSettings !== 'function') {
      throw new TypeError('store must provide getSettings().');
    }
    if (
      scribeService === null ||
      typeof scribeService !== 'object' ||
      typeof scribeService.listAllCharacters !== 'function'
    ) {
      throw new TypeError('scribeService must provide listAllCharacters().');
    }
    this.#modelCatalog = modelCatalog;
    this.#store = store;
    this.#scribeService = scribeService;
  }

  /**
   * @param {Record<string, string>} nextModels
   * @param {{signal?: AbortSignal | null, storedModels?: Record<string, string> | null}} [options]
   * @returns {Promise<{refusals: string[], warnings: string[]}>}
   * @throws {Error}
   */
  async checkSlotChanges(nextModels, { signal = null, storedModels = null } = {}) {
    const settings = CampaignModelSettings.Settings;
    const baselineModels = storedModels !== null ? storedModels : this.#store.getSettings().models;
    const changedSlots = ModelAvailabilityService.#Slots
      .filter((slotName) => typeof nextModels[slotName] === settings.TypeNames.String)
      .map((slotName) => ({ slotName, modelId: nextModels[slotName].trim() }))
      .filter((entry) => {
        const storedValue = baselineModels[entry.slotName];
        const baselineId = typeof storedValue === settings.TypeNames.String
          ? storedValue.trim()
          : ModelAvailabilityService.#Message.EmptyText;
        return entry.modelId.length > settings.Zero && entry.modelId !== baselineId;
      });

    const outcomes = await Promise.all(changedSlots.map(async (entry) => {
      if (!ModelCatalog.isValidModelId(entry.modelId)) {
        return {
          refusal: `the ${entry.slotName} slot model '${entry.modelId}' is not a valid OpenRouter model ID`,
          warnings: [],
        };
      }
      const result = await this.#modelCatalog.checkModel(entry.modelId, { signal });
      return ModelAvailabilityService.#interpretResult(result, {
        refusal: `the ${entry.slotName} slot model ${entry.modelId} is not served by any OpenRouter provider`,
        warning: `The ${entry.slotName} slot model ${entry.modelId} could not be checked: `,
      });
    }));
    return ModelAvailabilityService.#collect(outcomes);
  }

  /**
   * @param {string} characterName
   * @param {string | null} storedOverride
   * @param {string | null} nextOverride
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<{refusals: string[], warnings: string[]}>}
   * @throws {Error}
   */
  async checkOverrideChange(characterName, storedOverride, nextOverride, { signal = null } = {}) {
    const nextId = typeof nextOverride === 'string' ? nextOverride.trim() : '';
    const storedId = typeof storedOverride === 'string' ? storedOverride.trim() : '';
    if (nextId.length === 0 || nextId === storedId) {
      return { refusals: [], warnings: [] };
    }
    if (!ModelCatalog.isValidModelId(nextId)) {
      return ModelAvailabilityService.#collect([{
        refusal: `${characterName}'s model override '${nextId}' is not a valid OpenRouter model ID`,
        warnings: [],
      }]);
    }
    const result = await this.#modelCatalog.checkModel(nextId, { signal });
    return ModelAvailabilityService.#collect([
      ModelAvailabilityService.#interpretResult(result, {
        refusal: `${characterName}'s model override ${nextId} is not served by any OpenRouter provider`,
        warning: `${characterName}'s model override ${nextId} could not be checked: `,
      }),
    ]);
  }

  /**
   * @param {string} campaignId
   * @param {{slots?: ReadonlyArray<string>, includeOverrides?: boolean}} [options]
   * @returns {string | null}
   * @throws {RangeError}
   */
  blockingMessage(campaignId, { slots = ModelAvailabilityService.TurnSlots, includeOverrides = true } = {}) {
    const settings = CampaignModelSettings.Settings;
    const parts = [];
    const models = CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models;
    for (const slotName of slots) {
      const rawModelId = models[slotName];
      const modelId = typeof rawModelId === settings.TypeNames.String
        ? rawModelId
        : ModelAvailabilityService.#Message.EmptyText;
      if (modelId.length > settings.Zero && this.#modelCatalog.modelStatus(modelId) === ModelAvailability.Unserved) {
        parts.push(
          `the ${slotName} slot uses ${modelId}, which no OpenRouter provider serves (checked ${this.#modelCatalog.modelCheckedAt(modelId)})`,
        );
      }
    }
    const characters = includeOverrides ? this.#scribeService.listAllCharacters(campaignId) : [];
    for (const character of characters) {
      const modelId = character.modelOverride;
      if (
        character.archived !== true &&
        typeof modelId === 'string' &&
        modelId.length > 0 &&
        this.#modelCatalog.modelStatus(modelId) === ModelAvailability.Unserved
      ) {
        parts.push(
          `${character.name}'s model override ${modelId} is not served by any OpenRouter provider (checked ${this.#modelCatalog.modelCheckedAt(modelId)})`,
        );
      }
    }
    if (parts.length === 0) {
      return null;
    }
    return `Refused: ${parts.join('; ')}. Change it in Settings or the character window.`;
  }

  /**
   * @param {{modelId?: string | null, label?: string}} [options]
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  blockingMessageForModel(options = {}) {
    const settings = CampaignModelSettings.Settings;
    const messages = ModelAvailabilityService.#Message;
    PlainObjectCheck.assert(
      options,
      messages.BlockingMessageOptionsLabel,
      messages.BlockingMessageAllowedKeys,
    );
    const { modelId, label } = options;
    if (typeof label !== settings.TypeNames.String) {
      throw new TypeError(messages.LabelTypeError);
    }
    const trimmedLabel = label.trim();
    if (trimmedLabel.length === settings.Zero) {
      throw new RangeError(messages.LabelEmptyError);
    }
    if (
      modelId !== undefined &&
      modelId !== null &&
      typeof modelId !== settings.TypeNames.String
    ) {
      throw new TypeError(messages.ModelIdTypeError);
    }
    const trimmedModelId = typeof modelId === settings.TypeNames.String
      ? modelId.trim()
      : messages.EmptyText;
    if (
      trimmedModelId.length === settings.Zero ||
      this.#modelCatalog.modelStatus(trimmedModelId) !== ModelAvailability.Unserved
    ) {
      return null;
    }
    const checkedAt = this.#modelCatalog.modelCheckedAt(trimmedModelId);
    return `Refused: ${trimmedLabel} uses ${trimmedModelId}, which no OpenRouter provider serves (checked ${checkedAt}). Change it in Settings or the character window.`;
  }

  /**
   * @param {unknown} modelId
   * @param {{isOverride?: boolean, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{ok: boolean, statusCode: 400 | 409 | null, message: string | null}>>}
   * @throws {TypeError | Error}
   */
  async checkResolvedModel(modelId, { isOverride = false, signal = null } = {}) {
    if (typeof isOverride !== 'boolean') {
      throw new TypeError('isOverride must be a boolean.');
    }
    if (typeof modelId !== 'string' || modelId.trim().length === 0) {
      return Object.freeze({
        ok: false,
        statusCode: ModelAvailabilityService.#Status.BadRequest,
        message: ModelAvailabilityService.#Message.MissingDirectorModel,
      });
    }
    const trimmedModelId = modelId.trim();
    if (isOverride && !ModelCatalog.isValidModelId(trimmedModelId)) {
      return Object.freeze({
        ok: false,
        statusCode: ModelAvailabilityService.#Status.BadRequest,
        message: `Model override '${trimmedModelId}' is not a valid OpenRouter model ID.`,
      });
    }
    const cachedStatus = this.#modelCatalog.modelStatus(trimmedModelId);
    if (cachedStatus === ModelAvailability.Unserved) {
      const checkedAt = this.#modelCatalog.modelCheckedAt(trimmedModelId);
      const checkedSuffix = typeof checkedAt === 'string' && checkedAt.length > 0
        ? ` (checked ${checkedAt})`
        : ModelAvailabilityService.#Message.EmptyText;
      return Object.freeze({
        ok: false,
        statusCode: ModelAvailabilityService.#Status.Conflict,
        message: `Refused: model ${trimmedModelId} is not served by any OpenRouter provider${checkedSuffix}.`,
      });
    }
    if (isOverride && cachedStatus !== ModelAvailability.Served) {
      const checkResult = await this.#modelCatalog.checkModel(trimmedModelId, { signal });
      if (checkResult.outcome === ModelAvailability.Unserved) {
        return Object.freeze({
          ok: false,
          statusCode: ModelAvailabilityService.#Status.Conflict,
          message: `Refused: model ${trimmedModelId} is not served by any OpenRouter provider.`,
        });
      }
    }
    return Object.freeze({
      ok: true,
      statusCode: null,
      message: null,
    });
  }

  /**
   * @param {{outcome: string, reason: string | null, cacheWarning: string | null}} result
   * @param {{refusal: string, warning: string}} texts
   * @returns {{refusal: string | null, warnings: string[]}}
   */
  static #interpretResult(result, { refusal, warning }) {
    const warnings = [];
    let refusalText = null;
    if (result.outcome === ModelAvailability.Unserved) {
      refusalText = refusal;
    } else if (result.outcome === ModelAvailability.Unchecked) {
      warnings.push(`${warning}${result.reason}.`);
    }
    if (result.cacheWarning !== null) {
      warnings.push(result.cacheWarning);
    }
    return { refusal: refusalText, warnings };
  }

  /**
   * @param {Array<{refusal: string | null, warnings: string[]}>} outcomes
   * @returns {{refusals: string[], warnings: string[]}}
   */
  static #collect(outcomes) {
    const parts = outcomes.map((outcome) => outcome.refusal).filter((refusal) => refusal !== null);
    return {
      refusals: parts.length > 0 ? [`Not saved: ${parts.join('; ')}.`] : [],
      warnings: outcomes.flatMap((outcome) => outcome.warnings),
    };
  }
}
