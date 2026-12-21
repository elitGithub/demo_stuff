import { CharacterCard } from '../store/CharacterCard.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { FlashbackMode } from '../store/enums/FlashbackMode.mjs';
import { WorldTemplate } from '../store/WorldTemplate.mjs';

export class FlashbackDraft {
  static Settings = Object.freeze({
    AllowedOptionKeys: Object.freeze(['rawDraft', 'campaign', 'characters']),
    AllowedDraftKeys: Object.freeze(['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds']),
    MaxEraLength: 120,
    MaxLocationLength: 120,
    EmptyText: '',
    Zero: 0,
    StringType: 'string',
    ObjectType: 'object',
    PlayerFallback: 'Player',
    ForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern,
    Fields: Object.freeze({
      Options: 'options',
      RawDraft: 'flashbackDraft',
      EraLabel: 'eraLabel',
      Location: 'location',
    }),
    Messages: Object.freeze({
      PlainObjectSuffix: ' must be a plain object.',
      SymbolKeysSuffix: ' must not contain symbol keys.',
      UnknownKeyMiddle: ' contains an unexpected key: ',
      CampaignObject: 'campaign must be a plain object.',
      CharactersArray: 'characters must be an array.',
      AlreadyInFlashback: 'Campaign is already in flashback mode.',
      ModeType: 'flashbackDraft.mode must be a string.',
      PovCharacterIdInvalid: 'flashbackDraft.povCharacterId must be null or a non-empty string.',
      PovRequiredForEnsemble: 'Ensemble flashbacks require a non-null povCharacterId.',
      PovNotFoundPrefix: 'Flashback POV character not found or archived: ',
      TextTypeSuffix: ' must be a string.',
      TextNotWellFormedSuffix: ' contains unpaired UTF-16 surrogates.',
      TextForbiddenSuffix: ' contains forbidden characters.',
      TextTooLongMiddle: ' must be at most ',
      TextTooLongSuffix: ' characters.',
      CastIdsInvalid: 'flashbackDraft.castIds must be an array of non-empty strings.',
      CastNotFoundPrefix: 'Flashback cast character not found or archived: ',
    }),
  });

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} fieldLabel
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainObjectWithKeys(value, allowedKeys, fieldLabel) {
    const settings = FlashbackDraft.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(value)) {
      throw new TypeError(`${fieldLabel}${messages.PlainObjectSuffix}`);
    }
    if (Object.getOwnPropertySymbols(value).length > settings.Zero) {
      throw new TypeError(`${fieldLabel}${messages.SymbolKeysSuffix}`);
    }
    for (const key of Object.keys(value)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${fieldLabel}${messages.UnknownKeyMiddle}${key}`);
      }
    }
  }

  /**
   * @param {unknown} rawValue
   * @param {string} fieldName
   * @param {number} maxLength
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #normalizeTextField(rawValue, fieldName, maxLength) {
    const settings = FlashbackDraft.Settings;
    const messages = settings.Messages;
    const value = rawValue === undefined ? settings.EmptyText : rawValue;
    if (typeof value !== settings.StringType) {
      throw new TypeError(`${fieldName}${messages.TextTypeSuffix}`);
    }
    if (!value.isWellFormed()) {
      throw new RangeError(`${fieldName}${messages.TextNotWellFormedSuffix}`);
    }
    if (settings.ForbiddenPattern.test(value)) {
      throw new RangeError(`${fieldName}${messages.TextForbiddenSuffix}`);
    }
    const trimmed = value.trim();
    if (Array.from(trimmed).length > maxLength) {
      throw new RangeError(`${fieldName}${messages.TextTooLongMiddle}${maxLength}${messages.TextTooLongSuffix}`);
    }
    return trimmed;
  }

  /**
   * @param {unknown} options
   * @returns {Readonly<{mode: string, povCharacterId: string | null, povName: string, eraLabel: string, location: string, castIds: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError | ConflictError}
   */
  static resolve(options) {
    const settings = FlashbackDraft.Settings;
    const messages = settings.Messages;
    const fields = settings.Fields;

    FlashbackDraft.#assertPlainObjectWithKeys(options, settings.AllowedOptionKeys, fields.Options);
    const { rawDraft, campaign, characters } = options;

    if (!CharacterCard.isPlainObject(campaign)) {
      throw new TypeError(messages.CampaignObject);
    }
    if (!Array.isArray(characters)) {
      throw new TypeError(messages.CharactersArray);
    }
    if (
      campaign.sceneState !== null &&
      campaign.sceneState !== undefined &&
      campaign.sceneState.flashback !== null &&
      campaign.sceneState.flashback !== undefined
    ) {
      throw new ConflictError(messages.AlreadyInFlashback);
    }

    FlashbackDraft.#assertPlainObjectWithKeys(rawDraft, settings.AllowedDraftKeys, fields.RawDraft);

    const activeCharsById = new Map();
    for (const character of characters) {
      if (
        character !== null &&
        typeof character === settings.ObjectType &&
        character.archived !== true &&
        typeof character.id === settings.StringType &&
        character.id.length > settings.Zero
      ) {
        activeCharsById.set(character.id, character);
      }
    }

    if (typeof rawDraft.mode !== settings.StringType) {
      throw new TypeError(messages.ModeType);
    }
    FlashbackMode.label(rawDraft.mode);

    const rawPovId = rawDraft.povCharacterId === undefined ? null : rawDraft.povCharacterId;
    if (
      rawPovId !== null &&
      (typeof rawPovId !== settings.StringType || rawPovId.trim().length === settings.Zero)
    ) {
      throw new RangeError(messages.PovCharacterIdInvalid);
    }

    const isEnsemble = campaign.campaignType === CampaignType.Ensemble;
    const playerChar =
      typeof campaign.playerCharacterId === settings.StringType &&
      campaign.playerCharacterId.length > settings.Zero
        ? (activeCharsById.get(campaign.playerCharacterId) ?? null)
        : null;

    let resolvedPovCharacterId = null;
    let povName = settings.PlayerFallback;
    if (rawPovId !== null) {
      const trimmedPovId = rawPovId.trim();
      const povChar = activeCharsById.get(trimmedPovId);
      if (povChar === undefined) {
        throw new RangeError(`${messages.PovNotFoundPrefix}${trimmedPovId}`);
      }
      resolvedPovCharacterId = povChar.id;
      povName = typeof povChar.name === settings.StringType && povChar.name.trim().length > settings.Zero
        ? povChar.name.trim()
        : settings.PlayerFallback;
    } else if (isEnsemble) {
      throw new RangeError(messages.PovRequiredForEnsemble);
    } else if (playerChar !== null) {
      resolvedPovCharacterId = playerChar.id;
      povName = typeof playerChar.name === settings.StringType && playerChar.name.trim().length > settings.Zero
        ? playerChar.name.trim()
        : settings.PlayerFallback;
    }

    const eraLabel = FlashbackDraft.#normalizeTextField(
      rawDraft.eraLabel,
      fields.EraLabel,
      settings.MaxEraLength,
    );
    const location = FlashbackDraft.#normalizeTextField(
      rawDraft.location,
      fields.Location,
      settings.MaxLocationLength,
    );

    const rawCastIds = rawDraft.castIds === undefined ? [] : rawDraft.castIds;
    if (
      !Array.isArray(rawCastIds) ||
      rawCastIds.some((castId) => typeof castId !== settings.StringType || castId.trim().length === settings.Zero)
    ) {
      throw new RangeError(messages.CastIdsInvalid);
    }

    const effectiveCastIds = [];
    const seenCastIds = new Set();
    for (const rawCastId of rawCastIds) {
      const trimmedCastId = rawCastId.trim();
      if (!activeCharsById.has(trimmedCastId)) {
        throw new RangeError(`${messages.CastNotFoundPrefix}${trimmedCastId}`);
      }
      if (!seenCastIds.has(trimmedCastId)) {
        seenCastIds.add(trimmedCastId);
        effectiveCastIds.push(trimmedCastId);
      }
    }

    if (isEnsemble) {
      if (effectiveCastIds.length === settings.Zero && resolvedPovCharacterId !== null) {
        effectiveCastIds.push(resolvedPovCharacterId);
      }
    } else if (playerChar !== null && !seenCastIds.has(playerChar.id)) {
      effectiveCastIds.push(playerChar.id);
    }

    return Object.freeze({
      mode: rawDraft.mode,
      povCharacterId: resolvedPovCharacterId,
      povName,
      eraLabel,
      location,
      castIds: Object.freeze(effectiveCastIds),
    });
  }

  static {
    Object.freeze(this);
  }
}
