# Slim Top Bar, Compact Character Modal, Unified Full-Screen Character Editor & Uncapped Encounter Group Size — Plan

Status: Draft 2 (2026-12-28), after adversarial plan review (all 4 Blockers, 6 Mediums, and Low citations folded in — see Section "Corrections After Adversarial Plan Review"); **approved by operator 2026-12-28**. **Task 1 Done (`9c765e9`). Task 2 Done (`8e8a3ca`). Task 3 Done (`0e5467f`, `5b94ea4`). Task 4 NOT commit-ready (2026-12-28):** `CharacterTemplateEditor.mjs` deleted (`0` remaining references); `code-law-audit` `0` hits (`--git-changed` across 17 files, `--full` across 4 files); `5/5` UI suites green (`builder-ui` 30/30, `library-ui` 15/15, `ui` 671/671, `flashback-ui` 13/13, `beat-regenerate-ui` 4/4); **adversarial code review (`Gemini Carbon (High)`) returned `0H / 3M / 1L / 1N / 0 CL`** — **M1:** AI character generation drops `generated.knowledgeDomains` in `CharacterEditorView.mjs` (`:3133-3192`) and `BuilderCharactersSection.mjs` (`:547-568, 845-880`); **M2:** `state.castNames` is dead unread state in `CharacterEditorView.mjs`, Builder AI generate/regen drops `existingCast`/`player` context and `generated.slug` dedupe, and Builder `Save` skips duplicate name/slug validation against sibling draft characters; **M3 (code law):** touched constructors (`LibraryView.mjs:255-295`, `BuilderView.mjs:250-291`, `BuilderCharactersSection.mjs:226-256`) lack `Reflect.ownKeys` unknown/symbol option-key + non-function callback `TypeError` validation, and `fakeFetch` (`tests/builder-ui.test.mjs:5670-5676`) omits `@throws`; **L1:** `app.mjs:1065-1071` calls `builderView.applyEditedCharacter()` before closing `CharacterEditorView` and unhiding `#builder-view`, defeating `FocusKeeper` focus return; **N1:** orphaned CSS rules in `styles.css` (`.character-template-editor`, `.ct-portrait-bar`, `.ct-portrait-meta`, `.ct-fields-grid`, `.builder-portrait-preview`, `.builder-card-groups`). **Fix Round 1 proposed** (awaiting operator ruling). Spec: [2026-12-28-ui-top-bar-character-screen-and-encounter-size-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-28-ui-top-bar-character-screen-and-encounter-size-design.md) (Draft 2, builder-checked and approved by operator 2026-12-28 including deleting `public/components/CharacterTemplateEditor.mjs` in Task 4).

Scope: 4 sequential tasks (one task per commit). Zero SQLite schema changes (stays at Schema v31). Every task follows `/var/www/demo_stuff/AGENTS.md` and `/var/www/demo_stuff/universe/worlds/AGENTS.md` code laws and screen laws: one declaration per file, tag-only JSDoc (`@param`, `@return`, `@throws`), braces always, no single-letter or `_` names, no magic strings/numbers, no single-caller private helpers, strict `TypeError` on unknown/symbol option keys (`Reflect.ownKeys`), isolated in-memory/temp SQLite in tests, zero inline `style` attributes or raw colors, phone-first responsive CSS tokens, `audit-js-diff.mjs` 0 hits, bounded serial `node --test` runs. Never edit `universe/worlds2/`.

---

## Seam Matrix

| Seam | Task | Producer | Consumer | Persistence / Rollback | UI / API | Verification |
|---|---|---|---|---|---|---|
| 1. Uncapped encounter group size & bounded profiled slots | 1 | `EncounterConfig.mjs`, `EncounterRoller.mjs` (`MaxProfiledSlots = 12`), `TurnEngine.mjs` (`InertSoloEncounterRoll`) | `Director.mjs` (Solo `ENCOUNTER ROLL` JSON + Solo Rule 2 + consistency validation) | Existing JSON columns; zero schema change | `CampaignGeneratorService.mjs`, `BuilderDraftState.mjs`, `BuilderWorldSection.mjs`, `EncountersTab.mjs` | `tests/solo-store.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/format-repair.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/generator.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` |
| 2. Top-bar `New` removal & Edit-only `CampaignEditorView` | 2 | `public/index.html`, `CampaignEditorView.mjs` (keeps `Mode = { Edit: 'edit' }`) | `WorldsApp` (`public/app.mjs`) | Zero persistence change (`POST /api/campaigns` kept for API compatibility) | Removes `#new-campaign-btn` & Create mode; adds `<section id="character-editor-view">` | `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs` |
| 3. `CharacterCardSchema.mjs`, compact `CharacterModal.mjs`, `LorebookSection` `collapsible: false` & Play-mode `CharacterEditorView.mjs` | 3 | `CharacterCardSchema.mjs`, `LorebookSection.mjs`, `CharacterModal.mjs`, `CharacterEditorView.mjs` | `WorldsApp` (`#WorkspaceView.CharacterEditor`, `#cancelCampaignLoads`), `InspectorDrawer.mjs`, `BrainTab.mjs` (via `CharacterModal.fieldLabel`) | Existing Play routes (`POST`/`PATCH /characters`, `LorebookSection`, `RelationshipsSection`, `save-to-library`, `AvatarEditorModal`) | Compact `520px` modal (Chat/Ribbon/Now) + quick-jumps; `Cast -> Edit` (`#cast-open-${id}`) & `Add Character` direct to full-screen editor; base + desktop CSS updated | `tests/ui.test.mjs` (static manifest + CSS assertions + migrated Edit tests + compact modal tests) |
| 4. Unify `BuilderView` & `LibraryView` onto `CharacterEditorView` & delete `CharacterTemplateEditor.mjs` | 4 | `BuilderDraftState.mjs` (`summaryFieldId` separate from `fieldId`), `BuilderCharactersSection.mjs`, `BuilderView.mjs`, `LibraryView.mjs` | `WorldsApp` (`#enterWorkspaceView` `resume: true`, `flushAndClose` on cross-workspace exit), `CharacterEditorView.mjs` | Builder draft auto-save + `createCharacterTemplate` (including `slug` & `knowledgeDomains`); Library CRUD + `putCharacterTemplateAvatar`/`deleteCharacterTemplateAvatar`/`generateCharacterTemplateAvatar`/`characterTemplateAvatarUrl` | Summary cards in Builder; Library `#isOpen` invariant + deep-link + 404 fallback; delete `CharacterTemplateEditor.mjs` (approved 2026-12-28) | `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/ui.test.mjs` |

---

## Task 1 — Uncapped Encounter Group Size & Bounded Profiled Slots

**Goal:** Remove `MaxGroupSize = 12` across backend, generator, Builder, and Inspector while capping individual profiled `slots` in `EncounterRoller.rollSoloEncounter` at `MaxProfiledSlots = 12`, updating `TurnEngine.InertSoloEncounterRoll`, and enforcing consistent `groupCount` + `additionalCount` in Solo `Director`.

### Exact files & changes

1. **`src/store/EncounterConfig.mjs`**
   - Remove `Settings.MaxGroupSize: 12` (`:14`). Keep `MinGroupSize: 1`, `DefaultGroupSizeMin: 1`, `DefaultGroupSizeMax: 3`.
   - At `:148-169`, validate:
     - `groupSizeMin`: `Number.isSafeInteger(groupSizeMin) && groupSizeMin >= settings.MinGroupSize`; throw `RangeError(\`encounterConfig.groupSizeMin must be a whole integer of at least \${settings.MinGroupSize}.\`)`.
     - `groupSizeMax`: `Number.isSafeInteger(groupSizeMax) && groupSizeMax >= groupSizeMin`; throw `RangeError(\`encounterConfig.groupSizeMax must be a whole integer of at least \${groupSizeMin}.\`)`.
2. **`src/engine/EncounterRoller.mjs`**
   - Add `MaxProfiledSlots: 12` to `EncounterRoller.Settings` (`:10-30`).
   - `Zero: 0` already exists at `:28`.
   - Update `rollSoloEncounter` JSDoc `@return` (`:250-255`) to include `groupCount: number, additionalCount: number`.
   - In `TurnMode.Narrator` and non-triggered `TurnMode.Normal` returns (`:287-308`), add `groupCount: EncounterRoller.Settings.Zero, additionalCount: EncounterRoller.Settings.Zero`.
   - On triggered roll (`:310-366`):
     - `const groupSpan = normalizedConfig.groupSizeMax - normalizedConfig.groupSizeMin + 1;` (always `<= Number.MAX_SAFE_INTEGER` because `MinGroupSize = 1`).
     - `const groupCount = Math.min(normalizedConfig.groupSizeMax, normalizedConfig.groupSizeMin + Math.floor(EncounterRoller.rollUnit(random) * groupSpan));`
     - `const profiledCount = Math.min(groupCount, EncounterRoller.Settings.MaxProfiledSlots);`
     - `const additionalCount = groupCount - profiledCount;`
     - Loop `slotIndex` from `1` to `profiledCount`.
     - Return frozen `{ triggered, forced, plausibilityRequired, targetKind, stance, slots, groupCount, additionalCount }`.
3. **`src/engine/TurnEngine.mjs`**
   - At `:276-283` (`InertSoloEncounterRoll`, used for Solo flashbacks at `:5994-5995`), add `groupCount: 0` and `additionalCount: 0`.
4. **`src/engine/Director.mjs`**
   - Import `EncounterRoller` only if needed for `MaxProfiledSlots` (otherwise keep boundary check using a frozen setting constant). At `:1063-1065` (Solo `encounterRoll` validation), right after `Array.isArray(encounterRoll.slots)`:
     - Validate `groupCount` and `additionalCount` as non-negative safe integers (`TypeError` using `Director.Settings` message constants, no inline magic strings).
     - Validate consistency: `encounterRoll.groupCount === encounterRoll.slots.length + encounterRoll.additionalCount` (`RangeError` / `TypeError` before any model call).
     - When `!encounterRoll.triggered`, require `encounterRoll.groupCount === 0 && encounterRoll.additionalCount === 0 && encounterRoll.slots.length === 0`.
     - Enforce `encounterRoll.slots.length <= EncounterRoller.Settings.MaxProfiledSlots` (check no existing Solo test passes `> 12` slots).
   - At `:1330-1337` (`ENCOUNTER ROLL:` JSON), include `groupCount: encounterRoll.groupCount` and `additionalCount: encounterRoll.additionalCount` directly (no defensive null-coalescing).
   - At `:1233` (Solo Rule 2), update both the forced-roll and plausible-roll clauses so when `encounterRoll.additionalCount > 0`, Director emits `<npc_add>` only for the profiled `slots` (leaders or acting representatives) and represents the remaining `additionalCount` people collectively as crowd, entourage, or formation in `<situation>` and `<narrator>` rather than emitting extra `<npc_add>` rows.
5. **`src/generator/CampaignGeneratorService.mjs`**
   - At `:702-716`: remove both `Math.min(configSettings.MaxGroupSize, ...)` clamps. Guard non-empty string (`rawMin.trim().length > 0`) before calling `Number(...)` so blank `min=""`/`max=""`/`null` attributes keep defaults instead of coercing to `0` -> `1`. Require `Number.isFinite(parsedMin)` / `Number.isFinite(parsedMax)` and clamp to `[configSettings.MinGroupSize, Number.MAX_SAFE_INTEGER]` via `Math.round` (keeping `rawConfig.groupSizeMax = Math.max(rawConfig.groupSizeMin, ...)`). Keep `<group_size min="1" max="3"/>` prompt example (`:648`) unchanged.
   - Note on `generateEncounterNpcs` (`:1252-1315`): intentionally maps only `effectiveRoll.slots` (bounded at `MaxProfiledSlots = 12` individual generated NPC drafts); leave untouched in this pass.
6. **`public/components/BuilderDraftState.mjs`**
   - Remove `Limits.MaxGroupSize: 12` (`:510`).
   - Update `cfg.Errors.GroupMinInvalid` (`:679`) to ``Group size min must be a whole integer of at least ${BuilderDraftState.Limits.MinGroupSize}.`` and `GroupMaxInvalid` (`:680`) to `'Group size max must be a whole integer of at least group size min.'`.
   - At `:1586-1606`: remove `<= limits.MaxGroupSize` and `> limits.MaxGroupSize`; keep `cfg.Patterns.Digits.test(...)`, `Number.isSafeInteger(...)`, `>= limits.MinGroupSize`, and `>= minBound`.
7. **`public/components/BuilderWorldSection.mjs`**
   - At `:1970` and `:1986`: remove `max: String(limits.MaxGroupSize)` from both `groupSizeMin` and `groupSizeMax` inputs (keeping `min: '1'`, `step: '1'`).
8. **`public/components/EncountersTab.mjs`**
   - Remove `#MaxGroupSize = 12` (`:21`).
   - Update `GroupMinInvalid` (`:339`) and `GroupMaxInvalid` (`:340`) copy to match `BuilderDraftState`.
   - At `:1236` and `:1250`: remove `max: EncountersTab.#MaxGroupSize` from both inputs.
   - At `:1551` and `:1563`: replace inline literal `10` with existing `EncountersTab.#DecimalRadix` (`:28`).
   - At `:1550-1575`: remove `> EncountersTab.#MaxGroupSize` checks while keeping `#DigitsPattern`, `Number.isSafeInteger`, `>= #MinGroupSize`, and `>= groupSizeMin`.

### Test updates & breaking tests (Task 1)
- **`tests/solo-store.test.mjs`**:
  - Replace `:401-402` and `:409-410` (`EncounterConfig.Settings.MaxGroupSize + 1` throws) with assertions that large safe ranges (`groupSizeMin: 1, groupSizeMax: 3000` and `groupSizeMin: 50, groupSizeMax: 50`) are accepted, and add `RangeError` checks for `groupSizeMin: 0`, `groupSizeMin: 50, groupSizeMax: 49`, and `Number.MAX_SAFE_INTEGER + 1`. Keep `:414` (`1.5`) `RangeError`.
- **`tests/solo-engine.test.mjs`**:
  - Update `Fixture.EncounterRollIdle` (`:81`) to add `groupCount: 0, additionalCount: 0` (this also covers `:2518`, which spreads `{ ...Fixture.EncounterRollIdle, slots: [] }`). Keep Ensemble `Fixture.EncounterRollNoSlots` (`:101`) without `slots`.
  - Update `assert.deepEqual` checks on `rollSoloEncounter` outputs at `:901`, `:969`, `:999` (`narratorRoll`, `normalHit`, `forcedEnemy`) to expect `groupCount` and `additionalCount`.
  - Update inline Solo `encounterRoll` mocks at `:4175`, `:4192`, `:7442` to add matching `groupCount` and `additionalCount`.
  - Update `assert.deepEqual` expectations at `:2519` and `:2540` (and matching `stringRoll` / `plausibleRoll` fixture definitions).
  - Add breaking tests:
    - `rollSoloEncounter` with `{ groupSizeMin: 3000, groupSizeMax: 3000 }` returns `groupCount: 3000`, `slots.length === 12`, `additionalCount: 2988`.
    - `rollSoloEncounter` with `{ groupSizeMin: 12, groupSizeMax: 12 }` returns `groupCount: 12`, `slots.length === 12`, `additionalCount: 0`.
    - `rollSoloEncounter` rounding-edge check with `random: () => 0.9999999999999999` on `[1, Number.MAX_SAFE_INTEGER]` never exceeds `groupSizeMax`.
    - `Director.planTurn` rejects missing/negative/inconsistent `groupCount` or `additionalCount` on Solo (including `triggered: false` with non-zero counts, and `groupCount !== slots.length + additionalCount`) before any model call.
    - Solo `Director` system prompt includes `additionalCount > 0` crowd-remainder instruction in both forced and plausible clauses, and user prompt JSON carries `groupCount` and `additionalCount`.
- **Additional Solo `Director.planTurn` test files to update with `groupCount` / `additionalCount`:**
  - `tests/engine.test.mjs:23526` (`TASK4_SUITE.SoloIdleEncounterRoll`, passed at `:23716`).
  - `tests/story-drive-stage4-engine.test.mjs:160` (`Fixture.SoloEmptyEncounterRoll`, passed at `:484`).
  - `tests/format-repair.test.mjs:164` (`Fixture.IdleSoloEncounterRoll`, passed at `:1047, 1106, 1133`).
  - `tests/story-drive-stage3-engine.test.mjs:1686` (inline Solo `encounterRoll` literal).
  - `tests/stage5-hooks-lorebook-engine.test.mjs:361` (`createIdleEncounterRoll()`, passed to Solo at `:510, 533`; `:435, 465` are Ensemble).
  - `tests/rp22-hygiene.test.mjs:128` (`Fixture.EmptyRollObject`, passed in Solo loops at `:433, 448, 460, 1371, 1426, 1682, 1743`).
- **`tests/generator.test.mjs`**:
  - Keep `:167, 535-536` (`min="4" max="2"` -> `4..4`); add tests for `<group_size min="20" max="50"/>` preserving `20..50` without clamping to `12`, and blank `<group_size min="" max=""/>` keeping defaults (`1..3`).
- **`tests/builder-ui.test.mjs`** & **`tests/ui.test.mjs`**:
  - Assert `BuilderWorldSection` and `EncountersTab` group size inputs have no `max` attribute and accept `25`–`3000` cleanly while rejecting `0`, decimals, and `max < min`.

### Task 1 verification commands
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (from `/var/www/demo_stuff`)
- Serial `node --test`:
  - `node --test tests/solo-store.test.mjs`
  - `node --test tests/solo-engine.test.mjs`
  - `node --test tests/engine.test.mjs`
  - `node --test tests/format-repair.test.mjs`
  - `node --test tests/story-drive-stage3-engine.test.mjs`
  - `node --test tests/story-drive-stage4-engine.test.mjs`
  - `node --test tests/stage5-hooks-lorebook-engine.test.mjs`
  - `node --test tests/rp22-hygiene.test.mjs`
  - `node --test tests/generator.test.mjs`
  - `node --test tests/builder-ui.test.mjs`
  - `node --test tests/ui.test.mjs`

---

## Task 2 — Remove Top-Bar `New` & Make `CampaignEditorView` Edit-Only

**Goal:** Remove `#new-campaign-btn` and Create mode from `CampaignEditorView` so `Builder` is the sole campaign creation path, and reserve `<section id="character-editor-view">` in `public/index.html`.

### Exact files & changes

1. **`public/index.html`**
   - Remove line `:24` (`<button id="new-campaign-btn" ...>New</button>`).
   - Add `<section id="character-editor-view" class="character-editor-view is-hidden" aria-label="Character editor"></section>` immediately after `#campaign-editor-view` (`:66`).
2. **`public/components/CampaignEditorView.mjs`**
   - Keep `static Mode = Object.freeze({ Edit: 'edit' })` (dropping `Create`) so `mode` stays a stable public getter (`'edit'` when open, `null` when closed) and `tests/ui.test.mjs:55215` remains meaningful.
   - Remove `'onOpenBuilder'` from `#AllowedConstructorOptionKeys` (`:171`), constructor destructuring/validation/field (`:640, 669, 690, 716`), and `#Errors.OpenBuilder` (`:535`).
   - Remove `#campaign-open-builder-btn` (`:349`), `TypeSelect`, `NewTitle`, Create-only `worldDefaultVariants` state/rendering, `Create campaign` submit text, and all `isEdit === false` branches (`:751`, `757-766`, `784`, `797`, `902-1011`, `1216`, `1235`, `1238`, `1258`, `1321`, `1373`, `1486-1514`, `1559`, `2112`, `2246`, `2288`, `2354`, `2417`, `2690`, `2712`, `2758`, `2770-2779`, `2799`).
   - Keep `startedWithEmptyPools` (`:1489`), `WorldDefaultChoices.mjs`, all 6 Edit sections, active-section-only mounting, 1-click `Copy defaults`, Edit-mode empty-pool auto-fill, sticky topbar/footer, and `ConfirmModal` dirty guard.
   - `open(options)`: require `campaign !== null && typeof campaign === 'object' && !Array.isArray(campaign)` (throw `TypeError` if null or missing).
3. **`public/app.mjs`**
   - Remove `#newCampaignBtn` (`:423, 571`), `NewCampaignTitle` (`:322`), `#newCampaignBtn.addEventListener` (`:3071-3091`), and `onOpenBuilder` callback from `new CampaignEditorView(...)` (`:873-875`).
   - Simplify `#editCampaignBtn` click handler (`:3113`), `#syncDocumentIdentity` (`:3987-3991`), and `#renderTopBar()` (`:4039-4079`, including `isEditingCampaign` at `:4040`) to drop `isCreatingCampaign` and `mode === Mode.Edit` checks; `#editCampaignBtn.disabled = isTurnRunning || activeCampaign === null || (!isPlayView && !isCampaignEditorView)`.

### Test updates (Task 2)
- **`tests/ui.test.mjs`**:
  - Remove `NewCampaignBtnId` (`:311`), `['button', 'new-campaign-btn']` (`:340`), and `FakeDomConstants.NewCampaignBtnId` (`:1048`).
  - Add `['section', 'character-editor-view']` to `ShellMainElements` (`:360`).
  - Update `#new-campaign-btn` test sites at `:19796, 20175, 52068, 52196`.
  - Update `CampaignEditorView` tests calling `open({ campaign: null, ... })` or asserting Create mode: `:18852`, `:55220`, `:55294`, `:55316`, `:55379` (keep `:55215` verifying `CampaignEditorView.Mode.Edit` option rejection).
  - Update Task 2 suite (`:55562, 55566, 55615, 55659, 55686, 55730-55755`) to assert Edit-only behavior (`open({ campaign: null })` throws `TypeError`, no `#new-campaign-btn`, no `#campaign-open-builder-btn`).
- **`tests/builder-ui.test.mjs`**: remove `new-campaign-btn` (`:222, 249`) and `#campaign-open-builder-btn` (`:258`) assertions plus usages at `:1477, 1511, 1512, 1514`; add `['section', 'character-editor-view']` to mock shell.
- **`tests/library-ui.test.mjs`**: remove `NewCampaignBtnSelector` (`:120`), `new-campaign-btn` (`:397`), and disabled assertions at `:1354, 1376`; add `['section', 'character-editor-view']` to mock shell.
- **`tests/flashback-ui.test.mjs:104`** & **`tests/beat-regenerate-ui.test.mjs:91`**: remove `['button', 'new-campaign-btn']`, add `['section', 'character-editor-view']`.

### Task 2 verification commands
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs`
- Serial `node --test`:
  - `node --test tests/ui.test.mjs`
  - `node --test tests/builder-ui.test.mjs`
  - `node --test tests/library-ui.test.mjs`
  - `node --test tests/flashback-ui.test.mjs`
  - `node --test tests/beat-regenerate-ui.test.mjs`

---

## Task 3 — `CharacterCardSchema.mjs`, Compact `CharacterModal.mjs`, `LorebookSection` `collapsible: false` & Play-Mode `CharacterEditorView.mjs`

**Goal:** Ship shared `CharacterCardSchema.mjs`, shrink `CharacterModal` into a compact `520px` Play quick-peek modal, add `collapsible: false` to `LorebookSection`, build the full 7-section `CharacterEditorView` (supporting `Play`, `Builder`, and `Library` modes internally, wired to `Play` in this task), rename `Cast` button label to `Edit` (keeping `#cast-open-${id}`), and update `public/styles.css`.

### Exact files & changes

1. **New `public/components/CharacterCardSchema.mjs`** (1 export: `CharacterCardSchema`):
   - `AvatarTokens`: 8 frozen `{ value, label }` entries (`sage`, `rose`, `amber`, `slate`, `plum`, `teal`, `indigo`, `coral`) + `ValidAvatarTokenSet`.
   - `Tier`: `{ Main: 'main', Recurring: 'recurring' }`; `Role`: `{ Player: 'player', Cast: 'cast' }`.
   - `Presence`: `{ Present: 'present', Remote: 'remote', Absent: 'absent' }` + `PresenceOptions` + `PresenceLabels`.
   - `LorebookKinds`: 11 template/builder kinds (`status`, `knowledge`, `want`, `belief`, `like`, `dislike`, `sexual_preference`, `trait`, `habit`, `ability`, `other`) + `LorebookKindLabels` (including `direction: 'Direction'`).
   - `Sections`: frozen descriptor array grouped for `CharacterEditorView` rail sections (`appearance`, `personality`, `voice`, `role`, `intimacy`), containing **22 text fields** (21 shared + `hiddenFeatures` with `templateVisible: false`, `supportsRegen: false`) plus `hasSpeechExamples: true` on `voice` (23 card fields total). Each field carries `{ name, label, single, book, supportsRegen, templateVisible, inPlayer }` (matching `BuilderDraftState.CardGroups` `inPlayer` flags).
   - `TextFieldNames` (22), `TemplateTextFieldNames` (21).
   - `Limits`: `MaxAliases: 20`, `MaxAliasLength: 60`, `MaxInitialsLength: 4`, `MaxLorebookEntries: 40`, `MaxLorebookAboutLength: 60`, `MaxLorebookTextLength: 500`, `MaxNameLength: 60`, `MaxSlugLength: 48`.
   - Validation regexes (kept distinct — do not conflate):
     - `LorebookSingleLinePattern = /[\p{Cc}\p{Zl}\p{Zp}<>]/u` (matches `CardEntryRules.mjs:25-26` combined + `LorebookSection.mjs:11`).
     - `VisibleCharPattern = /[\p{L}\p{N}\p{P}\p{S}]/u` (matches `CardEntryRules.mjs:27`).
     - `AboutNameCharPattern = /[\p{L}\p{N}]/u` (matches `BuilderDraftState.mjs:600` and `BuilderCharactersSection.mjs:33`).
   - `fieldLabel(name)`: returns canonical label string; throws `RangeError` on unknown field name.
   - `emptyCard({ includeHidden = true } = {})`: returns blank card object keyed by `TextFieldNames` (or `TemplateTextFieldNames`).
   - `deriveInitials(name)`: shared initials helper (1–2 uppercase letters, fallback `'CH'`).
   - Reuse note: in Task 3/4, import `CharacterCardSchema` regexes/constants/helpers inside `CharacterModal`, `CharacterEditorView`, and `LorebookSection` (and in `BuilderDraftState` in Task 4) instead of duplicating them.
2. **`public/components/LorebookSection.mjs`**:
   - Add `Reflect.ownKeys` plain-object option validation (matching `RelationshipsSection` pattern) after confirming existing test calls pass no unknown keys.
   - Add optional `collapsible = true` option to constructor (`:245-258`, updating JSDoc `@param` with `[collapsible = true]`) and store `#collapsible = Boolean(collapsible)`.
   - In `build()` (`:326-360`):
     - Guard `if (this.#collapsible && this.#element !== null) { this.#isOpen = this.#element.open; }` so non-collapsible `<div>` re-renders never overwrite `#isOpen` with `undefined`.
     - When `#collapsible === false`, render a `<div id="${this.#sectionId}" class="${Css.Section}">` with header `<h3 id="${Ids.Summary}" class="${Css.SectionTitle}">${LorebookSection.#Title}</h3>` (no `<details>` wrapper, no `toggle` listener). Callers explicitly invoke `lorebook.load()` (`:573`).
     - Default `collapsible = true` keeps all existing tests and callers unchanged.
3. **`public/components/CharacterModal.mjs`** (compact Play quick-peek modal):
   - Keep `static fieldLabel(name)` delegating to `CharacterCardSchema.fieldLabel(name)` (`BrainTab.mjs:1458` & `tests/ui.test.mjs:15524` stay green).
   - Remove all edit-mode form code, `LorebookSection`, `RelationshipsSection`, `Save to Library` form, model catalog picker/refresh, and `Unsaved changes` confirm logic.
   - Constructor options (`Reflect.ownKeys` checked): `modalRoot`, `documentRef`, `api`, `avatarUrlBuilder`, `onChangeAvatar`, `onSetPresence`, `onOpenEditor`.
   - `open({ character, campaignId, presence = 'absent', showPresence = false, triggerElement = null, triggerId = null })`:
     - Portrait (`76px`, `<img class="char-avatar-preview-img">` with `onerror` initials badge fallback), `#character-modal-title`, `@slug`, tier/player/archived pills, aliases, `#char-modal-close` (`Close`).
     - Presence pills (`#char-presence-present` / `#char-presence-remote` / `#char-presence-absent`) when `showPresence && !character.archived` with busy state + dismissible error alert.
     - Action bar: `#char-change-avatar-btn` (`Change avatar`), `#char-jump-lorebook-btn` (`Lorebook`, omitted if `isPlayer`), `#char-jump-relationships-btn` (`Relationships`, omitted if `isPlayer`), primary `#char-view-edit-btn` (`Edit character`). Each jump calls `this.close({ restoreFocus: false })` and `this.#onOpenEditor(character, sectionKey)`.
     - Summary body: physical one-liner (`age · hair · eyes · height`), `personalitySummary`, `Knowledge domains` pill row, and current `Status` / `Want` lorebook entries fetched via `api.listCardEntries(campaignId, character.id, { state: 'current', limit: 50 })` guarded by monotonic `#viewLoreSeq` (block omitted cleanly when none exist).
   - `updateCharacter(character, { presence })`: updates displayed portrait, presence, and summary fields in place.
4. **New `public/components/CharacterEditorView.mjs`** (unified 7-section full-screen editor):
   - `static Mode = Object.freeze({ Play: 'play', Builder: 'builder', Library: 'library' })`.
   - `static Section = Object.freeze({ Basics: 'basics', Lorebook: 'lorebook', Relationships: 'relationships', Appearance: 'appearance', Personality: 'personality', Role: 'role', Intimacy: 'intimacy' })`.
   - Constructor validates plain object via `Reflect.ownKeys` (`container`, `documentRef`, `api`, `confirmModal`, `avatarEditorModal`, `avatarUrlBuilder`, `getCatalog`, `getSettings`, `successAutoDismissMs`, `onCancel`, `onSaved`, `onDeleted`, `onDuplicated`, `onAvatarChanged`, `onSetPresence`, `onOpenLibrary`, `onEntriesChanged`).
   - `open(options)`: validates plain object + `Reflect.ownKeys` per mode; accepts `{ sourceMode, initialSection = 'basics', ...modePayload }`; bumps `#openGeneration` and aborts all prior in-flight controllers; clones working copy + baseline snapshot; in Builder/Library hydrates legacy `kind: 'relationship'` entries through `BuilderDraftState.mergePresetRelationships` (`BuilderDraftState.mjs:2639`); mounts ONLY `state.activeSection` into `#character-editor-section-host`; focuses `#char-editor-name-input` (or `#char-editor-label-input` in Library) on `basics`.
   - **Save ownership & callback contract:**
     - *Play:* `CharacterEditorView` calls `api.createCharacter(campaignId, payload, { signal })` or `api.updateCharacter(campaignId, characterId, payload, { signal })` directly (guarded by `#openGeneration` + `AbortController`), then invokes `await onSaved(savedCharacter, { sourceMode: 'play', isNew, warnings, discardedSubforms })`. `WorldsApp.onSaved` syncs `#activeCharacters`, `campaign.playerCharacterId` (matching `app.mjs:1126-1138`), `ChatView`, `SceneRibbon`, and `InspectorDrawer`. If `isNew`: **stays open** and re-hydrates into Edit mode for the newly created character (unlocking `Lorebook`, `Relationships`, `Change avatar`). If `!isNew` and `warnings.length > 0`: stays open showing warnings. If `!isNew` and `warnings.length === 0`: returns to `Play`.
     - *Builder:* `CharacterEditorView` does no network call on `Save`; invokes `onSaved(workingCopyDraft, { sourceMode: 'builder', draftTarget })` and **returns to Builder** on `player`/`cast`.
     - *Library:* `CharacterEditorView` calls `api.createCharacterTemplate(payload, { signal })` or `api.updateCharacterTemplate(templateId, payload, { signal })` directly, invokes `await onSaved(savedTemplate, { sourceMode: 'library', isNew })`, and **stays open** on the saved template.
   - **Abort & stale-response safety:** `#openGeneration` monotonic sequence + dedicated `AbortController` fields for Play save, AI Generate Card, per-field `regenerateCharacterField`, `worldTemplates` load, `Save to Library`, Library duplicate, and Library delete — all aborted/invalidated in `open()`, `close()`, `destroy()`, and `AvatarEditorModal` `onAfterClose` checks.
   - **Live sync (`updateLiveCharacter(character, { presence })`):** wired from `#refreshCast` (`app.mjs:4486`), `#setCharacterPresence` (`:4955`), `#applyUpdatedCharacter` (`:5067`). Updates presence/avatar/archived metadata and **strictly preserves dirty form inputs and baseline** when `this.hasUnsavedChanges()` is true.
   - **7-section left rail** (`basics`, `lorebook`, `relationships`, `appearance`, `personality`, `role`, `intimacy`; `lorebook` & `relationships` omitted for Player/Persona; count pills; active-section-only mounting):
     - `basics`: Portrait + `Change avatar` (non-destructive `AvatarEditorModal` open without calling `close()`), avatar token picker, initials input with exact per-mode clear rule (Play: omit blank on PATCH; Library: send `CharacterCardSchema.deriveInitials(name)`; Builder: omit blank), Library `Label *` + locked role badge, Builder/Library collapsible AI Generate Card bar (`generatePlayer`/`generateCharacter`, world template quick-fill in Library, abortable), `Name *`, `Slug` (Play/Builder), `Aliases`, `Tier` (non-Player), Play `isPlayer` checkbox (hides `lorebook`/`relationships` tabs immediately while keeping subform instances alive in memory until `Save`), Play `Model override` + filter + `Refresh models`, Builder `Present at opening` (Cast only), Play inline `Save to Library` (`api.saveCharacterToLibrary` + sanitized default label + `Open Library`), Builder inline `Save to Library` (`api.createCharacterTemplate` with live working copy including `slug` AND `knowledgeDomains` + sanitized default label + `Open Library`).
     - `lorebook`: Play mounts persistent `LorebookSection({ collapsible: false })` and calls `load()` on first visit (unsaved hint for new Play char); Builder/Library edits draft `lorebookEntries` (max 40, 11 kinds, optional `about` on `knowledge`, validated via `CharacterCardSchema` regexes + single `status`).
     - `relationships`: Play mounts persistent `RelationshipsSection({ collapsible: false, mode: 'live' })` with all CRUD/facet/milestone callbacks (matching `CharacterModal.mjs:2904-2954`) and calls `load()` on first visit (unsaved hint for new Play char); Builder/Library mounts persistent `RelationshipsSection({ collapsible: false, mode: 'draft' })` with required `onChange`.
     - `appearance`: 7 shared fields + Play `bookHints`, `hiddenFeatures`, `hiddenFeaturesKnownBy` cast checkboxes; Builder/Library per-field `Regenerate` (`api.regenerateCharacterField`, honoring `inPlayer` in Builder Player mode).
     - `personality`: 6 personality + 2 voice fields + `speechExamples` add/remove with focus preservation; Builder/Library per-field `Regenerate` (honoring `inPlayer` in Builder Player mode).
     - `role`: `Scenario`, `Character note`, `Knowledge domains` (Play, Builder, **and Library**), Play `Knows about` (`knownGlossaryIds` with via-domain hints + `knownHiddenFeatureCharacterIds` excluding self).
     - `intimacy`: 4 intimacy fields (omitted in Builder Player mode per `inPlayer: false`).
   - **Dirty subform aggregation & `isPlayer` toggle:** `hasUnsavedChanges()` checks working-copy diff AND (only when `sourceMode === 'play' && !state.values.isPlayer`) `lorebook.hasUnsavedChanges() || relationships.hasUnsavedChanges()`. If `isPlayer` is toggled ON with dirty hidden subforms, submitting `Save` drops the hidden subforms cleanly without blocking the user with a confirm for tabs that are no longer active (if toggled back OFF before `Save`, the live subform state and its confirm guard return).
   - **Topbar & Footer:** Topbar has heading, role/tier badge, live `Unsaved changes` pill via `#syncDirtyIndicator()`, Play presence pills for saved non-archived Ensemble characters, and caller-specific `Back to Play` / `Back to Builder` / `Back to Library` button. Footer has Library `Duplicate` / `Delete` on left; `Cancel` left and `Save` / `Create` rightmost.
   - **Cross-section validation jump & no `Escape`-to-exit:** same contract as `CampaignEditorView`.
   - Public methods: `open`, `close`, `isOpen`, `getSourceMode`, `getOpenCharacterId`, `getOpenTemplateId`, `hasUnsavedChanges`, `requestDiscardIfDirty`, `updateLiveCharacter`, `setGlossaryEntries`, `setModelCatalog`, `setModelCatalogLoading`, `setModelCatalogError`, `syncAvatarUpdate(updatedEntity)`, `destroy`.
5. **`public/components/InspectorDrawer.mjs`**:
   - Keep `#OpenButtonIdPrefix = 'cast-open-'` (`:826`); change `#OpenButtonLabel` (`:827`) from `'Open'` to `'Edit'`. Preserve `Opening...` busy state, inline `editFailure`, and focus restore (`:4670-4706`); the `api.getCharacter` fetch lives in `WorldsApp` (`public/app.mjs:4997`).
6. **`public/app.mjs`**:
   - Extend `#WorkspaceView` with `CharacterEditor: 'character_editor'` and `CharacterEditorViewSelector: '#character-editor-view'`.
   - Extend `#enterWorkspaceView(targetView, options = {})` (`:3907-3955`) with optional `resume = false` (updating JSDoc `@param`): when `resume === true` for `Builder` or `Library`, unhide the container and render top bar **without calling `.open(options)`**.
   - Add `#characterEditorReturnView` (`Play` by default) and instantiate `#characterEditorView` (null-safe when `#character-editor-view` absent).
   - Route Chat / Scene Ribbon / `Now` HUD (`#openCharacterPopup`) to compact `#characterModal.open({ character, campaignId, presence, showPresence, triggerElement })`.
   - Route `CharacterModal` `onOpenEditor(character, initialSection)`, `Cast -> Edit` (`onOpenCharacter` preserving `api.getCharacter` fetch at `:4997`), and `Add Character` (`onAddCharacter`) to `#openCharacterEditorPlay({ character, initialSection })`.
   - Update `AvatarEditorModal` wiring for `#characterModal` (lean reopen options) and `#characterEditorView` (non-destructive `syncAvatarUpdate(updatedCharacter)` in `onAfterClose`, preserving `#applyUpdatedCharacter` at `:740-762`).
   - Move `setGlossaryEntries` (`:3730`), `setModelCatalog*` (`:4374-4401`), and full `updateCharacter` live syncs (`:1171-1178, 4486, 4955, 5067`) to `#characterEditorView` (compact `#characterModal` keeps presence-only `updateCharacter(character, { presence })`).
   - Preserve `campaign.playerCharacterId` sync on Play `Save` (`:1126-1138`).
   - Add `this.#characterEditorView?.close()` inside `#cancelCampaignLoads()` (`:3682`) AND `WorldsApp.destroy()` (`:2845`).
   - Add `CharacterEditor` guard branch in `#setWorkspaceView()` (`:3842`) calling `requestDiscardIfDirty`, and update `#top-bar-back-btn` (`:4096-4100`) label/action dynamically for `#characterEditorReturnView`.
   - Update `#syncDocumentIdentity()` for `<Name> — Character — Worlds` / `New Character — Worlds`.
7. **`public/styles.css`**:
   - Base `:3757`: shrink `.character-modal-card` from `660px` to `width: min(94vw, 520px);`.
   - Remove obsolete base `:3829-3830` (`.character-view-grid, .character-edit-grid`) and desktop `:6073-6075` (`.character-modal-card { width: min(94vw, 1080px); }`) and `:6092-6105` (`.character-view-grid`, `.character-view-grid.is-single-col`, `.character-edit-grid`).
   - Remove desktop `.sheet-portrait-frame` `96px` override (`:6077-6085`) so compact `CharacterModal` keeps a crisp `76px` portrait at all viewport widths (while `CharacterEditorView` uses its own `.character-editor-portrait-frame` class).
   - Add token-only phone-first `.character-editor-*` rules mirroring `.campaign-editor-*` (`< 900px` single-column + horizontal `44px` pill bar; `>= 900px` `240px minmax(0, 1fr)` sticky rail + max `1180px` content).

### Test updates & breaking tests (Task 3)
- **`tests/ui.test.mjs`**:
  - Add `'components/CharacterCardSchema.mjs'` and `'components/CharacterEditorView.mjs'` alphabetically before `'components/CharacterModal.mjs'` in static manifest (`:1760-1812`).
  - Update CSS-rule assertions at `:35314-35316, 35351-35355` (replacing old `.character-view-grid` / `.character-edit-grid` / `1080px` / `96px` assertions with compact `520px` modal + `.character-editor-*` checks).
  - Update `#cast-open-` tests (`:4051-4136, 35342-35343, 42451, 48913`) and `OpenBtnLabel: 'Open'` (`:45156`) -> `'Edit'`.
  - Keep `:15524` `CharacterModal.fieldLabel` passing via delegation.
  - Migrate Edit-mode `CharacterModal` suites (`:2900, 3662, 3967, 4035, 4277, 4446, 4512, 4613-5300, 10605, 10786-11826, 33039, 33243, 35709, 35875, 39365, 41820, 42060, 42552, 50586-51919`) to `CharacterEditorView`.
  - Add breaking tests for: compact `CharacterModal` (`Status`/`Want` filter, quick-jumps opening `CharacterEditorView` on `lorebook`/`relationships`/`basics`), `LorebookSection({ collapsible: false })` + re-render preserving `#isOpen` + explicit `load()`, `isPlayer` toggle hiding/restoring tabs & skipping confirm on hidden dirty subforms, Play new-character `Save` staying open & unlocking tabs, Play existing clean `Save` returning to Play, dirty subform `Save` guard, `#cancelCampaignLoads()` closing `CharacterEditorView`, `updateLiveCharacter` preserving dirty inputs, and non-destructive `AvatarEditorModal` round-trip preserving unsaved form inputs.

### Task 3 verification commands
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs`
- Serial `node --test`:
  - `node --test tests/ui.test.mjs`
  - `node --test tests/library-ui.test.mjs`
  - `node --test tests/builder-ui.test.mjs`
  - `node --test tests/flashback-ui.test.mjs`
  - `node --test tests/beat-regenerate-ui.test.mjs`

---

## Task 4 — Unify `BuilderView` & `LibraryView` onto `CharacterEditorView` & Delete `CharacterTemplateEditor.mjs`

**Goal:** Slim `BuilderCharactersSection` to summary cards + Library picker + AI quick-create, wire `BuilderView` and `LibraryView` into `CharacterEditorView` with lossless caller preservation, and delete `public/components/CharacterTemplateEditor.mjs` (explicitly approved by operator 2026-12-28).

### Exact files & changes

1. **`public/components/BuilderDraftState.mjs`**:
   - Reuse `CharacterCardSchema` constants (`LorebookSingleLinePattern`, `AboutNameCharPattern`, `deriveInitials`, `LorebookKinds`, `AvatarTokens`) where identical instead of duplicating them.
   - In `FieldIds` (`:443-460`), add `PlayerEditBtn: 'builder-player-edit-btn'`, `CastEditPrefix: 'builder-cast-edit-'`, `PlayerKnowledgeDomains: 'builder-player-knowledge-domains'`, `CastKnowledgeDomainsPrefix: 'builder-cast-knowledge-domains-'`.
   - In `validateFullDraft()` (`:1555-1583`) and `#validateCharacter()` (`:2855-2859`):
     - Attach **per-field** `fieldId` for `CharacterEditorView` cross-section jump (giving `knowledgeDomains` its own `knowledgeDomainsFieldId`, separate from `aliasesFieldId`).
     - Attach a **separate** `summaryFieldId` (`ids.PlayerEditBtn` for Player, `${ids.CastEditPrefix}${castIdx}` for Cast) so `BuilderView` highlights the failing summary card and focuses its `Edit` button without collapsing `knowledgeDomainsFieldId` back into `aliasesFieldId`.
2. **`public/components/BuilderCharactersSection.mjs`**:
   - Replace inline 21-field card forms, inline lorebook editor, and inline `RelationshipsSection` with compact summary cards for Player and each Cast member: avatar token badge, Name (`@slug`), Tier pill (`Main` / `Recurring`), Present badge (Cast), 1-line summary (`age · traits snippet · N lore · M rels`), inline validation badge when that card has issues, **`Edit`** button (`#builder-player-edit-btn` / `#builder-cast-edit-${index}`), and **`Remove`** (Cast).
   - Delete dead state/methods: `#expandedCastIndices`, `expandCastIndex`, `#playerSlugManual`, `#castSlugManual`, `#castRelSections`, `#saveLibTargetKey`, `#saveLibLabel`, `#saveLibAbort` (all at `:289-291, 300-306, 376-382, 397, 1056-1060, 1176-1230`).
   - Update AI Generate / Library Load focus targets from `#builder-cast-name-${newIndex}` / `#builder-player-name` to `#builder-cast-edit-${newIndex}` / `#builder-player-edit-btn`.
   - Keep `Player` toggle (`Include player character` / `Narrator-only`), `Load from Library`, `AI Generate` quick-create bars (Player + Cast), `Add from Library`, and `+ Add Blank Cast Member` (calls `onEditCharacter({ kind: 'cast', index: null, isNew: true, characterDraft: BuilderDraftState.createEmptyCharacter({ isPlayer: false }) })` so `Cancel` leaves `draft.cast` untouched).
   - Accept optional `onEditCharacter` callback (default no-op).
3. **`public/components/BuilderView.mjs`**:
   - Pass `onEditCharacter` callback through to `BuilderCharactersSection` and expose `onEditCharacter` in `BuilderView` constructor options (`WorldsApp` connects it to `CharacterEditorView`).
   - Add public `applyEditedCharacter(draftTarget, nextCharacterDraft)`: writes `this.#draft.player = nextCharacterDraft` (`kind === 'player'`), replaces `this.#draft.cast[index]` (`kind === 'cast' && !isNew`), or appends to `this.#draft.cast` (`kind === 'cast' && isNew`); calls `this.#markDraftMutated()` (schedules debounced auto-save); re-renders active step (`player` or `cast`).
   - Update `:1355-1365`: remove `this.#charactersSection.expandCastIndex(...)` call and focus `firstError.summaryFieldId ?? firstError.fieldId` so validation jumps straight to the failing summary card's `Edit` button (`#builder-player-edit-btn` / `#builder-cast-edit-${index}`).
4. **`public/components/LibraryView.mjs`**:
   - Remove `import { CharacterTemplateEditor } from './CharacterTemplateEditor.mjs'` (`:2`) and `#characterEditor` (`:332-380`, plus calls inside `open`, `close`, `hasUnsavedChanges`, `requestDiscardIfDirty`, `destroy`).
   - Add optional `onOpenCharacterEditor` constructor option (`({ template, defaultRole }) => void`, default `null` — if `null`, clicking character create/edit is a safe no-op so isolated world-template unit tests keep working).
   - **Keep `#isOpen === true`** while hidden behind `CharacterEditorView` so `#refreshTabCounts()` (`:679`) does not silently bail when `notifyCharacter*` runs.
   - Route `+ New Player Persona`, `+ New Cast Card`, card `Edit`, and `open({ characterTemplateId })` deep-link success (keeping 404/error fallback to list with banner) to `onOpenCharacterEditor`.
   - Add public targeted refresh methods:
     - `notifyCharacterSaved(savedTemplate)` (sets `#activeTab` to role tab, refreshes list + tab counts).
     - `notifyCharacterDuplicated()` (refreshes active list + tab counts).
     - `notifyCharacterDeleted()` (switches to list mode, shows `DeletedCharacterSuccess`, refreshes active list + tab counts).
     - `notifyCharacterAvatarChanged(updatedTemplate)` (patches `hasAvatar`/`avatarUpdatedAt` in both character tab pages and refreshes tab counts).
5. **`public/app.mjs`**:
   - Wire `BuilderView`'s `onEditCharacter` to open `CharacterEditorView` (`sourceMode: 'builder'`, `#characterEditorReturnView = Builder`) by hiding `#builder-view` **without calling `flushAndClose()`**; on `Save`, call `builderView.applyEditedCharacter(...)` and `#enterWorkspaceView(Builder, { resume: true })`; on `Cancel`/`Back`, `#enterWorkspaceView(Builder, { resume: true })` (no re-fetch, no draft clobber).
   - Wire `LibraryView`'s `onOpenCharacterEditor` to open `CharacterEditorView` (`sourceMode: 'library'`, `#characterEditorReturnView = Library`) by hiding `#library-view` without resetting list/tab/search state (and keeping `LibraryView.#isOpen === true`); wire `onSaved`/`onDuplicated`/`onDeleted`/`onAvatarChanged` to `libraryView.notifyCharacter*`; on `Cancel`/`Back`/`Deleted`, `#enterWorkspaceView(Library, { resume: true })` (preserving `DeletedCharacterSuccess` banner).
   - Wire `CharacterEditorView`'s Library `AvatarEditorModal` adapter using `api.putCharacterTemplateAvatar`, `api.deleteCharacterTemplateAvatar`, `api.generateCharacterTemplateAvatar`, `api.characterTemplateAvatarUrl` (`public/api.mjs:2339-2390`), syncing `avatarPrompt` in `onAfterClose`.
   - In `#setWorkspaceView()`: when leaving `CharacterEditor` to a workspace **other than** `#characterEditorReturnView` (including `Open Library` from Builder `Save to Library` or `#approval-banner-review`), run `requestDiscardIfDirty`, and if `#characterEditorReturnView === Builder`, run `await this.#builderView.flushAndClose()` before entering the target view.
6. **`public/styles.css`**:
   - Add token-only phone-first styles for slimmed `BuilderCharactersSection` summary cards (avatar badge, meta row, inline error pill, `Edit` / `Remove` actions).
7. **Delete `public/components/CharacterTemplateEditor.mjs`**:
   - Explicitly approved by operator 2026-12-28. Delete only after `grep` confirms zero remaining imports/references in `src/` and `public/`.

### Test updates & breaking tests (Task 4)
- **`tests/builder-ui.test.mjs`**: migrate all 8 inline-form tests (`:1834` [`2069-2130`], `:2394, 3430, 3668, 4020, 4178, 4318, 4538`) to the slimmed summary-card + `CharacterEditorView` flow; verify `Cancel` on new Cast leaves `draft.cast` unchanged, `Save` writes back via `applyEditedCharacter` + triggers auto-save + returns to exact `player`/`cast` step without wiping `#draft`, `Open Library` from Builder flushes draft first, Builder `Save to Library` sends `slug` + `knowledgeDomains`, and `summaryFieldId` vs `knowledgeDomainsFieldId` stay distinct.
- **`tests/library-ui.test.mjs`**: remove `CharacterTemplateEditor` import (`:9`), migrate Task 4 tests (`:2764-4231`, including `CharacterModal` Save-to-Library tests at `:3355, 3655, 3711, 3718` and 404 deep-link at `:3711`) to `CharacterEditorView` + `LibraryView.notifyCharacter*`; verify `LibraryView` keeps `#isOpen === true` across editor transitions so `notifyCharacterDeleted` banner survives `{ resume: true }`, `avatarInitials` clear sends `deriveInitials(name)` on Library template PATCH, `avatarPrompt` syncs across repeat avatar edits, and `Open Library` deep-link opens `CharacterEditorView` with 404 fallback.
- **`tests/ui.test.mjs`**: remove `'components/CharacterTemplateEditor.mjs'` from static file manifest (`:1783`).

### Task 4 verification commands
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs`
- Serial `node --test`:
  - `node --test tests/builder-ui.test.mjs`
  - `node --test tests/library-ui.test.mjs`
  - `node --test tests/ui.test.mjs`
  - `node --test tests/flashback-ui.test.mjs`
  - `node --test tests/beat-regenerate-ui.test.mjs`

---

## Corrections After Adversarial Plan Review

Draft 2 folds in all findings from the fresh `Adversarial Plan Reviewer` audit against the live codebase:

- **Blockers (4 fixed):**
  1. Added missed live runtime caller `src/engine/TurnEngine.mjs:276-283` (`InertSoloEncounterRoll`) to Task 1 so Solo flashbacks do not throw `TypeError`.
  2. Added all 6 missed Solo `Director.planTurn` test files (`engine`, `story-drive-stage4-engine`, `format-repair`, `story-drive-stage3-engine`, `stage5-hooks-lorebook-engine`, `rp22-hygiene`) to Task 1 updates and serial verification commands.
  3. Added all unlisted Create-mode and `#new-campaign-btn` test sites (`tests/ui.test.mjs:1048, 18852, 20175, 52196, 55215, 55220, 55294, 55316, 55379, 55686, 55730-55755`, `tests/builder-ui.test.mjs:1477-1514`, `tests/library-ui.test.mjs:1354, 1376`) to Task 2 and explicitly kept `CampaignEditorView.Mode = { Edit: 'edit' }`.
  4. Added explicit `resume = false` handling in `WorldsApp.#enterWorkspaceView` (`app.mjs:3907-3955`) and replaced dead `BuilderView.mjs:1361` `expandCastIndex(...)` call with `summaryFieldId` focus.
- **Mediums (6 fixed):**
  5. Strengthened `Director.mjs:1063-1065` boundary validation (`groupCount === slots.length + additionalCount`, zero when `!triggered`, `slots.length <= MaxProfiledSlots`).
  6. Guarded blank-attr coercion in `CampaignGeneratorService.mjs:702-716`, documented `generateEncounterNpcs` (`:1252-1315`) slot scope, and replaced inline `10` with `EncountersTab.#DecimalRadix` (`:1551, 1563`).
  7. Guarded `this.#element.open` read in `LorebookSection.mjs:331-334` when `collapsible === false`, plus `Reflect.ownKeys` validation and `[collapsible = true]` JSDoc.
  8. Specified `CharacterEditorView` Save ownership/callbacks, `#openGeneration` + `AbortController` cleanup, `#cancelCampaignLoads()` closing `#characterEditorView`, dirty-preserving `updateLiveCharacter`, Builder `Save to Library` including `knowledgeDomains`, and `isPlayer`-toggle dirty subform behavior.
  9. Specified base CSS removals (`:3757, 3829-3830`), desktop `.sheet-portrait-frame` removal (`:6077-6085`), and `tests/ui.test.mjs:35314-35355` CSS assertions.
  10. Specified `LibraryView.#isOpen === true` invariant, dead `BuilderCharactersSection` state/method cleanup + focus target updates, missed `tests/builder-ui.test.mjs:1834`, and separated `summaryFieldId` from per-field `knowledgeDomainsFieldId`.
- **Lows folded in:** Fixed `tests/solo-engine.test.mjs:81` / `:901, 969, 999` descriptions, `BuilderDraftState.mergePresetRelationships` (`:2639`), `InspectorDrawer` vs `app.mjs:4997` fetch note, distinct `VisibleCharPattern` vs `AboutNameCharPattern` regexes, and `app.mjs:4040` `isEditingCampaign` cleanup.
