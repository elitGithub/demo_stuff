# Per-Campaign Structured Playtest Reply Log & CLI Reader Design Spec

Date: 2026-12-08
Scope: `universe/worlds`
Status: Approved by operator (2026-12-08)

## Goals

Replace the flat, unrotated `local/model-replies.log` with a coherent, per-campaign rotating JSONL log (`local/reply-logs/`) and a playtest-first CLI reader (`scripts/read-replies.mjs`) so playtesting sessions can be inspected cleanly per campaign and per turn without wading through tens of thousands of repeated prompt lines:

1. **Per-campaign isolated rotating JSONL files:** Write each campaign to `local/reply-logs/<slug>-<shortId>.jsonl` (and campaign-less calls to `local/reply-logs/general.jsonl`), rotating each file independently at 10 MB with 2 backups (`.jsonl.1`, `.jsonl.2`) via a shared `LogFileRotator` helper reused by both `ServerLog` and `ReplyLog`.
2. **Coherent turn correlation & rich call telemetry:** Every `type: "call"` record carries full `campaignId`, `campaignTitle`, `runId`, `turnSeq`, `stage`, `action`, `characterName`, `model`, sent `sampling` parameters (`temperature`, `minP`, `frequencyPenalty`, `presencePenalty`, `reasoning`, `maxTokens`), `status`, `finishReason`, `attempt`, `durationMs`, `usage` (`promptTokens`, `completionTokens`, `costUsd`), `reply`, `errorMessage`, and `requestMessages` (gated by `WORLDS_LOG_REQUESTS`).
3. **Turn-level playtest summaries:** Every `TurnEngine` execution (`runTurn` and `regenerateLastTurn`) emits one compact `type: "turn"` record (on commit, failure, or abort) capturing `playerInput`, `oocNudge`, `mode`, `scene`, `director` summary, rendered `beats` (with CharacterBrain `thoughts`/`next`), `truncated`, `pedant` outcome, `scribe` outcome, `warnings`, and `errorMessage`.
4. **Playtest-first CLI reader:** `scripts/read-replies.mjs` backed by a testable `ReplyLogReader` class lists campaigns, pulls a single campaign's timeline by ID/prefix/slug/title, renders a clean turn-by-turn digest (or Markdown via `--md`, or JSON via `--json`), and drills down on demand with `--turn`, `--last`, `--stage`, `--action`, `--character`, `--errors`, `--raw`, `--prompts`, and `--all-backups`.
5. **Secret-safe & non-fatal:** Preserve API-key redaction in `OpenRouterClient`, apply defense-in-depth `Bearer`/`sk-or-` redaction in `ReplyLog`, reject symlinks on log targets, and never crash a live turn or HTTP request if reply-log disk I/O fails.

## Anti-Goals (A Build That Does Any of These Fails)

- Writing to the old flat `local/model-replies.log` alongside `local/reply-logs/`.
- Allowing a `ReplyLog` I/O or rotation error to throw out of `OpenRouterClient` or `TurnEngine` and abort a live playtest turn.
- Allowing path traversal via `campaignId` or `campaignTitle` into filenames outside `replyLogDir`.
- Splitting a renamed campaign into fragmented results when querying via `scripts/read-replies.mjs` (records must remain queryable as one campaign by `campaignId`).
- Leaking raw `OPENROUTER_API_KEY` or `Bearer` credentials into `requestMessages`, `reply`, `errorMessage`, or `turn` records.
- Adding UI endpoints or touching `public/` frontend files (deferred until the post-engine UI overhaul).
- Breaking existing `OpenRouterClient`, `TurnEngine`, `Director`, `Narrator`, `CharacterBrain`, `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, `CampaignGeneratorService`, or `ServerLog` callers that omit optional `logContext` / `replyLog` arguments.

## Locked Brainstorm Decisions (2026-12-08)

| Fork | Question | Decision |
|---|---|---|
| F1 | Log format & inspection workflow | **Option A:** Rotating JSONL + CLI reader script (`scripts/read-replies.mjs`) with explicit campaign identifier on every record so messages can be pulled per campaign. |
| F2 | File layout & rotation | **Option A:** Per-campaign JSONL files under `local/reply-logs/<slug>-<shortId>.jsonl` (plus `general.jsonl` for campaign-less calls), each rotating independently at 10 MB with 2 backups (`.1`, `.2`). |
| F3 | Record contents | **Option A:** Enriched model-call records (`type: "call"`) + lightweight turn summary records (`type: "turn"`) in the same campaign JSONL. |
| F4 | Inspection surface & legacy log | **Option A:** Replace `local/model-replies.log` with `local/reply-logs/` (reusing `WORLDS_LOG_REPLIES` and `WORLDS_LOG_REQUESTS`) + CLI reader only (`scripts/read-replies.mjs`). |

---

## Component Design

### 1. Shared Rotation Helper (`src/logging/LogFileRotator.mjs`)

Extract the symlink-safe, regular-file-guarded size rotation currently embedded in `ServerLog.write()` (`src/logging/ServerLog.mjs:258-301`) into a frozen utility class `LogFileRotator` reused by both `ServerLog` and `ReplyLog`:

- Static `Settings`:
  - `DefaultFileMode: 0o600`
  - `DefaultDirMode: 0o700`
  - `Encoding: 'utf8'`
  - `Dot: '.'`
  - `Zero: 0`
  - `One: 1`
  - `EnoentCode: 'ENOENT'`
  - `SymlinkErrorMessage: 'Refusing to write log through a symbolic link.'`
- Static method `appendWithRotation({ filePath, content, maxBytes, maxBackups, fileMode = 0o600, dirMode = 0o700 })`:
  1. Validates `filePath` (non-empty string), `content` (string), `maxBytes` (positive safe integer), `maxBackups` (non-negative safe integer).
  2. `fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: dirMode })`.
  3. `fs.lstatSync(filePath)` (ignoring `ENOENT`):
     - If `stats.isSymbolicLink()`, throw `Error(SymlinkErrorMessage)`.
     - If `stats.isFile() && stats.size > 0 && stats.size + Buffer.byteLength(content, 'utf8') > maxBytes`:
       - If `maxBackups === 0`: `fs.rmSync(filePath, { force: true })`.
       - Else: remove `${filePath}.${maxBackups}` (`force: true`), shift `${filePath}.${index}` -> `${filePath}.${index + 1}` from `maxBackups - 1` down to `1` when `fs.existsSync(source)`, and rename `filePath` -> `${filePath}.1`.
  4. `fs.appendFileSync(filePath, content, { encoding: 'utf8', mode: fileMode })`.
- Refactor `ServerLog.write()` to delegate disk write + rotation to `LogFileRotator.appendWithRotation(...)`, preserving exact existing behavior and all `tests/server-log.test.mjs` assertions.

### 2. New Frozen Enums

One declaration per file, TitleCase cases, `AllValues`, `label(value)` throwing `RangeError`:

#### `src/openrouter/ReplyLogRecordType.mjs`
- `Call: 'call'` -> `'Call'`
- `Turn: 'turn'` -> `'Turn'`

#### `src/openrouter/ReplyLogAction.mjs`
- `Play: 'play'` -> `'Play'`
- `Regenerate: 'regenerate'` -> `'Regenerate'`
- `ScribeUpdate: 'scribe_update'` -> `'Scribe Update'`
- `ScribeRepair: 'scribe_repair'` -> `'Scribe Repair'`
- `ScribeTell: 'scribe_tell'` -> `'Scribe Tell'`
- `PedantCheck: 'pedant_check'` -> `'Pedant Check'`
- `MuseSuggest: 'muse_suggest'` -> `'Muse Suggest'`
- `BrainRound: 'brain_round'` -> `'Brain Round'`
- `BrainSummary: 'brain_summary'` -> `'Brain Summary'`
- `GenerateScenario: 'generate_scenario'` -> `'Generate Scenario'`
- `GeneratePlayer: 'generate_player'` -> `'Generate Player'`
- `GenerateCharacter: 'generate_character'` -> `'Generate Character'`
- `RegenerateCharacterField: 'regenerate_character_field'` -> `'Regenerate Character Field'`
- `GenerateEncounterConfig: 'generate_encounter_config'` -> `'Generate Encounter Config'`
- `GenerateGlossary: 'generate_glossary'` -> `'Generate Glossary'`
- `GenerateOpening: 'generate_opening'` -> `'Generate Opening'`
- `GenerateEncounterNpcs: 'generate_encounter_npcs'` -> `'Generate Encounter NPCs'`
- `ZetaImport: 'zeta_import'` -> `'Zeta Import'`

#### `src/openrouter/ReplyLogTurnStatus.mjs`
- `Committed: 'committed'` -> `'Committed'`
- `Failed: 'failed'` -> `'Failed'`
- `Aborted: 'aborted'` -> `'Aborted'`

### 3. Per-Campaign Rotating JSONL Logger (`src/openrouter/ReplyLog.mjs`)

Replaces the old flat-text `ReplyLog`.

#### Constructor
```js
new ReplyLog({
  logDir,
  maxBytes = 10 * 1024 * 1024,
  maxBackups = 2,
  campaignTitleResolver = null,
  clock = () => new Date(),
  stderr = process.stderr,
})
```
- Also supports backward-friendly validation: throws `TypeError` / `RangeError` if `options` is not a plain object, `logDir` is not a non-empty string, `maxBytes` is not a positive safe integer, `maxBackups` is not a non-negative safe integer, `campaignTitleResolver` is neither `null` nor a function, `clock` is not a function, or `stderr` does not provide `write()`.
- Stores an internal `#resolvedPaths = new Map()` (`campaignId -> filePath`) so each campaign resolves to one stable file path within the process lifetime.

#### Filename Resolution (`#resolveFilePath(campaignId, campaignTitle)`)
- Always verify `this.#logDir` is not a symbolic link via `fs.lstatSync(this.#logDir)` (ignoring `ENOENT`); if `stats.isSymbolicLink()`, throw `Error(LogFileRotator.Settings.SymlinkErrorMessage)`.
- When `campaignId === null`: returns `path.join(this.#logDir, 'general.jsonl')`.
- When `campaignId` is a non-empty string:
  1. Check `#resolvedPaths.get(campaignId)`; if present, return it.
  2. Compute `shortId`: lowercase `campaignId.replace(/[^a-z0-9]/gi, '').slice(0, 8)`. If empty, compute an 8-hex-char SHA-256 prefix of `campaignId` (`crypto.createHash('sha256').update(campaignId).digest('hex').slice(0, 8)`) so non-ASCII or symbol-only IDs remain distinct and path-safe.
  3. Compute `slug`: lowercase `(campaignTitle ?? '').normalize('NFKD').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40)`, and `prefix = slug.length > 0 ? slug : 'campaign'`.
  4. If `this.#logDir` already exists, scan regular non-symlink files matching `new RegExp(\`-\${shortId}(?:-[0-9a-f]{8})?\\.jsonl$\`)` (using `fs.lstatSync` per entry): read the first valid JSON line of each candidate.
     - If any candidate has `firstRecord.campaignId === campaignId`, reuse that exact file path (prevents splitting a renamed or hash-disambiguated campaign across restarts).
     - Track whether any candidate already claims `-${shortId}.jsonl` for a **different** `campaignId` (`hasShortIdCollision`).
  5. If no existing file matched `campaignId`:
     - If `hasShortIdCollision` is true, compute `hash8 = crypto.createHash('sha256').update(campaignId).digest('hex').slice(0, 8)` and use `${prefix}-${shortId}-${hash8}.jsonl`.
     - Else use `${prefix}-${shortId}.jsonl`.
  6. Cache in `#resolvedPaths` and return `path.join(this.#logDir, filename)`.

#### Campaign Title Resolution
- If the caller passes a non-empty trimmed `campaignTitle`, use it.
- Else if `campaignId !== null` and `this.#campaignTitleResolver !== null`, invoke `this.#campaignTitleResolver(campaignId)` inside `try/catch`; if it returns a non-empty string, use its trimmed value; otherwise `null`.

#### Secret Defense-in-Depth Redaction
- Before serializing any JSONL line, recursively redact strings for `BearerPattern` (`/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi` -> `'Bearer [REDACTED]'`) and `OpenRouterKeyPattern` (`/\bsk-or-[A-Za-z0-9_-]{8,}\b/g` -> `'[REDACTED]'`).
- Note: `OpenRouterClient` still explicitly redacts the exact active `prepared.apiKey` (covering non-`sk-or-` test keys) before calling `replyLog.append(...)`.

#### Non-Fatal Write Contract
- Both `append(record)` and `appendTurn(record)` wrap title resolution, `#resolveFilePath(...)` (including symlink check and directory scan), serialization, and `LogFileRotator.appendWithRotation(...)` inside `try/catch`.
- If disk I/O fails (e.g., `EACCES`, `EISDIR`, `ENOTDIR`, symlink `logDir` or symlink target file), write one redacted single-line warning to `this.#stderr` (`[reply.log] Failed to write reply log: <message>\n`) inside its own `try/catch` and do **not** rethrow, so a logging error never breaks a playtest turn.

#### Method Contracts & Record Schemas (Schema Version `v: 1`)

##### `append(record)` -> `type: "call"`
Input parameter contract:
```js
{
  stage,                   // string (SpendStage)
  campaignId = null,       // string | null
  campaignTitle = null,    // string | null (falls back to campaignTitleResolver)
  runId = null,            // string | null
  turnSeq = null,          // integer | null
  action = null,           // string | null (ReplyLogAction)
  characterName = null,    // string | null
  model,                   // string
  sampling = null,         // { temperature, minP, frequencyPenalty, presencePenalty, reasoning, maxTokens } | null
  status,                  // string (ReplyStatus)
  finishReason = null,     // string | null
  attempt = null,          // integer | null
  durationMs = null,       // integer | null
  usage = null,            // { promptTokens, completionTokens, costUsd } | null
  reply = '',              // string
  errorMessage = null,     // string | null
  requestMessages = null,  // readonly { role, content }[] | null
}
```
`ReplyLog` injects `v: 1`, `type: ReplyLogRecordType.Call`, and `timestamp` (from `this.#clock().toISOString()` with safe `new Date().toISOString()` fallback) and writes one compact JSON line (`JSON.stringify(entry) + '\n'`):
```json
{
  "v": 1,
  "type": "call",
  "timestamp": "<ISO-8601>",
  "campaignId": "<string | null>",
  "campaignTitle": "<string | null>",
  "runId": "<string | null>",
  "turnSeq": "<integer | null>",
  "stage": "<SpendStage>",
  "action": "<ReplyLogAction | null>",
  "characterName": "<string | null>",
  "model": "<string>",
  "sampling": {
    "temperature": "<number | null>",
    "minP": "<number | null>",
    "frequencyPenalty": "<number | null>",
    "presencePenalty": "<number | null>",
    "reasoning": "<string | null>",
    "maxTokens": "<integer | null>"
  },
  "status": "<ReplyStatus>",
  "finishReason": "<string | null>",
  "attempt": "<integer | null>",
  "durationMs": "<integer | null>",
  "usage": {
    "promptTokens": 0,
    "completionTokens": 0,
    "costUsd": null
  },
  "reply": "<string>",
  "errorMessage": "<string | null>",
  "requestMessages": [
    { "role": "system", "content": "..." }
  ]
}
```
- `usage` is `null` when unavailable (e.g., HTTP error bodies or streams without usage frames), matching existing `OpenRouterClient` semantics.
- `sampling` is `null` only if omitted by a direct unit caller; `OpenRouterClient` always passes the 6-key `sampling` object with `null` for unset parameters.
- `requestMessages` is `null` when `logRequests` is `false` (or omitted).

##### `appendTurn(record)` -> `type: "turn"`
Input parameter contract:
```js
{
  campaignId,              // string
  campaignTitle = null,    // string | null (falls back to campaignTitleResolver)
  runId,                   // string
  turnSeq,                 // integer | null
  userTurnId = null,       // string | null
  assistantTurnId = null,  // string | null
  action,                  // string (ReplyLogAction.Play | ReplyLogAction.Regenerate)
  status,                  // string (ReplyLogTurnStatus)
  mode,                    // string (TurnMode)
  playerInput = '',        // string
  oocNudge = null,         // string | null
  scene = null,            // { number, changed, type, location, day, timeLabel, style } | null
  director = null,         // { missed, intent, situation, responders } | null
  beats = [],              // readonly { speakerType, speakerName, text, thoughts, next }[]
  truncated = false,       // boolean
  pedant = { ran: false, findingsCount: 0, error: null },
  scribe = { ran: false, updated: false, operationsAdded: 0, scenesAdded: 0, refusedCount: 0, error: null },
  warnings = [],           // readonly string[]
  errorMessage = null,     // string | null
}
```
`ReplyLog` injects `v: 1`, `type: ReplyLogRecordType.Turn`, and `timestamp` (via `this.#clock()`) and writes one compact JSON line (`JSON.stringify(entry) + '\n'`):
```json
{
  "v": 1,
  "type": "turn",
  "timestamp": "<ISO-8601>",
  "campaignId": "<string>",
  "campaignTitle": "<string | null>",
  "runId": "<string>",
  "turnSeq": 14,
  "userTurnId": "<string | null>",
  "assistantTurnId": "<string | null>",
  "action": "play",
  "status": "committed",
  "mode": "normal",
  "playerInput": "<string>",
  "oocNudge": "<string | null>",
  "scene": {
    "number": 2,
    "changed": false,
    "type": "public",
    "location": "Slaver's Hall",
    "day": 1,
    "timeLabel": "afternoon",
    "style": "tension"
  },
  "director": {
    "missed": false,
    "intent": "<string>",
    "situation": "<string>",
    "responders": ["Mirra"]
  },
  "beats": [
    {
      "speakerType": "character",
      "speakerName": "Mirra",
      "text": "...",
      "thoughts": "...",
      "next": null
    }
  ],
  "truncated": false,
  "pedant": {
    "ran": false,
    "findingsCount": 0,
    "error": null
  },
  "scribe": {
    "ran": false,
    "updated": false,
    "operationsAdded": 0,
    "scenesAdded": 0,
    "refusedCount": 0,
    "error": null
  },
  "warnings": [],
  "errorMessage": null
}
```
- On failure or abort before Director/commit, `userTurnId`, `assistantTurnId`, `scene`, and `director` are `null` (or populated with whatever completed before the error), `beats` holds any beats produced before failure, `status` is `'failed'` or `'aborted'`, and `errorMessage` carries the error message.

### 4. `OpenRouterClient` Instrumentation (`src/openrouter/OpenRouterClient.mjs`)

- Accept optional `logContext = null` in `complete(requestOptions)` and `stream(requestOptions)`:
  ```js
  logContext?: {
    runId?: string | null,
    turnSeq?: number | null,
    action?: string | null,
    characterName?: string | null,
    campaignTitle?: string | null,
  } | null
  ```
- Validate `logContext` in `#prepareRequest`:
  - `null` or `undefined` -> normalized to all-`null` fields.
  - Non-plain-object (primitives, arrays) -> `TypeError`.
  - For every individual field inside `logContext`, both `null` and `undefined` are treated as unset (`null`).
  - `action` (when not `null`/`undefined`): must be a string (`TypeError`) validated via `ReplyLogAction.label(action)` (`RangeError` on unknown action).
  - `turnSeq` (when not `null`/`undefined`): must be a positive safe integer (`RangeError` otherwise).
  - `runId`, `characterName`, `campaignTitle` (when not `null`/`undefined`): must be strings (`TypeError` otherwise); trimmed (empty string normalized to `null`).
- Build `prepared.sampling` once in `#prepareRequest` from the validated request values:
  ```js
  sampling: Object.freeze({
    temperature: temperature ?? null,
    minP: minP ?? null,
    frequencyPenalty: frequencyPenalty ?? null,
    presencePenalty: presencePenalty ?? null,
    reasoning: reasoning === undefined || reasoning === null || reasoning === ReasoningEffort.Default
      ? null
      : reasoning,
    maxTokens: maxTokens ?? null,
  })
  ```
- Capture `attempt` and `durationMs` inside both `complete()` and `stream()` retry callbacks:
  - Change `RetryPolicy.runWithRetry(async () => { ... })` to `RetryPolicy.runWithRetry(async (attempt) => { const attemptStartedAt = Date.now(); ... })`.
  - Pass `attempt` and `durationMs: Math.max(0, Date.now() - attemptStartedAt)` to every `#logReply(...)` and `#logBody(...)` call (all 11 existing log call sites).
- Include `costUsd` in `usage` passed to `replyLog.append(...)` (`usage` already holds `{ promptTokens, completionTokens, costUsd }` from `#extractUsage`).
- In `#logReply(...)`, forward `runId`, `turnSeq`, `action`, `characterName`, `campaignTitle`, `sampling`, `attempt`, `durationMs`, `usage`, `reply: text`, `errorMessage`, `requestMessages`.

### 5. Call-Site Metadata & Turn Summary Wiring

#### Turn Execution Pipeline
1. `TurnEngine` (`src/engine/TurnEngine.mjs`):
   - Accept optional `replyLog = null` in constructor (validated as `null` or providing `appendTurn()`).
   - In `#executePipeline(...)`:
     - Immediately after `directorTurnInput` / `normalizedOocNudge` resolution (before model-config checks, `#throwIfAborted`, and entering the `try` block):
       - Hoist `const lastPriorTurn = priorTurns.length > 0 ? priorTurns[priorTurns.length - 1] : null;`
       - Generate `const runId = randomUUID();`
       - Compute `const action = existingUserTurn !== null ? ReplyLogAction.Regenerate : ReplyLogAction.Play;`
       - Compute `const targetTurnSeq = existingUserTurn !== null ? existingUserTurn.seq + 1 : (lastPriorTurn !== null ? lastPriorTurn.seq : 0) + 2;` (reused later at line 1133 instead of recomputing).
       - Create base `turnLogContext = Object.freeze({ runId, turnSeq: targetTurnSeq, action, campaignTitle: campaign.title })`.
       - Initialize tracking state before the `try` block: `let loggedScene = null;`, `let loggedDirector = null;`, `let loggedBeats = [];`, `let loggedTruncated = false;`, `let committedUserTurnId = null;`, `let committedAssistantTurnId = null;`, `let loggedTurnSeq = targetTurnSeq;`, `const pedantSummary = { ran: false, findingsCount: 0, error: null };`, `const scribeSummary = { ran: false, updated: false, operationsAdded: 0, scenesAdded: 0, refusedCount: 0, error: null };`, `const turnWarnings = [];`.
     - Pass `logContext: turnLogContext` to:
       - `Director.planTurn(...)`
       - `Narrator.narrate(...)`
       - `CharacterBrain.reply(...)` with `{ ...turnLogContext, characterName: character.name }`
       - `this.#pedantService.checkTurn(...)` with `{ ...turnLogContext, turnSeq: committed.assistantTurn.seq }`
       - `this.#scribeService.updateMemory(...)` with `{ ...turnLogContext, turnSeq: committed.assistantTurn.seq }`
     - Once Director/clock finishes, populate `loggedScene` (`{ number: nextState.sceneNumber, changed: plan.sceneChanged, type: nextState.sceneType, location: nextState.location, day: nextState.day, timeLabel: nextState.timeLabel, style: nextState.style }`) and `loggedDirector` (`{ missed: plan.directorMissed, intent: plan.narratorDirective ?? '', situation: plan.situation ?? '', responders: plan.responders.map((responder) => responder.name ?? responder.slug) }`).
     - Map any beats (either pre-commit `assistantBeats` or committed `committed.assistantTurn.beats`) via one shared helper:
       `{ speakerType: beat.speakerType, speakerName: beat.speakerName, text: beat.text, thoughts: beat.mindPacket?.thoughts ? beat.mindPacket.thoughts : null, next: beat.mindPacket?.next ?? null }`.
     - Collect every emitted `Event.Warning` message into `turnWarnings`.
     - After Pedant and Scribe finish (just before returning), if `this.#replyLog !== null`, call `this.#replyLog.appendTurn(...)` with `status: ReplyLogTurnStatus.Committed`, `userTurnId: committed.userTurn.id`, `assistantTurnId: committed.assistantTurn.id`, `turnSeq: committed.assistantTurn.seq`, `playerInput: existingUserTurn !== null ? existingUserTurn.rawText : storedRawText`, `oocNudge: normalizedOocNudge`, `mode: effectiveMode`, `scene: loggedScene`, `director: loggedDirector`, `beats: loggedBeats`, `truncated: anyTruncated`, `pedant: pedantSummary`, `scribe: scribeSummary`, `warnings: turnWarnings`, `errorMessage: null`.
     - In `catch (turnError)`: if `this.#replyLog !== null`, determine `const failureStatus = AbortError.is(turnError) || signal?.aborted === true ? ReplyLogTurnStatus.Aborted : ReplyLogTurnStatus.Failed;`, capture `beats` from `assistantBeats` collected so far, and call `this.#replyLog.appendTurn(...)` with `status: failureStatus` and `errorMessage: turnError instanceof Error ? turnError.message : String(turnError)`, then rethrow `turnError`.
2. `Director.planTurn` (`src/engine/Director.mjs`):
   - Accept optional `logContext = null` and forward to `client.complete({ ..., logContext })`.
3. `ReplyStream.run` (`src/engine/ReplyStream.mjs`):
   - Accept optional `logContext = null` and forward to `client.stream({ ..., logContext })`.
4. `Narrator.narrate` (`src/engine/Narrator.mjs`):
   - Accept optional `logContext = null` and forward to `ReplyStream.run({ ..., logContext })`.
5. `CharacterBrain.reply` (`src/engine/CharacterBrain.mjs`):
   - Accept optional `logContext = null` and forward to `ReplyStream.run({ ..., logContext })` (if `logContext` is a plain object without a non-empty `characterName`, or null, pass `{ ...(logContext ?? {}), characterName: character.name }`).
6. `PedantService.checkTurn` (`src/scribe/PedantService.mjs`):
   - Accept optional `logContext = null`; validate `logContext` is `null` or a plain object (`TypeError` otherwise) and pass `{ ...logContext, action: logContext?.action ?? ReplyLogAction.PedantCheck }` so caller `runId`/`turnSeq`/`action`/`campaignTitle` from `TurnEngine` are preserved while standalone calls default to `ReplyLogAction.PedantCheck` (and explicit `action: null` cannot clobber the default).
7. `ScribeService.updateMemory` and `ScribeService.tellPreview` (`src/scribe/ScribeService.mjs`):
   - `updateMemory`: accept optional `logContext = null` (validated as `null` or plain object); primary call passes `{ ...logContext, action: logContext?.action ?? ReplyLogAction.ScribeUpdate }`; repair retry call passes `{ ...(logContext ?? {}), action: ReplyLogAction.ScribeRepair }` (preserving `runId`/`turnSeq`/`campaignTitle` while distinguishing repair retries).
   - `tellPreview` (`src/scribe/ScribeService.mjs:1019-1078`): pass `logContext: { action: ReplyLogAction.ScribeTell }`.
8. `MuseService.suggestDevelopment` (`src/scribe/MuseService.mjs`):
   - Pass `logContext: { action: ReplyLogAction.MuseSuggest }`.
9. `BrainRoundService` (`src/brain/BrainRoundService.mjs`):
   - Round call (`line 534`): pass `logContext: { runId: round.id, action: ReplyLogAction.BrainRound, characterName: name }`.
   - `#summarise` (`lines 388, 428, 703-718`): add `roundId` to `#summarise({ planned, campaignId, roundId, name, turns, signal })`, pass `roundId: round.id` from both call sites (`388` and `428`), and pass `logContext: { runId: roundId, action: ReplyLogAction.BrainSummary, characterName: name }` to `this.#client.complete(...)`.
10. `CampaignGeneratorService` (`src/generator/CampaignGeneratorService.mjs`):
    - Add `action` parameter to `#callModel(...)` and pass explicit `ReplyLogAction` from all 8 public methods (`GenerateScenario`, `GeneratePlayer`, `GenerateCharacter`, `RegenerateCharacterField`, `GenerateEncounterConfig`, `GenerateGlossary`, `GenerateOpening`, `GenerateEncounterNpcs`).
11. `ZetaPlotStructurer` (`src/import/ZetaPlotStructurer.mjs`):
    - Pass `logContext: { action: ReplyLogAction.ZetaImport }`.

### 6. Config, Server & Importer Wiring

#### `src/config.mjs`
- Replace `replyLogPath: path.join(localDir, 'model-replies.log')` with `replyLogDir: path.join(localDir, 'reply-logs')`.
- Update `WorldsConfig.load()` `@returns` JSDoc accordingly.
- Keep `WORLDS_LOG_REPLIES` and `WORLDS_LOG_REQUESTS` switches unchanged (both default on).

#### `src/server.mjs`
- Construct one shared `replyLog` instance when `resolvedConfig.logReplies` is `true`:
  ```js
  const activeReplyLog = resolvedConfig.logReplies
    ? new ReplyLog({
        logDir: resolvedConfig.replyLogDir,
        campaignTitleResolver: (campaignId) => activeStore.getCampaign(campaignId)?.title ?? null,
      })
    : null;
  ```
- Pass `replyLog: activeReplyLog` to both `new OpenRouterClient(...)` and `new TurnEngine(...)`.
- Also allow injecting `replyLog` via `WorldsServer.create({ ..., replyLog })`? Only if needed for tests; `WorldsServer.create` already creates `activeReplyLog` from `resolvedConfig.logReplies` and `resolvedConfig.replyLogDir`, which tests control via `config`.

#### `src/import/ZetaPlotImporter.mjs`
- Update line 496 from `new ReplyLog(resolvedConfig.replyLogPath)` to `new ReplyLog({ logDir: resolvedConfig.replyLogDir })`.

#### `README.md`
- Update the reply-log paragraph (line 49) to document `local/reply-logs/<slug>-<shortId>.jsonl`, `general.jsonl`, 10 MB x 2 automatic rotation, `WORLDS_LOG_REPLIES` / `WORLDS_LOG_REQUESTS`, and `node scripts/read-replies.mjs` usage examples.

### 7. Playtest CLI Reader (`src/openrouter/ReplyLogReader.mjs` + `scripts/read-replies.mjs`)

#### Core Module (`src/openrouter/ReplyLogReader.mjs`)
Frozen/instantiable helper with clean separation between file discovery, parsing, filtering, grouping, and formatting:
- **File discovery:**
  - Scans `logDir` for regular files matching `/^(.+\.jsonl)(?:\.(\d+))?$/` (active `.jsonl` files and numbered rotated backups `.jsonl.1`, `.jsonl.2`, ...).
  - Groups rotated chains per base filename, ordering oldest backup first -> newest active file last (descending numeric backup suffix, then active file), and when merging records across multiple base files for the same `campaignId`, sorts merged records chronologically by `timestamp` (with stable read-order tiebreaker).
  - Parses JSONL line-by-line, skipping blank lines and counting malformed/corrupt lines without crashing (surfaced as a footer warning if > 0).
- **Campaign indexing (`listCampaigns({ includeBackups = false })`):**
  - Groups all valid records across all discovered files by `campaignId ?? null` (representing `null` as `'general'` in CLI display/lookup, so a campaign renamed across files still merges cleanly into one campaign entry!).
  - Computes per campaign: `campaignId` (`string | null`), `shortId` (`'general'` for `null`, else 8-char ID prefix), `title` (latest non-null `campaignTitle`, or `'General (no campaign)'` for `null`), `turnsCount`, `callsCount`, `errorsCount`, `totalCostUsd`, `firstTimestamp`, `lastTimestamp`, `activeFiles`, `backupFileCount`, `totalBytes`.
  - Sorted by `lastTimestamp` descending (most recently played campaign first).
- **Campaign lookup (`resolveCampaign(query, { includeBackups = false })`):**
  - Exact match on `'general'` (resolves to `campaignId: null` unless a literal `'general'` campaign exists), exact `campaignId`, `campaignId` prefix / `shortId`, filename slug match, or case-insensitive substring match on `title`.
  - Returns `{ match, candidates }`: exact/unique match succeeds; ambiguous match returns `candidates` so the CLI prints them clearly and exits with code 1.
- **Record grouping & filtering (`queryCampaign(campaignId, filters)`):**
  - Accepts `campaignId: string | null` (with `null` querying campaign-less `general` records).
  - Filters: `turn` (`"14"` exact `turnSeq`, `"10-14"` inclusive `turnSeq` range, or `runId` prefix), `last` (positive integer: last N timeline entries), `stages` (set of `SpendStage` values), `actions` (set of `ReplyLogAction` values), `character` (case-insensitive substring on `characterName`), `errorsOnly` (matches calls where `status !== 'ok' || finishReason === 'length' || (attempt !== null && attempt > 1) || errorMessage !== null`, and turns where `status !== 'committed' || truncated || warnings.length > 0 || pedant.error !== null || scribe.error !== null`), `includeBackups` (`boolean`, default `false`).
  - Groups records chronologically into **entries**:
    - **Run group** (keyed by `runId`, ordered by earliest timestamp): holds the `turn` summary record (when present) plus all `call` records sharing that `runId` in chronological order (covers turns, regenerates, and Brain Rounds).
    - **Standalone call** (`runId === null`): single entry with `turn: null` and `calls: [call]`.
  - Filter combination semantics:
    - When call-level filters (`stages`, `character`, `errorsOnly`) are active, prune non-matching calls inside each entry; keep an entry if at least one call survives OR (when `stages`/`character` are not set) its `turn` record matches `errorsOnly`/`actions`/`turn`.
    - Apply `--last N` after all other filters.
- **Formatters:**
  - `formatCampaignList(campaigns, { markdown = false })`: clean aligned table (or Markdown table) showing short ID, campaign title, turns, calls, errors, cost, size, and last activity.
  - `formatTimeline(result, { markdown = false, includeRaw = false, includePrompts = false })`:
    - Default **digest** view (coherence-first):
      - **When `entry.turn !== null`:**
        - Turn header: `Turn #<seq> [action] | <timestamp> | <scene summary or "Scene: unavailable"> | <status>` (with null-safe rendering when `turn.scene === null`, e.g., pre-Director failure/abort).
        - Player input (and `OOC:` line if present).
        - Director line (omitted or marked `Director: not reached` when `turn.director === null`): intent, situation, responders (or `[DIRECTOR MISSED]` warning).
        - Rendered beats: `Narrator:` / `Mirra:` prose (+ indented `[thoughts]` when present on character beats).
        - Compact call telemetry list: `stage(character) | model | temp/minP/fp/pp/reasoning | prompt/comp tokens | durationMs | cost | status/finish | attempt`.
        - Post-turn hooks: Scribe (`+N ops, M scenes, K refused`, or error) / Pedant (`N findings`, or error) / warnings / turn `errorMessage`.
      - **When `entry.turn === null`** (Brain Rounds, Muse, Scribe Tell, Generators, Zeta Import, or orphaned calls):
        - Header: `<Action label or stage> [run <shortRunId> if present] | <timestamp> | <N call(s)>`.
        - Compact call telemetry list (+ brief reply preview or full reply with `--raw`).
    - `--raw`: appends full raw `reply` text for each call under its telemetry line.
    - `--prompts`: appends each `requestMessages` entry (`[system]`, `[user]`, `[assistant]`) for each call.
    - `--md`: formats headings (`## Turn #14` / `## Brain Round`), blockquotes/fenced code blocks, and Markdown call tables cleanly.
    - Footer notes backup files when `includeBackups === false` and backups exist (`N rotated backup file(s) available; pass --all-backups to include them`), plus any skipped corrupt lines.

#### Thin CLI Script (`scripts/read-replies.mjs`)
- Parses CLI flags:
  - `--campaign <query>` (or `-c`)
  - `--turn <seq|from-to|runId>` (or `-t`)
  - `--last <N>` (or `-n`)
  - `--stage <csv>`
  - `--action <csv>`
  - `--character <name>`
  - `--errors`
  - `--raw`
  - `--prompts`
  - `--md`
  - `--json`
  - `--all-backups`
  - `--dir <path>` (when supplied, bypasses `WorldsConfig.load()` completely so inspection works even without a valid `.env`; defaults to `WorldsConfig.load().replyLogDir` only when omitted)
  - `--help` / `-h`
- Clean error reporting to `stderr` with exit code `1` on invalid flags, unknown/ambiguous campaign, or missing directory.

---

## Verification & Break-It Tests

1. **`tests/log-file-rotator.test.mjs` (new):**
   - Appends content, creates parent dirs with `0o700` and files with `0o600`.
   - Rotates accurately at `maxBytes` keeping `maxBackups` (`.1`, `.2`, never `.3`), and truncates when `maxBackups === 0`.
   - Rejects symlinks cleanly without writing through them.
   - Skips rotation when target path is a directory and lets `appendFileSync` throw `EISDIR`.
   - Regression check: run existing `tests/server-log.test.mjs` unchanged.
2. **`tests/reply-log.test.mjs` (new):**
   - Per-campaign file creation (`<slug>-<shortId>.jsonl` and `general.jsonl`), path-traversal/special-character sanitization on `campaignId` and `campaignTitle`, non-ASCII campaign ID fallback hash, and `shortId` collision disambiguation between two distinct `campaignId` values sharing the first 8 alphanumeric characters.
   - Campaign rename stability across process restart (new `ReplyLog` instance with updated `campaignTitleResolver` reuses existing `*-<shortId>.jsonl` for matching `campaignId`).
   - Independent per-campaign size rotation (`maxBytes` + `maxBackups: 2`) proving heavy writes to Campaign A never rotate Campaign B.
   - Defense-in-depth `Bearer` / `sk-or-` redaction across `reply`, `errorMessage`, `requestMessages`, and `turn` fields.
   - Non-fatal disk failure (pointing `logDir` at a regular file or symlink target): emits redacted warning to `stderr` and does **not** throw.
   - `append()` (`type: "call"`) and `appendTurn()` (`type: "turn"`) exact schema v1 serialization.
3. **`tests/openrouter.test.mjs` (updated `describe('OpenRouterClient reply log')` and `describe('OpenRouterClient request log')`):**
   - Update both `describe('OpenRouterClient reply log')` (`1951-2261`) and `describe('OpenRouterClient request log')` (`2263-2449`) plus `createReplyLogFixture()` to parse JSONL records from a temp `replyLogDir`.
   - Verify `complete()` and `stream()` log `type: "call"`, `sampling` (all 6 fields), `attempt` (`1` then `2` on retried 503), `durationMs >= 0`, `usage.costUsd`, `logContext` (`runId`, `turnSeq`, `action`, `characterName`, `campaignTitle`), `requestMessages` (when `logRequests: true`, `null` when `false`), API key redaction, mid-stream error partial reply, HTTP error bodies, and `replyLog: null` no-op.
   - Invalid `logContext` validation (`TypeError` / `RangeError`, including `undefined` fields allowed cleanly).
4. **`tests/reply-log-reader.test.mjs` (new):**
   - Lists multiple campaigns + `general`, merges renamed campaign files sharing a `campaignId`, sorts by `lastTimestamp` descending.
   - Campaign resolution: exact ID, prefix/`shortId`, `general`, slug, title substring, and ambiguous-match error reporting.
   - Filtering: `--turn` single seq, range `a-b`, `runId` prefix; `--last N`; `--stage`; `--action`; `--character`; `--errors`; `--all-backups` chronological order (`.2` -> `.1` -> active per base file).
   - Digest vs `--raw` vs `--prompts` vs `--md` vs `--json` output assertions, including `turn === null` (Brain Round / standalone calls) and `scene === null` / `director === null` (pre-Director failed/aborted turns).
   - Corrupt JSONL line resilience (skips bad lines and reports count).
5. **TurnEngine & Config / Importer integration tests:**
   - `tests/config.test.mjs`: verify `replyLogDir` equals `path.join(config.localDir, 'reply-logs')`.
   - `tests/zeta-plot-import.test.mjs`: update `buildTestConfig` (`replyLogPath` -> `replyLogDir`) and update the assertion at line 1565 to verify `general.jsonl` inside `config.replyLogDir`.
   - `tests/turn-engine.test.mjs` (or dedicated integration test in `tests/reply-log.test.mjs`): run a full `TurnEngine.runTurn()` + `regenerateLastTurn()` + failed-turn case with an injected `ReplyLog` and verify correlated `runId`/`turnSeq` across Director, Narrator, CharacterBrain (`characterName`), Pedant, Scribe, and the emitted `type: "turn"` summary record (committed & failed).
6. **Full sweep:** Run all touched suites plus full `node --test tests/*.test.mjs`.

## Files

- **New:**
  - `src/logging/LogFileRotator.mjs`
  - `src/openrouter/ReplyLogRecordType.mjs`
  - `src/openrouter/ReplyLogAction.mjs`
  - `src/openrouter/ReplyLogTurnStatus.mjs`
  - `src/openrouter/ReplyLogReader.mjs`
  - `scripts/read-replies.mjs`
  - `tests/log-file-rotator.test.mjs`
  - `tests/reply-log.test.mjs`
  - `tests/reply-log-reader.test.mjs`
- **Modified:**
  - `src/logging/ServerLog.mjs`
  - `src/openrouter/ReplyLog.mjs`
  - `src/openrouter/OpenRouterClient.mjs`
  - `src/config.mjs`
  - `src/server.mjs`
  - `src/engine/TurnEngine.mjs`
  - `src/engine/Director.mjs`
  - `src/engine/Narrator.mjs`
  - `src/engine/CharacterBrain.mjs`
  - `src/engine/ReplyStream.mjs`
  - `src/scribe/PedantService.mjs`
  - `src/scribe/ScribeService.mjs`
  - `src/scribe/MuseService.mjs`
  - `src/brain/BrainRoundService.mjs`
  - `src/generator/CampaignGeneratorService.mjs`
  - `src/import/ZetaPlotStructurer.mjs`
  - `src/import/ZetaPlotImporter.mjs`
  - `README.md`
  - `docs/MAJOR-TASKS-LEDGER.md`
  - `tests/config.test.mjs`
  - `tests/openrouter.test.mjs`
  - `tests/zeta-plot-import.test.mjs`
