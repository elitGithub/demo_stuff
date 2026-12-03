# Request Messages in the Model Reply Log: Plan

Spec: `docs/superpowers/specs/2026-12-03-request-log-design.md` (approved 2026-12-03)
Ledger: `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/2026-12-03-request-log/ledger.md`
Status: approved by the operator 2026-12-03

One task, one commit. The plan carries the complete code, so the implementer is Haiku (transcription plus test runs).
The reviewer is Sonnet. The files do not overlap narrator-dialogue Task 2 (uncommitted in the same tree).

## Global constraints

- Edit/Write tools only, no `replace_all`, no sed/awk/heredocs. Git read-only. No subagents. Never break code to
  watch tests fail.
- Tests run one file at a time, from `universe/worlds`:
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>.test.mjs`
  All 13 test files run before hand-off (the narrator-dialogue Task 2 lesson).
- PhpStorm `get_file_problems` (`projectPath: "/var/www/demo_stuff"`, `errorsOnly: false`, ignore
  `LANGUAGE_ADDITIONS`) is clean on every changed line of the four src files. Use `readonly T[]` in docblocks, never
  `ReadonlyArray<T>` (PhpStorm treats `T[]` and `ReadonlyArray<T>` as not assignable to each other).
- Code laws: tag-only docblocks with complete `@throws`, braces always, no single-letter names, no magic strings in
  new test code (frozen suite constants).

## Feature map (existing features on this data, each with the test that guards it)

| Feature | Guarding test |
|---|---|
| Reply record header and byte-for-byte body | `openrouter.test.mjs:1884`, `:1910` |
| Prompt text absent from the log when requests are off | `openrouter.test.mjs:1907` |
| Retried 503 body then reply, two records | `:1933` |
| HTTP error bodies logged (`complete` 400, 200 non-JSON; `stream` 402) | `:1966`, `:1993`, `:2149` |
| API key redacted from logged error bodies | `:2015` |
| Stream ok, mid-stream error, abort, network drop records | `:2032`, `:2061`, `:2090`, `:2124` |
| `replyLog: null` writes nothing | `:2168` |
| `replyLog` without `append()` rejected | `:2186` |
| `WORLDS_LOG_REPLIES` parsing and exact error text | `config.test.mjs:126` |
| `replyLogPath` under `localDir` | `config.test.mjs:142` |
| Every other `OpenRouterClient` construction (ui 5, scribe 3, engine 1, generator 1, http 1, solo-engine 1) unchanged | those suites, green |

All of these tests stay unchanged and must pass.

## Task 1: request messages in reply log records

### Step 1: `src/openrouter/ReplyLog.mjs`

1. Below `static #PartialLabel = 'partial text:';` add:
   ```js
     static #RequestMarkerStart = '--- request: ';
     static #MarkerEnd = ' ---';
     static #ReplyMarker = '--- reply ---';
   ```
2. Replace the `append` docblock `@param` line with:
   ```js
      * @param {{stage: string, campaignId: string | null, model: string, status: string, finishReason: string | null, usage: {promptTokens: number, completionTokens: number} | null, text: string, errorMessage?: string | null, requestMessages?: readonly {role: string, content: string}[] | null}} record
   ```
3. Signature becomes
   `append({ stage, campaignId, model, status, finishReason, usage, text, errorMessage = null, requestMessages = null }) {`
4. Replace
   ```js
       const body = errorMessage === null
         ? text
         : `${ReplyLog.#ErrorLabel}${errorMessage}\n${ReplyLog.#PartialLabel}\n${text}`;
   ```
   with
   ```js
       const replyBody = errorMessage === null
         ? text
         : `${ReplyLog.#ErrorLabel}${errorMessage}\n${ReplyLog.#PartialLabel}\n${text}`;
       let body = replyBody;
       if (requestMessages !== null) {
         const requestBlocks = requestMessages.map((message) => {
           return `${ReplyLog.#RequestMarkerStart}${message.role}${ReplyLog.#MarkerEnd}\n${message.content}\n`;
         });
         body = `${requestBlocks.join('')}${ReplyLog.#ReplyMarker}\n${replyBody}`;
       }
   ```
   The two lines after it (`fs.mkdirSync`, `fs.appendFileSync`) stay unchanged.

### Step 2: `src/openrouter/OpenRouterClient.mjs`

1. Below the field `#replyLog;` add `#logRequests;`.
2. Constructor docblock `@param` (line 18): replace the ending `replyLog?: import('./ReplyLog.mjs').ReplyLog | null}} options`
   with `replyLog?: import('./ReplyLog.mjs').ReplyLog | null, logRequests?: boolean}} options`. `@throws {TypeError | RangeError}` stays.
3. In the options destructuring, below `replyLog = null,` add `logRequests = false,`.
4. Directly below the existing `replyLog` check (the `if (replyLog !== null && ...)` block that throws
   `'replyLog must be null or provide append().'`) add:
   ```js
       if (typeof logRequests !== 'boolean') {
         throw new TypeError('logRequests must be a boolean.');
       }
   ```
5. Below `this.#replyLog = replyLog;` add `this.#logRequests = logRequests;`.
6. In the `#logReply` and `#logBody` docblocks, replace
   `@param {{stage: string, campaignId: string | null, model: string, apiKey: string}} prepared` with
   `@param {{stage: string, campaignId: string | null, model: string, apiKey: string, payload: {messages: readonly {role: string, content: string}[]}}} prepared`.
7. In `#logReply`, between the `if (this.#replyLog === null) { return; }` block and `this.#replyLog.append({`, add:
   ```js
       const requestMessages = this.#logRequests
         ? prepared.payload.messages.map((message) => {
           return { role: message.role, content: this.#redactSecret(message.content, prepared.apiKey) };
         })
         : null;
   ```
   and add `requestMessages,` as the last property of the `append({...})` object (after `errorMessage,`).

### Step 3: `src/config.mjs`

1. Replace `static #LogRepliesOn = '1';` and `static #LogRepliesOff = '0';` with:
   ```js
     static #SwitchOn = '1';
     static #SwitchOff = '0';
     static #LogRepliesVariable = 'WORLDS_LOG_REPLIES';
     static #LogRequestsVariable = 'WORLDS_LOG_REQUESTS';
   ```
2. Replace the block from `let logReplies = true;` through its closing `}` (the `WORLDS_LOG_REPLIES` read, 9 lines)
   with:
   ```js
       const logReplies = WorldsConfig.#readOnOffSwitch(merged, WorldsConfig.#LogRepliesVariable);
       const logRequests = WorldsConfig.#readOnOffSwitch(merged, WorldsConfig.#LogRequestsVariable);
   ```
3. In the returned object, below `logReplies,` add `logRequests,`.
4. In the `load()` `@returns` docblock, replace `logReplies: boolean, replyLogPath: string` with
   `logReplies: boolean, logRequests: boolean, replyLogPath: string`.
5. Add this method directly after `load()`:
   ```js
     /**
      * @param {Record<string, string | undefined>} values
      * @param {string} variableName
      * @returns {boolean}
      * @throws {RangeError}
      */
     static #readOnOffSwitch(values, variableName) {
       const rawValue = values[variableName];
       if (rawValue === undefined || rawValue === '' || rawValue === WorldsConfig.#SwitchOn) {
         return true;
       }
       if (rawValue === WorldsConfig.#SwitchOff) {
         return false;
       }
       throw new RangeError(`Invalid ${variableName}: ${String(rawValue)}`);
     }
   ```
   Refinement over the spec's `#readOnOffSwitch(rawValue, variableName)`: the helper reads the value from `merged`
   itself, so each variable name is written once (as a constant). Behaviour and error text are as in the spec.

### Step 4: `src/server.mjs`

Below `replyLog: resolvedConfig.logReplies ? new ReplyLog(resolvedConfig.replyLogPath) : null,` add
`logRequests: resolvedConfig.logRequests,`.

### Step 5: `.env.example`

Below `WORLDS_LOG_REPLIES=1` add `WORLDS_LOG_REQUESTS=1`.

### Step 6: `README.md`

Replace the paragraph at line 43 (starts `The replies of every model call are appended`) with:

```
The replies of every model call are appended to `local/model-replies.log`. Each record also holds the request messages sent for that call, in order, each under a `--- request: <role> ---` line, followed by `--- reply ---` and the reply. Set `WORLDS_LOG_REPLIES=0` in `.env` to turn the log off. Set `WORLDS_LOG_REQUESTS=0` to keep replies and drop requests; requests are logged only while replies are logged. With requests the file is many times larger. It holds story text, system prompts, character cards and history, and is gitignored.
```

### Step 7: `tests/config.test.mjs`

1. Below `const tempRootDirs = [];` add:
   ```js
   const REQUEST_SWITCH_SUITE = Object.freeze({
     Variable: 'WORLDS_LOG_REQUESTS',
     RepliesVariable: 'WORLDS_LOG_REPLIES',
     On: '1',
     Off: '0',
     Empty: '',
     BadValues: Object.freeze(['yes', 'true', '2', ' 1', '01']),
     EnvFileName: '.env',
     EnvFileOff: 'WORLDS_LOG_REQUESTS=0\n',
     Encoding: 'utf8',
   });
   ```
2. Directly after the `reads WORLDS_LOG_REPLIES: ...` test (ends at line 140), add:
   ```js
     it('reads WORLDS_LOG_REQUESTS: on when unset, empty or 1, off for 0, RangeError otherwise', () => {
       const rootDir = createTempDir();
       const suite = REQUEST_SWITCH_SUITE;
       assert.equal(WorldsConfig.load({ rootDir, env: {} }).logRequests, true);
       assert.equal(WorldsConfig.load({ rootDir, env: { [suite.Variable]: suite.Empty } }).logRequests, true);
       assert.equal(WorldsConfig.load({ rootDir, env: { [suite.Variable]: suite.On } }).logRequests, true);
       assert.equal(WorldsConfig.load({ rootDir, env: { [suite.Variable]: suite.Off } }).logRequests, false);
       for (const badValue of suite.BadValues) {
         assert.throws(
           () => WorldsConfig.load({ rootDir, env: { [suite.Variable]: badValue } }),
           new RangeError(`Invalid ${suite.Variable}: ${badValue}`),
         );
       }
     });

     it('keeps WORLDS_LOG_REQUESTS and WORLDS_LOG_REPLIES independent and lets env override .env', () => {
       const rootDir = createTempDir();
       const suite = REQUEST_SWITCH_SUITE;
       const repliesOff = WorldsConfig.load({ rootDir, env: { [suite.RepliesVariable]: suite.Off } });
       assert.equal(repliesOff.logReplies, false);
       assert.equal(repliesOff.logRequests, true);
       const requestsOff = WorldsConfig.load({ rootDir, env: { [suite.Variable]: suite.Off } });
       assert.equal(requestsOff.logReplies, true);
       assert.equal(requestsOff.logRequests, false);
       fs.writeFileSync(path.join(rootDir, suite.EnvFileName), suite.EnvFileOff, suite.Encoding);
       assert.equal(WorldsConfig.load({ rootDir, env: {} }).logRequests, false);
       assert.equal(WorldsConfig.load({ rootDir, env: { [suite.Variable]: suite.On } }).logRequests, true);
     });
   ```

### Step 8: `tests/openrouter.test.mjs`

1. Below `function createCompletionResponse(content) {...}` (ends line 1881) add:
   ```js
   const REQUEST_LOG_SUITE = Object.freeze({
     ApiKey: 'sk-or-request-log-key',
     Model: 'openrouter/model',
     ComposerModel: 'openrouter/composer',
     CampaignId: 'camp-request-log',
     Reply: 'Logged reply',
     FourMessages: Object.freeze([
       Object.freeze({ role: 'system', content: 'System rules' }),
       Object.freeze({ role: 'user', content: 'First ask' }),
       Object.freeze({ role: 'assistant', content: 'First answer' }),
       Object.freeze({ role: 'user', content: 'Second ask' }),
     ]),
     FourMessagesSection: '--- request: system ---\nSystem rules\n--- request: user ---\nFirst ask\n--- request: assistant ---\nFirst answer\n--- request: user ---\nSecond ask\n',
     EdgeMessages: Object.freeze([
       Object.freeze({ role: ' user ', content: 'Ends with newline\n' }),
       Object.freeze({ role: 'assistant', content: '' }),
       Object.freeze({ role: 'user', content: 'Last' }),
     ]),
     EdgeSection: '--- request: user ---\nEnds with newline\n\n--- request: assistant ---\n\n--- request: user ---\nLast\n',
     SingleMessages: Object.freeze([Object.freeze({ role: 'user', content: 'Hi' })]),
     SingleSection: '--- request: user ---\nHi\n',
     KeyMessages: Object.freeze([Object.freeze({ role: 'user', content: 'key sk-or-request-log-key here' })]),
     KeySection: '--- request: user ---\nkey [REDACTED] here\n',
     ReplyMarkerLine: '--- reply ---\n',
     StreamPayload: [
       'data: {"choices":[{"delta":{"content":" Hello"}}]}\n\n',
       'data: {"choices":[{"delta":{"content":" world \\n"},"finish_reason":"stop"}],"usage":{"prompt_tokens":4,"completion_tokens":2}}\n\n',
       'data: [DONE]\n\n',
     ].join(''),
     StreamedText: ' Hello world \n',
     MidStreamPayload: [
       'data: {"choices":[{"delta":{"content":"Half a sent"}}]}\n\n',
       'data: {"error":{"message":"Provider cut the stream","code":502}}\n\n',
     ].join(''),
     MidStreamPattern: /Provider cut the stream/,
     MidStreamBody: 'error: Provider cut the stream\npartial text:\nHalf a sent',
     BadRequestBody: '{"error":{"message":"Bad request details","code":400}}',
     NoCreditsBody: '{"error":{"message":"No credits"}}',
     UpstreamDownBody: '<html>upstream down</html>',
     EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream' }),
     OkHeaderPattern: /status=ok \| finish=stop \| tokens=15\/7$/,
     StatusOk: 200,
     StatusBadRequest: 400,
     StatusNoCredits: 402,
     StatusUnavailable: 503,
     FirstAttempt: 1,
     RetriedRecordCount: 2,
     BadLogRequests: Object.freeze(['1', 1, null]),
     Encoding: 'utf8',
   });
   ```
2. At the end of the file, after the closing `});` of `describe('OpenRouterClient reply log', ...)`, add:
   ```js
   describe('OpenRouterClient request log', () => {
     it('logs the request messages in order above the reply for complete()', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         fetchImpl: async () => createCompletionResponse(suite.Reply),
       });

       const result = await client.complete({
         model: suite.Model,
         messages: suite.FourMessages,
         stage: SpendStage.Mind,
         campaignId: suite.CampaignId,
       });

       assert.equal(result.text, suite.Reply);
       const record = readSingleRecord(logPath);
       assert.match(record.header, suite.OkHeaderPattern);
       assert.equal(record.body, `${suite.FourMessagesSection}${suite.ReplyMarkerLine}${suite.Reply}`);
     });

     it('keeps message content byte for byte and logs the trimmed role', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         fetchImpl: async () => createCompletionResponse(suite.Reply),
       });

       await client.complete({ model: suite.Model, messages: suite.EdgeMessages, stage: SpendStage.Mind });

       assert.equal(readSingleRecord(logPath).body, `${suite.EdgeSection}${suite.ReplyMarkerLine}${suite.Reply}`);
     });

     it('logs the request once above the full streamed text', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         fetchImpl: async () => new Response(createChunkedStream([suite.StreamPayload]), {
           status: suite.StatusOk,
           headers: suite.EventStreamHeaders,
         }),
       });

       const result = await client.stream({
         model: suite.ComposerModel,
         messages: suite.FourMessages,
         stage: SpendStage.Composer,
       });

       assert.equal(result.text, suite.StreamedText);
       assert.equal(
         readSingleRecord(logPath).body,
         `${suite.FourMessagesSection}${suite.ReplyMarkerLine}${suite.StreamedText}`,
       );
     });

     it('logs the request above the error and partial text of a mid-stream error', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         fetchImpl: async () => new Response(createChunkedStream([suite.MidStreamPayload]), {
           status: suite.StatusOk,
           headers: suite.EventStreamHeaders,
         }),
       });

       await assert.rejects(
         () => client.stream({ model: suite.ComposerModel, messages: suite.SingleMessages, stage: SpendStage.Composer }),
         suite.MidStreamPattern,
       );

       assert.equal(
         readSingleRecord(logPath).body,
         `${suite.SingleSection}${suite.ReplyMarkerLine}${suite.MidStreamBody}`,
       );
     });

     it('logs the request above a complete() 400 body and a stream() 402 body', async () => {
       const suite = REQUEST_LOG_SUITE;
       const completeFixture = createReplyLogFixture();
       const completeClient = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog: completeFixture.replyLog,
         logRequests: true,
         fetchImpl: async () => new Response(suite.BadRequestBody, { status: suite.StatusBadRequest }),
       });
       await assert.rejects(() => completeClient.complete({
         model: suite.Model,
         messages: suite.SingleMessages,
         stage: SpendStage.Mind,
       }));
       assert.equal(
         readSingleRecord(completeFixture.logPath).body,
         `${suite.SingleSection}${suite.ReplyMarkerLine}${suite.BadRequestBody}`,
       );

       const streamFixture = createReplyLogFixture();
       const streamClient = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog: streamFixture.replyLog,
         logRequests: true,
         fetchImpl: async () => new Response(suite.NoCreditsBody, { status: suite.StatusNoCredits }),
       });
       await assert.rejects(() => streamClient.stream({
         model: suite.ComposerModel,
         messages: suite.SingleMessages,
         stage: SpendStage.Composer,
       }));
       assert.equal(
         readSingleRecord(streamFixture.logPath).body,
         `${suite.SingleSection}${suite.ReplyMarkerLine}${suite.NoCreditsBody}`,
       );
     });

     it('redacts the api key inside request message content', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         fetchImpl: async () => createCompletionResponse(suite.Reply),
       });

       await client.complete({ model: suite.Model, messages: suite.KeyMessages, stage: SpendStage.Mind });

       assert.equal(fs.readFileSync(logPath, suite.Encoding).includes(suite.ApiKey), false);
       assert.equal(readSingleRecord(logPath).body, `${suite.KeySection}${suite.ReplyMarkerLine}${suite.Reply}`);
     });

     it('writes the request into both records of a retried 503', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const { wait } = createRecordedWait();
       let attemptCount = 0;
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: true,
         retryOptions: { wait },
         fetchImpl: async () => {
           attemptCount += 1;
           if (attemptCount === suite.FirstAttempt) {
             return new Response(suite.UpstreamDownBody, { status: suite.StatusUnavailable });
           }
           return createCompletionResponse(suite.Reply);
         },
       });

       await client.complete({ model: suite.Model, messages: suite.SingleMessages, stage: SpendStage.Mind });

       const content = fs.readFileSync(logPath, suite.Encoding);
       const requestThenReply = `${suite.SingleSection}${suite.ReplyMarkerLine}`;
       assert.equal(content.split(requestThenReply).length - 1, suite.RetriedRecordCount);
       assert.equal(content.includes(`${requestThenReply}${suite.UpstreamDownBody}`), true);
       assert.equal(content.includes(`${requestThenReply}${suite.Reply}`), true);
     });

     it('writes nothing with logRequests true and replyLog null', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog: null,
         logRequests: true,
         fetchImpl: async () => createCompletionResponse(suite.Reply),
       });

       const result = await client.complete({ model: suite.Model, messages: suite.FourMessages, stage: SpendStage.Mind });

       assert.equal(result.text, suite.Reply);
       assert.equal(fs.existsSync(logPath), false);
       assert.equal(fs.existsSync(path.dirname(logPath)), false);
     });

     it('keeps the reply-only body with logRequests false', async () => {
       const suite = REQUEST_LOG_SUITE;
       const { logPath, replyLog } = createReplyLogFixture();
       const client = new OpenRouterClient({
         apiKeyProvider: () => suite.ApiKey,
         replyLog,
         logRequests: false,
         fetchImpl: async () => createCompletionResponse(suite.Reply),
       });

       await client.complete({ model: suite.Model, messages: suite.FourMessages, stage: SpendStage.Mind });

       assert.equal(readSingleRecord(logPath).body, suite.Reply);
     });

     it('rejects a logRequests that is not a boolean', () => {
       const suite = REQUEST_LOG_SUITE;
       for (const badValue of suite.BadLogRequests) {
         assert.throws(
           () => new OpenRouterClient({ apiKeyProvider: () => suite.ApiKey, logRequests: badValue }),
           TypeError,
         );
       }
     });
   });
   ```

### Step 9: verify

1. `grep -n "LogRepliesOn\|LogRepliesOff" src/config.mjs` prints nothing.
2. PhpStorm on `src/openrouter/ReplyLog.mjs`, `src/openrouter/OpenRouterClient.mjs`, `src/config.mjs`,
   `src/server.mjs`: list every problem on a changed line. There must be none.
3. Run all 13 test files one at a time. Expected: config 14 -> 16, openrouter 49 -> 59, all others unchanged
   (catalog 59, engine 293, generator 8, http 91, scribe 231, seed 39, solo-engine 53, solo-store 14, store 129,
   sync 8, ui 385), all green. The engine, scribe, solo-engine and ui counts include the uncommitted narrator-dialogue
   Task 2 work in the same tree.

## Reviewer attack list (carried in the implementer brief)

1. Off format byte-identical: every existing reply-log test unchanged and green, plus a record written with
   `logRequests: false` compared with one from the pre-change `ReplyLog`.
2. Order and bytes: roles trimmed, content untouched (trailing `\n`, empty, surrounding spaces, non-ASCII), one block
   per message, `--- reply ---` exactly once per record.
3. The API key never in the file: request content, error bodies, partial text, a key that appears twice in one message.
4. Every record path carries the request when on: the 3 direct `#logReply` calls and the 8 `#logBody` calls.
5. `replyLog: null` with `logRequests: true`: no file, no directory, no mapping error.
6. Config: switch independence; exact error text for both switches; `.env` vs env precedence; `WORLDS_LOG_REPLIES`
   behaviour and message unchanged.
7. `logRequests` non-boolean rejected; the default `false` leaves every other construction unchanged (full suites).
8. Retries: each attempt's record carries the request.
9. Code laws on every changed line, src and tests; PhpStorm clean on changed src lines.
10. Real path (operator's go and key): the app with default config writes a composer record whose request blocks
    are `system`, then strictly alternating `user`/`assistant`, ending on `user`. This is also narrator-dialogue Task
    2's open message-order check.
