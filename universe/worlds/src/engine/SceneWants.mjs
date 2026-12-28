import { ContentCeiling } from '../store/enums/ContentCeiling.mjs';
import { EntryKind } from '../store/enums/EntryKind.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { CharacterBrain } from './CharacterBrain.mjs';

export class SceneWants {
  static Settings = Object.freeze({
    EntrySeparator: '; ',
    NoEntries: Object.freeze([]),
    NoLines: Object.freeze({
      wantLines: Object.freeze([]),
      preferenceLines: Object.freeze([]),
    }),
    AllowedOptionKeys: Object.freeze([
      'characters',
      'preState',
      'entriesByCharacterId',
      'playerCharacterId',
      'contentCeiling',
    ]),
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Symbol: 'symbol',
    }),
    Messages: Object.freeze({
      OptionsNotObject: 'SceneWants options must be a plain object.',
      UnknownOptionPrefix: 'Unknown SceneWants option: ',
      CharactersNotArray: 'characters must be an array.',
      PreStateNotObject: 'preState must be a plain object.',
      PreStateIdsNotArrays: 'preState.presentIds and remoteIds must be arrays.',
      EntriesNotMap: 'entriesByCharacterId must be a Map.',
      PlayerCharacterIdInvalid: 'playerCharacterId must be null or a string.',
      ContentCeilingInvalid: 'contentCeiling must be null or a string.',
      ContentCeilingUnknownPrefix: 'Unknown ContentCeiling: ',
    }),
  });

  /**
   * @param {{characters: ReadonlyArray<object>, preState: object, entriesByCharacterId: Map<string, ReadonlyArray<object>>, playerCharacterId: string | null, contentCeiling?: string | null}} [options]
   * @returns {Readonly<{wantLines: ReadonlyArray<Readonly<{slug: string, text: string}>>, preferenceLines: ReadonlyArray<Readonly<{slug: string, text: string}>>}>}
   * @throws {TypeError | RangeError}
   */
  static build(options = {}) {
    const settings = SceneWants.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.OptionsNotObject);
    }
    const optionsPrototype = Object.getPrototypeOf(options);
    if (optionsPrototype !== Object.prototype && optionsPrototype !== null) {
      throw new TypeError(settings.Messages.OptionsNotObject);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey === settings.Types.Symbol || !settings.AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${settings.Messages.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const {
      characters,
      preState,
      entriesByCharacterId,
      playerCharacterId,
      contentCeiling = null,
    } = options;
    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Messages.CharactersNotArray);
    }
    if (preState === null || typeof preState !== settings.Types.Object || Array.isArray(preState)) {
      throw new TypeError(settings.Messages.PreStateNotObject);
    }
    if (!Array.isArray(preState.presentIds) || !Array.isArray(preState.remoteIds)) {
      throw new TypeError(settings.Messages.PreStateIdsNotArrays);
    }
    if (!(entriesByCharacterId instanceof Map)) {
      throw new TypeError(settings.Messages.EntriesNotMap);
    }
    if (playerCharacterId !== null && typeof playerCharacterId !== settings.Types.String) {
      throw new TypeError(settings.Messages.PlayerCharacterIdInvalid);
    }
    if (contentCeiling !== null && typeof contentCeiling !== settings.Types.String) {
      throw new TypeError(settings.Messages.ContentCeilingInvalid);
    }
    if (contentCeiling !== null && !ContentCeiling.isValid(contentCeiling)) {
      throw new RangeError(`${settings.Messages.ContentCeilingUnknownPrefix}${contentCeiling}`);
    }

    const presentIdSet = new Set(preState.presentIds);
    const remoteIdSet = new Set(preState.remoteIds);
    const listable = characters.filter((character) => {
      return character.archived !== true && character.isPlayer !== true && character.id !== playerCharacterId;
    });
    const listed = [
      ...listable.filter((character) => presentIdSet.has(character.id)),
      ...listable.filter((character) => !presentIdSet.has(character.id) && remoteIdSet.has(character.id)),
    ];

    /**
     * @param {object} character
     * @param {string} kind
     * @returns {Array<string>}
     */
    const newestFirstTexts = (character, kind) => {
      return (entriesByCharacterId.get(character.id) ?? settings.NoEntries)
        .filter((entry) => entry.kind === kind)
        .toReversed()
        .map((entry) => entry.text);
    };

    const wantLines = listed.flatMap((character) => {
      return newestFirstTexts(character, EntryKind.Want).map((text) => Object.freeze({ slug: character.slug, text }));
    });

    const pinnedStyle = preState.pinnedStyle ?? null;
    const resolvedStyle = preState.style ?? SceneStyle.None;
    const effectivePreStyle = pinnedStyle ?? resolvedStyle;
    const includePreferences =
      effectivePreStyle === SceneStyle.Explicit ||
      (
        contentCeiling === ContentCeiling.ExplicitNsfw &&
        pinnedStyle === null &&
        resolvedStyle === SceneStyle.None
      );
    if (!includePreferences) {
      return Object.freeze({ wantLines: Object.freeze(wantLines), preferenceLines: settings.NoLines.preferenceLines });
    }

    const preferenceLines = [];
    for (const character of listed) {
      const cardPart = CharacterBrain.formatIdentityLine(CharacterBrain.sexualPreferencePairs(character.card));
      const entryTexts = newestFirstTexts(character, EntryKind.SexualPreference);
      const entriesPart = entryTexts.length > 0 ? entryTexts.join(settings.EntrySeparator) : null;
      const parts = [cardPart, entriesPart].filter((part) => part !== null);
      if (parts.length > 0) {
        preferenceLines.push(
          Object.freeze({ slug: character.slug, text: parts.join(CharacterBrain.Settings.PipeSeparator) }),
        );
      }
    }
    return Object.freeze({ wantLines: Object.freeze(wantLines), preferenceLines: Object.freeze(preferenceLines) });
  }

  static {
    Object.freeze(this);
  }
}
