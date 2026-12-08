# Server & Sync Logging Design Spec (`local/worlds.log`)

Date: 2026-12-08
Scope: `universe/worlds`
Priority: Immediate operational fix ahead of RP Tuning Wave 4

## Goals

Eliminate blind spots when running `universe/worlds` across machines (boot crashes, silent R2 pull/push failures, missed shutdown syncs, HTTP 5xx errors, and SSE stream failures):

1. **Always-on persistent server log (`local/worlds.log`):** Enabled by default (`WORLDS_LOG_SERVER=1`, opt-out via `WORLDS_LOG_SERVER=0`), mirrored to `stdout`/`stderr` so interactive terminals stay readable while unattended or remote runs leave a durable record on disk.
2. **Human-readable structured records + bounded disk usage:** Emit timestamped single-line `key=value` entries with indented stack traces on errors, rotating automatically at 5 MB while keeping 2 backups (`worlds.log` -> `worlds.log.1` -> `worlds.log.2`).
3. **Full lifecycle, R2 sync, and server-error coverage:** Log config/boot summary, `pullOnStartup` result/error, listening URL (and listen failures like `EADDRINUSE`), `ModelCatalog` refresh failures, manual `POST /api/sync/save` push outcomes/conflicts/errors, `SIGINT`/`SIGTERM` receipt, shutdown `pushSnapshot` outcomes/timeouts/errors, HTTP 5xx errors (including post-headers errors), SSE turn-stream 5xx errors, fatal CLI boot errors (even if `.env` / config loading fails), `uncaughtException`, and `unhandledRejection`.
4. **Secret-safe & non-fatal:** Redact configured R2 secrets, OpenRouter API keys, and bearer/key patterns before writing to disk or console. Never crash the server if log file I/O fails.

## Anti-Goals (A Build That Does Any of These Fails)

- Writing raw R2 credentials (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`) or `OPENROUTER_API_KEY` (from `.env` or `secrets.json`) into `worlds.log` or mirrored console lines.
- Crashing the server or failing an HTTP request because `worlds.log` cannot be created or rotated.
- Leaving `worlds.log` growing without bound past 5 MB or keeping more than 2 rotated backups.
- Logging noisy 2xx/4xx HTTP traffic or leaking user/story prose into `worlds.log`.
- Breaking existing `WorldsServer.create()` / `Router` / `WorldsConfig.load()` tests that do not pass `serverLog`.

## Locked Brainstorm Decisions (2026-12-08)

| Fork | Question | Decision |
|---|---|---|
| L1 | What gets logged | **Option A:** Always-on `local/worlds.log` (`WORLDS_LOG_SERVER=0\|1`, mirrored to console with secret redaction) covering boot/shutdown lifecycle, fatal crashes (`uncaughtException`/`unhandledRejection`/boot errors), every R2 sync outcome (startup pull, manual `POST /api/sync/save`, shutdown push), HTTP 5xx errors, SSE 5xx stream errors, and background `ModelCatalog` refresh errors. |
| L2 | Format & size rotation | **Option A:** Human-readable structured lines (`ISO [LEVEL] [scope] key=value ...`, indented stack trace lines on errors) with automatic 5 MB size rotation keeping 2 backups (`worlds.log.1`, `worlds.log.2`). |
| L3 | Local file only vs. UI viewer | **Option A:** Local file `local/worlds.log` only for now; no UI/API viewer changes (keeps Wave 4 next). |

---

## Component Design

### 1. Log Level Enum (`src/logging/LogLevel.mjs`)

Frozen enum module (one declaration per file, TitleCase cases, `AllValues`, `label(value)` throwing `RangeError`):
- `Info: 'INFO'` -> `'INFO'`
- `Warn: 'WARN'` -> `'WARN'`
- `Error: 'ERROR'` -> `'ERROR'`
- `AllValues: Object.freeze(['INFO', 'WARN', 'ERROR'])`

### 2. Rotating Structured Logger (`src/logging/ServerLog.mjs`)

Class `ServerLog` with frozen `Settings`:
- `DefaultMaxBytes: 5 * 1024 * 1024` (5,242,880 bytes)
- `DefaultMaxBackups: 2`
- `FileMode: 0o600`, `DirMode: 0o700`
- `RedactedToken: '[REDACTED]'`
- `BearerPattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi` -> `'Bearer [REDACTED]'`
- `OpenRouterKeyPattern: /\bsk-or-[A-Za-z0-9_-]{8,}\b/g` -> `'[REDACTED]'`
- `QuoteNeededPattern: /[\s"=\\]/` (any value containing whitespace, `"`, `=`, or `\` is serialized via `JSON.stringify` so lines remain strictly single-line and unambiguous).

#### Constructor & Public API
- `constructor(options = {})`:
  - `filePath = null`: `string | null` (`null` disables disk writes while keeping console mirroring if enabled). Non-null must be a non-empty string (`TypeError`/`RangeError`).
  - `maxBytes = DefaultMaxBytes`: positive safe integer (`RangeError`).
  - `maxBackups = DefaultMaxBackups`: non-negative safe integer (`RangeError`).
  - `mirrorToConsole = true`: boolean (`TypeError`).
  - `clock = () => new Date()`: function (`TypeError`).
  - `secretsProvider = null`: `(() => readonly (string | null | undefined)[]) | null` (`TypeError`).
  - `stdout = process.stdout`, `stderr = process.stderr`: writable streams with `write(text)`.
- Methods:
  - `info(scope, fields = {}, error = null, extraSecrets = [])`: calls `write(LogLevel.Info, scope, fields, error, extraSecrets)`.
  - `warn(scope, fields = {}, error = null, extraSecrets = [])`: calls `write(LogLevel.Warn, scope, fields, error, extraSecrets)`.
  - `error(scope, fields = {}, error = null, extraSecrets = [])`: calls `write(LogLevel.Error, scope, fields, error, extraSecrets)`.
  - `write(level, scope, fields = {}, error = null, extraSecrets = [])`:
    1. Validate `LogLevel.label(level)` and non-empty string `scope`.
    2. Collect secrets: invoke `secretsProvider()` inside `try/catch` (ignore non-array / throw), combine with `extraSecrets`, filter strictly to `typeof item === 'string' && item.length > 0` (never call `replaceAll` with `''`).
    3. Build structured line (redacting string values BEFORE `JSON.stringify` quoting AND redacting the final entry so secrets containing `"` or `\` are never missed):
       `<ISO> [<level>] [<scope>] <k1>=<v1> <k2>=<v2> ...`
       - Omit keys whose value is `undefined`.
       - Format `null` as `null`, booleans/numbers as string, strings with `QuoteNeededPattern` (or newlines) via `JSON.stringify`, other objects via `try { JSON.stringify(val) } catch { return String(val) }`.
       - When `error !== null && error !== undefined`: append `error=<formatted redacted message>` to the header line, and when `error instanceof Error && typeof error.stack === 'string'`, split stack on `/\r?\n/` and append each redacted line prefixed with two spaces (`'  '`).
       - Apply `BearerPattern` and `OpenRouterKeyPattern` redaction as defense-in-depth.
    4. If `filePath !== null`:
       - Ensure parent directory exists (`fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 })`).
       - Inspect `filePath` with `fs.lstatSync(filePath)` (ignoring `ENOENT`):
         - If `stats.isSymbolicLink()`, reject with an error (do not follow symlinks).
         - Only rotate when `stats.isFile() && stats.size > 0 && stats.size + Buffer.byteLength(entry, 'utf8') > maxBytes` (so pointing `filePath` at a directory skips rotation and lets `appendFileSync` fail cleanly with `EISDIR` instead of renaming the directory!).
         - Rotation: if `maxBackups === 0`, remove `filePath` (`force: true`); else remove `${filePath}.${maxBackups}` (`force: true`), shift `${filePath}.${backupIndex}` -> `${filePath}.${backupIndex + 1}` for `backupIndex = maxBackups - 1` down to `1` only when `fs.existsSync(...)`, and rename `${filePath}` -> `${filePath}.1`.
       - Append entry (`fs.appendFileSync(filePath, entry, { encoding: 'utf8', mode: 0o600 })`).
       - If any `fs` error occurs: emit a single redacted fallback error line to `stderr` (`[server.log] Failed to write log file: ...`) wrapped in `try/catch`, and do NOT rethrow.
    5. If `mirrorToConsole === true`:
       - Write `entry` to `stderr` for `LogLevel.Warn` / `LogLevel.Error`, and `stdout` for `LogLevel.Info`, wrapped in `try/catch` so `EPIPE` or stream failures never crash the server.

### 3. Config & Environment (`src/config.mjs`, `.env.example`)

- In `WorldsConfig`:
  - Add frozen `#LogServerVariable = 'WORLDS_LOG_SERVER'`.
  - Parse `const logServer = WorldsConfig.#readOnOffSwitch(merged, WorldsConfig.#LogServerVariable);` (default `true` when unset or `'1'`, `false` when `'0'`, `RangeError` otherwise).
  - Add `logServer` and `serverLogPath: path.join(localDir, 'worlds.log')` to the frozen config object returned by `WorldsConfig.load(...)` and update `@returns` JSDoc (`src/config.mjs:27`).
- In `.env.example`:
  - Add `WORLDS_LOG_SERVER=1` right below `WORLDS_LOG_REQUESTS=1`.

### 4. Server Lifecycle, Sync & Fatal Crash Wiring (`src/server.mjs`)

- Add optional `serverLog = null` to `WorldsServer.create(options = {})` (validated as `null` or object with `info`, `warn`, `error` functions; defaults to `null` so existing tests that call `WorldsServer.create(...)` do not write to disk or console unless they pass a logger).
- Create `WorldsServer.#createCliLog(config)` helper used by `WorldsServer.runCli({ exit = process.exit } = {})`:
  - Builds a `ServerLog` with `filePath: config.logServer ? config.serverLogPath : null`, `mirrorToConsole: true`, and `secretsProvider` that ALWAYS returns `[config.r2?.accessKey, config.r2?.secret, config.envApiKey]` and wraps ONLY `WorldsConfig.resolveApiKey(config)` in its own `try/catch` (matching `Router.mjs:3277-3286`) so a malformed `secrets.json` never prevents R2 secrets from being redacted.
- **Boot-config & early-init resilience in `WorldsServer.runCli()`:**
  - Wrap `WorldsConfig.load()` in `try/catch`: if `.env` / R2 / port config fails before `config` exists, instantiate a fallback `ServerLog` at `path.resolve(import.meta.dirname, '..', 'local', 'worlds.log')` with `mirrorToConsole: true`, log `error('server.boot', { phase: 'config' }, loadError)`, and mark the error as already logged so the entrypoint `runCli().catch(...)` (`:502-506`) sets `process.exitCode = 1` without printing a duplicate unredacted stderr line.
  - Wrap `new WorldSync(...)` / `new R2Transport(...)`, `WorldsServer.create(...)`, `seedDefaultModelsIfEmpty(...)`, and `server.start()` inside `runCli()`'s logging `try/catch` so any early init or startup error is logged cleanly with redaction before exiting.
- **Process crash hooks in `WorldsServer.runCli({ exit = process.exit } = {})`:**
  - Register `uncaughtException` and `unhandledRejection` listeners (removed in `finally` on clean exit):
    - `uncaughtException`: log `error('server.fatal', { event: 'uncaughtException' }, err)` synchronously and call `exit(1)`.
    - `unhandledRejection`: log `error('server.fatal', { event: 'unhandledRejection' }, reason)` synchronously and set `process.exitCode = 1` (non-terminating so in-flight requests/saves are not abruptly torn down, while preserving full stack trace on disk).
- **Lifecycle & sync events logged in `WorldsServer`:**
  1. `server.boot` (`info`) in `WorldsServer.create`: `{ port: resolvedConfig.port, syncMode: resolvedConfig.r2 ? 'r2' : 'local_only', bucket: resolvedConfig.r2?.bucket ?? null, logReplies: resolvedConfig.logReplies, logRequests: resolvedConfig.logRequests }`.
  2. `sync.pull` in `WorldsServer.create`:
     - On success: `warn` if `syncStatus.status === 'offline'` or `syncStatus.warning !== null && syncStatus.warning !== undefined` or `syncStatus.conflictBackupPath !== null && syncStatus.conflictBackupPath !== undefined`; `info` otherwise; fields `{ status, head, offline, conflictBackupPath, warning }`. (Remove redundant `Worlds sync warning:` stderr write in `runCli()` when `cliLog` is active since `cliLog` already mirrors `sync.pull` warnings to `stderr`.)
     - On throw: `error('sync.pull', { bucket: resolvedConfig.r2?.bucket ?? null }, pullError)` before rethrowing.
  3. `server.listen` in `start()`:
     - On successful first bind (after `listen()` succeeds, NOT on the idempotent early return at `:383-390`): `info('server.listen', { url, port })` (replacing the raw `process.stdout.write` in `runCli()` when `cliLog` is active so stdout doesn't double-print).
     - On `listenError` (e.g., `EADDRINUSE`): `error('server.listen', { port: this.#config.port }, listenError)` before rejecting.
  4. `catalog.refresh` (`warn`) in `start()`: when `listModels` rejects (non-abort), log via `serverLog.warn('catalog.refresh', {}, checkError)` when `serverLog !== null`, keeping the `console.error('Model availability check failed: ...')` fallback when `serverLog === null` (preserves `tests/http.test.mjs:2561`).
  5. `server.signal` (`info`) in `runCli()`: `{ signal: signalName }` when `SIGINT`/`SIGTERM` arrives.
  6. `sync.shutdown` in `stop()`:
     - On `pushSnapshot` return: `warn` when `result?.status === 'conflict'`, `info` otherwise; fields `{ status: result?.status ?? 'ok', saved: result?.saved ?? true, head: result?.head ?? null, message: result?.message ?? null }`.
     - On throw (including `Shutdown cloud sync timed out.`): `error('sync.shutdown', { timeoutMs }, pushError)` before rethrowing.
  7. `server.stop` (`info` on clean stop completion inside `stop()`).

### 5. HTTP & SSE Error + Manual Sync Wiring (`src/http/Router.mjs`)

- Accept optional `serverLog = null` in `Router` constructor (validated as `null` or object providing `info`, `warn`, `error`).
- Hoist `let method = ...;` and `let pathname = ...;` above the main `try { ... }` block (`Router.mjs:493`) so they are strictly in scope inside `catch (error)` (`:2562`).
- **Manual `POST /api/sync/save` (`Router.mjs:799-835`):**
  - Track `let syncErrorLogged = false;` in the outer handler scope so a thrown sync error is not double-logged by `http.error`.
  - When `syncService === null`: `serverLog?.info('sync.manual', { status: 'local_only', saved: false })`.
  - On `pushSnapshot` return:
    - If `syncResult?.status === 'conflict'`: `serverLog?.warn('sync.manual', { status: 'conflict', saved: false, head: syncResult.head ?? null, message: syncResult.message ?? null })`.
    - Else: `serverLog?.info('sync.manual', { status: syncResult?.status ?? 'saved', saved: typeof syncResult?.saved === 'boolean' ? syncResult.saved : true, head: syncResult?.head ?? null })`.
  - On throw inside `POST /api/sync/save`: if not a client disconnect abort, call `serverLog?.error('sync.manual', { method, path: pathname }, syncError)` and set `syncErrorLogged = true` before rethrowing.
- **HTTP 5xx errors (`Router.mjs:2562-2574`):**
  - Always compute `statusCode = this.#mapErrorStatusCode(error, 500)` before checking `!response.headersSent`.
  - When `statusCode >= 500 && !syncErrorLogged && !AbortError.is(error)` (skipping normal client disconnects): call `serverLog?.error('http.error', { method, path: pathname, statusCode }, error, extraSecrets)` so post-headers 5xx failures are still logged AND unsaved candidate keys in `extraSecrets` (e.g. `PUT /api/settings` `EACCES`) are redacted.
- **SSE turn-stream errors (`Router.mjs:3132, 3186-3194`):**
  - Add optional `campaignId = null` to `#runSseStream(request, response, executor, { sendTurnDone = true, campaignId = null } = {})` and pass `campaignId` from all 3 callers (`:1628` `brain/rounds`, `:1799` `turns`, `:1857` `turns/regenerate`).
  - When `!sse.signal.aborted && !requestController.signal.aborted && statusCode >= 500`, call `serverLog?.error('sse.error', { campaignId, statusCode }, turnError)`.

---

## Verification & Break-It Tests

1. **New unit suite (`tests/server-log.test.mjs`):**
   - `LogLevel.label()` valid cases and `RangeError` on invalid level.
   - `ServerLog` constructor validation (invalid `filePath`, `maxBytes <= 0`, `maxBackups < 0`, non-boolean `mirrorToConsole`, invalid `secretsProvider`).
   - Structured single-line formatting (whitespace/quotes/equals escaping, omitted `undefined`, `null` rendering, indented stack trace lines on `Error`).
   - Secret redaction across message, field values, and stack traces (exact `secretsProvider` values + `Bearer ...` + `sk-or-...`), plus resilience when `secretsProvider()` throws.
   - Rotation proof: write entries exceeding `maxBytes` (e.g. small test limit 250 bytes, `maxBackups: 2`) -> verify `worlds.log`, `worlds.log.1`, `worlds.log.2` exist, `.3` is NEVER created, and oldest records roll off cleanly; verify `maxBackups: 0` truncates cleanly.
   - Non-fatal I/O failure proof: point `filePath` at a directory path (causes `EISDIR` on append) -> verify `write()` does NOT throw, emits fallback warning to `stderr`, and keeps console mirroring working.
   - `filePath: null` writes nothing to disk while mirroring to `stdout`/`stderr`.
2. **Config & Server / Router integration (`tests/config.test.mjs` or `tests/http.test.mjs`, `tests/sync.test.mjs`):**
   - `WorldsConfig.load`: `WORLDS_LOG_SERVER` defaults to `true`, `'0'` -> `false`, `'1'` -> `true`, invalid value -> `RangeError`, and `serverLogPath` resolves to `local/worlds.log`.
   - `WorldsServer.create` + `start` + `stop` with injected `ServerLog`: verify `server.boot`, `sync.pull` (`in_sync` / `offline` / `conflict` / thrown error), `server.listen`, `sync.shutdown` (`saved` / `conflict` / timeout error), and `server.stop` entries are written to `worlds.log` with R2 secrets redacted.
   - `Router` with injected `ServerLog`: verify `POST /api/sync/save` logs `sync.manual` (`saved`, `conflict`, and thrown error without double-logging), HTTP 5xx logs `http.error` (including post-headers 5xx and redacting `extraSecrets` on `PUT /api/settings`, while 400/404 do NOT), and SSE 5xx turn failure logs `sse.error` with `campaignId` (while aborted streams do NOT).
3. **Full sweep:** Run `tests/server-log.test.mjs` + touched suites + full `node --test tests/*.test.mjs`.
