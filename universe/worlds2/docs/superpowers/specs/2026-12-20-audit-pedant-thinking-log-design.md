# Hidden Thinking of the Book Audit and the Pedant in the Reply Log — Design Specification

Date: 2026-12-20
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (`RP #40`, items 1 and 2: `GF-02`, `GF-15`), `docs/MAJOR-TASKS-LEDGER.md` (Book & Memory Correctness Fix Set)
Status: Approved by the operator 2026-12-20 ("yes"), with the twelve calls of section 9 standing. Builder check done and the real call run the same day (sections 12 and 3). Plan next. Nothing built.

## 1. Problem Statement

The scene-end book audit (`book_pass`) and the Pedant run with hidden thinking on. Sometimes one call spends its whole token budget on that thinking and returns no answer. The client then answers the same request again with thinking off.

What that costs, on the operator's own data (this PC, 2026-12-20): at turn `#305` the audit used 10,500 of 10,500 tokens on thinking; the retry without thinking wrote 36 rows into the book, 16 of them `TOLD`, where the three runs of that day that finished with thinking on wrote 3 to 6 rows and no `TOLD` row. Those rows go into the book unreviewed.

Nobody can say why that run thought three to six times longer than the others, because Worlds asks the provider to leave the thinking out of the answer and never stores it. This design makes the cause visible. It changes nothing about what happens when the thinking runs out; that is decided after the cause has been seen.

## 2. Operator Rulings (2026-12-20)

1. "A scribe doesn't relaly need thinking just to avoid crashing on random facts or repeatedlty restating the same. A pedant, needs thinking."
2. The book audit is a Pedant job: "Pedant." Thinking stays on for it.
3. On choosing a fallback for a run that runs out: "The main question is why it gets unaudited".
4. "Let's start from that. Let's make the cause visible."

## 3. Facts Read From the Code, the Logs and the Provider's Documentation (2026-12-20)

- Every request with thinking on is sent as `reasoning: { effort, exclude: true }` (`src/openrouter/OpenRouterClient.mjs:1663-1668`). No call asks for the thinking text and nothing stores it.
- OpenRouter's documentation (`openrouter.ai/docs/use-cases/reasoning-tokens`, read 2026-12-20) says of `exclude: true`: "The tokens are still billed and count against `max_tokens`." So the thinking is already paid for; leaving `exclude` off only adds the text to the answer.
- The same page gives two places for the text in a non-streamed chat completion: `choices[0].message.reasoning` (a string) and `choices[0].message.reasoning_details` (a list whose items are `reasoning.text` with `text`, `reasoning.summary` with `summary`, or `reasoning.encrypted` with unreadable `data`). It says some models return no thinking text. It does not name DeepSeek.
- **Seen on a real call (run by the operator 2026-12-20 with the command of section 10, `deepseek/deepseek-v4.1-flash-1214`, effort `low`, no `exclude`):** the answer's message has the fields `content`, `reasoning`, `reasoning_details`, `refusal`, `role`; `reasoning` is a string holding the thinking ("We need answer number only. Need compare 17*23=391, 19*21=399. ..."); `reasoning_details` holds items of type `reasoning.text`; `usage.completion_tokens_details.reasoning_tokens` was 47; `finish_reason` stop; `provider` "Sail Research". That is a third provider for the same model family, beside "Together" and "Doubleword" on the exhausted calls: OpenRouter serves these models from several providers, call by call.
- **Seen on a second real call (operator, 2026-12-20, the same request with `max_tokens: 20` so that it runs out):** `finish_reason` length, `content` null, `reasoning` a string holding the thinking up to the cut, `reasoning_details[0]` equal to `{ type: "reasoning.text", text: <the same string>, format: "unknown", index: 0 }`, 20 of 20 completion tokens counted as reasoning tokens, provider "Doubleword". So a run that runs out does hand back what it had thought so far.
- The raw answer of an exhausted call is already in the reply log, because that path logs the whole body. It shows the fields this design reads: top-level `provider` ("Together" for the audit at `#305`, "Doubleword" for the Pedant at `#192` and `#295`) and `usage.completion_tokens_details.reasoning_tokens` (10,500 of 10,500; 5,500 of 5,500), with `message.content` null.
- The Pedant calls `client.complete` at `src/scribe/PedantService.mjs:1553`; the audit at `src/scribe/BookPassService.mjs:590`. Both are non-streamed. Their format-repair calls go through `src/openrouter/FormatRepair.mjs:228`.
- A finished call is logged by `#logReply` (`OpenRouterClient.mjs:1806-1872`) through `ReplyLog.append` (`src/openrouter/ReplyLog.mjs:166-212`), which writes a fixed list of fields. An exhausted call is logged at `OpenRouterClient.mjs:825-833` with the raw body as its `reply`.
- The reply log is written only when reply logging is on (`WORLDS_LOG_REPLIES`); the client holds no log object otherwise. Files rotate at 10 MB and three are kept; a turn already logs its prompts, roughly 100,000 characters per call.
- The log has one reader besides `jq`: `scripts/read-replies.mjs` with `src/openrouter/ReplyLogReader.mjs`, which prints replies with `--raw` and prompts with `--prompts`. It ignores fields it does not know.
- `OpenRouterClient.complete` returns `{ text, refusal, refused, finishReason, usage, truncated, spendId, reasoningFallback, fallbackFromReasoning }` (`OpenRouterClient.mjs:944-971`). No caller reads thinking.
- `complete` passes its options untouched to `#completeInternal`; `#prepareRequest` (`:1477-1500`) takes a fixed list of options and ignores any other key; it also serves `stream()` (`:979`). The two retries re-enter `#completeInternal` with the same options and a changed effort: `none` after an exhausted run (`:917-920`), `minimal` for a model that refuses to run without thinking (`:892-895`).
- In the log the audit is `stage: scribe` with `action: book_pass`; the Pedant is `stage: pedant`. The reader's call line has eight cells that match the eight columns of its markdown table (`ReplyLogReader.mjs:156-171`, `:1552-1598`).

## 4. Goals, Non-Goals, Anti-Goals

**Goals**
- For every book audit call and every Pedant call, the reply log record holds the thinking text the provider returned, how many tokens the thinking used, and which provider served the call.
- The next run that runs out shows, in the log, what it was thinking when the budget ended.
- A run that finished and a run that ran out can be compared on the same fields.

**Non-goals**
- No change to what happens when thinking runs out. The retry with thinking off stays exactly as it is until the cause is known.
- No change to budgets, models, effort levels or prompts.
- No other stage (Director, Narrator, cast, Scribe intake, world-state audit, brain round) is touched.
- Nothing is shown in the app. The thinking is read from the log.
- The thinking is not returned to the Pedant or the audit code and is not used for any decision.

**Anti-goals**
- A change that alters what these two checks write to the book or file as findings.
- A request that costs more tokens than today.
- Thinking text requested when there is no log to put it in.

## 5. Approaches

1. **Ask for the text and store it (chosen).** These two calls stop asking the provider to leave the thinking out; the client reads the text from the answer and writes it to the call's log record with the token count and the provider name. Smallest change; uses what is already paid for.
2. **Stream the two calls and record thinking as it arrives.** Would also show partial thinking of a call that is aborted. Both calls are non-streamed today; this would rewrite how they are called for a case that has not been seen. Not chosen.
3. **Record only the numbers (thinking tokens, provider) for every call.** Cheap, and would show whether running out follows a provider, but not what the model was doing. Not enough alone; the two numbers are included in approach 1 for these two checks.

## 6. Shared Contract Matrix

| Contract | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Request option `captureReasoning` of `OpenRouterClient.complete` | `PedantService`, `BookPassService` | `OpenRouterClient.#prepareRequest` (sets `exclude`) | none | none | client tests read the sent payload |
| Reply-log call record: new fields `reasoning`, `reasoningTokens`, `provider` | `OpenRouterClient` (`#logReply`, exhausted path) | `ReplyLog.append` (writes them); `ReplyLogReader` (prints `reasoning` on request); `jq` | log files only; old records lack the fields and read as absent; `SchemaVersion` stays 1, since nothing is renamed or removed | `scripts/read-replies.mjs` gains `--thinking` | reply-log tests; reader tests; the first real turn |
| Answer of `complete` to its callers | unchanged | unchanged | none | none | existing tests stay green |

## 7. Backend

### 7.1 `OpenRouterClient` (`src/openrouter/OpenRouterClient.mjs`)

- `complete` accepts `captureReasoning` (boolean, default `false`; any other type is a `TypeError`, checked in `#prepareRequest` beside the other option checks). `stream()` refuses `captureReasoning: true` with a `TypeError`: nothing reads thinking from a stream.
- The request asks for the thinking text only when all three hold: `captureReasoning` is true, the client has a reply log (`#replyLog` is not null), and the call's effort is not `none`. `exclude` is then `false`; in every other case it is `true`, as today. So the retry with thinking off never asks for thinking text, and the `minimal` retry of a model that must think does.
- From the answer the client reads:
  - the thinking text: `choices[0].message.reasoning` when it is a non-empty string; otherwise the `text` of every `reasoning.text` item of `choices[0].message.reasoning_details`, in order, joined by blank lines; otherwise null. Both forms were seen on the real call of section 3. Summary and encrypted items, which the documentation lists and no real call has shown, are not read.
  - `usage.completion_tokens_details.reasoning_tokens` when it is a number, otherwise null;
  - top-level `provider` when it is a non-empty string, otherwise null.
- These three values go to the log record at the two places that log an answer with content: the finished path (`:849-856`) and the exhausted path (`:825-833`). The exhausted path keeps logging the raw body as `reply`, as today, so its record holds the thinking twice (call 8 of section 9). The paths that log through `#logBody` (HTTP error, malformed body, missing content) are not changed.
- The thinking text passes through the same secret redaction as the reply text. The provider name is stored as given.
- The value `complete` returns does not change.

### 7.2 `ReplyLog.append` (`src/openrouter/ReplyLog.mjs`)

The call record gains three fields, each null when not given: `reasoning` (string), `reasoningTokens` (number), `provider` (string). Calls of other stages are logged with all three null.

### 7.3 Callers

`PedantService` (`:1553`) and `BookPassService` (`:590`) pass `captureReasoning: true`. `FormatRepair` is not changed, so a format-repair call of either check is logged without thinking (call 3 of section 9).

### 7.4 Reader

`ReplyLogReader` gains `--thinking`, a flag of its own beside `--raw` and `--prompts`, passed on by `scripts/read-replies.mjs`. With it, a call that has a `reasoning` text prints that text under the call, after the raw reply when `--raw` is also given, in both the plain and the markdown output; such a call gets its per-call block even when neither `--raw` nor `--prompts` is given. Without the flag nothing new is printed under a call. The call line keeps its eight cells: when a record has `reasoningTokens` or `provider`, they are appended to the tokens cell, so the line of a record without them is unchanged. `--json` prints records as they are, new fields included.

## 8. Edge Cases

| Case | Result |
|---|---|
| Reply logging is off | The request is sent exactly as today (`exclude: true`) |
| The provider returns no thinking text although it thought | `reasoning` null, `reasoningTokens` above zero: the pair shows the text was withheld |
| The provider returns only a summary or encrypted thinking | `reasoning` null, with the token count showing that it thought |
| Thinking is off for the call (`none`), including the retry after an exhausted run | Sent with `exclude: true` as today; `reasoning` null, `reasoningTokens` zero or null |
| A model that must think is retried at `minimal` | That retry thinks, so its text is asked for and recorded |
| The option is given to `stream()` | `TypeError` |
| The call runs out of budget | The record holds the whole thinking, `reasoningTokens` equal to the budget, and the raw body as today |
| The call fails for another reason (HTTP error, missing content) | Logged as today; no thinking fields |
| A stage other than these two | Sent and logged as today |

## 9. Calls Made by the Author (not operator rulings; strike any)

1. The thinking is asked for only when reply logging is on.
2. The log's `SchemaVersion` stays 1; the three fields are additions.
3. Format-repair calls of the two checks are not covered in this step.
4. The token count and the provider name are recorded for these two checks only, not for every stage.
5. The reader gets a `--thinking` flag, so the log's own tool can show what was added.
6. The whole thinking is stored, with no cut. An exhausted audit run adds about 10,500 tokens of text to a log that rotates at 10 MB.
7. The option is named `captureReasoning`; the code calls the thing "reasoning" everywhere, the operator calls it thinking.
8. An exhausted call's record keeps the raw body as its `reply`, as today, and also gets the thinking in `reasoning`. The thinking is therefore stored twice in that one record; nothing that reads `reply` today changes.
9. Any call of the two checks that thinks is recorded, the `minimal` retry included; only a call with thinking off is not asked for text.
10. `stream()` refuses the option instead of ignoring it.
11. In the reader the two new values go into the existing tokens cell; no column is added to the table.
12. "No other stage is touched" means behaviour: the log line of every stage gains the three fields, empty.

## 10. Verification

- **A real call first, run by the operator (his key), before the plan is written. Done 2026-12-20 for `deepseek/deepseek-v4.1-flash-1214`; its result is in section 3 and the tests' fake answers copy that shape (`message.reasoning` as a string, `reasoning_details` with `reasoning.text` items, `provider`, `usage.completion_tokens_details.reasoning_tokens`). Not run for `deepseek/deepseek-v4.1-flash-1017`.** As specified: one small request to `deepseek/deepseek-v4.1-flash-1214` with `reasoning: { effort: "low" }` and no `exclude`, printing only the names of the answer's message fields, the item types of `reasoning_details`, the first characters of the thinking, the provider and the thinking token count. It decides which fields section 7.1 reads and what the tests' fake answers look like. A second run on `deepseek/deepseek-v4.1-flash-1017` (the Pedant's model) covers the other provider. The command, given to the operator 2026-12-20 (his key in `OPENROUTER_API_KEY`; it sends one arithmetic question):

  ```bash
  curl -s https://openrouter.ai/api/v1/chat/completions \
    -H "Authorization: Bearer $OPENROUTER_API_KEY" -H "Content-Type: application/json" \
    -d '{"model":"deepseek/deepseek-v4.1-flash-1214","messages":[{"role":"user","content":"Which is larger, 17 times 23 or 19 times 21? Answer with the number only."}],"reasoning":{"effort":"low"},"max_tokens":2000,"usage":{"include":true}}' \
    | jq '{provider, finish: .choices[0].finish_reason, messageKeys: (.choices[0].message | keys), thinkingStart: ((.choices[0].message.reasoning // "") | .[0:200]), detailTypes: [(.choices[0].message.reasoning_details // [])[] | .type], thinkingTokens: .usage.completion_tokens_details.reasoning_tokens}'
  ```
- **Tests** (code first, then tests; isolated, no application database): the client sends `exclude: false` only for a call with the option, a log and an effort other than `none`, and `exclude: true` otherwise, the retry with thinking off included; a finished answer and an exhausted answer in the shape the probe showed land in the log record with the three fields; an answer without thinking text logs null; a secret in the thinking is redacted; `stream()` refuses the option; the reader prints the thinking with `--thinking` and not without, and its call line is unchanged for a record without the new values. That the two checks pass the option: for the Pedant, read from the sent payload and the logged record with the real-client helper of `tests/scribe.test.mjs` (`createLogicRefusalClient`, which has a log); for the audit, `tests/book-pass.test.mjs` uses a client double that sees only the options given to `complete`, so the option is asserted there and the payload through the same real-client helper. The existing assertions of `exclude: true` in `tests/openrouter.test.mjs` and `tests/scribe.test.mjs` (clients without a log, or calls without the option) stay as they are.
- **Suites:** `tests/openrouter.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/scribe.test.mjs`, `tests/book-pass.test.mjs`, and the sibling suites the Worlds rules require after a shared contract change (`tests/http.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`).
- **Real app:** the operator plays to a scene change on the built code. The Pedant record of each turn and the audit record of the scene are then read from the log: the thinking text is there, the counts and the provider are there. No screen changes, so there is no browser check.
- **Afterwards, not part of this build:** when a run next runs out, its record is read and the cause goes to the ledger; the question of what an exhausted run should do is then put to the operator.

## 11. Suggested Tasks (for planning)

1. The client option, the three log fields, the two callers, and their tests.
2. The reader's `--thinking` flag and its tests.

## 12. Builder Check (2026-12-20)

A fresh reviewer read this document as a builder against the code. Every line reference held. What it found, and where it went:
- **Settled from the code and written in above:** the full return value of `complete`; the audit's log identity (`stage: scribe`, `action: book_pass`); `#prepareRequest` serving both `complete` and `stream()` and ignoring unknown keys; the retry with thinking off carrying the option, so the text is asked for only when the effort is not `none`; the paths through `#logBody` staying as they are; the audit's test double seeing options and not payloads.
- **Settled by the author as calls 8 to 12 of section 9:** the thinking stored twice in an exhausted record; the `minimal` retry recorded; `stream()` refusing the option; the reader's tokens cell; what "not touched" means.
- **Left to the plan:** the payload key names and item types as `Settings` constants; the typed docblocks of `complete`, `#prepareRequest`, `#logReply` and `ReplyLog.append`.
- **Open for the operator:** nothing beyond the approval of this document. The real call of section 10 was run the same day and its result is written into sections 3 and 7.1.

## 13. Amendments at Plan Time (2026-12-20)

1. **When the text is read (sharpens section 7.1).** The thinking token count and the provider are read from the answer whenever the option is set. The thinking text is read only when the sent request did not exclude it: either `exclude` was `false`, or the call's effort was left at its default, in which case Worlds sends no `reasoning` block at all, today as before. A request that excluded the text logs `reasoning` null whatever the answer carries.
2. **`README.md` (adds to section 6).** Its paragraph on the reply log and the reader (line 49) names the three fields and the new flag.
3. **The exhausted path with the text returned (confirms section 8).** The operator's second real call showed `content: null` there, so the client still recognises the run as exhausted.
