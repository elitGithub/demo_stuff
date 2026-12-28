# Slim Top Bar, Compact Character Modal, Unified Full-Screen Character Editor & Uncapped Encounter Group Size — Design

Date: 2026-12-28
Status: Draft 2 (builder-checked by fresh reviewer — 7 Blockers, 7 Mediums, and 5 Lows folded in; **approved by operator 2026-12-28 including deleting `public/components/CharacterTemplateEditor.mjs` in Task 4**)
Scope: `universe/worlds`
Schema version: Stays at Schema v31 (`SchemaUpgrades.Latest = 31`; zero database migration)
Related ledger items: `UI & Workspace Overhaul — Phase 2` (Stage 2 character editor), `Encounter Regions & Large Encounter Groups (Remove Cap of 12)` in `docs/MAJOR-TASKS-LEDGER.md`.

---

## 1. Intent & Settled Operator Rulings (2026-12-28)

Live playtest screenshots surfaced three concrete UX defects plus a long-standing encounter cap:

1. **Redundant `New` vs `Builder` top-bar buttons (`public/index.html:24-25`):** `CampaignEditorView` (2026-12-27) replaced `CampaignModal` with both Create (`New`) and Edit (`Edit`) modes while `Builder` stayed right beside them.
2. **Oversized `CharacterModal` popup (`public/components/CharacterModal.mjs`):** Viewing a character during play opens a tall 2-column modal dumping all 22 text fields + `speechExamples` (23 card fields total), `Knows about`, **Character Lorebook**, and **Relationships** into one scrolling card, burying Lorebook and Relationships at the bottom. Three separate character card forms also coexist (`CharacterModal.mjs`, `BuilderCharactersSection.mjs`, `CharacterTemplateEditor.mjs`).
3. **Arbitrary encounter group size cap of `12` (`src/store/EncounterConfig.mjs:14`):** Blocks configuring larger groups (e.g., patrols, warbands, crowds, armies) across the store, generator, Builder, and Inspector.

| Decision | Ruling |
|---|---|
| Fork 1 (Top bar `New` / `Builder` / `Edit`) | **Option A:** Drop top-bar `New` (`#new-campaign-btn`) and Create mode from `CampaignEditorView`. `Builder` is the sole campaign creation path; `Edit` stays the running-campaign settings screen. (The `Campaigns` list page / campaign Duplicate stays deferred to its own pass.) |
| Fork 2 (Full-screen Character screen scope) | **Option B:** Build one unified full-screen `CharacterEditorView` (`#character-editor-view`) called by Play/Inspector, `BuilderView`, and `LibraryView` (replacing both `BuilderCharactersSection` inline character card forms and `CharacterTemplateEditor.mjs`), with `Back`/`Cancel`/`Save` returning to the exact caller. |
| Fork 3 (Compact Character modal & Play entry points) | **Option A:** Shrink `CharacterModal` into a compact Play quick-peek modal (`min(94vw, 520px)`) opened from **Chat**, **Scene Ribbon**, and **Now HUD** (portrait + `Change avatar`, name/`@slug`/tier/aliases, 1-click `Present`/`Remote`/`Absent`, compact info: Age/Hair/Eyes/Height one-liner, Personality summary, current `Status` & `Want` lorebook entries, plus quick-jump buttons `Edit character`, `Lorebook`, `Relationships`). **`Cast` tab** card action (`Edit`, keeping ID `#cast-open-${character.id}`) and `Add Character` go straight to `CharacterEditorView`. |
| Fork 4 (Character screen layout & mode) | **Option A:** Edit-direct 7-section left rail (`240px` sticky column on `>= 900px`, swipeable `44px` horizontal pill bar on `< 900px`, active-section-only DOM mounting matching `CampaignEditorView`). Order: `Basics & Avatar`, `Lorebook`, `Relationships`, `Appearance`, `Personality & Voice`, `Role & Knowledge`, `Intimacy`. (Top tabs on desktop noted as a possible future experiment.) |
| Fork 5 (Builder save/cancel lifecycle) | **Option A:** Uniform explicit `Cancel` / `Save` working-copy lifecycle across Play, Builder, and Library. Saving from Builder writes back into the active draft, triggers Builder's normal auto-save, and returns to whichever step (`player` or `cast`) opened `CharacterEditorView` without losing draft state. |
| Encounter group size limit | **Remove `MaxGroupSize = 12` cap:** Allow any safe integer `>= 1` (`groupSizeMax >= groupSizeMin`) across `EncounterConfig`, `CampaignGeneratorService`, `BuilderDraftState`, `BuilderWorldSection`, and `EncountersTab`. In `EncounterRoller.rollSoloEncounter`, roll full `groupCount`, cap individual profiled `slots` at `MaxProfiledSlots = 12`, and pass `groupCount` + `additionalCount` to Solo `Director`. |
| Separate future note (not in this spec) | Operator flagged that Campaign Builder needs a lengthy overhaul pass (and asked why it appeared to lack Opening Scene — `BuilderOpeningSection.mjs` exists as step 5 `Opening & Launch`). Logged separately in `docs/MAJOR-TASKS-LEDGER.md`. |

---

## 2. Goals, Non-Goals & Anti-Goals

**Goals**
- Single creation button (`Builder`) and single campaign settings button (`Edit`) in the top bar; `CampaignEditorView` is Edit-only.
- Compact Play `CharacterModal` that shows presence, portrait, compact summary, and 1-click jumps into the full-screen editor (`Edit character`, `Lorebook`, `Relationships`).
- One unified full-screen `CharacterEditorView` serving Play/Inspector, `BuilderView`, and `LibraryView` with `Back`/`Cancel`/`Save` returning cleanly to the caller and preserving unsaved edits across `AvatarEditorModal` round-trips.
- Shared `CharacterCardSchema.mjs` as the single source of truth for card section/field definitions, labels, and field validation constants.
- Uncapped encounter group sizes (`>= 1`) with bounded profiled `slots` (`<= 12`) and crowd remainder passed cleanly to Solo `Director`.

**Non-Goals**
- `Campaigns` list page or duplicating a running campaign (deferred).
- Rewriting `BuilderView` itself (its 5 steps `scenario`, `player`, `cast`, `world`, `opening` stay intact; only `BuilderCharactersSection` slims down to summary cards + Library picker + AI generate bar delegating card editing to `CharacterEditorView`).
- Encounter Regions (multi-region encounter pools) or collective group NPC rows in `SceneRoster`.
- Top-tab desktop layout for `CharacterEditorView` (uses the proven left-rail / mobile-pill pattern).
- Schema migration or new backend HTTP routes.

**Anti-Goals**
- Editing `universe/worlds2/` (all work is in `universe/worlds/`).
- Closing or discarding unsaved edits in `CharacterEditorView` when opening `AvatarEditorModal`.
- Re-initializing or wiping `BuilderView.#draft` when returning from `CharacterEditorView`.
- Passing 3,000 individual slot objects into Solo `Director` prompts.
- Breaking `BrainTab.mjs`'s `CharacterModal.fieldLabel(item.field)` call (`public/components/BrainTab.mjs:1458`).

---

## 3. Producer -> Consumer -> Persistence -> Templates/Importers/UI -> Verification Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| 1. Uncapped encounter group size & bounded profiled slots | `EncounterConfig.mjs` (`MinGroupSize = 1`, no `MaxGroupSize`; `Number.isSafeInteger`), `EncounterRoller.mjs` (`MaxProfiledSlots = 12`, returns `groupCount` + `additionalCount`) | `Director.mjs` (Solo `ENCOUNTER ROLL` JSON + Solo Rule 2 crowd remainder guidance) | Existing `campaigns.encounter_config_json` & `campaign_builder_drafts` store plain integers; `WorldTemplate.mjs:553`, `Router.mjs`, and `SqliteStore.mjs` all delegate to `EncounterConfig`; zero schema change | `CampaignGeneratorService.mjs` (removes `MaxGroupSize` clamp, allows `min >= 1`, `max >= min` up to `Number.MAX_SAFE_INTEGER`); `BuilderDraftState.mjs`, `BuilderWorldSection.mjs`, `EncountersTab.mjs` remove `max="12"` & upper-bound checks, accept safe integers `>= 1` | `tests/solo-store.test.mjs`, `tests/solo-engine.test.mjs`, `tests/generator.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` |
| 2. Top-bar `New` removal & Edit-only `CampaignEditorView` | `public/index.html` (remove `#new-campaign-btn`), `CampaignEditorView.mjs` (remove `Mode.Create`, `onOpenBuilder`, `#campaign-open-builder-btn`, Create-only campaign-type select / world-default variant pickers / Create submit text) | `WorldsApp` (`public/app.mjs`: remove `#newCampaignBtn`, `NewCampaignTitle`, Create mode checks, `onOpenBuilder` wiring; keep `Edit` button + `CampaignEditorView` Edit mode) | Zero persistence change (`POST /api/campaigns` stays on server for API compatibility) | Top bar shows `Builder`, `Library`, `Edit` alongside campaign switcher; `Edit` toggles back to `Play` with dirty guard | Update test shells/assertions in `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs` |
| 3. Shared `CharacterCardSchema.mjs` + compact Play `CharacterModal.mjs` | `public/components/CharacterCardSchema.mjs` (22 text fields + `speechExamples`, labels, single-line flags, `book` hint keys, `inPlayer`, `lorebookKinds`, `avatarTokens`, validation patterns, `fieldLabel(name)`) | `CharacterModal.mjs` (delegates `static fieldLabel` to `CharacterCardSchema.fieldLabel`, shrinks to compact Play quick-peek modal), `CharacterEditorView.mjs`, `BrainTab.mjs` (keeps working unchanged via `CharacterModal.fieldLabel`) | Zero schema or API change | Chat, Scene Ribbon, and `Now` HUD open compact `CharacterModal` (`min(94vw, 520px)`) with avatar, `Change avatar`, presence pills, compact info, current `Status`/`Want`, and jump buttons (`Edit character`, `Lorebook`, `Relationships`). `Cast -> Edit` (`#cast-open-${id}`, keeping `Opening...` busy state and inline error alert) and `Add Character` skip modal and open `CharacterEditorView` directly | `tests/ui.test.mjs` (compact modal, quick-jumps, Chat/Ribbon/Now/Cast routing, `BrainTab` `fieldLabel` parity, static manifest alphabetical entry for `CharacterCardSchema.mjs` and `CharacterEditorView.mjs`) |
| 4. Unified full-screen `CharacterEditorView.mjs` across Play, Builder & Library | `public/components/CharacterEditorView.mjs` (`#character-editor-view` in `index.html`, 7-section left rail, edit-direct working copy, persistent subform instances, uniform `Cancel`/`Save`) | `WorldsApp` (5th `#WorkspaceView.CharacterEditor`, `#characterEditorReturnView`, `#setWorkspaceView` guard), `BuilderView` (`applyEditedCharacter`, `resume: true`, `flushAndClose` on leave) + slimmed `BuilderCharactersSection`, `LibraryView` (public refresh/role-switch methods, replaces `CharacterTemplateEditor.mjs`) | Existing routes only: Play (`POST`/`PATCH /api/campaigns/:id/characters`, live `LorebookSection`, live `RelationshipsSection`, `POST /api/campaigns/:id/characters/:charId/save-to-library`), Builder (in-memory draft write-back + existing debounced draft auto-save + `createCharacterTemplate` for Save to Library), Library (`POST`/`PATCH`/`DELETE`/`duplicate /api/library/characters`, `putCharacterTemplateAvatar` / `deleteCharacterTemplateAvatar` / `generateCharacterTemplateAvatar` / `characterTemplateAvatarUrl`) | `AvatarEditorModal` opens over `CharacterEditorView` without closing or resetting dirty form state (syncs `avatarPrompt` too); `LibraryView.open({ characterTemplateId })` deep-link routes to `CharacterEditorView` with 404 fallback to list; `CharacterTemplateEditor.mjs` deleted once `LibraryView` no longer imports it | `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs`, plus `tests/flashback-ui.test.mjs` & `tests/beat-regenerate-ui.test.mjs` mock shells adding `#character-editor-view` |

---

## 4. Detailed Component Specifications

### 4.1 Encounter Group Size Limit Removal

1. **`src/store/EncounterConfig.mjs`:**
   - Remove `Settings.MaxGroupSize: 12`.
   - Keep `Settings.MinGroupSize: 1`, `DefaultGroupSizeMin: 1`, `DefaultGroupSizeMax: 3`.
   - Validate `groupSizeMin` with `Number.isSafeInteger(groupSizeMin) && groupSizeMin >= settings.MinGroupSize`; update error message to ``encounterConfig.groupSizeMin must be a whole integer of at least ${settings.MinGroupSize}.``.
   - Validate `groupSizeMax` with `Number.isSafeInteger(groupSizeMax) && groupSizeMax >= groupSizeMin`; update error message to ``encounterConfig.groupSizeMax must be a whole integer of at least ${groupSizeMin}.``.
   - Note: `WorldTemplate.mjs:553`, `Router.mjs`, and `SqliteStore.mjs:1802,2187,11358` all route through `EncounterConfig` and have no separate cap.
2. **`src/engine/EncounterRoller.mjs`:**
   - Add `Settings.MaxProfiledSlots: 12`.
   - In `rollSoloEncounter(options)`:
     - When not triggered (`TurnMode.Narrator` or failed roll), return `groupCount: 0, additionalCount: 0` alongside `slots: Object.freeze([])`.
     - Because `MinGroupSize = 1`, for any safe integers `1 <= groupSizeMin <= groupSizeMax <= Number.MAX_SAFE_INTEGER`, `groupSpan = normalizedConfig.groupSizeMax - normalizedConfig.groupSizeMin + 1` is always `<= Number.MAX_SAFE_INTEGER`. Guard against floating-point rounding overshoot with `Math.min(normalizedConfig.groupSizeMax, normalizedConfig.groupSizeMin + Math.floor(EncounterRoller.rollUnit(random) * groupSpan))`.
     - Compute `const profiledCount = Math.min(groupCount, EncounterRoller.Settings.MaxProfiledSlots);` and `const additionalCount = groupCount - profiledCount;`.
     - Roll `profiledCount` individual `{ index, species, gender, ageBracket }` entries into `slots` (exact 1-to-1 behavior for `groupCount <= 12`).
     - Return frozen `{ triggered, forced, plausibilityRequired, targetKind, stance, slots, groupCount, additionalCount }`.
3. **`src/engine/Director.mjs`:**
   - In Solo `ENCOUNTER ROLL:` JSON payload (`Director.mjs:1330-1337`), forward `groupCount: encounterRoll.groupCount` and `additionalCount: encounterRoll.additionalCount` directly (no defensive null-coalescing; validate both as non-negative safe integers beside the `slots` check at `Director.mjs:1063`, updating any hand-built test mock in `tests/solo-engine.test.mjs`).
   - In Solo Rule 2 (`Director.mjs:1233`), clarify in both the forced-roll and plausible-roll clauses: when `encounterRoll.additionalCount > 0`, emit `<npc_add>` only for the profiled `slots` (leaders or acting representatives) and represent the remaining `additionalCount` people collectively as crowd, entourage, or formation in `<situation>` and `<narrator>` rather than emitting extra `<npc_add>` rows.
4. **`src/generator/CampaignGeneratorService.mjs`:**
   - At lines `704-716`, remove `Math.min(configSettings.MaxGroupSize, ...)`; validate `Number.isFinite(parsedMin)` and clamp to `[configSettings.MinGroupSize, Number.MAX_SAFE_INTEGER]` via `Math.round`, same for `parsedMax` with floor `rawConfig.groupSizeMin`. Keep the `<group_size min="1" max="3"/>` prompt example (`:648`) unchanged.
5. **Frontend (`BuilderDraftState.mjs`, `BuilderWorldSection.mjs`, `EncountersTab.mjs`):**
   - `BuilderDraftState.mjs`: remove `Limits.MaxGroupSize: 12`; validate with existing `cfg.Patterns.Digits` (`:1588,1600`) plus `Number.isSafeInteger(minVal) && minVal >= limits.MinGroupSize` and `Number.isSafeInteger(maxVal) && maxVal >= minBound`. Update `GroupMinInvalid` / `GroupMaxInvalid` copy. (`BuilderDraftState.mjs:1977-1978` `parseInt || Default` is safe once validation rejects `0`.)
   - `BuilderWorldSection.mjs`: remove `max: String(limits.MaxGroupSize)` from both `groupSizeMin` and `groupSizeMax` inputs (`min="1"`, `step="1"`).
   - `EncountersTab.mjs`: remove `#MaxGroupSize = 12`, remove `max` attribute from both inputs, validate with existing `EncountersTab.#DigitsPattern` (`:1553,1565`) plus `Number.isSafeInteger` with `>= #MinGroupSize` and `>= groupSizeMin`, and update `GroupMinInvalid` / `GroupMaxInvalid` copy.

### 4.2 Top-Bar `New` Removal & Edit-Only `CampaignEditorView`

1. **`public/index.html`:**
   - Remove `<button id="new-campaign-btn" ...>New</button>`.
   - Top bar campaign actions become: `Load more` (when paginated), `Builder`, `Library`, `Edit`.
   - Add `<section id="character-editor-view" class="character-editor-view is-hidden" aria-label="Character editor"></section>` right after `#campaign-editor-view`.
2. **`public/components/CampaignEditorView.mjs`:**
   - Remove `Mode.Create` and `onOpenBuilder` from constructor options (`#AllowedConstructorOptionKeys`), remove `#campaign-open-builder-btn`, `TypeSelect`, `NewTitle`, Create-only `worldDefaultVariants`, `Create campaign` button label, and all `isEdit === false` branches (notably lines `751`, `757-766`, `784`, `797`, `902-1011`, `1216`, `1235`, `1238`, `1258`, `1321`, `1373`, `1486-1514`, `1559`, `2112`, `2246`, `2288`, `2354`, `2417`, `2690`, `2712`, `2758`, `2770-2779`, `2799`).
   - Keep `startedWithEmptyPools` (`:1489`) and `WorldDefaultChoices.mjs` (used by `CampaignEditorView`, `GlossaryTab`, `BuilderScenarioSection`, `app.mjs`).
   - `open(options)` requires `campaign` to be a non-null plain object (throws `TypeError` if null/missing — fail loudly).
   - Keep all 6 Edit sections intact (`Basics`, `Prose & Ambience`, `Street Life`, `Encounters & Visuals`, `Rules & Styles`, `Story Hooks`), active-section mounting, 1-click `Copy defaults`, Edit-mode empty-pool auto-fill, sticky footer (`Reset to turn one` / `Delete campaign` on left; `Cancel` left / `Save` rightmost), and `ConfirmModal` dirty guard.
3. **`public/app.mjs`:**
   - Remove `#newCampaignBtn` field, query, click listener (`:3071-3091`), `NewCampaignTitle` (`:322`), and Create-mode checks in `#renderTopBar()` (`:4039-4079`), `#editCampaignBtn` handler (`:3113`), and `#syncDocumentIdentity` (`:3987-3991`).
   - Remove `onOpenBuilder` callback from `new CampaignEditorView(...)`.
   - `#editCampaignBtn` is enabled when `!isTurnRunning && activeCampaign !== null && (isPlayView || isCampaignEditorView)` and disabled in `Builder`, `Library`, and `CharacterEditor` views.

### 4.3 Shared `CharacterCardSchema.mjs` & Compact Play `CharacterModal.mjs`

1. **New `public/components/CharacterCardSchema.mjs`:**
   - Single source of truth for character card structure across `CharacterModal`, `CharacterEditorView`, and `BrainTab`:
     - `AvatarTokens`: 8 frozen `{ value, label }` entries (`sage`, `rose`, `amber`, `slate`, `plum`, `teal`, `indigo`, `coral`).
     - `ValidAvatarTokenSet`: frozen `Set` of valid values.
     - `Tier`: `{ Main: 'main', Recurring: 'recurring' }`.
     - `Role`: `{ Player: 'player', Cast: 'cast' }`.
     - `Presence`: `{ Present: 'present', Remote: 'remote', Absent: 'absent' }` + `PresenceOptions` + `PresenceLabels`.
     - `LorebookKinds`: 11 template/builder kinds (`status`, `knowledge`, `want`, `belief`, `like`, `dislike`, `sexual_preference`, `trait`, `habit`, `ability`, `other`) + `LorebookKindLabels` (including `direction: 'Direction'` for live Play display).
     - `Sections`: frozen descriptor array grouped for `CharacterEditorView` rail sections (`appearance`, `personality`, `voice`, `role`, `intimacy`), containing **22 text fields** (21 shared + `hiddenFeatures` with `templateVisible: false`, `supportsRegen: false`) plus explicit `SpeechExamplesField` (`speechExamples`) descriptor on `voice` (23 card fields total). Each field descriptor carries `{ name, label, single, book, supportsRegen, templateVisible, inPlayer }`, preserving `BuilderDraftState.CardGroups`'s `inPlayer` metadata (used in Builder Player mode to match existing scope).
     - `TextFieldNames` (22), `TemplateTextFieldNames` (21), `Limits` (`MaxAliases: 20`, `MaxAliasLength: 60`, `MaxInitialsLength: 4`, `MaxLorebookEntries: 40`, `MaxLorebookAboutLength: 60`, `MaxLorebookTextLength: 500`).
     - Standardized validation regexes matching `src/store/CardEntryRules.mjs:25-27` and `LorebookSection.mjs:11`: `LorebookSingleLinePattern = /[\p{Cc}\p{Zl}\p{Zp}<>]/u`, `VisibleCharPattern`, `AboutNameCharPattern`.
     - `fieldLabel(name)`: returns the canonical label string (throws `RangeError` on unknown field name).
     - `emptyCard({ includeHidden = true } = {})`: creates blank card object keyed by `TextFieldNames` (or `TemplateTextFieldNames`).
2. **Compact Play `CharacterModal.mjs`:**
   - Keep `static fieldLabel(name)` delegating straight to `CharacterCardSchema.fieldLabel(name)` so `BrainTab.mjs:1458` and `tests/ui.test.mjs:15524` keep working with zero edits.
   - Remove all edit-mode form code, `LorebookSection` mounting, `RelationshipsSection` mounting, `Save to Library` form, model catalog picker/refresh, and `Unsaved changes` confirm logic from `CharacterModal`.
   - Shrink card width via `.character-modal-card { width: min(94vw, 520px); }` (single column on phone and desktop).
   - Contents:
     - **Header:** Portrait (`76px`, `<img class="char-avatar-preview-img">` with `onerror` initials badge fallback), character name (`#character-modal-title`), `@slug`, tier/player/archived pills, aliases line, `#char-modal-close` (`Close`).
     - **Presence bar** (when `showPresence && !character.archived`): 1-click `#char-presence-present` / `#char-presence-remote` / `#char-presence-absent` pills with busy state and dismissible inline error alert.
     - **Compact action bar:** `#char-change-avatar-btn` (`Change avatar`), quick-jump buttons `#char-jump-lorebook-btn` (`Lorebook`, omitted when `character.isPlayer === true`), `#char-jump-relationships-btn` (`Relationships`, omitted when `character.isPlayer === true`), and primary `#char-view-edit-btn` (`Edit character`). Each jump closes `CharacterModal` (`{ restoreFocus: false }`) and opens `CharacterEditorView` directly on the requested rail section (`basics`, `lorebook`, or `relationships`).
     - **Compact summary body:**
       - Physical one-liner joining non-empty `age`, `hair`, `eyes`, `height` with ` · ` (omitted if all blank).
       - `personalitySummary` paragraph (omitted if blank).
       - Current **Status** and **Want** lorebook entries (fetched via `api.listCardEntries(campaignId, character.id, { state: 'current', limit: 50 })` guarded by monotonic `#viewLoreSeq`; `Router.#Entry.LimitRule` accepts `50` and `EntryListKindOrder` sorts `status` and `want` first). Omits the block cleanly when none exist.
       - Compact `Knowledge domains` pill row if non-empty.
   - **Public API:** `open({ character, campaignId, presence, showPresence, triggerElement, triggerId })`, `updateCharacter(character, { presence })`, `isOpen()`, `getOpenCharacterId()`, `close({ restoreFocus = true })`, `static fieldLabel(name)`.
   - **Callbacks on constructor:** `onChangeAvatar(character)` (reopens compact `CharacterModal` with the lean options above after `AvatarEditorModal` closes), `onSetPresence(characterId, mode)`, `onOpenEditor(character, initialSection)`.
3. **`InspectorDrawer.mjs` (`Cast` tab):**
   - Keep the button ID `#cast-open-${character.id}` (`InspectorDrawer.mjs:826`) and rename `#OpenButtonLabel` (`:827`) from `'Open'` to `'Edit'`.
   - Preserve the `Opening...` busy state, `api.getCharacter` fetch, inline `editFailure` alert, and focus restoration on failure (`InspectorDrawer.mjs:4670-4706`).
   - Route `Cast -> Edit` and `Add Character` directly to `CharacterEditorView` in Play mode (`initialSection: 'basics'`, `returnView: 'play'`).
   - Chat, Scene Ribbon, and `Now` HUD continue calling `onOpenCharacterSheet -> #openCharacterPopup` (`public/app.mjs:712, 1237, 1559`), which opens the compact `CharacterModal`.

### 4.4 Unified Full-Screen `CharacterEditorView.mjs`

1. **Modes (`CharacterEditorView.Mode`):**
   - `Play: 'play'` — editing or creating a live campaign character (`campaign`, `character | null`).
   - `Builder: 'builder'` — editing a Builder draft's `player` or `cast[index]` working copy (`draftTarget: { kind: 'player' | 'cast', index: number | null, isNew: boolean }`, `characterDraft`, `castNames`, `worldContext`).
   - `Library: 'library'` — editing or creating a `character_templates` record (`template | null`, `defaultRole: 'player' | 'cast'`).
2. **Strict Options Validation & Public API:**
   - Constructor validates plain object keys via `Reflect.ownKeys` (`container`, `documentRef`, `api`, `confirmModal`, `avatarEditorModal`, `avatarUrlBuilder`, `getCatalog`, `getSettings`, `successAutoDismissMs`, `onCancel`, `onSaved`, `onDeleted`, `onDuplicated`, `onAvatarChanged`, `onSetPresence`, `onOpenLibrary`, `onEntriesChanged`).
   - `open(options)`: accepts `{ sourceMode, initialSection = 'basics', ...modePayload }`, clones working copy + baseline snapshot, resets transient alerts/invalid/AI state, converts any legacy `kind: 'relationship'` entries in Builder/Library drafts via `BuilderDraftState.mergePresetRelationships` (`BuilderDraftState.mjs:2261-2288`) on hydrate, mounts active section into `#character-editor-section-host`, and focuses `#char-editor-name-input` (or `#char-editor-label-input` in Library mode) when opening on `basics`.
   - Public methods: `open(options)`, `close()`, `isOpen()`, `getSourceMode()`, `getOpenCharacterId()`, `getOpenTemplateId()`, `hasUnsavedChanges()`, `requestDiscardIfDirty(onProceed)`, `updateLiveCharacter(character, { presence })` (Play mode live sync without clobbering dirty inputs), `setGlossaryEntries(entries)`, `setModelCatalog(catalog)`, `setModelCatalogLoading(isLoading)`, `setModelCatalogError(message)`.
   - `destroy()` aborts in-flight AI/regen/world-template/save-to-library controllers and clears dismiss timers.
3. **7-Section Left Rail (`CharacterEditorView.Section`):**
   - Active-section-only DOM mounting (`#character-editor-section-host`), matching `CampaignEditorView`.
   - Mobile (`< 900px`): horizontal swipeable `44px` pill bar (`.character-editor-rail`). Desktop (`>= 900px`): sticky `240px` left column beside wide content (max `1180px`).
   - Section order (high-frequency Play items first so Lorebook & Relationships are never buried):
     1. **`basics` — `Basics & Avatar`**
        - Portrait block: `76px` preview (`<img>` with `onerror` initials badge fallback), `Change avatar` button (Play saved character & Library saved template; disabled with unsaved hint on unsaved Play character or unsaved Library template; in Builder mode shows linked template portrait notice when `sourceTemplateId` has an avatar, or "Portrait can be added after launching the campaign or via a Library template").
        - Avatar token picker (`8` tokens) and optional initials input (`max 4`).
          - **Per-mode `avatarInitials` clear contract:**
            - *Play:* omit `avatarInitials` from `PATCH` when blank (preserves existing initials, matching `SqliteStore.mjs:2869-2871` `#validateNonEmptyString` and `CharacterModal.mjs:2708-2710`).
            - *Library:* send `deriveInitials(name)` when clearing `avatarInitials` on an existing template (matching `CharacterTemplateEditor.mjs:1330-1333` and `tests/library-ui.test.mjs:3711`).
            - *Builder:* omit blank `avatarInitials` so the server derives on launch (`BuilderDraftState.mjs:2980-2984`).
        - Library mode: `Library Label *` (`#char-editor-label-input`) and locked role badge (`Player Persona` / `Cast Card`).
        - Builder & Library modes: collapsible **AI Generate Card** bar (world template quick-fill in Library, setting context / concept, `Generate Card` calling `api.generatePlayer` or `api.generateCharacter`, abortable on close/switch).
        - Core identity: `Name *` (`#char-editor-name-input`), `Slug` (Play/Builder; auto-slugified until manually edited), `Aliases` (comma-separated, max 20, max 60 chars each), `Tier` (`Main` / `Recurring` — omitted for Player).
        - Play mode only: `Player character` checkbox (`isPlayer`), `Model override` picker + filter + `Refresh models` (using `ModelCatalogView`), and inline **Save to Library** form (for existing saved characters; calls `api.saveCharacterToLibrary(campaignId, character.id, payload)` with sanitized default label, shows success row with `Open Library` button).
          - **`isPlayer` toggle semantics (Play mode):** toggling `isPlayer` ON hides the `Lorebook` and `Relationships` rail tabs immediately while keeping any already-instantiated subform objects alive in memory until `Save` (if the user toggles `isPlayer` back OFF before saving, nothing is lost). On `Save`, `WorldsApp` syncs `campaign.playerCharacterId` matching existing `app.mjs:1126-1138` and `SqliteStore.updateCharacter`.
        - Builder mode only: `Present at opening` checkbox (Cast only) and inline **Save to Library** form (calls `api.createCharacterTemplate(payload, { signal })` using the live working copy including `slug`, sanitizes default label, and shows `Open Library` button).
     2. **`lorebook` — `Lorebook`** (with live count pill; **omitted when editing Player character/persona**)
        - **Play mode:** mounts existing `LorebookSection` — **must add optional `collapsible: false` option to `LorebookSection` (default `true` for backward compatibility) and explicitly invoke `lorebook.load()` on first rail visit** (since `LorebookSection.build()` currently loads only inside `<details>` `toggle`). Keep the `LorebookSection` instance alive across rail switches so loaded pages/open subforms are never lost. Shows unsaved hint for brand-new Play character until first `Save`. Forwards `onEntriesChanged`.
        - **Builder & Library modes:** draft initial lorebook entries list (`max 40`), Kind select (11 kinds), optional `Topic or person` (`max 60`, no required marker on `knowledge`, validated using `CharacterCardSchema`'s standardized patterns and single-`status` rule).
     3. **`relationships` — `Relationships`** (with live count pill; **omitted when editing Player character/persona**)
        - **Play mode:** mounts existing shared `RelationshipsSection` with `collapsible: false` and `AdapterMode.Live`, passing `onLoadRelationships` and all CRUD/facet/milestone callbacks (matching `CharacterModal.mjs:2904-2954`); **explicitly calls `load()` on first rail visit** and keeps the instance alive across rail switches. Shows unsaved hint for brand-new Play character until first `Save`.
        - **Builder & Library modes:** mounts existing shared `RelationshipsSection` with `collapsible: false` and `AdapterMode.Draft`, passing required `onChange` callback updating the working copy's `presetRelationships` (written back on `Save`).
     4. **`appearance` — `Appearance`**
        - `Age`, `Hair`, `Eyes`, `Height` (single-line inputs), `Body`, `Face`, `Distinguishing features` (textareas).
        - **Play mode:** displays `In the book now: ...` hints (`bookHints`) where present, plus `Hidden features` textarea and `hiddenFeaturesKnownBy` cast checkboxes.
        - **Builder & Library modes:** per-field `Regenerate` button beside each field calling `api.regenerateCharacterField` (abortable on close/switch). Builder Player mode respects `inPlayer` gating from `CharacterCardSchema`; Library Player mode shows all 21 template fields (preserving existing parity).
     5. **`personality` — `Personality & Voice`**
        - Personality fields: `Personality summary`, `Traits`, `Habits`, `Behavior`, `Likes`, `Dislikes`.
        - Voice fields: `Speaking style`, `Speech quirks`, plus `Speech examples` add/remove list with focus preservation.
        - **Builder & Library modes:** per-field `Regenerate` button beside personality/voice fields and speech examples (respecting `inPlayer` in Builder Player mode).
     6. **`role` — `Role & Knowledge`**
        - `Scenario`, `Character note`.
        - **Play, Builder & Library modes:** `Knowledge domains` (comma-separated; `CharacterTemplate.mjs:69,359-362` already validates and stores `knowledgeDomains`).
        - **Play mode only:** `Knows about` relational checkboxes (`knownGlossaryIds` with via-domain hints + `knownHiddenFeatureCharacterIds` excluding self), matching current `CharacterModal` Edit mode parity.
     7. **`intimacy` — `Intimacy`**
        - `Orientation`, `Kinks`, `Sexual likes`, `Sexual dislikes` (omitted in Builder Player mode per `inPlayer: false`).
4. **Topbar, Sticky Footer, Save Destination & Unsaved-Changes Guard:**
   - **Topbar (`.character-editor-topbar`):** Heading (`Edit Character` / `Add Character` / `Edit Player Persona` / `Edit Cast Card` / etc.), role/tier badge, live `Unsaved changes` pill (updated via lightweight `#syncDirtyIndicator()`), Play presence pills (`Present` / `Remote` / `Absent`, shown only for saved non-archived Ensemble characters), and caller-specific Back button (`Back to Play`, `Back to Builder`, or `Back to Library`).
   - **Footer (`.character-editor-footer`):** Left group holds Library-mode `Duplicate` and `Delete` (for saved templates; `Delete` uses `ConfirmModal`); right group holds `Cancel` left and `Save` / `Create` rightmost (Screen Law).
   - **Explicit `Save` destination per mode:**
     - *Play (new character, created successfully):* **stays open** and re-hydrates into Edit mode for the newly created character so `Lorebook`, `Relationships`, and `Change avatar` unlock immediately (shows inline success banner; `Back to Play` returns to Play).
     - *Play (existing character):* if `saveWarnings.length > 0`, stays open showing warnings; if clean, updates baseline + returns to `Play` (matching `CampaignEditorView` Edit save feel).
     - *Builder (`player` or `cast`):* calls `BuilderView.applyEditedCharacter(draftTarget, savedCharacterDraft)` (which updates `#draft` and calls `#markDraftMutated()` to schedule debounced auto-save) and **returns to Builder** on the exact step (`player` or `cast`) that opened the editor.
     - *Library (new or existing template):* **stays open** on the saved template (matching `CharacterTemplateEditor.mjs:1346-1350`) so the user can immediately add/generate a portrait or keep editing; notifies `LibraryView` to refresh counts/list and sync `#activeTab` to the saved template's role.
   - **Dirty subform aggregation:** `CharacterEditorView.hasUnsavedChanges()` returns `true` if working-copy values differ from baseline OR (`sourceMode === 'play' && !isPlayer` and `lorebook.hasUnsavedChanges() || relationships.hasUnsavedChanges()`). Saving the character while Lorebook or Relationships has an open dirty inline subform prompts/guards identically to `CharacterModal.mjs:2713`.
   - **Cross-section validation jump:** On submit from any rail section, validates all fields (`Label *` in Library, `Name *`, `Slug`, `Aliases`, `Initials`, `Knowledge domains`, Builder/Library `Lorebook` rules). On first failure, switches `activeSection` to the failing section, renders top `AlertBanner`, marks field `aria-invalid="true"` + `.is-invalid`, and focuses it.
   - **No `Escape`-to-exit** on the full-page editor (matching `CampaignEditorView`, `BuilderView`, and `LibraryView`).
   - **`AvatarEditorModal` round-trip (NO state loss):**
     - Clicking `Change avatar` inside `CharacterEditorView` opens `AvatarEditorModal` directly **without calling `CharacterEditorView.close()`**.
     - *Play mode:* uses campaign character avatar endpoints; `app.mjs:740-762` already calls `#applyUpdatedCharacter(updatedCharacter)`; `onAfterClose(latestCharacter)` updates portrait metadata (`hasAvatar`, `avatarUpdatedAt`, `avatarToken` fallback) and baseline avatar fields inside `CharacterEditorView` without resetting any dirty form inputs.
     - *Library mode:* passes the existing Library `avatarAdapter` wired to `api.putCharacterTemplateAvatar`, `api.deleteCharacterTemplateAvatar`, `api.generateCharacterTemplateAvatar`, and `api.characterTemplateAvatarUrl` (`public/api.mjs:2339-2390`); `onAfterClose(updatedTemplate)` updates `hasAvatar`, `avatarUpdatedAt`, **and `avatarPrompt`** (matching `CharacterTemplateEditor.mjs:1503-1515`) on `CharacterEditorView` without resetting dirty fields and notifies `LibraryView` to refresh its card thumbnail/counts.
5. **Workspace Routing & Caller Preservation (`public/app.mjs`):**
   - Extend `WorldsApp.#WorkspaceView` with `CharacterEditor: 'character_editor'` and `CharacterEditorViewSelector: '#character-editor-view'`.
   - Track `#characterEditorReturnView` (`Play` | `Builder` | `Library`).
   - Move `app.mjs:1171-1178`, `3730` (`setGlossaryEntries`), `4374-4401` (`setModelCatalog*`), `4486`, `4955`, `5067` (`updateCharacter`) from `#characterModal` to `#characterEditorView` (compact `#characterModal` only receives `updateCharacter(character, { presence })`).
   - Extend `WorldsApp.#setWorkspaceView()` (`public/app.mjs:3842`) with an explicit `CharacterEditor` leave branch that runs `this.#characterEditorView.requestDiscardIfDirty(...)`. If the user leaves `CharacterEditor` to a **different** workspace than `#characterEditorReturnView` (e.g., opened from `Builder` and clicks top-bar `Library`), also run `await this.#builderView.flushAndClose()` before entering `Library` so no pending Builder draft changes are lost.
   - **Mobile `#top-bar-back-btn` (`app.mjs:4096-4100`):** when `activeWorkspaceView === CharacterEditor`, set its label dynamically (`Back to Play` / `Back to Builder` / `Back to Library`) and route its click back to `#characterEditorReturnView` (guarded by `requestDiscardIfDirty`).
   - **Caller preservation:**
     - Entering `CharacterEditor` from `Builder` hides `#builder-view` **without calling `this.#builderView.flushAndClose()`** (`BuilderView` has no `close()` method); returning calls `this.#enterWorkspaceView(Builder, { resume: true })` which unhides `#builder-view` without re-calling `this.#builderView.open(...)` — preserving `#draft`, scroll position, active step (`player` or `cast`), and auto-save timers.
     - Entering `CharacterEditor` from `Library` hides `#library-view` **without resetting `LibraryView`'s tab/search/scroll state**; returning calls `this.#enterWorkspaceView(Library, { resume: true })` which unhides `#library-view` without re-calling `this.#libraryView.open(...)`.
     - Entering `CharacterEditor` from `Play` closes `InspectorDrawer`, `StoryReminderPanel`, and `SceneImageModal`; returning shows `Play`.
     - Clicking `Open Library` from Play/Builder `Save to Library` runs `requestDiscardIfDirty`, flushes Builder if `#characterEditorReturnView === Builder`, and opens `Library` at the saved tab/template.
     - Clicking `#approval-banner-review` while in `CharacterEditor` runs `requestDiscardIfDirty` before switching to `Play` (flushing Builder if needed).
     - `WorldsApp.destroy()` calls `this.#characterEditorView?.close()`.
   - **Title sync (`#syncDocumentIdentity`):** sets `<Name> — Character — Worlds` (or `New Character — Worlds`) while `CharacterEditor` is active.
6. **Slimmed `BuilderCharactersSection.mjs`, `BuilderView.mjs` & `LibraryView.mjs` Integration:**
   - **`BuilderView.mjs`:**
     - Add public `applyEditedCharacter(draftTarget, nextCharacterDraft)` that writes `this.#draft.player = nextCharacterDraft` (when `kind === 'player'`), replaces `this.#draft.cast[index]` (when `kind === 'cast' && !isNew`), or pushes onto `this.#draft.cast` (when `kind === 'cast' && isNew`), calls `this.#markDraftMutated()`, and re-renders the active step (`player` or `cast`).
   - **`BuilderCharactersSection.mjs`:**
     - Keeps `Player` toggle (`Include player character` / `Narrator-only`), `Load from Library`, `AI Generate` quick-create bars (Player + Cast), `Add from Library`, and `+ Add Blank Cast Member`.
     - Renders compact summary cards for Player and each Cast member: portrait/avatar token badge, Name (`@slug`), Tier pill (`Main` / `Recurring`), Present at opening badge (Cast), short 1-line summary (`age · traits/personality snippet · N lore · M rels`), inline validation badge when that card has issues, and **`Edit`** (opens `CharacterEditorView` in `Builder` mode on a working copy) + **`Remove`** (Cast).
     - `+ Add Blank Cast Member` opens `CharacterEditorView` with `isNew: true` (appends to `draft.cast` only on `Save`, so `Cancel` leaves `draft.cast` untouched).
     - **Validation targeting fix:** update `BuilderDraftState.validateFullDraft()` (`:1555-1583`) and `:2858` (splitting `knowledgeDomains` off `aliasesFieldId` into its own `knowledgeDomainsFieldId`) so summary-card failures target stable card/edit-button IDs (`#builder-player-edit-btn`, `#builder-cast-edit-${index}`) instead of removed inline input IDs.
   - **`LibraryView.mjs`:**
     - Remove `import { CharacterTemplateEditor } from './CharacterTemplateEditor.mjs'` and `#characterEditor` internal instance.
     - Accept optional `onOpenCharacterEditor({ template, defaultRole })` callback from `WorldsApp`.
     - Add public targeted refresh/notification methods so `WorldsApp` can keep `LibraryView` in sync without resetting state:
       - `notifyCharacterSaved(savedTemplate)` (switches `#activeTab` to the saved template's role and refreshes list + tab counts).
       - `notifyCharacterDuplicated()` (refreshes active list + tab counts).
       - `notifyCharacterDeleted()` (switches back to list, sets `DeletedCharacterSuccess` banner, refreshes active list + tab counts).
       - `notifyCharacterAvatarChanged(updatedTemplate)` (patches matching card's `hasAvatar`/`avatarUpdatedAt` in both character tabs and refreshes tab counts).
     - Clicking `+ New Player Persona`, `+ New Cast Card`, or `Edit` on a character template card calls `onOpenCharacterEditor({ template, defaultRole })`.
     - `LibraryView.open({ characterTemplateId })` deep-link still fetches `api.getCharacterTemplate(targetId)`, handles 404/error fallback to the list with banner, and on success calls `onOpenCharacterEditor({ template: loadedTemplate, defaultRole: loadedTemplate.role })`.
     - Delete `public/components/CharacterTemplateEditor.mjs` once zero imports remain (requires operator approval in Section 6).
7. **CSS (`public/styles.css`):**
   - Token-only, phone-first styles (no inline styles, no raw colors, visible focus rings, `prefers-reduced-motion` respected).
   - Shrink `.character-modal-card` to `width: min(94vw, 520px);` AND remove the desktop `@media (min-width: 960px)` override at `styles.css:6073-6075` (which currently widens it to `min(94vw, 1080px)`), plus unused `.character-view-grid.is-single-col` (`:6097`) / `.character-edit-grid` rules and check `.sheet-portrait-frame` desktop override (`:6077-6080`).
   - Add `.character-editor-view`, `.character-editor-shell`, `.character-editor-topbar`, `.character-editor-layout`, `.character-editor-rail`, `.character-editor-rail-btn`, `.character-editor-main`, `.character-editor-section-card`, `.character-editor-footer` mirroring `.campaign-editor-*` breakpoints (`< 900px` single-column + horizontal `44px` pill bar; `>= 900px` `240px minmax(0, 1fr)` sticky rail + wide content up to `1180px`).
   - Add compact summary card styles for slimmed `BuilderCharactersSection` cards.

---

## 5. Planned Wave / Task Breakdown & Test Migration Map

1. **Task 1 — Uncapped Encounter Group Size & Bounded Profiled Slots:**
   - Update `src/store/EncounterConfig.mjs`, `src/engine/EncounterRoller.mjs`, `src/engine/Director.mjs`, `src/generator/CampaignGeneratorService.mjs`, `public/components/BuilderDraftState.mjs`, `public/components/BuilderWorldSection.mjs`, `public/components/EncountersTab.mjs`.
   - Tests: `tests/solo-store.test.mjs` (replace `MaxGroupSize + 1` throws at `:401-402, 409-410` with accepted `> 12` ranges; keep `:414` decimal `RangeError`), `tests/solo-engine.test.mjs` (keep `:862`, add `groupCount > 12` bounded-`slots` + `additionalCount` + Director Rule 2 tests, update mocks missing `groupCount`/`additionalCount`), `tests/generator.test.mjs` (keep `:167, 535-536`, add `> 12` generation test), `tests/builder-ui.test.mjs`, `tests/ui.test.mjs`.
2. **Task 2 — Remove Top-Bar `New` & Make `CampaignEditorView` Edit-Only:**
   - Update `public/index.html` (remove `#new-campaign-btn`, add `#character-editor-view`), `public/components/CampaignEditorView.mjs`, `public/app.mjs`.
   - Tests:
     - `tests/ui.test.mjs`: remove `NewCampaignBtnId` (`:311`), remove `new-campaign-btn` (`:340`), add `character-editor-view` (`:360`), update `#new-campaign-btn` tests (`:19796, 52068`) and `CampaignEditorView` Task 2 suite (`:55562, 55566, 55615, 55659`).
     - `tests/builder-ui.test.mjs`: update `:222, 249, 258` and add `character-editor-view`.
     - `tests/library-ui.test.mjs`: update `:120, 397` and add `character-editor-view`.
     - `tests/flashback-ui.test.mjs:104` and `tests/beat-regenerate-ui.test.mjs:91`: remove `new-campaign-btn`, add `character-editor-view`.
3. **Task 3 — `CharacterCardSchema.mjs`, Compact `CharacterModal.mjs`, `LorebookSection` `collapsible: false` & Play-Mode `CharacterEditorView.mjs`:**
   - Create `public/components/CharacterCardSchema.mjs` and `public/components/CharacterEditorView.mjs` (full 7-section rail supporting `Play`, `Builder`, and `Library` modes, verified end-to-end on Play first).
   - Add optional `collapsible: false` to `public/components/LorebookSection.mjs`.
   - Shrink `public/components/CharacterModal.mjs` (preserving `static fieldLabel`).
   - Wire `WorldsApp` (`#WorkspaceView.CharacterEditor`, `#setWorkspaceView` guard, `AvatarEditorModal` non-destructive round-trip, `InspectorDrawer` `Cast -> Edit` label rename keeping `#cast-open-${id}` + `Add Character` direct-to-screen).
   - Update `public/styles.css` (including removing desktop override at `:6073-6075`).
   - Tests: `tests/ui.test.mjs` — add `'components/CharacterCardSchema.mjs'` and `'components/CharacterEditorView.mjs'` alphabetically before `'components/CharacterModal.mjs'` (`:1760-1812`); update `#cast-open-` tests (`:4051-4136, 35342-35343, 42451, 48913`) and `OpenBtnLabel` (`:45156`); migrate Edit-mode `CharacterModal` tests (`:2900, 3662, 3967, 4035, 4277, 4446, 4512, 4613-5300, 10605, 10786-11826, 33039, 33243, 35709, 35875, 39365, 41820, 42060, 42552, 50586-51919`) to `CharacterEditorView` and add compact `CharacterModal` quick-jump tests; keep `:15524` `CharacterModal.fieldLabel` passing.
4. **Task 4 — Unify `BuilderView` & `LibraryView` onto `CharacterEditorView` & Retire `CharacterTemplateEditor.mjs`:**
   - Slim `public/components/BuilderCharactersSection.mjs` to summary cards + Library picker + AI quick-create, add `BuilderView.applyEditedCharacter`, update `BuilderDraftState.validateFullDraft()` card focus IDs and `knowledgeDomainsFieldId`, wire `WorldsApp` (`resume: true` + `flushAndClose` on cross-workspace exit).
   - Wire `LibraryView.mjs` to `CharacterEditorView` via `WorldsApp` (public `notifyCharacter*` methods + `characterTemplateId` deep-link + 404 fallback).
   - Delete `public/components/CharacterTemplateEditor.mjs` (with operator approval).
   - Tests: migrate `tests/builder-ui.test.mjs` (`:2394, 3430, 3668, 4020, 4178, 4318, 4538`), migrate `tests/library-ui.test.mjs` (remove `CharacterTemplateEditor` import at `:9`, update `Task 4` suite `:2764-4231` including `CharacterModal` Save-to-Library tests at `:3355, 3655, 3711, 3718` and 404 deep-link at `:3711`), and remove `'components/CharacterTemplateEditor.mjs'` from `tests/ui.test.mjs` static manifest.

---

## 6. Explicit Decisions & Approvals Requested

1. **Delete `universe/worlds/public/components/CharacterTemplateEditor.mjs` in Task 4:** Required by root operator law (*"No file or directory is deleted unless the operator has allowed deletion in that specific folder"*). Approving this spec authorizes deleting `CharacterTemplateEditor.mjs` once `LibraryView` delegates character editing to `CharacterEditorView`.
2. **Bounded profiled slots (`MaxProfiledSlots = 12`) in `EncounterRoller`:** Confirm that rolling groups larger than 12 creates up to 12 individual `<npc_add>` profiled slots and passes the remaining `additionalCount` as crowd/formation count to Solo `Director` (keeping `1..12` behavior 100% unchanged).
3. **Save destination defaults (§4.4.4):** Confirm Play (new) stays open to unlock Lorebook/Relationships/Avatar, Play (existing clean) returns to Play, Builder returns to `player`/`cast`, and Library stays open on the saved template.
4. **Zero database schema change:** Stays at Schema v31.
