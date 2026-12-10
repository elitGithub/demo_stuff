# Story Drive Stage 5 (Living Campaign Hooks) & World Lorebook Implementation Plan

Date: 2026-12-10
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-10-stage-5-hooks-world-lorebook-design.md` (approved 2026-12-10)
Status: Approved by operator (2026-12-10) — Tasks 1–2 complete (Task 2 commit-ready); Task 3 pending

## Code-Law & Gate Checklist (Applies to Every Task)

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required before adversarial review).
- One declaration per file; frozen classes/enums/settings; enums use TitleCase keys, `AllValues`, `label(value)` throwing `RangeError`, and `fromName(text)` via `EnumNames.find`.
- Tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched/new function and class method; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero inline magic strings/numbers in `src/`, `public/`, and new/touched `tests/`; zero unused symbols/constants; zero single-caller private helpers; zero defensive `??` on guaranteed values.
- Zero new files under `public/components/` (preserves `tests/ui.test.mjs` static audit).
- Tests use isolated `:memory:` SQLite only. Full suite `node --test --test-concurrency=1 universe/worlds/tests/*.test.mjs` must stay 100% green after every task.

---

## Task 1: Schema v10, Enums, Store CRUD/Rollback, `GlossaryMatcher` & `CampaignHookRoster`

**Goal:** Land the complete storage, enum, rollback-snapshot, World Lorebook matcher, and hook state-machine foundation with full adversarial unit coverage.

### Files & Exact Changes

1. **`src/store/enums/LoreCategory.mjs` (new):**
   - Frozen enum: `Faction: 'faction'`, `Location: 'location'`, `Lore: 'lore'`, `Rule: 'rule'`, `Item: 'item'`, `Other: 'other'`, `Default: 'lore'`, `AllValues`, `label(value)` throwing `RangeError`, `fromName(text)` via `EnumNames.find`.
2. **`src/store/enums/HookStatus.mjs` (new):**
   - Frozen enum: `Unused: 'unused'`, `Active: 'active'`, `Resolved: 'resolved'`, `AllValues`, `label(value)` throwing `RangeError`, `fromName(text)` via `EnumNames.find`.
3. **`src/store/schema.sql`:**
   - Add `category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other'))` and `secret_notes TEXT NOT NULL DEFAULT ''` to `glossary_entries`.
   - Add `hooks_before_json TEXT` to `turns` (beside `encounter_npcs_before_json`).
   - Add `CREATE TABLE IF NOT EXISTS campaign_hooks (...)` and `CREATE INDEX IF NOT EXISTS idx_campaign_hooks_campaign_pos ON campaign_hooks (campaign_id, position ASC, id ASC)`.
4. **`src/store/SchemaUpgrades.mjs`:**
   - Bump `SchemaUpgrades.Latest = 10`.
   - Add `version: 10` step: guarded via `SchemaUpgrades.hasColumn`, add `category` and `secret_notes` to `glossary_entries`, add `hooks_before_json` to `turns`, and execute `CREATE TABLE IF NOT EXISTS campaign_hooks (...)` + index.
5. **`src/store/SqliteStore.mjs`:**
   - Raise `MaxGlossaryDefinitionLength: 4000`; add `MaxGlossarySecretNotesLength: 2000`, `MaxHookTextLength: 600`, `MaxHookConsequenceLength: 600`, `MaxHooksPerCampaign: 50`, `MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u`, `HookCreateKeys: ['text', 'status', 'consequence']`, `HookUpdateKeys: ['text', 'status', 'consequence']`, `HookCodePrefix: 'H'`.
   - Add `'category'` and `'secretNotes'` to `Settings.GlossaryAllowedKeys`; add `'hooks'` to `Settings.WizardAllowedKeys`.
   - Add `#validateMultilineText(value, fieldName, maxLength, { allowEmpty = false })`: validates `typeof === 'string'` and `value.isWellFormed()`, normalizes `\r\n`/`\r` -> `\n`, tests `MultilineForbiddenPattern`, trims, checks `Array.from(trimmed).length` against `(allowEmpty ? 0 : 1) .. maxLength`. Keep `#validateGlossaryText` (single-line) unchanged for `term`, `alias`, `dayOfWeek`, `facts[].text`.
   - Update `createGlossaryEntry`, `updateGlossaryEntry`, `listGlossaryEntries(campaignId, { query = null, category = null, limit = 25, after = null })`, and `#mapGlossaryEntry` for `category` (default `LoreCategory.Default`, validated via `LoreCategory.label`), `secretNotes` (multiline, allowEmpty, max `2000`), `definition` (multiline, max `4000`), `?category=` filter (`AND category = ?`), and `lower(secret_notes)` in search `LIKE`.
   - Add campaign hooks methods:
     - `listCampaignHooks(campaignId)`
     - `getCampaignHook(campaignId, hookId)`
     - `createCampaignHook(campaignId, dto)` (enforces `MaxHooksPerCampaign`, allocates monotonic `H<maxNum + 1>` code & `MAX(position) + 1`, bumps `changeSeq`)
     - `updateCampaignHook(campaignId, hookId, patch)` (validates `HookUpdateKeys`, resets `startedTurnSeq = null`, `resolvedTurnSeq = null`, and `consequence = ''` when resetting status to `HookStatus.Unused` unless `consequence` was explicitly patched; clears `resolvedTurnSeq` when setting `HookStatus.Active`; bumps `changeSeq`)
     - `deleteCampaignHook(campaignId, hookId)` (returns boolean, bumps `changeSeq`)
     - `replaceCampaignHooks(campaignId, hookRows)` & `#replaceCampaignHooksInTx(campaignId, validatedRows)`
   - Update turn commit & rollback methods (`commitTurnPair`, `commitAssistantTurn`, `commitStandaloneAssistantTurn`, `replaceStandaloneAssistantTurn`, `#storeAssistantTurn`, `#mapTurn`, `deleteLastAssistantTurn`, `deleteLastTurnPair`) to support optional `hooksBefore = null` and `nextHooks = null`, persist `hooks_before_json`, restore `campaign_hooks` when `restoreHooksJson !== null`, and return `restoredHooks`.
   - Update `createCampaignFromWizard` to accept optional `hooks` (array of strings or `{ text }` objects, deduplicated/trimmed, empty skipped, max `50`), insert them as `Unused` hooks `H1..Hn`, return `hookCount`, and keep `hooks_before_json: null` on opening turns (`openingMessage` / `openingTurns`).
6. **`src/engine/GlossaryMatcher.mjs`:**
   - Support `category` (default `LoreCategory.Default`, validated via `LoreCategory.label`) and `secretNotes` (default `''`).
   - Render structured multi-paragraph blocks:
     `### [${LoreCategory.label(category)}] ${term}${aliasesSuffix}\n${definition}` plus `\n\nSecret: ${secretNotes}` ONLY when `includeSecrets && secretNotes.length > 0`; join blocks with `\n\n`.
   - Categorized Director unmatched index: `Available world lore entries (mention in your plan to load full canon for the Narrator): [Faction] Term, ...`.
   - Expose `selectForDirector(options)` (`includeUnmatchedIndex: true, includeSecrets: true`), `selectForNarrator(options)` (`includeUnmatchedIndex: false, includeSecrets: true`), and `selectForCharacter(options)` (`includeUnmatchedIndex: false, includeSecrets: false`).
7. **`src/engine/CampaignHookRoster.mjs` (new):**
   - Frozen class with `Settings` (`MaxActiveHooksInPrompt: 5`, `MaxUnusedHooksInPrompt: 15`, `MaxConsequenceLength: 600`, tags `<unused_hooks>`/`</unused_hooks>` and `<active_hooks>`/`</active_hooks>`, rejection constants).
   - `static formatDirectorBlocks({ hooks, budget, usedTokens = 0 })` -> `{ text, tokens, unusedCodes, activeCodes }` (omits `resolved` hooks and empty blocks).
   - `static applyPlan({ preHooks, plan, turnSeq, nowIso })` -> transitions `Unused -> Active` on `plan.hookStarts` and `Active -> Resolved` (+ sanitized `consequence`) on `plan.hookResolves` with case-insensitive `H<N>` lookup; records `unknown_hook_code` / `invalid_hook_transition` in `rejectedChanges`; returns `{ nextHooks, startedHooks, resolvedHooks, rejectedChanges }`.

### Adversarial Tests (`tests/stage5-hooks-lorebook-core.test.mjs` + existing updates)

- Update `tests/store.test.mjs`, `tests/solo-store.test.mjs`, & `tests/story-drive-stage4-core.test.mjs` (`SchemaUpgrades.Latest === 10`, steps `[1..10]`) and `tests/solo-engine.test.mjs:1923-1924, 3068, 3076` (`GlossaryMatcher` structured output & `IndexPrefix`).
- New `tests/stage5-hooks-lorebook-core.test.mjs`:
  - v9 -> v10 migration preserving existing glossary entries (`category: 'lore'`, `secretNotes: ''`) and creating `campaign_hooks` + `turns.hooks_before_json`.
  - Multiline `\n\n` validation on `definition` (`4000`), `secretNotes` (`2000`), hook `text`/`consequence` (`600`), rejecting `4001`/`2001`/`601`, `<`, `>`, `\u0007`, `\u2028`, lone surrogates; `\n` still rejected on `term`/`alias`.
  - `listGlossaryEntries` category filter + keyset pagination + `secret_notes` search.
  - `campaign_hooks` CRUD: monotonic `H1`/`H2` -> delete `H1` -> `H3`, 50-hook cap, `Unused`/`Active`/`Resolved` transitions, reset to `Unused` clearing seqs & consequence, rollback on `commitAssistantTurn`, `deleteLastAssistantTurn`, `deleteLastTurnPair` (pair & standalone), and `replaceStandaloneAssistantTurn`; wizard create keeping opening turn `hooks_before_json: null`.
  - `GlossaryMatcher`: multi-paragraph blocks, `selectForDirector`/`selectForNarrator` include `Secret:`, `selectForCharacter` strictly omits `Secret:`, categorized index, `30%` budget cap.
  - `CampaignHookRoster`: start/resolve transitions, case-insensitive `h1`, rejecting unknown code (`H99`), double-start on `Active`/`Resolved`, resolve on `Unused`, budget truncation.

---

## Task 2: Engine (`Director`, `TurnEngine`), Generator Bug Fixes & Importer Wiring

**Goal:** Wire Director-only 3-state hooks, World Lorebook secret isolation in `CharacterBrain`, started-hook lorebook haystack handoff, both `generateGlossary` bug fixes, and Zeta importer support.

### Files & Exact Changes

1. **`src/engine/Director.mjs`:**
   - Accept optional `campaignHooks = []` in `Director.planTurn`.
   - Add `#TagNames.HookStart: 'hook_start'`, `#TagNames.HookResolve: 'hook_resolve'`, `#AttrNames.Id: 'id'` to Solo and Ensemble tag allowlists.
   - Pack `<unused_hooks>` and `<active_hooks>` via `CampaignHookRoster.formatDirectorBlocks` into Solo and Ensemble prompt sections before history (when non-empty).
   - Add `<hook_start id="{H1}"/>` and `<hook_resolve id="{H1}">{optional brief outcome or off-screen consequence}</hook_resolve>` to output format, plus the fixed anti-nagging + off-screen consequence rule (both Solo and Ensemble).
   - Update Solo rule 4 wording (`Director.mjs:769`) from `"Glossary canon ... Available glossary terms"` to `"World lore canon ... Available world lore entries"`.
   - Parse `<hook_start id="..."/>` into `plan.hookStarts` (deduped uppercase codes) and `<hook_resolve id="...">...</hook_resolve>` into `plan.hookResolves` (`{ code, consequence }`).
2. **`src/engine/TurnEngine.mjs`:**
   - Load `preHooks = this.#store.listCampaignHooks(campaign.id)` on turn start; on `regenerateLastTurn`, restore from `assistantTurn.hooksBefore ?? userTurn?.hooksBefore ?? this.#store.listCampaignHooks(campaignId)`.
   - Pass `campaignHooks: preHooks` to `Director.planTurn`.
   - **Ordering before `SceneGate.evaluate`:** run `CampaignHookRoster.applyPlan({ preHooks, plan, turnSeq: targetTurnSeq })` when `!plan.directorMissed` (else `nextHooks = preHooks`, `startedHooks = []`, `hookRejectedChanges = []`).
   - Compute `encounterArrived = ... || startedHooks.length > engineSettings.Zero` (using validated `startedHooks`, never raw `plan.hookStarts`!).
   - Merge `hookRejectedChanges` into `allRejectedChanges` alongside `gateResult.rejectedChanges` and `npcRejectedChanges` before logging, freezing `gatedPlan`, and emitting `DirectorDone`.
   - **Lorebook haystack handoff:** append `startedHooks.map((hook) => hook.text)` to Narrator's lorebook haystack (both Solo and Ensemble).
   - **CharacterBrain secret isolation:** add `includeGlossarySecrets = true` to `#assembleBudgetedContext` (passing `true` for Ensemble Narrator and `false` for `CharacterBrain`), calling `GlossaryMatcher.selectForCharacter` when `false`.
   - Pass `hooksBefore: preHooks, nextHooks` to all 4 commit calls (`commitTurnPair`, `commitAssistantTurn`, `commitStandaloneAssistantTurn`, `replaceStandaloneAssistantTurn`).
   - Emit `hooks: nextHooks` in SSE `committed`, return `hooks: nextHooks` from `#executePipeline`, and return `restoredHooks` from `deleteLastTurnPair`.
3. **`src/generator/CampaignGeneratorService.mjs` (`generateGlossary`):**
   - Collect all non-archived `name` and `aliases` from `player` and `cast`; exclude them in prompt AND drop matching generated `term`s in parser.
   - Add `PlaceholderAliases = Object.freeze(new Set(['none', 'n/a', 'na', 'null', 'nil', 'unknown', '-', '—', '–']))`; instruct empty `aliases=""` in prompt and filter them out in parser.
   - Request `<entry term="..." category="faction|location|lore|rule|item|other" aliases="..." always_active="yes|no"><content>...</content><secret>...</secret></entry>`.
   - Parse `category` (`LoreCategory.fromName(...) ?? LoreCategory.Default`), nested `<content>`/`<secret>` (with clean fallback stripping `<secret>...</secret>` and any leftover `<content>`/`</content>`/`<secret>`/`</secret>` tags before multiline sanitization), preserving `\n\n` paragraph breaks up to `4000` / `2000` chars.
   - Return frozen `{ term, category, aliases, definition, secretNotes, alwaysActive }`.
4. **`src/import/ZetaPlotStructurer.mjs` & `src/import/ZetaPlotImporter.mjs`:**
   - Extend `ZetaPlotStructurer` prompt and parser for optional `category`, `<content>`/`<secret>` multiline lorebook entries (`4000`/`2000`), and `<hook>` tags (`hooks` array, max `600` chars).
   - Pass `hooks` from `ZetaPlotImporter` into `store.createCampaignFromWizard`.

### Adversarial Tests (`tests/stage5-hooks-lorebook-engine.test.mjs`)

- Director receives `<unused_hooks>`/`<active_hooks>` with anti-nagging rule; Narrator and CharacterBrain never receive hook blocks; `CharacterBrain` never receives `secretNotes` while Director and Narrator do.
- Valid `<hook_start id="H1"/>` transitions `Unused -> Active`, sets `encounterArrived = true` for `SceneGate`, appends hook text to Narrator's lorebook haystack (auto-loading a referenced *Echoes of Eldoria* faction entry on that exact turn!), and rolls back on Regenerate (including pre-Stage-5 pairs) & Delete.
- Invalid `<hook_start id="H99"/>` is rejected into `gatedPlan.gateRejections` and does NOT unlock `encounterArrived` for `SceneGate`.
- `<hook_resolve id="H1">Ironledger seized the rift.</hook_resolve>` records consequence and rolls back to `Active` on Regenerate/Delete; `directorMissed` leaves hooks untouched.
- `generateGlossary`: drops player & cast names/aliases, strips `"None"`/`"N/A"`/`"-"` aliases, parses typed multiline `<content>` + `<secret>` and malformed nested-tag fallback cleanly.
- `ZetaPlotStructurer` & `ZetaPlotImporter`: imports `hooks` and typed multiline `category`/`secretNotes` lorebook entries.

---

## Task 3: HTTP API & Frontend UI (`Router`, `api.mjs`, `GlossaryTab`, `InspectorDrawer`, `CampaignModal`, `CampaignBuilderModal`, `app.mjs`)

**Goal:** Expose `/hooks` CRUD + `/glossary?category=` + SSE `done` hooks forwarding, rename UI labels to **World Lore**, add typed multiline World Lorebook + Story Hooks management in Inspector, Campaign Edit Modal, and Builder, and finalize ledgers.

### Files & Exact Changes

1. **`src/http/Router.mjs`:**
   - `GET /api/campaigns/:id/glossary`: accept optional `?category=` (empty string -> `null`; non-empty validated via `LoreCategory.label`, `400` on invalid).
   - Add `/api/campaigns/:id/hooks` (`GET`, `POST`) and `/api/campaigns/:id/hooks/:hookId` (`PATCH`, `DELETE`) with idle-campaign guard, CSRF protection, `404` on missing hook, and `SqliteStore.Settings.HookCreateKeys`/`HookUpdateKeys` validation.
   - Forward `...(result.hooks !== undefined ? { hooks: result.hooks } : {})` in `#runSseStream` (`done` event).
2. **`public/api.mjs`:**
   - Add `listHooks(campaignId)`, `createHook(campaignId, payload)`, `updateHook(campaignId, hookId, patch)`, `deleteHook(campaignId, hookId)`.
   - Forward optional `category` param in `listGlossaryEntries`.
3. **`public/components/InspectorDrawer.mjs`:**
   - Change `'Glossary'` tab label -> `'World Lore'` in `#EnsembleTabs` and `#SoloTabs` (keep tab ID `'glossary'`).
   - Thread `category` filter on `onLoadGlossary` calls and add `setHooks` / `applyLiveHooks` forwarding to `GlossaryTab`.
4. **`public/components/GlossaryTab.mjs`:**
   - Rename heading to `World Lore`; add category filter `<select>` (`All categories` + 6 `LoreCategory` options).
   - Add multiline forbidden pattern allowing `\n` on `Content` (`4000` chars) and `Secret Notes` (`2000` chars); add `Category` `<select>` and `Secret Notes` `<textarea>` to Add, Edit, and Generated Preview cards; render category badge and `Secret (Director & Narrator only)` block on cards via `textContent`.
   - Render **Story Hooks (N)** section unconditionally outside the glossary-loading early return (`822-825`): code pill (`H1`), status badge (`Unused` / `Active` / `Resolved`), text, consequence note, **Add Hook** form (`maxLength: 600`), **Edit** form (text, status `<select>`, consequence `<textarea>`), quick **Reset to Unused** button on `Active`/`Resolved` hooks, and **Delete** via `ConfirmModal`.
5. **`public/components/CampaignModal.mjs`:**
   - Accept optional hooks callbacks (`loadHooks`, `onCreateHook`, `onUpdateHook`, `onDeleteHook`) when editing an existing campaign.
   - Render **Story Hooks** section in edit mode loading hooks on open, applying add/edit/status-reset/delete immediately over HTTP with inline `409`/validation alerts without closing the modal.
6. **`public/components/CampaignBuilderModal.mjs`:**
   - Step 1: enforce `maxLength: 600` + multiline forbidden-char validation on hook inputs; include `hooks` in the `POST /api/campaigns/from-wizard` payload.
   - Step 4 (`4. World & Encounters`): rename Glossary heading to `World Lore`, add `Category` select + `Secret Notes` textarea + `4000`/`2000` multiline support on manual & generated entries, and default `category: 'lore'`, `secretNotes: ''` on older saved drafts.
7. **`public/app.mjs`:**
   - Load hooks on `selectCampaign` and `World Lore` tab activation (clearing stale hooks on switch); thread `category` filter on `#loadGlossary`; update `#applyTurnState(sceneState, encounterNpcs, hooks)` for SSE `committed`/`done` and turn Delete `restoredHooks`; sync `InspectorDrawer` hooks whenever `CampaignModal` mutates hooks on the active campaign.
8. **Ledgers & Plan Completion:**
   - Update `docs/MAJOR-TASKS-LEDGER.md` and this plan's status upon completion.

### Adversarial Tests (`tests/http.test.mjs`, `tests/ui.test.mjs`)

- `tests/http.test.mjs`: `/glossary?category=faction` filter (`?category=` empty -> all, invalid -> `400`), multiline `definition` (`4000`) & `secretNotes` (`2000`); `/hooks` CRUD + idle-lock `409` + CSRF + validation + `404`; `POST /api/campaigns/from-wizard` persisting `hooks` + typed lorebook entries (testing an *Echoes of Eldoria*-style payload); SSE `committed` & `done` carrying `hooks` and `DELETE /turns/last` returning `restoredHooks`.
- `tests/ui.test.mjs`: update `'Glossary'` -> `'World Lore'` tab label assertions (`12233, 17699-17700`); add adversarial tests for category filter, multiline `Content`/`Secret Notes` XSS safety, Story Hooks visible during glossary load + Add/Edit/Reset-to-Unused/Delete, `CampaignModal` live hooks CRUD + Inspector sync + `409` alert, Builder Step 1 hook validation & wizard submit, Builder Step 4 World Lore + old draft migration, and static audit (zero new files under `public/components/`).
