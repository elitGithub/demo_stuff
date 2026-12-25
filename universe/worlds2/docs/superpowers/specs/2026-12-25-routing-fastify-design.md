# Worlds2 Routing on Fastify: Design

- **Date:** 2026-12-25
- **Status:** Approved by the operator 2026-12-25 ("Yes just go"), with rulings R1 to R5 as recommended (section 12). Builder check done and folded in the same day. Nothing is built and no dependency is installed.
- **Scope:** `universe/worlds2/src/http/` and the tests that reach it. `universe/worlds/` is never touched.
- **Baseline:** worlds2 equals worlds commit `43d9d4b` (checked file by file, 2026-12-25) plus this document and the ledger section.
- **Line numbers** in this document were read before the baseline refresh. In `src/http/Router.mjs` every line from 383 on is now three lines later (8,104 lines; `handle()` starts at 1524). The plan carries the current numbers.

## 1. Intent

The operator, 2026-12-25:

- "Make a copy of worlds as Worlds2, and work there. I expect a 1-1 copy of the functionality."
- "First, routing: make it smaller. Whatever we can find a dependency that can handle it better, we should. If someone built a library that does what we do better, we shouldn't write it by hand."
- "worlds2 will run on a local copy only (not R2) until we're satisfied that its actually working perfectly then it will replace worlds."

Why: the source files are too large to work in. A language change does not shrink them; the size comes from structure. `Router.handle()` is one method of about 4,970 lines.

Reading of "1-1" (the assistant's wording; the operator answered "OK"): the browser client is untouched, and the existing HTTP tests pass unchanged, status codes and error texts included.

## 2. Prior rulings and rules that apply

| Source | Rule | Effect here |
|---|---|---|
| `docs/superpowers/specs/2026-11-24-worlds-poc-design.md`, decision 1 | Zero-dependency Node 24 | Reversed for worlds2 by the 2026-12-25 instruction. Each dependency is still approved by name. |
| `docs/MAJOR-TASKS-LEDGER.md`, "Strict TypeScript Migration (Then Evaluate NestJS)", ruled 2026-12-08 | Queued, not brainstormed | Not part of this design. NestJS can run on Fastify (not re-checked in this session), so this choice does not close that evaluation. |
| `AGENTS.md` (worlds2 copy) | A plan touching `Router` needs an adversarial plan review before Task 1; test files run one at a time under the `prlimit` line | Applies to the plan. |
| Root `CLAUDE.md`, security law | Validate input, CSRF on every mutation, rate-limit entry points, serve private files through authorized routes | Every guard of the old router is kept (section 7). |
| Operator feedback on record | A rewrite keeps every safety behaviour of the code it removes; adding, removing or weakening a security guard is the operator's ruling; no invented numbers, caps or mechanisms | Guards are listed one by one; two of them are rulings R2 and R3; this document contains no new limit. |

## 3. What exists today

Measured on `src/http/Router.mjs` in the worlds2 copy, 8,101 lines:

| Part | Lines | Content |
|---|---|---|
| Static constants | 66 to 1204 | Texts, key lists, and the segment index and segment count constants used by the matching |
| Constructor, `setPort` | 1205 to 1520 | Option validation, private state |
| `handle()` | 1521 to about 6491 | Guards, static files, rate limit, then one if-chain over every route |
| Private helpers | 6499 to 8101 | 58 methods |

Counts inside the file: 324 lines mention `segments`; 73 method-not-allowed sites; 69 body reads; 70 allowed-key checks; 220 hand-built HTTP errors; 184 `#sendJson` calls; 50 campaign-lock sections; 5 server-sent-event streams.

Other files in `src/http/`: `Security.mjs` (393 lines: CSRF token, Host and Origin checks, JSON body reader, static file resolver, secret redaction, security headers), `RateLimiter.mjs` (105), `SseStream.mjs` (145).

Who uses them: `src/server.mjs` constructs `Router` and calls `router.handle(request, response)` from `http.createServer`. No script imports the HTTP layer. Tests: most go through `WorldsServer.create` plus `fetch` (471 `fetch` calls); eleven sites call `router.handle` directly, nine of them inside a real `http.createServer`, two with hand-built objects (section 9).

### 3.1 What one request goes through today, in order

1. Host header must be `127.0.0.1:<port>` or `localhost:<port>`, else 403.
2. URL must start with `/`, not `//`, contain no backslash, CR, LF or NUL, else 400 "Bad request URL."; a URL that does not parse gives 400 "Malformed request URL.". Everything after this step works on the parsed URL's `pathname`, which is normalised: `/api/x/../health` is `/api/health` and answers 200 today.
3. Method must be GET, POST, PUT, PATCH or DELETE, else 405. HEAD and OPTIONS therefore get 405.
4. POST, PUT, PATCH, DELETE need a valid loopback Origin and the CSRF token header, else 403.
5. A path outside `/api`: only GET (else 405). `/` and `/index.html` return `index.html` with the CSRF token written in. Any other path goes through `Security.resolveStaticFile` (traversal, encoded slash and backslash, NUL, symlink escape), returns 404 if it resolves to nothing or to `index.html`, else the file with its content type and the security headers. Static files are not rate limited.
6. Each path segment is percent-decoded; a bad encoding gives 400 "Malformed URL path encoding.", a NUL gives 400 "Invalid URL path segment.".
7. Rate limit: bucket `llm` for the POST routes that call a model (a 57-line expression, lines 1641 to 1697), bucket `api` for everything else, no limit for `GET /api/campaigns/:id/bookkeeping`. Over the limit gives 429 with `Retry-After`.
8. The if-chain: first matching path wins; a matched path with an unsupported method gives 405 "Method not allowed."; no match gives 404 "Not found.".
9. Inside a route, in a route-specific order: campaign checks, body read (`Security.readJsonBody`, default limit 256 KiB, per-route limits and `allowEmpty`), allowed-key and type checks, campaign lock, store or service call, response.
10. Every JSON response carries the five security headers and `Content-Type: application/json; charset=utf-8`.
11. Errors: the status comes from `error.statusCode`, else 409 for `ConflictError` and two SQLite messages, else 400 for `TypeError` and `RangeError`, else 500. Status 500 and above is logged unless already logged or aborted. The message is redacted (API key, R2 secrets, per-request extra secrets). A 413 adds `Connection: close`. If headers were already sent the response is just ended.
12. Streams: `SseStream` over the raw response; client disconnect and server shutdown abort the model call through `AbortController`.

## 4. Goals, non-goals, anti-goals

**Goals**

- The if-chain is replaced by a route table on a library. Each resource's routes live in their own file.
- Every observable behaviour in section 3.1 is kept.
- Each hand-written piece is replaced by the library where the library does the same thing; where the library behaves differently, the operator rules.

**Non-goals**

- TypeScript, the front end, `SqliteStore`, `TurnEngine`.
- Any change to an endpoint, payload, status code or message.
- R2 for worlds2. The worlds2 `.env` is the operator's and leaves the four R2 variables blank.

**Anti-goals** (a failure even if tests pass)

- A behaviour difference that first shows up in play.
- A guard that is lost or weakened without a ruling.
- A test edited so that changed behaviour passes.

## 5. Approaches

| Approach | What it replaces | Trade-off | Verdict |
|---|---|---|---|
| **Fastify 5.12.10** | Matching, method dispatch, 404, error funnel, per-route configuration now; body reading and schema validation in stage 2 | Largest dependency (15 direct dependencies). Hands handlers the raw Node request and response, so `SseStream` and the abort wiring move unchanged. `fastify.routing(req, res)` lets `Router.handle` stay the entry point. | Picked by the operator's "OK" on 2026-12-25 |
| Hono 5.0.5 with `@hono/node-server` | Matching, streaming helper, validator hooks | Works on web-standard `Request` and `Response`. The streaming, abort and body code would be rewritten, which is where a silent difference costs paid model calls. | Rejected |
| Express 5.3.0 | Matching, middleware | No validation. Nothing it does here that Fastify does not. | Rejected |
| `find-my-way` 9.11.0 alone (the router inside Fastify) | Matching only | Smallest change, but stage 2 would need a second library for bodies and validation. | Rejected |

Versions are the registry's on 2026-12-25. Facts about Fastify below were read from the documentation shipped in the 5.12.10 package.

## 6. Design

### 6.1 Two stages

- **Stage 1, dispatch (this design, one plan):** the if-chain becomes Fastify routes in per-resource files. Handlers keep their logic and keep reading the body with `Security.readJsonBody` at the same point as today. This stage changes where code lives and how a request reaches it, nothing else.
- **Stage 2, bodies and validation (outlined in section 10, own design after stage 1 lands):** Fastify reads the body and validates it against a per-route JSON Schema. This is where most of the line reduction is, and where the open questions about error texts are.

The split is the assistant's call: each stage then carries one kind of risk, and stage 1 can be proven by the unchanged tests alone.

### 6.2 The `Router` class stays as the entry point

`Router` keeps its constructor options, its option validation and its errors, `setPort(port)`, and `handle(request, response)`. `src/server.mjs` does not change. `handle` does, in this order:

1. Steps 1 to 6 of section 3.1, as they are today, on the raw request. They stay hand-written and stay in front of the library: they are the security boundary, and keeping them first keeps their order and their responses independent of the library's lifecycle. (Step 5, static files, is ruling R2.) They keep answering through `#sendJson` on the raw response.
2. Builds one per-request context: method, normalised `pathname`, the `URLSearchParams`, the extra-secrets list and the sync-error flag (the local variables of today's `handle`). It is tied to the raw request and exposed on the Fastify request in `onRequest`.
3. Awaits the Fastify instance's `ready()` (once) and calls `fastify.routing(request, response)`.

The library must route on the same normalised path the guards checked, not on the raw `request.url`. Fastify's `rewriteUrl` option does this: it runs inside `fastify.routing` before matching (read in the 5.12.10 source) and returns the normalised `pathname` plus the query string.

Errors thrown in steps 1 and 2 are answered as today, by the same shared error-answer class the Fastify error handler uses (6.8), so the mapping exists once and is called from two places.

### 6.3 Fastify instance

| Setting | Value | Reason |
|---|---|---|
| Logger | off (default) | `ServerLog` with its redaction stays the only log |
| `exposeHeadRoutes` | `false` | No HEAD route exists today |
| Router options `caseSensitive`, `ignoreTrailingSlash`, `ignoreDuplicateSlashes`, `useSemicolonDelimiter` | library defaults (`true`, `false`, `false`, `false`) | Same as the chain: exact, case-sensitive segments |
| Router option `maxParamLength` | a value that never triggers | The library default is 100 characters, after which it answers "not found"; the chain has no segment length limit. The assistant's call; the plan states the value and how it was checked. |
| Content-type parsers | all removed, one catch-all that leaves the stream unread | Documented pattern. Handlers read the raw stream themselves in stage 1. Fastify never parses GET, and skips unparsed DELETE bodies, which also leaves the stream unread. A parser registered without `parseAs` gets the stream directly and Fastify applies no body limit to it (read in the 5.12.10 source), so the limits in `Security.readJsonBody` stay the only limits. |
| `rewriteUrl` | returns the normalised path and query from the per-request context | Section 6.2 |
| Fastify's own HTTP server | never listens | `WorldsServer` keeps its own `http.createServer` |

Hooks and handlers on the instance:

- **`onRequest`:** sets the five security headers on the reply; exposes the per-request context of 6.2; from build step 4 on, applies the rate limit (6.6). Fastify's error path removes only `content-type` and `content-length` from headers already set (read in the source), so the security headers reach error replies; check 7 of section 8 confirms it.
- **Not-found handler:** 404 `{ "error": "Not found." }`.
- **Error handler:** step 11 of section 3.1, through the shared error-answer class.

### 6.4 Route registration

- One class per resource, one file each, under `src/http/routes/`. A class registers its routes on the Fastify instance; each handler is a public method of that class, referenced from the registration. (The assistant's reading of the code laws: a handler method referenced once from the route table is not a single-caller private helper. Listed in section 12 to strike.)
- **Every path registers all five methods.** Supported methods get their handler; the others get the shared 405 answer. Reason: the chain answers 405 for a matched path with another method, and the library keeps one tree per method, so without this a request such as `PATCH /api/campaigns/:id/turns/last` would match `PATCH .../turns/:turnId` with the id "last".
- **Enumerated last segments become static paths, one per value** (for example `retire`, `restore`, `keep`), so an unknown value is a 404 as today.
- Static segments win over parameters in the library, which matches the order of the chain everywhere two patterns overlap (`turns/regenerate`, `turns/last`, `turns/preview` against `turns/:turnId`; `scene-images/draft` and `render` against `:imageId`; `campaigns/from-wizard` against `campaigns/:campaignId`; `world-templates/restore-starters` against `:templateId`).
- **Every route states its rate bucket.** Registering a route without one throws at startup, so a model route can never fall back silently to the looser `api` limit.
- The plan carries the full endpoint table with, for every path: supported methods, rate bucket, response kind (JSON, stream, or chosen by the `Accept` header as the two world-state preview routes do), body options, and the expected status for an unsupported method and for an unknown enumerated value, each read from the old branch.

### 6.5 Handler conversion rules

Handlers move with their logic unchanged. The mechanical substitutions:

| Today | After |
|---|---|
| `segments[n]` | `request.params.<name>` |
| `searchParams` | the per-request `URLSearchParams` |
| `Security.readJsonBody(request, options)` | the same call on `request.raw`, at the same point in the handler |
| `this.#sendJson(response, status, payload, extraHeaders)` then `return` | `reply.code(status).headers(extraHeaders).send(payload)` then `return`; the route handler itself ends with `return reply` |
| `this.#sendMethodNotAllowed(response)` and the surrounding method checks | removed; registration does it |
| `throw this.#createHttpError(status, message)` | unchanged; lands in the error handler |
| Avatar and scene-image file responses | `reply` with the same status, headers and bytes |
| `#runSseStream(request, response, ...)` | unchanged logic on `request.raw` and `reply.raw`; `reply.hijack()` is called immediately before the stream opens, so a refusal before that point (for example a busy campaign) is still a JSON error |

The reply object is never returned from inside a lock or abort-controller callback. A Fastify reply can be awaited and then resolves only when the response is fully sent, and rejects if the socket dies; returning it from those callbacks would hold the campaign lock and the controller until then and turn a client disconnect into an error. Today the send is fire-and-forget, and it stays so.

Group constants move with their group. The segment index and segment count constants and the 57-line LLM-route expression are deleted.

### 6.6 Rate limit

One `onRequest` hook calls the injected `RateLimiter.consume(bucket, clientKey)` with the same client key rule and the same 429 answer. The bucket comes from the matched route's configuration: `llm`, `api`, or none for `GET /api/campaigns/:campaignId/bookkeeping`. Unsupported-method registrations state `api`. A not-found request has no route configuration, so the hook names `api` for it explicitly, as today. (`RateLimiter` itself is ruling R3.)

Until build step 4 the rate limit stays where it is, in `Router.handle` with the old expression, and the hook does not limit; step 4 moves the bucket choice and the call together, so no request is ever counted twice.

### 6.7 Route groups

Sizes are the chain lines each group occupies today.

| Proposed class | Paths (all under `/api`) | Chain lines today |
|---|---|---|
| `CoreRoutes` | `health`, `settings`, `protocol/defaults`, `protocol/world-defaults`, `models`, `models/refresh`, `sync/save` | 296 |
| `GeneratorRoutes` | `generator/<name>`, `campaigns/:campaignId/generator/<action>` | 225 |
| `CampaignRoutes` | `campaigns`, `campaigns/from-wizard`, `campaigns/:campaignId`, `.../bookkeeping`, `.../protocol`, `.../save-as-world-template` | about 420 |
| `CharacterRoutes` | `.../characters`, `.../characters/:characterId`, `.../entries` and entry actions, `.../avatar`, `.../avatar/generate`, `.../save-to-library` | about 550 |
| `BrainRoutes` | `.../brain` and its sub-paths, `.../brain/rounds` (stream) | 200 |
| `SceneImageRoutes` | `.../scene-images`, `draft`, `render`, `:imageId`, `:imageId/file` | 223 |
| `TurnRoutes` | `.../turns` (stream), `preview`, `regenerate` (stream), beat regenerate (stream), `last`, `:turnId`, `.../flashback/start`, `.../flashback/end` | 338 |
| `MemoryRoutes` | `.../memory`, `memory/update`, `memory/book-pass`, `memory/tell`, `memory/muse`, `.../book/conceal`, `.../muse/replies` | 764 |
| `FindingRoutes` | `.../findings`, `findings/dismiss-all`, `findings/:findingId/resolve` | 101 |
| `LoreRoutes` | `.../glossary`, `.../hooks`, `.../encounter-npcs` and their items | about 250 |
| `WorldStateRoutes` | `.../items`, `.../relationships` with `facets` and `milestones`, `.../pacts`, `.../world-state/migrate/<action>`, `.../world-state/restructure-relationships/<action>` | 891 |
| `LibraryRoutes` | `library/world-templates...`, `library/characters...` with avatars | 365 |
| `BuilderDraftRoutes` | `builder/drafts`, `:draftId`, `:draftId/duplicate` | 102 |

`WorldStateRoutes` and `MemoryRoutes` are the two largest. Whether they split further by resource is settled in the plan, from their real size after conversion.

### 6.8 Shared pieces

From the call matrix of the 58 private helpers (callers counted per group):

| Proposed shared class | Members moved from `Router` | Used by |
|---|---|---|
| `CampaignGate` | `requireCampaign`, `requireEnsembleCampaign`, `requireIdleCampaign`, `withCampaignLock`, `awaitCampaignBookkeeping`, `abortCampaignBookkeeping`, and the three lock state collections, which stay private to it. The campaign delete branch reads the active-operation count three times and sets the deleting mark directly today; those become gate members (count read, begin delete, end delete). | 12 groups |
| `RequestChecks` | `createHttpError`, `assertAllowedKeys`, `parseIntParam`, `parseCursorParam`, `requireFound`, `assertCharacterIdentity`, `assertSceneStateStyles` | 13 groups |
| `StreamRunner` | `runSseStream`, `runWithAbortController`, the active-controller set | 7 groups |
| `ErrorAnswer` | `mapErrorStatusCode` and the catch logic of `handle` (status, logging rule, redaction, 413 header, "headers already sent" rule) | `Router.handle`, the Fastify error handler, `StreamRunner` |
| `AvatarResponder` | `sendAvatarBlob`, `readValidatedAvatarUpload`, `generateAvatarImage` | characters, scene images, library |
| `BookSync` | `syncCharacterInBook`, `syncCharacterSubjectInBook` | campaigns, characters |
| `ModelChecks` | `validateAndCheckSlotModels`, `assertModelsAvailable` | core, campaigns, turns, memory |
| `SecretRedactor` | `redactMessage` | bookkeeping, memory, scene images (with extra secrets), streams, `ErrorAnswer` |

Helpers used by one group only move into that group's class. A helper left with a single caller after the move is inlined, per the code laws. `#sendMethodNotAllowed` disappears. `#sendJson` stays in `Router` for the guard block only. Class names are proposals; the plan fixes names and signatures.

### 6.9 Build order

1. Baseline: dependencies installed on the operator's approval of the exact command; every HTTP-reaching test file run once on the untouched copy, one file at a time, results recorded.
2. Skeleton: the Fastify instance inside `Router`; `handle` does its guards and its rate limit as today and calls `fastify.routing`; the instance has no routes. Its not-found handler calls `reply.hijack()` and runs the old chain on the raw request and response, handing it the per-request context, so the old chain writes the response exactly as it does now. All tests pass with zero routes moved. The checks of section 8 are made here.
3. One route group per task: the group moves to its class and its branches leave the old chain. The full HTTP suites pass after every task.
4. Last: the rate limit (bucket choice and call) moves from `handle` to the `onRequest` hook and route configuration, the old chain and its constants are deleted, the not-found handler becomes the plain 404.

No file is deleted in stage 1: `Router.mjs`, `Security.mjs`, `RateLimiter.mjs` and `SseStream.mjs` all remain.

## 7. Guard and behaviour parity

| # | Old behaviour (section 3.1) | After stage 1 |
|---|---|---|
| 1 to 4 | Host, URL shape, method allowlist, Origin and CSRF | Same code, same place: `Router.handle`, before the library |
| 5 | Static files and `index.html` token | Same code, same place (R2) |
| 6 | Segment decoding errors | Same code, same place; parameter values then come from the library's own decoding (section 8, check 1) |
| 7 | Rate limit, two buckets, one exempt route | Same `RateLimiter`, called from `onRequest`, bucket from route configuration (R3; difference D2) |
| 8 | 404, 405, first match wins, on the normalised path | Library matching on the same normalised path (`rewriteUrl`) plus the all-methods rule |
| 9 | Order of checks inside a route | Unchanged; handlers keep their statement order |
| 10 | Security headers and JSON content type | Set in `onRequest`; Fastify sends the same content type string (difference D1) |
| 11 | Error mapping, logging (method and normalised path, never the query string), redaction, 413 `Connection: close`, "headers already sent" rule | Same code in `ErrorAnswer`, called from `Router.handle` and from the Fastify error handler |
| 12 | Streams and abort | `SseStream` unchanged |

### Known differences, to accept or strike

- **D1, transport framing:** Fastify sends JSON with a `Content-Length` header; today the response is chunked. Same status, headers and bytes otherwise.
- **D2, rate bucket of unknown generator paths:** today any POST under `/api/generator/` or `/api/campaigns/:id/generator/` counts against the `llm` bucket even when the path does not exist; after stage 1 a non-existent path counts against `api`. Existing generator routes are unchanged.
- **D3, anything the checks of section 8 turn up.** Each is brought to the operator before the first group moves.

## 8. Checks made before any group moves

Each is answered by a test on the skeleton (build step 2) that sends the same request to the old chain and to a Fastify route and compares what the handler receives:

1. Parameter decoding: plain, space, percent, encoded slash, non-ASCII.
2. Empty segment, in the middle (`/api/campaigns//characters`) and at the end (`/api/campaigns/`): 404 on both, and no handler runs with an empty id.
3. A parameter longer than 100 characters reaches the handler.
4. The catch-all parser leaves the body stream unread for POST, PUT, PATCH and DELETE, with an absent, a valid and a malformed `Content-Type` header; a body over a route's limit gives the old 413 and text.
5. `onRequest` runs for not-found and for unsupported-method requests, so the rate limit and headers apply to them.
6. An error thrown before the stream opens is a JSON error; one thrown after is a stream event, as today.
7. The five security headers are on success, error, not-found and unsupported-method replies.
8. Dot segments: `/api/x/../health` and `/api/./health` answer as today.

A check that fails is a finding for the operator, not something the builder works around.

## 9. Tests

- **Unchanged:** every test that reaches the router through a real server. That is all of `tests/http.test.mjs` except one test, and all of `flashback-http`, `http-beat-regenerate`, `library-http`, `builder-drafts-http`, `scene-images-http`, `avatars`, `relational-knowledge`, `relationship-restructure`, `ui`.
- **Unit tests of `Security`, `RateLimiter`, `SseStream`:** unchanged, since the classes stay (given R2 and R3).
- **One test must change:** `SERVER_LOG_HTTP_SUITE.TestRouterRoutes` (`tests/http.test.mjs`, starts at line 11746) hands `router.handle` hand-built request and response objects at lines 11984 and 12011. Fastify needs real ones. Both calls become real loopback requests and every log assertion is kept. The second call starts with `headersSent: true` to drive the "error after headers were sent" branch; no outside request can put a real response in that state, so that branch is tested directly on `ErrorAnswer` with the same hand-built response (ruling R4).
- **New tests**, written after the code and built to break it: the checks of section 8; an unsupported method on every path and an unknown value on every enumerated segment, generated from the endpoint table; the rate bucket of every route; HEAD and OPTIONS.
- Tests use temporary databases only. Files run one at a time under the `prlimit` line in `AGENTS.md`.

## 10. Stage 2 outline (own design later)

- Fastify reads the body, with one parser and a per-route size limit; `Security.readJsonBody` goes.
- A JSON Schema per route (the validator ships inside Fastify) replaces the 70 allowed-key checks, the 39 integer and cursor parameter parsers and the field type checks. The old error texts are kept through per-rule messages.
- Open then, not now: which error wins when a request is wrong in several ways (today the order of statements decides); Fastify's JSON parser refuses `__proto__` keys by default, which the current reader does not; whether body errors may come before campaign checks.

## 11. Seam matrix

| Contract | Producer | Consumer | Persistence, migration | Templates, importers, UI | Verification |
|---|---|---|---|---|---|
| HTTP surface (paths, methods, payloads, statuses, texts) | Route classes | `public/api.mjs` (untouched), the test suites | None: no schema or stored data changes | None: `scripts/` does not import the HTTP layer | Unchanged suites after every task; new tests of section 9 |
| `Router` constructor options, `setPort`, `handle` | `src/server.mjs`, tests | `Router` | None | None | The 18 direct constructions in tests still pass |
| Dependencies | `package.json`, lockfile | `README.md` requirements line | None | None | Operator approves the install command |

## 12. Rulings

**Ruled by the operator 2026-12-25, all as recommended:** R1 option (a), done the same day against commit `43d9d4b`; R2 keep `Security.resolveStaticFile`; R3 keep `RateLimiter`; R4 approved; R5 both differences accepted. The text below is the record of what was put to them.

- **R1, baseline.** The copy was taken while another session was in the middle of the world-defaults task in worlds: five modified files and six new ones were uncommitted, and worlds has changed again since. worlds2 is therefore a snapshot of an unfinished task. Options: (a) when that task is committed in worlds, copy the changed files over worlds2 and start from that commit; (b) take worlds2 back to commit `1be2a8e`, which means deleting six files in worlds2 and porting world defaults by hand later; (c) keep the snapshot as it is. Recommended: (a). Until then only this design is written.
- **R2, static files.** Keep `Security.resolveStaticFile` (recommended) or use `@fastify/static` 11.0.0. The plugin's documentation says nothing about symlinks leaving the root, which the current resolver refuses and a test pins; it hides dot-files by default; and `index.html` still needs the token written in. Its caching features would be switched off to keep `no-store`.
- **R3, rate limiter.** Keep `RateLimiter` (recommended) or use `@fastify/rate-limit` 11.3.1. The plugin counts requests per time window from the first request; the current limiter forgets each request 60 seconds after it was made. Seven test files inject `RateLimiter` through the `rateLimiter` option and would have to change.
- **R4, the one test.** Approve rewriting the two hand-built calls in `SERVER_LOG_HTTP_SUITE.TestRouterRoutes` as real loopback requests, with the "headers already sent" branch tested directly on `ErrorAnswer` (section 9).
- **R5, differences D1 and D2.** Accept or strike.

Calls the assistant made, to strike if wrong: the two stages; guards stay in `Router.handle` in front of the library; the library routes on the normalised path through `rewriteUrl`; one per-request context built in `handle`; handlers as public methods referenced from the route table; a route without a rate bucket fails at startup; the proposed class names; `maxParamLength` set so it never triggers; stage 1 keeps `Security.readJsonBody`.

## 12.1 Builder check, 2026-12-25

A fresh reviewer read this design against the code and the library documentation. Folded in: the normalised-path routing (6.2), the explicit `api` bucket for not-found and the mandatory bucket per route (6.4, 6.6), where the rate limit lives during the build (6.6, 6.9), how the old chain runs under the skeleton (6.9), the reply-return rule inside lock and abort callbacks (6.5), `ErrorAnswer` as the one error mapping with two callers (6.8), the delete branch's use of the lock state (6.8), the `Accept`-chosen preview routes (6.4), and four more checks (section 8). The reviewer read about half of `handle()` in full; the plan's endpoint table covers every branch.

## 13. Left to the plan

Exact files, signatures and task order; the endpoint table of section 6.4; the baseline record; the install command for `fastify@5.12.10` for the operator's approval; the README requirements line.
