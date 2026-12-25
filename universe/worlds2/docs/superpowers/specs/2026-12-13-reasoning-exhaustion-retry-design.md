# OpenRouter Reasoning-Exhaustion 1-Shot Retry & Pedant Default Design Spec

Date: 2026-12-13
Scope: `universe/worlds`
Status: Approved by operator (2026-12-13)

## Summary

Addresses Turn #23 playtest failure in *Echoes of Eldoria* (`4782dac5`), where background **Pedant** (`deepseek/deepseek-v4.1-flash-1017`, `reasoning: minimal`, `max_tokens: 10500`) burned all `10,500` output tokens (`72.6s`, `$0.0036`) in hidden thinking (`finish_reason: "length"`, `content: null`) without emitting visible text, and dropped the `$0.0036` spend from `spend_log` and `ReplyLog.usage`.

1. **1-shot `reasoning: none` recovery retry in `OpenRouterClient.complete()`** when hidden reasoning exhausts `max_tokens` before emitting visible text (strictly loop-guarded against mandatory-reasoning models).
2. **Accurate spend & reply logging** on exhausted reasoning attempts before retrying or throwing.
3. **Lower `pedant` default `reasoning` from `minimal` to `none`** in `CampaignModelSettings` and `InspectorDrawer` so Pedant does not waste ~70s in hidden reasoning on large ledgers by default.

---

## Locked Operator Ruling (2026-12-13)

- **Option B:** 1-shot `reasoning: none` retry + spend/usage logging on exhausted reasoning attempts + change `pedant` default `reasoning` from `minimal` to `none` (existing campaigns retain their saved per-campaign settings unless edited/reset).

---

## Anti-Goals (A Build That Does Any of These Fails)

- Creating an infinite ping-pong loop between `#shouldFallbackMandatoryReasoning` (`none -> minimal`) and the reasoning-exhausted retry (`minimal -> none`).
- Dropping spend or `ReplyLog.usage` from an exhausted reasoning attempt that OpenRouter billed.
- Masking an `AbortError` or unrelated network/auth/5xx failure during the retry behind `reasoningExhaustedError`.
- Retrying when `reasoning` was already `none` or `default` (omitted), or when `finish_reason !== 'length'`, or when the response was a content refusal (`refused === true`).
- Mutating existing campaigns' saved `sampling_json` in SQLite (no schema upgrade).

---

## Component Design

### 1. `OpenRouterClient.complete()` Loop-Guarded Retry & Spend Logging (`src/openrouter/OpenRouterClient.mjs`)

1. **Private internal method `#completeInternal(requestOptions, retryControl = {})` (`{ allowMandatoryFallback = true, allowReasoningExhaustedRetry = true }`) & `#isMandatoryReasoningError(error)`:**
   - Public `complete(requestOptions = {})` delegates directly to `this.#completeInternal(requestOptions)` (preserving exact public signature and validation).
   - Extract `#isMandatoryReasoningError(error)` (called by `#shouldFallbackMandatoryReasoning` and Branch 2 `catch (retryError)` — 2 callers) so Branch 2 detects mandatory-reasoning HTTP 400 errors on the `none` retry without checking Attempt 1's `prepared.payload.reasoning.effort`.
   - **Exhausted reasoning predicate (evaluated BEFORE `if (typeof messageContent !== 'string')`, non-refused responses only):**
     Triggered when `!refused && finishReason === FinishReasonLength && prepared.payload.reasoning !== undefined && prepared.payload.reasoning.effort !== ReasoningEffort.None` AND `(typeof messageContent !== 'string' || messageContent.trim().length === 0)`.
     - Preserves `refused === true` and `none`/`default` empty-string responses untouched.
   - **Single ReplyLog entry & safe spend recording on exhausted attempt:**
     - Inside `runWithRetry`: log ONCE via `this.#logReply(prepared, { status: ReplyStatus.http(response.status), finishReason, attempt, durationMs, usage: hasUsage ? exhaustedUsage : null, text: bodyText, errorMessage: reasoningExhaustedError.message })` (NOT double-logged via `#logBody`), attach `reasoningExhaustedError.reasoningExhausted = true` and `reasoningExhaustedError.exhaustedUsage = hasUsage ? exhaustedUsage : null`, and throw (`retryable = false`).
     - In `#completeInternal`'s `catch (error)` (OUTSIDE `runWithRetry`, so an `onSpend` failure never triggers `RetryPolicy` HTTP retries!): if `error?.reasoningExhausted === true && error.exhaustedUsage !== null`, call `await this.#recordSpend({ campaignId, stage, model, promptChars, usage: error.exhaustedUsage })` and attach `error.spendId = exhaustedSpendId`.
     - In `#sanitizeError`: preserve `reasoningExhausted` and `spendId` when present.
   - **1-shot `reasoning: none` retry in `#completeInternal` `catch (error)`:**
     - **Branch 1 (`allowMandatoryFallback && this.#shouldFallbackMandatoryReasoning(prepared, error)`):**
       - Calls `return await this.#completeInternal({ ...requestOptions, reasoning: ReasoningEffort.Minimal }, { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false })` (never loops back to `none`).
     - **Branch 2 (`allowReasoningExhaustedRetry && error?.reasoningExhausted === true`):**
       - `AbortError.throwIfAborted(prepared.signal, AbortError.Settings.RequestMessage)`.
       - Calls `const retryResult = await this.#completeInternal({ ...requestOptions, reasoning: ReasoningEffort.None }, { allowMandatoryFallback: false, allowReasoningExhaustedRetry: false })` (uses base `maxTokens` without `ReasoningMaxTokensHeadroom`).
       - If retry succeeds with `!retryResult.refused && retryResult.truncated && retryResult.text.trim().length === 0`: throw original `error` (`reasoningExhaustedError`) so a provider returning empty string + `length` on retry never silently looks like a valid reply.
       - Otherwise return `retryResult` (both attempts' spends were recorded in `spend_log`, and both attempts appear in `ReplyLog`).
       - If the retry throws `retryError`:
         - If `AbortError.is(retryError)` or `prepared.signal?.aborted === true`: re-throw `retryError`.
         - If `this.#isMandatoryReasoningError(retryError)` OR `retryError.message === clientSettings.MissingContentMessage`: throw the original `error` (`reasoningExhaustedError`) so callers see the true root cause!
         - Otherwise (network/5xx/auth/refusal error on the retry): re-throw `retryError`.
   - Note: `stream()` keeps existing behavior (`#shouldFallbackMandatoryReasoning` still uses `none -> minimal`).

### 2. Pedant Default Reasoning (`src/store/CampaignModelSettings.mjs`, `public/components/InspectorDrawer.mjs`)

- `CampaignModelSettings.Settings.DefaultSampling.pedant.reasoning`: `ReasoningEffort.Minimal` -> `ReasoningEffort.None`.
- `InspectorDrawer.#SamplingSlotDefaults.pedant.reasoning`: `InspectorDrawer.#ReasoningValues.Minimal` -> `InspectorDrawer.#ReasoningValues.None`.
- No SQLite schema upgrade or migration; existing saved campaigns keep their current `sampling_json` unless edited or reset to defaults.

---

## Verification & Break-It Tests

1. **`tests/openrouter.test.mjs`**:
   - Exhausted `reasoning: minimal` (`content: null` OR `content: ""` with `finish_reason: 'length'` and `usage`) records spend via `onSpend`, logs `usage` in `ReplyLog`, retries ONCE with `reasoning: { effort: 'none', exclude: true }` and base `max_tokens` (without reasoning headroom), and returns the visible reply cleanly.
   - Mandatory-reasoning model (`minimal` exhausts -> retries `none` -> returns HTTP 400 `"Reasoning is mandatory"`): makes exactly **2** fetch calls (zero infinite loop!), records exhausted spend, and rejects with the original `reasoningExhaustedError`.
   - Reverse direction (`none` -> HTTP 400 `"Reasoning is mandatory"` -> falls back to `minimal` -> `minimal` exhausts): makes exactly **2** fetch calls (zero infinite loop!) and rejects with `reasoningExhaustedError`.
   - Provider always returning `NullContentLengthBody`: retries once with `none`, then rejects with the original `ExpectedExhaustedMessage` (`retryable === false`).
   - `reasoning: none` or `reasoning: default` with `NullContentLengthBody` does NOT retry and throws `MissingContentMessage`.
   - `AbortError` during the `none` retry propagates `AbortError` (not masked as `reasoningExhaustedError`).
2. **`tests/store.test.mjs`, `tests/http.test.mjs`, `tests/scribe.test.mjs`, `tests/ui.test.mjs`**:
   - `tests/store.test.mjs:8644-8650`: update `SAMPLING_STORE_SUITE.Defaults.pedant.reasoning` to `ReasoningEffort.None`.
   - `tests/http.test.mjs:10078-10084`: update `SamplingHttp.ExpectedDefaults.pedant.reasoning` to `ReasoningEffort.None`.
   - `tests/scribe.test.mjs:7696-7777, 11467-11504`: update default-Pedant `max_tokens` expectations (drops `+2500` minimal headroom -> equals base `ReplyReserve`).
   - `tests/ui.test.mjs:1060-1066, 30561`: update `pedant` default reasoning to `'none'` (and verify omitted/null `sampling` exercises `InspectorDrawer.#SamplingSlotDefaults.pedant`).
