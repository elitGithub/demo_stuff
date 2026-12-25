# Zeta Plot Importer CLI

Date: 2026-12-06
Scope: `universe/worlds`
Status: approved by the operator 2026-12-06

## Why

`scripts/seed-from-export.mjs` only imports full Zeta Scribe exports (`book.log` + `campaign.messages`). The 50 raw Zeta plot exports in `universe/seed-plots/` (`zeta-plot-*.json` and `zeta-plot-chat-*.json`) use format `zeta-scribe-plot` v1, which has no Scribe book. Today there is no way to spin up a Worlds campaign directly from a Zeta plot export to playtest Worlds' layered turn pipeline (Director, Narrator, CharacterBrain) against Zeta's premise, cast, and opening — either fresh from Turn 1 or continuing from Zeta's chat history.

## Operator Decisions (2026-12-06)

1. **Standalone CLI script only.** No web UI upload or new HTTP route during this testing phase (`scripts/import-zeta-plot.mjs`, following `scripts/seed-from-export.mjs`).
2. **Plot + opening by default; full history with `--with-history`.** Without `--with-history`, import the plot and `plot.opening[]` as Turn 1. With `--with-history`, import the entire `chat.messages[]` history (no slicing flags).
3. **Map into the Campaign Builder (`createCampaignFromWizard`) with LLM structuring ON by default.** Run an LLM structuring pass by default (skippable via `--no-parse`, model overridable via `--model <id>`) to fill structured builder fields (`premise`, `styleNotes`, opening `sceneState`, `glossary`, 22-field `CharacterCard` content, initial `lorebookEntries`) and explicitly flag anything it cannot understand or cleanly classify.
4. **Default to `ensemble`**, with an optional `--solo` flag for Solo campaigns.

## Input Format (`zeta-scribe-plot` v1)

Verified across all 50 `zeta-plot*.json` files in `universe/seed-plots/`:

- Top-level keys: `format` (`"zeta-scribe-plot"`), `version` (`1`), `exportedAt`, `plotId`, `roomId`, `roomTitle`, `introId`, `plot`, `profile`, `notes`, `chat`.
- `plot`: `{ id, name, shortDescription, longDescription, about, creatorComment, language, mode, hashtags, characters, chatProfiles, opening, lore, raw }`.
  - `characters[]`: `{ id, name, description }` (1 to 9 characters; descriptions up to ~2.7k chars, free-form or bulleted).
  - `chatProfiles[]`: optional array of `{ id, name, summary, description }` (present in 9 files; serves as fallback player profile when `profile` is null).
  - `opening[]`: array of `{ speaker, text }` intro bubbles (1 to 17 entries; non-empty in all 50 files).
  - `lore[]`: array of `{ name, text }` (<= 186 chars each; in Zeta exports these are only public store blurbs for community prompt packs, not world lore).
- `profile`: `{ source, name, description }` or `null` (29 files include a `[System Instruction: ...]` prompt hack inside `profile.description`; 3 files have `profile: null`).
- `notes`: string or `null` (present in 7 files; player/chat story notes).
- `chat`: `{ completeHistory, messageCount, messages }` or `null` (48 files have `chat`, 2 are plot-only with `chat: null`).
  - `messages[]`: `{ id, roomId, sender: { id, type: "USER" | "BOT" | "SYSTEM" }, contents: [{ type: "TEXT" | "IMAGE", speakerName?, position?, text? }], isIntro, messageTime, ... }`.
- Placeholders: 26 of 50 files contain `{{user}}` or `{user}` in descriptions, premise, or opening text.

## Architecture

### New Modules

All importer logic lives under `src/import/` with one class per file, plus a thin CLI entry point under `scripts/`:

1. `src/import/ZetaPlotReader.mjs` — Pure file validation, JSON parsing, placeholder resolution, and deterministic normalization. No network or SQLite access.
2. `src/import/ZetaPlotStructurer.mjs` — LLM structuring pass that turns the normalized Zeta plot into structured builder fields (`premise`, `styleNotes`, opening `sceneState`, `glossary`, 22-field `CharacterCard` content, cast `lorebookEntries`, or solo `openingEncounterNpcs`) and collects explicit `warnings` for unmapped, ambiguous, or dropped content.
3. `src/import/ZetaPlotImporter.mjs` — Orchestrates reading, deterministic baseline mapping, optional LLM structuring, and atomic SQLite persistence via `SqliteStore.createCampaignFromWizard` + `SqliteStore.importTurns` + Scribe book subject/appearance sync.
4. `scripts/import-zeta-plot.mjs` — CLI wrapper (`parseCliArgs`, `--help`, stdout JSON output, stderr error reporting).

### CLI Interface (`scripts/import-zeta-plot.mjs`)

```sh
node scripts/import-zeta-plot.mjs <exportPath> [options]
```

Flags (each may appear at most once; unknown or duplicate flags exit 1):

- `<exportPath>` (required positional): path to a `zeta-scribe-plot` v1 JSON file. Must resolve via `fs.realpathSync` inside `/var/www` (same containment check as `ZetaSeeder.resolveSafeExportPath`).
- `--with-history`: import all `chat.messages[]` as turns instead of `plot.opening[]`. Fails with a clear error if `chat` is null or `chat.messages` has no importable text messages.
- `--no-parse`: skip the LLM structuring pass and use pure deterministic mapping (no OpenRouter call, offline).
- `--model <id>`: OpenRouter model ID for the structuring pass (overrides stored Director model).
- `--solo`: create a `solo` campaign instead of `ensemble`.
- `--title <name>`: override campaign title (default `plot.name`, trimmed and clamped to 120 chars).
- `--player-name <name>`: override or supply the player character's name when `profile` and `plot.chatProfiles` are absent or use `{{user}}`.
- `--db <sqlitePath>`: target SQLite path (default `WorldsConfig.load().dbPath`).
- `--force`: replace an existing campaign with the same title inside the same transaction.
- `--dry-run`: run reading and structuring (unless `--no-parse`) and print the mapped builder payload, turn counts, and `warnings` as JSON without writing SQLite.
- `--help`, `-h`: print usage and exit 0.

## Deterministic Baseline (`ZetaPlotReader`)

Before any LLM call, `ZetaPlotReader.parse(rawJsonText, options)` validates and normalizes the export:

1. **Envelope validation:** Reject non-object JSON, `format !== 'zeta-scribe-plot'`, `version !== 1`, missing `plot` object, missing/empty `plot.name`, or non-array `plot.characters`.
2. **Player resolution:**
   - Primary source: `parsed.profile` (when object with non-empty `name` or `description`).
   - Fallback when `profile` is null: first entry of `plot.chatProfiles[]` whose `name` or `description` is non-empty.
   - Strip `[System Instruction: ...]` blocks (case-insensitive, balanced or to closing `]`) from the player description first; record a warning naming each stripped block so the operator knows it was removed.
   - If `--player-name` is supplied, it overrides the player name (and creates a minimal player record if neither `profile` nor `chatProfiles` existed).
   - If `profile.name` / `chatProfiles[0].name` is itself `{{user}}` or `{user}` (or blank) and no `--player-name` was given, omit `player` (`player: null`) because Worlds requires a non-empty character name; if a non-empty player description remained after stripping `[System Instruction: ...]`, emit a warning explaining that the player profile was skipped and to pass `--player-name <name>` to include it.
   - Clamp any resolved player name to `ScribeAnswer.Settings.MaxLabel` (60 chars), trimming trailing high surrogates, and ensure `ScribeText.normaliseName(name) !== ScribeAnswer.Settings.NarratorName` (disambiguating with `-player` within 60 chars and warning if needed).
3. **Placeholder substitution:**
   - If a resolved player name exists, replace `{{user}}` and `{user}` (case-insensitive) with the player name across `title`, `shortDescription`, `longDescription`, `about`, `notes`, character names/descriptions, player description, `opening[]`, and `chat.messages[]`.
   - If no player name exists and `{{user}}` or `{user}` appears anywhere in the plot, leave it as-is and emit a warning suggesting `--player-name`.
4. **Premise assembly (deterministic baseline):**
   - Join non-empty parts of `plot.shortDescription`, `plot.longDescription`, `plot.about`, and (if present) `Story notes:\n<notes>` separated by blank lines.
   - If `plot.creatorComment` is non-empty, note it in `warnings` (not injected into premise since creator comments are out-of-character notes).
5. **Lore packs (`plot.lore[]`):**
   - Do not import `plot.lore[]` as Worlds glossary entries (they are Zeta store blurbs of prompt packs, not world canon). Emit one warning listing the skipped lore pack names whenever `plot.lore.length > 0`.
6. **Cast normalization:**
   - Each `plot.characters[]` becomes a character draft with unique slug (same slug algorithm as `ZetaSeeder`, deduplicated across both `player` and cast), `name`, `description`, `tier: CharacterTier.Main`, `present: true`, rotating `AvatarToken`.
   - Enforce `ScribeAnswer.Settings.MaxLabel` (60 chars) on every character name (after `{{user}}` substitution and any disambiguation suffix).
   - Guard against reserved Narrator identity using `ScribeText.normaliseName(name) === ScribeAnswer.Settings.NarratorName` or `slug === 'narrator'`, appending a disambiguating suffix within 60 chars and emitting a warning so `SqliteStore.createCharacter` never rejects it.
   - Deduplicate colliding character names (case-insensitively across `player` and cast) with a numeric suffix within 60 chars and a warning so `assertUniqueCharacterName` and slug uniqueness never throw.
7. **Opening & history normalization:**
   - **Plot-only (default):** Validate `plot.opening` is an array; convert non-empty `{ speaker, text }` items into beats of a single opening assistant turn (`seq: 1`, `role: 'assistant'`, `mode: 'narrator'`). Consecutive items with identical `speaker` stay separate beats or merge only if empty-filtered; each beat preserves `speaker` verbatim for speaker resolution after character creation. If `plot.opening` has zero non-empty entries, import zero turns and emit a warning.
   - **With history (`--with-history`):** Require `parsed.chat` to be an object with non-empty `messages`. Emit a warning if `parsed.chat.completeHistory !== true` (do not block — operator may still want to inspect partial chat exports). Convert each message with at least one non-empty `TEXT` content entry into a turn (skipping `IMAGE`-only `SYSTEM` messages; merging consecutive `TEXT` content entries with the same `position` + `speakerName` within a single message, matching `ZetaSeeder`). Preserve `USER` -> `TurnRole.User` and `BOT`/`SYSTEM` -> `TurnRole.Assistant`, plus ISO `messageTime` when valid. Fail if zero turns remain after filtering.

## LLM Structuring Pass (`ZetaPlotStructurer`)

Runs by default unless `--no-parse` is passed.

### Preflight, Model, and Client Resolution

- **Preflight before any LLM call:** Run `ZetaPlotReader.parse`, verify the OpenRouter API key (`WorldsConfig.resolveApiKey(config).key`, failing loudly if missing), and when not `--dry-run` and not `--force`, check if the target SQLite file already exists and already has a campaign with the same `title` using `new DatabaseSync(dbPath, { readOnly: true })` (never opening `SqliteStore` read-write before LLM calls). This prevents burning tokens or mutating SQLite on a run that would fail duplicate-title validation.
- **Model precedence:** `--model` flag -> `settings.models.director` read via `new DatabaseSync(dbPath, { readOnly: true })` (when DB file exists and table/row is present and non-empty) -> `recommended-models.json` `director` default (`nousresearch/hermes-4-405b`). `--dry-run` never opens `SqliteStore` read-write and never creates or modifies SQLite or `-wal`/`-shm` files.
- **Client & spend buffering:** Construct `OpenRouterClient` with `WorldsConfig` (`replyLog` and `logRequests` honored), `stage: SpendStage.Director`, and `maxTokens` from stored `replyReserve` (read-only lookup, default `3000`). Buffer `onSpend` records in memory during structuring and persist them via `store.recordSpend({ ...spendDto, campaignId })` inside the final SQLite transaction (omitted on `--dry-run` and never written if structuring or persistence fails).

### Structuring Calls

All calls use strict XML-style tags parsed via `TagReader` (matching `CampaignGeneratorService`). Every prompt instructs the model to use **double quotes** on all tag attributes (`TagReader` ignores single-quoted attributes):

1. **Call 1 — Plot, Scene, and World Glossary:**
   - Input: `title`, `shortDescription`, `longDescription`, `about`, `notes`, cast roster (`slug: name`), player summary (if any), and opening beats preview.
   - Prompt asks the model to:
     - Cleanly structure `<premise>` (world premise, hook, and active story notes — no invented facts, no dropped facts).
     - Extract `<style_notes>` (tone, genre, pacing notes if stated or clearly implied; blank if none).
     - Infer opening `<scene location="..." time="..." type="public|private" present="slug1, slug2"/>` using valid `TimeOfDay` labels (`Dawn`, `Morning`, `Noon`, `Afternoon`, `Evening`, `Dusk`, `Night`, `Midnight`) and cast slugs actually present in the opening scene.
     - Extract `<glossary_entry term="..." aliases="..." always="yes|no">definition</glossary_entry>` for distinct world-building concepts, factions, locations, magic systems, or terms found in the premise/notes.
     - Emit `<flag>...</flag>` for any premise/note passage that is contradictory, meta-instructional, incomplete, or cannot be mapped cleanly to builder fields.
   - Validation & fallback:
     - If `<premise>` is empty or missing, keep the deterministic baseline premise and add a warning.
     - Normalize `time` via `TimeOfDay.fromName` (accepting `TimeOfDay.Order` labels: `Dawn`, `Morning`, `Noon`, `Afternoon`, `Evening`, `Dusk`, `Night`, `Midnight`); invalid time falls back to `Morning` with a warning.
     - Invalid `type` falls back to `public`; if `present` includes `player.slug`, accept and ignore it silently (player is always present); unknown non-player slugs are dropped with a warning; if no cast slug remains in `present`, default to all cast present.
     - Sanitize every glossary entry (`term`, each alias, and `definition`) via `.toWellFormed()` and stripping `/[\p{Cc}<>]/gu`; validate against `SqliteStore` limits (`term` <= 120 chars, each alias <= 120 chars, <= 20 aliases, `definition` <= 1000 chars, case-insensitive deduplication); drop invalid entries with a warning.
     - Every `<flag>` body is added to `warnings`.

2. **Call 2..N — Character Card Structuring (one call per character + one for player only when `player !== null` and post-strip `player.description` is non-empty):**
   - **Ensemble cast (and player in both modes):**
     - Input: character name, raw Zeta `description`, and campaign premise context.
     - Prompt asks the model to extract ONLY facts present in the source text into XML tags mapped explicitly to the 22 `CharacterCard` content properties (21 `TextFields` + `speechExamples`, never `filedFactIds`):
       - `<age>` -> `age`, `<hair>` -> `hair`, `<eyes>` -> `eyes`, `<height>` -> `height`, `<body_build>` -> `body`, `<face>` -> `face`, `<features>` -> `features`, `<personality_summary>` -> `personalitySummary`, `<traits>` -> `traits`, `<habits>` -> `habits`, `<behavior>` -> `behavior`, `<likes>` -> `likes`, `<dislikes>` -> `dislikes`, `<sexuality_orientation>` -> `sexualityOrientation`, `<sexuality_kinks>` -> `sexualityKinks`, `<sexuality_likes>` -> `sexualityLikes`, `<sexuality_dislikes>` -> `sexualityDislikes`, `<speaking_style>` -> `speakingStyle`, `<speaking_quirks>` -> `speakingQuirks`, `<speech_example>` (repeatable, up to 5) -> `speechExamples[]`, `<scenario>` -> `scenario`, `<character_note>` -> `characterNote`.
     - Also accepts optional `<alias>` tags, plus (for non-player ensemble cast only) `<lorebook kind="..." about="...">text</lorebook>` using `CardEntryRules.Settings.RoundKinds` (excludes `'direction'`), plus `<unmapped>...</unmapped>`, plus `<flag>...</flag>`.
     - Strict preservation:
       - Check whether all 21 text fields and `speechExamples` are empty **before** appending `<unmapped>`. If all are empty, fall back to placing the full raw Zeta `description` in `card.personalitySummary` and add a warning.
       - Otherwise, append any non-empty `<unmapped>` text to `card.characterNote` and log it in `warnings` so nothing is lost.
       - Validate `<lorebook>` entries against `CardEntryRules.Settings.RoundKinds` and `CardEntryRules` (`checkText`: single-line 1-500 chars without `<`/`>`; normalize `about` strictly to `null` for any non-`relationship` kind; validate `about` for `relationship`; enforce single `status` and single `relationship` per person using `CardEntryRules.findLinked` + `CardEntryRules.samePerson` across `player` + cast); drop invalid or duplicate-slot entries with a warning.
   - **Solo mode (`--solo`) cast:**
     - Non-player `plot.characters[]` map to `openingEncounterNpcs` instead of `cast` (since Solo campaigns are Narrator-led with `encounter_npcs`, not `CharacterBrain` cast).
     - Each character call extracts `<npc_add handle="..." name="..." species="..." gender="..." age="..." role="..." demeanor="..." status="...">appearance</npc_add>` + `<flag>...</flag>`.
     - Sanitize every NPC field with `.toWellFormed()` and stripping `/[\p{Cc}<>]/gu`, clamp to `SqliteStore` NPC limits (`handle` <= 48, `name` <= 80, `species`/`gender`/`age`/`role`/`demeanor` <= 120, `appearance` <= 600, `status` <= 300), and ensure at least one of `name`, `species`, or `appearance` is non-empty. Falls back deterministically (`handle` from slug, sanitized `name`, sanitized & clamped `description` in `appearance`) with a warning if parsing fails or text is truncated.
     - In `--no-parse --solo`, `plot.characters[]` map deterministically using the same sanitization and clamping rules (warning if truncated).

## Persistence (`ZetaPlotImporter`)

All writes happen inside a single `store.runTransaction(...)`:

1. **Duplicate title check:** Paginate `store.listCampaigns` matching `title`. If found and `--force` is false, throw an error telling the operator to pass `--force` or `--title`. If `--force` is true, call `store.deleteCampaign(existing.id)`.
2. **Create campaign via builder:** Build the `createCampaignFromWizard` payload:
   - `campaignType`: `solo` or `ensemble`
   - `title`, `premise`, `styleNotes`
   - `sceneState`: `{ sceneNumber: 1, day: 1, timeLabel, location, sceneType, presentIds: [], remoteIds: [], activeWalkOns: [], offscreenNotes: {} }` (`presentIds` stays empty here because `createCampaignFromWizard` populates `presentIds` from `player` and `cast[].present`)
   - `player`: structured player draft (or omitted if null)
   - `cast`: structured cast drafts with `card`, `present`, `lorebookEntries` (empty array in `--solo`)
   - `glossary`: structured glossary entries
   - `openingEncounterNpcs`: structured NPCs in `--solo` (omitted in `ensemble`)
   - `openingTurns`: omitted here so both opening and full-history turns share one unified, lossless `store.importTurns` path.
3. **Insert turns via `store.importTurns`:**
   - Build lookup maps for created `player` and `cast` (by normalized name, alias, and slug).
   - Map each beat's speaker in strict precedence order:
     1. `position === 'NARRATOR'` or normalized speaker === `'narrator'` -> `SpeakerType.Narrator` (`characterId: null`, `speakerName: 'Narrator'`).
     2. User turn with `position === 'RIGHT'` (or matching player) when `player` exists -> `SpeakerType.Player` (`characterId: player.id`, `speakerName: player.name`). (Checked before empty-speaker fallback because Zeta `USER` bubbles with `position: 'RIGHT'` may omit `speakerName`.)
     3. Empty speaker -> `SpeakerType.Narrator` (`characterId: null`, `speakerName: 'Narrator'`).
     4. Matching cast member -> `SpeakerType.Character` (`characterId: matched.id`, `speakerName: matched.name`).
     5. Unmatched named speaker (e.g. walk-ons like `Gorv` or `Laura` in chat history, or opening NPCs in `--solo`):
        - In assistant turns: `SpeakerType.Character`, `characterId: null`, `speakerName: beat.speakerName` (matches `OpeningTurnParser`).
        - In user turns without a player record: `SpeakerType.Player`, `characterId: null`, `speakerName: beat.speakerName`.
   - Every imported turn sets all required `SqliteStore.importTurns` fields: `role`, `mode` (`TurnMode.Narrator` for plot-only opening, `TurnMode.Normal` for chat history), `rawText` (beat texts joined by `\n\n`), `sceneNumber: 1`, `witnessIds`, `sceneStateBefore: created.campaign.sceneState`, `sceneStateAfter: created.campaign.sceneState`, `createdAt`, and `beats` (each beat carrying `witnessIds`). (Note: in `--solo`, `importTurns` leaves `encounter_npcs_before_json` null, matching existing `SqliteStore.importTurns`.)
   - Witness IDs:
     - Plot-only opening: `created.campaign.sceneState.presentIds` (plus any matched speaker's `characterId`).
     - With history: all non-archived character IDs (player + cast) on both `turn.witnessIds` and `beat.witnessIds` so `HistoryWindow` includes the imported history for every cast member; emit a warning noting that imported Zeta chat history has no per-scene witness isolation until Scribe/new scenes run.
   - Call `store.importTurns(campaign.id, turnPayloads)`.
4. **Ensemble Scribe book sync (ordered for `ScribeService.fileCardAppearance`):**
   - For `ensemble` campaigns, initialize `log = ScribeLogCore.create()` and `state = ScribeReplay.run(log, [])`, run `ScribeLogCore.syncCharacterSubject` for each created character (updating `state` and persisting `scribeSubjectId` via `store.updateCharacter`).
   - Persist `store.saveScribeBook(campaign.id, { bookJson: JSON.stringify(log), lastTurnSeq: 0, dirty: turnsImported > 0 })` **before** filing card appearances so `ScribeService.loadState` finds the synced subjects and `dirty` is preserved even when no character has appearance fields.
   - Instantiate `new ScribeService({ store })` and, for every character whose card has non-empty appearance fields (`CardFiling.changedFields(CharacterCard.empty(), character.card).length > 0`), call `scribeService.fileCardAppearance(...)` and `store.setCardFiledFactIds(...)`.
5. **Persist buffered spend records:** Write any buffered structuring `spend_log` records via `store.recordSpend({ ...spendDto, campaignId: created.campaign.id })`.
6. **Return summary:**
   - `{ exportPath, title, campaignType, player, castCount, openingNpcCount, glossaryCount, lorebookEntryCount, turnsImported, withHistory, parsedWithLlm, model, warnings, dryRun, ... }` (plus `builderPayload` when `dryRun` is true, and `dbPath`, `campaignId`, `replacedExisting` when written).

## What Is Not Changed

- No changes to `SqliteStore` schema, `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`, `Router`, or frontend files.
- `scripts/seed-from-export.mjs` stays untouched.

## Verification & Edge Cases to Test

Tests live in `tests/zeta-plot-import.test.mjs`, running on isolated in-memory / temporary SQLite databases and mocked OpenRouter clients (never touching `local/worlds.sqlite` or making live API calls):

1. **Reader validation & normalization:** rejects missing file, symlink outside `/var/www`, non-`zeta-scribe-plot` JSON, wrong version, `--with-history` on plot-only export (`chat: null`), duplicate/unknown CLI flags.
2. **Player & placeholder handling:** `profile` primary, `chatProfiles[0]` fallback, `--player-name` override, `[System Instruction: ...]` stripping with warning, `{{user}}`/`{user}` replacement across all fields, warning when placeholders remain with no player.
3. **Lore pack skipping:** skips `plot.lore[]` and reports their names in `warnings`.
4. **Structurer tag parsing & fallbacks:** valid plot/scene/glossary + 23-field card + lorebook parsing; `<unmapped>` preserved in `characterNote` and flagged; `<flag>` propagated to `warnings`; empty/malformed LLM reply falls back to raw text with warning without losing data; invalid glossary/lorebook/time values dropped or defaulted with warnings; solo mode produces `openingEncounterNpcs`.
5. **End-to-end DB import (plot-only & `--with-history`, ensemble & `--solo`):**
   - Verifies `createCampaignFromWizard` creates campaign rules, scene styles, cast, cards, lorebook entries, glossary, and `sceneState`.
   - Verifies Scribe book subject sync and appearance filing (`filedFactIds`) for ensemble campaigns.
   - Verifies plot-only imports Turn 1 from `plot.opening[]` with exact speaker mapping (including `@Traveler:` / walk-on speakers).
   - Verifies `--with-history` imports all `chat.messages[]`, skips `IMAGE`-only entries, merges consecutive same-speaker `TEXT` chunks, marks Scribe book dirty, and leaves Turn 1..N readable by `SqliteStore.listTurns`.
   - Verifies `--force` replaces existing campaign atomically and missing `--force` refuses duplicate title.
   - Verifies `--dry-run` never creates or modifies SQLite.
6. **Real export smoke test (read-only `--no-parse --dry-run`):** parses actual sample structures matching `The Unchained Princess` and `I want {user} as my reward` (fixture-based in unit tests so tests have no external data dependency).
