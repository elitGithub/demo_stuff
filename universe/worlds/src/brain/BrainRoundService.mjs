import { ConflictError } from '../store/ConflictError.mjs';
import { CoverageReason } from '../store/enums/CoverageReason.mjs';
import { SqliteStore } from '../store/SqliteStore.mjs';

/**
 * @returns {Error & {statusCode: number}}
 */
function notFoundError() {
  const settings = BrainRoundService.Settings;
  const error = new Error(settings.Messages.NotFound);
  error.statusCode = settings.NotFoundStatus;
  return error;
}

export class BrainRoundService {
  static Settings = Object.freeze({
    NotFoundStatus: 404,
    NewestTurnLimit: 1,
    EmptySeq: 0,
    Slot: Object.freeze({ BrainRound: 'brainRound', Scribe: 'scribe' }),
    Messages: Object.freeze({
      BadStore: 'store must provide loadBrainCoverage().',
      BadAvailability: 'modelAvailability must provide blockingMessage().',
      NotFound: 'Not found.',
      NobodyCovered: 'Nothing new for any main character since the last round.',
      BrainModelMissing: 'Brain round model is not configured.',
      ScribeModelMissing: 'Scribe model is not configured.',
      /**
       * @param {string} name
       * @returns {string}
       */
      notMain(name) {
        return `${name} is not a main character in play.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      proposalsWaiting(name) {
        return `${name} has proposals waiting. Decide them first.`;
      },
      /**
       * @param {string} name
       * @returns {string}
       */
      nothingNew(name) {
        return `Nothing new for ${name} since her last round.`;
      },
    }),
  });

  #store;
  #modelAvailability;

  /**
   * @param {{store: SqliteStore, modelAvailability: {blockingMessage: (campaignId: string, options: {slots: ReadonlyArray<string>, includeOverrides: boolean}) => string | null}}} options
   * @throws {TypeError}
   */
  constructor({ store, modelAvailability }) {
    const messages = BrainRoundService.Settings.Messages;
    if (store === null || typeof store !== 'object' || typeof store.loadBrainCoverage !== 'function') {
      throw new TypeError(messages.BadStore);
    }
    if (
      modelAvailability === null
      || typeof modelAvailability !== 'object'
      || typeof modelAvailability.blockingMessage !== 'function'
    ) {
      throw new TypeError(messages.BadAvailability);
    }
    this.#store = store;
    this.#modelAvailability = modelAvailability;
  }

  /**
   * @param {{campaignId: string, characterIds: ReadonlyArray<string> | null}} options
   * @returns {Readonly<{model: string, scribeModel: string, maxTurns: number, replyReserve: number, toSeq: number, characters: ReadonlyArray<Readonly<{characterId: string, name: string, fromSeq: number, firstRound: boolean, newTurns: number, draft: boolean}>>, needsScribe: boolean}>}
   * @throws {Error}
   */
  plan({ campaignId, characterIds }) {
    const settings = BrainRoundService.Settings;
    const messages = settings.Messages;
    if (this.#store.getCampaign(campaignId) === null) {
      throw notFoundError();
    }
    const coverage = this.#store.loadBrainCoverage(campaignId);
    let chosen = coverage.filter((item) => item.covered);
    if (characterIds !== null) {
      const listed = characterIds.map((characterId) => this.#store.getCharacter(campaignId, characterId));
      if (listed.includes(null)) {
        throw notFoundError();
      }
      for (const character of listed) {
        const item = coverage.find((candidate) => candidate.characterId === character.id);
        if (item === undefined) {
          throw new ConflictError(messages.notMain(character.name));
        }
        if (item.reason === CoverageReason.ProposalsWaiting) {
          throw new ConflictError(messages.proposalsWaiting(character.name));
        }
        if (!item.covered) {
          throw new ConflictError(messages.nothingNew(character.name));
        }
      }
      chosen = coverage.filter((item) => characterIds.includes(item.characterId));
    }
    if (chosen.length === 0) {
      throw new ConflictError(messages.NobodyCovered);
    }
    const appSettings = this.#store.getSettings();
    const model = this.#requireModel(campaignId, appSettings.models, settings.Slot.BrainRound, messages.BrainModelMissing);
    const maxTurns = appSettings.brainRoundTurns;
    const needsScribe = chosen.some(
      (item) => (!item.firstRound && item.newTurns > maxTurns) || item.staleSummaries > 0,
    );
    const scribeModel = needsScribe
      ? this.#requireModel(campaignId, appSettings.models, settings.Slot.Scribe, messages.ScribeModelMissing)
      : appSettings.models[settings.Slot.Scribe].trim();
    if (this.#store.getRunningBrainRound(campaignId) !== null) {
      throw new ConflictError(SqliteStore.Settings.BrainMessages.RoundRunning);
    }
    const newest = this.#store.listTurns(campaignId, { limit: settings.NewestTurnLimit }).items;
    return Object.freeze({
      model,
      scribeModel,
      maxTurns,
      replyReserve: appSettings.replyReserve,
      toSeq: newest.length === 0 ? settings.EmptySeq : newest[0].seq,
      characters: Object.freeze(chosen.map((item) => Object.freeze({
        characterId: item.characterId,
        name: item.name,
        fromSeq: item.readSeq,
        firstRound: item.firstRound,
        newTurns: item.newTurns,
        draft: item.draft,
      }))),
      needsScribe,
    });
  }

  /**
   * @param {string} campaignId
   * @param {Record<string, string>} models
   * @param {string} slotName
   * @param {string} missingMessage
   * @returns {string}
   * @throws {ConflictError}
   */
  #requireModel(campaignId, models, slotName, missingMessage) {
    const model = models[slotName].trim();
    if (model.length === 0) {
      throw new ConflictError(missingMessage);
    }
    const blocking = this.#modelAvailability.blockingMessage(campaignId, { slots: [slotName], includeOverrides: false });
    if (blocking !== null) {
      throw new ConflictError(blocking);
    }
    return model;
  }
}
