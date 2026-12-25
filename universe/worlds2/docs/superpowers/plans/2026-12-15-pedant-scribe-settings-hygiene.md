# Pedant Verification, Scribe Trait & Re-Read Hygiene, and Settings Save Protection — Implementation Plan

Date: 2026-12-15
Design Spec: [2026-12-15-pedant-scribe-settings-hygiene-design.md](../specs/2026-12-15-pedant-scribe-settings-hygiene-design.md)
Scope: `universe/worlds`

All tasks follow AGENTS.md rules: code first, then break-it tests, zero code-law hits (verified via `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`), adversarial review, one task per commit.

---

## Task 1 — Pedant `<check>` Gate, `KEEP`/`DROP` Scratchpad & Wrong/Right Contradiction Examples

### Files
- `universe/worlds/src/scribe/PedantService.mjs`
- `universe/worlds/tests/scribe.test.mjs`

### Exact Changes
1. **`src/scribe/PedantService.mjs`:**
   - Replace `PedantService.#ScratchpadFormatLine` (line 30) with:
     ```js
     static #ScratchpadFormatLine = 'First write a <check>...</check> block (at most 5 short lines). On each line, verify the candidate has the same subject and states a mutually exclusive impossibility (or an unshared leak / true misspelling), and end the line with KEEP or DROP. Then emit ONLY rows marked KEEP using these three blocks, each starting with its === line, or reply (none) if every line is DROP or nothing applies. Leave empty blocks out. Write nothing else outside <check> and the === blocks.';
     ```
   - In `PedantService.Prompt` (after Rule 2, before Rule 3), insert the 5 Wrong/Right contradiction examples using generic fictional names (`Alden`, `Mirelle`, `Isolde`, `The Marsh Hound`):
     - Added detail or hyperbole (`a broadsword in a worn scabbard` vs `"forty pounds of broadsword leans on it"` -> NOT a contradiction).
     - Restatement or spelling variant (`collar-length dark ash-blonde hair` vs `"ash-blond sellsword"` -> NOT a contradiction).
     - Different subject or pronoun (`Mirelle | belonging | a broadsword in a worn scabbard` vs `"empty scabbard slapping against his wet knee"` -> NOT a contradiction).
     - Generic, hypothetical, or rhetorical line (`The Marsh Hound | status | dead` vs `"impale a charging rift-beast"`, and `Alden | background | an instructor gave up on him` vs `"who spent ten winters teaching you"` -> NOT a contradiction).
     - Unrelated action vs behavioral habit (`Isolde | trait | refuses to sleep inside stone walls` vs `"walked to the hearth and crouched by the stone coping"` -> NOT a contradiction).
     - True contradiction (`F12 | Alden | eyes | dark brown eyes` vs `"his pale green eyes narrowed"` -> `F12 | Alden | eyes | pale green eyes`).
   - Add `ScratchpadReasoningEfforts: Object.freeze([ReasoningEffort.None, ReasoningEffort.Minimal, ReasoningEffort.Default])` to `PedantService.Settings`.
   - In `checkTurn()` (`executeAttempt`, line 1065), replace:
     ```js
     const includeScratchpad = attemptSampling.reasoning === ReasoningEffort.None;
     ```
     with:
     ```js
     const includeScratchpad = settings.ScratchpadReasoningEfforts.includes(attemptSampling.reasoning);
     ```
2. **`tests/scribe.test.mjs`:**
   - Update `BudgetSuite.ExpectedPedantSettings` (`lines 6584-6649`) to include `ScratchpadReasoningEfforts: Object.freeze([ReasoningEffort.None, ReasoningEffort.Minimal, ReasoningEffort.Default])` and add `assert.equal(Object.isFrozen(PedantService.Settings.ScratchpadReasoningEfforts), true)` alongside `lines 8181-8184`.
   - Update `PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE` (`lines 15806-15816`):
     - `ReasoningEffort.Minimal` now expects `PedantService.buildSystemPrompt({ includeScratchpad: true })` (while preserving `ExpectedMinimalReserve`).
     - Add explicit `ReasoningEffort.Default` case (`ExpectedCappedReserve`, `includeScratchpad: true`), `ReasoningEffort.Low` case (`ExpectedMinimalReserve`, `PedantService.Prompt`), and `ReasoningEffort.Medium` / `ReasoningEffort.High` cases (`ExpectedMinimalReserve`, `PedantService.Prompt`).

### Break-It Tests (`tests/scribe.test.mjs`)
- Verify `PedantService.Prompt` and `PedantService.PromptWithScratchpad` both include all 5 Wrong/Right contradiction examples and the true eye-color example; `PromptWithScratchpad` includes `<check>`, `KEEP`, and `DROP`; `Prompt` does not include `<check>`.
- Verify `PedantService.checkTurn()` sends `PromptWithScratchpad` for `none`, `minimal`, and `default` reasoning, and sends `Prompt` (no `<check>`) for `low`, `medium`, and `high`.
- Verify `PedantService.parseReply()` parses `<check>` containing `KEEP`/`DROP` lines followed by `(none)` (returns `isExplicitNone: true`, `0` contradictions) and followed by `=== CONTRADICTIONS` (returns only emitted `KEEP` rows), while still rejecting scratchpad-only and unclosed `<check>` blocks.

### Verification Command
`node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`

---

## Task 2 — Scribe `trait` Anti-Bloat Prompt, `ScribeOperationFilter` Hard Cap & `#7` Re-Read Loop Fix

### Files
- `universe/worlds/src/scribe/ScribeAnalyzer.mjs`
- `universe/worlds/src/scribe/ScribeOperationFilter.mjs`
- `universe/worlds/src/scribe/ScribeService.mjs`
- `universe/worlds/tests/scribe.test.mjs`

### Exact Changes
1. **`src/scribe/ScribeAnalyzer.mjs`:**
   - In `PromptLines` (keeping all existing `ScribePromptHygieneSuite.StoryRequired` lines intact):
     - Add under `Right:`:
       `  Isolde | trait | refuses to sleep inside stone walls, insisting they trap dead air | #19`
     - Add under `Wrong, and why:`:
       - `  Mirelle | trait | orders the column dismounted and horses led by the bit   (single-turn tactical order: omit)`
       - `  Halvard | trait | apologizes for his poor swordsmanship before witnesses   (one-off reaction: omit)`
       - `  Isolde | trait | plants her staff between two people to break a standoff   (one-turn scene action: omit)`
     - Append immediately before `Rules.`:
       `Most turns add zero trait facts. Record a trait only when a character shows a lasting habit, taboo, or core temperament that still defines them next month.`
2. **`src/scribe/ScribeOperationFilter.mjs`:**
   - Add to `ScribeOperationFilter.Settings`:
     - `One: 1`
     - `MaxNewTraitsPerSubjectPerTurn: 1`
     - `MaxNewTraitsPerBatch: 2`
     - `UnknownPositionKey: ''`
     - `TraitCapKeySeparator: '::'`
     - `Errors.MaxNewTraitsPerSubjectPerTurnInvalid: 'maxNewTraitsPerSubjectPerTurn must be null or a non-negative safe integer.'`
     - `Errors.MaxNewTraitsPerBatchInvalid: 'maxNewTraitsPerBatch must be null or a non-negative safe integer.'`
   - Update `ScribeOperationFilter.filter(options)` JSDoc `@param` with optional `maxNewTraitsPerSubjectPerTurn?: number | null` and `maxNewTraitsPerBatch?: number | null`, and `@throws {TypeError | RangeError}`.
   - Validate both cap options using a shared private helper `ScribeOperationFilter.#validateOptionalCap(value, errorMessage)` (accepts `null`, `undefined` -> default, or `typeof value === 'number' && Number.isSafeInteger(value) && value >= 0`; throws `RangeError` for invalid numbers / `TypeError` for non-number non-null).
   - After `CastNameMatcher.filterAbsentCastOperations(...)` returns `castFilteredOps`, enforce the cap on `operation.type === ScribeAnswer.Type.Fact` with `typeof operation.category === types.String && operation.category.trim().toLowerCase() === settings.TraitCategory`:
     - Resolve `normLabel = typeof operation.label === types.String ? ScribeText.normaliseName(operation.label) : ''`.
     - `subjectKey = subjectIdByNormName.get(normLabel) ?? normLabel`.
     - `positionKey = Number.isInteger(operation.position) ? String(operation.position) : settings.UnknownPositionKey`.
     - `subjectTurnKey = `${subjectKey}${settings.TraitCapKeySeparator}${positionKey}``.
     - Keep first valid ops in order while `batchTraitCount < maxNewTraitsPerBatch` (when non-null) and `currentSubjectTurnCount < maxNewTraitsPerSubjectPerTurn` (when non-null); never cap `Change`, `Refine`, `End`, or non-`trait` categories.
3. **`src/scribe/ScribeService.mjs`:**
   - At line 673 in `updateMemory()`, change:
     ```js
     if (typeof source?.id === 'string' && Object.hasOwn(log.read, source.id)) {
     ```
     to:
     ```js
     if (typeof source?.id === 'string' && log.read[source.id] === entry.sequence) {
     ```
4. **`tests/scribe.test.mjs`:**
   - Align `SCRIBE_HYGIENE_GUARD_SUITE` (`line 10820`): move `'Mara | trait | always says "never trust a guard" | #2'` to cite `#4` (`AssistantTurnTwo`, spoken by Mara) so both valid traits remain distinct by turn under `MaxNewTraitsPerSubjectPerTurn: 1`.

### Break-It Tests (`tests/scribe.test.mjs`)
- Verify `ScribeAnalyzer.StoryPrompt` contains the new playtest Wrong/Right `trait` examples and `"Most turns add zero trait facts."` while keeping all existing RP #13 assertions green.
- Verify `ScribeOperationFilter.filter()` drops excess new `trait` `Fact` rows beyond `1` per `(subject, turn)` and beyond `2` per batch (including when the same subject is referenced by label vs alias in the same turn).
- Verify quoted-dialogue and absent-cast `trait` drops happen *before* counting toward the cap (2 quoted-dialogue junk traits + 1 valid trait on the same `(subject, turn)` keeps the 1 valid trait).
- Verify `Change`, `Refine` (`FULLER:`), `End` (`ENDED:`) on `trait`, and multiple non-`trait` `Fact` rows (`belonging`, `ability`, `condition`) are never capped.
- Verify `null` disables each cap and invalid values (`-1`, `1.5`, `'1'`) throw `RangeError` / `TypeError`.
- Verify Scribe `#7` re-read regression: multi-turn entry reads `#1` + `#2`; edit `#1` -> `updateMemory` partially retires `#1` from entry 1 (entry 1 remains `withdrawn: false` with stale fingerprint) and re-reads `#1` in entry 2 (`log.read[turn1.id] === entry2.sequence`); run `updateMemory` again with `#3` -> `#1` is NOT withdrawn or re-read (only `#3` is sent to Scribe); run `updateMemory` with no new turns -> `updated: false`; edit `#1` a second time -> entry 2 owns `#1`, so `#1` IS re-read once.

### Verification Commands
`node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs /var/www/demo_stuff/universe/worlds/tests/book-pass.test.mjs`

---

## Task 3 — Settings Save & Draft-Wipe Protection + Ledger Sync

### Files
- `universe/worlds/public/components/InspectorDrawer.mjs`
- `universe/worlds/public/app.mjs`
- `universe/worlds/tests/ui.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`

### Exact Changes
1. **`public/components/InspectorDrawer.mjs`:**
   - Add `modelDraftDirty: false`, `nonModelDraftDirty: false`, `globalDraftDirty: false` to `this.#settingsData`.
   - Pass `onDirty` callback into `#renderModelAndSamplingFields({ ..., onDirty = null })` and invoke it on `slotInput` (`input`), `slotSelect` (`change`), `numericInput` (`onInput`), and `reasoningSelect` (`change`):
     - Campaign/no-campaign form marks `this.#settingsData.modelDraftDirty = true`.
     - Global Default Editor form marks `this.#settingsData.globalDraftDirty = true`.
   - Mark `modelDraftDirty = true` on `Use defaults` and `Apply suggested defaults`; mark `globalDraftDirty = true` on `Use catalog defaults`; mark `nonModelDraftDirty = true` on every non-model Settings input (`pubInput`, `privInput`, `intervalInput`, `bookPassIntervalInput`, `warnInput`, `maxRepliesInput`, `replyReserveInput`, `brainRoundTurnsInput`, `soloDirectorHistoryTurnsInput`, `pedantCheck`, `styleTextarea`, `avatarModelInput`, `avatarModelSelect`, `apiKeyInput`).
   - `setOpen(open)`: keep `editingGlobalDefaults = false` and reset `globalDraftDirty = false`; hydrate campaign model draft only when `this.#campaign !== null && !this.#settingsData.modelDraftDirty`.
   - `setCampaign(campaign, { resetDraft = true, skipEncounterLoad = false, forceSettingsHydrate = false } = {})`:
     - On `previousId !== nextId`: clear `modelDraftDirty = false` and `globalDraftDirty = false`, hydrate as before.
     - On `previousId === nextId && resetDraft`: hydrate scene draft as before; hydrate campaign model draft only when `forceSettingsHydrate || !this.#settingsData.modelDraftDirty` (clearing `modelDraftDirty = false` when `forceSettingsHydrate` is true).
   - `setSettings(settings, { forceModelHydrate = false, forceNonModelHydrate = false, forceGlobalHydrate = false } = {})`:
     - Always update `serverSettings` and `this.#brainTab.setTurnsInFull(settings.brainRoundTurns)`.
     - Conditionally hydrate each section (`nonModel`, `global`, `model`) only when its corresponding `force*` flag is true or its dirty flag is false (preserving `!this.#settingsData.clearingKey` guard for campaign models); clear a section's dirty flag when hydrating it.
     - Clear `this.#settingsData.error` only when `(forceModelHydrate || forceNonModelHydrate || forceGlobalHydrate)` is true OR when no draft section is dirty (`!modelDraftDirty && !nonModelDraftDirty && !globalDraftDirty`).
     - Render via `this.#renderKeepingFocus()` when `this.getActiveTab() === InspectorDrawer.#SettingsTabId && (modelDraftDirty || nonModelDraftDirty || globalDraftDirty)`; otherwise `this.render()`.
   - `Cancel` handlers: Campaign/Main Cancel clears `modelDraftDirty = false` and `nonModelDraftDirty = false` before re-hydrating; `#exitGlobalDefaultsEditor()` clears `globalDraftDirty = false`.
   - Save handlers: clear `modelDraftDirty = false` right after `onSaveCampaignModels` resolves; clear `nonModelDraftDirty = false` (and `modelDraftDirty = false` when no campaign / fallback path) right after `onSaveSettings` resolves; clear `globalDraftDirty = false` after Global Defaults `onSaveSettings` resolves.
2. **`public/app.mjs`:**
   - Add `#settingsRequestSeq = 0;` on `WorldsApp`.
   - In `onTabChange('settings')` (`lines 972-978`): capture `const requestSeq = ++this.#settingsRequestSeq;`, await `getSettings()`, and return early if `requestSeq !== this.#settingsRequestSeq`.
   - In `onSaveCampaignModels` (`lines 1262-1274`): increment `this.#settingsRequestSeq += 1;` before `await this.#api.updateCampaign(...)`, and call `this.#inspectorDrawer.setCampaign(cleanCampaign, { resetDraft: true, skipEncounterLoad: true, forceSettingsHydrate: true })`.
   - In `onSaveSettings` (`lines 1246-1255`): increment `this.#settingsRequestSeq += 1;` before `await this.#api.updateSettings(patch)`, and pass `{ forceModelHydrate: this.#activeCampaignId === null && hasModelOrSamplingPatch, forceNonModelHydrate: hasNonModelPatch, forceGlobalHydrate: hasModelOrSamplingPatch }` to `this.#inspectorDrawer.setSettings(...)`.
   - In `onSaveDefaultImageModel` (`lines 533-539`): increment `this.#settingsRequestSeq += 1;` before `await this.#api.updateSettings({ avatarImageModel })`, and call `this.#inspectorDrawer.setSettings(updatedSettings)` with unforced defaults so unrelated unsaved Settings edits are never clobbered.
3. **`docs/RP-TUNING-LEDGER.md`:**
   - Add completed ledger entry `#26` summarizing Pedant `<check>`/`KEEP`-`DROP`/examples, Scribe `trait` prompt+cap & `#7` re-read fix, and Settings save/draft-wipe protection, plus a brief decision table linking the spec and plan (also note operator's playtest observation on regenerated turn narrating hitting the player as a separate tracked follow-up item `#27` for later investigation).

### Break-It Tests (`tests/ui.test.mjs`)
- **Slow `GET /api/settings` race:** Open Settings with a deferred `GET /api/settings`, change `#settings-reasoning-pedant` from `minimal` to `low`, resolve `GET /api/settings` with `minimal` -> dropdown stays `low`; Save sends `sampling.pedant.reasoning === 'low'`.
- **Stale `GET /api/settings` arriving after Save:** Open Settings (deferred `GET /api/settings`), change `#settings-reasoning-pedant` to `low`, submit Save (resolves `low`), then resolve the older `GET /api/settings` with `minimal` -> dropdown and app settings remain `low`.
- **Background turn commit (`#applyTurnState` / `setCampaign` same ID with `resetDraft: true`) while editing Settings:** Change `#settings-reasoning-pedant` to `low`, trigger same-campaign `setCampaign` with updated `sceneState` -> `#settings-reasoning-pedant` stays `low`, Save persists `low`.
- **Drawer close/reopen, Cancel, and campaign switch:** Unsaved `#settings-reasoning-pedant` edit survives `setOpen(false)` + `setOpen(true)`; `Cancel` resets to saved value; switching campaigns loads the target campaign's value.
- **Global Default Editor save does not wipe unsaved campaign edits:** Edit campaign `#settings-reasoning-pedant` (unsaved), open Global Default Editor, save global defaults, return to campaign Settings -> unsaved campaign edit is preserved.
- **Background `setSettings` does not hide an active Settings validation error** when a draft section is dirty.
- **Partial save failure recovery:** `onSaveCampaignModels` succeeds while `onSaveSettings` rejects -> campaign model/sampling draft clears dirty & hydrates saved value while unsaved non-model edit (`publicOdds`) stays preserved for retry.

### Verification Command
`node --test /var/www/demo_stuff/universe/worlds/tests/ui.test.mjs`
