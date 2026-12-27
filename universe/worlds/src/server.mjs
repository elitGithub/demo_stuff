import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrainRoundService } from './brain/BrainRoundService.mjs';
import { WorldsConfig } from './config.mjs';
import { CampaignGeneratorService } from './generator/CampaignGeneratorService.mjs';
import { RateLimiter } from './http/RateLimiter.mjs';
import { Router } from './http/Router.mjs';
import { Security } from './http/Security.mjs';
import { ServerLog } from './logging/ServerLog.mjs';
import { ModelAvailabilityService } from './openrouter/ModelAvailabilityService.mjs';
import { ModelCatalog } from './openrouter/ModelCatalog.mjs';
import { OpenRouterClient } from './openrouter/OpenRouterClient.mjs';
import { ReplyLog } from './openrouter/ReplyLog.mjs';
import { BookPassService } from './scribe/BookPassService.mjs';
import { MuseService } from './scribe/MuseService.mjs';
import { PedantService } from './scribe/PedantService.mjs';
import { RelationshipRestructureService } from './scribe/RelationshipRestructureService.mjs';
import { ScribeService } from './scribe/ScribeService.mjs';
import { StoryReminderService } from './scribe/StoryReminderService.mjs';
import { WorldStateExtractorService } from './scribe/WorldStateExtractorService.mjs';
import { WorldStateMigrationService } from './scribe/WorldStateMigrationService.mjs';
import { SceneImageService } from './engine/SceneImageService.mjs';
import { TurnEngine } from './engine/TurnEngine.mjs';
import { AbortError } from './store/AbortError.mjs';
import { CampaignModelSettings } from './store/CampaignModelSettings.mjs';
import { SqliteStore } from './store/SqliteStore.mjs';
import { AutoSyncScheduler } from './sync/AutoSyncScheduler.mjs';
import { R2Transport } from './sync/R2Transport.mjs';
import { SyncPushReason } from './sync/SyncPushReason.mjs';
import { SyncStatus } from './sync/SyncStatus.mjs';
import { WorldSync } from './sync/WorldSync.mjs';

export class WorldsServer {
  static Settings = Object.freeze({
    LogScope: Object.freeze({
      ServerBoot: 'server.boot',
      SyncPull: 'sync.pull',
      ServerListen: 'server.listen',
      CatalogRefresh: 'catalog.refresh',
      ServerSignal: 'server.signal',
      SyncShutdown: 'sync.shutdown',
      ServerStop: 'server.stop',
      ServerFatal: 'server.fatal',
    }),
    SyncMode: Object.freeze({
      R2: 'r2',
      Configured: 'configured',
      LocalOnly: 'local_only',
    }),
    SyncStatus: Object.freeze({
      Ready: SyncStatus.Ready,
      Offline: SyncStatus.Offline,
      Conflict: SyncStatus.Conflict,
      LocalOnly: SyncStatus.LocalOnly,
      Ok: 'ok',
    }),
    DefaultShutdownTimeoutMs: 60_000,
    Zero: 0,
    BootPhase: Object.freeze({
      Config: 'config',
      Startup: 'startup',
    }),
    Signal: Object.freeze({
      Sigint: 'SIGINT',
      Sigterm: 'SIGTERM',
    }),
    FatalEvent: Object.freeze({
      UncaughtException: 'uncaughtException',
      UnhandledRejection: 'unhandledRejection',
    }),
    LogMethod: Object.freeze({
      Info: 'info',
      Warn: 'warn',
    }),
    LoopbackHost: '127.0.0.1',
    HttpPrefix: 'http://',
    Colon: ':',
    LocalDirName: 'local',
    ServerLogFileName: 'worlds.log',
    ParentRelative: '..',
    ExitFailureCode: 1,
    EmptyText: '',
    Newline: '\n',
    TypeNames: Object.freeze({
      Object: 'object',
      Function: 'function',
      Boolean: 'boolean',
      String: 'string',
    }),
    Messages: Object.freeze({
      InvalidServerLog: 'serverLog must be null or provide info(), warn(), and error().',
      InvalidAutoSyncOptions: 'autoSyncOptions must be null or a plain object.',
      InvalidTimeoutMs: 'timeoutMs must be a positive integer.',
      ShutdownTimeout: 'Shutdown cloud sync timed out.',
    }),
  });
  static #LoggedErrors = new WeakSet();

  #config;
  #store;
  #ownsStore;
  #syncService;
  #autoSync;
  #router;
  #modelCatalog;
  #httpServer;
  #activeControllers;
  #csrfToken;
  #serverLog;
  #turnEngine;
  #boundPort = null;
  #closed = false;
  #stopPromise = null;

  /**
   * @param {{config: object, store: object, ownsStore: boolean, syncService: object | null, autoSync?: AutoSyncScheduler | null, router: Router, modelCatalog: ModelCatalog, httpServer: import('node:http').Server, activeControllers: Set<AbortController>, csrfToken: string, serverLog?: object | null, turnEngine?: object | null}} options
   */
  constructor({
    config,
    store,
    ownsStore,
    syncService,
    autoSync = null,
    router,
    modelCatalog,
    httpServer,
    activeControllers,
    csrfToken,
    serverLog = null,
    turnEngine = null,
  }) {
    this.#config = config;
    this.#store = store;
    this.#ownsStore = ownsStore;
    this.#syncService = syncService;
    this.#autoSync = autoSync;
    this.#router = router;
    this.#modelCatalog = modelCatalog;
    this.#httpServer = httpServer;
    this.#activeControllers = activeControllers;
    this.#csrfToken = csrfToken;
    this.#serverLog = serverLog;
    this.#turnEngine = turnEngine;
  }

  /**
   * @param {{config?: object | null, store?: object | null, client?: object | null, syncService?: object | null, autoSyncOptions?: object | null, publicDir?: string, csrfToken?: string, rateLimiter?: RateLimiter, modelCatalog?: ModelCatalog, serverLog?: object | null}} [options]
   * @returns {Promise<WorldsServer>}
   * @throws {Error}
   */
  static async create(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('WorldsServer.create options must be a plain object.');
    }

    const {
      config = null,
      store = null,
      client = null,
      syncService = null,
      autoSyncOptions = null,
      publicDir = path.resolve(import.meta.dirname, '..', 'public'),
      csrfToken = Security.generateCsrfToken(),
      rateLimiter = new RateLimiter(),
      modelCatalog = null,
      serverLog = null,
    } = options;

    const resolvedConfig = config ?? WorldsConfig.load();
    if (resolvedConfig === null || typeof resolvedConfig !== 'object') {
      throw new TypeError('config must be a valid WorldsConfig object.');
    }
    if (syncService !== null) {
      if (
        typeof syncService !== 'object' ||
        typeof syncService.pullOnStartup !== 'function' ||
        typeof syncService.pushSnapshot !== 'function'
      ) {
        throw new TypeError('syncService must be null or provide pullOnStartup() and pushSnapshot().');
      }
    }
    if (
      autoSyncOptions !== null &&
      (typeof autoSyncOptions !== WorldsServer.Settings.TypeNames.Object || Array.isArray(autoSyncOptions))
    ) {
      throw new TypeError(WorldsServer.Settings.Messages.InvalidAutoSyncOptions);
    }
    if (typeof publicDir !== 'string' || publicDir.trim().length === 0) {
      throw new RangeError('publicDir must be a non-empty string.');
    }
    if (typeof csrfToken !== 'string' || csrfToken.length === 0) {
      throw new RangeError('csrfToken must be a non-empty string.');
    }
    if (serverLog !== null) {
      if (
        typeof serverLog !== WorldsServer.Settings.TypeNames.Object ||
        Array.isArray(serverLog) ||
        typeof serverLog.info !== WorldsServer.Settings.TypeNames.Function ||
        typeof serverLog.warn !== WorldsServer.Settings.TypeNames.Function ||
        typeof serverLog.error !== WorldsServer.Settings.TypeNames.Function
      ) {
        throw new TypeError(WorldsServer.Settings.Messages.InvalidServerLog);
      }
    }

    const ownsStore = store === null;
    if (ownsStore) {
      fs.mkdirSync(resolvedConfig.localDir, { recursive: true, mode: 0o700 });
    }

    serverLog?.info(WorldsServer.Settings.LogScope.ServerBoot, {
      port: resolvedConfig.port,
      syncMode: resolvedConfig.r2 ? WorldsServer.Settings.SyncMode.R2 : WorldsServer.Settings.SyncMode.LocalOnly,
      bucket: resolvedConfig.r2?.bucket ?? null,
      logReplies: resolvedConfig.logReplies,
      logRequests: resolvedConfig.logRequests,
    });

    let syncStatus = {
      mode: resolvedConfig.r2
        ? WorldsServer.Settings.SyncMode.Configured
        : WorldsServer.Settings.SyncMode.LocalOnly,
      status: resolvedConfig.r2
        ? WorldsServer.Settings.SyncStatus.Ready
        : WorldsServer.Settings.SyncStatus.LocalOnly,
    };

    if (syncService !== null && ownsStore) {
      let pullResult;
      try {
        pullResult = await syncService.pullOnStartup({
          dbPath: resolvedConfig.dbPath,
          syncStatePath: resolvedConfig.syncStatePath,
          conflictsDir: resolvedConfig.conflictsDir,
        });
      } catch (pullError) {
        serverLog?.error(
          WorldsServer.Settings.LogScope.SyncPull,
          { bucket: resolvedConfig.r2?.bucket ?? null },
          pullError,
        );
        WorldsServer.#markLoggedError(pullError);
        throw pullError;
      }
      syncStatus = pullResult !== null && typeof pullResult === WorldsServer.Settings.TypeNames.Object
        ? { mode: WorldsServer.Settings.SyncMode.R2, ...pullResult }
        : { mode: WorldsServer.Settings.SyncMode.R2, status: WorldsServer.Settings.SyncStatus.Ready };
      const hasIssue = syncStatus.status === WorldsServer.Settings.SyncStatus.Offline ||
        Boolean(syncStatus.warning) ||
        Boolean(syncStatus.conflictBackupPath);
      const pullLogMethod = hasIssue
        ? WorldsServer.Settings.LogMethod.Warn
        : WorldsServer.Settings.LogMethod.Info;
      serverLog?.[pullLogMethod](WorldsServer.Settings.LogScope.SyncPull, {
        status: syncStatus.status,
        head: syncStatus.head ?? null,
        offline: Boolean(syncStatus.offline),
        conflictBackupPath: syncStatus.conflictBackupPath ?? null,
        warning: syncStatus.warning ?? null,
      });
    } else if (syncService !== null) {
      syncStatus = typeof syncService.getStatus === WorldsServer.Settings.TypeNames.Function
        ? syncService.getStatus()
        : {
            mode: WorldsServer.Settings.SyncMode.R2,
            status: WorldsServer.Settings.SyncStatus.Ready,
          };
    }

    const activeStore = ownsStore ? new SqliteStore(resolvedConfig.dbPath) : store;
    try {
      activeStore.interruptOpenBrainRounds();
      /**
       * @returns {string[]}
       */
      const configuredIdsProvider = () => {
        const currentSettings = activeStore.getSettings();
        const slotModels = Object.values(currentSettings.models)
          .map((slotModel) => slotModel.trim())
          .filter((slotModel) => slotModel.length > CampaignModelSettings.Settings.Zero);
        const avatarImageModel = typeof currentSettings.avatarImageModel === WorldsServer.Settings.TypeNames.String
          ? currentSettings.avatarImageModel.trim()
          : WorldsServer.Settings.EmptyText;
        const avatarModels = avatarImageModel.length > WorldsServer.Settings.Zero
          ? [avatarImageModel]
          : [];
        const sceneImageModel = typeof currentSettings.sceneImageModel === WorldsServer.Settings.TypeNames.String
          ? currentSettings.sceneImageModel.trim()
          : WorldsServer.Settings.EmptyText;
        const sceneModels = sceneImageModel.length > WorldsServer.Settings.Zero
          ? [sceneImageModel]
          : [];
        const campaignModels = typeof activeStore.listAllCampaignModels === CampaignModelSettings.Settings.TypeNames.Function
          ? activeStore.listAllCampaignModels()
          : [];
        return [
          ...new Set([
            ...slotModels,
            ...avatarModels,
            ...sceneModels,
            ...campaignModels,
            ...activeStore.listModelOverrides(),
          ]),
        ];
      };
      const activeModelCatalog = modelCatalog ?? new ModelCatalog({
        cachePath: resolvedConfig.modelCachePath,
        configuredIdsProvider,
      });

      const activeReplyLog = resolvedConfig.logReplies
        ? new ReplyLog({
            logDir: resolvedConfig.replyLogDir,
            campaignTitleResolver: (campaignId) => activeStore.getCampaign(campaignId)?.title ?? null,
          })
        : null;
      const activeClient = client ?? new OpenRouterClient({
        apiKeyProvider: () => WorldsConfig.resolveApiKey(resolvedConfig).key,
        onSpend: (spendDto) => activeStore.recordSpend(spendDto),
        replyLog: activeReplyLog,
        logRequests: resolvedConfig.logRequests,
        serverLog,
      });

      const scribeService = new ScribeService({
        store: activeStore,
        client: activeClient,
        modelCatalog: activeModelCatalog,
      });
      const modelAvailability = new ModelAvailabilityService({
        modelCatalog: activeModelCatalog,
        store: activeStore,
        scribeService,
      });
      const pedantService = new PedantService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
      });
      const museService = new MuseService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
      });
      const storyReminderService = new StoryReminderService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
      });
      const bookPassService = new BookPassService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
      });
      const worldStateExtractorService = new WorldStateExtractorService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
        serverLog,
      });
      const worldStateMigrationService = new WorldStateMigrationService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
      });
      const relationshipRestructureService = new RelationshipRestructureService({
        store: activeStore,
        client: activeClient,
        modelCatalog: activeModelCatalog,
      });
      const brainRoundService = new BrainRoundService({
        store: activeStore,
        client: activeClient,
        scribeService,
        modelCatalog: activeModelCatalog,
        modelAvailability,
      });
      const turnEngine = new TurnEngine({
        store: activeStore,
        client: activeClient,
        scribeService,
        pedantService,
        bookPassService,
        worldStateExtractorService,
        brainRoundService,
        modelCatalog: activeModelCatalog,
        replyLog: activeReplyLog,
        serverLog,
      });
      const campaignGeneratorService = new CampaignGeneratorService({
        store: activeStore,
        client: activeClient,
        modelCatalog: activeModelCatalog,
      });
      const sceneImageService = new SceneImageService({
        store: activeStore,
        client: activeClient,
        modelCatalog: activeModelCatalog,
        scribeService,
      });

      const activeControllers = new Set();
      let autoSync = null;
      if (
        syncService !== null &&
        typeof syncService.hasUnsavedChanges === WorldsServer.Settings.TypeNames.Function
      ) {
        autoSync = new AutoSyncScheduler({
          syncService,
          store: activeStore,
          syncStatePath: resolvedConfig.syncStatePath,
          serverLog,
          ...(autoSyncOptions ?? {}),
        });
        activeStore.setOnChange?.(() => autoSync.notifyDirty());
      }

      /**
       * @returns {object}
       */
      const getSyncStatus = () => {
        if (autoSync !== null) {
          return autoSync.getStatus();
        }
        if (syncService !== null && typeof syncService.getStatus === WorldsServer.Settings.TypeNames.Function) {
          return syncService.getStatus({
            localChangeSeq: typeof activeStore.getLocalChangeSeq === WorldsServer.Settings.TypeNames.Function
              ? activeStore.getLocalChangeSeq()
              : null,
          });
        }
        return syncStatus;
      };

      const router = new Router({
        config: resolvedConfig,
        store: activeStore,
        client: activeClient,
        scribeService,
        pedantService,
        museService,
        storyReminderService,
        bookPassService,
        worldStateExtractorService,
        worldStateMigrationService,
        relationshipRestructureService,
        brainRoundService,
        turnEngine,
        campaignGeneratorService,
        sceneImageService,
        syncService,
        autoSync,
        publicDir,
        csrfToken,
        port: resolvedConfig.port,
        rateLimiter,
        activeControllers,
        getSyncStatus,
        modelCatalog: activeModelCatalog,
        modelAvailability,
        serverLog,
      });

      const httpServer = http.createServer((request, response) => {
        void router.handle(request, response);
      });

      return new WorldsServer({
        config: resolvedConfig,
        store: activeStore,
        ownsStore,
        syncService,
        autoSync,
        router,
        modelCatalog: activeModelCatalog,
        httpServer,
        activeControllers,
        csrfToken,
        serverLog,
        turnEngine,
      });
    } catch (initError) {
      activeStore.setOnChange?.(null);
      if (ownsStore) {
        activeStore.close();
      }
      throw initError;
    }
  }

  /**
   * @param {object} store
   * @param {ModelCatalog} modelCatalog
   * @returns {boolean}
   */
  static seedDefaultModelsIfEmpty(store, modelCatalog) {
    const currentSettings = store.getSettings();
    const models = currentSettings.models ?? {};
    const slotSettings = CampaignModelSettings.Settings;
    const allBlank = slotSettings.Slots.every((slotKey) => {
      return typeof models[slotKey] !== slotSettings.TypeNames.String || models[slotKey].trim().length === slotSettings.Zero;
    });
    if (!allBlank) {
      return false;
    }
    store.updateSettings({ models: modelCatalog.getDefaults() });
    return true;
  }

  /**
   * @param {string | undefined} argvPath
   * @param {string} moduleUrl
   * @returns {boolean}
   * @throws {TypeError}
   */
  static isEntryPoint(argvPath, moduleUrl) {
    return argvPath ? path.resolve(argvPath) === fileURLToPath(moduleUrl) : false;
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  static #canTrackError(error) {
    return (
      error !== null &&
      (typeof error === WorldsServer.Settings.TypeNames.Object ||
        typeof error === WorldsServer.Settings.TypeNames.Function)
    );
  }

  /**
   * @param {unknown} error
   * @returns {void}
   */
  static #markLoggedError(error) {
    if (WorldsServer.#canTrackError(error)) {
      WorldsServer.#LoggedErrors.add(error);
    }
  }

  /**
   * @param {unknown} error
   * @returns {boolean}
   */
  static isLoggedError(error) {
    return WorldsServer.#canTrackError(error) && WorldsServer.#LoggedErrors.has(error);
  }

  /**
   * @param {Readonly<{logServer?: boolean, serverLogPath?: string | null, r2?: {accessKey?: string, secret?: string} | null, envApiKey?: string | null, secretsPath?: string}>} config
   * @returns {ServerLog}
   * @throws {TypeError | RangeError}
   */
  static createCliLog(config) {
    return new ServerLog({
      filePath: config.logServer ? config.serverLogPath : null,
      mirrorToConsole: true,
      secretsProvider: () => {
        const secrets = [
          config.r2?.accessKey,
          config.r2?.secret,
          config.envApiKey,
        ];
        try {
          const resolved = WorldsConfig.resolveApiKey(config);
          secrets.push(resolved.key);
        } catch {
        }
        return secrets;
      },
    });
  }

  /**
   * @param {{exit?: (code: number) => void}} [options]
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async runCli({ exit = process.exit } = {}) {
    let config;
    try {
      config = WorldsConfig.load();
    } catch (loadError) {
      const fallbackPath = path.resolve(
        import.meta.dirname,
        WorldsServer.Settings.ParentRelative,
        WorldsServer.Settings.LocalDirName,
        WorldsServer.Settings.ServerLogFileName,
      );
      const fallbackLog = new ServerLog({
        filePath: fallbackPath,
        mirrorToConsole: true,
      });
      fallbackLog.error(
        WorldsServer.Settings.LogScope.ServerBoot,
        { phase: WorldsServer.Settings.BootPhase.Config },
        loadError,
      );
      WorldsServer.#markLoggedError(loadError);
      throw loadError;
    }

    const cliLog = WorldsServer.createCliLog(config);

    /**
     * @param {Error} fatalError
     * @returns {void}
     */
    const onUncaughtException = (fatalError) => {
      cliLog.error(
        WorldsServer.Settings.LogScope.ServerFatal,
        { event: WorldsServer.Settings.FatalEvent.UncaughtException },
        fatalError,
      );
      exit(WorldsServer.Settings.ExitFailureCode);
    };

    /**
     * @param {unknown} rejectionReason
     * @returns {void}
     */
    const onUnhandledRejection = (rejectionReason) => {
      cliLog.error(
        WorldsServer.Settings.LogScope.ServerFatal,
        { event: WorldsServer.Settings.FatalEvent.UnhandledRejection },
        rejectionReason,
      );
      process.exitCode = WorldsServer.Settings.ExitFailureCode;
    };

    process.on(WorldsServer.Settings.FatalEvent.UncaughtException, onUncaughtException);
    process.on(WorldsServer.Settings.FatalEvent.UnhandledRejection, onUnhandledRejection);

    let server = null;
    try {
      const syncService = config.r2 !== null
        ? new WorldSync({
            transport: new R2Transport(config.r2),
            bucket: config.r2.bucket,
          })
        : null;
      server = await WorldsServer.create({ config, syncService, serverLog: cliLog });
      WorldsServer.seedDefaultModelsIfEmpty(server.store, server.modelCatalog);
      await server.start();

      await new Promise((resolve, reject) => {
        let shuttingDown = false;

        /**
         * @returns {void}
         */
        const cleanupSignals = () => {
          process.off(WorldsServer.Settings.Signal.Sigint, onSigint);
          process.off(WorldsServer.Settings.Signal.Sigterm, onSigterm);
        };

        /**
         * @param {string} signalName
         * @returns {void}
         */
        const handleSignal = (signalName) => {
          if (shuttingDown) {
            return;
          }
          shuttingDown = true;
          cleanupSignals();
          cliLog.info(WorldsServer.Settings.LogScope.ServerSignal, { signal: signalName });
          server.stop().then(resolve, reject);
        };

        /**
         * @returns {void}
         */
        const onSigint = () => {
          handleSignal(WorldsServer.Settings.Signal.Sigint);
        };

        /**
         * @returns {void}
         */
        const onSigterm = () => {
          handleSignal(WorldsServer.Settings.Signal.Sigterm);
        };

        process.on(WorldsServer.Settings.Signal.Sigint, onSigint);
        process.on(WorldsServer.Settings.Signal.Sigterm, onSigterm);
      });
    } catch (cliError) {
      if (!WorldsServer.isLoggedError(cliError)) {
        cliLog.error(
          WorldsServer.Settings.LogScope.ServerBoot,
          { phase: WorldsServer.Settings.BootPhase.Startup },
          cliError,
        );
        WorldsServer.#markLoggedError(cliError);
      }
      if (server !== null) {
        await server.stop();
      }
      throw cliError;
    } finally {
      process.off(WorldsServer.Settings.FatalEvent.UncaughtException, onUncaughtException);
      process.off(WorldsServer.Settings.FatalEvent.UnhandledRejection, onUnhandledRejection);
    }
  }

  /**
   * @returns {number | null}
   */
  get port() {
    return this.#boundPort;
  }

  /**
   * @returns {string | null}
   */
  get url() {
    return this.#boundPort === null ? null : `http://127.0.0.1:${this.#boundPort}`;
  }

  /**
   * @returns {string}
   */
  get csrfToken() {
    return this.#csrfToken;
  }

  /**
   * @returns {object}
   */
  get store() {
    return this.#store;
  }

  /**
   * @returns {Router}
   */
  get router() {
    return this.#router;
  }

  /**
   * @returns {ModelCatalog}
   */
  get modelCatalog() {
    return this.#modelCatalog;
  }

  /**
   * @returns {Promise<Readonly<{host: string, port: number, url: string, csrfToken: string}>>}
   * @throws {Error}
   */
  async start() {
    if (this.#closed || this.#stopPromise !== null) {
      throw new Error('Cannot start WorldsServer after stop() has been initiated.');
    }
    if (this.#httpServer.listening && this.#boundPort !== null) {
      return Object.freeze({
        host: '127.0.0.1',
        port: this.#boundPort,
        url: `http://127.0.0.1:${this.#boundPort}`,
        csrfToken: this.#csrfToken,
      });
    }

    await new Promise((resolve, reject) => {
      /**
       * @param {Error} listenError
       * @returns {void}
       */
      const onError = (listenError) => {
        this.#httpServer.off('listening', onListening);
        this.#serverLog?.error(
          WorldsServer.Settings.LogScope.ServerListen,
          { port: this.#config.port },
          listenError,
        );
        WorldsServer.#markLoggedError(listenError);
        reject(listenError);
      };

      /**
       * @returns {void}
       */
      const onListening = () => {
        this.#httpServer.off('error', onError);
        resolve();
      };

      this.#httpServer.once('error', onError);
      this.#httpServer.once('listening', onListening);
      this.#httpServer.listen(this.#config.port, '127.0.0.1');
    });

    const address = this.#httpServer.address();
    if (address === null || typeof address !== 'object' || !Number.isInteger(address.port)) {
      throw new Error('Failed to determine bound HTTP server port.');
    }
    this.#boundPort = address.port;
    this.#router.setPort(this.#boundPort);
    this.#autoSync?.start();
    const listenUrl = `${WorldsServer.Settings.HttpPrefix}${WorldsServer.Settings.LoopbackHost}${WorldsServer.Settings.Colon}${this.#boundPort}`;
    this.#serverLog?.info(WorldsServer.Settings.LogScope.ServerListen, {
      url: listenUrl,
      port: this.#boundPort,
    });

    this.#modelCatalog.listModels({ refresh: false }).catch((checkError) => {
      if (AbortError.is(checkError)) {
        return;
      }
      if (this.#serverLog !== null) {
        this.#serverLog.warn(WorldsServer.Settings.LogScope.CatalogRefresh, {}, checkError);
      } else {
        console.error(`Model availability check failed: ${checkError instanceof Error ? checkError.message : String(checkError)}`);
      }
    });

    return Object.freeze({
      host: WorldsServer.Settings.LoopbackHost,
      port: this.#boundPort,
      url: listenUrl,
      csrfToken: this.#csrfToken,
    });
  }

  /**
   * @param {{timeoutMs?: number}} [options]
   * @returns {Promise<void>}
   * @throws {RangeError | Error}
   */
  stop(options = {}) {
    const { timeoutMs = WorldsServer.Settings.DefaultShutdownTimeoutMs } = options ?? {};
    if (!Number.isInteger(timeoutMs) || timeoutMs <= WorldsServer.Settings.Zero) {
      return Promise.reject(new RangeError(WorldsServer.Settings.Messages.InvalidTimeoutMs));
    }
    if (this.#stopPromise !== null) {
      return this.#stopPromise;
    }

    this.#stopPromise = (async () => {
      try {
        this.#store.setOnChange?.(null);
        for (const controller of this.#activeControllers) {
          if (!controller.signal.aborted) {
            controller.abort(new Error('WorldsServer shutting down.'));
          }
        }

        this.#modelCatalog.close();

        if (this.#httpServer.listening) {
          await new Promise((resolve, reject) => {
            this.#httpServer.close((closeError) => {
              if (closeError) {
                reject(closeError);
              } else {
                resolve();
              }
            });
            if (typeof this.#httpServer.closeIdleConnections === 'function') {
              this.#httpServer.closeIdleConnections();
            }
          });
        }

        if (
          this.#turnEngine !== null &&
          typeof this.#turnEngine.abortAllBookkeeping === WorldsServer.Settings.TypeNames.Function
        ) {
          await this.#turnEngine.abortAllBookkeeping();
        }

        if (this.#autoSync !== null) {
          try {
            await this.#autoSync.stopAndFlush({ timeoutMs });
          } catch (pushError) {
            WorldsServer.#markLoggedError(pushError);
            throw pushError;
          }
        } else if (this.#syncService !== null) {
          const syncController = new AbortController();
          const timeoutHandle = setTimeout(() => {
            syncController.abort(new Error(WorldsServer.Settings.Messages.ShutdownTimeout));
          }, timeoutMs);
          let pushResult;
          try {
            pushResult = await this.#syncService.pushSnapshot({
              store: this.#store,
              syncStatePath: this.#config.syncStatePath,
              signal: syncController.signal,
              reason: SyncPushReason.Shutdown,
            });
          } catch (pushError) {
            this.#serverLog?.error(
              WorldsServer.Settings.LogScope.SyncShutdown,
              { timeoutMs },
              pushError,
            );
            WorldsServer.#markLoggedError(pushError);
            throw pushError;
          } finally {
            clearTimeout(timeoutHandle);
          }
          const isConflict = pushResult?.status === WorldsServer.Settings.SyncStatus.Conflict;
          const shutdownLogMethod = isConflict
            ? WorldsServer.Settings.LogMethod.Warn
            : WorldsServer.Settings.LogMethod.Info;
          this.#serverLog?.[shutdownLogMethod](WorldsServer.Settings.LogScope.SyncShutdown, {
            status: pushResult?.status ?? WorldsServer.Settings.SyncStatus.Ok,
            saved: typeof pushResult?.saved === WorldsServer.Settings.TypeNames.Boolean ? pushResult.saved : true,
            head: pushResult?.head ?? null,
            message: pushResult?.message ?? null,
          });
        }
        this.#serverLog?.info(WorldsServer.Settings.LogScope.ServerStop, { port: this.#boundPort });
      } finally {
        if (this.#ownsStore) {
          this.#store.close();
        }
        this.#closed = true;
      }
    })();

    return this.#stopPromise;
  }
}

if (WorldsServer.isEntryPoint(process.argv[1], import.meta.url)) {
  WorldsServer.runCli().catch((bootError) => {
    if (!WorldsServer.isLoggedError(bootError)) {
      const rawMessage = bootError instanceof Error ? bootError.message : String(bootError);
      process.stderr.write(`${rawMessage}${WorldsServer.Settings.Newline}`);
    }
    process.exitCode = WorldsServer.Settings.ExitFailureCode;
  });
}
