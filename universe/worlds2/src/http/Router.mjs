  import fs from 'node:fs';
import { TurnEngine } from '../engine/TurnEngine.mjs';
import { RelationshipRestructureService } from '../scribe/RelationshipRestructureService.mjs';
import { WorldStateExtractorService } from '../scribe/WorldStateExtractorService.mjs';
import { WorldStateMigrationService } from '../scribe/WorldStateMigrationService.mjs';
import { RuleDefaults } from '../store/RuleDefaults.mjs';
import { WorldDefaults } from '../store/WorldDefaults.mjs';
import { AvatarResponder } from './AvatarResponder.mjs';
import { BookSync } from './BookSync.mjs';
import { CampaignGate } from './CampaignGate.mjs';
import { ErrorAnswer } from './ErrorAnswer.mjs';
import { HttpServices } from './HttpServices.mjs';
import { ModelChecks } from './ModelChecks.mjs';
import { RateLimiter } from './RateLimiter.mjs';
import { RequestContext } from './RequestContext.mjs';
import { RouteApp } from './RouteApp.mjs';
import { RouteTable } from './RouteTable.mjs';
import { SecretRedactor } from './SecretRedactor.mjs';
import { Security } from './Security.mjs';
import { StreamRunner } from './StreamRunner.mjs';
import { WorldStateRequest } from './WorldStateRequest.mjs';
import { BrainRoutes } from './routes/BrainRoutes.mjs';
import { BuilderDraftRoutes } from './routes/BuilderDraftRoutes.mjs';
import { CampaignRoutes } from './routes/CampaignRoutes.mjs';
import { CharacterRoutes } from './routes/CharacterRoutes.mjs';
import { CoreRoutes } from './routes/CoreRoutes.mjs';
import { FindingRoutes } from './routes/FindingRoutes.mjs';
import { GeneratorRoutes } from './routes/GeneratorRoutes.mjs';
import { LibraryRoutes } from './routes/LibraryRoutes.mjs';
import { LoreRoutes } from './routes/LoreRoutes.mjs';
import { MemoryRoutes } from './routes/MemoryRoutes.mjs';
import { RelationshipRoutes } from './routes/RelationshipRoutes.mjs';
import { SceneImageRoutes } from './routes/SceneImageRoutes.mjs';
import { TurnRoutes } from './routes/TurnRoutes.mjs';
import { WorldStateRoutes } from './routes/WorldStateRoutes.mjs';

export class Router {
  static #AllowedMethods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
  static #MutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  static #Avatar = Object.freeze({
    CharactersSegment: 'characters',
    Segment: 'avatar',
    GenerateSegment: 'generate',
    SegmentCountGenerate: 7,
    CharactersSegmentIndex: 3,
    CharacterIdIndex: 4,
    AvatarSegmentIndex: 5,
    GenerateSegmentIndex: 6,
    Zero: 0,
  });
  static #Brain = Object.freeze({
    Segment: 'brain',
    Rounds: 'rounds',
    Messages: Object.freeze({
      BadService: 'brainRoundService must provide plan(), run() and status().',
    }),
  });
  static #Generator = Object.freeze({
    Segment: 'generator',
    RequiredMethods: Object.freeze([
      'generateScenario',
      'generatePlayer',
      'generateCharacter',
      'regenerateCharacterField',
      'generateEncounterConfig',
      'generateGlossary',
      'generateOpening',
      'generateEncounterNpcs',
    ]),
    Messages: Object.freeze({
      BadService: 'campaignGeneratorService must be null or provide all generator methods.',
    }),
  });
  static #Turn = Object.freeze({
    Segment: 'turns',
    LatestSegment: 'latest',
    BeatsSegment: 'beats',
    RegenerateSegment: 'regenerate',
    SegmentCountBeatRegenerate: 8,
    TurnsSegmentIndex: 3,
    LatestSegmentIndex: 4,
    BeatsSegmentIndex: 5,
    BeatIdSegmentIndex: 6,
    RegenerateSegmentIndex: 7,
    Zero: 0,
  });
  static #Muse = Object.freeze({
    Segment: 'muse',
    RepliesSegment: 'replies',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
  });
  static #BookPass = Object.freeze({
    Segment: 'book-pass',
    Messages: Object.freeze({
      BadService: 'bookPassService must be null or provide runForScene().',
    }),
  });
  static #Dispatch = Object.freeze({
    NoExtraSecrets: Object.freeze([]),
  });
  static #Logging = Object.freeze({
    EmptyText: '',
    TypeNames: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
    }),
    InvalidServerLogMessage: 'serverLog must be null or provide info(), warn(), and error().',
    InvalidAutoSyncMessage: 'autoSync must be null or provide runManualPush().',
  });
  static #Bookkeeping = Object.freeze({
    Segment: 'bookkeeping',
    CampaignsSegment: 'campaigns',
    MethodGet: 'GET',
    SegmentCount: 4,
    CampaignsIndex: 1,
    CampaignIdIndex: 2,
    RouteSegmentIndex: 3,
    Zero: 0,
  });
  static #Library = Object.freeze({
    Segment: 'library',
    CharactersSegment: 'characters',
    SegmentCountAvatarGenerate: 6,
    LibrarySegmentIndex: 1,
    ResourceSegmentIndex: 2,
    ItemIdIndex: 3,
    ActionSegmentIndex: 4,
    SubActionSegmentIndex: 5,
    Zero: 0,
  });
  static #Flashback = Object.freeze({
    Segment: 'flashback',
    EndSegment: 'end',
    SegmentCount: 5,
    RouteIndex: 3,
    SubRouteIndex: 4,
  });
  static #SceneImages = Object.freeze({
    Segment: 'scene-images',
    DraftSegment: 'draft',
    RenderSegment: 'render',
    SegmentIndex: 3,
    ActionSegmentIndex: 4,
    SegmentCountAction: 5,
    Messages: Object.freeze({
      BadService: 'sceneImageService must be null or provide draftPrompt() and renderImage().',
    }),
  });
  static #WorldState = Object.freeze({
    Segment: Object.freeze({
      WorldState: 'world-state',
      Migrate: 'migrate',
      RestructureRelationships: 'restructure-relationships',
      Preview: 'preview',
    }),
    SegmentCountMigrateAction: 6,
    RouteIndex: 3,
    MigrateIndex: 4,
    MigrateActionIndex: 5,
    ObjectType: 'object',
    FunctionType: 'function',
    Messages: Object.freeze({
      BadExtractorService:
        'worldStateExtractorService must be null or provide extractPendingTurns() and auditScene().',
      BadMigrationService:
        'worldStateMigrationService must be null or provide countLegacyFacts(), preview(), apply(), and dismiss().',
      BadRelationshipRestructureService:
        'relationshipRestructureService must be null or provide previewStream(), apply(), and dismiss().',
    }),
  });

  #relationshipRestructureService;
  #publicDir;
  #csrfToken;
  #port;
  #rateLimiter;
  #errorAnswer;
  #routeTable;

  /**
   * @param {{config: object, store: object, client?: object | null, scribeService: object, pedantService: object, museService: object, bookPassService?: object | null, worldStateExtractorService?: object | null, worldStateMigrationService?: object | null, relationshipRestructureService?: object | null, brainRoundService: object, turnEngine: object, campaignGeneratorService?: object | null, sceneImageService?: object | null, syncService?: object | null, autoSync?: object | null, publicDir: string, csrfToken: string, port: number, rateLimiter?: RateLimiter, activeControllers?: Set<AbortController>, getSyncStatus?: (() => object) | null, modelCatalog: object, modelAvailability: object, serverLog?: object | null}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('Router options must be a plain object.');
    }

    const {
      config,
      store,
      client = null,
      scribeService,
      pedantService,
      museService,
      bookPassService = null,
      worldStateExtractorService = null,
      worldStateMigrationService = null,
      relationshipRestructureService = null,
      brainRoundService,
      turnEngine,
      campaignGeneratorService = null,
      sceneImageService = null,
      syncService = null,
      autoSync = null,
      publicDir,
      csrfToken,
      port,
      rateLimiter = new RateLimiter(),
      activeControllers = new Set(),
      getSyncStatus = null,
      modelCatalog,
      modelAvailability,
      serverLog = null,
    } = options;

    if (config === null || typeof config !== 'object') {
      throw new TypeError('config must be an object.');
    }
    if (store === null || typeof store !== 'object') {
      throw new TypeError('store must be a StoryStore instance.');
    }
    if (scribeService === null || typeof scribeService !== 'object') {
      throw new TypeError('scribeService must be a ScribeService instance.');
    }
    if (pedantService === null || typeof pedantService !== 'object') {
      throw new TypeError('pedantService must be a PedantService instance.');
    }
    if (museService === null || typeof museService !== 'object') {
      throw new TypeError('museService must be a MuseService instance.');
    }
    if (
      bookPassService !== null &&
      (
        typeof bookPassService !== Router.#Logging.TypeNames.Object ||
        Array.isArray(bookPassService) ||
        typeof bookPassService.runForScene !== Router.#Logging.TypeNames.Function
      )
    ) {
      throw new TypeError(Router.#BookPass.Messages.BadService);
    }
    if (
      worldStateExtractorService !== null &&
      (
        typeof worldStateExtractorService !== Router.#WorldState.ObjectType ||
        Array.isArray(worldStateExtractorService) ||
        typeof worldStateExtractorService.extractPendingTurns !== Router.#WorldState.FunctionType ||
        typeof worldStateExtractorService.auditScene !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadExtractorService);
    }
    if (
      worldStateMigrationService !== null &&
      (
        typeof worldStateMigrationService !== Router.#WorldState.ObjectType ||
        Array.isArray(worldStateMigrationService) ||
        typeof worldStateMigrationService.countLegacyFacts !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.preview !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.apply !== Router.#WorldState.FunctionType ||
        typeof worldStateMigrationService.dismiss !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadMigrationService);
    }
    if (
      relationshipRestructureService !== null &&
      (
        typeof relationshipRestructureService !== Router.#WorldState.ObjectType ||
        Array.isArray(relationshipRestructureService) ||
        typeof relationshipRestructureService.previewStream !== Router.#WorldState.FunctionType ||
        typeof relationshipRestructureService.apply !== Router.#WorldState.FunctionType ||
        typeof relationshipRestructureService.dismiss !== Router.#WorldState.FunctionType
      )
    ) {
      throw new TypeError(Router.#WorldState.Messages.BadRelationshipRestructureService);
    }
    if (
      brainRoundService === null ||
      typeof brainRoundService !== 'object' ||
      typeof brainRoundService.plan !== 'function' ||
      typeof brainRoundService.run !== 'function' ||
      typeof brainRoundService.status !== 'function'
    ) {
      throw new TypeError(Router.#Brain.Messages.BadService);
    }
    if (turnEngine === null || typeof turnEngine !== 'object' || typeof turnEngine.isInFlight !== 'function') {
      throw new TypeError('turnEngine must be a TurnEngine instance.');
    }
    if (campaignGeneratorService !== null) {
      if (
        typeof campaignGeneratorService !== 'object' ||
        Router.#Generator.RequiredMethods.some((methodName) => typeof campaignGeneratorService[methodName] !== 'function')
      ) {
        throw new TypeError(Router.#Generator.Messages.BadService);
      }
    }
    if (
      sceneImageService !== null &&
      (
        typeof sceneImageService !== Router.#Logging.TypeNames.Object ||
        Array.isArray(sceneImageService) ||
        typeof sceneImageService.draftPrompt !== Router.#Logging.TypeNames.Function ||
        typeof sceneImageService.renderImage !== Router.#Logging.TypeNames.Function
      )
    ) {
      throw new TypeError(Router.#SceneImages.Messages.BadService);
    }
    if (syncService !== null && (typeof syncService !== 'object' || typeof syncService.pushSnapshot !== 'function')) {
      throw new TypeError('syncService must be null or provide pushSnapshot().');
    }
    if (
      autoSync !== null &&
      (typeof autoSync !== Router.#Logging.TypeNames.Object ||
        Array.isArray(autoSync) ||
        typeof autoSync.runManualPush !== Router.#Logging.TypeNames.Function)
    ) {
      throw new TypeError(Router.#Logging.InvalidAutoSyncMessage);
    }
    if (typeof publicDir !== 'string' || publicDir.trim().length === 0) {
      throw new RangeError('publicDir must be a non-empty string.');
    }
    if (typeof csrfToken !== 'string' || csrfToken.length === 0) {
      throw new RangeError('csrfToken must be a non-empty string.');
    }
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new RangeError(`port must be an integer between 0 and 65535: ${String(port)}`);
    }
    if (rateLimiter === null || typeof rateLimiter !== 'object' || typeof rateLimiter.consume !== 'function') {
      throw new TypeError('rateLimiter must provide consume().');
    }
    if (!(activeControllers instanceof Set)) {
      throw new TypeError('activeControllers must be a Set.');
    }
    if (getSyncStatus !== null && typeof getSyncStatus !== 'function') {
      throw new TypeError('getSyncStatus must be null or a function.');
    }
    if (modelCatalog === null || typeof modelCatalog !== 'object' || typeof modelCatalog.listModels !== 'function') {
      throw new TypeError('modelCatalog must provide listModels().');
    }
    if (
      modelAvailability === null ||
      typeof modelAvailability !== 'object' ||
      typeof modelAvailability.checkSlotChanges !== 'function' ||
      typeof modelAvailability.checkOverrideChange !== 'function' ||
      typeof modelAvailability.blockingMessage !== 'function'
    ) {
      throw new TypeError(
        'modelAvailability must provide checkSlotChanges(), checkOverrideChange() and blockingMessage().',
      );
    }
    if (serverLog !== null) {
      if (
        typeof serverLog !== Router.#Logging.TypeNames.Object ||
        Array.isArray(serverLog) ||
        typeof serverLog.info !== Router.#Logging.TypeNames.Function ||
        typeof serverLog.warn !== Router.#Logging.TypeNames.Function ||
        typeof serverLog.error !== Router.#Logging.TypeNames.Function
      ) {
        throw new TypeError(Router.#Logging.InvalidServerLogMessage);
      }
    }

    let resolvedExtractorService;
    let resolvedMigrationService;
    if (worldStateExtractorService !== null) {
      resolvedExtractorService = worldStateExtractorService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      !Array.isArray(store.worldState) &&
      typeof store.worldState.applyStructuredDeltas === Router.#WorldState.FunctionType &&
      typeof store.worldState.getItem === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationshipByPair === Router.#WorldState.FunctionType &&
      typeof store.worldState.getPact === Router.#WorldState.FunctionType &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.getSettings === Router.#WorldState.FunctionType &&
      typeof store.listTurns === Router.#WorldState.FunctionType &&
      typeof store.setCampaignWorldStateLastTurnSeq === Router.#WorldState.FunctionType &&
      typeof scribeService.loadState === Router.#WorldState.FunctionType &&
      typeof scribeService.listAllCharacters === Router.#WorldState.FunctionType
    ) {
      resolvedExtractorService = new WorldStateExtractorService({
        store,
        client:
          client !== null &&
          typeof client === Router.#WorldState.ObjectType &&
          typeof client.complete === Router.#WorldState.FunctionType
            ? client
            : null,
        scribeService,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
        serverLog,
      });
    } else {
      resolvedExtractorService = null;
    }
    if (worldStateMigrationService !== null) {
      resolvedMigrationService = worldStateMigrationService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.saveScribeBook === Router.#WorldState.FunctionType &&
      typeof store.setCampaignWorldStateMigratedAt === Router.#WorldState.FunctionType &&
      typeof scribeService.loadState === Router.#WorldState.FunctionType
    ) {
      resolvedMigrationService = new WorldStateMigrationService({
        store,
        client,
        scribeService,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
      });
    } else {
      resolvedMigrationService = null;
    }
    if (relationshipRestructureService !== null) {
      this.#relationshipRestructureService = relationshipRestructureService;
    } else if (
      store.worldState !== null &&
      store.worldState !== undefined &&
      typeof store.worldState === Router.#WorldState.ObjectType &&
      !Array.isArray(store.worldState) &&
      typeof store.getCampaign === Router.#WorldState.FunctionType &&
      typeof store.getSettings === Router.#WorldState.FunctionType &&
      typeof store.setCampaignRelationshipsRestructuredAt === Router.#WorldState.FunctionType &&
      typeof store.worldState.listRelationships === Router.#WorldState.FunctionType &&
      typeof store.worldState.getRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.upsertRelationship === Router.#WorldState.FunctionType &&
      typeof store.worldState.createFacet === Router.#WorldState.FunctionType &&
      typeof store.worldState.updateFacet === Router.#WorldState.FunctionType &&
      typeof store.worldState.createMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.updateMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.deleteMilestone === Router.#WorldState.FunctionType &&
      typeof store.worldState.clearTurnSnapshots === Router.#WorldState.FunctionType
    ) {
      this.#relationshipRestructureService = new RelationshipRestructureService({
        store,
        client:
          client !== null &&
          typeof client === Router.#WorldState.ObjectType &&
          typeof client.complete === Router.#WorldState.FunctionType
            ? client
            : null,
        modelCatalog: typeof modelCatalog.contextLength === Router.#WorldState.FunctionType ? modelCatalog : null,
      });
    } else {
      this.#relationshipRestructureService = null;
    }
    this.#publicDir = publicDir;
    this.#csrfToken = csrfToken;
    this.#port = port;
    this.#rateLimiter = rateLimiter;
    const secretRedactor = new SecretRedactor({ config });
    this.#errorAnswer = new ErrorAnswer({ serverLog, redactor: secretRedactor });
    const streamRunner = new StreamRunner({ activeControllers, redactor: secretRedactor, serverLog });
    const avatarResponder = new AvatarResponder({
      client,
      config,
      modelCatalog,
      store,
      streams: streamRunner,
    });
    const modelChecks = new ModelChecks({ modelAvailability });
    const services = new HttpServices({
      store,
      config,
      serverLog,
      syncService,
      autoSync,
      getSyncStatus,
      modelCatalog,
      ruleDefaults: new RuleDefaults(),
      worldDefaults: new WorldDefaults(),
      streamRunner,
      modelChecks,
      avatarResponder,
      campaignGate: new CampaignGate({ store, turnEngine }),
      pedantService,
      scribeService,
      bookSync: new BookSync({ store, scribeService }),
      turnEngine,
      secretRedactor,
      modelAvailability,
      brainRoundService,
      sceneImageService,
      campaignGeneratorService,
      bookPassService,
      museService,
      worldStateExtractorService: resolvedExtractorService,
      worldStateRequest: new WorldStateRequest({ store, scribeService }),
      worldStateMigrationService: resolvedMigrationService,
      relationshipRestructureService: this.#relationshipRestructureService,
    });
    this.#routeTable = new RouteTable({
      app: RouteApp.shared(),
      errorAnswer: this.#errorAnswer,
      runLegacy: this.handleLegacy.bind(this),
    });
    new BrainRoutes(services).register(this.#routeTable);
    new BuilderDraftRoutes(services).register(this.#routeTable);
    new CampaignRoutes(services).register(this.#routeTable);
    new CharacterRoutes(services).register(this.#routeTable);
    new CoreRoutes(services).register(this.#routeTable);
    new FindingRoutes(services).register(this.#routeTable);
    new GeneratorRoutes(services).register(this.#routeTable);
    new LibraryRoutes(services).register(this.#routeTable);
    new LoreRoutes(services).register(this.#routeTable);
    new MemoryRoutes(services).register(this.#routeTable);
    new RelationshipRoutes(services).register(this.#routeTable);
    new SceneImageRoutes(services).register(this.#routeTable);
    new TurnRoutes(services).register(this.#routeTable);
    new WorldStateRoutes(services).register(this.#routeTable);
  }

  /**
   * @param {number} port
   * @returns {void}
   * @throws {RangeError}
   */
  setPort(port) {
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new RangeError(`port must be an integer between 1 and 65535: ${String(port)}`);
    }
    this.#port = port;
  }

  /**
   * @returns {RelationshipRestructureService | null}
   */
  get relationshipRestructureService() {
    return this.#relationshipRestructureService;
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async handle(request, response) {
    let method = Router.#Logging.EmptyText;
    let pathname = Router.#Logging.EmptyText;
    try {
      if (!Security.isValidLoopbackHost(request.headers?.host, this.#port)) {
        Security.sendJson(response, 403, { error: 'Forbidden: invalid Host header.' });
        return;
      }

      const rawUrl = request.url;
      if (
        typeof rawUrl !== 'string' ||
        !rawUrl.startsWith('/') ||
        rawUrl.startsWith('//') ||
        rawUrl.includes('\\') ||
        /[\r\n\0]/.test(rawUrl)
      ) {
        Security.sendJson(response, 400, { error: 'Bad request URL.' });
        return;
      }

      let parsedUrl;
      try {
        parsedUrl = new URL(rawUrl, `http://127.0.0.1:${this.#port}`);
      } catch {
        Security.sendJson(response, 400, { error: 'Malformed request URL.' });
        return;
      }

      method = typeof request.method === Router.#Logging.TypeNames.String
        ? request.method.toUpperCase()
        : Router.#Logging.EmptyText;
      if (!Router.#AllowedMethods.has(method)) {
        Security.sendJson(response, 405, { error: 'Method not allowed.' });
        return;
      }

      if (Router.#MutatingMethods.has(method)) {
        const validOrigin = Security.isValidLoopbackOrigin(request.headers?.origin, this.#port);
        const validCsrf = Security.isValidCsrfToken(request.headers?.['x-worlds-csrf'], this.#csrfToken);
        if (!validOrigin || !validCsrf) {
          Security.sendJson(response, 403, { error: 'Forbidden: invalid Origin or CSRF token.' });
          return;
        }
      }

      pathname = parsedUrl.pathname;
      const isApiRoute = pathname === '/api' || pathname.startsWith('/api/');

      if (!isApiRoute) {
        if (method !== 'GET') {
          Security.sendJson(response, 405, { error: 'Method not allowed.' });
          return;
        }
        const indexResolved = Security.resolveStaticFile(this.#publicDir, '/index.html');
        if (pathname === '/' || pathname === '/index.html') {
          let html;
          if (indexResolved !== null) {
            html = fs.readFileSync(indexResolved.filePath, 'utf8').replaceAll('__CSRF_TOKEN__', this.#csrfToken);
          } else {
            html = [
              '<!DOCTYPE html>',
              '<html lang="en">',
              '<head>',
              '  <meta charset="utf-8">',
              '  <meta name="viewport" content="width=device-width, initial-scale=1">',
              `  <meta name="worlds-csrf" content="${this.#csrfToken}">`,
              '  <title>Worlds</title>',
              '</head>',
              '<body>',
              '  <main id="app"><h1>Worlds</h1></main>',
              '</body>',
              '</html>',
              '',
            ].join('\n');
          }
          response.writeHead(200, {
            ...Security.SecurityHeaders,
            'Content-Type': 'text/html; charset=utf-8',
          });
          response.end(html);
          return;
        }

        const staticResolved = Security.resolveStaticFile(this.#publicDir, pathname);
        if (
          staticResolved === null ||
          (indexResolved !== null && staticResolved.filePath === indexResolved.filePath)
        ) {
          Security.sendJson(response, 404, { error: 'Not found.' });
          return;
        }
        const fileBuffer = fs.readFileSync(staticResolved.filePath);
        response.writeHead(200, {
          ...Security.SecurityHeaders,
          'Content-Type': staticResolved.contentType,
        });
        response.end(fileBuffer);
        return;
      }

      const rawSegments = pathname.split('/').slice(1);
      const segments = [];
      for (const rawSegment of rawSegments) {
        let decodedSegment;
        try {
          decodedSegment = decodeURIComponent(rawSegment);
        } catch {
          Security.sendJson(response, 400, { error: 'Malformed URL path encoding.' });
          return;
        }
        if (decodedSegment.includes('\0')) {
          Security.sendJson(response, 400, { error: 'Invalid URL path segment.' });
          return;
        }
        segments.push(decodedSegment);
      }

      const isLlmRoute =
        method === 'POST' &&
        (
          (segments.length >= 2 && segments[1] === Router.#Generator.Segment) ||
          (segments.length === Router.#Library.SegmentCountAvatarGenerate &&
            segments[Router.#Library.LibrarySegmentIndex] === Router.#Library.Segment &&
            segments[Router.#Library.ResourceSegmentIndex] === Router.#Library.CharactersSegment &&
            segments[Router.#Library.ItemIdIndex].length > Router.#Library.Zero &&
            segments[Router.#Library.ActionSegmentIndex] === Router.#Avatar.Segment &&
            segments[Router.#Library.SubActionSegmentIndex] === Router.#Avatar.GenerateSegment) ||
          (segments.length >= 4 &&
            segments[1] === 'campaigns' &&
            segments[2].length > 0 &&
            (
              (segments.length === 4 && segments[3] === 'turns') ||
              (segments.length === 5 && segments[3] === 'turns' && segments[4] === 'regenerate') ||
              (segments.length === Router.#Turn.SegmentCountBeatRegenerate &&
                segments[Router.#Turn.TurnsSegmentIndex] === Router.#Turn.Segment &&
                segments[Router.#Turn.LatestSegmentIndex] === Router.#Turn.LatestSegment &&
                segments[Router.#Turn.BeatsSegmentIndex] === Router.#Turn.BeatsSegment &&
                segments[Router.#Turn.BeatIdSegmentIndex].length > Router.#Turn.Zero &&
                segments[Router.#Turn.RegenerateSegmentIndex] === Router.#Turn.RegenerateSegment) ||
              (segments.length === Router.#Flashback.SegmentCount &&
                segments[Router.#Flashback.RouteIndex] === Router.#Flashback.Segment &&
                segments[Router.#Flashback.SubRouteIndex] === Router.#Flashback.EndSegment) ||
              (segments.length === 5 &&
                segments[3] === 'memory' &&
                (
                  segments[4] === 'update' ||
                  segments[4] === 'tell' ||
                  segments[4] === 'muse' ||
                  segments[4] === Router.#BookPass.Segment
                )) ||
              (segments.length === Router.#Muse.SegmentCount &&
                segments[Router.#Muse.RouteIndex] === Router.#Muse.Segment &&
                segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RepliesSegment) ||
              (segments.length === 5 &&
                segments[3] === Router.#Brain.Segment &&
                segments[4] === Router.#Brain.Rounds) ||
              (segments.length === Router.#Avatar.SegmentCountGenerate &&
                segments[Router.#Avatar.CharactersSegmentIndex] === Router.#Avatar.CharactersSegment &&
                segments[Router.#Avatar.CharacterIdIndex].length > Router.#Avatar.Zero &&
                segments[Router.#Avatar.AvatarSegmentIndex] === Router.#Avatar.Segment &&
                segments[Router.#Avatar.GenerateSegmentIndex] === Router.#Avatar.GenerateSegment) ||
              (segments.length === Router.#SceneImages.SegmentCountAction &&
                segments[Router.#SceneImages.SegmentIndex] === Router.#SceneImages.Segment &&
                (
                  segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.DraftSegment ||
                  segments[Router.#SceneImages.ActionSegmentIndex] === Router.#SceneImages.RenderSegment
                )) ||
              (segments.length === Router.#WorldState.SegmentCountMigrateAction &&
                segments[Router.#WorldState.RouteIndex] === Router.#WorldState.Segment.WorldState &&
                (
                  segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.Migrate ||
                  segments[Router.#WorldState.MigrateIndex] === Router.#WorldState.Segment.RestructureRelationships
                ) &&
                segments[Router.#WorldState.MigrateActionIndex] === Router.#WorldState.Segment.Preview) ||
              (segments.length >= 5 && segments[3] === Router.#Generator.Segment)
            ))
        );

      const isBookkeepingStatusRoute =
        method === Router.#Bookkeeping.MethodGet &&
        segments.length === Router.#Bookkeeping.SegmentCount &&
        segments[Router.#Bookkeeping.CampaignsIndex] === Router.#Bookkeeping.CampaignsSegment &&
        segments[Router.#Bookkeeping.CampaignIdIndex].length > Router.#Bookkeeping.Zero &&
        segments[Router.#Bookkeeping.RouteSegmentIndex] === Router.#Bookkeeping.Segment;

      if (!isBookkeepingStatusRoute) {
        const clientKey = typeof request.socket?.remoteAddress === 'string' && request.socket.remoteAddress.length > 0
          ? request.socket.remoteAddress
          : '127.0.0.1';
        const limitBucket = isLlmRoute ? RateLimiter.Bucket.Llm : RateLimiter.Bucket.Api;
        const limitResult = this.#rateLimiter.consume(limitBucket, clientKey);
        if (!limitResult.allowed) {
          Security.sendJson(
            response,
            429,
            { error: 'Rate limit exceeded. Try again shortly.' },
            { 'Retry-After': String(limitResult.retryAfterSeconds) },
          );
          return;
        }
      }

      const context = new RequestContext({
        method,
        pathname,
        search: parsedUrl.search,
        segments,
        searchParams: parsedUrl.searchParams,
        table: this.#routeTable,
      });
      await RouteApp.shared().dispatch(request, response, context);
    } catch (error) {
      this.#errorAnswer.writeRaw(response, {
        error,
        method,
        pathname,
        extraSecrets: Router.#Dispatch.NoExtraSecrets,
        alreadyLogged: false,
      });
    }
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {RequestContext} context
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async handleLegacy(request, response, context) {
    const { method, pathname, extraSecrets } = context;
    try {
      Security.sendJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      this.#errorAnswer.writeRaw(response, { error, method, pathname, extraSecrets, alreadyLogged: context.syncErrorLogged });
    }
  }
}
