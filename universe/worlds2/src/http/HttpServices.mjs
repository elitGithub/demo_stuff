import { OptionsCheck } from './OptionsCheck.mjs';

export class HttpServices {
  static #Settings = Object.freeze({
    OptionKeys: Object.freeze([
      'store',
      'config',
      'serverLog',
      'syncService',
      'autoSync',
      'getSyncStatus',
      'modelCatalog',
      'ruleDefaults',
      'worldDefaults',
      'streamRunner',
      'modelChecks',
      'avatarResponder',
      'campaignGate',
      'pedantService',
      'scribeService',
      'bookSync',
      'turnEngine',
      'secretRedactor',
      'modelAvailability',
      'brainRoundService',
      'sceneImageService',
      'campaignGeneratorService',
      'bookPassService',
      'museService',
      'worldStateExtractorService',
      'worldStateRequest',
      'worldStateMigrationService',
      'relationshipRestructureService',
    ]),
    OptionsLabel: 'HttpServices',
    NotServicesSuffix: ' services must be an HttpServices.',
  });

  store;
  config;
  serverLog;
  syncService;
  autoSync;
  getSyncStatus;
  modelCatalog;
  ruleDefaults;
  worldDefaults;
  streamRunner;
  modelChecks;
  avatarResponder;
  campaignGate;
  pedantService;
  scribeService;
  bookSync;
  turnEngine;
  secretRedactor;
  modelAvailability;
  brainRoundService;
  sceneImageService;
  campaignGeneratorService;
  bookPassService;
  museService;
  worldStateExtractorService;
  worldStateRequest;
  worldStateMigrationService;
  relationshipRestructureService;

  /**
   * @param {{store: object, config: object, serverLog: object | null, syncService: object | null, autoSync: object | null, getSyncStatus: (() => object) | null, modelCatalog: object, ruleDefaults: import('../store/RuleDefaults.mjs').RuleDefaults, worldDefaults: import('../store/WorldDefaults.mjs').WorldDefaults, streamRunner: import('./StreamRunner.mjs').StreamRunner, modelChecks: import('./ModelChecks.mjs').ModelChecks, avatarResponder: import('./AvatarResponder.mjs').AvatarResponder, campaignGate: import('./CampaignGate.mjs').CampaignGate, pedantService: import('../scribe/PedantService.mjs').PedantService, scribeService: object, bookSync: import('./BookSync.mjs').BookSync, turnEngine: object, secretRedactor: import('./SecretRedactor.mjs').SecretRedactor, modelAvailability: object, brainRoundService: import('../brain/BrainRoundService.mjs').BrainRoundService, sceneImageService: object | null, campaignGeneratorService: object | null, bookPassService: object | null, museService: object, worldStateExtractorService: object | null, worldStateRequest: import('./WorldStateRequest.mjs').WorldStateRequest, worldStateMigrationService: object | null, relationshipRestructureService: object | null}} options
   * @throws {TypeError}
   */
  constructor(options) {
    const settings = HttpServices.#Settings;
    OptionsCheck.assert(options, settings.OptionKeys, settings.OptionsLabel);
    this.store = options.store;
    this.config = options.config;
    this.serverLog = options.serverLog;
    this.syncService = options.syncService;
    this.autoSync = options.autoSync;
    this.getSyncStatus = options.getSyncStatus;
    this.modelCatalog = options.modelCatalog;
    this.ruleDefaults = options.ruleDefaults;
    this.worldDefaults = options.worldDefaults;
    this.streamRunner = options.streamRunner;
    this.modelChecks = options.modelChecks;
    this.avatarResponder = options.avatarResponder;
    this.campaignGate = options.campaignGate;
    this.pedantService = options.pedantService;
    this.scribeService = options.scribeService;
    this.bookSync = options.bookSync;
    this.turnEngine = options.turnEngine;
    this.secretRedactor = options.secretRedactor;
    this.modelAvailability = options.modelAvailability;
    this.brainRoundService = options.brainRoundService;
    this.sceneImageService = options.sceneImageService;
    this.campaignGeneratorService = options.campaignGeneratorService;
    this.bookPassService = options.bookPassService;
    this.museService = options.museService;
    this.worldStateExtractorService = options.worldStateExtractorService;
    this.worldStateRequest = options.worldStateRequest;
    this.worldStateMigrationService = options.worldStateMigrationService;
    this.relationshipRestructureService = options.relationshipRestructureService;
    Object.freeze(this);
  }

  /**
   * @param {unknown} services
   * @param {string} ownerName
   * @returns {void}
   * @throws {TypeError}
   */
  static assertInstance(services, ownerName) {
    if (!(services instanceof HttpServices)) {
      throw new TypeError(`${ownerName}${HttpServices.#Settings.NotServicesSuffix}`);
    }
  }
}
