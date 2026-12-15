# Pedant `<check>` Scratchpad Across All Reasoning Levels — Design Spec

Date: 2026-12-16
Scope: `universe/worlds` (RP Tuning Ledger `#29`, plus known-bug ledger entry `#30`)
Status: Approved (2026-12-16)

## Summary

Addresses a silent RP `#26` bypass observed in *Finally Unsealed* (`6cc6fbfa`, Turns `#37` and `#39`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`, lines 57–58, 77–78, 87–88, 91):

- When Pedant is configured at `reasoning: 'low'`, `PedantService.checkTurn()` (`src/scribe/PedantService.mjs:76-80, 1078`) skipped `<check>` (`PromptWithScratchpad`) because `ScratchpadReasoningEfforts` included only `none`, `minimal`, and `default`.
- On `deepseek/deepseek-v4.1-flash-1017`, Attempt 1 at `reasoning: 'low'` hit Pedant's `MaxOutputTokens (1500) + MaxReasoningHeadroom (1500) = 3000` cap (`finish_reason: "length"`, `content: null`).
- `OpenRouterClient.#completeInternal()` (`src/openrouter/OpenRouterClient.mjs:737-749`) caught `reasoningExhausted` and silently retried the **same no-`<check>` prompt** at `reasoning: 'none'` and `maxTokens: 1500`.
- Pedant therefore ran with neither internal reasoning nor the `<check>` `KEEP`/`DROP` scratchpad, producing 11 false-positive findings on Turn `#39` (4 hallucinated `F36` absent-NPC leaks on a buff surge, 4 cross-character/visible-gear leaks on `F12`/`F24`/`F30`, 1 `F105` leak, and 2 `F232`/`F233` paraphrase contradictions).

---

## Locked Operator Rulings (2026-12-16)

- **Scope — Option A (Change `<check>` send only + ledger known multi-layer bug):**
  1. Enable `<check>` (`PromptWithScratchpad`) across **all** `ReasoningEffort` levels (`default`, `none`, `minimal`, `low`, `medium`, `high`) by setting `PedantService.Settings.ScratchpadReasoningEfforts` to `ReasoningEffort.AllValues`.
  2. Keep `MaxOutputTokens: 1500`, `MaxReasoningHeadroom: 1500`, `OpenRouterClient`, `CardFiling`, and `DOES NOT KNOW` scoping untouched in this task.
  3. Record the multi-layer Turn `#39` interaction (`CardFiling` `features` `hidden: true` hiding visible gear/outfits in `DOES NOT KNOW`, absent-NPC hidden facts like `F36` in `DOES NOT KNOW`, and `MaxReasoningHeadroom: 1500` exhausting `low` reasoning before silent `OpenRouterClient` `none` fallback) as a tracked known bug (`#30`) in `docs/RP-TUNING-LEDGER.md` for dedicated cross-layer review.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Changing `PedantService.Settings.MaxOutputTokens` (`1500`) or `PedantService.Settings.MaxReasoningHeadroom` (`1500`).
- Removing `PedantService.Prompt` or changing `PedantService.buildSystemPrompt({ nonExplicit = false, includeScratchpad = false })` defaults (existing tests pin `PedantService.Prompt` without `<check>` and `PedantService.PromptWithScratchpad` with `<check>`).
- Changing `OpenRouterClient.mjs`, `CardFiling.mjs`, `ScribeAnalyzer.mjs`, `PedantService` `DOES NOT KNOW` filtering, or any UI component.

---

## Component Design

### 1. `src/scribe/PedantService.mjs`

1. Update `PedantService.Settings.ScratchpadReasoningEfforts` (`PedantService.mjs:76-80`):
   - From:
     ```js
     ScratchpadReasoningEfforts: Object.freeze([
       ReasoningEffort.None,
       ReasoningEffort.Minimal,
       ReasoningEffort.Default,
     ]),
     ```
   - To:
     ```js
     ScratchpadReasoningEfforts: ReasoningEffort.AllValues,
     ```
   - `ReasoningEffort.AllValues` (`src/store/enums/ReasoningEffort.mjs:8`) is already `Object.freeze(['default', 'none', 'minimal', 'low', 'medium', 'high'])`, so every valid `ReasoningEffort` value enables `includeScratchpad = true` in `PedantService.checkTurn()` (`PedantService.mjs:1078`), including both Attempt 1 at `low`/`medium`/`high` and any `OpenRouterClient` `reasoningExhausted -> none` retry.

### 2. `tests/scribe.test.mjs`

1. Update `BudgetSuite.ExpectedPedantSettings.ScratchpadReasoningEfforts` (`tests/scribe.test.mjs:6591-6595`) to `ReasoningEffort.AllValues`.
2. Update `capCases` for `ReasoningEffort.Low`, `ReasoningEffort.Medium`, and `ReasoningEffort.High` (`tests/scribe.test.mjs:15872-15890`) so `expectedPrompt` is `PedantService.buildSystemPrompt({ includeScratchpad: true })` (while preserving `expectedMaxTokens: suite.ExpectedMinimalReserve`, proving `MaxReasoningHeadroom: 1500` stays unchanged).
3. Add a break-it assertion inside that test confirming `PedantService.Settings.ScratchpadReasoningEfforts` covers every value in `ReasoningEffort.AllValues` and that a `ReasoningEffort.Low` refusal retry (configured via `store.updateCampaign(campaign.id, { refusalPolicy: RefusalPolicy.NonExplicitOnly, ... })` with an inline prose refusal on attempt 1) also carries `<check>` (`PedantService.buildSystemPrompt({ nonExplicit: true, includeScratchpad: true })`).

### 3. `docs/RP-TUNING-LEDGER.md`

1. Add Row `#29` (`Done (2026-12-16)`): Pedant `<check>` scratchpad enabled across all reasoning levels (`ReasoningEffort.AllValues`), closing the `OpenRouterClient` `low -> un-guarded none` fallback bypass, referencing this spec and plan.
2. Add Row `#30` (`Known bug — queued for cross-layer review`): Multi-layer Pedant / `CardFiling` / `OpenRouterClient` interaction from *Finally Unsealed* Turn `#39` (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`, lines 87–88, 91):
   - `CardFiling.mjs` (`RP #4` R2) marks card `features` `hidden: true`, placing visible clothes/weapons written in `features` (`F12`, `F18`, `F24`, `F30`) into teammates' `DOES NOT KNOW`.
   - `PedantService.mjs` (2026-12-13 Pedant Scoping) includes all `(hidden)` facts — including absent unmentioned NPCs (`F36` Tralliska the Gray) — in `DOES NOT KNOW`.
   - `PedantService.Settings.MaxReasoningHeadroom: 1500` (`3,000`-token cap) causes `deepseek/deepseek-v4.1-flash-1017` at `reasoning: low` to exhaust `max_tokens` (~12s wasted on Attempt 1) and fall back silently inside `OpenRouterClient.#completeInternal` to `reasoning: none` without notifying the caller.
3. Add a concise `## RP #29 Pedant Scratchpad All-Reasoning & #30 Multi-Layer Known Bug Decisions (2026-12-16)` decision table.

---

## Verification Commands

1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/scribe/PedantService.mjs /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
