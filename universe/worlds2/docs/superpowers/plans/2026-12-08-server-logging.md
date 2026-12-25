# Server & Sync Logging Implementation Plan (`local/worlds.log`)

Date: 2026-12-08
Spec: `docs/superpowers/specs/2026-12-08-server-logging-design.md`
Scope: `universe/worlds`
Priority: Immediate pre-Wave-4 operational task

Execution rule: one task at a time — implementer (with mandatory pre-report `git diff` code-law self-audit: matching `@param`/`@returns`/`@throws` on every touched signature, zero unused symbols/constants, zero magic strings/numbers, braces always, no single-letter or `_` variables, no single-caller private helpers, zero prose comments, zero emojis) -> orchestrator second diff audit -> adversarial reviewer -> orchestrator claim check -> operator commit.

---

## Task 1: Rotating `ServerLog`, Config Switch, Server Lifecycle/Sync/Crash Wiring, Router 5xx/SSE/Manual Sync Logging & Full Verification Sweep

### Files
- Create: `src/logging/LogLevel.mjs`
- Create: `src/logging/ServerLog.mjs`
- Edit: `src/config.mjs`
- Edit: `.env.example`
- Edit: `src/server.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `docs/MAJOR-TASKS-LEDGER.md`
- Create: `tests/server-log.test.mjs`
- Edit: `tests/config.test.mjs`, `tests/http.test.mjs`

### Exact Changes

1. **Create `src/logging/LogLevel.mjs`:**
   - Frozen enum object with `Info: 'INFO'`, `Warn: 'WARN'`, `Error: 'ERROR'`, `AllValues: Object.freeze(['INFO', 'WARN', 'ERROR'])`, and `label(value)` throwing `RangeError` on unknown values.

2. **Create `src/logging/ServerLog.mjs`:**
   - Frozen `ServerLog.Settings`:
     - `DefaultMaxBytes: 5 * 1024 * 1024`
     - `DefaultMaxBackups: 2`
     - `FileMode: 0o600`, `DirMode: 0o700`, `Encoding: 'utf8'`
     - `Zero: 0`, `One: 1`, `Empty: ''`, `Space: ' '`, `Newline: '\n'`, `Indent: '  '`, `Dot: '.'`, `Equals: '='`, `OpenBracket: '['`, `CloseBracket: ']'`, `NullText: 'null'`, `ErrorFieldKey: 'error'`
     - `RedactedToken: '[REDACTED]'`, `BearerReplacement: 'Bearer [REDACTED]'`
     - `BearerPattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi`
     - `OpenRouterKeyPattern: /\bsk-or-[A-Za-z0-9_-]{8,}\b/g`
     - `QuoteNeededPattern: /[\s"=\\]/`
     - `LineSplitPattern: /\r?\n/`
     - `EnoentCode: 'ENOENT'`
     - `SymlinkErrorMessage: 'Refusing to write log through a symbolic link.'`
     - `WriteFailurePrefix: '[server.log] Failed to write log file: '`
     - Validation messages in frozen `Messages` object.
   - `constructor(options = {})`:
     - Validate plain object options: `filePath = null` (`null` or non-empty trimmed string), `maxBytes = DefaultMaxBytes` (positive safe integer), `maxBackups = DefaultMaxBackups` (non-negative safe integer), `mirrorToConsole = true` (boolean), `clock = () => new Date()` (function), `secretsProvider = null` (`null` or function), `stdout = process.stdout` (object with `write` function), `stderr = process.stderr` (object with `write` function).
   - `info(scope, fields = {}, error = null, extraSecrets = [])`, `warn(...)`, `error(...)` -> delegate to `write(level, scope, fields, error, extraSecrets)`.
   - `write(level, scope, fields = {}, error = null, extraSecrets = [])`:
     - Validate `LogLevel.label(level)` and non-empty string `scope`.
     - Collect secrets via `secretsProvider()` inside `try/catch` (ignoring non-array/throw) + `extraSecrets`, strictly filtered to `typeof secret === 'string' && secret.length > 0` (sorted longest-first so shorter substrings don't partially break longer secrets).
     - Format timestamp via `clock().toISOString()`, header `${iso} [${level}] [${scope}]`, then each `[key, value]` of `fields` (omitting `value === undefined`):
       - Redact string values BEFORE quoting (so secrets with `"` or `\` are replaced before `JSON.stringify`), quote if empty or matching `QuoteNeededPattern`, format objects with `try { JSON.stringify(value) } catch { return String(value) }`.
     - If `error !== null && error !== undefined`:
       - Extract message (`error instanceof Error ? error.message : String(error)`), redact and format as `error=<formatted>` on the header line.
       - If `error instanceof Error && typeof error.stack === 'string'`, split stack on `LineSplitPattern`, redact each line, and append indented (`  <line>`).
     - Apply full-entry redaction (`secrets` + `BearerPattern` + `OpenRouterKeyPattern`) and terminate with `\n`.
     - Disk write (when `filePath !== null`):
       - Inside `try/catch`:
         - `fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: DirMode })`.
         - Inspect `filePath` via `fs.lstatSync(filePath)` (catching `ENOENT` -> `stats = null`):
           - If `stats !== null && stats.isSymbolicLink()`, throw `new Error(settings.SymlinkErrorMessage)`.
           - If `stats !== null && stats.isFile() && stats.size > 0 && stats.size + Buffer.byteLength(entry, Encoding) > maxBytes`:
             - If `maxBackups === 0`, `fs.rmSync(filePath, { force: true })`.
             - Else: `fs.rmSync(`${filePath}.${maxBackups}`, { force: true })`; for `backupIndex = maxBackups - 1` down to `1`, if `fs.existsSync(`${filePath}.${backupIndex}`)`, `fs.renameSync(`${filePath}.${backupIndex}`, `${filePath}.${backupIndex + 1}`)`; `fs.renameSync(filePath, `${filePath}.1`)`.
         - `fs.appendFileSync(filePath, entry, { encoding: Encoding, mode: FileMode })`.
       - On catch: redact error message and write `${WriteFailurePrefix}${safeMessage}\n` to `stderr` inside its own `try/catch`; never rethrow.
     - Console mirror (when `mirrorToConsole === true`):
       - Write `entry` to `stderr` for `LogLevel.Warn` / `LogLevel.Error`, `stdout` for `LogLevel.Info`, inside `try/catch`.

3. **`src/config.mjs` & `.env.example`:**
   - Add `#LogServerVariable = 'WORLDS_LOG_SERVER'` and `#ServerLogFileName = 'worlds.log'`.
   - Parse `const logServer = WorldsConfig.#readOnOffSwitch(merged, WorldsConfig.#LogServerVariable);`.
   - Add `logServer` and `serverLogPath: path.join(localDir, WorldsConfig.#ServerLogFileName)` to the frozen return object of `WorldsConfig.load(...)` and update its `@returns` JSDoc (`:27`).
   - Add `WORLDS_LOG_SERVER=1` to `.env.example`.

4. **`src/server.mjs`:**
   - Import `ServerLog` from `./logging/ServerLog.mjs`.
   - Add frozen `WorldsServer.Settings` for log scopes (`ServerBoot`, `SyncPull`, `ServerListen`, `CatalogRefresh`, `ServerSignal`, `SyncShutdown`, `ServerStop`, `ServerFatal`), sync modes (`R2: 'r2'`, `LocalOnly: 'local_only'`), signal names (`SIGINT`, `SIGTERM`), fallback log path segments (`'..', 'local', 'worlds.log'`), and a symbol `LoggedErrorMarker = Symbol('worlds.loggedError')`.
   - Add optional `serverLog = null` to `WorldsServer.create(options = {})` (validate `null` or object with `info`, `warn`, `error` functions) and store `this.#serverLog = serverLog` on `WorldsServer`.
   - Pass `serverLog` to `new Router({ ..., serverLog })`.
   - In `WorldsServer.create`:
     - Log `serverLog?.info('server.boot', { port: resolvedConfig.port, syncMode: resolvedConfig.r2 ? 'r2' : 'local_only', bucket: resolvedConfig.r2?.bucket ?? null, logReplies: resolvedConfig.logReplies, logRequests: resolvedConfig.logRequests })`.
     - Around `syncService.pullOnStartup(...)`:
       - On success: `const hasIssue = syncStatus.status === 'offline' || Boolean(syncStatus.warning) || Boolean(syncStatus.conflictBackupPath);` -> call `serverLog?.[hasIssue ? 'warn' : 'info']('sync.pull', { status: syncStatus.status, head: syncStatus.head ?? null, offline: Boolean(syncStatus.offline), conflictBackupPath: syncStatus.conflictBackupPath ?? null, warning: syncStatus.warning ?? null })`.
       - On catch: call `serverLog?.error('sync.pull', { bucket: resolvedConfig.r2?.bucket ?? null }, pullError)`, mark `LoggedErrorMarker`, rethrow.
   - In `start()`:
     - On `listenError`: `this.#serverLog?.error('server.listen', { port: this.#config.port }, listenError)` before `reject(listenError)`.
     - After first successful bind (after `this.#router.setPort(this.#boundPort)`): `this.#serverLog?.info('server.listen', { url, port: this.#boundPort })`.
     - In `listModels(...).catch(...)`: if `this.#serverLog !== null`, call `this.#serverLog.warn('catalog.refresh', {}, checkError)`; else keep `console.error(...)` fallback (preserves `tests/http.test.mjs:2561`).
   - In `stop()`:
     - Around `this.#syncService.pushSnapshot(...)`:
       - On return: `const isConflict = pushResult?.status === 'conflict';` -> call `this.#serverLog?.[isConflict ? 'warn' : 'info']('sync.shutdown', { status: pushResult?.status ?? 'ok', saved: typeof pushResult?.saved === 'boolean' ? pushResult.saved : true, head: pushResult?.head ?? null, message: pushResult?.message ?? null })`.
       - On catch: `this.#serverLog?.error('sync.shutdown', { timeoutMs }, pushError)`, mark `LoggedErrorMarker`, rethrow.
     - At end of `stop()` (before returning cleanly): `this.#serverLog?.info('server.stop', { port: this.#boundPort })`.
   - In `WorldsServer.runCli({ exit = process.exit } = {})`:
     - Build `cliLog` via `WorldsServer.#createCliLog(config)`: `secretsProvider` returns `[config.r2?.accessKey, config.r2?.secret, config.envApiKey]` plus `WorldsConfig.resolveApiKey(config).key` inside its own `try/catch` (so malformed `secrets.json` never prevents R2 secret redaction).
     - Wrap `WorldsConfig.load()` in `try/catch`: on error, create fallback `ServerLog` at `path.resolve(import.meta.dirname, '..', 'local', 'worlds.log')`, log `error('server.boot', { phase: 'config' }, loadError)`, mark `LoggedErrorMarker`, rethrow.
     - Register `uncaughtException` (`cliLog.error('server.fatal', { event: 'uncaughtException' }, err); exit(1);`) and `unhandledRejection` (`cliLog.error('server.fatal', { event: 'unhandledRejection' }, reason); process.exitCode = 1;`) listeners; clean them up in `finally`.
     - Wrap `WorldSync`/`R2Transport`/`create`/`seedDefaultModelsIfEmpty`/`start` so any unlogged boot error is logged via `cliLog.error('server.boot', { phase: 'startup' }, cliError)` and marked with `LoggedErrorMarker`.
     - Do not duplicate `Worlds sync warning:` or `Worlds listening on ...` lines since `cliLog` already mirrors `sync.pull` warnings to `stderr` and `server.listen` to `stdout`.
     - On `SIGINT` / `SIGTERM`: log `cliLog.info('server.signal', { signal: signalName })`.
     - In entrypoint `runCli().catch((bootError) => { ... })`: only write to `process.stderr` if `bootError?.[LoggedErrorMarker] !== true`; always set `process.exitCode = 1`.

5. **`src/http/Router.mjs`:**
   - Accept optional `serverLog = null` in `Router` constructor (validate `null` or object with `info`, `warn`, `error` functions) and store `this.#serverLog = serverLog`.
   - Add frozen log scope constants to `Router` (`SyncManual: 'sync.manual'`, `HttpError: 'http.error'`, `SseError: 'sse.error'`, `StatusCodeServerError: 500`, `LocalOnlyStatus: 'local_only'`, `ConflictStatus: 'conflict'`, `SavedStatus: 'saved'`).
   - In `handle(request, response)` (`:491`):
     - Hoist `let method = '';`, `let pathname = '';`, and `let syncErrorLogged = false;` above `try { ... }` (assigning `method = ...` at `:519` and `pathname = ...` at `:534`).
   - In `POST /api/sync/save` (`:799-835`):
     - If `this.#syncService === null`: `this.#serverLog?.info('sync.manual', { status: 'local_only', saved: false })`.
     - Around `#runWithAbortController(..., pushSnapshot)`:
       - Catch `syncError`: if `!AbortError.is(syncError)`, call `this.#serverLog?.error('sync.manual', { method, path: pathname }, syncError)` and set `syncErrorLogged = true`; rethrow.
     - On result: if `syncResult?.status === 'conflict'`, `this.#serverLog?.warn('sync.manual', { status: 'conflict', saved: false, head: syncResult.head ?? null, message: syncResult.message ?? null })`; else `this.#serverLog?.info('sync.manual', { status: syncResult?.status ?? 'saved', saved: typeof syncResult?.saved === 'boolean' ? syncResult.saved : true, head: syncResult?.head ?? null })`.
   - In main `catch (error)` (`:2562-2574`):
     - Compute `const statusCode = this.#mapErrorStatusCode(error, 500);` before the `headersSent` guard.
     - When `statusCode >= 500 && !syncErrorLogged && !AbortError.is(error)`: call `this.#serverLog?.error('http.error', { method, path: pathname, statusCode }, error, extraSecrets)`.
   - In `#runSseStream(request, response, executor, { sendTurnDone, campaignId = null })` (`:3132`):
     - Pass `campaignId` from all 3 callers (`:1628` `brain/rounds`, `:1799` `turns`, `:1857` `turns/regenerate`).
     - In `catch (turnError)` (`:3186`): when `!sse.signal.aborted && !requestController.signal.aborted`, compute `statusCode`; if `statusCode >= 500`, call `this.#serverLog?.error('sse.error', { campaignId, statusCode }, turnError)`.

6. **`docs/MAJOR-TASKS-LEDGER.md`:**
   - Move `Server & Sync Logging (local/worlds.log)` into `Completed Foundations` (`Done`, commit `—` pending operator commit) and leave `RP Tuning Wave 4 (RP #16)` as the first item under `Upcoming Major Tasks`.

### Break-It Tests & Full Sweep
1. **Create `tests/server-log.test.mjs`:**
   - `LogLevel.label` valid values & `RangeError` on unknown.
   - `ServerLog` constructor argument validation.
   - Single-line `key=value` formatting, quoting, omitted `undefined`, `null`, circular/BigInt object fallback, multiline `Error.message` + indented `Error.stack`.
   - Secret redaction: `secretsProvider` values (including secrets containing `"` and `\`), `extraSecrets`, `Bearer ...`, `sk-or-...`, empty-string secret ignored (no character corruption), and throwing `secretsProvider()` tolerated.
   - Rotation: `maxBytes` overflow creates `.1` and `.2`, never `.3`, drops oldest cleanly; `maxBackups: 0` truncates cleanly; symlink `filePath` is rejected safely (non-fatal stderr fallback, target untouched); directory `filePath` is NOT renamed during rotation and triggers non-fatal `EISDIR` stderr fallback; `filePath: null` writes nothing to disk while mirroring to `stdout`/`stderr`; throwing `stdout`/`stderr` streams never throw out of `write()`.
2. **Edit `tests/config.test.mjs`:**
   - Verify `WORLDS_LOG_SERVER` defaults to `true`, `'0'` -> `false`, `'1'` -> `true`, invalid -> `RangeError`, and `serverLogPath` ends with `local/worlds.log`.
3. **Edit `tests/http.test.mjs`:**
   - `WorldsServer.create` + `start` + `stop` with injected `ServerLog`: verifies `server.boot`, `sync.pull` (`in_sync`, `offline`, `conflict`, thrown error), `server.listen` (bind + `EADDRINUSE` error), `catalog.refresh` warning, `sync.shutdown` (`saved`, `conflict`, timeout error), `server.stop`, and R2 secret redaction even when `secrets.json` is malformed.
   - `Router` with injected `ServerLog`: verifies `POST /api/sync/save` logs `sync.manual` (`saved`, `conflict`, and thrown error without duplicate `http.error`), HTTP 5xx logs `http.error` (including post-headers 5xx and redacting unsaved `PUT /api/settings` `extraSecrets`), 400/404 do NOT log `http.error`, and SSE 5xx logs `sse.error` with `campaignId` (while aborted SSE does NOT).
4. **Run:** `node --test tests/server-log.test.mjs tests/config.test.mjs tests/http.test.mjs`, then the full 17-suite sweep `node --test tests/*.test.mjs`.
