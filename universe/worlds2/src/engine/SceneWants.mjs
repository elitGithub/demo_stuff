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
    Messages: Object.freeze({
      OptionsNotObject: 'SceneWants options must be a plain object.',
      CharactersNotArray: 'characters must be an array.',
      PreStateNotObject: 'preState must be a plain object.',
      PreStateIdsNotArrays: 'preState.presentIds and remoteIds must be arrays.',
      EntriesNotMap: 'entriesByCharacterId must be a Map.',
      PlayerCharacterIdInvalid: 'playerCharacterId must be null or a string.',
    }),
  });

  /**
   * @param {{characters: ReadonlyArray<object>, preState: object, entriesByCharacterId: Map<string, ReadonlyArray<object>>, playerCharacterId: string | null}} options
   * @returns {Readonly<{wantLines: ReadonlyArray<Readonly<{slug: string, text: string}>>, preferenceLines: ReadonlyArray<Readonly<{slug: string, text: string}>>}>}
   * @throws {TypeError}
   */
  static build(options = {}) {
    const settings = SceneWants.Settings;
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(settings.Messages.OptionsNotObject);
    }
    const { characters, preState, entriesByCharacterId, playerCharacterId } = options;
    if (!Array.isArray(characters)) {
      throw new TypeError(settings.Messages.CharactersNotArray);
    }
    if (preState === null || typeof preState !== 'object' || Array.isArray(preState)) {
      throw new TypeError(settings.Messages.PreStateNotObject);
    }
    if (!Array.isArray(preState.presentIds) || !Array.isArray(preState.remoteIds)) {
      throw new TypeError(settings.Messages.PreStateIdsNotArrays);
    }
    if (!(entriesByCharacterId instanceof Map)) {
      throw new TypeError(settings.Messages.EntriesNotMap);
    }
    if (playerCharacterId !== null && typeof playerCharacterId !== 'string') {
      throw new TypeError(settings.Messages.PlayerCharacterIdInvalid);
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

    if ((preState.pinnedStyle ?? preState.style) !== SceneStyle.Explicit) {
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
