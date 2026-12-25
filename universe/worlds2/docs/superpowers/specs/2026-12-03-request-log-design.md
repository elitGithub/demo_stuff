# Request Messages in the Model Reply Log

Date: 2026-12-03
Scope: `universe/worlds`
Ledger: `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/2026-12-03-request-log/ledger.md`
Status: approved by the operator 2026-12-03

## Why

`local/model-replies.log` keeps only the reply of each model call. Nobody can see what a call actually sent: the
message order, the history that rode along, or the exact prompt text. The narrator-dialogue Task 2 real-app check needs
the Narrator request's message order (`system -> user -> assistant -> ... -> user`), and reply tuning needs the
Director and Narrator prompts behind a reply. The current design keeps prompts out on purpose
(`tests/openrouter.test.mjs:1907` asserts the prompt text is absent). The operator now wants requests in.

## Operator Decisions (2026-12-03)

1. **Same record.** A call's request messages go into that call's existing log record, above the reply. There is no
   separate request record.
2. **Own switch.** `WORLDS_LOG_REQUESTS` turns request logging on and off, independent of `WORLDS_LOG_REPLIES`.
3. **Default on.** Unset or empty means on, the same as `WORLDS_LOG_REPLIES` (`src/config.mjs:61`).
4. **All stages.** Every call made through `OpenRouterClient` logs its request when the switch is on (director,
   composer, mind, scribe, pedant, and every other stage).

Measured cost: the log headers on 2026-12-03 hold 212 records, 204 with token counts and 8 with `tokens=none`. Over
the 204, prompt tokens are 18.4x the reply tokens (composer 14.3x over 79 calls, director 15.7x over 87, mind 30.9x
over 29, pedant 243.9x over 8, scribe 4.4x over 1). With requests on, a record carries roughly 19x the tokens it
carries today. No size cap or rotation is added. None was asked for, and none is measured as needed.

## Consequences of the decisions (stated, not new forks)

- Requests ride on reply records. With `WORLDS_LOG_REPLIES=0` there is no reply log (`server.mjs:148` passes
  `replyLog: null`), so nothing is logged whatever `WORLDS_LOG_REQUESTS` says. The README says so.
- A record is written exactly where one is written today: every `#logReply` call, 3 direct (`OpenRouterClient.mjs`
  238 complete ok, 625 stream ok, 651 stream failure) and 8 through `#logBody` (156, 164, 172, 189, 228 in `complete`;
  321, 339, 608 in `stream`). A call that dies with no reply text and no HTTP body still leaves no record.
- Installs that never set `WORLDS_LOG_REQUESTS` start logging prompts after this change (decision 3).

## Record format

With requests on:

```
=== <ISO time> | stage=<stage> | campaign=<id|none> | model=<model> | status=<status> | finish=<reason|none> | tokens=<p/c|none>
--- request: system ---
<message content>
--- request: user ---
<message content>
--- request: assistant ---
<message content>
--- reply ---
<today's body: the reply text, or "error: <message>\npartial text:\n<text>">

```

Exact bytes:
- Header line and `\n`: unchanged.
- For each message, in the order sent: `'--- request: '` + role + `' ---'` + `\n`, then the content + `\n`.
  - The role is as in the payload; `#prepareRequest` trims roles only.
  - The content is byte for byte, except API-key redaction. It is never trimmed or normalised. Empty content gives an
    empty line. Content ending in `\n` gives a blank line before the next marker.
- Then `'--- reply ---'` + `\n`.
- Then today's body unchanged, then today's `\n\n` record end. An empty reply gives `--- reply ---\n` + `''` + `\n\n`.
- No escaping. A content line equal to a marker, or starting with `=== `, is written as is. Today's reply bodies
  already contain `=== ` lines (Scribe), so the record start stays `=== <ISO time>`.
- With requests off (or the client option unset), the record is byte-identical to today's: no markers.

## Changes

### `src/openrouter/ReplyLog.mjs`
- `append()` takes one more field, `requestMessages = null`
  (`ReadonlyArray<{role: string, content: string}> | null`).
  - `requestMessages === null`: body exactly as today.
  - Otherwise: the request section, `--- reply ---\n`, then today's body (bytes above).
  - No shape validation: the client is the only caller and passes normalized messages.
  - The `append` `@param` typedef gains the field; `@throws {Error}` stays.
- New private statics in the file's existing style (`static #Name = '...'`): `#RequestMarkerStart = '--- request: '`,
  `#MarkerEnd = ' ---'`, `#ReplyMarker = '--- reply ---'`. No other change. The constructor stays
  `new ReplyLog(filePath)`.

### `src/openrouter/OpenRouterClient.mjs`
- New constructor option `logRequests` (default `false`). A non-boolean throws `TypeError('logRequests must be a
  boolean.')`, checked beside the existing `replyLog` check. Stored as `#logRequests`.
  - The constructor `@param` typedef (line 18) gains `logRequests?: boolean`.
  - The client default is `false` so every existing construction keeps today's log format: 1 in src (`server.mjs:145`),
    0 in scripts, and the test constructions. The app default (on) is applied by config and `server.mjs`.
- `#logReply` builds `requestMessages` after its existing `if (this.#replyLog === null)` return, so a client without a
  log does no mapping:
  - `#logRequests` true: `prepared.payload.messages` mapped to `{role, content: this.#redactSecret(content,
    prepared.apiKey)}`;
  - otherwise `null`.
  - The API key never reaches the log. Today error bodies are redacted (`tests/openrouter.test.mjs:2015`), and request
    content gets the same redaction.
- The `prepared` docblocks on `#logReply` and `#logBody` gain `payload: {messages: Array<{role: string, content:
  string}>}`. This is narrower than `#prepareRequest`'s `@returns` (`payload: Record<string, unknown>`), on purpose:
  the log reads only `messages`.

### `src/config.mjs`
- `WorldsConfig.load()` returns `logRequests: boolean`, read from `WORLDS_LOG_REQUESTS`: unset or `''` -> `true`;
  `'1'` -> `true`; `'0'` -> `false`; anything else -> `RangeError('Invalid WORLDS_LOG_REQUESTS: <String(value)>')`. The
  `.env` file and process env merge as today (env wins).
- The two switch reads are the same code, so they become one private static helper with two callers,
  `#readOnOffSwitch(rawValue, variableName)`. It returns the boolean and throws the RangeError. The error text stays
  byte-identical for `WORLDS_LOG_REPLIES` (`tests/config.test.mjs:135` compares it exactly). `#LogRepliesOn` /
  `#LogRepliesOff` become `#SwitchOn` / `#SwitchOff`, since both switches use them.
- The `load()` `@returns` docblock gains `logRequests: boolean`.

### `src/server.mjs`
- The `new OpenRouterClient({...})` at line 145 gains `logRequests: resolvedConfig.logRequests`.

### `.env.example`
- `WORLDS_LOG_REQUESTS=1` directly below `WORLDS_LOG_REPLIES=1`.

### `README.md` (line 43 paragraph)
- Replace the paragraph with: replies of every model call are appended to `local/model-replies.log`, and each record
  also holds the request messages sent for that call, in order, with role markers. `WORLDS_LOG_REPLIES=0` turns the
  log off. `WORLDS_LOG_REQUESTS=0` keeps replies and drops requests. Requests are logged only while replies are logged.
  With requests the file is many times larger. It holds story text, system prompts, character cards and history, and
  is gitignored.

## Tests (code first, then tests that try to break it)

`tests/config.test.mjs`, beside the `WORLDS_LOG_REPLIES` test (126-139):
- `WORLDS_LOG_REQUESTS`: on when unset, empty or `1`; off for `0`; RangeError with the exact message for the same bad
  values as the replies test (`yes true 2 ' 1' 01`, line 133); read from `.env`; env wins over `.env`.
- The existing `WORLDS_LOG_REPLIES` test stays unchanged and must pass.

`tests/openrouter.test.mjs`, `describe('OpenRouterClient reply log')`:
- `complete()` with `logRequests: true` and four messages (system, user, assistant, user): the body is the four
  request blocks in order, `--- reply ---`, then the reply byte for byte. The header is unchanged.
- A message whose content ends in `\n` and one with empty content: bytes exactly as the format section says.
- A role sent as `' user '` is logged as `user`.
- `stream()` with `logRequests: true`: request blocks once, then `--- reply ---`, then the full streamed text.
- Mid-stream error with `logRequests: true`: request blocks, `--- reply ---`, `error: ...`, `partial text:`, the
  partial text.
- An HTTP 400 body (`complete`) and a streaming HTTP failure body (`stream`) with `logRequests: true`: request blocks,
  `--- reply ---`, the redacted body.
- The API key inside a request message's content is written as `[REDACTED]`.
- A retried 503 then success with `logRequests: true`: two records, each with the request blocks.
- `logRequests: true` with `replyLog: null`: no file, no directory, same result.
- `logRequests` not boolean (`'1'`, `1`, `null`) -> TypeError.
- The existing tests stay as they are and keep proving the off format. That includes `:1907`, the prompt text absent
  with the option unset.
- Test code follows the code laws: suite constants instead of magic strings, tag-only docblocks with `@throws` on
  helpers.

## Files

`src/openrouter/ReplyLog.mjs`, `src/openrouter/OpenRouterClient.mjs`, `src/config.mjs`, `src/server.mjs`,
`.env.example`, `README.md`, `tests/openrouter.test.mjs`, `tests/config.test.mjs`. None of these is touched by
narrator-dialogue Task 2.

## Non-Goals

- Log rotation or a size cap.
- Logging calls that fail with no text and no HTTP body.
- Changing the file name (`model-replies.log` is referenced in specs and memory).
- Logging payload fields other than `messages` (`max_tokens`, `temperature`, `response_format`, `stream`). The model
  is already in the header.
