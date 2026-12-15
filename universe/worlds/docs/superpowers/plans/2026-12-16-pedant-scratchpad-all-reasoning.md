# Pedant `<check>` Scratchpad Across All Reasoning Levels — Implementation Plan

Date: 2026-12-16
Design Spec: [2026-12-16-pedant-scratchpad-all-reasoning-design.md](../specs/2026-12-16-pedant-scratchpad-all-reasoning-design.md)
Scope: `universe/worlds` (RP Tuning Ledger `#29` + Known Bug `#30`)

Single focused task (one commit), following AGENTS.md: code first, break-it tests, `code-law-audit` 0 hits, adversarial review, ledger sync.

---

## Task 1 — Enable Pedant `<check>` Scratchpad Across All `ReasoningEffort` Levels & Ledger `#30` Known Bug

### Files
- `universe/worlds/src/scribe/PedantService.mjs`
- `universe/worlds/tests/scribe.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`

### Exact Changes
1. **`src/scribe/PedantService.mjs`:**
   - Replace `PedantService.Settings.ScratchpadReasoningEfforts` (`PedantService.mjs:76-80`) with:
     ```js
     ScratchpadReasoningEfforts: ReasoningEffort.AllValues,
     ```
   - Leave `MaxOutputTokens: 1500`, `MaxReasoningHeadroom: 1500`, `Prompt`, `PromptWithScratchpad`, `buildSystemPrompt`, and `checkTurn` line `1078` unchanged.

2. **`tests/scribe.test.mjs`:**
   - Update `BudgetSuite.ExpectedPedantSettings.ScratchpadReasoningEfforts` (`scribe.test.mjs:6591-6595`) to `ReasoningEffort.AllValues`.
   - In `PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE` test (`scribe.test.mjs:15872-15890`), update the `Low`, `Medium`, and `High` `capCases` so `expectedPrompt` is `PedantService.buildSystemPrompt({ includeScratchpad: true })` (keeping `expectedMaxTokens: suite.ExpectedMinimalReserve`).
   - Add a break-it check verifying:
     - `PedantService.Settings.ScratchpadReasoningEfforts` includes every value in `ReasoningEffort.AllValues` and is frozen.
     - On a `ReasoningEffort.Low` refusal retry (configured via `store.updateCampaign(campaign.id, { refusalPolicy: RefusalPolicy.NonExplicitOnly, ... })` with a frozen inline prose refusal constant on attempt 1 via `createFakeClient`), the retry attempt receives `PedantService.buildSystemPrompt({ nonExplicit: true, includeScratchpad: true })` (zero inline magic strings/numbers; reuse existing suite constants or add frozen constants on `PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE`).

3. **`docs/RP-TUNING-LEDGER.md`:**
   - Add Row `#29` (`Done (2026-12-16)`) for always sending `<check>` across all `ReasoningEffort` levels, citing this spec and plan.
   - Add Row `#30` (`Known bug — queued for cross-layer review`) documenting the Turn `#39` three-layer interaction (`CardFiling` `features` `hidden: true` hiding visible gear/outfits in `DOES NOT KNOW`, absent-NPC hidden facts like `F36` in `DOES NOT KNOW`, and `MaxReasoningHeadroom: 1500` exhausting `low` reasoning before silent `OpenRouterClient` `none` fallback).
   - Add `## RP #29 Pedant Scratchpad All-Reasoning & #30 Multi-Layer Known Bug Decisions (2026-12-16)` table at the bottom.

### Verification Commands
1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/scribe/PedantService.mjs /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
