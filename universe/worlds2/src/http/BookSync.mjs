import { CardFiling } from '../scribe/CardFiling.mjs';
import { ScribeCategory } from '../scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../scribe/ScribeLogCore.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';

export class BookSync {
  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['store', 'scribeService']),
    OptionsLabel: 'BookSync',
    Zero: 0,
  });

  #store;
  #scribeService;

  /**
   * @param {{store: object, scribeService: object}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = BookSync.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#store = options.store;
    this.#scribeService = options.scribeService;
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @returns {object}
   * @throws {Error}
   */
  syncCharacterSubjectInBook(campaignId, character) {
    const loaded = this.#scribeService.loadState(campaignId);
    const excludeSubjectIds = new Set();
    for (const otherCharacter of this.#scribeService.listAllCharacters(campaignId)) {
      if (
        otherCharacter.id !== character.id &&
        typeof otherCharacter.scribeSubjectId === SqliteStore.Settings.StringType &&
        otherCharacter.scribeSubjectId.trim().length > BookSync.#Settings.Zero
      ) {
        const trimmedId = otherCharacter.scribeSubjectId.trim();
        excludeSubjectIds.add(trimmedId);
        excludeSubjectIds.add(ScribeKnowledge.survivor(loaded.state, trimmedId));
      }
    }
    const synced = ScribeLogCore.syncCharacterSubject(loaded.log, loaded.state, {
      subjectId: character.scribeSubjectId,
      name: character.name,
      aliases: character.aliases,
      kind: ScribeCategory.SubjectKinds.Character,
      excludeSubjectIds,
    });
    if (synced.changed) {
      this.#store.saveScribeBook(campaignId, {
        bookJson: JSON.stringify(loaded.log),
        lastTurnSeq: loaded.lastTurnSeq,
        dirty: loaded.dirty,
      });
    }
    if (character.scribeSubjectId !== synced.subjectId) {
      const updated = this.#store.updateCharacter(campaignId, character.id, {
        scribeSubjectId: synced.subjectId,
      });
      if (updated !== null) {
        return updated;
      }
    }
    return character;
  }

  /**
   * @param {string} campaignId
   * @param {object} character
   * @param {CharacterCard} before
   * @returns {object}
   * @throws {Error}
   */
  syncCharacterInBook(campaignId, character, before) {
    const settings = BookSync.#Settings;
    const bookRow = this.#store.getScribeBook(campaignId);
    const baseline = character.scribeSubjectId === null ? CharacterCard.empty() : before;
    const appearanceChanged = CardFiling.changedFields(baseline, character.card).length > settings.Zero;
    if (bookRow === null && !appearanceChanged) {
      return character;
    }
    if (character.archived && character.scribeSubjectId === null) {
      return character;
    }
    const synchronized = this.syncCharacterSubjectInBook(campaignId, character);
    if (!appearanceChanged) {
      return synchronized;
    }
    if (
      synchronized.card.hiddenFeatures.trim().length > settings.Zero &&
      synchronized.card.hiddenFeaturesKnownBy.length > settings.Zero
    ) {
      for (const knowerId of synchronized.card.hiddenFeaturesKnownBy) {
        const knower = this.#store.getCharacter(campaignId, knowerId);
        if (knower !== null && !knower.archived && knower.scribeSubjectId === null) {
          this.syncCharacterSubjectInBook(campaignId, knower);
        }
      }
    }
    const filedCard = this.#scribeService.fileCardAppearance({
      campaignId,
      subjectId: synchronized.scribeSubjectId,
      before: baseline,
      after: synchronized.card,
    });
    return this.#store.setCardFiledFactIds(campaignId, synchronized.id, filedCard.filedFactIds);
  }
}
