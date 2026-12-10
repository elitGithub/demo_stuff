# Story Drive Stage 5 (Living Campaign Hooks) & World Lorebook

Date: 2026-12-10
Scope: `universe/worlds`
Parent Spec: `docs/superpowers/specs/2026-12-05-story-drive-design.md` (Part E)
Test Case Baseline: `docs/FIRST-WORLD-LOREBOOK.md` (*Echoes of Eldoria*)
Status: Builder-reviewed draft — pending operator approval

---

## 1. Goal & Scope

Deliver **Story Drive Stage 5 (Campaign Hooks)** and **World Lorebook (#4)** together as one cohesive world-canon and plot-driver layer, validated against [FIRST-WORLD-LOREBOOK.md](../../FIRST-WORLD-LOREBOOK.md):

1. **Typed Multi-Paragraph World Lorebook (`glossary_entries` upgraded in place):**
   - Add a `LoreCategory` enum (`Faction`, `Location`, `Lore`, `Rule`, `Item`, `Other` with `label()` and `fromName()`).
   - Raise `definition` (public content) max length from `1,000` to `4,000` characters with multi-paragraph (`\n`) support.
   - Add optional `secretNotes` (`secret_notes`, max `2,000` chars, multi-paragraph) visible **only to Director and Narrator** (never `CharacterBrain`, mirroring `campaign.secretPremise`).
   - Upgrade `GlossaryMatcher` to render structured multi-paragraph blocks (`### [Category] Term (also: ...)`) with a `Secret:` sub-block only when `includeSecrets: true`, and give Director a categorized unmatched index (`[Faction] The Kethari, ...`) under the existing 1-pass `30%` budget cap.
2. **3-State Living Campaign Hooks (`campaign_hooks`):**
   - Persist campaign story hooks (already generated/edited in Builder Step 1, previously discarded on create) with a 3-state `HookStatus` enum (`Unused`, `Active`, `Resolved`), short stable per-campaign Director codes (`H1`, `H2`, ...), optional `consequence` note (`max 600 chars`), `startedTurnSeq`, and `resolvedTurnSeq`.
   - Send `UNUSED HOOKS` and `ACTIVE HOOKS` **only to the Director** (never Narrator, CharacterBrain, or Scribe book threads).
   - Director emits `<hook_start id="H1"/>` (`unused` -> `active`) and `<hook_resolve id="H1">{optional consequence}</hook_resolve>` (`active` -> `resolved`).
   - Explicit anti-nagging + living-consequence rule: if the player ignores or walks away from an `active` hook, Director never repeats or forces it — either let one natural off-screen consequence unfold later when that faction/place resurfaces, or resolve it quietly with `<hook_resolve>`.
   - **Lorebook handoff on hook start:** When Director starts a hook on a turn, append that hook's text to Narrator's lorebook haystack so any faction, location, or rule mentioned in the hook automatically loads its World Lorebook entry for the Narrator on that turn.
   - **Atomic rollback:** Save `hooks_before_json` on `turns` (matching `encounter_npcs_before_json`) so Regenerate and Delete restore hook statuses and consequences cleanly.
   - **Operator control:** Add, edit, delete, and manually set/reset any hook's status (`Unused` / `Active` / `Resolved`, including resetting an ignored/resolved hook back to `Unused` later) + consequence note in Builder Step 1, Campaign Edit Modal, and a **Story Hooks** section inside the Inspector **World Lore** tab.
3. **UI Labeling, Generator Bug Fixes & Seed/Wizard Import:**
   - Rename user-facing labels from `Glossary` to **World Lore** (Inspector tab, Builder Step 4, headings) while keeping internal table `glossary_entries`, routes `/glossary`, and `GlossaryTab.mjs` unchanged (zero new files under `public/components/`).
   - Fix both known `CampaignGeneratorService.generateGlossary` bugs:
     1. Exclude player character and cast member names/aliases in both prompt and parser.
     2. Strip placeholder aliases (`"None"`, `"N/A"`, `"NA"`, `"null"`, `"-"`, `"—"`).
     3. Emit `category` and optional `secretNotes` in generated World Lore entries.
   - Extend `createCampaignFromWizard` (covering wizard-JSON seeds like `echoes-of-eldoria-expanded.json` via `POST /api/campaigns/from-wizard`) and `ZetaPlotStructurer` / `ZetaPlotImporter` (for `zeta-scribe-plot` exports) to persist `hooks` plus typed `category`/`secretNotes` lorebook entries.

### Non-Goals

- Renaming internal `glossary_entries`, `/api/campaigns/:id/glossary`, or `GlossaryTab.mjs` (ruled Option A1).
- Automatic 1-hop cross-reference chaining or separate `keywords` vs `aliases` fields (ruled Fork 2 Option A).
- Automatic turn-timer hook expiration in code (Director + operator status reset handle walk-away hooks explicitly).
- Markdown parser CLI for `FIRST-WORLD-LOREBOOK.md` (wizard JSON seed import covers *Echoes of Eldoria*).

---

## 2. Locked Operator Rulings (2026-12-05 & 2026-12-10)

| # | Fork | Ruling |
|---|---|---|
| F1 | World Lorebook entry structure & secret split | **Option A:** Upgrade `glossary_entries` in place with `category` enum (`Faction`, `Location`, `Lore`, `Rule`, `Item`, `Other`), `4,000`-char multi-paragraph `definition`, and optional `2,000`-char multi-paragraph `secretNotes` visible **only to Director & Narrator** (never `CharacterBrain`). |
| F2 | Matching, formatting & cross-referencing | **Option A:** Structured multi-paragraph blocks (`### [Category] Term (also: ...)` + `Secret:` sub-block when `includeSecrets: true`), 1-pass keyword matching on `term` + `aliases` under the `30%` budget cap (`Always` first, then `On mention` by `position`), and categorized unmatched index for Director. |
| F3 | Stage 5 Campaign Hooks & ignored-hook lifecycle | **Option A + 3-state living hooks:** `campaign_hooks` table (`Unused` / `Active` / `Resolved`), short `H1`/`H2` Director codes, `<hook_start id="H1"/>` + `<hook_resolve id="H1">optional consequence</hook_resolve>`, anti-nagging + off-screen consequence rule, `hooks_before_json` rollback on Regenerate/Delete, lorebook haystack handoff on hook start, and manual status reset (`Unused` / `Active` / `Resolved`) in Builder Step 1, Campaign Edit Modal, and a **Story Hooks** section in the Inspector **World Lore** tab. |
| F4 | UI naming, generator fixes & import | **Option A1:** User-facing labels -> **World Lore** (internal `glossary_entries` / `/glossary` / `GlossaryTab.mjs` kept); fix player/cast exclusion and `"None"` alias bugs in `generateGlossary` + emit `category`/`secretNotes`; wire `hooks` + typed lorebook fields into `createCampaignFromWizard` and `ZetaPlotStructurer`/`ZetaPlotImporter`. |

---

## 3. Enums & Data Model (Schema Upgrade v9)

### 3.1 New Frozen Enums (`src/store/enums/`)

1. **`src/store/enums/LoreCategory.mjs`:**
   - Cases (TitleCase keys, lowercase values):
     - `Faction: 'faction'` -> label `'Faction'`
     - `Location: 'location'` -> label `'Location'`
     - `Lore: 'lore'` -> label `'Lore'`
     - `Rule: 'rule'` -> label `'Rule'`
     - `Item: 'item'` -> label `'Item'`
     - `Other: 'other'` -> label `'Other'`
   - `Default: 'lore'`, `AllValues`, `label(value)` (throws `RangeError`), `fromName(text)` via `EnumNames.find` (returns `null` when unmatched).
2. **`src/store/enums/HookStatus.mjs`:**
   - Cases:
     - `Unused: 'unused'` -> label `'Unused'`
     - `Active: 'active'` -> label `'Active'`
     - `Resolved: 'resolved'` -> label `'Resolved'`
   - `AllValues`, `label(value)` (throws `RangeError`), `fromName(text)` via `EnumNames.find`.

### 3.2 Schema Changes (`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `Latest = 9`)

1. **`glossary_entries` new columns:**
   - `category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other'))`
   - `secret_notes TEXT NOT NULL DEFAULT ''`
2. **New `campaign_hooks` table:**
   ```sql
   CREATE TABLE IF NOT EXISTS campaign_hooks (
     id TEXT PRIMARY KEY,
     campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
     code TEXT NOT NULL CHECK (length(trim(code)) > 0),
     text TEXT NOT NULL CHECK (length(trim(text)) > 0),
     status TEXT NOT NULL DEFAULT 'unused' CHECK (status IN ('unused', 'active', 'resolved')),
     consequence TEXT NOT NULL DEFAULT '',
     started_turn_seq INTEGER CHECK (started_turn_seq IS NULL OR started_turn_seq >= 0),
     resolved_turn_seq INTEGER CHECK (resolved_turn_seq IS NULL OR resolved_turn_seq >= 0),
     position INTEGER NOT NULL CHECK (position >= 1),
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     UNIQUE (campaign_id, code)
   );

   CREATE INDEX IF NOT EXISTS idx_campaign_hooks_campaign_pos
     ON campaign_hooks (campaign_id, position ASC, id ASC);
   ```
3. **`turns` new column:**
   - `hooks_before_json TEXT` (right beside `encounter_npcs_before_json TEXT`).
4. **Schema Upgrade v9 (`SchemaUpgrades.Latest = 9`):**
   - Guarded via `SchemaUpgrades.hasColumn`:
     - Add `category` (`TEXT NOT NULL DEFAULT 'lore'`) and `secret_notes` (`TEXT NOT NULL DEFAULT ''`) to `glossary_entries`.
     - Add `hooks_before_json TEXT` to `turns`.
   - `CREATE TABLE IF NOT EXISTS campaign_hooks (...)` and `CREATE INDEX IF NOT EXISTS idx_campaign_hooks_campaign_pos ...`.

### 3.3 Multiline Text Validation & Store Contract (`src/store/SqliteStore.mjs`)

1. **Multiline vs Single-line validation:**
   - `MaxGlossaryDefinitionLength: 4000` (raised from `1000`).
   - `MaxGlossarySecretNotesLength: 2000`.
   - `MaxHookTextLength: 600`, `MaxHookConsequenceLength: 600`, `MaxHooksPerCampaign: 50`.
   - Single-line fields (`term`, `alias`, `query`, and existing callers `sceneState.dayOfWeek` / `sceneState.facts[].text`) keep `#validateGlossaryText` with `GlossaryForbiddenPattern: /[\p{Cc}<>]/u` unchanged.
   - Add `#validateMultilineText(value, fieldName, maxLength, { allowEmpty = false })`: checks `typeof === 'string'` and `value.isWellFormed()`, normalizes `\r\n` and `\r` to `\n`, rejects `MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/u` (allows `\n` for paragraphs; rejects `<`, `>`, line/paragraph separators, and all other control chars), trims, checks length (`allowEmpty ? 0 : 1` .. `maxLength`).
   - Use `#validateMultilineText` for `definition` (`allowEmpty: false`, `4000`), `secretNotes` (`allowEmpty: true`, `2000`), hook `text` (`allowEmpty: false`, `600`), and hook `consequence` (`allowEmpty: true`, `600`).
2. **Glossary CRUD updates:**
   - Add `'category'` and `'secretNotes'` to `SqliteStore.Settings.GlossaryAllowedKeys` (already used by `Router.mjs` and `createCampaignFromWizard`!).
   - Default `category` to `LoreCategory.Default` (`'lore'`) and `secretNotes` to `''` when omitted.
   - `listGlossaryEntries(campaignId, { query = null, category = null, limit = 25, after = null })`:
     - Accept optional `category` filter (validated via `LoreCategory.label(category)` when non-null, adds `AND category = ?` cleanly alongside existing `(always_active, position, id)` keyset pagination).
     - Include `lower(secret_notes)` in the `LIKE` search clause so Inspector search matches secret notes too.
     - Map `category: row.category` and `secretNotes: row.secret_notes` in `#mapGlossaryEntry`.
3. **Campaign Hooks CRUD & Turn Snapshot Rollback:**
   - Stable per-campaign `code`: find highest integer suffix `N` across existing `H<N>` codes for `campaign_id`, allocate `H${maxNum + 1}` (deleting `H1` never reuses `H1`).
   - Methods on `SqliteStore`:
     - `listCampaignHooks(campaignId)` -> ordered by `position ASC, id ASC`, returning DTOs `{ id, campaignId, code, text, status, consequence, startedTurnSeq, resolvedTurnSeq, position, createdAt, updatedAt }`.
     - `getCampaignHook(campaignId, hookId)` -> DTO or `null`.
     - `createCampaignHook(campaignId, { text, status = HookStatus.Unused, consequence = '' })` -> enforces `MaxHooksPerCampaign = 50`, allocates next `H<N>` code & `position`, sets `startedTurnSeq`/`resolvedTurnSeq` cleanly, bumps `changeSeq`.
     - `updateCampaignHook(campaignId, hookId, patch)` -> allowed keys `Settings.HookUpdateKeys = ['text', 'status', 'consequence']`. When operator sets `status = HookStatus.Unused`, clears `startedTurnSeq = null`, `resolvedTurnSeq = null`, and clears `consequence = ''` unless explicitly provided in the same patch. When setting `status = HookStatus.Active`, sets `resolvedTurnSeq = null`. Bumps `changeSeq`.
     - `deleteCampaignHook(campaignId, hookId)` -> boolean, bumps `changeSeq`.
     - `replaceCampaignHooks(campaignId, hookRows)` / `#replaceCampaignHooksInTx(campaignId, validatedRows)` -> used by turn commits and rollback (mirroring `#replaceEncounterNpcsInTx`).
   - **Turn commit & rollback parity:**
     - Add optional `hooksBefore = null` and `nextHooks = null` to `commitTurnPair`, `commitAssistantTurn`, `commitStandaloneAssistantTurn`, and `replaceStandaloneAssistantTurn` (persisting `hooks_before_json` in `#storeAssistantTurn` and `commitTurnPair` — including on `commitAssistantTurn` so regenerating a pre-Stage-5 turn pair saves `hooksBefore` instead of `null`!).
     - Map `hooksBefore` in `#mapTurn` (mirroring `encounterNpcsBefore`).
     - In `deleteLastAssistantTurn` and `deleteLastTurnPair`: if `restoreHooksJson !== null` (`userRow.hooks_before_json ?? assistantRow.hooks_before_json` for pairs, `assistantRow.hooks_before_json` for standalone), validate and restore `campaign_hooks` inside the transaction and return `restoredHooks` alongside `restoredSceneState` and `restoredEncounterNpcs`!
   - **Wizard creation (`createCampaignFromWizard`):**
     - Add `'hooks'` to `Settings.WizardAllowedKeys` (array of strings or `{ text }` objects, max `MaxHooksPerCampaign`, deduplicated/trimmed, empty strings skipped; persisted as `Unused` hooks `H1`, `H2`, ... inside the wizard transaction, returning `hookCount` on result).
     - Keep `hooks_before_json: null` on wizard opening turns (`openingMessage` / `openingTurns`) — **never** `'[]'` — so opening turns cannot wipe wizard hooks.

---

## 4. Engine & Matcher Wiring

### 4.1 `GlossaryMatcher.mjs` (World Lorebook Formatting & Secret Isolation)

- Preserve 1-pass `term` + `aliases` phrase matching and `BudgetCapFraction: 0.3` (`Always` first, then `On mention` sorted by `position`).
- Normalize optional `category` (default `LoreCategory.Default`, validated via `LoreCategory.label`) and `secretNotes` (default `''`) on each entry.
- Format each accepted entry as a structured multi-paragraph block inside `<glossary>...</glossary>`:
  ```text
  ### [Faction] The Calderon Regency (also: The Regency)
  Expansionist military-noble council. Corrupted the Silver Dawn Order...

  Secret: Retains Shadow Veil for quiet cleanups and is secretly cracking Covenant Seals.
  ```
  - Omit `(also: ...)` when `aliases.length === 0`.
  - Omit the `Secret: ...` block when `secretNotes.trim().length === 0` **OR** `includeSecrets === false`.
  - Separate consecutive blocks with `\n\n`.
- Selection methods:
  - `selectForDirector(options)` -> `includeUnmatchedIndex: true`, `includeSecrets: true`. Categorized unmatched index: `Available world lore entries (mention in your plan to load full canon for the Narrator): [Faction] The Kethari, [Location] Kingdom of Frosthold`.
  - `selectForNarrator(options)` -> `includeUnmatchedIndex: false`, `includeSecrets: true`.
  - `selectForCharacter(options)` -> `includeUnmatchedIndex: false`, `includeSecrets: false` (guarantees `secretNotes` **never** reach `CharacterBrain`!).
- Update `TurnEngine.mjs` so `CharacterBrain` calls `GlossaryMatcher.selectForCharacter(...)` instead of `GlossaryMatcher.selectForNarrator(...)`.

### 4.2 `CampaignHookRoster.mjs` (Pure Hook State Machine & Prompt Formatter)

New single-declaration frozen class `src/engine/CampaignHookRoster.mjs` (paralleling `EncounterNpcRoster.mjs`):

- `Settings`: `MaxActiveHooksInPrompt: 5`, `MaxUnusedHooksInPrompt: 15`, `MaxConsequenceLength: 600`, `UnusedOpenTag: '<unused_hooks>'`, `UnusedCloseTag: '</unused_hooks>'`, `ActiveOpenTag: '<active_hooks>'`, `ActiveCloseTag: '</active_hooks>'`, `HookRejectionKind: 'hook'`, `HookRejectionReason: Object.freeze({ UnknownCode: 'unknown_hook_code', InvalidTransition: 'invalid_hook_transition' })`.
- `static formatDirectorBlocks({ hooks, budget, usedTokens = 0 })`:
  - Renders `<unused_hooks>\n- [H1] ...\n</unused_hooks>` and `<active_hooks>\n- [H2] ...\n</active_hooks>` under `budget` (omitting empty blocks; never emits `resolved` hooks).
  - Returns `Object.freeze({ text, tokens, unusedCodes, activeCodes })`.
- `static applyPlan({ preHooks, plan, turnSeq, nowIso })`:
  - Clones `preHooks` into mutable working copies.
  - Processes `plan.hookStarts` (array of codes, e.g. `['H1']`):
    - Case-insensitive code lookup (`H1` / `h1`).
    - Only transitions `HookStatus.Unused` -> `HookStatus.Active` (`startedTurnSeq = turnSeq`, `resolvedTurnSeq = null`, `updatedAt = nowIso`).
    - Unknown code or non-`Unused` status -> ignored and recorded in `rejectedChanges` (`unknown_hook_code` / `invalid_hook_transition`).
  - Processes `plan.hookResolves` (array of `{ code, consequence }`):
    - Case-insensitive code lookup.
    - Only transitions `HookStatus.Active` -> `HookStatus.Resolved` (`resolvedTurnSeq = turnSeq`, sanitizes `consequence` to `MaxConsequenceLength`, `updatedAt = nowIso`).
    - Unknown code or non-`Active` status -> ignored and recorded in `rejectedChanges`.
  - Returns `Object.freeze({ nextHooks, startedHooks, resolvedHooks, rejectedChanges })`.

### 4.3 `Director.mjs`

- Accept optional `campaignHooks = []` in `Director.planTurn`.
- Add `#TagNames.HookStart: 'hook_start'`, `#TagNames.HookResolve: 'hook_resolve'`, `#AttrNames.Id: 'id'` to both Solo and Ensemble tag sets.
- Pack `<unused_hooks>` and `<active_hooks>` via `CampaignHookRoster.formatDirectorBlocks` into Director's prompt sections (both Solo and Ensemble, budgeted before history) ONLY when non-empty.
- Add Director output format lines (both Solo and Ensemble):
  - `<hook_start id="{H1}"/>`
  - `<hook_resolve id="{H1}">{optional brief outcome or off-screen consequence}</hook_resolve>`
- Add Director fixed rule (both Solo and Ensemble):
  - **Campaign hooks (unused & active):** Bring an unused hook in via `<hook_start id="H1"/>` when the story needs conflict or a hook fits where the scene is; leave the player free to answer. For active hooks in `<active_hooks>`, **never nag or repeat** an ignored hook — if the player walks away or ignores it, either let one natural off-screen consequence surface later when that faction or place becomes relevant, or close it cleanly with `<hook_resolve id="H1">brief consequence</hook_resolve>`.
- Align Solo Director rule 4 wording (`Director.mjs:769`) from `"Glossary canon ... Available glossary terms"` to `"World lore canon ... Available world lore entries"`.
- Parse `<hook_start id="..."/>` into `plan.hookStarts` (deduped normalized codes) and `<hook_resolve id="...">...</hook_resolve>` into `plan.hookResolves` (`{ code, consequence }`).
- **Hard anti-leak invariant:** Never pass `campaignHooks` to `Narrator.buildMessages`, `CharacterBrain.buildMessages`, `ScribeService`, or `PedantService`.

### 4.4 `TurnEngine.mjs` & `Router.#runSseStream`

- Load `preHooks = this.#store.listCampaignHooks(campaign.id)` at turn start (and on `regenerateLastTurn`, restore from `assistantTurn.hooksBefore ?? userTurn?.hooksBefore ?? this.#store.listCampaignHooks(campaignId)`).
- Pass `campaignHooks: preHooks` to `Director.planTurn`.
- **Correct ordering before `SceneGate.evaluate`:**
  - Run `CampaignHookRoster.applyPlan({ preHooks, plan, turnSeq: targetTurnSeq })` **before** `SceneGate.evaluate` (when `!plan.directorMissed`, else `nextHooks = preHooks`, `startedHooks = []`, `hookRejectedChanges = []`).
  - Compute `encounterArrived = ... || startedHooks.length > 0` using **validated** `startedHooks` (so invalid/rejected `<hook_start id="H99"/>` tags never unlock `busyLevel`/`setting` changes!).
  - After `SceneGate.evaluate` and `EncounterNpcRoster.applyPlan`, merge `allRejectedChanges = Object.freeze([...gateResult.rejectedChanges, ...npcRejectedChanges, ...hookRejectedChanges])`, log once, freeze `gatedPlan` with `gateRejections: allRejectedChanges`, and emit `DirectorDone`.
- **Lorebook haystack handoff:** Append `startedHooks.map((hook) => hook.text)` to Narrator's lorebook haystack (both Solo and Ensemble) so any World Lorebook entry named in a newly started hook auto-loads for Narrator on that turn!
- **CharacterBrain secret isolation:** In `#assembleBudgetedContext`, accept `includeGlossarySecrets = true` (`true` for Narrator, `false` for `CharacterBrain`) and call `GlossaryMatcher.selectForCharacter` when `false` so `secretNotes` NEVER reach any character!
- Persist `hooksBefore: preHooks, nextHooks` on all 4 store commit paths (`commitTurnPair`, `commitAssistantTurn`, `commitStandaloneAssistantTurn`, `replaceStandaloneAssistantTurn`).
- Emit `hooks: nextHooks` in SSE `committed`, return `hooks: nextHooks` from `#executePipeline`, and forward `...(result.hooks !== undefined ? { hooks: result.hooks } : {})` in `Router.#runSseStream` (`done` event)! Return `restoredHooks` in `deleteLastTurnPair`.

---

## 5. Generator Bug Fixes & Importer Wiring

### 5.1 `CampaignGeneratorService.mjs` (`generateGlossary`)

1. **Bug fix 1 — Exclude player & cast names/aliases:**
   - Collect all non-archived `name` and `aliases` from `player` and `cast` into `excludedNames` (display list for prompt) and `excludedTermSet` (folded lowercase set).
   - Add explicit system/user instruction: `NEVER generate entries for the player character or cast members (they already have character cards): <names>.`
   - In the parser, drop any generated `<entry>` whose `term.toLowerCase()` matches `excludedTermSet`.
2. **Bug fix 2 — Strip placeholder aliases:**
   - Add `Settings.PlaceholderAliases = Object.freeze(new Set(['none', 'n/a', 'na', 'null', 'nil', 'unknown', '-', '—', '–']))`.
   - Prompt explicitly states: `Leave aliases="" empty when a term has no aliases—never write "None" or "N/A".`
   - Parser skips any alias whose folded lowercase value is in `PlaceholderAliases`.
3. **Typed World Lorebook generation (`category` + optional `secretNotes`):**
   - Prompt requests `<entry term="..." category="faction|location|lore|rule|item|other" aliases="..." always_active="yes|no"><content>public world canon (1–3 paragraphs)</content><secret>optional GM/Narrator-only hidden facts (leave empty if none)</secret></entry>`.
   - Parser reads `category` via `LoreCategory.fromName(rawCategory) ?? LoreCategory.Default`.
   - Parser extracts `<content>` and `<secret>` via `TagReader.read(entryTag.body, ...)`. When `<content>` is missing, strip `<secret>...</secret>` and any leftover `<content>`/`</content>`/`<secret>`/`</secret>` tags from `entryTag.body` before plain-text fallback so malformed nested tags never fail `<`/`>` validation. Preserve `\n\n` paragraph breaks while stripping forbidden control chars and `<`/`>`, capped at `4000` / `2000`.
   - Returns frozen `{ term, category, aliases, definition, secretNotes, alwaysActive }`.

### 5.2 `ZetaPlotStructurer.mjs`, `ZetaPlotImporter.mjs` & Wizard Seed Payloads

- **Wizard JSON seeds (e.g. `echoes-of-eldoria-expanded.json`):** Imported directly via `createCampaignFromWizard` (`POST /api/campaigns/from-wizard`), which now accepts `hooks` and typed `glossary` entries (`category`, `secretNotes`, `4000`-char multiline `definition`).
- **Zeta export LLM structurer (`ZetaPlotStructurer.mjs` & `ZetaPlotImporter.mjs`):**
  - Extend `ZetaPlotStructurer`'s prompt and parser to request/parse optional `category` attribute and `<content>`/`<secret>` child tags on `<glossary_entry>` (with multiline sanitization preserving `\n\n`, up to `4000`/`2000` chars) plus `<hook>...</hook>` tags (`hooks` array, max `600` chars each).
  - Pass `hooks` from `ZetaPlotImporter` into `store.createCampaignFromWizard`.

---

## 6. HTTP API & Frontend UI

### 6.1 HTTP Routes (`src/http/Router.mjs`)

1. **Glossary routes (`/api/campaigns/:id/glossary`):**
   - `GET /api/campaigns/:id/glossary`: accept optional `?category=<value>` query param (empty string -> `null` All categories; non-empty validated via `LoreCategory.label`, `400` on invalid).
   - `POST /api/campaigns/:id/glossary` & `PATCH /api/campaigns/:id/glossary/:entryId`: automatically allow `'category'` and `'secretNotes'` via `SqliteStore.Settings.GlossaryAllowedKeys`.
2. **Campaign Hooks routes (`/api/campaigns/:id/hooks`):**
   - `GET /api/campaigns/:id/hooks` -> `{ items: this.#store.listCampaignHooks(campaignId) }`.
   - `POST /api/campaigns/:id/hooks` (idle-campaign guarded, CSRF-protected) -> validates `{ text, status?, consequence? }` -> `201` created hook DTO.
   - `PATCH /api/campaigns/:id/hooks/:hookId` (idle-campaign guarded, CSRF-protected) -> validates `{ text?, status?, consequence? }` -> `200` updated hook DTO (`404` if missing).
   - `DELETE /api/campaigns/:id/hooks/:hookId` (idle-campaign guarded, CSRF-protected) -> `200` `{ deleted: true, id }`.
3. **Wizard create (`POST /api/campaigns/from-wizard`):**
   - Already checks `SqliteStore.Settings.WizardAllowedKeys` — adding `'hooks'` persists Builder Step 1 hooks and wizard-seed hooks immediately on campaign creation!

### 6.2 Frontend (`public/api.mjs`, `public/app.mjs`, `GlossaryTab.mjs`, `InspectorDrawer.mjs`, `CampaignModal.mjs`, `CampaignBuilderModal.mjs`)

*(Zero new files under `public/components/` — preserves `tests/ui.test.mjs` static audit.)*

1. **API client (`public/api.mjs`):**
   - Add `listHooks(campaignId)`, `createHook(campaignId, payload)`, `updateHook(campaignId, hookId, patch)`, `deleteHook(campaignId, hookId)`.
   - Pass optional `category` query param on `listGlossaryEntries`.
2. **Inspector tab label & wiring (`InspectorDrawer.mjs`):**
   - Change tab label from `'Glossary'` -> `'World Lore'` in both `#EnsembleTabs` and `#SoloTabs` (keeping tab ID `'glossary'` internally).
   - Thread `category` filter on `onLoadGlossary` calls and add `setHooks` / `applyLiveHooks` forwarding to `GlossaryTab`.
3. **World Lore + Story Hooks tab (`public/components/GlossaryTab.mjs`):**
   - Title: `World Lore`.
   - Category filter `<select>` (`All categories` + 6 `LoreCategory` options) beside the search bar.
   - Multiline validation pattern matching server (`MultilineForbiddenPattern`, allowing `\n` on `Content` up to `4000` chars and `Secret Notes` up to `2000` chars).
   - Display category badge (`Faction`, `Location`, `Lore`, `Rule`, `Item`, `Other`) and optional `Secret (Director & Narrator only)` block on cards (strictly DOM `textContent`, `.item-copy` `pre-wrap`).
   - Add `Category` `<select>` and `Secret Notes` `<textarea>` to Add, Edit, and Generated Preview cards.
   - Render a **Story Hooks (N)** section inside `GlossaryTab.build()` unconditionally (placed outside the glossary-loading early return at `822-825` so hooks stay visible even while lore entries load):
     - Code pill (`H1`), status badge (`Unused` / `Active` / `Resolved`), text, and consequence note (when non-empty).
     - Actions per hook: **Edit** (text, status `<select>` `Unused`/`Active`/`Resolved`, consequence `<textarea>`), quick **Reset to Unused** button when `Active` or `Resolved`, and **Delete** (via `ConfirmModal`).
     - **Add Hook** inline form (`text`, max `600` chars).
4. **Campaign Edit Modal (`public/components/CampaignModal.mjs`):**
   - Accept optional hooks callbacks (`loadHooks`, `onCreateHook`, `onUpdateHook`, `onDeleteHook`) when editing an existing campaign.
   - Render a **Story Hooks** section inside the edit modal that loads existing hooks on open, applies add/edit/status-reset/delete immediately over HTTP (surfacing `409` idle-campaign lock or validation errors inline without closing the modal), and triggers `WorldsApp` to sync `InspectorDrawer` (`GlossaryTab`) hooks when the active campaign's hooks change.
5. **Campaign Builder (`public/components/CampaignBuilderModal.mjs`):**
   - **Step 1:** Add `maxLength: 600` and multiline forbidden-char validation on hook inputs; include `hooks` in the final `POST /api/campaigns/from-wizard` payload (previously omitted!).
   - **Step 4 (`4. World & Encounters`):** Rename Glossary sub-section heading to `World Lore`, add `Category` selector and optional `Secret Notes` textarea on manual & generated entries, raise definition cap to `4000` with multiline support, and default `category: 'lore'`, `secretNotes: ''` when restoring older `worlds_campaign_builder_draft_v1` drafts.
6. **App state wiring (`public/app.mjs`):**
   - Load hooks on `selectCampaign` as well as opening the `World Lore` tab (clearing stale hooks on campaign switch).
   - Update `#applyTurnState(sceneState, encounterNpcs, hooks)` to pass live `hooks` from SSE `committed`/`done` and `restoredHooks` from turn Delete into `InspectorDrawer`.

---

## 7. Security, Edge Cases & Code Laws

- **Zero secret leakage to `CharacterBrain`:**
  - `GlossaryMatcher.selectForCharacter` strictly omits `secretNotes`.
  - `CampaignHookRoster` blocks are passed ONLY to `Director.planTurn` (never `Narrator`, `CharacterBrain`, `Scribe`, or `Pedant`).
- **Multiline injection safety:** Multiline fields (`definition`, `secretNotes`, hook `text`, hook `consequence`) check `.isWellFormed()`, normalize `\r\n`/`\r` -> `\n`, reject `<`, `>`, `\u2028`/`\u2029`, and all control chars except `\n`, and render strictly via DOM `textContent` (`.item-copy` `white-space: pre-wrap`, zero inline `style`).
- **Code stability on hook deletion:** `H<N>` codes monotonically increment from `max(existing numeric suffix) + 1`, so deleting `H1` never reassigns `H1`.
- **Rollback safety:** `hooks_before_json` snapshots full hook rows before each turn (`null` on wizard opening turns so opening turns never wipe hooks); Regenerate (including pre-Stage-5 pairs via `commitAssistantTurn`) and Delete restore exact `status`, `consequence`, `started_turn_seq`, and `resolved_turn_seq` atomically in SQLite.
- **No accidental hook spam on `directorMissed`:** When `directorMissed: true`, `nextHooks = preHooks` and zero transitions apply.
- **Code laws:** One declaration per file; frozen enums with TitleCase cases, `AllValues`, `label(value)` throwing `RangeError`, `fromName(text)`; tag-only JSDoc (`@param`, `@returns`, `@throws`); braces always; zero magic strings/numbers; zero single-letter or `_` names; zero unused symbols/helpers; zero new files under `public/components/`; `audit-js-diff.mjs --git-changed` 0 hits required per task.

---

## 8. Verification Plan (Adversarial Test Targets)

All tests use isolated `:memory:` SQLite databases only. Existing tests to update for intentional contract changes: `tests/ui.test.mjs:12233, 17699-17700` (`'Glossary'` -> `'World Lore'` tab label) and `tests/solo-engine.test.mjs:1923-1924, 3068, 3076` (`GlossaryMatcher` formatting / `IndexPrefix`).

1. **Schema v9, Enums & Store:**
   - v8 -> v9 upgrade adds `category`/`secret_notes` to `glossary_entries`, `hooks_before_json` to `turns`, creates `campaign_hooks`, preserves existing rows (`category: 'lore'`, `secretNotes: ''`).
   - Multiline `\n\n` accepted on `definition` (`4000`) and `secretNotes` (`2000`); `4001`/`2001`, `<`, `>`, `\u0007`, `\u2028`, lone surrogates rejected; `\n` still rejected on `term` and `aliases`.
   - `listGlossaryEntries` filters by `category` with keyset pagination intact and searches `secret_notes`.
   - `campaign_hooks` CRUD: `H1`/`H2` monotonic allocation (deleting `H1` allocates `H3`), 50-hook cap, `Unused`/`Active`/`Resolved` transitions, manual reset to `Unused` clearing turn seqs & consequence, `hooksBefore` atomic rollback on `commitAssistantTurn`, `deleteLastAssistantTurn`, `deleteLastTurnPair` (pair & standalone), and `replaceStandaloneAssistantTurn`.
   - `createCampaignFromWizard` persists `hooks` (keeping opening turn `hooks_before_json: null`) and typed `category`/`secretNotes` lorebook entries.
2. **Matcher & Hook Roster:**
   - `GlossaryMatcher`: multi-paragraph blocks with `[Category]`, categorized Director unmatched index, `selectForDirector`/`selectForNarrator` include `Secret:`, `selectForCharacter` strictly omits `Secret:`, `30%` budget cap respected.
   - `CampaignHookRoster`: `H1` start (`Unused` -> `Active`), `H1` resolve (`Active` -> `Resolved` with consequence), rejecting unknown code (`H99`), double-start on `Active`/`Resolved`, resolve on `Unused`, case-insensitive code matching (`h1`).
3. **Engine (`Director`, `TurnEngine`, `Narrator`, `CharacterBrain`):**
   - Director receives `<unused_hooks>` and `<active_hooks>` with anti-nagging + walk-away consequence rule; Narrator and CharacterBrain NEVER receive hook blocks.
   - `CharacterBrain` NEVER receives `secretNotes` from matched World Lorebook entries while Director and Narrator DO receive them.
   - Valid `<hook_start id="H1"/>` updates `campaign_hooks`, sets `encounterArrived = true` for `SceneGate` (while invalid `<hook_start id="H99"/>` does NOT set `encounterArrived = true`!), appends hook text to Narrator's lorebook haystack (auto-loading a referenced *Echoes of Eldoria* faction entry on that turn!), and rolls back to `Unused` on Regenerate or Delete.
   - `<hook_resolve id="H1">Ironledger seized the rift.</hook_resolve>` stores consequence and rolls back to `Active` on Regenerate or Delete.
4. **Generator Fixes & Importer:**
   - `generateGlossary`: drops entries matching player or cast name/alias; strips `"None"`, `"N/A"`, `"-"` aliases; parses `<category>`, multi-paragraph `<content>`, `<secret>`, and malformed/plain `<entry>` fallback cleanly.
   - `ZetaPlotStructurer` & `ZetaPlotImporter`: imports `hooks` and typed `category`/`secretNotes` multiline lorebook entries cleanly.
5. **HTTP & UI (`Router`, `GlossaryTab`, `InspectorDrawer`, `CampaignModal`, `CampaignBuilderModal`, `app.mjs`):**
   - `/api/campaigns/:id/glossary?category=faction` filters cleanly (`?category=` empty -> all, invalid -> `400`); `/api/campaigns/:id/hooks` CRUD validates idle lock, CSRF, lengths, statuses, and `404`s; `POST /api/campaigns/from-wizard` persists `hooks`; SSE `committed` and `done` include `hooks`.
   - Inspector tab labeled `World Lore`; category filter, multi-paragraph content + `Secret Notes` display/edit, Story Hooks section stays visible while lore loads (add/edit/reset-to-Unused/delete), Campaign Edit Modal live hooks CRUD + Inspector sync + `409` alert, Builder Step 1 hook validation & wizard submit, Builder Step 4 World Lore + draft migration, zero XSS, zero new files under `public/components/`.
