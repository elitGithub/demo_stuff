# Zeta Plot Importer CLI: Implementation Plan

Spec: `docs/superpowers/specs/2026-12-06-zeta-plot-importer-design.md` (approved 2026-12-06)
Status: approved by the operator 2026-12-06

Three tasks, one commit per task. Each task is built by an implementer subagent, attacked by an adversarial reviewer subagent, verified by the orchestrator, and handed off for operator review and commit before the next task starts.

## Global Constraints

- Edit/Write tools only; never use sed/awk/heredocs/scripts to rewrite files. Git is read-only. Never touch `local/worlds.sqlite` or read any `.env` outside tests.
- One class per file. Tag-only JSDoc (`@param`, `@returns`, `@throws`) on every method, zero prose in comments. Use `readonly T[]` in docblocks (not `ReadonlyArray<T>`). Braces always. No single-letter variables or `_` throwaways. No magic strings or inline mode literals (frozen constants/enums). Reuse helpers wherever logic repeats.
- Code laws apply equally to `tests/zeta-plot-import.test.mjs` (frozen fixture/constant objects, tag-only docblocks with `@throws`, no single-letter names).
- Tests run one file at a time from `universe/worlds` under memory/time limits:
  ```bash
  NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>.test.mjs
  ```
- Tests use isolated in-memory or temporary SQLite databases removed in `finally`/`after`, and mocked `OpenRouterClient` objects. Never make live OpenRouter requests or touch `local/worlds.sqlite`.

## Feature Map (Existing Invariants That Must Stay Green)

| Feature | Guarding File |
|---|---|
| Scribe export seeder (`scripts/seed-from-export.mjs`) | `tests/seed.test.mjs` |
| Campaign Builder (`createCampaignFromWizard`), `OpeningTurnParser`, `importTurns`, Solo NPCs, Glossary | `tests/solo-store.test.mjs`, `tests/store.test.mjs` |
| `CharacterCard` 22 content fields, `CardEntryRules`, `TimeOfDay` | `tests/store.test.mjs`, `tests/clock.test.mjs` |
| `ScribeService.fileCardAppearance`, `ScribeLogCore.syncCharacterSubject` | `tests/scribe.test.mjs` |
| `CampaignGeneratorService` patterns & `TagReader` | `tests/generator.test.mjs` |
| `WorldsConfig` & `OpenRouterClient` | `tests/config.test.mjs`, `tests/openrouter.test.mjs` |

None of these existing source or test files are modified.

---

## Task 1: `ZetaPlotReader` (`src/import/ZetaPlotReader.mjs`) + Reader Tests

### Files
- Create: `src/import/ZetaPlotReader.mjs`
- Create: `tests/zeta-plot-import.test.mjs` (Task 1 section: reader & normalization tests)

### Exact Class, Constants, and Signatures (`src/import/ZetaPlotReader.mjs`)

Exports `export class ZetaPlotReader` (frozen in `static { Object.freeze(this); }`).

`static Settings = Object.freeze({ ... })`:
- `ExpectedFormat: 'zeta-scribe-plot'`
- `ExpectedVersion: 1`
- `DefaultAllowedRoot: '/var/www'`
- `MaxTitleLength: 120`
- `MaxNameLength: ScribeAnswer.Settings.MaxLabel` (`60`)
- `MaxBaseSlugLength: 42`
- `MaxSlugLength: 48`
- `CharacterSlugPrefix: 'char-'`
- `NarratorSlug: 'narrator'`
- `NarratorSpeakerName: 'Narrator'`
- `PlayerDisambiguationSuffix: '-player'`
- `CastDisambiguationSuffix: '-character'`
- `UserSenderType: 'USER'`
- `ContentTypeText: 'TEXT'`
- `NarratorPosition: 'NARRATOR'`
- `PlayerPosition: 'RIGHT'`
- `AvatarTokens`: frozen array of the 8 `AvatarToken` values (`Sage`, `Rose`, `Amber`, `Slate`, `Plum`, `Teal`, `Indigo`, `Coral`).
- `Patterns` (or getters for fresh regexes): `UserPlaceholder: /\{\{?user\}?\}/gi`, `SystemInstruction: /\[System\s+Instruction\s*:[^\]]*\]/gi`, `TrailingHighSurrogate: /[\uD800-\uDBFF]$/`, `SlugStrip: /[^a-z0-9_-]+/g`, `SlugTrim: /^[-_]+|[-_]+$/g`, `StartsAlnum: /^[a-z0-9]/`, `ControlOrAngle: /[\p{Cc}<>]/gu`.

Methods:
1. `static resolveSafeExportPath(rawPath, allowedRoots = [ZetaPlotReader.Settings.DefaultAllowedRoot])`
   - `@param {string} rawPath`
   - `@param {readonly string[]} [allowedRoots]`
   - `@returns {string}`
   - `@throws {Error}`
   - Rejects empty/non-string/NUL paths, empty `allowedRoots`, non-existent files, non-regular files, and symlinks resolving outside `allowedRoots` (via `fs.realpathSync`).
2. `static clampText(text, limit)`
   - `@param {string} text`
   - `@param {number} limit`
   - `@returns {string}`
   - Trims, slices to `limit`, strips trailing high surrogate, trims again.
3. `static sanitizeStoreText(text, limit)`
   - `@param {string} text`
   - `@param {number} limit`
   - `@returns {string}`
   - Runs `text.toWellFormed().replace(/[\p{Cc}<>]/gu, ' ').replace(/\s+/g, ' ').trim()` and clamps to `limit`.
4. `static stripSystemInstructions(text)`
   - `@param {string} text`
   - `@returns {Readonly<{text: string, stripped: readonly string[]}>}`
   - Removes all `[System Instruction: ...]` blocks (case-insensitive), collapsing leftover extra blank lines, returning cleaned text and list of stripped snippets.
5. `static replaceUserPlaceholder(text, playerName)`
   - `@param {string} text`
   - `@param {string | null} playerName`
   - `@returns {Readonly<{text: string, hadUnresolved: boolean}>}`
   - If `playerName` is non-empty, replaces all `{{user}}` and `{user}` (case-insensitive) with `playerName`. Otherwise leaves text unchanged and reports `hadUnresolved: true` if any placeholder matched.
6. `static parse(rawJsonText, options = {})`
   - `@param {string} rawJsonText`
   - `@param {{titleOverride?: string | null, playerNameOverride?: string | null, withHistory?: boolean}} [options]`
   - `@returns {Readonly<{title: string, shortDescription: string, longDescription: string, about: string, notes: string, deterministicPremise: string, player: Readonly<{name: string, slug: string, description: string, avatarToken: string}> | null, cast: readonly Readonly<{name: string, slug: string, description: string, tier: string, present: boolean, avatarToken: string}>[], openingBeats: readonly Readonly<{speakerName: string, positionTag: string, text: string}>[], historyTurns: readonly Readonly<{role: string, createdAt: string | null, beats: readonly Readonly<{speakerName: string, positionTag: string, text: string}>[]}>[], warnings: readonly string[]}>}`
   - `@throws {TypeError | Error}`
   - Behavior:
     - Validates options types (`titleOverride` string|null, `playerNameOverride` string|null, `withHistory` boolean).
     - Validates JSON envelope: object, `format === 'zeta-scribe-plot'`, `version === 1`, plain object `plot`, non-empty string `plot.name`, array `plot.characters`.
     - Resolves player source (`parsed.profile` -> first non-empty entry in `plot.chatProfiles` -> `null`).
     - Strips `[System Instruction: ...]` from raw player description FIRST, adding a warning per stripped block.
     - Resolves final player name: `playerNameOverride` > raw profile name (if not blank and not purely `{{user}}`/`{user}`).
     - If no resolved player name: sets `player = null`; if post-strip player description was non-empty, adds warning naming the skipped profile and suggesting `--player-name <name>`.
     - If resolved player name exists: applies `ScribeText.normaliseName` Narrator guard (`-player` suffix within 60 chars + warning), clamps to 60 chars, allocates unique slug (guarding against `'narrator'`).
     - Runs placeholder substitution across `title`, `shortDescription`, `longDescription`, `about`, `notes`, player description, cast names & descriptions, opening beats, and (when `withHistory`) history beats. Emits one warning if any unresolved `{{user}}`/`{user}` remains.
     - Clamps final `title` to 120 chars (after `titleOverride` and placeholder substitution); rejects empty title.
     - Assembles `deterministicPremise` from non-empty `shortDescription`, `longDescription`, `about`, and `notes` (`Story notes:\n...`). Emits warning if `plot.creatorComment` is non-empty.
     - Skips `plot.lore[]` and adds one warning listing skipped pack names when non-empty.
     - Normalizes `plot.characters[]`: validates each entry is an object with non-empty string `name`, clamps to 60 chars, guards `ScribeText.normaliseName(name) === 'narrator'` (`-character` within 60 chars + warning), deduplicates names case-insensitively across `player` + cast (` 2`, ` 3`, ... within 60 chars + warning), allocates unique slugs across `player` + cast (guarding `'narrator'`).
     - When `withHistory === false`: reads `plot.opening[]`, filters non-empty string texts, emits warning if zero opening beats exist.
     - When `withHistory === true`: requires `parsed.chat` object with non-empty `messages` array; warns if `parsed.chat.completeHistory !== true`; for each message keeps `TEXT` content entries with non-empty text (skipping `IMAGE` or non-text entries), merges consecutive entries with identical `positionTag` + `speakerName` inside the same message, preserves `role` (`USER` -> `TurnRole.User`, else `TurnRole.Assistant`) and valid ISO `messageTime`; throws if zero turns remain.

### Task 1 Break-It Tests (`tests/zeta-plot-import.test.mjs`)
- Path containment: rejects missing file, directory path, NUL byte, and symlink escaping `allowedRoots`.
- Envelope rejection: non-JSON, non-object, wrong `format`, wrong `version`, missing `plot`, empty `plot.name`, non-array `plot.characters`, `--with-history` on `chat: null`, `--with-history` on `chat.messages` containing only `IMAGE` messages.
- Player edge cases: `profile` primary, `chatProfiles[0]` fallback when `profile: null`, `[System Instruction: ...]` stripped BEFORE deciding if description exists (warning emitted), `profile.name: '{{user}}'` with description and no `--player-name` omits player and warns, `--player-name` overrides `{{user}}` and substitutes everywhere, unresolved `{{user}}` with no player warns once.
- Name & slug invariants: 80-char cast/player names clamped <= 60 even after suffix; `"The Narrator"` and `"Narrator."` disambiguated (`ScribeText.normaliseName`); player name colliding with cast name deduplicates both name and slug; duplicate cast names deduplicate within 60 chars.
- Lore & comments: `plot.lore[]` skipped with pack names listed in warning; `creatorComment` warned and excluded from premise; `notes` included under `Story notes:`.
- Opening vs history: plot-only extracts `plot.opening[]` beats; `--with-history` ignores `plot.opening[]`, skips `IMAGE` messages, merges consecutive identical-speaker `TEXT` chunks, warns on `completeHistory: false`, preserves `USER`/`BOT` roles and valid ISO `createdAt`.

---

## Task 2: `ZetaPlotStructurer` (`src/import/ZetaPlotStructurer.mjs`) + Structurer Tests

### Files
- Create: `src/import/ZetaPlotStructurer.mjs`
- Edit: `tests/zeta-plot-import.test.mjs` (append Task 2 structurer tests)

### Exact Class, Constants, and Signatures (`src/import/ZetaPlotStructurer.mjs`)

Exports `export class ZetaPlotStructurer` (frozen in `static { Object.freeze(this); }`).

`static Settings = Object.freeze({ ... })`:
- `DefaultLocation: 'Opening Scene'`
- `DefaultTimeLabel: TimeOfDay.label(TimeOfDay.Morning)` (`'Morning'`)
- `DefaultSceneType: SceneType.Public`
- `DefaultReplyReserve: 3000`
- `MaxSpeechExamples: 5`
- `OpeningPreviewLimit: 6`
- `MaxGlossaryTermLength: SqliteStore.Settings.MaxGlossaryTermLength` (`120`)
- `MaxGlossaryAliases: SqliteStore.Settings.MaxGlossaryAliases` (`20`)
- `MaxGlossaryDefinitionLength: SqliteStore.Settings.MaxGlossaryDefinitionLength` (`1000`)
- `MaxNpcHandleLength: SqliteStore.Settings.MaxNpcHandleLength` (`48`)
- `MaxNpcNameLength: SqliteStore.Settings.MaxNpcNameLength` (`80`)
- `MaxNpcFieldLength: SqliteStore.Settings.MaxNpcFieldLength` (`120`)
- `MaxNpcAppearanceLength: SqliteStore.Settings.MaxNpcAppearanceLength` (`600`)
- `MaxNpcStatusLength: SqliteStore.Settings.MaxNpcStatusLength` (`300`)
- `Tag` map (frozen): `Premise: 'premise'`, `StyleNotes: 'style_notes'`, `Scene: 'scene'`, `GlossaryEntry: 'glossary_entry'`, `Flag: 'flag'`, `Unmapped: 'unmapped'`, `Alias: 'alias'`, `Lorebook: 'lorebook'`, `NpcAdd: 'npc_add'`, `SpeechExample: 'speech_example'`.
- `CardTagToField` frozen array of `[tagName, cardKey]` pairs covering all 21 `CharacterCard.TextFields` (`body_build` -> `body`, `personality_summary` -> `personalitySummary`, `sexuality_orientation` -> `sexualityOrientation`, `sexuality_kinks` -> `sexualityKinks`, `sexuality_likes` -> `sexualityLikes`, `sexuality_dislikes` -> `sexualityDislikes`, `speaking_style` -> `speakingStyle`, `speaking_quirks` -> `speakingQuirks`, `character_note` -> `characterNote`, plus matching 1-word tags).

Methods:
1. `static buildDeterministicPayload(parsedPlot, options = {})`
   - `@param {object} parsedPlot` (output of `ZetaPlotReader.parse`)
   - `@param {{campaignType?: string}} [options]`
   - `@returns {Readonly<{wizardPayload: object, warnings: readonly string[]}>}`
   - `@throws {TypeError | RangeError}`
   - Builds a valid `SqliteStore.createCampaignFromWizard` payload with zero LLM calls:
     - `campaignType`: validated via `CampaignType.label` (default `CampaignType.Ensemble`).
     - `title`, `premise: parsedPlot.deterministicPremise`, `styleNotes: ''`, `sceneState: { sceneNumber: 1, day: 1, timeLabel: 'Morning', location: 'Opening Scene', sceneType: SceneType.Public, presentIds: [], remoteIds: [], activeWalkOns: [], offscreenNotes: {} }`.
     - `player`: when `parsedPlot.player !== null`, `{ slug, name, aliases: [], tier: CharacterTier.Main, avatarToken, card: { ...CharacterCard.empty().toObject(), personalitySummary: parsedPlot.player.description } }` (omitting `filedFactIds`!).
     - If `ensemble`: `cast` from `parsedPlot.cast` with full `description` in `card.personalitySummary` (omitting `filedFactIds`), `present: true`, `lorebookEntries: []`; `glossary: []`.
     - If `solo`: `cast: []`, `glossary: []`, `openingEncounterNpcs` from `parsedPlot.cast` (sanitized with `ZetaPlotReader.sanitizeStoreText`, `handle` clamped <= 48, `name` <= 80, `appearance` <= 600 with truncation warning if clipped, guaranteeing non-empty `name`/`species`/`appearance`).
2. `static async structure(parsedPlot, options = {})`
   - `@param {object} parsedPlot`
   - `@param {{campaignType?: string, model: string, client: {complete: Function}, replyReserve?: number, signal?: AbortSignal | null}} options`
   - `@returns {Promise<Readonly<{wizardPayload: object, warnings: readonly string[]}>>}`
   - `@throws {TypeError | RangeError | Error}`
   - Starts from `buildDeterministicPayload` baseline, then executes:
     - **Call 1 (Plot, Scene, Glossary):** sends system+user messages (explicitly requiring double quotes on XML attributes) with `stage: SpendStage.Director`, `campaignId: null`, `maxTokens: replyReserve`. Parses `<premise>`, `<style_notes>`, `<scene location="..." time="..." type="..." present="..."/>`, `<glossary_entry term="..." aliases="..." always="yes|no">...</glossary_entry>`, `<flag>...</flag>`.
       - Empty/missing `<premise>` keeps deterministic premise + warning.
       - `time` parsed with `TimeOfDay.fromName` (`Dawn`, `Morning`, `Noon`, `Afternoon`, `Evening`, `Dusk`, `Night`, `Midnight`); invalid warns and keeps `Morning`.
       - `type` parsed against `SceneType.Public`/`SceneType.Private`; invalid warns and keeps `public`.
       - `present` slugs: ignores `player.slug` silently, warns and drops unknown slugs, defaults to all cast present if no valid cast slug matched.
       - Glossary entries: sanitize `term`, each alias, and `definition` via `sanitizeStoreText`, reject empty `term`/`definition`, cap aliases at 20, deduplicate `term` case-insensitively, drop invalid with warning.
     - **Call 2..N (Player if `player !== null && player.description.length > 0`; each cast member):**
       - Ensemble character / player: parses the 21 `CardTagToField` tags + up to 5 `<speech_example>` tags + `<alias>` tags (clamped <= 60, deduplicated) + (non-player ensemble cast only) `<lorebook kind="..." about="...">` + `<unmapped>` + `<flag>`.
       - Checks blankness across the 21 text fields + `speechExamples` **before** appending `<unmapped>`: if all blank, falls back to raw `description` in `card.personalitySummary` + warning. Otherwise appends non-empty `<unmapped>` to `card.characterNote` and adds a warning.
       - Validates `<lorebook>` entries: `kind` must be in `CardEntryRules.Settings.RoundKinds` (excludes `direction`); `about` forced to `null` when `kind !== EntryKind.Relationship`; calls `CardEntryRules.checkText` and `CardEntryRules.checkAbout`; deduplicates single-slot `status` and single-slot `relationship` per person using `CardEntryRules.findLinked` + `CardEntryRules.samePerson` across `[player, ...cast]`. Drops invalid/duplicate entries with warning.
       - Always strips `filedFactIds` from card objects so `createCampaignFromWizard` accepts them.
       - Solo cast: parses `<npc_add ...>appearance</npc_add>` + `<flag>`, sanitizes and clamps all fields to `SqliteStore` limits, falls back to deterministic NPC entry with warning if `<npc_add>` is missing or yields empty `name`/`species`/`appearance`.
   - Note: if an individual character structuring call returns malformed/empty text (not a fatal transport/auth error), falls back to that character's deterministic entry with a warning; transport/auth errors from `client.complete` propagate loudly.

### Task 2 Break-It Tests (`tests/zeta-plot-import.test.mjs`)
- Deterministic payload (ensemble & solo): passes `SqliteStore.createCampaignFromWizard` schema rules; solo strips `<`, `>`, control chars and clamps appearance <= 600 with truncation warning; `filedFactIds` never emitted.
- Call 1 parsing: valid `<premise>`, `<style_notes>`, `<scene location="..." time="Noon" type="private" present="mirra, frost"/>` (ignores player slug `frost` without warning, sets `Noon` and `private`, sets `present: false` for absent cast); invalid `Midday` warns and falls back to `Morning`; unknown cast slug warns and drops; missing `<premise>` keeps deterministic premise + warning; glossary strips `<`/`>`/control chars, caps aliases at 20, deduplicates terms case-insensitively, drops invalid entries with warning; `<flag>` propagates to warnings.
- Call 2..N ensemble card parsing: maps `<body_build>` -> `card.body`, collects up to 5 `<speech_example>` into `speechExamples[]`; `<unmapped>` appends to `characterNote` and adds warning; response containing ONLY `<unmapped>` or `<lorebook>` with all 21 text fields + `speechExamples` empty triggers raw `personalitySummary` fallback + warning; rejects `direction` lorebook kind; normalizes `about=""` on non-relationship to `null`; deduplicates two `relationship` entries targeting the same character via name vs alias using `CardEntryRules.samePerson`; skips player LLM call when post-strip `player.description` is empty.
- Call 2..N solo NPC parsing: parses `<npc_add>` with double-quoted attributes, sanitizes `<`/`>`, clamps lengths, falls back with warning when `<npc_add>` is missing.

---

## Task 3: `ZetaPlotImporter` (`src/import/ZetaPlotImporter.mjs`), CLI (`scripts/import-zeta-plot.mjs`), `README.md`, + End-to-End Tests

### Files
- Create: `src/import/ZetaPlotImporter.mjs`
- Create: `scripts/import-zeta-plot.mjs`
- Edit: `README.md` (add `Importing a Zeta Plot Export` section right after `Seeding from a Zeta Export`)
- Edit: `tests/zeta-plot-import.test.mjs` (append Task 3 importer & CLI tests)

### Exact Class & Signatures (`src/import/ZetaPlotImporter.mjs`)

Exports `export class ZetaPlotImporter` (frozen in `static { Object.freeze(this); }`).

Methods:
1. `static readDbPreflight(dbPath, title, requireUniqueTitle)`
   - `@param {string} dbPath`
   - `@param {string} title`
   - `@param {boolean} requireUniqueTitle`
   - `@returns {Readonly<{directorModel: string | null, replyReserve: number | null, duplicateExists: boolean}>}`
   - `@throws {Error}`
   - If `fs.existsSync(dbPath)` is false, returns `{ directorModel: null, replyReserve: null, duplicateExists: false }` without touching the filesystem.
   - Otherwise opens `new DatabaseSync(dbPath, { readOnly: true })` in a `try/finally { db.close(); }`, reads `settings` (`models.director`, `replyReserve`) if `settings` table exists, and when `requireUniqueTitle` is true checks `SELECT 1 FROM campaigns WHERE title = ? LIMIT 1` (if `campaigns` table exists). Never creates `-wal`/`-shm` or mutates the file.
2. `static resolveModelAndReserve({ dbPath, modelOverride, title, requireUniqueTitle })`
   - Resolves model precedence (`modelOverride` -> preflight `directorModel` -> `recommended-models.json` `director`) and `replyReserve` (preflight -> `3000`), and throws duplicate-title error immediately when `requireUniqueTitle && preflight.duplicateExists`.
3. `static mapTurnsForStore({ parsedPlot, withHistory, campaign, player, cast })`
   - `@param {{parsedPlot: object, withHistory: boolean, campaign: object, player: object | null, cast: readonly object[]}} options`
   - `@returns {Readonly<{turnPayloads: readonly object[], warnings: readonly string[]}>}`
   - Maps either `parsedPlot.openingBeats` (1 assistant `TurnMode.Narrator` turn) or `parsedPlot.historyTurns` (N `TurnMode.Normal` turns).
   - Strict speaker precedence per beat:
     1. `positionTag === 'NARRATOR'` or `ScribeText.normaliseName(speakerName) === 'narrator'` -> `SpeakerType.Narrator` (`characterId: null`, `speakerName: 'Narrator'`).
     2. `role === TurnRole.User && positionTag === 'RIGHT'` when `player !== null` -> `SpeakerType.Player` (`characterId: player.id`, `speakerName: player.name`).
     3. Empty `speakerName` -> `SpeakerType.Narrator` (`characterId: null`, `speakerName: 'Narrator'`).
     4. Match against `cast` (and `player`) by normalized name -> alias -> slug -> `SpeakerType.Player` or `SpeakerType.Character` with `characterId`.
     5. Unmatched named speaker -> assistant turns: `SpeakerType.Character`, `characterId: null`, `speakerName`; user turns: `SpeakerType.Player`, `characterId: null`, `speakerName`.
   - Sets `sceneNumber: 1`, `rawText` (beat texts joined by `\n\n`), `sceneStateBefore: campaign.sceneState`, `sceneStateAfter: campaign.sceneState`, `witnessIds` (plot-only: `campaign.sceneState.presentIds` + matched beat speakers; history: all non-archived character IDs + one witness-isolation warning), and `beats` (each with `witnessIds`).
4. `static async run(options = {})`
   - `@param {{exportPath: string, dbPath?: string | null, title?: string | null, playerName?: string | null, withHistory?: boolean, noParse?: boolean, solo?: boolean, model?: string | null, dryRun?: boolean, force?: boolean, allowedRoots?: readonly string[], client?: object | null, config?: object | null}} options`
   - `@returns {Promise<object>}`
   - `@throws {Error}`
   - Flow:
     1. Resolve safe export path & read JSON -> `ZetaPlotReader.parse`.
     2. Resolve DB path (`dbPath` or `config.dbPath`). Run read-only preflight (`resolveModelAndReserve`) with `requireUniqueTitle: !dryRun && !force`.
     3. If `!noParse`: resolve client (injected `client` for tests, or construct `OpenRouterClient` after verifying `WorldsConfig.resolveApiKey(config).key` is non-empty, buffering `onSpend` calls into `bufferedSpends[]`, honoring `replyLog`/`logRequests`); run `ZetaPlotStructurer.structure(...)`. Else run `ZetaPlotStructurer.buildDeterministicPayload(...)`.
     4. Combine all warnings (`reader` + `structurer`).
     5. If `dryRun`: return summary + `builderPayload: wizardPayload` + `warnings` without opening `SqliteStore`.
     6. Open `SqliteStore(resolvedDbPath)` in `try/finally { store.close(); }`, inside `store.runTransaction(...)`:
        - Check duplicate title (paginate `store.listCampaigns`); if found and `!force` throw; if `force` call `store.deleteCampaign`.
        - Call `store.createCampaignFromWizard(wizardPayload)`.
        - Call `mapTurnsForStore` and `store.importTurns(created.campaign.id, turnPayloads)` when `turnPayloads.length > 0`.
        - If `campaignType === CampaignType.Ensemble`:
          - Create `log = ScribeLogCore.create()`, `state = ScribeReplay.run(log, [])`, sync each created character via `ScribeLogCore.syncCharacterSubject` (updating `state` and `scribeSubjectId` via `store.updateCharacter`).
          - Call `store.saveScribeBook(created.campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: insertedTurns.length > 0 })`.
          - Instantiate `new ScribeService({ store })`; for each synced character with non-empty card appearance fields (`CardFiling.changedFields(CharacterCard.empty(), character.card).length > 0`), call `scribeService.fileCardAppearance(...)` and `store.setCardFiledFactIds(...)`.
        - Persist `bufferedSpends` via `store.recordSpend({ ...spendDto, campaignId: created.campaign.id })`.
     7. Return summary (`exportPath`, `title`, `campaignType`, `player`, `castCount`, `openingNpcCount`, `glossaryCount`, `lorebookEntryCount`, `turnsImported`, `withHistory`, `parsedWithLlm`, `model`, `warnings`, `dryRun`, `dbPath`, `campaignId`, `replacedExisting`).

### CLI Wrapper (`scripts/import-zeta-plot.mjs`)

Exports `export class ZetaPlotCli` with:
- `static parseCliArgs(argv)`: validates positional `<exportPath>` (required unless `--help`/`-h`), flags `--with-history`, `--no-parse`, `--solo`, `--dry-run`, `--force`, `--help`/`-h`, and value flags `--model`, `--title`, `--player-name`, `--db`. Rejects duplicate flags, unknown flags, missing flag values, extra positional args, or missing `<exportPath>`.
- Direct-execution entrypoint calling `ZetaPlotImporter.run`, printing formatted JSON to stdout, and exiting 1 with `Import failed: <message>\n` on stderr on error.

### Task 3 Break-It Tests (`tests/zeta-plot-import.test.mjs`)
- CLI arg parser: missing path, unknown flag, duplicate flag, missing value for `--model`/`--title`/`--player-name`/`--db`, `-h`/`--help`, valid full flag combination.
- Preflight protection: duplicate title without `--force` fails **before** calling `client.complete` (0 LLM calls, DB untouched); missing API key fails **before** touching DB.
- `--dry-run`: never creates a missing SQLite file, never creates `-wal`/`-shm` or modifies mtime on an existing SQLite file, reads stored `models.director` read-only from existing DB, returns `builderPayload` + `warnings`.
- End-to-end plot-only (ensemble, structured with mocked client): creates campaign with default rules + scene styles, structured 22-field cards, lorebook entries, glossary, opening Turn 1 (`TurnMode.Narrator`, `sceneNumber: 1`, non-null `sceneStateBefore`/`sceneStateAfter`, exact speaker mapping), Scribe book synced with subjects + `filedFactIds` for appearance fields + `dirty: true` (`turnsImported: 1`), buffered `spend_log` linked to `campaignId`.
- End-to-end `--with-history` (ensemble, `--no-parse`): imports all text messages, maps `USER` + `position: 'RIGHT'` with empty `speakerName` to `SpeakerType.Player` (not `Narrator`!), maps walk-on speakers (`Gorv`, `Laura`) to `SpeakerType.Character` with `characterId: null`, sets all character IDs as `witnessIds`, warns about witness isolation, marks Scribe book `dirty: true`.
- End-to-end `--solo` (both structured and `--no-parse`): creates `solo` campaign with `openingEncounterNpcs`, no Scribe book created, no cast rows beyond player.
- `--force`: atomically replaces existing campaign with same title; without `--force` refuses duplicate title.
- Regression check: run `tests/zeta-plot-import.test.mjs`, `tests/seed.test.mjs`, `tests/solo-store.test.mjs`, `tests/store.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`, `tests/clock.test.mjs`, `tests/config.test.mjs`, `tests/openrouter.test.mjs`.
