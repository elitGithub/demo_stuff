# Worlds2 Routing on Fastify, Stage 1 (Dispatch): Implementation Plan

**Date:** 2026-12-25
**Spec:** `docs/superpowers/specs/2026-12-25-routing-fastify-design.md` (approved 2026-12-25, rulings R1 to R5 as recommended)
**Status:** In execution. The operator answered the approval question of 2026-12-25 (plan, R6 as option a, the install, start of Task 1) by running the Task 0 install themselves; taken as the go for the flow. R6 is restated at the Task 5 proposal for them to strike. Adversarial plan review done 2026-12-25 (Opus) and folded in; see "Plan review" at the end. **Task 0 done** (baseline in `sdd-snapshots/worlds2-routing-1/baseline.md`: all files pass except one pre-existing failure in `tests/scribe.test.mjs`, a file-count check that reads the original worlds folder). **Task 1 done**, committed by the operator in `c9a5df2`. **Task 2 done**, committed by the operator in `ac051ba`. **Task 3 done**, committed by the operator in `c7a7f59`. **Task 4 done**, committed by the operator in `a226d8a`. **Task 5 done** (its files in `cd816ce`, its documents in `5531ee8`). **Task 6 done**, in commit `08d6fdb`. **Task 7 done**, in commit `e60abcb`. **Task 8 done**, in commit `8e2c7bb`. **Task 9 done**, in commit `c727486`. **Task 10 done**, in commit `70bb8c8`. **Task 11 done**, in commit `e47816d`. Operator 2026-12-25: "Go next, don't stop until we have this done": Tasks 12 to 20 run back to back. **Task 12 dispatched** 2026-12-25, base commit `e47816d`.
**Scope:** 21 tasks in `universe/worlds2/` only. One new dependency (`fastify`). No schema, payload, status code or message changes.
**Baseline:** worlds commit `43d9d4b`. `src/http/Router.mjs` is 8,104 lines; `handle()` starts at line 1524.
**Execution:** the loop in the root `CLAUDE.md`, one task at a time: implementer, orchestrator audit, adversarial reviewer, hand-off, operator commit. Briefs and reports live under `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/worlds2-routing-1/`.

**Goal:** Replace the if-chain in `Router.handle()` with Fastify routes in per-resource files, with every observable behaviour unchanged.

**Architecture:** `Router` stays the entry point: its guards run first on the raw request, then it hands the normalised URL to a Fastify instance it owns. Shared helpers leave `Router` for small classes first; then route groups move one per task while the remaining if-chain runs as Fastify's not-found handler; the last task deletes the chain.

**Tech stack:** Node 24, `fastify` 5.12.10, `node:test`, `node:sqlite` (unchanged).

---

## Global Constraints

- Work only in `/var/www/demo_stuff/universe/worlds2/`. Never read or change `universe/worlds/`.
- worlds2 is local-only: no R2 credentials, no sync calls against a real bucket.
- No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`, `phpunit`) using explicit temp or in-memory databases; carry this ban verbatim into every implementer brief. Present any live SQL or command and let the operator run it.
- Git is read-only for agents (`status`, `diff`, `log`, `show`, `blame`). The operator commits, one task per commit.
- Every file change goes through Edit or Write. No file is deleted in this plan.
- No dependency beyond `fastify@5.12.10`. No number, cap, timeout or extra mechanism that this plan does not name.
- Code laws apply to source and tests: one declaration per file; tag-only docblocks (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched method; braces always; no magic strings or numbers; no single-letter or `_` names; no private method with one caller; no single-use wrappers; unknown option keys rejected with `TypeError`; enums with TitleCase cases and `label()`.
- Implementers do not run tests. Before reporting they run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` on the files they touched (0 hits) and read their own `git diff` line by line.
- Test runs are the orchestrator's and the reviewer's, one file at a time: `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
- Tests use temporary databases only, a fake model catalog and a client stub that never reaches the network.
- **Moved code is moved, not rewritten.** A method or branch that changes file keeps its statements, their order, its messages and its status codes. The only edits allowed are the substitutions in "Conversion rules" below and the law fixes of the next line.
- **A new file meets the code laws in full, also where its code was moved in.** The fixes are mechanical and never change a value or the order of what happens: a literal becomes a named constant with the same value; a block written more than once becomes one helper called from each place; a private method left with one caller is inlined at that call; a missing docblock tag is added. (Clarified 2026-12-25 after the Task 1 review found a block repeated five times in the moved redactor.)
- **The old chain is only ever shortened.** Apart from renaming a helper call when that helper moves to a shared class, the only change made to it is deleting a branch that has moved. Code-law hits inside it that predate this plan are not fixed.
- **Constants:** a constant used only by moved code moves with it. A constant also used by code that stays is defined once, as a public static on the class it moved to, and the remaining code reads it there. Never two copies.

## HTTP-reaching test files (the cross-suite check after every task)

`http`, `avatars`, `builder-drafts-http`, `catalog`, `flashback-http`, `http-beat-regenerate`, `library-http`, `relational-knowledge`, `relationship-restructure`, `scene-images-http`, `scribe`, `store`, `story-drive-stage3-core`, `ui` (each `tests/<name>.test.mjs`), plus every test file this plan adds. A task is commit-ready only when each passes with the same pass count as the Task 0 record, plus the new tests.

## Review Focus

Conditions the design implies that a person using the app would hit, each pinned by a test in the task named:

1. Server shutdown while a turn is streaming: the model call is aborted. `WorldsServer.stop()` walks the same `activeControllers` set the router was given, so `StreamRunner` must hold that exact set, not a copy. Task 4.
2. A turn running in a moved group while a request in an unmoved group needs the campaign: the second gets 409 with the busy message. One `CampaignGate` instance serves both. Task 3, re-checked in Task 16.
3. The player closes the tab mid-stream: the lock is released and the next turn starts. Task 16.
4. An avatar upload at exactly its size limit succeeds and one byte over gets 413 with `Connection: close`. Task 12.
5. An id containing an encoded character (space, slash, non-ASCII) reaches the handler decoded exactly as today. Task 5, re-checked in Task 6.

## Differences from the design (for the operator to strike)

- `#sendJson` does not stay in `Router`. Its body moves unchanged to `Security.sendJson`, because `ErrorAnswer` needs the same raw write and the code must exist once.
- Avatar and scene-image file responses stay raw writes after `reply.hijack()`, instead of going through `reply`. This keeps their bytes and headers identical, with no `Content-Length` difference for them.
- The old chain runs during the build as a public method `Router.handleLegacy`, because a private method with one caller breaks the code laws. It is deleted in Task 20.
- **One Fastify app for the whole process, not one inside each `Router` (decided by the orchestrator in Task 12, 2026-12-25, under the operator's "don't stop"; for the operator to strike).** Measured: a Fastify instance costs about 240 KB bare plus about 2.7 KB per registered route, and `RouteTable` registers five methods per path: 715 KB per `Router` after Task 11, 854 KB after the character routes, 1.7 MB with all 101 paths. `tests/http.test.mjs` keeps hundreds of servers referenced until it ends; with the character routes moved it died with "JavaScript heap out of memory" under the bounded test command (`--max-old-space-size=600`), where it had passed 159 of 159 through Task 11. On a scratch copy that registers only the listed methods it ran through (peak resident memory 386 MB against about 450 MB at the crash). Raising the bound was not considered: the bound is the operator's, and the file must pass unchanged. So the path patterns are registered once, on `RouteApp.shared()`; each `Router` keeps a small `RouteTable` of its own bound handlers, and each `RequestContext` points at the table of the `Router` that received the request. The route classes, their `register(table)` and what a client sees do not change. `Router` loses its Fastify instance, its request-context map and its ready flag to `src/http/RouteApp.mjs`.
- Avatar and other one-call file answers are written WITHOUT `reply.hijack()` (changed in Task 8, see its progress note); the bullet above this list about hijacking them is superseded.
- Parity tests are written against today's router as soon as the skeleton exists (Task 5). They pass on the old code and must keep passing unchanged as groups move. They are not tests written ahead of new code.
- One rule the design does not have: a matched route with an empty parameter value is treated as not found. The library matches `/api/campaigns/` against `/api/campaigns/:campaignId` with an empty id (its own test `issue-104` shows it); the old chain requires every id segment to be non-empty and answers 404 "Not found.". The rule is the old guards kept in one place, not a new one.

## Ruling needed: R6, malformed `Content-Type`

Fastify refuses a POST, PUT, PATCH or DELETE whose `Content-Type` header is present but not syntactically valid with 415, before any parser or handler runs (`lib/handle-request.js` in 5.12.10). Today the header is never looked at, by any code in `src/http/`. The browser client always sends `application/json`, so no flow of the app is affected.

- **(a) Accept the difference (recommended).** Such a request answers 415 from Task 5 on. A test pins it. Content-type handling is decided for real in stage 2, when Fastify reads the bodies.
- **(b) Keep today's behaviour exactly.** `Router.handle` removes the `content-type` header from the raw request before handing it to Fastify. One line, no handler reads the header, and it goes again in stage 2.

This plan is written for (a). Under (b), Task 5 gains that line and the test asserts today's answer instead. Tasks 0 to 4 do not depend on the ruling.

---

## Shared interfaces (what later tasks rely on)

| Name | File | Created in | Interface |
|---|---|---|---|
| `OptionsCheck` | `src/http/OptionsCheck.mjs` | 1 | `static assert(options, allowedKeys, label)`: throws `TypeError` unless `options` is a plain object whose own keys are all in `allowedKeys`. Added during Task 1 (not in the first draft of this plan): the reuse law requires one copy of the constructor check every new class makes |
| `Security.sendJson` | `src/http/Security.mjs` | 1 | `sendJson(response, statusCode, payload, extraHeaders = {})`: the body of `Router.#sendJson`, unchanged |
| `SecretRedactor` | `src/http/SecretRedactor.mjs` | 1 | `constructor({ config })`; `redact(message, extraSecrets = [])`: the body of `#redactMessage` |
| `ErrorAnswer` | `src/http/ErrorAnswer.mjs` | 1 | `constructor({ serverLog, redactor })`; `static statusFor(error, fallbackStatus)`; `resolve({ error, method, pathname, extraSecrets, alreadyLogged })` returns frozen `{ statusCode, payload: { error }, headers }` and logs as today; `writeRaw(response, sameOptions)` |
| `HttpStatus` | `src/http/enums/HttpStatus.mjs` | 2 | enum of the status numbers the new classes use, with `label(value)`; starts with `BadRequest`, `NotFound`, `Conflict`, `PayloadTooLarge`, `ServerError`, and gains a case when a task first needs one. Added when Task 2 was briefed (not in the first draft): without it every new class would carry its own copy of 400 and 404 |
| `HttpError` | `src/http/HttpError.mjs` | 2 | `static create(statusCode, message)`: the body of `#createHttpError` |
| `RequestChecks` | `src/http/RequestChecks.mjs` | 2 | statics `assertAllowedKeys(body, allowedKeys, contextLabel)`, `parseIntParam(rawValue, { name, min, max, defaultValue })`, `parseCursorParam(searchParams)`, `requireFound(result)`, `assertCharacterIdentity(characterPayload)`, `assertSceneStateStyles(sceneState)`. Since Task 8 also `parseListQuery(searchParams)`: returns `{ limit, after, q }`, read in that order, with the one list limit rule (name `limit`, limits from `StorePagination.Settings`) defined here; every list handler of a route class uses it. Since Task 9 also: `readCheckedBody(rawRequest, allowedKeys, label, readOptions = {})` (read the JSON body, then check its keys; every route that does both uses it); `parseOptionalTextParam(searchParams, name)` (the trimmed value, or `null` when absent or blank); `queryTooLongMessage(maxLength)`; `requireFound(result, message = NotFoundMessage)` with the message optional; `requireDeleted(deleted, message = NotFoundMessage)`. Since Task 11 also `assertPlainObject(value, message)` and `assertSceneStateObject(sceneState)`; and `ModelChecks.checkOptionalSlotModels(modelsPayload, options)` (`null` when the payload is absent). A route class takes its instance check from `HttpServices.assertInstance(services, ownerName)` |
| `RouteTestServer` | `tests/support/RouteTestServer.mjs` | 8 | the shared scaffolding of every `tests/routes-<group>.test.mjs`: `static start({ tempPrefix, envApiKey, serverOptions })`, `static startForTest(testContext, options)`, `stop()`, `fetchResponse(request)` (raw response, extra headers), `send(request)` (JSON), `assertErrorAnswer(request, status, message)`, `assertPastLimitCloses(method, path, limitBytes)`, `assertLoggedServerError(request, message, loggedPath)` (since Task 10, in place of `assertSingleHttpError`), `callsFor(level, scope)`, `clearLog()`; since Task 9 `sendExpecting(request, status)`, `readOk(path)`, `createItem(path, fields)`, `patchItem(path, fields)`, `assertDeleted(path, id)`, `createCampaign(body)`, `readTwoPageIds(listPath)` (the ids of two pages of one item each, and the second cursor), `assertCampaignNotFound(requests, campaignId)`, `assertRejectsEmptyBody(method, path)`, static `createConfig(tempRoot, envApiKey)`, `assertMethodNotAllowed(method, path, body)`, `assertRejectsBadBodies(method, path)`, `assertRejectsBadListQuery(listPath)`, `assertRejectsUnknownKey(method, path, label, key)`, `assertRedactedListFailure(testContext, storeMethodName, listPath)`; since Task 10 `createCampaignId(title)`; statics `paddedBody(byteLength)`, `assertSecurityHeaders(headers, skippedNames)`, `assertRequiresServices(construct)`, since Task 10 `collectionPath`, `itemPath`, `listedIds`, `commitNarratorTurnPair(store, campaignId)`, `EncodedIdCases`, `CampaignsPath`, `Text`, `Sample`, `Level`, `ErrorScope` (the file itself is the reference for exact signatures); since Task 11 the busy-campaign fixture: `static startHeldForTest(testContext, options)`, `holdTurn(campaignId)`, `holdSharedOperation(campaignId)`, `assertBusy(requests)`, on `tests/support/HeldModelClient.mjs` (a model client whose calls stay open until released; one hold per held server; no timer or poll); fields `server`, `config`, `tempRoot`, `rateLimiter`. A later route test file adds to this class what a second file would otherwise repeat |
| `CampaignGate` | `src/http/CampaignGate.mjs` | 3 | `requireCampaign(campaignId)`, `requireEnsembleCampaign(campaignId)`, `requireIdleCampaign(campaignId)`, `withCampaignLock(campaignId, { exclusive }, action)`, since Task 10 `withExclusiveLockAfterBookkeeping(campaignId, action)` (the exclusive lock, then the bookkeeping wait, then the action; every route whose old branch opens its exclusive lock with that wait uses it), since Task 11 `requireIdleExistingCampaign(campaignId)`, `readCampaignBody(campaignId, rawRequest, allowedKeys, label)` and `readEnsembleCampaignBody(campaignId, rawRequest, allowedKeys, label, readOptions = {})`, `awaitCampaignBookkeeping(campaignId, options = {})`, `abortCampaignBookkeeping(campaignId, options = {})`, `activeOperationCount(campaignId)`, `beginDelete(campaignId)`, `endDelete(campaignId)` |
| `StreamRunner` | `src/http/StreamRunner.mjs` | 4 | `runSseStream(request, response, executor, { sendTurnDone, campaignId = null })`, `runWithAbortController(request, response, task)`, both on raw objects, bodies unchanged |
| `AvatarResponder` | `src/http/AvatarResponder.mjs` | 4 | `sendAvatarBlob`, `readValidatedAvatarUpload`, `generateAvatarImage`, signatures unchanged |
| `BookSync` | `src/http/BookSync.mjs` | 4 | `syncCharacterInBook(campaignId, character, before)`, `syncCharacterSubjectInBook(campaignId, character)` |
| `ModelChecks` | `src/http/ModelChecks.mjs` | 4 | `validateAndCheckSlotModels(modelsPayload, { signal, storedModels = null })`, `assertModelsAvailable(campaignId, availabilityOptions = undefined)` |
| `HttpMethod` | `src/http/enums/HttpMethod.mjs` | 5 | `Get: 'GET'`, `Post: 'POST'`, `Put: 'PUT'`, `Patch: 'PATCH'`, `Delete: 'DELETE'`, `label(value)` |
| `RouteBucket` | `src/http/enums/RouteBucket.mjs` | 5 | `Llm: 'llm'`, `Api: 'api'`, `Exempt: 'exempt'`, `label(value)`. `Llm` and `Api` equal `RateLimiter.Bucket` values |
| `RequestContext` | `src/http/RequestContext.mjs` | 5 | `constructor({ method, pathname, search, segments, searchParams })`; read-only `method`, `pathname`, `segments`, `searchParams`, `routedUrl` (`pathname` plus `search`), `extraSecrets` (array, appended to by handlers), `syncErrorLogged`; `markSyncErrorLogged()` |
| `HttpServices` | `src/http/HttpServices.mjs` | 5 | frozen holder built with named options: the value of every `Router` dependency field after its constructor has resolved defaults (it builds three services itself when given none), `ruleDefaults`, `worldDefaults`, and the shared instances `gate`, `streams`, `redactor`, `avatars`, `bookSync`, `modelChecks`; Task 18 adds `worldStateRequest` |
| `RouteTable` | `src/http/RouteTable.mjs` | 5 | `constructor({ app })`; `add(path, routes)` where `routes` maps `HttpMethod` values to `{ bucket, handler }` or `{ bucket, handler, value }` |
| `WorldStateRequest` | `src/http/WorldStateRequest.mjs` | 18 | the five helpers both world-state classes use, signatures unchanged: `loadWorldStateEntityContext`, `resolveWorldStateKnowers`, `resolveWorldStateEndpoint`, `assertAllowedQueryParams`, `validateWorldStateSearchQuery` |
| Route class | `src/http/routes/<Name>Routes.mjs` | 6 to 19 | `constructor(services)` (an `HttpServices`); `register(table)` (a `RouteTable`); handlers are public `async <verbResource>(request, reply)` methods passed to `add` with `.bind(this)` |

Every new class validates its constructor options with `OptionsCheck.assert`: a plain object with only the keys it reads, `TypeError` otherwise. Its test proves that with one call to `OptionsContract.assertRejectsBadOptions(construct, validOptions)` in `tests/support/OptionsContract.mjs` (added in Task 4). A shared class takes exactly the `Router` fields its moved bodies read.

`RouteTable.add` registers each given method with route `config: { bucket }`, or `config: { bucket, value }` when the entry carries a `value`, and each of the five methods not given with the shared answer 405 `{ "error": "Method not allowed." }` and `config: { bucket: RouteBucket.Api }`. It throws `TypeError` for an empty map, an unknown method key, a missing or unknown bucket, a handler that is not a function, a `value` that is not a non-empty string, or any other key in an entry.

`value` is how a handler learns which member of an alternation was requested: each static path of the alternation is registered with the same handler and its own `value` (for example `retire`, `restore`, `keep`).

## Conversion rules (Tasks 6 to 19)

| In the old chain | In a route class |
|---|---|
| `segments[n]` at a parameter | `request.params.<name>`, with the names in the endpoint table |
| `segments[n]` at an alternation (generator name, entry decision, migrate or restructure action) | `request.routeOptions.config.value` |
| A check that the alternation value is a known one, with its 404 | deleted; an unknown value has no route |
| `searchParams` | `request.worldsContext.searchParams` |
| `method`, `pathname`, `extraSecrets`, `syncErrorLogged = true` | `request.worldsContext` and `markSyncErrorLogged()` |
| `request`, `response` handed to `Security.readJsonBody`, `StreamRunner`, `AvatarResponder` | `request.raw`, `reply.raw` |
| `Security.sendJson(response, status, payload, extraHeaders)` then `return` | `reply.code(status).headers(extraHeaders).send(payload)` then `return`; the handler's last statement is `return reply` |
| Method checks and the 405 answer | deleted; `RouteTable` does it |
| A call to `runSseStream` | the statement before it is `reply.hijack()` |
| A raw avatar or scene-image file write (one synchronous call that writes and ends the response) | the call on `request.raw` and `reply.raw`, then `return reply`; no `reply.hijack()` and nothing sent through the reply (amended in Task 8, see its progress note) |

The reply is never returned from inside a `withCampaignLock` or `runWithAbortController` callback. Statements keep their order, so a refusal that comes before the body is read today still comes before it.

Four more rules, measured on Fastify in the Task 6 review. They apply to every route class:

- A handler sends an object. A bare string, a buffer or `undefined` would be sent by Fastify with another content type or none; the old router always sent JSON.
- A handler sends on every path and then ends with `return reply`. A handler that returns the reply without having sent leaves the request hanging.
- A handler sets no header on the reply before the statement that sends. A header set earlier stays on the error answer if the handler then throws.
- Nothing can throw after the send. Such an error would get no answer and no line in the server log, where the old `catch` logged it.

## Endpoint table

All paths are under `/api`. `C` stands for `/campaigns/:campaignId`. Methods are listed with their rate bucket; no mark means `api`. `[stream]` marks a server-sent-event response. An alternation in braces is one static path per value.

| Group | Path | Methods |
|---|---|---|
| core | `/health` | GET |
| core | `/settings` | GET, PUT |
| core | `/protocol/defaults` | GET |
| core | `/protocol/world-defaults` | GET |
| core | `/models` | GET |
| core | `/models/refresh` | POST |
| core | `/sync/save` | POST |
| generator | `/generator/{scenario,player,character,character-field,encounter-config,glossary,opening}` | POST llm |
| generator | `C/generator/{encounter-config,glossary,encounter-npcs}` | POST llm |
| campaign | `/campaigns` | GET, POST |
| campaign | `/campaigns/from-wizard` | POST |
| campaign | `C` | PATCH, DELETE |
| campaign | `C/bookkeeping` | GET exempt |
| campaign | `C/protocol` | GET |
| campaign | `C/save-as-world-template` | POST |
| character | `C/characters` | GET, POST |
| character | `C/characters/:characterId` | GET, PATCH, DELETE |
| character | `C/characters/:characterId/entries` | GET, POST |
| character | `C/characters/:characterId/entries/:entryId` | PATCH |
| character | `C/characters/:characterId/entries/:entryId/history` | GET |
| character | `C/characters/:characterId/entries/:entryId/{retire,restore,keep}` | POST |
| character | `C/characters/:characterId/avatar` | GET, PUT, DELETE |
| character | `C/characters/:characterId/avatar/generate` | POST llm |
| character | `C/characters/:characterId/save-to-library` | POST |
| brain | `C/brain` | GET |
| brain | `C/brain/characters` | GET |
| brain | `C/brain/characters/:characterId/summaries` | GET |
| brain | `C/brain/proposals` | GET |
| brain | `C/brain/proposals/accept-all` | POST |
| brain | `C/brain/proposals/:proposalId/accept` | POST |
| brain | `C/brain/proposals/:proposalId/drop` | POST |
| brain | `C/brain/review` | GET |
| brain | `C/brain/rounds` | POST llm [stream] |
| scene image | `C/scene-images` | GET, POST |
| scene image | `C/scene-images/draft` | POST llm |
| scene image | `C/scene-images/render` | POST llm |
| scene image | `C/scene-images/:imageId` | PUT, DELETE |
| scene image | `C/scene-images/:imageId/file` | GET |
| turn | `C/turns` | GET, POST llm [stream] |
| turn | `C/turns/preview` | POST |
| turn | `C/turns/regenerate` | POST llm [stream] |
| turn | `C/turns/latest/beats/:beatId/regenerate` | POST llm [stream] |
| turn | `C/turns/last` | DELETE |
| turn | `C/turns/:turnId` | PATCH |
| turn | `C/flashback/start` | POST |
| turn | `C/flashback/end` | POST llm |
| memory | `C/memory` | GET |
| memory | `C/memory/{update,book-pass,tell,muse}` | POST llm |
| memory | `C/book/conceal` | POST |
| memory | `C/muse/replies` | POST llm |
| finding | `C/findings` | GET |
| finding | `C/findings/dismiss-all` | POST |
| finding | `C/findings/:findingId/resolve` | POST |
| lore | `C/glossary` | GET, POST |
| lore | `C/glossary/:entryId` | PATCH, DELETE |
| lore | `C/hooks` | GET, POST |
| lore | `C/hooks/:hookId` | PATCH, DELETE |
| lore | `C/encounter-npcs` | GET, POST |
| lore | `C/encounter-npcs/:npcId` | PATCH, DELETE |
| world state | `C/items` | GET, POST |
| world state | `C/items/:itemId` | PATCH, DELETE |
| world state | `C/relationships` | GET, PUT |
| world state | `C/relationships/:relationshipId` | PATCH, DELETE |
| world state | `C/relationships/:relationshipId/facets` | POST |
| world state | `C/relationships/:relationshipId/facets/:facetId` | PATCH, DELETE |
| world state | `C/relationships/:relationshipId/milestones` | POST |
| world state | `C/relationships/:relationshipId/milestones/:milestoneId` | PATCH, DELETE |
| world state | `C/pacts` | POST |
| world state | `C/pacts/:pactId` | PATCH, DELETE |
| world state | `C/world-state/migrate/preview`, `C/world-state/restructure-relationships/preview` | POST llm, [stream] when `Accept` asks for an event stream, else JSON |
| world state | `C/world-state/migrate/{apply,dismiss}`, `C/world-state/restructure-relationships/{apply,dismiss}` | POST |
| library | `/library/world-templates` | GET, POST |
| library | `/library/world-templates/restore-starters` | POST |
| library | `/library/world-templates/:templateId` | GET, PATCH, DELETE |
| library | `/library/world-templates/:templateId/{duplicate,preview}` | POST |
| library | `/library/characters` | GET, POST |
| library | `/library/characters/:templateId` | GET, PATCH, DELETE |
| library | `/library/characters/:templateId/duplicate` | POST |
| library | `/library/characters/:templateId/avatar` | GET, PUT, DELETE |
| library | `/library/characters/:templateId/avatar/generate` | POST llm |
| builder | `/builder/drafts` | GET, POST |
| builder | `/builder/drafts/:draftId` | GET, PATCH, DELETE |
| builder | `/builder/drafts/:draftId/duplicate` | POST |

Expected answers outside the table, read from the old branches: any other method on a listed path is 405 `{ "error": "Method not allowed." }`; an unknown value in an alternation, and any unlisted path, is 404 `{ "error": "Not found." }` for every method.

This table was built from the route conditions and method checks of the chain. Task 5 turns it into test data and runs it against the old chain, so a wrong row fails there, before any route moves. A route missing from it cannot be lost silently: its branch would still be in the chain at Task 20, which may only delete an empty chain.

---

## Task 0: Dependency and baseline record (operator and orchestrator, no implementer)

- [ ] Operator approves and runs, or approves the orchestrator running, exactly: `cd /var/www/demo_stuff/universe/worlds2 && npm install fastify@5.12.10`
- [ ] Orchestrator runs each HTTP-reaching test file once under the bounded command and records file, pass count and fail count in `sdd-snapshots/worlds2-routing-1/baseline.md`.
- [ ] Any failure on the untouched baseline is reported to the operator before Task 1; it is not fixed here.

Deliverable: `package.json`, `package-lock.json` changed by npm only; the baseline record.

## Task 1: `Security.sendJson`, `SecretRedactor`, `ErrorAnswer`

**Files:** modify `src/http/Security.mjs`, `src/http/Router.mjs`; create `src/http/SecretRedactor.mjs`, `src/http/ErrorAnswer.mjs`, `src/http/OptionsCheck.mjs`, `tests/error-answer.test.mjs`, `tests/options-check.test.mjs`.

**Produces:** the four interfaces of that name above.

**Progress 2026-12-25:** implementer round 1 back: the move is done, the orchestrator's audit and diff check are clean, `tests/error-answer.test.mjs` passes 9 of 9 and the fourteen suites equal the baseline. One code-law hit found by the implementer and the orchestrator (the same constructor check written in two classes) was sent back before review; `OptionsCheck` is its fix.

**Adversarial review 2026-12-25 (Opus):** no High or Medium finding. A differential run of the old catch against the new classes over 2,944 combinations found one difference, Low and reachable by no real flow: `writeRaw` built and redacted the message even when the response could no longer be written, where the old catch did not. One code-law breach the orchestrator's check had missed: in `SecretRedactor.redact` the "non-empty string, then push" block stood five times (moved verbatim from the old method). Nits: a missing required option is not rejected (not asked for), a string passed as the key list matches by substring (caller misuse), four test gaps. **Fix round 1 (done 2026-12-25; scoped re-review by the same reviewer: nothing remains, the 2,944-combination comparison of `writeRaw` against the old catch and an 18,522-combination comparison of `redact` against the old method show no difference; audit one hit, Task 2's `#assertClientCard`; `error-answer` 14 of 14, `options-check` 4 of 4, the fourteen suites equal to the baseline; handed to the operator as commit-ready):** the repeated block becomes one helper; `writeRaw` logs first and builds the message only when it will write, as the old catch did; five tests added (secrets-file key, destroyed response, null log, status precedence, a redactor that throws on an already-sent response). Dropped: the two nits on option checks. Noted, outside this task: `OptionsCheck` is close to the older private `#assertPlainOptions` in `src/scribe/ScribeRepairFeedback.mjs`.

- [ ] Move the body of `Router.#sendJson` to `Security.sendJson`; replace every `this.#sendJson(` in `Router.mjs` with `Security.sendJson(`; delete `#sendJson`.
- [ ] Move `#redactMessage` to `SecretRedactor.redact`; `Router` builds one instance in its constructor; replace the call sites; delete the private method.
- [ ] Move `#mapErrorStatusCode` to `ErrorAnswer.statusFor`. Move the body of the `catch` at the end of `handle()` into `ErrorAnswer`: the status, logging and redaction part into `resolve`, the "write unless already sent, else end" part into `writeRaw`, with the logging and status constants they use. The `catch` becomes one call to `writeRaw`.
- [ ] Tests in `tests/error-answer.test.mjs`, each on a hand-built response object:
  - status mapping: `statusCode` property wins; `ConflictError` 409; "Cannot delete referenced character" 409; "UNIQUE constraint failed" 409; `TypeError` and `RangeError` 400; anything else the fallback.
  - a 500 writes one `http.error` log line with method, path and status; a 400, an `AbortError` and `alreadyLogged: true` write none.
  - the API key, the R2 secret and access key, and an extra secret are replaced in the message.
  - a 413 answer carries `Connection: close`.
  - **headers already sent:** with `headersSent: true` nothing is written, the error is still logged, and `end()` is called once; with `writableEnded: true` nothing is called. (Ruling R4.)

## Task 2: `HttpError`, `RequestChecks`

**Files:** create `src/http/enums/HttpStatus.mjs`, `src/http/HttpError.mjs`, `src/http/RequestChecks.mjs`, `tests/request-checks.test.mjs`; modify `src/http/Router.mjs`, `src/http/ErrorAnswer.mjs` (its status numbers come from `HttpStatus`).

**Consumes:** nothing. **Produces:** the three interfaces above.

**Progress 2026-12-25:** Task 1 committed by the operator in `c9a5df2`; operator: "next". Brief at `sdd-snapshots/worlds2-routing-1/task-2-brief.md`. Implementer (Sonnet) back the same day: orchestrator audit 0 hits; in the `Router.mjs` diff every added line is a pure rename of a removed line except three imports; `request-checks` 15 of 15, `options-check` 4 of 4, `error-answer` 14 of 14, the fourteen suites equal to the baseline. One addition under the reuse law: private static `RequestChecks.#isSceneStyle` (two callers). Adversarial review (Opus): no High, Medium or Low; a 10,844-comparison differential run of the old helpers against the new found two drifts, both the error text for a `null` payload that no request can send; one code-law breach in the test (a bare `1`); one test gap (nothing checked the path after a valid card). Fix round 1 the same day fixed all three; scoped re-review: nothing remains, 0 drifts, and a mutant that returns early after a valid card is caught by the added test. Audit 0 hits; `request-checks` 16 of 16; suites at baseline. **Task 2 handed to the operator as commit-ready 2026-12-25.** Noted for later tasks: two inline `'Not found.'` literals remain in `Router.mjs` (the static-file 404 and the final 404; Task 20 points them at one constant), and `#assertNewCampaignSceneState`, which stays in `Router` until Task 11, repeats the plain-object condition of `assertSceneStateStyles` (Task 11 gives both one home). Also from the review: `Security.readJsonBody` has a local `createBodyError` with the same body as `HttpError.create` (it gets replaced the next time a task touches `Security.mjs`), and code leaving `Router` later needs more `HttpStatus` cases (200, 201, 503 among them), each added by the task that first uses it.

- [ ] Move `#createHttpError` to `HttpError.create` and the six listed helpers to `RequestChecks` statics; replace every call site in `Router.mjs`; delete the private methods.
- [ ] `#assertClientCard` has one caller, `#assertCharacterIdentity`. Its statements are inlined into `assertCharacterIdentity` at the call, in the same order, and the private method is deleted. This is the one place in this task where code is merged; the code laws require it.
- [ ] Tests: `assertAllowedKeys` rejects a non-object, a symbol key and an unknown key with status 400 and today's three messages; `parseIntParam` returns the default for a missing value and rejects below `min`, above `max` and a non-integer with today's message; `parseCursorParam` and `requireFound` on their failing inputs.

## Task 3: `CampaignGate`

**Files:** create `src/http/CampaignGate.mjs`, `tests/campaign-gate.test.mjs`; modify `src/http/Router.mjs`.

**Consumes:** `HttpError`, `HttpStatus`, `OptionsCheck`. **Produces:** `CampaignGate`.

**Progress 2026-12-25:** Task 2 committed by the operator in `ac051ba`; operator: "Fine next". Brief at `sdd-snapshots/worlds2-routing-1/task-3-brief.md`. Implementer (Sonnet) back the same day: orchestrator audit 0 hits; the `Router.mjs` diff is renames plus the import, one field, one construction, the converted delete branch and two uses of the new `CampaignGate.campaignNotFoundMessage` (the "Campaign not found" text was also used by code that stays, so it lives once on the gate); `campaign-gate` 13 of 13 including the two-request test through a real router; the fourteen suites equal to the baseline. Adversarial review (Opus): the source change could not be broken (5,000 generated lock sequences and 11 router scenarios, old against new, no difference); three Lows, all in the new test (three lock rules no test pinned; the router-level test would hang where it should fail); two reuse points (one statement twice in the class, two identical stand-ins in the test). Fix round 1 the same day fixed all of them; scoped re-review: nothing remains, all nine deliberately broken gates are caught, the former hang now fails in under a second and cleans up. Audit 0 hits; `campaign-gate` 16 of 16; suites at baseline. **Task 3 handed to the operator as commit-ready 2026-12-25.** Noted for Task 11: the text "An LLM operation is currently active for campaign ..." is written three times in the delete branch. One temporary folder, `/tmp/worlds-gate-test-v1aD3e`, was left by the reviewer's killed hang reproduction; agents delete nothing. The lock rules the tests pin, read from today's code: a second exclusive lock is refused while one is held; shared locks never refuse each other; a shared lock is allowed while an exclusive one is held and the reverse; a campaign being deleted refuses every lock.

- [ ] Move the six methods and the three state collections (`#exclusiveCampaignOps`, `#activeCampaignLlmCounts`, `#deletingCampaigns`). `Router` builds one instance and uses it everywhere, including the old chain.
- [ ] In the campaign delete branch, the three reads of the active count become `activeOperationCount(campaignId)` and the add and delete of the deleting mark become `beginDelete` and `endDelete`. The branch's statements and their order do not change.
- [ ] Tests: an exclusive lock refuses a second lock with 409 and the busy message; a shared lock allows a second shared lock; the count returns to zero after the action throws; a campaign being deleted refuses any lock; **Review Focus 2:** two requests through one `Router` on different route groups exclude each other.

## Task 4: `StreamRunner`, `AvatarResponder`, `BookSync`, `ModelChecks`

**Files:** create the four class files, `tests/stream-runner.test.mjs`, `tests/avatar-responder.test.mjs`, `tests/model-checks.test.mjs`, `tests/book-sync.test.mjs`; modify `src/http/Router.mjs`, `src/http/enums/HttpStatus.mjs` (the cases the moved code needs), `tests/request-checks.test.mjs` (the label test for those cases).

**Progress 2026-12-25:** Task 3 committed by the operator in `c7a7f59`; operator: "Continue". Brief at `sdd-snapshots/worlds2-routing-1/task-4-brief.md`. Implementer (Sonnet) back the same day: orchestrator audit 0 hits; the `Router.mjs` diff is renames plus four imports, four fields, four constructions and two constant reads; `stream-runner` 13 of 13, `avatar-responder` 4 of 4, `model-checks` 6 of 6, `book-sync` 1 of 1, the other suites equal to the baseline. `HttpStatus` gained 200, 304 and 503. Two texts that code staying in `Router` also uses now live once on the new classes (`AvatarResponder.MissingApiKeyMessage`, `StreamRunner.DoneEvent`). `Router`'s `#client` field is gone: nothing read it after the move. Adversarial review (Opus): the source could not be broken (8,207 comparisons against the real old `Router`, no difference); one Medium in a test (a stream test whose checks ran where a failure is swallowed) and three law items (missing docblocks on test stand-ins, the constructor test written again in each test file, the aspect-ratio value defined twice). Fix round 1 fixed them and added the shared test helper `tests/support/OptionsContract.mjs`; the scoped re-review found that helper weaker than the tests it replaced; fix round 2 corrected it (each test passes its class's valid options); final re-review: nothing remains, and every way the reviewer broke the stream runner and the constructors is caught. Audit 0 hits on the fourteen files; new test files 13, 4, 6 and 1; suites at baseline. **Task 4 handed to the operator as commit-ready 2026-12-25.** Noted for the route tasks: branches still in `Router.mjs` carry bare literals (for example status numbers and message texts) that become named constants when they move. Constructor dependencies read from the bodies: `StreamRunner` takes the `activeControllers` set, the redactor and the server log; `AvatarResponder` takes client, config, model catalog, store and the stream runner; `BookSync` takes store and scribe service; `ModelChecks` takes model availability.

**Consumes:** `ErrorAnswer.statusFor`, `SecretRedactor`, `HttpError`, `RequestChecks`, `CampaignGate`. `AvatarResponder` also takes the `StreamRunner` instance, so `StreamRunner` is built first. **Produces:** the four interfaces above.

- [ ] Move the listed methods unchanged; `Router` builds one instance of each; replace call sites; delete the private methods.
- [ ] `StreamRunner` receives the `activeControllers` set given to `Router` and uses that same object.
- [ ] Tests: **Review Focus 1:** a controller added by `runSseStream` is present in the caller's set while the stream runs and gone after; aborting it ends the stream. An executor error before any event is sent as an `error` event with status and redacted message; `runWithAbortController` removes its controller when the task throws.

## Task 5: Skeleton and parity tests

**Files:** create `src/http/enums/HttpMethod.mjs`, `src/http/enums/RouteBucket.mjs`, `src/http/RequestContext.mjs`, `src/http/HttpServices.mjs`, `src/http/RouteTable.mjs`, `tests/support/EndpointTable.mjs`, `tests/http-parity.test.mjs`, `tests/route-table.test.mjs`; modify `src/http/Router.mjs`, `tests/http.test.mjs`, `README.md`.

**Consumes:** everything from Tasks 1 to 4. **Produces:** the five interfaces above, `Router.handleLegacy`, and `request.worldsContext` on every Fastify request.

**Progress 2026-12-25:** Task 4 committed by the operator in `a226d8a`; operator: "All right proceed". The task is built in two implementer parts and handed off once: part 1 the skeleton (enums, `RequestContext`, `RouteTable`, the Fastify instance in `Router`, the R4 test rewrite, the README line), part 2 the endpoint table and the parity tests. Part 1 brief at `sdd-snapshots/worlds2-routing-1/task-5a-brief.md`. **Part 1 back the same day:** the `Router.mjs` diff is 130 lines added and 3 removed, and no line of the old chain is in it; orchestrator audit 0 hits; every test file passes through Fastify at its baseline count (`http` 159 of 159 among them), `route-table` 8 of 8, `request-context` 4 of 4; the rewritten test keeps every log assertion. `HttpStatus` gained 405. **Part 2** (endpoint table and parity tests, tests only) brief at `task-5b-brief.md`. **Part 2 back the same day:** `tests/support/EndpointTable.mjs` holds 101 rows (81 with parameters, 116 parameters in all); `tests/http-parity.test.mjs` passes 8 of 8 on the current router in 5 seconds, sending 505 method-and-bucket requests, 40 unknown-path requests and 580 empty-parameter requests. So the endpoint table of this plan matches the old chain on every method and every rate bucket. One pre-review bounce: the recording rate limiter moved to its own file, `tests/support/RecordingRateLimiter.mjs`. Audit 0 hits on the twelve files; every test file at its baseline count. **Adversarial review (Opus) of both parts, the same day:** no High or Medium. The reviewer drove the old router and the new one side by side with about 9,350 raw-socket requests each (every table row and method with nine body and content-type variants, body limits, chunked and slow bodies, odd paths, guards, static files, keep-alive, pipelining, rate limits, streams, disconnects, shutdown mid-stream). Differences found: the accepted 415, and one more on deliberately malformed requests (below). Fastify adds no listener, timeout or header to the raw request or response and never reads or limits a body.

What triggers the 415 (ruling R6), as measured: POST, PUT, PATCH or DELETE under `/api` whose `Content-Type` header is present and is not `type/subtype` with well-formed parameters: an empty value, a value with no slash (`nonsense`, `json`), a broken parameter (`application/json; charset`), or the header given twice. A missing header, `application/json`, `text/plain;charset=UTF-8`, form and multipart types are unaffected. Nothing a browser or the app's client sends by itself triggers it.

Findings and what was done with them (fix round 1):

- Low: an error thrown while the old chain was already answering an error became silent, because Fastify drops a rejection after `hijack()`; before, it reached the process-level handler and was logged as fatal. No real flow produces it. Fixed: the old chain is started without being awaited, so such a rejection is unhandled exactly as before.
- Low: a request that needs no body but carries stray bytes after `Content-Length: 0` (or a bogus `Transfer-Encoding`) got Node's bare 400 where the old router answered normally, because awaiting `ready()` on every request gave Node's parser time to see the stray bytes first. No browser sends this. Fixed: `ready()` is awaited only until the instance is ready; after the first request the dispatch happens in the same turn, as before.
- Low: the parity file only checked that a supported method does not answer 405, so a supported route that broke would pass it. Fixed: each supported method of each row now carries the status today's router answers on the sample request, and the parity file asserts it.
- Low: the security headers on a 405 were checked on one path. Fixed: they are asserted on every answer of the three loops.
- Code laws in the new tests: two bare event names, status numbers not taken from `HttpStatus`, the list of the five methods written three times. Fixed: `HttpMethod.Values`, `HttpStatus.UnsupportedMediaType`.
- Nit, left: in the rewritten test the constant `PostHeadersError` keeps its old name although the request no longer has pre-sent headers. That branch is tested in `tests/error-answer.test.mjs`.

**Scoped re-reviews, the same day.** The first found the malformed-framing difference still present on every request: the `onRequest` hook was `async`, which also yields before the old chain runs. Fix round 2 rewrote the hook in callback form and made the not-found handler a plain function. The second re-review: nothing remains. Old against new over 9,348 requests each: 121 differences are the accepted 415, none are framing, 11 are noise (random ids and ordering). Streams, disconnect, the 409 and shutdown match the old router; an error thrown while answering an error is unhandled as before; the parity file catches every way the reviewer broke a route (a missing 405, a throwing handler, a generic 404, a wrong bucket, an empty parameter reaching a handler, a missing header).

**Known difference D4, recorded:** a request with malformed framing (stray bytes after `Content-Length: 0`, or a bogus `Transfer-Encoding`) that is the very first request to a freshly started router gets Node's bare 400, because that one request waits for Fastify's `ready()`. From the second request on, and for every well-formed request, the answer equals the old router's. No browser sends such a request.

**Task 5 handed to the operator as commit-ready 2026-12-25.** Final counts: audit 0 hits on the twelve files; `http-parity` 8 of 8 (101 rows, 137 pinned answers), `route-table` 8, `request-context` 4, `request-checks` 16, `http` 159 of 159, every other file at its baseline. The task's files were already in the repository when it was handed over: commit `cd816ce` (16:22, titled for worlds) carries them in their final state, callback hook included. From Task 6 on the orchestrator notes the base commit when a task is dispatched and reads the task's diff against that commit, so a commit made mid-task cannot hide changes.

**Changes to this task made when it was briefed, all from reading the code as it now stands:**

- `HttpServices` moves to Task 6. Nothing in Task 5 would use it; its first user is the first route class.
- `RequestContext` starts with `method`, `pathname`, `segments`, `searchParams` and `routedUrl`. The extra-secrets list and the sync-error flag stay locals of the old chain, exactly as today, and join the context in Task 7, when the two routes that set them move.
- The empty-parameter rule does not use `reply.callNotFound()`. The `onRequest` hook and the not-found handler share one private method that hijacks the reply and runs the old chain; Task 20 turns both into the plain 404. The hook skips the rule when `request.is404` is set.
- The old chain is not moved physically: `handle` is split in place at the line where the chain begins, so the chain's lines do not appear in the diff at all.
- `ready()` is awaited on every request, not stored: after the first call it resolves at once, and a stored promise could reject unobserved.

`Router` after this task:

- [ ] The constructor builds the Fastify instance with `exposeHeadRoutes: false`, `rewriteUrl` returning the request's `routedUrl`, and `routerOptions.maxParamLength` set to `http.maxHeaderSize` from `node:http` (the runtime's own bound on a request line, so the library's limit can never be the one that applies). All content-type parsers are removed and one catch-all parser is added that calls back without reading. `worldsContext` is declared with `decorateRequest`.
- [ ] `onRequest` sets `Security.SecurityHeaders` on the reply and sets `request.worldsContext`. If any value in `request.params` is the empty string it answers through `reply.callNotFound()`, which during the build runs the old chain and after Task 20 the plain 404.
- [ ] The error handler answers with `ErrorAnswer.resolve` through `reply`.
- [ ] `handle(request, response)`: steps 1 to 6 of design section 3.1 unchanged; builds the `RequestContext` and ties it to the raw request; the rate limit unchanged, still using the old LLM-route expression; awaits `ready()` once; calls `fastify.routing(request, response)`.
- [ ] Everything in today's `handle()` after the rate limit becomes the public method `handleLegacy(request, response, context)`, with its own `try` and a `catch` that calls `ErrorAnswer.writeRaw`. It reads `method`, `pathname`, `segments`, `searchParams` and `extraSecrets` from the context into locals of the same names, so the chain's text does not change.
- [ ] The not-found handler calls `reply.hijack()` and awaits `handleLegacy(request.raw, reply.raw, request.worldsContext)`.
- [ ] `README.md`: the requirements line names `fastify` beside `dotenv`.
- [ ] `tests/http.test.mjs`, `SERVER_LOG_HTTP_SUITE.TestRouterRoutes`: the two `router.handle` calls with hand-built objects become real loopback requests against a server built from the same router options; every log assertion stays. Nothing else in the file changes. (Ruling R4.)

Tests:

- [ ] `tests/support/EndpointTable.mjs`: the endpoint table as frozen rows `{ group, path, sample, routes }`, `routes` mapping `HttpMethod` to `RouteBucket`, `sample` the path with fixed sample ids, alternations expanded to one row per value. The sample ids are fixed strings that exist in no table of the temporary database, so no request in the parity file changes or deletes a record another assertion needs.
- [ ] `tests/route-table.test.mjs`: each `TypeError` case of `RouteTable.add`; a path given one method answers 405 with the exact payload on the other four.
- [ ] `tests/http-parity.test.mjs`, against a real loopback server with a recording subclass of `RateLimiter` and limits high enough never to refuse:
  - for every row and each of the five methods: an unsupported method answers 405 `{ "error": "Method not allowed." }`; a supported one does not answer 405.
  - for every row and method: the limiter saw exactly one `consume` with the expected bucket (`api` for unsupported methods), or none for `exempt`.
  - one unknown value per alternation, and `/api/nope`, answer 404 `{ "error": "Not found." }` on all five methods.
  - HEAD and OPTIONS on `/api/health` answer 405.
  - `/api/x/../health` and `/api/./health` answer 200. These two are sent with `node:http` `request`, because `fetch` resolves dot segments before sending.
  - for every row with parameters, and for each parameter in it: the sample path with that one parameter emptied answers 404 `{ "error": "Not found." }` on all five methods. This covers `/api/campaigns//characters`, `/api/campaigns/` and `/api/builder/drafts/` among the rest.
  - the five security headers are on a 200, a 400, a 404 and a 405 answer.
  - a POST with `Content-Type: nonsense` answers 415 (ruling R6, option a; under option b it answers what it answers today).
  - **Review Focus 5:** `GET /api/builder/drafts/<id>` for ids `a%20b`, `a%2Fb`, `%C3%A9`, `a%25b` and a 200-character id answers 404 with the draft-not-found message naming the decoded id.

All of these pass on the old chain, except the `Content-Type` line under option (a), which is the one accepted change this task introduces. A failing row is a finding for the operator, with the old branch quoted; the implementer does not adjust code to make it pass.

## Tasks 6 to 19: one route group each

Order, smallest and safest first: 6 builder, 7 core, 8 library, 9 lore, 10 finding, 11 campaign, 12 character, 13 brain, 14 scene image, 15 generator, 16 turn, 17 memory, 18 world state (items, pacts, migration), 19 world state (relationships, facets, milestones).

**Operator ruling 2026-12-25, after the Task 11 hand-off:** "Go next, don't stop until we have this done". From Task 12 on the remaining tasks run back to back, without waiting for the operator's word or a commit between them. Everything else of the loop stays: one implementer at a time, the orchestrator's audit, diff read and test run, a fresh adversarial reviewer per task, law rounds, re-review, plan and ledger kept in step. Since a task may now start on top of the uncommitted work of the task before it, the base of each task from 13 on is a copy of `src/` and `tests/` taken at its start under `sdd-snapshots/worlds2-routing-1/task-<n>-base/`; the task's diff and the reviewer's old-against-new run are made against that copy. One hand-off at the end lists every task's files.

**Task 12 progress 2026-12-25:** Task 11 is in commit `e47816d` (worlds2 tree clean there); base commit `e47816d`. Read before briefing: the nine character branches (about 540 lines, 17 routes on 9 paths; avatar generate is `llm`) and the six private helpers only they use (`#requireEntryScope`, `#checkModelOverride`, `#snapshotHiddenFeatureSubjects`, `#ensureKnowerSubjectIfNeeded`, `#resyncHiddenFeatureSubjects`, `#bookHints`), which move with them. One part. Besides the move: the three entry decisions (`retire`, `restore`, `keep`) are the first alternation, registered as three paths with one handler and a `value` each; the avatar read is written without `reply.hijack()` as in the library; the "`q` too long" check that the glossary list and the character list share becomes one `RequestChecks` static; `HttpServices` gains what the moved code reads and it lacks (`modelAvailability` at least); Review Focus 4 (the avatar upload at and past its limit) and the busy-campaign refusals are tested here. Brief at `sdd-snapshots/worlds2-routing-1/task-12-brief.md`; implementer (Sonnet) dispatched.

**Part A (the character routes) back the same day:** orchestrator audit 0 hits on twelve files; the `Router.mjs` diff against the base commit adds seven lines and removes 698 (the nine branches, the six helpers, unread constants, fields and imports); `handle()` untouched; `Router.mjs` is 4,819 lines. `CharacterRoutes` (777 lines) read against the old branches by the orchestrator: create, patch and delete keep their statements and their order (the model-override check before the idle check); the inlined knower check equals the base commit's helper. `routes-character` 21 of 21 and every other file at its count, **except `tests/http.test.mjs`, which died with "JavaScript heap out of memory"** under the bounded command, twice, at different tests. Diagnosed by the orchestrator with measurements (see "Differences from the design"): not a defect of the character routes, but the cost of one Fastify instance per `Router` crossing the file's memory bound.

**Part B, one Fastify app for the whole process:** brief at `sdd-snapshots/worlds2-routing-1/task-12b-brief.md`; implementer (Sonnet) dispatched. `src/http/RouteApp.mjs` holds the one app and the per-request contexts; `RouteTable` becomes one `Router`'s table of handlers (`{ app, errorAnswer, runLegacy }`, `handlerFor(method, path)`); `RequestContext` gains `table`. The route classes do not change.

**Part B back the same day:** `RouteApp` (159 lines) read by the orchestrator: the Fastify construction is `Router`'s, with the per-request state taken from the context; one handler serves every route and asks the request's own table. Orchestrator run, every file under the bounded command with peak memory recorded: **`tests/http.test.mjs` 159 of 159 again, peak resident memory 308 MB** (about 450 MB at the crash before the change), in 45 seconds; `route-app` 5 of 5, `route-table` 8 of 8, `request-context` 7 of 7, `routes-character` 21 of 21, the six other route test files and every other file at their counts, `http-parity` 8 of 8 unchanged; audit 0 hits on eighteen files. One safeguard restored on the implementer's report: adding a path twice to one table throws again (Fastify's duplicate-route error used to catch it). Adversarial review (Opus, fresh) follows, over parts A and B.

**Task 11 progress 2026-12-25:** Task 10 is in commit `70bb8c8`; operator: "go next". Base commit `70bb8c8` (worlds2 tree clean there). Read before briefing: the six groups of campaign branches (about 480 lines, 8 routes on 6 paths; the bookkeeping status is `exempt`), `#assertNewCampaignSceneState`, the constant objects they read and who else reads them. In two parts:

1. **Part A, `CampaignRoutes`.** Brief at `sdd-snapshots/worlds2-routing-1/task-11a-brief.md`; implementer (Sonnet) dispatched. Besides the move: `HttpServices` gains `scribeService`, `bookSync`, `turnEngine` and `secretRedactor`; the plain-object test of a scene state, written in `#assertNewCampaignSceneState` and in `RequestChecks.assertSceneStateStyles`, becomes `RequestChecks.assertSceneStateObject`; the members of `#Flashback` that only the campaign patch reads move with it; create, wizard and patch send from inside their abort-controller callback, as the settings update does; the delete keeps its own lock choreography (it aborts the bookkeeping inside the lock, so the gate's lock-after-bookkeeping method does not fit it). `handle()` keeps its bookkeeping and `llm` expressions until Task 20.
2. **Part B, the busy-campaign fixture.** `RouteTestServer` learns to hold a model call open, so a test can keep a turn in flight or another operation under a lock. With it: the campaign delete refused with 409 while another operation runs; and the checks deferred from Tasks 9 and 10 in `tests/routes-lore.test.mjs` and `tests/routes-finding.test.mjs`. Briefed after part A is back.

**Part A back the same day:** orchestrator audit 0 hits on ten files; the `Router.mjs` diff against the base commit adds six lines (import, four fields in `HttpServices`, registration) and removes 550: the six groups of branches, `#assertNewCampaignSceneState`, all of `#Protocol`, the members of `#Solo`, `#Bookkeeping`, `#Library` and `#Flashback` nothing reads any more, and five imports; `handle()` and the campaign block untouched; `Router.mjs` is now 5,530 lines. `CampaignRoutes` (619 lines) read line by line against the old branches by the orchestrator: the wizard, the patch and the delete keep their statements and their order; the moved flashback texts and field list equal the base commit's. Private helpers beyond those the brief named, each with two or more callers: the model check when `models` is present, the "character of this campaign or 400", the blank-id test, clearing the player flag. Two things for the reviewer to measure: the model-check helper adds one microtask when no models are sent, and the plain-object test now uses `EncounterConfig.isPlainObject` (the same result for any parsed JSON value). `routes-campaign` 22 of 22, `request-checks` 28 of 28, the five other route test files 15, 12, 19, 13 and 19, `campaign-gate` 18 of 18, `http-parity` 8 of 8 unchanged, `flashback-http` 7 of 7, `http` 159 of 159, every other file at its baseline. `RouteTestServer` gained `assertRejectsFields` and `assertCreatesWithoutJsonType`, used by the finding, core and library tests too.

**Part B briefed and dispatched the same day** (Sonnet), brief at `sdd-snapshots/worlds2-routing-1/task-11b-brief.md`: tests only. A model client stand-in (`tests/support/HeldModelClient.mjs`) whose calls stay open until released, and methods on `RouteTestServer` to hold a turn in flight and to hold another operation under the campaign's shared lock; no timer or poll anywhere (a test waits on the stand-in's "a model call arrived" promise, and the wait fails at once if the held request ends first). With it: the campaign delete and the gated patch refused during a turn, the delete refused with the active-operation text while another operation runs, the hook, NPC and finding writes refused during a turn with their own checks winning, and a resolve under a held shared lock keeping the lock's status through its `catch`.

**Part B, first return and first run, the same day:** the stand-in, the hold methods of `RouteTestServer` and four of the five tests written; audit 0 hits. The fifth (a resolve under a held shared lock) was dropped on the implementer's reading, confirmed in `CampaignGate.withCampaignLock`: a shared hold does not refuse an exclusive lock, so no request can bring an error that already has a status into the resolve `catch`; a mocked service error would be a made-up input. First run by the orchestrator: no existing test broke and nothing hung; the four new tests fail at once with the fixture's own message, because a campaign with only a title has no model slots ("Director model is not configured.", "Muse model is not configured."). Sent back with the output: the fixture gives the held campaign its models. **Fixed and rerun the same day:** the fixture sets the `director`, `composer` and `muse` slots on the campaign before it sends the held request (a turn needs the first two, the muse replies route, which is the shared-lock operation it holds, needs the third). Orchestrator checks: audit 0 hits; `routes-campaign` 24 of 24, `routes-lore` 13 of 13, `routes-finding` 16 of 16, on three runs each, about four seconds a file, nothing left open or behind; every other file at its baseline (`http` 159 of 159, `http-parity` 8 of 8 unchanged). **Adversarial review (Opus, fresh), the same day, over parts A and B:** the moved routes could not be broken; no High or Medium finding. 14,766 requests per side over raw sockets against the full source tree of the base commit, compared on status, headers, body, log calls, buckets and a dump of every table of the temporary stores: the only differences were forced unserialisable store results, which the real store cannot produce (paths on every method 10,510; patch 2,100, solo and ensemble, in and out of a flashback; wizard 985 and legacy lorebook 227; list and create 529; delete, status, protocol and template 254; busy campaign and failures 161). Client disconnects before, around and after a held model check left the same log and the same stored state. The helpers answer as the code they replaced for every input sent; the extra microtask of the model-check helper is used by no HTTP path it could find. The fixture has no timer or poll and its hook order is right. The older test files lost no assertion. Each finding was checked by the orchestrator:

| Finding | Kind | Decision |
|---|---|---|
| "Require the campaign, then require it idle" in `CampaignRoutes` and as `LoreRoutes.#requireIdle`; "require the campaign, then read the checked body" in `CampaignRoutes` and as `LoreRoutes.#readCampaignBody` | reuse law | Fix round: `CampaignGate.requireIdleExistingCampaign(campaignId)` and `CampaignGate.readCampaignBody(campaignId, rawRequest, allowedKeys, label, readOptions)` |
| The model check that runs only when `models` is present, in `CampaignRoutes` and `CoreRoutes` | reuse law | Fix round: `ModelChecks.checkOptionalSlotModels(modelsPayload, options)` |
| "Not a plain object, so 400 with a message" in `CampaignRoutes`, `RequestChecks.assertSceneStateObject` and `CoreRoutes` | reuse law | Fix round: `RequestChecks.assertPlainObject(value, message)`, with the test the old code used |
| `'timeLabel'` written twice in the constants moved with the patch | text defined twice | Fix round |
| A second hold on one held test server returns without the campaign being busy (no test does it today) | Low, fixture | Fix round: one stand-in serves one hold, a second throws |
| Six repeats in test files (an unknown-key text, a scene style and its two messages, the busy text, a player-flag read-out, a composed message, the 405 loop) | reuse law | Fix round |
| Untested: the idle gate of the patch for three of its four fields; the `style` rejection of the patch and the remote-ids rejection of the wizard; an unchanged flashback and a time label differing only in case being accepted; legacy lorebook entries merged with existing presets and trimmed | test gap on working code | Folded into the round, being cheap |
| Untested: the delete's lock mode, its `endDelete` and its bookkeeping abort; the stored-models argument and the transaction of the patch; the order and several inner checks of the wizard | test gap on working code | Dropped: each needs a contrived setup, and the side-by-side run covered them for this task |
| An unserialisable store result: old sends a broken 200 or 201, new a clean 400 | stand-in only | Dropped |

**Fix round back the same day** (part A implementer, Sonnet): all items fixed as decided. `CampaignGate` gained `requireIdleExistingCampaign` and `readCampaignBody`, `ModelChecks` gained `checkOptionalSlotModels`, `RequestChecks` gained `assertPlainObject` (the settings route's `sceneStyles` test was the same test and uses it too); `LoreRoutes` lost two private helpers and `CampaignRoutes` two; a held test server refuses a second hold before it sends anything; the test repeats moved to `RouteTestServer`; the four test additions made. Orchestrator checks: audit 0 hits on nineteen files; `routes-campaign` 24 of 24, `routes-finding` 16 of 16, `routes-lore` 13 of 13, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 29 of 29, `campaign-gate` 20 of 20, `model-checks` 8 of 8, `http-parity` 8 of 8 unchanged, `flashback-http` 7 of 7, `http` 159 of 159, every other file at its baseline; nothing left behind. **Scoped re-review (same reviewer), the same day:** the fixes hold; no finding at any severity. 7,191 more requests per side, old against new (the lore writes 2,826, idle, during a held turn and under a held shared operation; the settings update 109; create, wizard, patch, delete, save-template, busy campaign and disconnects again): the only differences were the ruled-out unserialisable results. A second hold on a held server throws before anything is sent. Every added test kills its mutant; all eleven repeats are gone; no assertion was lost. Its last pass for repeats listed seven items, all sent back as a last round: a parameter of `readCampaignBody` no route passes; the ensemble form of that method, written twice in `FindingRoutes` (it becomes `CampaignGate.readEnsembleCampaignBody`); one key written twice in the gate test; and texts and one loop that test files repeat from `RouteTestServer`.

**Last round back the same day:** the seven items fixed. Orchestrator checks: audit 0 hits on twenty files; `routes-campaign` 24 of 24, `routes-finding` 16 of 16, `routes-lore` 13 of 13, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 29 of 29, `campaign-gate` 21 of 21, `model-checks` 8 of 8, `http-parity` 8 of 8 unchanged, `flashback-http` 7 of 7, `http` 159 of 159, every other file at its baseline; nothing left behind. **Final confirmation (same reviewer), the same day:** the fixes hold; no findings. 2,721 more requests per side on the two finding writes (ensemble, solo and missing campaigns, each idle, during a held turn and under a held shared operation; 26 bodies): no difference. The seven items are gone with no new repeat; no test checks less (the gate test gained two checks). **Task 11 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `70bb8c8`. `Router.mjs` is 5,530 lines; the six route classes are 177, 602, 505, 167, 510 and 351 lines.

Carried forward for later route tasks: a campaign made busy in a test comes from `RouteTestServer.startHeldForTest` with `holdTurn` or `holdSharedOperation` (one hold per held server); a route under a campaign opens with `CampaignGate.readCampaignBody`, `readEnsembleCampaignBody` or `requireIdleExistingCampaign` where its old branch has that pair; an optional `models` payload goes through `ModelChecks.checkOptionalSlotModels`; a "must be a plain object" refusal through `RequestChecks.assertPlainObject`.

**Task 10 progress 2026-12-25:** Task 9 is in commit `c727486`; operator: "Next". Base commit `c727486` (worlds2 tree clean there). Read before briefing: the three finding branches (about 100 lines, 3 routes on 3 paths, all `api`), `static #Findings`, the gate's ensemble check and lock. One part. Besides the move:

1. **`CampaignGate.withExclusiveLockAfterBookkeeping(campaignId, action)`.** Counted in the old chain: 27 of its 43 exclusive campaign locks start by awaiting the campaign's bookkeeping, and both finding writes do. The pair gets one home on the gate before a second route class writes it.
2. `HttpServices` gains `pedantService`; `Router` loses its private field for it, `static #Findings` and the `FindingStatus` import.
3. The resolve route keeps its `try` and `catch` as they are: the send inside the `try`, the service's "not found" and "already resolved" errors turned into 404 and 409 by their message, any other error without a status given 400.
4. The 409 of a busy campaign on the two writes is not tested in this task: it waits for the fixture of Task 11, like the lore writes.

Brief at `sdd-snapshots/worlds2-routing-1/task-10-brief.md`; it names the four sibling classes and test files to compare against and allows a sibling to change only where the reuse law moves something to a shared place. Implementer (Sonnet) dispatched.

**Back the same day:** orchestrator audit 0 hits on nine files; the `Router.mjs` diff against the base commit adds three lines (import, `pedantService` in `HttpServices`, registration) and removes the three finding branches (101 lines), `static #Findings`, the `FindingStatus` import and the private field for the pedant service; `handle()` untouched; `Router.mjs` is now 6,081 lines. `FindingRoutes` (164 lines) read line by line against the old branches by the orchestrator: every handler keeps its statements and their order, the resolve `try` and `catch` included. `routes-finding` 15 of 15, `campaign-gate` 18 of 18 (two new), the four other route test files 12, 19, 13 and 19, `request-checks` 27 of 27, `http-parity` 8 of 8 unchanged, `http` 159 of 159, every other file at its baseline. The implementer moved to `RouteTestServer` what the new test file would have repeated (`collectionPath`, `itemPath`, `listedIds`, `createCampaignId`) and switched `routes-lore` and `routes-library` to them. It reported two repeats against `tests/campaign-gate.test.mjs` that the brief kept it from fixing (seeding a narrator turn pair; the solo-campaign text); ruled by the orchestrator: both move to `RouteTestServer` before the review. Done the same day (`commitNarratorTurnPair(store, campaignId)` and `Text.NotAvailableForSolo`); audit 0 hits on nine files; `routes-finding` 15 of 15, `campaign-gate` 18 of 18, `routes-lore` 12 of 12, `routes-library` 19 of 19. **Adversarial review (Opus, fresh), the same day:** the behaviour could not be broken; no High or Medium finding. About 22,700 request pairs over raw sockets against the full source tree of the base commit, 0 differences beyond the accepted framing (bodies 6,704; path shapes on eight methods 5,934; the resolve matrix 5,556; list queries 3,344; ids 860; errors injected from the service, the wait and the lock 157; held bookkeeping and races 139; a real turn in flight 44; a deletion in progress 6). On a busy campaign both writes answer 409, their own key, action and text errors win over it, and the list is not gated. Three simultaneous resolves of one finding give one 200 and two "already resolved" 409s on both sides. The new gate method matched the old pair in 11 scenarios, lock release included. The older test files lost no assertion. Each finding was checked by the orchestrator:

| Finding | Kind | Decision |
|---|---|---|
| Six repeats in the route test files (a 404 assertion three times and a store read twice in `routes-finding`; the joined ids of two pages, a bogus campaign id, the "campaign not found" loop and the content-type pair across files) | reuse law | Fix round, into `RouteTestServer` or one function of the file |
| A lost space in the `HttpServices` constructor docblock | formatting | Folded into the round |
| No test sends `replacementText: null`, which is what the browser sends; none pins that the action check comes before the text check; none covers a failing bookkeeping wait in the new gate method | test gap on working code | Folded into the round, being cheap |
| No test covers the `catch` leaving an error that already has a status alone (reachable: a resolve during a campaign deletion gets the lock's 409 inside the `try`); none catches a write without its lock, or dismiss-all's idle check moved before the body read | test gap on working code | Deferred to the Task 11 fixture, which then holds a turn in flight and a deletion in progress |
| A forced unserialisable result: old sends an empty 200, new answers 400 or 500 | stand-in only (the service returns plain objects) | Dropped |
| Two rows of the shared-interfaces table were behind | plan | Updated with this note |

**Fix round back the same day** (Sonnet): the six repeats fixed (two functions in `routes-finding`; `readTwoPageIds`, `assertCampaignNotFound`, `Sample.BogusCampaignId` and `Sample.ContentTypesWithoutJson` in `RouteTestServer`, used by the finding, lore and library tests), the docblock space restored, the three test additions made. Orchestrator checks: audit 0 hits on nine files; `routes-finding` 15 of 15, `campaign-gate` 18 of 18, `routes-lore` 12 of 12, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 27 of 27, `http-parity` 8 of 8 unchanged, `http` 159 of 159, every other file at its baseline; no temporary folder left. (The implementer's earlier question whether an empty finding id now reaches the handler is answered by the router's own hook, which hands every empty parameter to the old chain.)

**Scoped re-review (same reviewer), the same day:** the six repeats are gone and the three added tests catch their mutants. Two things came in with the round and three older repeats were listed in its last pass; all five went back as a last, test-only round:

| Item | Decision |
|---|---|
| The lore paging test checks less: the joined ids of two pages no longer show that the first page holds one item (caused by the orchestrator's instruction to merge the two assertions) | `readTwoPageIds` asserts the first page holds exactly one item |
| "Rejects, count is zero, a following exclusive run works" twice in one gate test, from the round's new check | One function of the file |
| The server config and its file names in `tests/campaign-gate.test.mjs` and `RouteTestServer.start` (from Task 3) | One static of `RouteTestServer` builds the config |
| "Clear the log, a 500, one logged error" in two route test files and inside `assertRedactedListFailure` | One method of `RouteTestServer` |
| The empty-body 400 assertion in two route test files | One method of `RouteTestServer` |

**Last round and final confirmation, the same day:** the five items fixed in test files only (`readTwoPageIds` asserts one item on the first page; `assertRejectsAndReleases` in the gate test; `RouteTestServer.createConfig`; `assertLoggedServerError`, into which `assertSingleHttpError` was folded; `assertRejectsEmptyBody`), then the gate test's own method names and campaigns path replaced by `HttpMethod` and `RouteTestServer.CampaignsPath`. Orchestrator checks: audit 0 hits on eleven files; `routes-finding` 15 of 15, `campaign-gate` 18 of 18, `routes-lore` 12 of 12, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19; no source file changed since the full run of the fix round. The reviewer's confirmation: the fixes hold; a list that ignores `limit=1` is now caught on all three paged lists; the five items are gone with no new repeat; no test lost an assertion (the gate test is stricter). **Task 10 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `c727486`.

**Task 9 progress 2026-12-25:** Task 8 is in commit `8e2c7bb`; operator: "Next". Base commit `8e2c7bb` (worlds2 tree clean there). Read before briefing: the six lore branches inside the campaign block (251 lines, 12 routes on 6 paths, all `api`), the head of the campaign block (nothing runs before the branches besides `const campaignId = segments[2]`), `CampaignGate`, the constants of `#Solo` and their other readers. In two parts, as Task 8 was:

1. **Part A, one shared "read the body and check its keys".** Counted in the old chain: 48 of the 53 body reads left are directly followed by `assertAllowedKeys`, and `BuilderDraftRoutes`, `CoreRoutes`, `LibraryRoutes` and `AvatarResponder` each write that pair, some behind private helpers of their own. Under the reuse law it becomes `RequestChecks.readCheckedBody(rawRequest, allowedKeys, label, readOptions = {})`, used at the nine places in those four files where the check directly follows the read; no behaviour change, `Router.mjs` untouched. Brief at `sdd-snapshots/worlds2-routing-1/task-9a-brief.md`; implementer (Sonnet) dispatched. Its source changes came back with the audit at 0 hits; it stopped on the test step because the brief named a request stand-in no existing test has, and was told to build one from a `Readable` with a `headers` object (what `Security.readJsonBody` reads was checked in the source first). **Part A through the orchestrator's checks the same day:** audit 0 hits on six files; the source diff is the nine converted places, the new static, one private helper and two imports deleted, nothing else; `request-checks` 23 of 23 (five new), `routes-builder` 13 of 13, `routes-core` 19 of 19, `routes-library` 19 of 19, `avatar-responder` 4 of 4, `avatars` 13 of 13, `library-http` 7 of 7, `builder-drafts-http` 4 of 4, `scene-images-http` 5 of 5, `http-parity` 8 of 8 unchanged, `http` 159 of 159.
2. **Part B, `LoreRoutes`.** Brief at `sdd-snapshots/worlds2-routing-1/task-9b-brief.md`; implementer (Sonnet) dispatched after part A passed. Besides the move: `HttpServices` gains `campaignGate`; `Router.#Solo.Messages.queryTooLong`, read by the glossary list and by the world-state search check that stays, becomes `RequestChecks.queryTooLongMessage(maxLength)`; `RouteTestServer` gains `createCampaign(body)`, which every later route test file needs; the brief names the sibling classes and test files to compare against for repeats. Not tested in the repository, left to the reviewer's side-by-side run: the 409 of a busy campaign on the hook and NPC writes, which needs a turn in flight (the server builds its own turn engine and exposes no gate).

**Part B back the same day:** orchestrator audit 0 hits on eleven files; the `Router.mjs` diff against the base commit adds four lines (import, `campaignGate` in `HttpServices`, registration, the `RequestChecks.queryTooLongMessage` read) and removes the six lore branches (252 lines), the `#Solo` members nothing reads any more and the `LoreCategory` import; `handle()` untouched; `Router.mjs` is now 6,196 lines. `LoreRoutes` (378 lines) read line by line against the old branches by the orchestrator: every handler keeps its statements and their order; three private helpers bind the repeated openings (require the campaign and read the checked body; the same and require idle; require the campaign and require idle) and one the shared ending of the deletes. `routes-lore` 12 of 12, `request-checks` 24 of 24, the three other route test files 19, 13 and 19, `http-parity` 8 of 8 unchanged, `http` 159 of 159, every other file at its baseline. The implementer moved to `RouteTestServer` what the lore test file would have repeated from its siblings (`createCampaign`, `sendExpecting`, `unknownKeyMessage`, `assertMethodNotAllowed`, `assertRejectsBadBodies`, `assertRejectsBadListQuery`, `assertRedactedListFailure`, the campaigns path and two texts) and reported that the brief kept it from switching the sibling files over; ruled by the orchestrator: the three older route test files are switched to the shared members in the same task, no assertion dropped. **Conversion back the same day:** test files only; the same tests in each file (builder 13, core 19, library 19, lore 12); `RouteTestServer` also gained `readOk`, `createItem`, `patchItem` and `assertDeleted`, which stood in two or more files; orchestrator audit 0 hits on fourteen files; the four route test files and `request-checks` pass; no temporary folder left. **Adversarial review (Opus, fresh), the same day, over parts A and B and the test conversion:** the behaviour could not be broken; no High or Medium finding. About 18,000 request pairs over raw sockets against the full source tree of the base commit, 0 differences beyond the accepted framing (list queries 11,426; path shapes on nine methods 3,612; ids 1,102; bodies on both campaign types 716; the nine places that now use `readCheckedBody` 656; neighbours still in the old chain 372; a busy campaign, ensemble and solo, 98). On a busy campaign the hook and NPC writes answer 409 after the key check and before the store, and the lists and the glossary routes are not gated, on both sides. The three older route test files lost no assertion. Operator: "Go on". Each finding was checked on the line by the orchestrator:

| Finding | Kind | Decision |
|---|---|---|
| `Router.#Solo.Method.Delete` has no reader left (the brief wrongly listed all of `#Solo.Method` as still read) | unused symbol | Fix round |
| The "trim an optional query parameter, blank means absent" read stands in `LoreRoutes` (category) and `LibraryRoutes` (role) | reuse law | Fix round: one `RequestChecks.parseOptionalTextParam(searchParams, name)` |
| The "unknown key answers 400" statement stands at four places in three route test files | reuse law | Fix round: one `RouteTestServer.assertRejectsUnknownKey(method, path, label)` |
| `LoreRoutes` holds the text 'Cannot filter encounter NPCs by both active and presence.', which `SqliteStore.Settings.SoloMessages.NpcFilterMutualExclusion` holds too (the old chain had the copy) | text defined twice | Fix round: read from the store's settings |
| Mutants no test catches: a `q` of exactly the maximum length rejected; a category passed on untrimmed; the NPC list not passing `limit` or `after`; the NPC patch checked against the create keys | test gap on working code | Folded into the round, being cheap |
| The idle check on the three encounter-NPC writes has no test in the repository (the hook writes have one in `tests/http.test.mjs`); nor has the order of the idle check and the body read | test gap on working code | Dropped for this task: it needs a turn in flight. Task 11 has to build that fixture for the campaign delete; `tests/routes-lore.test.mjs` gains the 409 checks for the hook and NPC writes then |
| The "active and presence together" test passes without the route's own check, because the store rejects the pair with the same text | Low | Dropped: the answer is the same either way, and the route's check is old code |
| Mutants no test catches: the deleted id trimmed; hook create registered in the `llm` bucket | test gap on working code | Dropped: the first needs a contrived id, the second is read by nothing until Task 20 |

**Fix round back the same day** (part B implementer, Sonnet): the four law items fixed as decided and the four test additions made (the NPC patch is pinned with `handle`, a key create accepts and patch does not). Orchestrator checks after the round: audit 0 hits on fourteen files; `routes-lore` 12 of 12, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 25 of 25, `http-parity` 8 of 8 and `library-http` 7 of 7 with their files unchanged, `http` 159 of 159, every other file at its baseline; no temporary folder left.

**Scoped re-review (same reviewer), the same day:** the fixes hold; no behaviour finding of any severity; `category` and `role` re-run old against new over 1,412 pairs each and `active` with `presence` over 180, 0 differences; the four mutants are now caught. Its last, complete pass for repeats, each checked on the line by the orchestrator:

| Repeat | Decision |
|---|---|
| The two-page read (`limit=1`, cursor, `after`) in two route test files, added by the first round's new tests | Second law round: `RouteTestServer.readTwoPages(listPath)` |
| The "one named unknown key answers 400" statement in three route test files | Second law round: `assertRejectsUnknownKey` takes the key |
| The glossary body read twice in `LoreRoutes` | Second law round: one private reader |
| `'?q='` as a constant in two route test files | Second law round: `RouteTestServer.Sample` |
| "`null` means 404" written by three private helpers in `LibraryRoutes` and `BuilderDraftRoutes` beside `RequestChecks.requireFound`, and "nothing deleted means 404" in three classes | Second law round: `requireFound(result, message)` takes the message; new `RequestChecks.requireDeleted(deleted, message)` |
| The `HttpServices` constructor guard and its text in all four route classes | Second law round: `HttpServices.assertInstance(services, ownerName)` |
| The `{ deleted: true, id }` send in three classes | Left: one statement, and the id is trimmed in two groups and not in the third |
| The builder test of malformed and non-object bodies beside `assertRejectsBadBodies` | Left: the draft create accepts an empty body, so the shared method does not fit |

**Second law round back the same day:** the six repeats fixed as decided. Two corrections by the orchestrator before the tests ran: `requireDeleted` tests `!deleted`, exactly what the old deletes tested (the instruction had said "unless true"); and the missing-avatar read of `LibraryRoutes`, found by the implementer, uses `requireFound` too. Orchestrator checks: audit 0 hits on fourteen files; `routes-lore` 12 of 12, `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 27 of 27, `http-parity` 8 of 8 and `library-http` 7 of 7 unchanged, `http` 159 of 159, every other file at its baseline; `Router.mjs` 6,195 lines, the four route classes 177, 514, 510 and 371. **Final confirmation (same reviewer), the same day:** the fixes hold; no finding at any severity and no new code-law breach. 1,345 request pairs old against new on every not-found answer and every delete of the builder, library and lore routes (unknown, encoded, padded and very long ids, second deletes, the avatar read before upload and after delete): 0 differences. All six store delete methods return `true` and then `false`. Each route class still refuses a wrong constructor argument with the same `TypeError` text. All six repeats are gone, and no test lost an assertion. **Task 9 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `8e2c7bb`.

**Task 8 progress 2026-12-25:** Task 7 is in commit `e60abcb`; operator: "Proceed". Base commit `91731df` (worlds2 tree clean there). Read before briefing: the library block (365 lines, 18 routes on 10 paths, one of them `llm`), `static #Library`, `AvatarResponder`, the two existing route classes and their test files. Three things this task adds to the plan, each a law fix or a correction read in the code, none a change of behaviour:

1. **Part A, one shared test server.** `tests/routes-builder.test.mjs` and `tests/routes-core.test.mjs` each carry the same scaffolding (network-refusing client, recording log, temporary config, server start and stop, request sender, error assertion); a third copy would follow now and eleven more later. Under the reuse law it moves to `tests/support/RouteTestServer.mjs` and both files use it; no test is added, removed or weakened. `tests/http-parity.test.mjs` holds a similar copy and keeps it until Task 20, because this plan requires that file unchanged as the parity proof. Brief at `sdd-snapshots/worlds2-routing-1/task-8a-brief.md`; implementer (Sonnet) dispatched.
2. **`RequestChecks.parseListQuery(searchParams, limitRule)`** returns `{ limit, after, q }`, read in the old order (limit, cursor, `q`). The three statements stand in `BuilderDraftRoutes.listDrafts` and would stand again in both library lists; one shared static replaces them in all three.
3. **A raw avatar answer is written without `reply.hijack()`.** The conversion row below says to hijack before a raw avatar write. Read in the installed Fastify (`lib/wrap-thenable.js`, `lib/reply.js`): after `hijack()` an error thrown by the handler is neither answered nor logged, so a failing writer would leave the request hanging where the old chain answered 500 and wrote one log line; and `reply.sent` is already true once the raw response has ended, so Fastify adds nothing after a finished raw write. `AvatarResponder.sendAvatarBlob` writes and ends the response in one synchronous call, so the handler calls it and returns the reply, without hijacking: a throw before anything is written reaches the router's error handler as before. The hijack row stays for streams, which stay open. To be measured by the Task 8 review against the base-commit router.

**Part A back the same day:** `tests/support/RouteTestServer.mjs` created, the two route test files converted; orchestrator audit 0 hits; both diffs are call-site changes only; `routes-builder` 13 of 13 and `routes-core` 19 of 19, same tests as before; no temporary folder left. Four items from the orchestrator's read go into part B, which touches the class anyway: the request object and the constructor's parts checked with `OptionsCheck`, a private static with one reference inlined, and the cleanup of the temporary folder when the server fails to start (the builder file did that before part A).

Part B (the library routes) is briefed at `sdd-snapshots/worlds2-routing-1/task-8b-brief.md`; implementer (Sonnet) dispatched after part A passed.

**Part B back the same day:** orchestrator audit 0 hits on ten files; the `Router.mjs` diff against the base commit adds three lines (import, `avatarResponder` in `HttpServices`, registration) and removes the library block (366 lines), the `#Library` and `#Avatar` members nothing reads any more and the `WorldTemplate` import; `handle()` untouched; `Router.mjs` is now 6,472 lines. `LibraryRoutes` read line by line against the old block by the orchestrator: every branch keeps its statements and their order. `routes-library` 18 of 18, `request-checks` 18 of 18 (two new), `routes-builder` 13 of 13, `routes-core` 19 of 19, `http-parity` 8 of 8 unchanged, `library-http` 7 of 7 unchanged, `http` 159 of 159, every other file at its baseline. One error in the brief, found by the implementer: the brief's test of a failing avatar writer used an avatar with a `null` blob and expected 500, but that throws a `TypeError`, which `ErrorAnswer.statusFor` answers 400 without a log line, in the old chain as well. The test was added with a writer that fails on a plain `Error`: it answers 500 with one `http.error` line, so the write without `reply.hijack()` is answered and logged as the old chain did; `routes-library` is 19 of 19 on three runs.

**Adversarial review (Opus), the same day, parts A and B together:** the eighteen routes, `parseListQuery` and the test refactor could not be broken; no High or Medium behaviour finding. 31,750 request pairs over raw sockets against the full source tree of the base commit, 0 differences beyond the accepted framing (ids, shapes and methods 17,833; lists 12,129 with the builder list; bodies 1,285; avatars 336; body limits 86; guards 48; generate 33); a seeded breakage was detected. The avatar read without `reply.hijack()` is byte-identical on 200 and 304, on close and keep-alive, behind and in front of pipelined requests and under client disconnects; a writer that throws before writing gets the same answer and log line; with `reply.hijack()` added the tests hang, so the rule is pinned. Part A lost no assertion. Each finding was checked on the line by the orchestrator:

| Finding | Kind | Decision |
|---|---|---|
| The "one `http.error` call with these fields" block stands twice in `routes-library` and once each in the other two route test files | reuse law | Fix round: one `RouteTestServer.assertSingleHttpError(fields)` |
| The security-header check stands in all three route test files | reuse law | Fix round: one static `RouteTestServer.assertSecurityHeaders` |
| `EncodedIdCases` in two files, `NonServices` and its loop in three | reuse law | Fix round: statics on `RouteTestServer` (`EncodedIdCases`, `assertRequiresServices(construct)`) |
| `LimitRule` identical in `LibraryRoutes` and `BuilderDraftRoutes` (`LibraryStore.Settings` aliases `StorePagination.Settings`) | reuse law | Fix round: the rule lives once in `RequestChecks`; `parseListQuery(searchParams)` takes no rule |
| Mutants no test catches: character create or patch accepting an empty body; the character list dropping `q` or `after`; world patch checked against the create keys | test gap on working code | Folded into the round, being cheap |
| Mutants no test catches: the delete answer's id not trimmed; the second template check after the avatar upsert; avatar generate registered in the `api` bucket | test gap on working code | Dropped: the first two need a contrived request, the third is read by nothing until Task 20, which tests it |
| A writer that throws after its headers are written: old sends the headers and a cut body, new closes the connection; same log line | Low, stand-in only (the store always returns a buffer) | Dropped |
| An `updatedAt` holding a newline: old sends a corrupt 400, new a correct one | Low, stand-in only | Dropped |
| `RouteTestServer.start`: if starting and then stopping both throw, the stop error surfaces | Nit | Dropped |

**Fix round back the same day** (part B implementer, Sonnet): the four reuse-law items fixed as decided, the three test additions made (a world patch carrying `builtinKey`, which create accepts and patch does not, pins the patch key list). One more repeat found by the orchestrator reading the fixed files and fixed in the same round: starting a server for one test and stopping it at the test's end stood in two files and is now `RouteTestServer.startForTest(testContext, options)`. Orchestrator checks after the round: audit 0 hits on ten files; `routes-library` 19 of 19, `routes-builder` 13 of 13, `routes-core` 19 of 19, `request-checks` 18 of 18, `http-parity` 8 of 8 and `library-http` 7 of 7 with their files unchanged, `http` 159 of 159, every other file at its baseline; no temporary folder left.

**Scoped re-review (same reviewer), the same day:** the fixes hold; no behaviour finding of any severity; the three lists re-run old against new over 12,129 request pairs with 0 differences; no test lost or weakened an assertion; the mutants for the empty character body and for a dropped `q` or `after` are now caught (the patch-key mutant cannot be seen over HTTP, because `WorldTemplate.validateInput` rejects the same key with the same answer). Two repeats it had not reported in its first pass, both in test files and both sent back as a second law round: the past-limit check written out in `routes-core` where `RouteTestServer.assertPastLimitCloses` exists; and constants with the same meaning and value in two or three of the route test files (answer texts, sample bodies, queries), which move to `RouteTestServer.Text` and `RouteTestServer.Sample`, kept as literal strings so a changed source text is still caught. Left as it is, by the orchestrator's call: the `before` and `after` hooks of each file (per-file wiring with its own values).

**Second law round and its check, the same day:** both repeats fixed in the three route test files and `RouteTestServer` only; orchestrator audit 0 hits on ten files; `routes-library` 19 of 19, `routes-core` 19 of 19, `routes-builder` 13 of 13, `request-checks` 18 of 18. The reviewer confirmed: both findings gone, no test body changed beyond the names of the constants it reads and the one helper call, and the past-limit test of `routes-core` is still a real check (it fails when the settings limit is raised by one byte). Accepted as they are: `Sample.JsonMime` has one reader; `Zero` and `One` live in `Sample`. **Task 8 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `91731df`. For every later route task: its test file starts from `RouteTestServer`, and its brief names the sibling route classes and test files to compare against for repeats.

**Task 7 progress 2026-12-25:** Task 6 is in commit `08d6fdb`; operator: "Go on". Base commit `08d6fdb`. Brief at `sdd-snapshots/worlds2-routing-1/task-7-brief.md`. Implementer (Sonnet) back the same day: orchestrator audit 0 hits; the `Router.mjs` diff against the base commit removes the core block, the image-model helper and the constants, fields and imports nothing else reads, and adds the registration, the eleven-field `HttpServices` and the context reads; `Router.mjs` is now 6,886 lines (8,104 at the baseline); `routes-core` 19 of 19, `request-context` 7 of 7, `http-parity` 8 of 8 unchanged, `http` 159 of 159, every other file at its baseline. The class has three private helpers under the reuse law (the API-key summary, the catalog answer, the image-model check). `Router` lost six private fields nothing in it reads any more; `RuleDefaults` and `WorldDefaults` are now built where `HttpServices` is built. **Adversarial review (Opus), the same day:** the task could not be broken; no High, Medium or behavioural Low. Two differential runs of the base-commit router against the new one (1,970 and 3,538 exchanges): every settings rejection alone and in pairs, the candidate key (redacted in the answer and handed to the log on both; five pipelined requests on one connection do not inherit secrets), every sync outcome, 19 disconnect scenarios, body limits, all methods. The only differences were the accepted ones. `Router`'s constructor validates every option as before (527 constructions with junk options gave the same error classes and texts). No fix round: nothing at Medium or above and no code-law breach on changed lines. Dropped by the orchestrator, as test gaps on working code: five deliberate breakages of `CoreRoutes` that no test in the repository catches (manual save ignoring the scheduler; an aborted push being logged; `unchanged` reported as saved; the abort signal not reaching the catalog; health ignoring `getSyncStatus`), and a few settings rejections that `routes-core` leaves to `http.test.mjs` or to the store's own checks. The reviewer's side-by-side run covered each of them for this task. Noted: `CoreRoutes` builds the two image-model texts from a field name where `SqliteStore.Settings` holds the same texts as constants; the old router did the same. **Task 7 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `08d6fdb`. Read from the core block (296 lines) before briefing: eight routes on seven paths, all bucket `api`, no path parameter; the settings `PUT` sends its answer from inside the abort-controller callback, so the handler sends there without returning the reply and returns it after the `await`; the candidate API key and the sync-error flag move from locals of the old chain to the request context (`extraSecrets`, `markSyncErrorLogged()`), which the Fastify error handler and `handleLegacy` then read; `HttpServices` gains ten fields; `#validateOptionalImageModelSetting` has no other user and moves with the settings route.

**Task 6 progress 2026-12-25:** operator: "Good, next". Base commit `5531ee8`. Brief at `sdd-snapshots/worlds2-routing-1/task-6-brief.md`. Implementer (Sonnet) back the same day: the `Router.mjs` diff against the base commit adds seven lines (three imports, three registration lines, one constant read) and removes the builder block, `static #Builder` and one import; orchestrator audit 0 hits; `routes-builder` 11 of 11, `http-parity` 8 of 8 with the file unchanged, `builder-drafts-http` 4 of 4, `http` 159 of 159, every other file at its baseline. One pre-review bounce: a message function with one caller was folded into it. Under the reuse law the class has three private helpers (the not-found error, the create-and-patch key check, the draft answer). **Adversarial review (Opus), the same day:** the six routes could not be broken. 8,638 comparisons of the base-commit router against the new one over raw sockets (a draft's whole life, body limits to the byte, 4,000 fuzzed paths, odd ids, every method, keep-alive, pipelining, slow and broken bodies): 0 differences beyond the accepted framing. Response headers, old against new: `Transfer-Encoding: chunked` is gone and `Content-Length` is present and always equals the body's byte length; `Content-Type`, `Connection`, `Keep-Alive`, `Date` and the five security headers are the same; header names set through Fastify are lower case on the wire, which no client can tell apart. No High or Medium. One Low with a made-up input only (an error whose `statusCode` is outside 100 to 599 now gets Fastify's own 500 body; no code behind these routes sets a status), recorded and not fixed. One reuse-law item: the "draft is null, throw not found" block stood three times; fix round 1 makes it one helper and adds the size-limit checks for patch and duplicate that the test file lacked. Four rules for every later route class came out of the review and are now in "Conversion rules". Scoped re-review of the fix round: nothing remains; 8,638 comparisons with 0 differences again, and 144 more on the store call (called exactly once, before the not-found check, also when the store returns `null`, `undefined` or throws). Final counts: audit 0 hits; `routes-builder` 13 of 13 (three runs); `http-parity` 8 of 8 unchanged; every other file at its baseline. **Task 6 handed to the operator as commit-ready 2026-12-25**, uncommitted on top of `5531ee8`. Read from the builder block before briefing: six routes on three paths, all bucket `api`; the store is the only dependency, so `HttpServices` starts with the one field `store` and gains a field when a later route class first needs it; the "draft not found" throw stands four times and becomes one helper; the body limit of 1 MiB is also read by the from-wizard route that stays in the old chain, so it lives once on `BuilderDraftRoutes`.

Every one of these tasks has the same shape.

**Files:** create `src/http/routes/<Name>Routes.mjs` and `tests/routes-<group>.test.mjs`; modify `src/http/Router.mjs`.

| Task | Class | Table group |
|---|---|---|
| 6 | `BuilderDraftRoutes` | builder |
| 7 | `CoreRoutes` | core |
| 8 | `LibraryRoutes` | library |
| 9 | `LoreRoutes` | lore |
| 10 | `FindingRoutes` | finding |
| 11 | `CampaignRoutes` | campaign |
| 12 | `CharacterRoutes` | character |
| 13 | `BrainRoutes` | brain |
| 14 | `SceneImageRoutes` | scene image |
| 15 | `GeneratorRoutes` | generator |
| 16 | `TurnRoutes` | turn |
| 17 | `MemoryRoutes` | memory |
| 18 | `WorldStateRoutes` | world state rows for items, pacts, migrate, restructure |
| 19 | `RelationshipRoutes` | world state rows for relationships, facets, milestones |

**Consumes:** `HttpServices`, `RouteTable`, `HttpMethod`, `RouteBucket`, `request.worldsContext`, the shared classes.

Steps:

- [ ] Create the class. `register(table)` calls `table.add` once per path of the group in the endpoint table, with the buckets listed there.
- [ ] Each handler is the old branch for that path and method, converted by the conversion rules and nothing else.
- [ ] Private helpers and constants used only by this group move into the class. A helper left with one caller is inlined into that caller. A helper still used by the old chain stays where it is until its last user moves.
- [ ] `Router` constructs the class with the `HttpServices` instance and calls `register`. The group's branches are deleted from `handleLegacy`.
- [ ] The first task of this series also proves the reply path end to end, so its review reads the Fastify error handler and `onRequest` against design section 3.1 steps 10 and 11.

Tests in `tests/routes-<group>.test.mjs`, written after the code, against a real loopback server:

- [ ] On one body route of the group: no `Content-Type` header and `text/plain` are read as today; malformed JSON answers 400 "Malformed JSON request body."; an array answers 400 "Request body must be a JSON object."; an empty body answers 400 "Request body must not be empty." on a route without `allowEmpty`, and is accepted on one with it where the group has such a route (lore, campaign and relationship have none); a body one byte over the route's limit answers 413 "Request body exceeds maximum allowed size." with `Connection: close`.
- [ ] One unknown body key answers 400 with today's "Unsupported ... field" message for that route.
- [ ] A handler error (a store method made to throw) answers 500 with the redacted message and one `http.error` log line with the method and the path without its query string.
- [ ] The group's rows of `tests/http-parity.test.mjs` still pass, unchanged.

Extra tests by task:

- **6 (builder):** the Review Focus 5 ids again, now through the new route.
- **7 (core):** `PUT /api/settings` with a new API key that then fails validation: the key does not appear in the answer or the log (the `extraSecrets` path); `POST /api/sync/save` failing inside sync writes its own log line and no `http.error` line (the `syncErrorLogged` path).
- **11 (campaign):** deleting a campaign while a lock is held answers 409 with the active-operation message; `GET .../bookkeeping` is never counted by the limiter. This task builds the busy-campaign fixture into `RouteTestServer` (a turn held in flight); with it `tests/routes-lore.test.mjs` gains the 409 checks for the hook and encounter-NPC writes and for the order of the idle check and the body read, deferred from Task 9, and `tests/routes-finding.test.mjs` the 409 checks for dismiss-all and resolve, deferred from Task 10. The fixture also holds a campaign deletion in progress, so that a resolve sent during it shows the lock's 409 passing through the resolve `catch` unchanged.
- **12 (character):** **Review Focus 4:** an avatar upload at exactly its limit succeeds and one byte over answers 413 with `Connection: close`; an avatar GET with a matching `If-None-Match` answers 304 with the same headers as today; `Cache-Control` is the immutable value with the version parameter and `no-store` without it.
- **13 (brain), 16 (turn):** a refusal before the stream opens (busy campaign) is a JSON 409; an executor error after it opens is an `error` event with `statusCode`. **16, Review Focus 3:** a client that disconnects mid-stream aborts the executor's signal, and a second turn then starts. **16, Review Focus 2:** a turn in flight makes a memory update (still in the old chain) answer 409.
- **14 (scene image):** the file route answers the same bytes, content type, `ETag` and cache headers as today; a provider refusal is redacted with the extra secrets.
- **15 (generator):** `POST /api/generator/unknown` answers 404 "Not found."; each known generator route is counted against `llm` and receives its own name through the route `value`.
- **18 (world state):** this task also creates `src/http/WorldStateRequest.mjs` with the five helpers both world-state classes use; `Router` builds one instance, adds it to `HttpServices` as `worldStateRequest`, and the relationship branches still in the old chain call it there. Helpers used by one class only move into that class (`resolveWorldStateHolder` here; the relationship, facet and milestone helpers in Task 19). Tests: each preview route answers a stream with `Accept: text/event-stream` and JSON without it; an unknown action answers 404 "Not found." on all five methods.

## Task 20: Rate limit to route configuration, delete the old chain

**Files:** modify `src/http/Router.mjs`, `src/http/RequestContext.mjs`, `tests/http-parity.test.mjs`.

- [ ] Precondition, checked by the implementer and again by the reviewer: `handleLegacy` contains no route branch, only the final 404. Any branch left is a finding for the operator and stops the task.
- [ ] The rate limit moves from `handle()` into the `onRequest` hook: bucket from `request.routeOptions.config.bucket`; `RouteBucket.Exempt` skips the limiter; a not-found request, which has no route configuration, uses `RouteBucket.Api` named explicitly; the client key rule and the 429 answer with `Retry-After` are unchanged.
- [ ] Delete `handleLegacy`, the LLM-route expression, `#isBeatRegenerateRoute`, every segment index and segment count constant, and any constant or helper with no remaining user. The not-found handler becomes 404 `{ "error": "Not found." }`. `RequestContext` loses `segments`.
- [ ] `tests/http-parity.test.mjs`: every existing assertion unchanged. Added: `POST /api/generator/unknown` and `POST /api/campaigns/<id>/generator/unknown` are counted against `api` (accepted difference D2, which only becomes true in this task); a request refused by the limiter answers 429 with `Retry-After` on a matched route, an unsupported method and an unknown path; a path with an empty parameter is counted against `api`.
- [ ] Ledger: stage 1 marked done; the list of worlds commits after `43d9d4b` that still have to be ported is written into the "Worlds2 Restructure" section.

---

## Plan review, 2026-12-25

Adversarial review by a fresh Opus reviewer, which read all of `handle()` and every private helper. Its verdict on the endpoint table: every path, method, bucket and 405 or 404 answer matches the chain. Each finding was checked by the orchestrator against the code or the library source before it was folded in:

| Finding | Severity | Resolution |
|---|---|---|
| The library matches an empty parameter; the old chain never does | High | Empty-parameter rule in `onRequest` (Task 5) and a parity row per parameter position |
| Five world-state helpers are used by both Task 18 and Task 19 classes | High | `WorldStateRequest`, created in Task 18 |
| A malformed `Content-Type` is refused with 415 before any handler | Medium | Ruling R6, for the operator |
| The D2 assertion in Task 15 could not pass before Task 20 | Medium | Moved to Task 20 |
| A handler had no way to learn an alternation value | Medium | `value` on the `RouteTable` entry and a conversion rule |
| `HttpServices` wording, `#assertClientCard`, Task 4 dependencies, `allowEmpty` test where no route has it, dot-segment test through `fetch` | Low | Fixed in place |

## After stage 1

- Stage 2 (bodies and validation) gets its own design.
- Before worlds2 replaces worlds, every worlds commit after `43d9d4b` is ported. A commit that touches `src/http/Router.mjs` is ported into the route classes by hand; other files can be copied if worlds2 has not changed them.
