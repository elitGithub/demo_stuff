import { CampaignType } from '../store/enums/CampaignType.mjs';
import { EncounterNpcPresence } from '../store/enums/EncounterNpcPresence.mjs';
import { HttpError } from './HttpError.mjs';
import { OptionsCheck } from './OptionsCheck.mjs';
import { RequestChecks } from './RequestChecks.mjs';
import { HttpStatus } from './enums/HttpStatus.mjs';

export class CampaignGate {
  static BusyMessage = 'Something else is running for this campaign. Try again when it has finished.';

  static #Settings = Object.freeze({
    OptionKeys: Object.freeze(['store', 'turnEngine']),
    OptionsLabel: 'CampaignGate',
    FunctionType: 'function',
    Zero: 0,
    One: 1,
    CampaignNotFoundPrefix: 'Campaign not found: ',
    NotAvailableForSoloMessage: 'Not available for solo campaigns.',
  });

  #store;
  #turnEngine;
  #exclusiveCampaignOps = new Set();
  #activeCampaignLlmCounts = new Map();
  #deletingCampaigns = new Set();

  /**
   * @param {{store: object, turnEngine: object}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = CampaignGate.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.#store = options.store;
    this.#turnEngine = options.turnEngine;
  }

  /**
   * @returns {Error}
   */
  static #busyError() {
    return HttpError.create(HttpStatus.Conflict, CampaignGate.BusyMessage);
  }

  /**
   * @param {string} campaignId
   * @returns {string}
   */
  static campaignNotFoundMessage(campaignId) {
    return `${CampaignGate.#Settings.CampaignNotFoundPrefix}${campaignId}`;
  }

  /**
   * @param {{playerCharacterId?: string | null}} campaign
   * @param {Array<{id: string, archived?: boolean}>} characters
   * @returns {{id: string, archived?: boolean} | null}
   */
  static findPlayer(campaign, characters) {
    return campaign.playerCharacterId
      ? (characters.find((character) => character.id === campaign.playerCharacterId && !character.archived) ?? null)
      : null;
  }

  /**
   * @param {{sceneState?: {flashback?: object | null}}} campaign
   * @returns {boolean}
   */
  static hasActiveFlashback(campaign) {
    return campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined;
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  requireCampaign(campaignId) {
    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw HttpError.create(HttpStatus.NotFound, CampaignGate.campaignNotFoundMessage(campaignId));
    }
    return campaign;
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  requireEnsembleCampaign(campaignId) {
    const campaign = this.requireCampaign(campaignId);
    if (campaign.campaignType === CampaignType.Solo) {
      throw HttpError.create(HttpStatus.BadRequest, CampaignGate.#Settings.NotAvailableForSoloMessage);
    }
    return campaign;
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   * @throws {Error}
   */
  requireIdleCampaign(campaignId) {
    if (this.#turnEngine.isInFlight(campaignId) || this.#exclusiveCampaignOps.has(campaignId)) {
      throw CampaignGate.#busyError();
    }
  }

  /**
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  requireIdleExistingCampaign(campaignId) {
    const campaign = this.requireCampaign(campaignId);
    this.requireIdleCampaign(campaignId);
    return campaign;
  }

  /**
   * @param {string} campaignId
   * @returns {object[]}
   * @throws {Error}
   */
  listPresentEncounterNpcs(campaignId) {
    return this.#store
      .listAllEncounterNpcs(campaignId)
      .filter((npc) => npc.presence !== EncounterNpcPresence.Departed);
  }

  /**
   * @param {string} campaignId
   * @param {import('node:http').IncomingMessage} rawRequest
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async readCampaignBody(campaignId, rawRequest, allowedKeys, label) {
    this.requireCampaign(campaignId);
    return await RequestChecks.readCheckedBody(rawRequest, allowedKeys, label);
  }

  /**
   * @param {string} campaignId
   * @param {import('node:http').IncomingMessage} rawRequest
   * @param {readonly string[]} allowedKeys
   * @param {string} label
   * @param {{maxBytes?: number, allowEmpty?: boolean}} [readOptions]
   * @returns {Promise<Record<string, unknown>>}
   * @throws {Error}
   */
  async readEnsembleCampaignBody(campaignId, rawRequest, allowedKeys, label, readOptions = {}) {
    this.requireEnsembleCampaign(campaignId);
    return await RequestChecks.readCheckedBody(rawRequest, allowedKeys, label, readOptions);
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {{exclusive: boolean}} options
   * @param {() => Promise<ResultType>} action
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async withCampaignLock(campaignId, { exclusive }, action) {
    const settings = CampaignGate.#Settings;
    if (this.#deletingCampaigns.has(campaignId)) {
      throw CampaignGate.#busyError();
    }
    if (exclusive) {
      this.requireIdleCampaign(campaignId);
      this.#exclusiveCampaignOps.add(campaignId);
    }
    this.#activeCampaignLlmCounts.set(
      campaignId,
      this.activeOperationCount(campaignId) + settings.One,
    );
    try {
      return await action();
    } finally {
      const nextCount = (this.#activeCampaignLlmCounts.get(campaignId) ?? settings.One) - settings.One;
      if (nextCount <= settings.Zero) {
        this.#activeCampaignLlmCounts.delete(campaignId);
      } else {
        this.#activeCampaignLlmCounts.set(campaignId, nextCount);
      }
      if (exclusive) {
        this.#exclusiveCampaignOps.delete(campaignId);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {{signal?: AbortSignal | null}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async awaitCampaignBookkeeping(campaignId, options = {}) {
    if (typeof this.#turnEngine.awaitBookkeeping === CampaignGate.#Settings.FunctionType) {
      await this.#turnEngine.awaitBookkeeping(campaignId, options);
    }
  }

  /**
   * @template ResultType
   * @param {string} campaignId
   * @param {() => ResultType | Promise<ResultType>} action
   * @returns {Promise<ResultType>}
   * @throws {Error}
   */
  async withExclusiveLockAfterBookkeeping(campaignId, action) {
    return await this.withCampaignLock(campaignId, { exclusive: true }, async () => {
      await this.awaitCampaignBookkeeping(campaignId);
      return await action();
    });
  }

  /**
   * @param {string} campaignId
   * @param {{clearStatus?: boolean}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async abortCampaignBookkeeping(campaignId, options = {}) {
    if (typeof this.#turnEngine.abortBookkeeping === CampaignGate.#Settings.FunctionType) {
      await this.#turnEngine.abortBookkeeping(campaignId, options);
    }
  }

  /**
   * @param {string} campaignId
   * @returns {number}
   */
  activeOperationCount(campaignId) {
    return this.#activeCampaignLlmCounts.get(campaignId) ?? CampaignGate.#Settings.Zero;
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   */
  beginDelete(campaignId) {
    this.#deletingCampaigns.add(campaignId);
  }

  /**
   * @param {string} campaignId
   * @returns {void}
   */
  endDelete(campaignId) {
    this.#deletingCampaigns.delete(campaignId);
  }
}
