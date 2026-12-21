# Hidden Thinking of the Book Audit and the Pedant in the Reply Log — Plan

Date: 2026-12-20
Spec: `docs/superpowers/specs/2026-12-20-audit-pedant-thinking-log-design.md` (approved by the operator 2026-12-20, twelve author's calls standing)
Scope: `universe/worlds`
Status: Approved by the operator 2026-12-20 ("yes"). Task 1 committed 2026-12-20 (`16e6f94`, "worlds: capture BookPass reasoning in reply logs"). Task 2 built, Fix Round 1 applied, and scoped adversarial re-review clean 2026-12-21 (`audit-js-diff.mjs`: 0 hits; `reply-log-reader` 13/13, `reply-log` 11/11, `turn-engine-reply-log` 7/7; review: 0 High, 0 Medium, 0 Low, 0 Nit; real legacy log `6cc6fbfa` `--last 3` identical with/without `--thinking`); awaiting operator commit and the real-play scene-change log check below. Adversarial review of this plan done 2026-12-20 (no High, 4 Medium, 8 Low; each checked on the lines and cured in the text below): the thinking text is read only when the sent request did not exclude it, while the count and the provider are read whenever the option is set; a test for the `minimal` retry of a model that must think; the third fixture captured by the operator before the build, with `content` null on the exhausted path; `README.md` added; the remaining docblocks and `#logReply` callers named; the `default` effort case, the reader's tokens cell, the audit's first call and the Pedant's effort override spelled out.

**Goal:** every book audit call and every Pedant call writes its hidden thinking text, its thinking token count and the serving provider into its reply-log record, so the next run that runs out of budget shows why.

**Architecture:** `OpenRouterClient.complete` gains a boolean option. With it, a reply log and thinking on, the request stops excluding the thinking text; the client reads three values from the answer and hands them to `ReplyLog.append`, which gains three fields. `PedantService` and `BookPassService` pass the option. The reply-log reader gains `--thinking`. Nothing returned to callers changes; nothing about budgets, retries or the book changes.

**Tech:** Node (`node --test`), ES modules. No new dependency. No new file.

## Global constraints (every task)

- Code first, then the tests that try to break it. The implementer writes code and tests and runs no test. Before the reviewer is dispatched the orchestrator runs, once, one file at a time, as `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`, the task's listed files and the sibling suites named below; the reviewer gets that output and re-runs a file only to reproduce a finding.
- The orchestrator writes every state change into `docs/RP-TUNING-LEDGER.md` (`RP #40`), `docs/MAJOR-TASKS-LEDGER.md` and this plan's Status line before each hand-off.
- "No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers." Tests use `:memory:` or a temporary directory the test removes.
- Git is read-only for agents. The operator commits, one task per commit. No file is deleted.
- Code laws: frozen `Settings` constants, no magic strings or numbers; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method, the typed shapes in existing docblocks kept in step; braces always; no single-letter or `_` names; no private method with one caller; no unused symbol; no verbatim repeat. The same laws apply to tests.
- Before reporting, the implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until it reports 0 hits and reads its own diff line by line.
- No model call is added. No number, cap, cut or timeout is added. The thinking text is stored whole.
- Implementer and reviewer: Sonnet. Reviewer directive: "Assume this code has defects and try to prove it. A finding counts only with an input that reproduces it; if you cannot break something, say so."
- Sibling suites after a shared contract change: `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

## Fixtures (real answers; the tests' fake answers copy these shapes and nothing else)

| Key | Where it was seen | Shape |
|---|---|---|
| Finished, thinking returned | The operator's call of 2026-12-20, `deepseek/deepseek-v4.1-flash-1214`, effort `low`, no `exclude` | top-level `provider: "Sail Research"`; `choices[0].finish_reason: "stop"`; `choices[0].message` with `content`, `reasoning` (a string: "We need answer number only. Need compare 17*23=391, 19*21=399. Larger is 399. ..."), `reasoning_details` (items of type `reasoning.text`), `refusal`, `role`; `usage.completion_tokens_details.reasoning_tokens: 47` |
| Ran out, thinking excluded | Reply log, `#305` `book_pass`, 2026-12-20 | `provider: "Together"`; `finish_reason: "length"`; `message: { role, content: null, refusal: null }`; `usage.completion_tokens: 10500`, `usage.completion_tokens_details.reasoning_tokens: 10500` |
| Ran out, thinking returned | The operator's second call of 2026-12-20: the same request as the first row with `"max_tokens": 20` | `provider: "Doubleword"`; `finish_reason: "length"`; `message.content: null`; `message.reasoning` a string holding the cut-off thinking ("We need answer number only. Need determine larger? \"Which is larger, 17 times 23"); `message.reasoning_details[0]`: `{ "type": "reasoning.text", "text": <the same string>, "format": "unknown", "index": 0 }`; `usage.completion_tokens: 20`, `usage.completion_tokens_details.reasoning_tokens: 20`; message fields `content`, `reasoning`, `reasoning_details`, `refusal`, `role` |

All three shapes are now seen on real calls, the `text` field of a `reasoning.text` item included. `message.reasoning` and the item's `text` held the same string in the second call.

## Existing features this touches (each keeps or gains a test)

| Feature | Effect | Test |
|---|---|---|
| Every other stage's request (Director, Narrator, cast, Scribe, brain round, world-state passes, images) | unchanged: `exclude: true` | the existing `exclude: true` assertions in `tests/openrouter.test.mjs` and `tests/scribe.test.mjs` stay as they are |
| The retry with thinking off after an exhausted run | unchanged request; its record gains a provider name and a thinking token count | Task 1 |
| The `minimal` retry for a model that must think | asks for the text when the option is set | Task 1 |
| Reply-log records of every stage | three more fields, null | Task 1 |
| Secret redaction in the log | applies to the thinking text | Task 1 |
| The reader's plain and markdown output | unchanged for a record without the new values | Task 2 |
| `--json` of the reader | prints the new fields as part of the record, with no code change: records pass through whole (`ReplyLogReader.mjs:1193-1196`, `:436`) | none needed |
| `README.md`, the paragraph on the reply log and its reader (line 49) | names the three fields and the new flag | Tasks 1 and 2 |
| Reply logging off | request and behaviour exactly as today | Task 1 |

## Review focus

1. The retry with thinking off must never send `exclude: false`, with or without the option. Task 1.
2. A client without a reply log must send byte-for-byte the payload it sends today, option or not. Task 1.
3. A secret inside the thinking text must not reach the log. Task 1.
4. A call without the option must log the three fields as null even when the answer carries a provider and thinking counts. Task 1.
5. A record written before this change (no such fields) must print exactly as before, with and without `--thinking`. Task 2.

---

## Task 1 — The option, the three log fields and the two callers

### Modify `src/openrouter/OpenRouterClient.mjs`

1. `Settings` gains: `CaptureReasoningTypeError: 'captureReasoning must be a boolean.'`, `CaptureReasoningStreamError: 'captureReasoning is not supported by stream().'`, `ReasoningDetailTextType: 'reasoning.text'`, and a blank-line joiner if the class has none (reuse an existing type-name constant for `boolean` if there is one, otherwise add one beside `StringType`).
2. `#prepareRequest(requestOptions, isStream)` (`:1477`): destructure `captureReasoning = false`; when it is not a boolean throw `TypeError(CaptureReasoningTypeError)`; when `isStream` and it is `true` throw `TypeError(CaptureReasoningStreamError)`. Both checks sit beside the `onRetry` check (`:1608`).
3. Same method, the `reasoning` block (`:1663-1668`): `exclude` is `false` only when `captureReasoning === true`, `this.#replyLog !== null` and `normalizedReasoning !== ReasoningEffort.None`; otherwise `true`. The returned `prepared` object (`:1678-1692`) gains `captureReasoning` (the option's value).
4. New private method, two callers (the finished path and the exhausted path of `#completeInternal`):
   `#extractReasoningCapture(prepared, parsedBody, firstChoice)` returns a frozen `{ reasoning: string | null, reasoningTokens: number | null, provider: string | null }`.
   - When `prepared.captureReasoning` is false all three are null.
   - `reasoningTokens` and `provider` are read whenever `prepared.captureReasoning` is true: `parsedBody.usage.completion_tokens_details.reasoning_tokens` when it is a finite number, else null; `parsedBody.provider` when it is a non-empty string, else null.
   - `reasoning` is read only when the sent request did not exclude the text, that is when `prepared.payload.reasoning` is undefined or its `exclude` is `false`; when the request excluded it, `reasoning` is null whatever the answer carries. When read: `firstChoice.message.reasoning` if that is a non-empty string; else the `text` of every item of `firstChoice.message.reasoning_details` whose `type` is `ReasoningDetailTextType` and whose `text` is a string, in order, joined by blank lines, if that gives a non-empty string; else null.
   - Every step tolerates a missing or wrongly typed level (`message`, `reasoning_details`, an item that is not an object, `usage`, `completion_tokens_details`) and never throws.
5. `#completeInternal`: the exhausted path (`:825-833`) and the finished path (`:849-856`) pass the three values to `#logReply`. Nothing else in the method changes; what it returns is unchanged. The exhausted path is still recognised by an empty `content`: the operator's second call showed `content: null` there with the thinking returned.
6. `#logReply` (`:1806-1872`): its record parameter gains `reasoning = null`, `reasoningTokens = null`, `provider = null`; the entry given to `this.#replyLog.append` gains `reasoning` (through `#redactSecret` with the call's key when not null), `reasoningTokens` and `provider`. Its other callers pass none of the three and so log nulls: `#logBody` (`:1883`), the image paths (`:589`, `:618`, `:634`) and the stream paths (`:1310`, `:1343`).
7. Docblocks: the option in the typed parameter of `complete` (`:240`), of `#completeInternal` (`:675`) and of `#prepareRequest` (`:1472`); `captureReasoning: boolean` in the returned type of `#prepareRequest` (`:1474`) and in the `prepared` type of `#logReply` (`:1802`) if the helper reads it from there; the record shape of `#logReply` (`:1803`). `stream`'s docblock is not given the option.

### Modify `README.md`

The sentence at line 49 that lists what a `call` record includes gains the thinking text, the thinking token count and the provider, with the words "for the Pedant and the book audit".

### Modify `src/openrouter/ReplyLog.mjs`

`append` (`:166-212`): destructure `reasoning = null`, `reasoningTokens = null`, `provider = null`; the written record gains the three fields directly after `reply`. Its docblock (`:163`) names them. `SchemaVersion` stays 1.

### Modify the callers

`src/scribe/PedantService.mjs` (`:1553`) and `src/scribe/BookPassService.mjs` (`:590`): add `captureReasoning: true` to the options of `this.#client.complete`. `src/openrouter/FormatRepair.mjs` is not changed.

### Tests

`tests/openrouter.test.mjs`, a new `describe` at the end, using the file's `createReplyLogFixture`, `readJsonlRecords` and a `fetchImpl` that records `JSON.parse(init.body)` (the pattern of the test at `:3871`), with fake answers built from the Fixtures table:
- With the option, a log and effort `low`: the payload's `reasoning` is `{ effort: 'low', exclude: false }`; the record holds the fixture's thinking text, `reasoningTokens` 47 and `provider` "Sail Research"; `complete`'s result has exactly the keys it has today.
- The same answer without the option: payload `exclude: true`; the record's three fields are null.
- With the option and no reply log: payload `exclude: true`.
- With the option and effort `none`, the fake answer still carrying a `reasoning` text: payload `exclude: true`; the record has `reasoning` null and the answer's provider and count.
- With the option and no effort given (`default`): the payload has no `reasoning` key, as today; a thinking text in the answer is recorded.
- An answer whose `reasoning` is absent and whose `reasoning_details` holds two `reasoning.text` items: the record's text is the two texts joined by a blank line. An answer with neither: `reasoning` null, the count kept. An answer whose `message` has no `reasoning_details` list, or a list holding a non-object, or no `usage`: the call succeeds and the missing values are null.
- Ran out, thinking returned (third fixture): the first record has the cut-off thinking, `reasoningTokens` equal to the answer's `reasoning_tokens`, the provider, the raw body as `reply` and the exhausted message as today; the second request is sent with `{ effort: 'none', exclude: true }`; the second fake answer carries a `reasoning` text and its record still has `reasoning` null.
- A model that must think (the pattern of the existing mandatory-reasoning test after `:3871`): with the option and effort `none`, the first request is `{ effort: 'none', exclude: true }` and is answered by the mandatory-reasoning error; the second request is `{ effort: 'minimal', exclude: false }` and its record holds the thinking text.
- An HTTP error answer with the option set: its record, written through `#logBody`, has the three fields null.
- A thinking text that contains the API key: the key is not in the record.
- `captureReasoning: 'yes'` rejects with `TypeError` and no request is made; `client.stream({ ..., captureReasoning: true })` rejects with `TypeError` and no request is made (the pattern of `:411-420`).

`tests/reply-log.test.mjs`, beside the schema test (`:390-545`): a record appended with the three fields is written with them; a record appended without them has all three null.

`tests/scribe.test.mjs`, in the `describe` of `createLogicRefusalClient` (`:11888`): the helper's queue entries may carry `reasoning`, `provider` and `reasoningTokens`, which it puts into the fake answer in the shape of the first fixture. Two tests, each through the real service and the real client with the helper's log:
- `PedantService.checkTurn` with thinking on. The Pedant's default effort is `none`, so the test gives the campaign `sampling.pedant` with `reasoning: ReasoningEffort.Low` in the same `sampling` object in which that world sets `logicFallback` (`:11990-11992`), both slots together so that neither replaces the other. The sent payload of the check has `exclude: false`; its logged entry has the thinking text, the count and the provider.
- `BookPassService.runForScene` (the audit's default effort is `low`; no override): the same for the audit's first call.

`tests/book-pass.test.mjs`: one assertion that the options of the audit's own call, the first one `createFakeClient` records, carry `captureReasoning: true` (that client records options, not payloads; a repair call does not carry the option).

Files the orchestrator runs: `tests/openrouter.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/scribe.test.mjs`, `tests/book-pass.test.mjs`, `tests/format-repair.test.mjs`, then the remaining sibling suites.

## Task 2 — The reader's `--thinking`

### Modify `src/openrouter/ReplyLogReader.mjs`

1. `Settings`: `Flags.Thinking: '--thinking'`; a `UsageText` line after `--prompts`: `  --thinking                    Include the logged hidden thinking of a call`; `ThinkingLabel: 'Thinking:'`; `ThinkingTokensPrefix: ' think='`; `ProviderPrefix: ' via '`.
2. `parseArgs` (`:919-1068`): `Flags.Thinking` joins `booleanFlags`; a `thinking` boolean is parsed like `raw` and returned; the docblock's return type names it.
3. `formatTimeline(queryResult, options)` (`:645`): option `includeThinking = false`, validated as a boolean like the other two; the docblock names it.
4. Printing (`:808-903`). A call "has thinking" when its `reasoning` is a non-empty string.
   - Markdown: the per-call block is also printed when `includeThinking` and the call has thinking; inside it, after the raw reply block, `ThinkingLabel` and the thinking text in a fence from `#fenceForText`.
   - Plain: after the raw reply line, `${IndentFour}${ThinkingLabel} ${text}` when `includeThinking` and the call has thinking.
   - Without `includeThinking` nothing new is printed under a call.
5. `#formatCallCells` (`:1555`): after the tokens cell is built as today, whether it shows counts or the unavailable label, `${ThinkingTokensPrefix}${reasoningTokens}` is appended when the record's `reasoningTokens` is a number (zero included, so a call with thinking off reads ` think=0`), and `${ProviderPrefix}${provider}` when its `provider` is a non-empty string. Still eight cells.

### Modify `scripts/read-replies.mjs`

`formatTimeline` is given `includeThinking: parsed.thinking` (`:107-111`).

### Modify `README.md`

The list of the reader's flags at line 49 gains `--thinking`.

### Tests — `tests/reply-log-reader.test.mjs`, with `buildCallRecord`, `writeJsonlFile` and `createTempDir`

- A record with thinking, plain output: without the flag the thinking text is absent; with it, the `Thinking:` line holds the text and follows the raw line when `--raw` is also given.
- The same in markdown: with the flag alone the per-call block is printed and holds the fenced thinking; without the flag no block is printed for a call that has no error.
- The call line of a record with `reasoningTokens` 10500 and `provider` "Together" ends its tokens cell with ` think=10500 via Together`, in plain and in the markdown row; the row still has eight cells.
- A record built without the three fields prints exactly as `buildCallRecord()` prints today, with and without the flag.
- `parseArgs(['--thinking'])` returns `thinking: true`; given twice it is the duplicate-flag `RangeError`; `formatTimeline(result, { includeThinking: 'yes' })` is a `TypeError`.

Files the orchestrator runs: `tests/reply-log-reader.test.mjs`, `tests/reply-log.test.mjs`.

## Real check (after Task 2, before the hand-off)

No screen changes, so there is no browser check. The operator plays to a scene change on the built code with reply logging on. The orchestrator then reads the log: each Pedant record of those turns and the audit record of the scene hold the thinking text, the count and the provider; a Director or cast record holds three nulls; `node scripts/read-replies.mjs -c <campaign> --last 3 --thinking` prints the thinking. The first run that runs out after that is read and its cause is written to the ledger.

## Attack list (given to the implementer and the reviewer with each task)

1. A request of another stage, or of a client without a log, differs from today's.
2. The retry with thinking off asks for thinking text.
3. A malformed answer (no `message`, `reasoning_details` not a list, an item without `text`, `usage` missing) throws inside the new reading code and turns a good answer into a failed call.
4. The thinking text reaches a caller, a decision, the spend record or the book.
5. A secret in the thinking text is written to the log.
6. The reader's output for old records changes; `--thinking` prints something for a record without thinking; the markdown table gains or loses a cell.
7. The option is accepted by `stream()` and silently sends `exclude: false`.
