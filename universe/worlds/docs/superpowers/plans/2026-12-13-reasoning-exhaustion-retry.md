# OpenRouter Reasoning-Exhaustion 1-Shot Retry & Pedant Default — Implementation Plan

Date: 2026-12-13
Spec: `docs/superpowers/specs/2026-12-13-reasoning-exhaustion-retry-design.md`
Scope: `universe/worlds`
Status: Complete (Task 1 finished 2026-12-13)

## Task 1 (Single Atomic Task) — Reasoning-Exhaustion Retry, Spend Logging & Pedant Default

### Exact Files & Changes

1. **`src/openrouter/OpenRouterClient.mjs`**
   - Extract `#isMandatoryReasoningError(error)` (called by `#shouldFallbackMandatoryReasoning` and Branch 2 `catch`).
   - Add `#completeInternal(requestOptions, retryControl = {})` (`{ allowMandatoryFallback = true, allowReasoningExhaustedRetry = true }`) with `[retryControl]` optional JSDoc brackets and `@throws {Error}`; delegate public `complete(requestOptions = {})` to `this.#completeInternal(requestOptions)`.
   - Detect reasoning exhaustion BEFORE `if (typeof messageContent !== 'string')` when `!refused && finishReason === FinishReasonLength && prepared.payload.reasoning !== undefined && prepared.payload.reasoning.effort !== ReasoningEffort.None && (typeof messageContent !== 'string' || messageContent.trim().length === 0)`:
     - Log ONCE via `this.#logReply(prepared, { status: ReplyStatus.http(response.status), finishReason, attempt, durationMs, usage: hasUsage ? exhaustedUsage : null, text: bodyText, errorMessage: reasoningExhaustedError.message })`.
     - Attach `reasoningExhausted = true` and `exhaustedUsage = hasUsage ? exhaustedUsage : null` (`retryable = false`) and throw.
   - In `#completeInternal`'s `catch (error)` (OUTSIDE `RetryPolicy.runWithRetry`):
     - If `error?.reasoningExhausted === true && error.exhaustedUsage !== null`: record spend via `await this.#recordSpend(...)` and attach `error.spendId`.
     - Branch 1 (`allowMandatoryFallback && this.#shouldFallbackMandatoryReasoning(prepared, error)`): call `this.#completeInternal({ ...requestOptions, reasoning: ReasoningEffort.Minimal }, { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false })`.
     - Branch 2 (`allowReasoningExhaustedRetry && error?.reasoningExhausted === true`): check abort, retry ONCE with `this.#completeInternal({ ...requestOptions, reasoning: ReasoningEffort.None }, { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false })`; if retry returns `!refused && truncated && text.trim().length === 0`, throw original `error`; on `retryError`, re-throw `AbortError` immediately, throw original `error` if `#isMandatoryReasoningError(retryError)` or `retryError.message === MissingContentMessage`, else re-throw `retryError`.
   - Preserve `reasoningExhausted` and `spendId` inside `#sanitizeError`.

2. **`src/store/CampaignModelSettings.mjs` & `public/components/InspectorDrawer.mjs`**
   - Change `DefaultSampling.pedant.reasoning` and `#SamplingSlotDefaults.pedant.reasoning` from `Minimal` to `None`.

3. **Tests & Ledger**
   - `tests/openrouter.test.mjs`: add break-it tests for `content: null` & `content: ""` exhaustion -> spend + ReplyLog usage + 1-shot `reasoning: none` recovery (base `max_tokens`), mandatory-reasoning non-loop in both directions (2 fetch calls max), empty-string retry failure rethrowing `ExpectedExhaustedMessage`, `AbortError` passthrough, and `none`/`default` non-retry.
   - `tests/store.test.mjs` (`:8644-8650`), `tests/http.test.mjs` (`:10078-10084`), `tests/scribe.test.mjs` (`:7696-7777, 11467-11504`), `tests/ui.test.mjs` (`:1060-1066, 30561`): update default-Pedant expectations (`minimal -> none` and base `max_tokens`).
   - Update `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md` after review passes.

### Verification Commands
- `node --test tests/openrouter.test.mjs tests/store.test.mjs tests/http.test.mjs tests/scribe.test.mjs tests/ui.test.mjs`
- Full sweep: `node --test tests/*.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
