# Per-Campaign Structured Playtest Reply Log & CLI Reader Implementation Plan

Date: 2026-12-08
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-08-playtest-reply-log-design.md` (approved 2026-12-08)
Status: Approved by operator (2026-12-08) — Task 1 committed (`3ba0338`); Task 2 complete (awaiting commit); Task 3 pending

## Code-Law Checklist (Applies to Every Task, Including Tests)

- One declaration per file.
- Frozen enums with TitleCase cases, `AllValues`, and `label(value)` throwing `RangeError`.
- Tag-only JSDoc docblocks (`@param`, `@returns`, `@throws`) on every method/function; zero prose comments anywhere.
- Braces always on every `if`/`else`/`for`/`while`.
- Zero single-letter or `_` throwaway variable names.
- Zero magic strings or inline mode/phase/status literals (use frozen `Settings` constants or enums, in tests too).
- Zero single-caller private helpers and zero single-use wrappers.
- Zero unused symbols, imports, or constants.
- Tests use isolated temp directories (`fs.mkdtempSync` cleaned up in `after()`/`afterEach()`) and never touch `local/worlds.sqlite` or `local/reply-logs/`.

---

## Task 1: Shared `LogFileRotator`, Enums, Per-Campaign Rotating JSONL `ReplyLog`, `OpenRouterClient` & Config/Server/Importer Wiring

### Goal
Replace the flat-text `local/model-replies.log` with per-campaign rotating JSONL files under `local/reply-logs/`, extract symlink-safe rotation into a shared `LogFileRotator` reused by `ServerLog`, enrich `OpenRouterClient` call records (`logContext`, `sampling`, `attempt`, `durationMs`, `costUsd`), and update config, server, importer, and all affected tests so the full suite stays green.

### Files

1. **Create `src/logging/LogFileRotator.mjs`**
   - Frozen class `LogFileRotator` with static `Settings`:
     - `DefaultFileMode: 0o600`, `DefaultDirMode: 0o700`, `Encoding: 'utf8'`, `Dot: '.'`, `Zero: 0`, `One: 1`, `EnoentCode: 'ENOENT'`
     - `SymlinkErrorMessage: 'Refusing to write log through a symbolic link.'`
     - `TypeNames` and `Messages` for argument validation.
   - `static appendWithRotation({ filePath, content, maxBytes, maxBackups, fileMode = 0o600, dirMode = 0o700 })`:
     - Validates `filePath` (non-empty string), `content` (string), `maxBytes` (positive safe integer), `maxBackups` (non-negative safe integer).
     - `fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: dirMode })`.
     - `fs.lstatSync(filePath)` ignoring `ENOENT`; throws `Error(SymlinkErrorMessage)` if `stats.isSymbolicLink()`.
     - Rotates only when `stats.isFile() && stats.size > 0 && stats.size + Buffer.byteLength(content, 'utf8') > maxBytes`:
       - `maxBackups === 0` -> `fs.rmSync(filePath, { force: true })`.
       - `maxBackups > 0` -> remove `.${maxBackups}` (`force: true`), shift `.${index}` -> `.${index + 1}` descending from `maxBackups - 1` to `1` when `fs.existsSync(source)`, rename active -> `.1`.
     - `fs.appendFileSync(filePath, content, { encoding: 'utf8', mode: fileMode })`.

2. **Modify `src/logging/ServerLog.mjs`**
   - Import `LogFileRotator` and replace the inline mkdir/lstat/rotate/append block in `write()` (`:258-301`) with `LogFileRotator.appendWithRotation({ filePath: this.#filePath, content: entry, maxBytes: this.#maxBytes, maxBackups: this.#maxBackups, fileMode: ServerLog.Settings.FileMode, dirMode: ServerLog.Settings.DirMode })`.
   - Remove now-unused rotation constants from `ServerLog.Settings` while keeping all constants used by `ServerLog` and `tests/server-log.test.mjs`.

3. **Create frozen enum files:**
   - `src/openrouter/ReplyLogRecordType.mjs`: `Call: 'call'` (`'Call'`), `Turn: 'turn'` (`'Turn'`).
   - `src/openrouter/ReplyLogAction.mjs`: `Play: 'play'`, `Regenerate: 'regenerate'`, `ScribeUpdate: 'scribe_update'`, `ScribeRepair: 'scribe_repair'`, `ScribeTell: 'scribe_tell'`, `PedantCheck: 'pedant_check'`, `MuseSuggest: 'muse_suggest'`, `BrainRound: 'brain_round'`, `BrainSummary: 'brain_summary'`, `GenerateScenario: 'generate_scenario'`, `GeneratePlayer: 'generate_player'`, `GenerateCharacter: 'generate_character'`, `RegenerateCharacterField: 'regenerate_character_field'`, `GenerateEncounterConfig: 'generate_encounter_config'`, `GenerateGlossary: 'generate_glossary'`, `GenerateOpening: 'generate_opening'`, `GenerateEncounterNpcs: 'generate_encounter_npcs'`, `ZetaImport: 'zeta_import'`.
   - `src/openrouter/ReplyLogTurnStatus.mjs`: `Committed: 'committed'`, `Failed: 'failed'`, `Aborted: 'aborted'`.

4. **Rewrite `src/openrouter/ReplyLog.mjs`**
   - Static `Settings` (frozen):
     - `SchemaVersion: 1`, `DefaultMaxBytes: 10 * 1024 * 1024`, `DefaultMaxBackups: 2`, `FileMode: 0o600`, `DirMode: 0o700`, `GeneralFileName: 'general.jsonl'`, `DefaultCampaignPrefix: 'campaign'`, `FileExtension: '.jsonl'`, `ShortIdLength: 8`, `MaxSlugLength: 40`, `WriteFailurePrefix: '[reply.log] Failed to write reply log: '`, `RedactedToken: '[REDACTED]'`, `BearerReplacement: 'Bearer [REDACTED]'`, `BearerPattern`, `OpenRouterKeyPattern`, validation messages.
   - `constructor({ logDir, maxBytes = 10 * 1024 * 1024, maxBackups = 2, campaignTitleResolver = null, clock = () => new Date(), stderr = process.stderr } = {})`:
     - Strict argument validation matching `ServerLog`.
   - `append(record)` (`type: ReplyLogRecordType.Call`) and `appendTurn(record)` (`type: ReplyLogRecordType.Turn`):
     - Both delegate to one shared private `#writeEntry(campaignId, explicitTitle, buildEntry)` helper (2 callers) that runs inside `try/catch`:
       1. Verifies `this.#logDir` is not a symlink via `fs.lstatSync(this.#logDir)` (ignoring `ENOENT`).
       2. Resolves `campaignTitle` (trimmed non-empty `explicitTitle` else `this.#campaignTitleResolver?.(campaignId)` inside `try/catch`, else `null`).
       3. Resolves file path via `#resolveFilePath(campaignId, campaignTitle)`:
          - `campaignId === null` -> `path.join(this.#logDir, 'general.jsonl')`.
          - Cached `#resolvedPaths.get(campaignId)` hit -> return cached path.
          - Compute `shortId` (alphanumeric lowercase first 8 chars; SHA-256 hex prefix fallback if empty), `slug` (NFKD alphanumeric hyphen-collapsed, max 40), `prefix = slug || 'campaign'`.
          - If `this.#logDir` exists, scan non-symlink regular files matching `-${shortId}(?:-[0-9a-f]{8})?\.jsonl$`: read first valid JSON line; if `parsed.campaignId === campaignId`, cache and return that file; else note collision if filename ends with `-${shortId}.jsonl`.
          - If no match: `${prefix}-${shortId}-${hash8}.jsonl` on collision, else `${prefix}-${shortId}.jsonl`. Cache and return.
       4. Builds timestamp from `this.#clock()` (safe `new Date().toISOString()` fallback).
       5. Applies defense-in-depth `Bearer`/`sk-or-` redaction via `JSON.stringify(entry, replacer)` + trailing redaction pass on the serialized string + `'\n'`.
       6. Calls `LogFileRotator.appendWithRotation(...)`.
       7. On any error: writes single redacted warning line to `this.#stderr` inside `try/catch` and never rethrows.

5. **Modify `src/openrouter/OpenRouterClient.mjs`**
   - Add optional `logContext = null` to `complete()` and `stream()` options and `#prepareRequest()`.
   - Validate `logContext` in `#prepareRequest()`:
     - `null` / `undefined` -> `{ runId: null, turnSeq: null, action: null, characterName: null, campaignTitle: null }`.
     - Non-plain-object -> `TypeError`.
     - Individual fields treat `null` and `undefined` as unset (`null`).
     - `action`: must be string (`TypeError`), validated via `ReplyLogAction.label(action)` (`RangeError`).
     - `turnSeq`: must be positive safe integer (`RangeError`).
     - `runId`, `characterName`, `campaignTitle`: must be string (`TypeError`); trimmed, empty -> `null`.
   - Build frozen `sampling: { temperature, minP, frequencyPenalty, presencePenalty, reasoning, maxTokens }` in `#prepareRequest()` (setting `reasoning: null` when unset or `ReasoningEffort.Default`).
   - Update `RetryPolicy.runWithRetry(async (attempt) => { const attemptStartedAt = Date.now(); ... })` in both `complete()` and `stream()`, passing `attempt` and `durationMs: Math.max(0, Date.now() - attemptStartedAt)` to all 11 `#logReply` / `#logBody` call sites.
   - Update `#logReply(...)` to call `this.#replyLog.append({ stage, campaignId, campaignTitle, runId, turnSeq, action, characterName, model, sampling, status, finishReason, attempt, durationMs, usage, reply: text, errorMessage, requestMessages })`.

6. **Modify `src/config.mjs`, `src/server.mjs`, `src/import/ZetaPlotImporter.mjs`**
   - `src/config.mjs`: replace `replyLogPath: path.join(localDir, 'model-replies.log')` with `replyLogDir: path.join(localDir, 'reply-logs')` (frozen constant `#ReplyLogDirName = 'reply-logs'`), update `@returns` JSDoc.
   - `src/server.mjs`: instantiate `activeReplyLog` when `resolvedConfig.logReplies` is `true` with `logDir: resolvedConfig.replyLogDir` and `campaignTitleResolver: (campaignId) => activeStore.getCampaign(campaignId)?.title ?? null`, passing `replyLog: activeReplyLog` to `new OpenRouterClient(...)`.
   - `src/import/ZetaPlotImporter.mjs`: update line 496 to `new ReplyLog({ logDir: resolvedConfig.replyLogDir })`.

### Tests (Code First, Then Break-It Tests)

- **Create `tests/log-file-rotator.test.mjs`**:
  - Dir `0o700` & file `0o600` creation, exact byte append, rotation at `maxBytes` keeping `.1`/`.2` and never `.3`, `maxBackups: 0` truncation, symlink target rejection, directory target throws `EISDIR` without renaming directory, invalid argument `TypeError`/`RangeError`.
- **Create `tests/reply-log.test.mjs`**:
  - Constructor validation (`options`, `logDir`, `maxBytes`, `maxBackups`, `campaignTitleResolver`, `clock`, `stderr`).
  - `general.jsonl` for `campaignId: null`; `<slug>-<shortId>.jsonl` for named campaign; `campaign-<shortId>.jsonl` when title is null/blank; path traversal (`../../evil`, slashes, null bytes) sanitized strictly inside `logDir`; non-ASCII campaign ID falls back to 8-char SHA-256 hash.
  - Restart title-rename reuse (`*-<shortId>.jsonl` matched by `campaignId`), AND `shortId` collision disambiguation (`-${shortId}-${hash8}.jsonl`) + restart reuse of the hash-disambiguated file after rename.
  - Independent per-campaign rotation (Campaign A rotates `.1`/`.2`; Campaign B remains untouched).
  - Defense-in-depth redaction (`Bearer ...` and `sk-or-...`) across `reply`, `errorMessage`, `requestMessages`, and `appendTurn` fields.
  - Non-fatal I/O failure: symlink `logDir`, symlink target file, and regular-file `logDir` emit redacted warning to `stderr` without throwing.
  - Exact v1 JSONL schema for both `append()` (`type: "call"`) and `appendTurn()` (`type: "turn"`).
- **Update `tests/config.test.mjs`**: replace `replyLogPath` test with `replyLogDir` (`path.join(config.localDir, 'reply-logs')`).
- **Update `tests/openrouter.test.mjs`**: update `createReplyLogFixture()`, `describe('OpenRouterClient reply log')`, and `describe('OpenRouterClient request log')` to assert JSONL records in `replyLogDir`, plus new break-it tests for `sampling`, `attempt` (`1` -> `2` on retried 503), `durationMs`, `usage.costUsd`, `logContext` (including `undefined` fields), and invalid `logContext` (`TypeError`/`RangeError`).
- **Update `tests/zeta-plot-import.test.mjs`**: update `buildTestConfig` (`replyLogPath` -> `replyLogDir`) and line 1565 assertion to check `path.join(config.replyLogDir, 'general.jsonl')`.
- **Verification commands:** `node --test tests/log-file-rotator.test.mjs tests/server-log.test.mjs tests/reply-log.test.mjs tests/config.test.mjs tests/openrouter.test.mjs tests/zeta-plot-import.test.mjs` and full `node --test tests/*.test.mjs`.

---

## Task 2: Turn Engine Summary Records & Call-Site `logContext` Instrumentation

### Goal
Wire `runId`, `turnSeq`, `action`, `characterName`, and `campaignTitle` through every model call site in the codebase and emit coherent `type: "turn"` summary records from `TurnEngine` on committed, failed, and aborted turns.

### Files

1. **Modify `src/engine/TurnEngine.mjs`**
   - Import `randomUUID` from `'node:crypto'`, `ReplyLogAction`, and `ReplyLogTurnStatus`.
   - Accept optional `replyLog = null` in constructor (validated: `null` or plain object with `typeof replyLog.appendTurn === 'function'`).
   - In `#executePipeline`:
     - Immediately after `directorTurnInput` / `normalizedOocNudge` resolution (before model checks and `#throwIfAborted`):
       - Hoist `const lastPriorTurn = priorTurns.length > 0 ? priorTurns[priorTurns.length - 1] : null;`
       - Compute `runId = randomUUID()`, `action = existingUserTurn !== null ? ReplyLogAction.Regenerate : ReplyLogAction.Play`, `targetTurnSeq = existingUserTurn !== null ? existingUserTurn.seq + 1 : (lastPriorTurn !== null ? lastPriorTurn.seq : 0) + 2` (reuse `targetTurnSeq` at line 1133).
       - Build `turnLogContext = Object.freeze({ runId, turnSeq: targetTurnSeq, action, campaignTitle: campaign.title })`.
       - Initialize `loggedScene = null`, `loggedDirector = null`, `loggedTurnSeq = targetTurnSeq`, `pedantSummary`, `scribeSummary`, `turnWarnings = []`, `loggedPlayerInput = existingUserTurn !== null ? existingUserTurn.rawText : storedRawText`.
     - Wrap execution in `try / catch (turnError)`:
       - Pass `logContext: turnLogContext` to `Director.planTurn(...)` and `Narrator.narrate(...)`.
       - Populate `loggedScene` and `loggedDirector` (`intent: plan.narratorDirective ?? ''`, `situation: plan.situation ?? ''`, `missed: plan.directorMissed`, `responders: plan.responders.map((responder) => responder.name ?? responder.slug)`) once Director + clock finish.
       - Pass `logContext: Object.freeze({ ...turnLogContext, characterName: character.name })` to `CharacterBrain.reply(...)`.
       - Record every emitted warning message in `turnWarnings`.
       - Update `loggedTurnSeq = committed.assistantTurn.seq` after commit.
       - Pass `logContext: Object.freeze({ ...turnLogContext, turnSeq: committed.assistantTurn.seq })` to `this.#pedantService.checkTurn(...)` and `this.#scribeService.updateMemory(...)`, recording `pedantSummary` (`ran`, `findingsCount`, `error`) and `scribeSummary` (`ran`, `updated`, `operationsAdded`, `scenesAdded`, `refusedCount`, `error`).
       - Extract a reusable `#mapBeatsForLog(beats)` helper (used by both committed success path and `catch` failure path — 2 callers) mapping each beat to `{ speakerType: beat.speakerType, speakerName: beat.speakerName, text: beat.text, thoughts: beat.mindPacket?.thoughts ? beat.mindPacket.thoughts : null, next: beat.mindPacket?.next ?? null }`.
       - Before returning on success: call `this.#replyLog?.appendTurn(...)` with `status: ReplyLogTurnStatus.Committed`.
       - In `catch (turnError)`: compute `status = AbortError.is(turnError) || signal?.aborted === true ? ReplyLogTurnStatus.Aborted : ReplyLogTurnStatus.Failed`, call `this.#replyLog?.appendTurn(...)` with collected `loggedScene`, `loggedDirector`, `#mapBeatsForLog(assistantBeats)`, `pedantSummary`, `scribeSummary`, `turnWarnings`, and `errorMessage`, then rethrow `turnError`.

2. **Modify `src/server.mjs`**
   - Pass `replyLog: activeReplyLog` to `new TurnEngine({ ..., replyLog: activeReplyLog })`.

3. **Modify Engine & Stream Pass-Throughs:**
   - `src/engine/Director.mjs`: add optional `logContext = null` to `Director.planTurn` and pass `logContext` to `client.complete(...)`.
   - `src/engine/ReplyStream.mjs`: add optional `logContext = null` to `ReplyStream.run` and pass `logContext` to `client.stream(...)`.
   - `src/engine/Narrator.mjs`: add optional `logContext = null` to `Narrator.narrate` and pass `logContext` to `ReplyStream.run(...)`.
   - `src/engine/CharacterBrain.mjs`: add optional `logContext = null` to `CharacterBrain.reply` and pass `{ ...(logContext ?? {}), characterName: (typeof logContext?.characterName === 'string' && logContext.characterName.trim().length > 0) ? logContext.characterName : character.name }` (when `logContext` is null or plain object; let invalid non-plain-object pass through to `OpenRouterClient` validation) to `ReplyStream.run(...)`.

4. **Modify Scribe, Pedant, Muse, BrainRound, Generator & Zeta Structurer:**
   - `src/scribe/PedantService.mjs`: add optional `logContext = null` to `checkTurn(...)`; validate `logContext === null` or plain object (`TypeError` otherwise) and pass `{ ...logContext, action: logContext?.action ?? ReplyLogAction.PedantCheck }`.
   - `src/scribe/ScribeService.mjs`:
     - `updateMemory(...)`: add optional `logContext = null` (validated as `null` or plain object); primary call passes `{ ...logContext, action: logContext?.action ?? ReplyLogAction.ScribeUpdate }`; repair call passes `{ ...(logContext ?? {}), action: ReplyLogAction.ScribeRepair }`.
     - `tellPreview(...)`: pass `logContext: { action: ReplyLogAction.ScribeTell }`.
   - `src/scribe/MuseService.mjs`: pass `logContext: { action: ReplyLogAction.MuseSuggest }`.
   - `src/brain/BrainRoundService.mjs`:
     - Line 534 (`runRound`): pass `logContext: { runId: round.id, action: ReplyLogAction.BrainRound, characterName: name }`.
     - Lines 388, 428, 703–718 (`#summarise`): accept `roundId` parameter, pass `roundId: round.id` from both callers, and pass `logContext: { runId: roundId, action: ReplyLogAction.BrainSummary, characterName: name }`.
   - `src/generator/CampaignGeneratorService.mjs`: add `action` parameter to `#callModel(...)`, pass `logContext: { action }` to `this.#client.complete(...)`, and pass the exact `ReplyLogAction` from all 8 public generator methods.
   - `src/import/ZetaPlotStructurer.mjs`: pass `logContext: { action: ReplyLogAction.ZetaImport }`.

### Tests (Code First, Then Break-It Tests)

- **Extend `tests/reply-log.test.mjs`** (or add `tests/turn-engine-reply-log.test.mjs`):
  - Full `TurnEngine.runTurn()` (Ensemble with Director + Narrator + CharacterBrain + Pedant + Scribe) with real `OpenRouterClient` + `ReplyLog`: asserts every call (`director`, `composer`, `mind` with `characterName`, `pedant`, `scribe`) and the final `type: "turn"` record share the exact same `runId` and `turnSeq`, `director.intent` matches `plan.narratorDirective`, `beats` carries `thoughts`/`next` from `mindPacket`, and `pedant`/`scribe` counts match.
  - `TurnEngine.regenerateLastTurn()`: emits `action: "regenerate"` across calls and `type: "turn"` with a new `runId` and matching `turnSeq`.
  - Pre-Director failure (missing model) & mid-turn abort (`AbortController.abort()`): emits `type: "turn"` with `status: "failed"` / `"aborted"`, `scene: null` / `director: null` when pre-Director, populated `errorMessage`, and never swallows the thrown error.
  - Standalone `PedantService.checkTurn`, `ScribeService.tellPreview`, `MuseService.suggestDevelopment`, `BrainRoundService` (round + summary sharing `round.id`), `CampaignGeneratorService`, and `ZetaPlotStructurer` each log their exact `ReplyLogAction` (and `characterName` where applicable).
  - Invalid `replyLog` on `TurnEngine` constructor and invalid non-object `logContext` on `PedantService`/`ScribeService` throw `TypeError`.
- **Verification commands:** `node --test tests/reply-log.test.mjs tests/turn-engine*.test.mjs tests/scribe*.test.mjs tests/pedant*.test.mjs tests/brain-round*.test.mjs tests/campaign-generator*.test.mjs tests/zeta-plot-import.test.mjs` and full `node --test tests/*.test.mjs`.

---

## Task 3: Playtest CLI Reader (`ReplyLogReader` + `scripts/read-replies.mjs`), Docs & Ledger Sync

### Goal
Build the playtest-first CLI reader so campaigns can be listed, filtered, and read coherently turn-by-turn (or expanded to raw replies / exact prompts / Markdown / JSON), update `README.md` and `docs/MAJOR-TASKS-LEDGER.md`, and run a full verification sweep.

### Files

1. **Create `src/openrouter/ReplyLogReader.mjs`**
   - Class `ReplyLogReader` with frozen `Settings` (regexes, labels, separators, formatting constants).
   - `constructor({ logDir })` (validates non-empty string `logDir`).
   - `listCampaigns({ includeBackups = false } = {})`:
     - Discovers regular files matching `/^(.+\.jsonl)(?:\.(\d+))?$/` inside `logDir`.
     - Groups backup chains per base filename (descending backup number -> active file), parses JSONL skipping blank/corrupt lines (tracking `corruptLineCount`), groups all records by `campaignId ?? null`, merges renamed campaign files sharing a `campaignId`, returns sorted campaign summaries (most recent `lastTimestamp` first) plus `corruptLineCount`.
   - `resolveCampaign(query, { includeBackups = false } = {})`:
     - Resolves `'general'` -> `campaignId: null` (unless a literal `'general'` ID exists), exact `campaignId`, unique `campaignId` prefix / `shortId`, filename slug match, or case-insensitive `title` substring match.
     - Returns frozen `{ match, candidates, corruptLineCount }`.
   - `queryCampaign(campaignId, filters = {})`:
     - Accepts `campaignId: string | null` and filters `{ turn = null, last = null, stages = null, actions = null, character = null, errorsOnly = false, includeBackups = false }`.
     - Sorts merged records across multiple files chronologically by `timestamp` with stable read-order tiebreaker.
     - Groups records into timeline entries (`runId` groups + standalone calls).
     - Applies `--turn` (single `turnSeq`, `from-to` inclusive range, or `runId` prefix), `--actions`, call-level `--stages` / `--character` / `--errorsOnly` pruning (keeping entry if any call survives, or when `stages`/`character` unset if its `turn` matches), and `--last N`.
     - Returns frozen `{ campaign, entries, backupFileCount, corruptLineCount }`.
   - `static formatCampaignList(listResult, { markdown = false } = {})`: aligned plain table or Markdown table.
   - `static formatTimeline(queryResult, { markdown = false, includeRaw = false, includePrompts = false } = {})`:
     - Clean digest rendering for both `entry.turn !== null` (with null-guards for `turn.scene === null` and `turn.director === null`) and `entry.turn === null` (Brain Rounds, standalone calls).
     - Supports `--raw`, `--prompts`, `--md`, backup-files footer notice, and corrupt-line count footer notice.
   - `static parseArgs(argv)`: pure flag parser returning `{ help, dir, campaign, turn, last, stages, actions, character, errorsOnly, raw, prompts, markdown, json, includeBackups }` and throwing `RangeError` on unknown flags or invalid values (so CLI parsing is unit-tested cleanly).

2. **Create `scripts/read-replies.mjs`**
   - Thin CLI entrypoint (`#!/usr/bin/env node`):
     - Calls `ReplyLogReader.parseArgs(process.argv.slice(2))`.
     - Prints usage help on `--help` / `-h` and exits 0.
     - Resolves `logDir = parsed.dir !== null ? path.resolve(parsed.dir) : WorldsConfig.load().replyLogDir` (bypasses `WorldsConfig.load()` when `--dir` is provided).
     - No `--campaign` -> prints `formatCampaignList(...)` (or JSON with `--json`).
     - With `--campaign` -> calls `resolveCampaign(...)`; exits 1 with clear candidate list on missing/ambiguous match; else calls `queryCampaign(...)` and prints JSON (`--json`) or `formatTimeline(...)`.

3. **Modify `README.md` & `docs/MAJOR-TASKS-LEDGER.md`**
   - `README.md`: replace the flat `local/model-replies.log` paragraph with the per-campaign `local/reply-logs/` layout, rotation, switches, and `node scripts/read-replies.mjs` examples.
   - `docs/MAJOR-TASKS-LEDGER.md`: add the completed initiative row under **Completed Foundations** with spec/plan paths and summary.

### Tests (Code First, Then Break-It Tests)

- **Create `tests/reply-log-reader.test.mjs`**:
  - Lists multiple campaigns + `general`, merges renamed campaign files for one `campaignId`, sorts by `lastTimestamp` descending, reports `backupFileCount` and `totalBytes`.
  - `resolveCampaign`: exact ID, shortId prefix, `general`, slug, title substring, no-match (`match: null, candidates: []`), and ambiguous prefix (`match: null, candidates.length === 2`).
  - `queryCampaign` filters: `--turn 14`, `--turn 10-14`, `--turn <runIdPrefix>`, `--last 2`, `--stage director,mind`, `--action regenerate`, `--character mirra`, `--errors` (captures failed status, `finishReason: 'length'`, `attempt > 1`, truncated turns, warnings, pedant/scribe errors), combined `--stage` + `--errors` call pruning.
  - Backup ordering: `.jsonl.2` -> `.jsonl.1` -> `.jsonl` chronological order with `includeBackups: true`, excluded with footer notice when `false`.
  - Corrupt JSONL lines skipped safely with `corruptLineCount` reported.
  - Formatters: plain digest, `--raw`, `--prompts`, `--md`, `--json`, plus `turn === null` (Brain Round / standalone) and `scene === null` / `director === null` (pre-Director failed/aborted turn).
  - CLI `parseArgs` validation (bad flags, invalid `--last 0`, invalid `--stage`, `--dir` bypasses `.env`) + end-to-end `execFileSync(process.execPath, ['scripts/read-replies.mjs', '--dir', tempDir, ...])` smoke test proving real CLI output and exit codes (`0` on success, `1` on ambiguous/missing campaign).
- **Verification commands:** `node --test tests/reply-log-reader.test.mjs` and full `node --test tests/*.test.mjs`.
