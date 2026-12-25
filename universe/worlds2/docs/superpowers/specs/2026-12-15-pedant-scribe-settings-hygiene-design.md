# Pedant Verification, Scribe Trait & Re-Read Hygiene, and Settings Save Protection Design Spec

Date: 2026-12-15
Scope: `universe/worlds`
Status: Approved (2026-12-15)

## Summary

Addresses four compounding defects observed in the *Echoes of Eldoria* (`4782dac5`) and *Finally Unsealed* (`6cc6fbfa`) playtest logs:

1. **Pedant zero-thinking token-1 hallucinations & scratchpad momentum slips (`src/scribe/PedantService.mjs`):**
   - `google/gemini-3.8-flash` at `reasoning: "minimal"` spends ~0 thinking tokens (`21–38` completion tokens total — literally just the output line), while `PedantService` only enabled `<check>` when `attemptSampling.reasoning === ReasoningEffort.None`. Without thinking or `<check>`, `"Write nothing else"` forced token-1 `=== CONTRADICTIONS` commitments on surface-word matches (`"forty pounds of broadsword"` vs `"a broadsword in a worn scabbard"`, `"ash-blond sellsword"` vs `"dark ash-blonde hair"`, `"walked to the hearth"` vs `"refuses to sleep inside stone walls"`, `"impale a charging rift-beast"` vs dead Ditch Beast, `"ten winters teaching you"` vs failed sword instructor).
   - Even with `<check>` enabled on *Finally Unsealed* Turn 9, free-form `<check>` prose let `deepseek-v4.1-flash-1017` write `"matches ledger; no contradiction"` inside `<check>` and still emit `=== CONTRADICTIONS\nF12 | ...` directly below it.
2. **Scribe play-by-play `trait` bloat (`src/scribe/ScribeAnalyzer.mjs`, `src/scribe/ScribeOperationFilter.mjs`):**
   - Despite RP #13 prompt tightening, Scribe (`deepseek-v4.1-flash-1017`, `reas=none`) filed 10–14 single-turn actions per turn as permanent `trait` facts (`"orders thumbs hooked through the bit-ring"`, `"apologizes for his poor swordsmanship"`, `"plants her staff between two people"`). By Turn 77, 143 `trait:` rows consumed `12,568` of `22,335` chars (`56%`) of `<story_state>` in `CharacterBrain` prompts and `128` of `226` rows (`57%`) of Pedant's `LEDGER`.
3. **Scribe infinite `#7` re-read loop (`src/scribe/ScribeService.mjs`):**
   - `ScribeService.updateMemory` checks `Object.hasOwn(log.read, source.id)` instead of `log.read[source.id] === entry.sequence` when detecting changed turn fingerprints. Once a turn (`#7`) is partially retired from an older non-withdrawn batch entry, that old entry's stale `source.fingerprint` keeps firing on every subsequent turn — withdrawing the newly read `#7` entry and re-reading `#7` forever (`T71`, `T73`, `T75`, `T77`).
4. **Settings save / draft-wipe races (`public/components/InspectorDrawer.mjs`, `public/app.mjs`):**
   - Three separate paths silently wipe unsaved Settings edits (including reverting Pedant `reasoning` back to `minimal` right before or across a Save):
     - `WorldsApp` `onTabChange('settings')` fetches `GET /api/settings` asynchronously and passes it to `setSettings()`, which unconditionally re-hydrates `draft.sampling` — overwriting edits made while the fetch was in flight, and allowing a stale `GET /api/settings` to overwrite a newer Save.
     - `WorldsApp.#applyTurnState()` calls `#applyUpdatedCampaign(..., { resetDraft: true })` whenever a turn finishes, calling `#hydrateCampaignModelDraft()` and wiping unsaved Settings edits.
     - `InspectorDrawer.setOpen()` unconditionally calls `#hydrateCampaignModelDraft()`, discarding unsaved edits on drawer toggle.

---

## Locked Operator Rulings (2026-12-15)

- **Fork 1 — Option A (Pedant `<check>` gate):** Enable `<check>` scratchpad whenever `attemptSampling.reasoning` is `ReasoningEffort.None`, `ReasoningEffort.Minimal`, or `ReasoningEffort.Default` (anything below explicit `low` / `medium` / `high` internal reasoning).
- **Fork 2 — Option A (Scribe `trait` spam control):** Keep `trait` eligible in Pedant contradictions; strengthen `ScribeAnalyzer` `trait` prompt with playtest-grounded Wrong/Right examples and explicit "most turns add 0 `trait` facts" guidance, AND add a hard cap on new `trait` `Fact` ops in `ScribeOperationFilter` (max `1` per subject per cited turn, max `2` per batch).
- **Fork 3 — Option B (Pedant trap defense):** Add 5 concise Wrong/Right contradiction examples to `PedantService.Prompt` (covering added detail/hyperbole, restatement/spelling variant, wrong subject/pronoun, hypothetical/generic/rhetorical dialogue, and unrelated action vs behavioral habit) AND upgrade `#ScratchpadFormatLine` so each `<check>` line explicitly checks `same subject` + `mutually exclusive impossibility` ending in `KEEP` or `DROP`, emitting ONLY `KEEP` rows below (or `(none)` if every line is `DROP`).
- **Included bugfixes (operator-confirmed):**
  - Settings save & draft-wipe protection in `InspectorDrawer.mjs` and `app.mjs`.
  - Scribe stale-entry fingerprint ownership check (`log.read[source.id] === entry.sequence`) in `ScribeService.mjs`.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Excluding `trait` facts from `PedantService` contradiction checks or adding fuzzy token-overlap heuristics to `#isBookEcho`.
- Overriding or mutating the user's configured `reasoning` effort inside `PedantService` or `OpenRouterClient`.
- Capping `Change`, `Refine` (`FULLER:`), or `End` (`ENDED:`) operations on `trait` facts in `ScribeOperationFilter`, or capping operator-authored `Tell Scribe` notes (`tellCommit` does not run `ScribeOperationFilter`).
- Counting quoted-dialogue or absent-cast dropped `trait` rows against the per-subject / per-batch `trait` cap (the cap must run *after* those drops so junk rows never steal a slot from valid traits).
- Using *Echoes of Eldoria* character/place names inside prompt examples (use generic fictional names matching existing `Mirelle` / `Halvard` / `Isolde` / `Alden` style).
- Breaking `setOpen(false)` resetting `editingGlobalDefaults` to `false` (explicitly tested in `tests/ui.test.mjs:24997`) or preventing campaign switching (`previousId !== nextId`) from hydrating the new campaign's models/sampling.
- Allowing a stale `GET /api/settings` response to overwrite a newer Save or wipe dirty Settings fields.

---

## Component Design

### 1. Pedant `<check>` Gate, `KEEP`/`DROP` Scratchpad & Wrong/Right Examples (`src/scribe/PedantService.mjs`)

1. **Settings constant:**
   - Add to `PedantService.Settings`:
     ```js
     ScratchpadReasoningEfforts: Object.freeze([
       ReasoningEffort.None,
       ReasoningEffort.Minimal,
       ReasoningEffort.Default,
     ]),
     ```
2. **Scratchpad gate in `checkTurn()` (`executeAttempt`):**
   - Replace:
     ```js
     const includeScratchpad = attemptSampling.reasoning === ReasoningEffort.None;
     ```
   - With:
     ```js
     const includeScratchpad = settings.ScratchpadReasoningEfforts.includes(attemptSampling.reasoning);
     ```
   - Explicit `low`, `medium`, and `high` continue to use `PedantService.Prompt` (internal reasoning only, no `<check>`).
   - Output token cap (`MaxOutputTokens: 1500`) and reasoning headroom clamp (`MaxReasoningHeadroom: 1500`) remain unchanged.
3. **Upgraded `#ScratchpadFormatLine`:**
   - Replace `PedantService.#ScratchpadFormatLine` with:
     ```js
     static #ScratchpadFormatLine = 'First write a <check>...</check> block (at most 5 short lines). On each line, verify the candidate has the same subject and states a mutually exclusive impossibility (or an unshared leak / true misspelling), and end the line with KEEP or DROP. Then emit ONLY rows marked KEEP using these three blocks, each starting with its === line, or reply (none) if every line is DROP or nothing applies. Leave empty blocks out. Write nothing else outside <check> and the === blocks.';
     ```
4. **Concise Wrong/Right Contradiction Examples in `PedantService.Prompt`:**
   - Insert directly after Rule 2 (before Rule 3) inside `PedantService.Prompt` (automatically inherited by `PedantService.PromptWithScratchpad` via `.replace()`):
     ```js
     'Contradiction examples (NOT contradictions — leave out):',
     '- Added detail or hyperbole: LEDGER "Alden | belonging | a broadsword in a worn scabbard" vs REPLY "forty pounds of broadsword leans on it" -> NOT a contradiction.',
     '- Restatement or spelling variant: LEDGER "Mirelle | hair | collar-length dark ash-blonde hair" vs REPLY "ash-blond sellsword" -> NOT a contradiction.',
     '- Different subject or pronoun: LEDGER "Mirelle | belonging | a broadsword in a worn scabbard" vs REPLY "empty scabbard slapping against his wet knee" (another person) -> NOT a contradiction.',
     '- Generic, hypothetical, or rhetorical line: LEDGER "The Marsh Hound | status | dead" vs REPLY "impale a charging rift-beast", or LEDGER "Alden | background | an instructor gave up on him" vs REPLY "who spent ten winters teaching you" -> NOT a contradiction.',
     '- Unrelated action vs behavioral habit: LEDGER "Isolde | trait | refuses to sleep inside stone walls" vs REPLY "walked to the hearth and crouched by the stone coping" -> NOT a contradiction.',
     'True contradiction (report):',
     '- LEDGER "F12 | Alden | eyes | dark brown eyes" vs REPLY "his pale green eyes narrowed" -> F12 | Alden | eyes | pale green eyes',
     ```
   - `PedantService.parseReply(text)` needs no structural change (closed `<check>...</check>` blocks containing `KEEP`/`DROP` lines are already stripped cleanly before parsing `===` blocks or `(none)`).

---

### 2. Scribe `trait` Prompt Tightening & `ScribeOperationFilter` Hard Cap

1. **`src/scribe/ScribeAnalyzer.mjs` (`PromptLines`):**
   - Preserve existing tested lines (`tests/scribe.test.mjs:10636-10644` assert exact substrings for `trait`, `Mirelle | trait | tells Halvard...`, `Mirelle | trait | quotes three hundred gold...`, and Rule 2).
   - Add directly under the existing `Right:` / `Wrong, and why:` blocks in `PromptLines`:
     - Under `Right:`:
       `  Isolde | trait | refuses to sleep inside stone walls, insisting they trap dead air | #19`
     - Under `Wrong, and why:`:
       `  Mirelle | trait | orders the column dismounted and horses led by the bit   (single-turn tactical order: omit)`
       `  Halvard | trait | apologizes for his poor swordsmanship before witnesses   (one-off reaction: omit)`
       `  Isolde | trait | plants her staff between two people to break a standoff   (one-turn scene action: omit)`
     - Append one sentence right after `Wrong, and why:` (before `Rules.`):
       `Most turns add zero trait facts. Record a trait only when a character shows a lasting habit, taboo, or core temperament that still defines them next month.`
   - Leave `NotesPromptLines` unchanged (already has anti-bloat `trait` definition, and operator-written notes should not be overly discouraged).

2. **`src/scribe/ScribeOperationFilter.mjs` (Hard cap on new `trait` `Fact` operations):**
   - Add constants to `ScribeOperationFilter.Settings`:
     ```js
     One: 1,
     MaxNewTraitsPerSubjectPerTurn: 1,
     MaxNewTraitsPerBatch: 2,
     UnknownPositionKey: '',
     TraitCapKeySeparator: '::',
     ```
   - Add optional options to `ScribeOperationFilter.filter(options)` with safe defaults enabled (update JSDoc `@param` with `[maxNewTraitsPerSubjectPerTurn?: number | null, maxNewTraitsPerBatch?: number | null]` and `@throws {TypeError | RangeError}`):
     - `maxNewTraitsPerSubjectPerTurn = settings.MaxNewTraitsPerSubjectPerTurn` (validated: `null` disables per-subject cap, or non-negative safe integer; otherwise throw `TypeError`/`RangeError`).
     - `maxNewTraitsPerBatch = settings.MaxNewTraitsPerBatch` (validated: `null` disables batch cap, or non-negative safe integer; otherwise throw `TypeError`/`RangeError`).
     - Add error strings to `ScribeOperationFilter.Settings.Errors`:
       - `MaxNewTraitsPerSubjectPerTurnInvalid: 'maxNewTraitsPerSubjectPerTurn must be null or a non-negative safe integer.'`
       - `MaxNewTraitsPerBatchInvalid: 'maxNewTraitsPerBatch must be null or a non-negative safe integer.'`
   - Run the trait cap **after** `CastNameMatcher.filterAbsentCastOperations(...)` returns `castFilteredOps`:
     - Only inspect operations where `operation.type === ScribeAnswer.Type.Fact` AND `typeof operation.category === types.String && operation.category.trim().toLowerCase() === settings.TraitCategory`.
     - Do **not** cap `Change`, `Refine`, `End`, or any non-`trait` category.
     - Determine canonical subject key for each new `trait` `Fact`:
       - Resolve `normLabel = typeof operation.label === types.String ? ScribeText.normaliseName(operation.label) : ''`.
       - `subjectKey = subjectIdByNormName.get(normLabel) ?? normLabel`.
       - `positionKey = Number.isInteger(operation.position) ? String(operation.position) : settings.UnknownPositionKey`.
       - `subjectTurnKey = `${subjectKey}${settings.TraitCapKeySeparator}${positionKey}``.
     - Maintain `batchTraitCount = 0` and `subjectTurnTraitCounts = new Map()`.
     - For each matching new `trait` `Fact`:
       - If `maxNewTraitsPerBatch !== null && batchTraitCount >= maxNewTraitsPerBatch`, drop it.
       - const `currentSubjectTurnCount = subjectTurnTraitCounts.get(subjectTurnKey) ?? settings.Zero`.
       - If `maxNewTraitsPerSubjectPerTurn !== null && currentSubjectTurnCount >= maxNewTraitsPerSubjectPerTurn`, drop it.
       - Otherwise keep it, increment `batchTraitCount`, and set `subjectTurnTraitCounts.set(subjectTurnKey, currentSubjectTurnCount + settings.One)`.
   - Both `ScribeService.updateMemory` and `BookPassService.run` automatically inherit the default caps (`1` per subject per turn, `2` per batch). `ScribeService.tellCommit` (operator manual notes) does not call `ScribeOperationFilter.filter`, so operator notes remain uncapped.

---

### 3. Scribe Infinite `#7` Re-Read Loop Fix (`src/scribe/ScribeService.mjs`)

1. In `ScribeService.updateMemory()` (`src/scribe/ScribeService.mjs:667-680`):
   - Replace:
     ```js
     if (typeof source?.id === 'string' && Object.hasOwn(log.read, source.id)) {
     ```
   - With:
     ```js
     if (typeof source?.id === 'string' && log.read[source.id] === entry.sequence) {
     ```
2. Behavior verified across all cases:
   - Partially retired historical entry (`entry 1`, `withdrawn: false`, `entry.retired` contains `turn7Id`, while `log.read[turn7Id] === entry2.sequence`): `log.read[turn7Id] === entry1.sequence` is `false`, so `entry 1`'s stale `source.fingerprint` is ignored.
   - Current owning entry (`entry 2`, `log.read[turn7Id] === entry2.sequence`): fingerprint mismatch on an actual edit or turn deletion (`currentFingerprint === undefined`) still triggers `changedTurnIds.add(source.id)` and re-reads the turn once.
   - Matches `ScribeLogCore.withdrawSources()` (`src/scribe/ScribeLogCore.mjs:1912`), which already keys active ownership by `log.read[id] === entry.sequence`.

---

### 4. Settings Save & Draft-Wipe Protection (`public/components/InspectorDrawer.mjs`, `public/app.mjs`)

1. **Granular dirty flags in `InspectorDrawer.#settingsData`:**
   - Add three booleans to `this.#settingsData`:
     - `modelDraftDirty: false` — campaign (or no-campaign) `draft.models` and `draft.sampling`.
     - `nonModelDraftDirty: false` — global non-model settings in `draft` (`publicOdds`, `privateOdds`, `scribeInterval`, `bookPassInterval`, `maxRepliesPerCharacter`, `replyReserve`, `brainRoundTurns`, `soloDirectorHistoryTurns`, `pedantEnabled`, `dailyWarnUsd`, `sceneStyles`, `avatarImageModel`, `openRouterApiKey`).
     - `globalDraftDirty: false` — `globalDraft.models` and `globalDraft.sampling` inside Global Default Editor.
   - **Mark dirty on every user edit:**
     - `#renderModelAndSamplingFields(...)` accepts `onDirty: () => void` and invokes it on `slotInput` (`input`), `slotSelect` (`change`), `numericInput` (`onInput`), and `reasoningSelect` (`change`):
       - Main/campaign form passes `() => { this.#settingsData.modelDraftDirty = true; }`.
       - Global Default Editor form passes `() => { this.#settingsData.globalDraftDirty = true; }`.
     - `Use defaults` and `Apply suggested defaults` buttons set `this.#settingsData.modelDraftDirty = true`.
     - `Use catalog defaults` button (in Global Default Editor) sets `this.#settingsData.globalDraftDirty = true`.
     - Every non-model input listener (`pubInput`, `privInput`, `intervalInput`, `bookPassIntervalInput`, `warnInput`, `maxRepliesInput`, `replyReserveInput`, `brainRoundTurnsInput`, `soloDirectorHistoryTurnsInput`, `pedantCheck`, `styleTextarea`, `avatarModelInput`, `avatarModelSelect`, `apiKeyInput`) sets `this.#settingsData.nonModelDraftDirty = true`.
2. **Protect dirty drafts across background updates & drawer toggle (`InspectorDrawer.mjs`):**
   - `setOpen(open)`:
     - Keep `this.#settingsData.editingGlobalDefaults = false;` and `this.#settingsData.globalDraftDirty = false;` (preserves drawer close/reopen exiting Global Default Editor).
     - Change `if (this.#campaign !== null)` to:
       ```js
       if (this.#campaign !== null && !this.#settingsData.modelDraftDirty) {
         this.#hydrateCampaignModelDraft();
       }
       ```
   - `setCampaign(campaign, { resetDraft = true, skipEncounterLoad = false, forceSettingsHydrate = false } = {})`:
     - When `previousId !== nextId` (switching campaigns or clearing campaign): clear `this.#settingsData.modelDraftDirty = false` and `this.#settingsData.globalDraftDirty = false` and hydrate as before.
     - When `previousId === nextId` and `resetDraft === true`:
       - Hydrate scene draft (`#hydrateSceneDraftFromCampaign`) as before.
       - Hydrate campaign model/sampling draft ONLY when `forceSettingsHydrate || !this.#settingsData.modelDraftDirty` (if `forceSettingsHydrate` is true, clear `this.#settingsData.modelDraftDirty = false` first).
       - Note: if the user is actively viewing the Settings tab when a background turn update calls `setCampaign` with `previousId === nextId` and `modelDraftDirty || nonModelDraftDirty`, use `#renderKeepingFocus()` instead of resetting scroll/focus!
   - `setSettings(settings, { forceModelHydrate = false, forceNonModelHydrate = false, forceGlobalHydrate = false } = {})`:
     - Always update `this.#settingsData.serverSettings = settings` and `this.#brainTab.setTurnsInFull(settings.brainRoundTurns)`.
     - If `forceNonModelHydrate || !this.#settingsData.nonModelDraftDirty`: clear `nonModelDraftDirty = false` and call `this.#hydrateGlobalNonModelDraft(settings)`.
     - If `forceGlobalHydrate || !this.#settingsData.globalDraftDirty`: clear `globalDraftDirty = false` and call `this.#hydrateGlobalModelDraft()`.
     - If `this.#campaign === null`: if `forceModelHydrate || !this.#settingsData.modelDraftDirty`, clear `modelDraftDirty = false` and call `this.#hydrateNoCampaignModelDraft(settings)`.
     - Else (`this.#campaign !== null`): if `!this.#settingsData.clearingKey && (forceModelHydrate || !this.#settingsData.modelDraftDirty)`, clear `modelDraftDirty = false` and call `this.#hydrateCampaignModelDraft()`.
     - Clear `this.#settingsData.error = InspectorDrawer.#EmptyText` only when `(forceModelHydrate || forceNonModelHydrate || forceGlobalHydrate)` is true OR when no draft section is dirty (`!this.#settingsData.modelDraftDirty && !this.#settingsData.nonModelDraftDirty && !this.#settingsData.globalDraftDirty`), so a background refresh never hides an active validation/save error.
     - Use `this.#renderKeepingFocus()` when `this.getActiveTab() === InspectorDrawer.#SettingsTabId && (this.#settingsData.modelDraftDirty || this.#settingsData.nonModelDraftDirty || this.#settingsData.globalDraftDirty)` so background settings sync does not hijack scroll/focus while editing; otherwise call `this.render()`.
   - **Cancel buttons:**
     - Campaign/Main Cancel button clears `modelDraftDirty = false` and `nonModelDraftDirty = false`, then calls `#hydrateGlobalNonModelDraft` (when `serverSettings !== null`) and `#hydrateCampaignModelDraft()` (or `setSettings(serverSettings, { forceModelHydrate: true, forceNonModelHydrate: true, forceGlobalHydrate: true })` when `!hasCampaign`).
     - Global Default Editor Cancel (`#exitGlobalDefaultsEditor`) clears `globalDraftDirty = false` and hydrates global draft.
   - **Save handlers (explicit dirty clearing even when callbacks are mocked in unit tests):**
     - Campaign/Main Save:
       - After `onSaveCampaignModels` resolves: clear `this.#settingsData.modelDraftDirty = false`.
       - After `onSaveSettings` resolves: clear `this.#settingsData.nonModelDraftDirty = false` (and `this.#settingsData.modelDraftDirty = false` in the no-campaign / fallback-without-`onSaveCampaignModels` branch).
       - Note: if `onSaveCampaignModels` succeeds and `onSaveSettings` fails, campaign models/sampling stay cleanly hydrated (`modelDraftDirty = false`) while unsaved non-model edits remain preserved (`nonModelDraftDirty = true`) so the user can retry without re-typing.
     - Global Default Editor Save:
       - After `onSaveSettings` resolves: clear `this.#settingsData.globalDraftDirty = false`.
     - Clear saved key:
       - After `onSaveSettings({ openRouterApiKey: null }, ...)` resolves: clear `draft.openRouterApiKey = ''` without clearing unrelated `modelDraftDirty` edits.
3. **Stale-fetch request-sequence guard in `public/app.mjs`:**
   - Add `#settingsRequestSeq = 0;` on `WorldsApp`.
   - In `onTabChange('settings')` (`app.mjs:972-978`):
     ```js
     } else if (tabId === 'settings') {
       const requestSeq = ++this.#settingsRequestSeq;
       const latestSettings = await this.#api.getSettings();
       if (requestSeq !== this.#settingsRequestSeq) {
         return;
       }
       this.#settings = latestSettings;
       this.#inspectorDrawer.setSettings(latestSettings);
       this.#avatarEditorModal.setSettings(latestSettings);
       this.#renderTopBar();
     }
     ```
   - In `onSaveSettings` (`app.mjs:1246-1255`):
     - Increment `this.#settingsRequestSeq += 1;` **before** `await this.#api.updateSettings(patch)` so any earlier in-flight `GET /api/settings` is immediately invalidated and discarded when it resolves.
     - Pass explicit hydration flags to `this.#inspectorDrawer.setSettings(updatedSettings, { forceModelHydrate: this.#activeCampaignId === null && hasModelOrSamplingPatch, forceNonModelHydrate: hasNonModelPatch, forceGlobalHydrate: hasModelOrSamplingPatch })` where:
       - `hasModelOrSamplingPatch = Object.hasOwn(patch, 'models') || Object.hasOwn(patch, 'sampling')`
       - `hasNonModelPatch = Object.keys(patch).some((key) => key !== 'models' && key !== 'sampling' && key !== 'openRouterApiKey')`
     - Scoping `forceModelHydrate` to `this.#activeCampaignId === null && hasModelOrSamplingPatch` ensures saving **Global default editor** in campaign mode never wipes unsaved campaign model/sampling edits (campaign model/sampling saves always go through `onSaveCampaignModels`).
   - In `onSaveDefaultImageModel` (`app.mjs:533-539`):
     - Increment `this.#settingsRequestSeq += 1;` **before** `await this.#api.updateSettings({ avatarImageModel })`, and call `this.#inspectorDrawer.setSettings(updatedSettings)` with default unforced flags so saving a default image model from the Avatar modal never clobbers unrelated unsaved Settings edits (still updates cleanly when `!nonModelDraftDirty`).
   - In `onSaveCampaignModels` (`app.mjs:1262-1274`):
     - Increment `this.#settingsRequestSeq += 1;` **before** `await this.#api.updateCampaign(campaignId, patch)` so an in-flight `GET /api/settings` cannot race with a campaign model/sampling save.
     - Pass `forceSettingsHydrate: true` to `this.#inspectorDrawer.setCampaign(cleanCampaign, { resetDraft: true, skipEncounterLoad: true, forceSettingsHydrate: true })`.
   - In `#applyTurnState` (`app.mjs:3207-3211`):
     - Keeps calling `this.#applyUpdatedCampaign({ ...activeCampaign, sceneState })`, which calls `setCampaign(..., { resetDraft: true })` WITHOUT `forceSettingsHydrate` — so Scene state still refreshes live while dirty Settings drafts are never clobbered.

---

## Existing Tests Requiring Alignment

1. **`tests/scribe.test.mjs:6584-6649`, `8180-8187`** (`BudgetSuite.ExpectedPedantSettings`):
   - Add `ScratchpadReasoningEfforts: Object.freeze([ReasoningEffort.None, ReasoningEffort.Minimal, ReasoningEffort.Default])` to `BudgetSuite.ExpectedPedantSettings` and assert `Object.isFrozen(PedantService.Settings.ScratchpadReasoningEfforts)` alongside the existing frozen-field checks.
2. **`tests/scribe.test.mjs:15806-15810`** (`PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE`):
   - `ReasoningEffort.Minimal` now expects `PedantService.buildSystemPrompt({ includeScratchpad: true })` (instead of `PedantService.Prompt`). Add an explicit `ReasoningEffort.Default` case expecting `includeScratchpad: true` and `ReasoningEffort.Low` + `ReasoningEffort.High` cases expecting `PedantService.Prompt`.
3. **`tests/scribe.test.mjs:10819-10820`** (`ScribeService quoted-dialogue trait and fact-ID hard guards`):
   - Currently sends two valid `trait` rows for `Mara` citing `#2` (`'Mara | trait | speaks softly | #2'` and `'Mara | trait | always says "never trust a guard" | #2'`). With `MaxNewTraitsPerSubjectPerTurn: 1`, move the second valid `Mara | trait` to `#4` (`AssistantTurnTwo`, spoken by Mara) so the quoted-dialogue guard test still verifies both valid rows survive while the new cap test verifies excess per-subject-per-turn and per-batch `trait` rows are dropped.

---

## Verification & Break-It Tests

1. **`tests/scribe.test.mjs` — Pedant scratchpad & prompt traps:**
   - `PedantService.Prompt` and `PedantService.PromptWithScratchpad` both contain the 5 Wrong/Right contradiction examples (`forty pounds of broadsword`, `ash-blond`, `wet knee`, `charging rift-beast`, `stone coping`, and the true eye-color contradiction).
   - `PedantService.PromptWithScratchpad` contains `KEEP` and `DROP` instructions; `PedantService.Prompt` does not contain `<check>`.
   - `PedantService.checkTurn()` sends `PromptWithScratchpad` for `ReasoningEffort.None`, `ReasoningEffort.Minimal`, and `ReasoningEffort.Default`, and sends `Prompt` (without `<check>`) for `ReasoningEffort.Low`, `ReasoningEffort.Medium`, and `ReasoningEffort.High`.
   - `PedantService.parseReply()` cleanly parses `<check>` blocks with `KEEP`/`DROP` lines followed by either `(none)` or `=== CONTRADICTIONS`.
2. **`tests/scribe.test.mjs` — Scribe `trait` prompt & `ScribeOperationFilter` hard cap:**
   - `ScribeAnalyzer.StoryPrompt` includes the new playtest Wrong/Right `trait` examples and `"Most turns add zero trait facts."` while keeping all RP #13 assertions green.
   - `ScribeOperationFilter.filter()` drops excess new `trait` `Fact` rows beyond `1` per `(subject, turn)` and beyond `2` per batch.
   - Quoted-dialogue and absent-cast `trait` rows are dropped *before* counting toward the cap (so 2 quoted-dialogue junk traits + 1 valid trait on the same subject/turn still keeps the 1 valid trait).
   - `Change`, `Refine` (`FULLER:`), and `End` (`ENDED:`) on `trait` facts and non-`trait` `Fact` categories (`belonging`, `ability`, `condition`) are never capped.
   - Invalid `maxNewTraitsPerSubjectPerTurn` / `maxNewTraitsPerBatch` (`-1`, `1.5`, `'1'`) throw `RangeError` / `TypeError`; `null` disables the cap.
3. **`tests/scribe.test.mjs` — Scribe `#7` infinite re-read loop regression:**
   - Create a multi-turn story entry reading turns `#1` and `#2`. Edit turn `#1` so `updateMemory` partially retires `#1` from entry 1 (leaving entry 1 non-withdrawn with stale fingerprint for `#1`) and re-reads `#1` in entry 2 (`log.read[turn1.id] === entry2.sequence`).
   - Run `updateMemory` again with a new turn `#3` (and verify with no new turns): `#1` is **NOT** withdrawn or re-read again (`unreadTurns` contains only `#3`, never `#1`).
   - Then edit `#1` a second time: entry 2 *is* the current owner (`log.read[turn1.id] === entry2.sequence`), so the second genuine edit *does* re-read `#1` once.
4. **`tests/ui.test.mjs` — Settings save & draft-wipe regression:**
   - **Slow `GET /api/settings` race:** Switch to Settings tab with a deferred `GET /api/settings`, change `#settings-reasoning-pedant` from `minimal` to `low`, then resolve `GET /api/settings` with `minimal` -> dropdown stays `low` (not reverted!). Click Save -> `PATCH /api/campaigns/:id` sends `sampling.pedant.reasoning === 'low'`.
   - **Stale `GET /api/settings` arriving *after* Save:** Open Settings (deferred `GET /api/settings`), change `#settings-reasoning-pedant` to `low`, click Save (resolves with `low`), then resolve the earlier stale `GET /api/settings` with `minimal` -> `this.#settings` and `#settings-reasoning-pedant` stay `low` (stale fetch discarded via `#settingsRequestSeq`).
   - **Background turn commit while editing Settings:** Change `#settings-reasoning-pedant` to `low`, trigger `#applyTurnState` (or `drawer.setCampaign(sameCampaignWithUpdatedSceneState, { resetDraft: true })`) -> `#settings-reasoning-pedant` stays `low`! Click Save -> persists `low`.
   - **Drawer close/reopen with unsaved campaign Settings edit:** Change `#settings-reasoning-pedant` to `low`, call `setOpen(false)` + `setOpen(true)` -> dropdown stays `low`; click Cancel -> reverts to saved `minimal`; switch campaign -> loads other campaign's reasoning.
   - **Partial save failure recovery:** `onSaveCampaignModels` succeeds while `onSaveSettings` rejects -> `modelDraftDirty` is cleared (campaign sampling reflects saved value), while unsaved non-model edit (`publicOdds`) stays preserved in the form for retry.
