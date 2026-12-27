# Story Reminder Assistant ("Remind me") — Design Specification

Date: 2026-12-26
Scope: `universe/worlds` (2-step Muse-powered lore/story reminder assistant, beat & text-selection quote triggers, floating desktop / full-screen mobile Q&A panel, on-demand secrets elaboration, clickable `#turn` citations)
Status: Implemented (2026-12-27; Tasks 1–2 committed in `fc08a3f`/`311f599`; Task 3 commit-ready after `Gemini Carbon (High)` scoped re-review `0H/0M/0L/0N`)

---

## 1. Intent

In long-running Ensemble and Solo campaigns (often hundreds of turns deep, e.g. *Echoes of Eldoria* or *Finally Unsealed*), a beat frequently references an earlier artifact, character, threat, or event without naming it outright (for example: *"A stone like that holds the world's ribs together, Frost... To men like Dorn, that's more than an empire's weight in gold—and to a thief in the dark, a woman's breath is cheaper than a broken axle."*).

The operator wants an out-of-character AI glossary/reminder assistant where they can point at any paragraph or highlight any phrase, ask *"The fuck's this"* (or ask free-form like *"Who is Dorn?"*), and get a grounded explanation pulled from the campaign's lore, book, world state, characters, and past turns — spoiler-free by default, with an explicit **`Elaborate with secrets`** action when they want hidden GM canon too.

---

## 2. Locked Brainstorm Decisions (2026-12-26)

| Fork | Decision |
|---|---|
| Fork 1: Trigger & Surface | **Option A:** Dedicated flow separate from `Talk it over` — triggered from (1) a compact `Ask` button on every beat/turn card, (2) a selection bar when highlighting text in `#chat-view`, or (3) a `Remind me` button in the composer tools row for free-form lookup or reopening the thread. |
| Fork 2: Spoiler Boundary & Panel Shape | **Option A + Operator Mobile/Button Ruling:** Floating panel on desktop (`>= 640px`), full-screen overlay covering the screen on mobile (`< 640px`). Always answers **spoiler-free first** (player-known canon only), with an explicit **`Elaborate with secrets`** button on spoiler-free answers to expand with hidden GM canon on demand. |
| Fork 3: Retrieval Depth & Citations | **Option B:** 2-step lookup in both Ensemble and Solo — Step 1 reads the quote, local ±2 turns, question, and a compact visibility-filtered campaign index to pick entities and transcript search terms; Step 2 fetches full records + scored matching older turns and writes the grounded answer with clickable `#turn` citations. |
| Fork 4: Model Slot | **Option A:** Reuse the existing `muse` model slot (plus its sampling, `logicFallback` refusal routing, `SpendStage.Muse`, and non-blocking availability check). |
| Fork 5: Lifecycle & Persistence | **Option A + Operator Refresh Ruling:** Ephemeral in-memory state (zero DB tables, zero schema change), **kept across closing/reopening the floating panel until the page is refreshed** (or explicitly cleared with `Clear`). Scoped per campaign in memory so switching campaigns never bleeds reminders across campaigns. |

Inherited rulings preserved verbatim:
- **OOC isolation (`RP #18` Q4, `2026-12-26-muse-talk-design.md`):** OOC assistant calls never touch story turns, Director, Narrator, Cast, Scribe, World State, or the Book; a missing or dead `muse` model never blocks story turns; user-facing errors do not expose internal jargon ("Muse").
- **Epistemic model (`worlds/AGENTS.md`, `RP #31`, `RP #32`, `RP #34`, `RP #36`, `RP #41`):** Player-side visibility follows Worlds' existing `knowledgeDomains` + `knownBy` rules (`GlossaryMatcher`), 4-tier Scribe fact visibility (`ScribeKnowledge.knows`), `StorySlice` thread/alias/migrated-fact visibility, `WorldStateSlice` per-row + per-facet (`RF#`) + per-milestone (`RM#`) `public`/owner/`knowers` rules, and `WitnessFilter` / `PlayerMessageReader` per-beat witness checks.
- **Play screen & Screen Laws (`2026-12-26-play-screen-layout-and-scroll-design.md`, root `AGENTS.md`):** Phone-first `< 640px` resting chrome budget (`~215px`) untouched, immediate loading states on every round-trip, zero inline `style=` / `.style`, zero raw colors outside `:root` / `:root[data-theme="light"]`, zero `innerHTML`, zero emojis, `min-height: 44px` touch targets on `pointer: coarse`, `:focus-visible`, `prefers-reduced-motion`, 1 top-level `export` per `.mjs` file, strict `TypeError` on unknown/symbol option keys, zero single-caller private helpers.

---

## 3. Non-Goals & Anti-Goals

Non-goals:
- No change to `Suggest my reply`, `Suggest event`, or `Talk it over` prompts, payloads, or behavior.
- No database tables, no schema version bump, no R2 sync changes, no new Settings model slot.
- No writing to Glossary, Scribe Book, Character Cards, or World State from the Reminder panel.
- No vector/embedding database or external search service; retrieval uses SQLite + in-process deterministic indexing and scoring.

Anti-goals:
- Any reminder question or answer entering story turns, Scribe, Pedant, Brain Rounds, Director, Narrator, or Cast prompts.
- Any secret canon (`secretPremise`, glossary `secretNotes`, inaccessible `deepNotes`, hidden Scribe facts, unwitnessed fact-endings/thread-closings, hidden items/pacts/relationships/facets/milestones, non-player Cast private sheets (`scenario`/`characterNote`/psychology) or unintroduced Cast/NPCs, `card.hiddenFeatures` not known by player, other characters' `card_entries`/`brain_summaries`, `campaign_hooks`, encounter NPC `wants`/`limit`, unwitnessed turns or Ensemble empty-`witnessIds` cut-away scenes, or `mindPacket.thoughts`) leaking into a spoiler-free (`includeSecrets: false`) Step 1 index, Step 2 evidence, or returned `citations`.
- Showing a "secrets exist" hint on spoiler-free answers (meta-spoiler): `Elaborate with secrets` is always offered on spoiler-free answers without inspecting secret data ahead of time.
- Any `.style` property assignment in `public/` (including for text-selection affordances).

---

## 4. Producer -> Consumer -> Persistence -> UI -> Verification Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `SqliteStore` read-only transcript helpers (`getTurnContextWindow`, `listTranscriptTurns`) | `src/store/SqliteStore.mjs` (SQLite `turns` + `beats` reads using real schema columns `character_id`, `mind_packet_json`, `scene_line`, and `scene_state_before_json` for `User` turns) | `StoryReminderContext` | Read-only; zero schema change | None | `tests/story-reminder.test.mjs`, `tests/store.test.mjs` |
| Epistemic catalog, retrieval & transcript scoring | `src/scribe/StoryReminderContext.mjs` | `StoryReminderService` | None | None | `tests/story-reminder.test.mjs` (Solo + Ensemble, spoiler-free zero-leak across all sources + secrets-mode parity) |
| 2-step Muse orchestration & input validation | `src/scribe/StoryReminderService.mjs` (`ask`, `assertRemindInput`, `parseLookupPlan`, `parseAnswer`, `extractCitations`) | `Router` (`POST /api/campaigns/:id/muse/remind`) | Spend in `spend_log` (`SpendStage.Muse`); reply logs in JSONL | None | `tests/story-reminder.test.mjs` |
| `ReplyLogAction` enum (`MuseRemindPlan`, `MuseRemindPlanRepair`, `MuseRemindAnswer`, `MuseRemindAnswerRepair`) | `src/openrouter/ReplyLogAction.mjs` | `OpenRouterClient` / `ReplyLogReader` / `tests/reply-log.test.mjs` (`ExpectedActionCount`: `47 -> 51`) | Reply-log JSONL only | None | `tests/reply-log.test.mjs`, `tests/story-reminder.test.mjs` |
| HTTP route `POST /api/campaigns/:id/muse/remind` + `isLlmRoute` + `server.mjs` wiring | `src/http/Router.mjs`, `src/server.mjs` | `WorldsApi.museRemind` (`public/api.mjs`) | None | `StoryReminderPanel` via `WorldsApp` | `tests/http.test.mjs` (method `405`, unknown keys `400`, `Llm` rate bucket `429`, dead `muse` `409`, flashback allowed, Solo & Ensemble `200`, `503` when service absent) |
| `WorldsApi.museRemind` client method | `public/api.mjs` | `WorldsApp` -> `StoryReminderPanel` | None | Floating panel | `tests/ui.test.mjs` |
| Beat card `Ask` button & `#chat-view` text-selection `.chat-selection-bar` | `public/components/ChatView.mjs` + `public/index.html` + `public/styles.css` | `WorldsApp` (`onAskReminder`) -> `StoryReminderPanel.openWithQuote(...)` | None | Play transcript (Solo & Ensemble) & `.chat-stage` | `tests/ui.test.mjs` + browser verification |
| Composer `Remind me` trigger button | `public/components/ComposerBar.mjs` | `WorldsApp` (`onOpenReminder`) -> `StoryReminderPanel.open()` | None | `#composer-meta-row` (inside `Tools` on `< 640px`, inline on `>= 640px`) | `tests/ui.test.mjs` + browser verification |
| Floating desktop / full-screen mobile `StoryReminderPanel` (in-memory per-campaign state, `Explain this`, `Elaborate with secrets`, clickable `#turn` citations, `Clear`, `Close`) | `public/components/StoryReminderPanel.mjs` + `public/index.html` + `public/styles.css` | `WorldsApp` (callbacks `onAsk`, `onJumpToTurn`, `onOpenChange`; `Escape` layering with `InspectorDrawer` & mobile menu; view-switch close; `#refreshHealth` spend sync; turn edit/delete/regen quote cleanup) | Browser RAM (`Map<campaignId, state>`) only; cleared on page refresh or `Clear` | Floating dialog (`z-index: 45`) on `>= 640px`, full-screen overlay on `< 640px` | `tests/ui.test.mjs` (including `relativePaths` manifest + `FakeDomConstants.ShellMainElements`), sibling UI suites (`flashback-ui`, `beat-regenerate-ui`, `library-ui`, `builder-ui`), plus desktop (`1440x900`) & phone (`360x800`) scratch-DB browser verification |

---

## 5. Backend Design

### 5.1 Read-Only Store Helpers (`src/store/SqliteStore.mjs`)

Zero schema changes. Add two focused read-only helpers to `SqliteStore` matching the real `turns` (`schema.sql:112-129`) and `beats` (`schema.sql:131-143`) columns and `#loadBeatsForTurnIds` (`SqliteStore.mjs:10500-10511`) property names:

- Shared private beat hydration helper reads `id, turn_id, seq, speaker_type, character_id, speaker_name, text, witness_ids_json, mind_packet_json, scene_line` from `beats` ordered `seq ASC` (chunked in batches of `400` turn IDs for SQLite parameter limits), mapping each row to a frozen object:
  `{ id, seq, speakerType, characterId, speakerName, text, witnessIds, thoughts: mindPacket?.thoughts ?? null, sceneLine: row.scene_line === 1 }`.
- Shared private turn hydration reads `id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json` from `turns`, parsing `sceneStateBefore` **only** when `row.role === TurnRole.User` (required for `PlayerMessageReader.isAwayStoredBeat(turn, beat)` to detect away `@Cast:` beats accurately) while still skipping `scene_state_after_json`, `encounter_npcs_before_json`, `hooks_before_json`, `world_state_before_json`, `director_plan_json`, and `scene_images`.

1. **`getTurnContextWindow(campaignId, turnId, radius = 2)`**
   - Validates `campaignId` (non-empty string), `turnId` (non-empty string), `radius` (non-negative integer `0..10`; `TypeError` / `RangeError` on invalid input).
   - Looks up target turn `(id, seq, flashback_id)` in `turns` for `campaign_id`. Returns `null` if not found.
   - Fetches up to `radius` turns immediately before and `radius` turns immediately after `target.seq` in the same campaign with matching `flashback_id` (`flashback_id IS NULL` for present-day turns, or `flashback_id = ?` for flashback turns), ordered `seq ASC`, hydrated with their ordered `beats`.
   - Returns `Readonly<{ targetTurn: object, turns: ReadonlyArray<object> }>`.

2. **`listTranscriptTurns(campaignId)`**
   - Validates `campaignId` (non-empty string).
   - Returns `ReadonlyArray<object>` of frozen turn records ordered `seq ASC`, hydrated via the shared beat/turn helpers above.

### 5.2 Epistemic Visibility & Retrieval Engine (`src/scribe/StoryReminderContext.mjs`)

Pure deterministic module responsible for visibility filtering, Step 1 index building, Step 2 evidence assembly, transcript scoring, and citation verification.

#### 5.2.1 Visibility Matrix (`includeSecrets: false` vs `includeSecrets: true`)

For a campaign, resolve:
- `isEnsemble`: `CampaignTypeProfile.for(campaign.campaignType).runsScribe === true`.
- `allCharacters`: all characters via `scribeService.listAllCharacters(campaignId)` (or paginated `store.listCharacters` fallback).
- `playerCharacter`: non-archived character matching `campaign.playerCharacterId` (or `null` if absent).
- `playerDomains`: normalized lowercase `Set<string>` from `playerCharacter?.knowledgeDomains ?? []`.
- `scribeState`: for Ensemble, `const { state } = scribeService.loadState(campaignId)` (which already populates `state.subjectDomains`); for Solo, `null`.
- `playerSubjectId`: for Ensemble when `playerCharacter !== null`, resolve surviving subject ID from `playerCharacter.scribeSubjectId` via `ScribeKnowledge.survivor(state, playerCharacter.scribeSubjectId)`, falling back when `scribeSubjectId === null` to a unique normalized character-subject name match (mirroring `ScribeKnowledge.buildSubjectDomains`).
- `playerKnowerRefs`: set of `(knowerKind, knowerRef)` pairs matching the player for `WorldStateStore`: `{ kind: EntityRefKind.Character, ref: playerCharacter.id }` plus (when `playerSubjectId !== null`) `{ kind: EntityRefKind.Subject, ref: playerSubjectId }`.

Helper predicates:
- **`isBeatVisible(turn, beat, { includeSecrets, isEnsemble, playerCharacter })`:**
  - When `includeSecrets === true`: `true`.
  - Skip `PlayerMessageReader.isAwayStoredBeat(turn, beat)` (returns `false`).
  - When `playerCharacter === null`: `true`.
  - When `isEnsemble`: require `Array.isArray(beat.witnessIds) && beat.witnessIds.includes(playerCharacter.id)` (strict match to `WitnessFilter.selectWitnessedBeats` — prevents Ensemble cut-away villain scenes with `witnessIds: []` from leaking!).
  - When Solo (`!isEnsemble`): allow when `!Array.isArray(beat.witnessIds) || beat.witnessIds.length === 0 || beat.witnessIds.includes(playerCharacter.id)`.
- **`isTurnPositionVisible(citeOrPosition)`** (for Scribe `fact.ended` and `thread.closed` in `includeSecrets: false`):
  - If `cite` resolves to a turn in `turnsById`: visible iff at least one beat (or fallback `rawText`) on that turn passes `isBeatVisible`.
  - Else fallback to `ScribeKnowledge.covering(state, position)`: visible iff no covering `closed` scene excludes `playerSubjectId` (same rule as `StorySlice.mjs:995-1009`).

| Source | `includeSecrets: false` (Default) | `includeSecrets: true` (`Elaborate with secrets`) |
|---|---|---|
| **Campaign** | `title`, `premise`, `styleNotes` (never `secretPremise`) | + `secretPremise` (tagged `GM Secret Premise:`) |
| **Glossary** (`store.listAllGlossaryEntries(campaignId)`) | Entry visible iff `definition.trim().length > 0` OR (`deepNotes.trim().length > 0` AND player qualifies via `entry.knownBy.includes(playerCharacter?.id)` OR `entry.knowledgeDomains` intersects `playerDomains`). Render only visible `definition` + qualified `deepNotes`. **Never** `secretNotes`. Secret-only entries are omitted from the Step 1 catalog too. | All entries with any non-empty `definition`, `deepNotes`, or `secretNotes`. Render `definition`, `deepNotes`, and `secretNotes` (tagged `GM Secret:`). |
| **Scribe Book** (Ensemble only: `const { state } = scribeService.loadState(campaignId)`) | Include `ScribeReplay.Status.InForce`, `Replaced`, `Ended`, and `Expired` facts (exclude `Removed`, `Reported`, and `Disputed`; exclude `fact.ended?.reason === ScribeReplay.Settings.MigratedRetireReason`; suppress legacy `belonging`/`relation` when `campaign.worldStateMigratedAt !== null`). Filter creation visibility via 3-arg **`ScribeKnowledge.knows(state, playerSubjectId, fact)`** (using `state.subjectDomains`). **Independent ending check:** for non-`InForce` facts, check visibility of `fact.ended.cite`/`position` (or the replacing fact via `knows`); if the ending/replacement was unwitnessed, present the fact as still current to the player and omit `fact.ended.reason` / replacement. Surviving subjects only; omit subjects with zero visible facts AND not linked to a visible Cast/NPC; hide invisible `aka` aliases matching `StorySlice`. Threads (`state.threads`): filter opening via `StorySlice`'s witness/covering rule; for closed threads, independently check `thread.closed.cite`/`position` — if closed in an unwitnessed scene, present as `(open)` and omit `thread.closed.how`. Nights/scenes: open or player-attended only. Player overrules via `PlayerOverrules.lines(state)` and `state.operatorStatements ?? []`. | All surviving subjects (all aliases), all non-`Removed` facts (excluding `MigratedRetireReason` and suppressed legacy categories when migrated; tagging non-player-known / `hidden` facts as `(hidden)` and labeling `Disputed`/`Reported` claims as unverified), all open and closed threads with `thread.closed.how`, all nights/scenes, plus `PlayerOverrules.lines(state)` and `state.operatorStatements ?? []`. |
| **World State** (`store.worldState`, Ensemble only; multi-page collection across all pages with per-method keys: `listItems({ status: 'all' })`, `listRelationships({ includeFaded: true })`, `listPacts({ status: 'all' })`) | Match `WorldStateSlice` visibility & owner/knower rules **independently** per row: **Items (`I#`, active & retired):** visible iff `visibility === 'public'` OR player holds item (`holderKind === 'character' && holderRef === playerCharacter.id`, or `storage` container scoped to `character:<playerId>`) OR `item.knowers` has `{ knowerKind, knowerRef }` matching `playerKnowerRefs`. **Relationships (`R#`) + per-facet (`RF#`) + per-milestone (`RM#`):** check root `R#` (`visibility === 'public'` OR viewer is `from` owner OR `knowers` matches `playerKnowerRefs`), then independently filter EVERY child `RF#` and `RM#` (`visibility === 'public'` OR viewer is `from` owner OR child's `knowers` matches `playerKnowerRefs` — never granting access solely because viewer is `to`!). **Pacts (`P#`, active & ended):** visible iff `visibility === 'public'` OR player is `from` or `to` OR `pact.knowers` matches `playerKnowerRefs`. | All items (active & retired), all relationships with all facets (active & faded) and milestones, and all pacts (active & ended); rows/facets/milestones with `visibility === 'hidden'` tagged `(hidden)`. |
| **Cast** (`allCharacters`) | **`playerCharacter`:** full `PlayerCardFields` (`age, hair, eyes, height, body, face, features, personalitySummary, traits, habits, behavior, likes, dislikes, speakingStyle, speakingQuirks, scenario, characterNote`), `card.hiddenFeatures`, and player's own current card entries via `store.loadCurrentCardEntries(campaignId, [playerCharacter.id])`. **Other Cast members:** visible in `<catalog>` and Step 2 ONLY if they appeared in >= 1 player-witnessed turn, visible Scribe fact/scene, or visible World State entry (preventing unintroduced Cast & secret aliases from leaking!). Render **observable appearance fields only** (`age, hair, eyes, height, body, face, features`), plus `speakingStyle`/`speakingQuirks` if witnessed speaking, plus `character.card.hiddenFeatures` **only** if `Array.isArray(character.card?.hiddenFeaturesKnownBy) && character.card.hiddenFeaturesKnownBy.includes(playerCharacter?.id)`. **Never** other Cast `scenario`, `characterNote`, inner psychology, `card_entries`, or `brain_summaries`. | All Cast members (including unintroduced), all `card` fields + `card.hiddenFeatures` (tagged `(hidden)`) + current `card_entries` via `store.loadCurrentCardEntries(campaignId, matchedCastIds)` + `brain_summaries` via `store.loadBrainSummaries(characterId)` for matched Cast. |
| **Encounter NPCs** (`store.listAllEncounterNpcs(campaignId)`) | Skip `npc.mergedIntoCharacterId !== null`. Include active, remote, and departed NPCs **only** if they appeared in >= 1 player-witnessed turn, visible Scribe fact/scene, or visible World State entry (or are currently active/remote in the current scene). Observable fields only: `name`, `role`, `species`, `gender`, `age`, `appearance`, `demeanor`, `status`, `manner`, `presence`. **Never** `wants`, `limit`, or `knowledgeDomains`. | All non-merged NPCs (active, remote, departed) with all fields including `wants`, `limit`, and `knowledgeDomains`. |
| **Campaign Hooks** (`store.listCampaignHooks(campaignId)`) | **Excluded** (never indexed or shown in spoiler-free mode). | All hooks (`code`, `status`, `text`, `consequence`). |
| **Transcript** (`listTranscriptTurns` & `getTurnContextWindow`) | Apply `isBeatVisible` to every turn/beat; never include `beat.thoughts`. **Explicit quoted-turn exception:** when `quote.turnId` resolves to `targetTurn`, exempt ONLY the quoted beat (`quote.beatId`, when given) or non-away beats on `targetTurn` (still omitting `beat.thoughts` and still keeping away `@Cast:` beats hidden!) so the user can ask about a passage visible on screen (e.g. an NPC-only flashback); all neighbor turns (`target.seq ± 2`) in `<local_context>` and all searched older turns remain strictly `isBeatVisible`-filtered. | All turns and beats (present-day and flashback), including unwitnessed beats and `beat.thoughts` (tagged `[Private thought: ...]`) on local and matched turns. |

#### 5.2.2 Step 1 Compact Index (`<catalog>`)

Built strictly from visibility-filtered records (so secret-only or unintroduced entities never appear in `<catalog>` when `includeSecrets === false`):
- `Glossary:` `G:<id> | <term> (also: ...) [<category>]`
- `Cast:` `C:<id> | <name> (also: ...) [<tier/player>]` (in Ensemble, annotate linked subject `C:<id> (S:<subjectId>)` to avoid duplicate lines)
- `NPCs:` `N:<handle> | <name> [<role>, <presence/departed>]`
- `Book subjects:` (Ensemble only, unlinked surviving subjects) `S:<id> | <label> (aka: ...) [<kind>]`
- `World state:` (Ensemble only) `I:<code> | <name> (<holder>)`, `P:<code> | <summary>` (visible `R#` relationships are fetched automatically whenever their `from`/`to` Cast/NPC/Subject is picked!)
- `Threads:` (Ensemble only) `T:<id> | <truncated 100-char text> (<open|closed>)`
- `Hooks:` (`includeSecrets: true` only) `H:<code> | <truncated 100-char text> (<status>)`

If `<catalog>` exceeds Step 1's `RequestBudget` headroom on very large campaigns, trim lowest-priority lines cleanly (prioritizing Glossary, Cast, active/recent Subjects, active Items/Pacts, open Threads/Hooks, then older/retired records).

#### 5.2.3 Step 1 Lookup Plan (`<glossary>`, `<subjects>`, `<world_state>`, `<threads>`, `<hooks>`, `<search_terms>`)

- Step 1 outputs XML tags (empty tags are valid when nothing matches a category):
  ```xml
  <glossary>G:<id> or terms, comma-separated</glossary>
  <subjects>C:<id>, N:<handle>, S:<id>, or names, comma-separated</subjects>
  <world_state>I#, P# codes or names, comma-separated</world_state>
  <threads>T# ids, comma-separated</threads>
  <hooks>H# codes, comma-separated (when hooks exist)</hooks>
  <search_terms>words or short phrases for older transcript search, comma-separated</search_terms>
  ```
- Parsed by `StoryReminderService.parseLookupPlan(rawText)`:
  - Returns `null` **only** when zero recognized plan tags (`glossary`, `subjects`, `world_state`, `threads`, `hooks`, `search_terms`) exist in `rawText` (so a valid plan with empty tags never wastes a `FormatRepair` call!).
  - Preserves typed prefixes (`G:`, `C:`, `N:`, `S:`, `I:`, `P:`, `T:`, `H:`) so IDs/handles cannot collide across Solo/Ensemble stores, while also accepting plain names/terms as fallback matching.
  - Caps each list: `MaxGlossaryPicks: 10`, `MaxSubjectPicks: 10`, `MaxWorldStatePicks: 12`, `MaxThreadPicks: 8`, `MaxHookPicks: 8`, `MaxSearchTerms: 8`.
- **Always merged with deterministic direct matches** from `<quote>` + `<question>` + quoted speaker name (via `GlossaryMatcher.matchesEntry`, normalized Cast/NPC/Subject/Item/Pact/Hook name matching, and significant query tokens of length `>= 4` excluding stop words).
- **Graceful fallback:** If Step 1 returns `null` even after 1-shot `FormatRepair` (`muse_remind_plan_repair`), proceed directly to Step 2 using deterministic direct matches + extracted query tokens rather than failing the user's request! (Transport, abort, refusal-exhausted, or budget errors still propagate.)

#### 5.2.4 Transcript Search & Scoring (Step 2 `<matching_turns>`)

- Search needles = deduplicated `<search_terms>` from Step 1 + picked entity canonical names/aliases + direct non-stopword tokens from `<quote>` and `<question>` (capped at `16` phrases/tokens).
- For every turn in `listTranscriptTurns(campaignId)` NOT already in `<local_context>`:
  - Filter its beats via `isBeatVisible`.
  - Tokenize visible text via `GlossaryMatcher.tokenize(...)`.
  - Score each turn:
    - `+3` per distinct multi-word phrase match (`GlossaryMatcher.containsTokenPhrase`)
    - `+2` per distinct Step 1 `<search_terms>` / picked entity name match
    - `+1` per distinct fallback keyword match
  - Keep turns with `score > 0`, select top `MaxMatchedTurns` (`12`) by `(score DESC, seq DESC)`, then sort chronologically (`seq ASC`).
  - Clamp any single turn snippet beyond `1,600` chars around the highest-scoring matched term window (word-snapped) so one long turn cannot crowd out earlier hits.
- Step 2 budget fitting:
  - Mandatory (never dropped): `<campaign>`, `<quote>`, `<local_context>`, `<prior_qa>`, `<question>`.
  - Droppable in priority order if context budget is tight: lowest-scored `<matching_turns>` first, then oldest historical facts / retired world-state lines inside `<retrieved_lore>`, preserving Glossary, Cast/NPCs, active Book facts, and top transcript matches.

### 5.3 Service API & Orchestration (`src/scribe/StoryReminderService.mjs`)

- Constructor: `new StoryReminderService({ store, client = null, scribeService, modelProvider = null, modelCatalog = null })` — strict validation (`TypeError` on unknown/symbol option keys or invalid deps).
- Static input validator: `StoryReminderService.assertRemindInput({ question, quote, includeSecrets, exchanges })` — strict plain-object, zero symbol keys, exact allowed keys, throws `TypeError` on wrong types/keys and `RangeError` on bad bounds:
  - `question`: `string | null` (optional, default `null`; max `2,000` chars).
  - `quote`: `null` or plain object with exact allowed keys `{ text, turnId, beatId, speakerName }` (all except `text` optional/`null`):
    - `text`: non-empty string after trim, max `12,000` chars (`MaxQuoteLength: 12000`, accommodating long opening/Narrator/Solo turns safely).
    - `turnId`, `beatId`, `speakerName`: `null | undefined | string`.
  - When both `question` (trimmed) and `quote` are empty/null -> `RangeError('Enter a question or select a passage to ask about.')`.
  - `includeSecrets`: `boolean` (optional, default `false`).
  - `exchanges`: array (optional, default `[]`, last `20` kept in prompt tail) of plain objects with exact keys `{ question: string, quoteText: string | null, answer: non-empty string, includedSecrets: boolean }`.
- User-facing errors: never mention `"Muse"` in thrown error messages (use `"Reminder model is not configured."`, `"Prompt exceeds context budget for model ..."`, `"Could not get an answer."`).
- Method: `async ask({ campaignId, question = null, quote = null, includeSecrets = false, exchanges = [], signal = null })`
  - Returns `Readonly<{ answer: string, includedSecrets: boolean, citations: ReadonlyArray<Readonly<{ seq: number, turnId: string }>> }>`.
  - **Missing `quote.turnId` handling:** If `quote.turnId` is provided and `store.getTurnContextWindow(campaignId, quote.turnId, 2)` returns `null` (e.g. turn was deleted/regenerated before the request arrived), omit `<local_context>` gracefully and still answer from `quote.text` + catalog/transcript search without adding the missing `turnId` to `visibleTurnIdBySeq`.
  - **Anti-leak filter on `<prior_qa>`:** When `includeSecrets === false`, filter out any exchange in `exchanges` where `exchange.includedSecrets === true` before building Step 1 and Step 2 prompts, so an earlier secrets elaboration never contaminates a later spoiler-free ask.
  - **Model execution:** Resolves `muse` model + sampling + `logicFallback` via `CampaignModelSettings.resolveForCampaign` (matching `MuseService.#resolveExecutionConfig`, without `"Muse"` in user-facing errors).
    - Step 1: `PlanMaxTokensCap: 500`, actions `ReplyLogAction.MuseRemindPlan` & `ReplyLogAction.MuseRemindPlanRepair`.
    - Step 2: `AnswerMaxTokensCap: 1400`, actions `ReplyLogAction.MuseRemindAnswer` & `ReplyLogAction.MuseRemindAnswerRepair`.
    - Both steps run through `RefusalRouter.run` with `ContentGuidance.logicLines()` and `SpendStage.Muse`.
  - **Step 2 Answer System Prompt (`StoryReminderService.AnswerPrompt`):**
    - Act as a sharp, direct in-campaign glossary and story memory assistant answering `<question>` and explaining `<quote>` strictly from `<campaign>`, `<local_context>`, `<retrieved_lore>`, and `<matching_turns>`.
    - When asked broadly (e.g. `"The fuck's this"` or `"Explain this"` on a paragraph), break down each unclear reference in the quote (people, artifacts, places, threats, past events) cleanly using short bullet points or concise paragraphs with `**bold**` labels.
    - Cite exact turn numbers as `#14` ONLY when supported by `<local_context>`, `<matching_turns>`, or Book citations — never invent turn numbers.
    - Spoiler-free mode (`includeSecrets === false`): explain only what is established in the provided player-known context; if a line alludes to an unresolved mystery not explained in the provided records, state plainly that it hasn't been revealed yet instead of guessing.
    - Secrets mode (`includeSecrets === true`): clearly separate **What's known in play** from **Hidden / GM secrets** (or state cleanly if no additional hidden secrets exist beyond what was already visible). When `<prior_qa>` already holds the spoiler-free answer to the same question, focus directly on the hidden/GM layer and how it reframes what's known without repeating the whole earlier answer word for word.
    - Output strictly `<answer>...</answer>` (1-shot `FormatRepair` on `muse_remind_answer_repair`; if still unparseable, throw `Could not get an answer.`).
  - **Citation extraction (`StoryReminderService.extractCitations(answerText, visibleTurnIdBySeq)`):**
    - Scans `answerText` for `#(\d+)` tokens (deduplicated in order of first appearance, ignoring `#0`), looks up `visibleTurnIdBySeq.get(seq)` (built ONLY from turns with >= 1 `isBeatVisible` beat + valid quoted `targetTurn` in spoiler-free mode, or all turns in secrets mode), and returns `Object.freeze([...])` of `{ seq, turnId }`.

### 5.4 ReplyLogAction & HTTP Route (`ReplyLogAction.mjs`, `Router.mjs`, `server.mjs`, `public/api.mjs`)

- **`src/openrouter/ReplyLogAction.mjs`:** Add 4 actions (`ExpectedActionCount` `47 -> 51`):
  - `MuseRemindPlan: 'muse_remind_plan'` (`'Muse Remind Plan'`)
  - `MuseRemindPlanRepair: 'muse_remind_plan_repair'` (`'Muse Remind Plan Repair'`)
  - `MuseRemindAnswer: 'muse_remind_answer'` (`'Muse Remind Answer'`)
  - `MuseRemindAnswerRepair: 'muse_remind_answer_repair'` (`'Muse Remind Answer Repair'`)
- **`src/server.mjs`:** Instantiate `storyReminderService = new StoryReminderService({ store: activeStore, client: activeClient, scribeService, modelCatalog: activeModelCatalog })` and pass it to `new Router({ ..., storyReminderService })`.
- **`src/http/Router.mjs`:**
  - Accept optional `storyReminderService = null` in constructor (validate `typeof storyReminderService.ask === 'function'` when non-null, else `TypeError`; leaving `null` preserves all existing `new Router(...)` tests in `tests/http.test.mjs`).
  - Route: `POST /api/campaigns/:id/muse/remind` (`Router.#Muse.RemindSegment = 'remind'`).
  - Add `segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RemindSegment` to `isLlmRoute` (enforces `RateLimiter.Bucket.Llm`).
  - Guards:
    - Method !== `POST` -> `405`.
    - CSRF verified automatically by existing `/api/` guard.
    - If `this.#storyReminderService === null` -> `503`.
    - `const campaign = this.#requireCampaign(campaignId)`.
    - Strict allowed-key body check (`question`, `quote`, `includeSecrets`, `exchanges`) + `StoryReminderService.assertRemindInput(...)` (`TypeError`/`RangeError` -> `400`).
    - **No flashback `409` block:** works during present-day play AND during any flashback (including NPC-only flashbacks).
    - `this.#assertModelsAvailable(campaignId, Router.#Muse.AvailabilityOptions)` (checks `muse` slot; throws `409` if dead/unavailable; never blocks story turns).
    - `this.#withCampaignLock(campaignId, { exclusive: false }, ...)` + `#runWithAbortController` + on Ensemble `#awaitCampaignBookkeeping(campaignId, { signal })`.
    - Responds `200` with `{ answer, includedSecrets, citations }`.
- **`public/api.mjs`:** Add `museRemind(campaignId, options = {})` posting to `/api/campaigns/${encodeURIComponent(campaignId)}/muse/remind`, with strict plain-object / allowed-keys (`question`, `quote`, `includeSecrets`, `exchanges`, `signal`) / symbol-key `TypeError` checks.

---

## 6. Frontend Design

### 6.1 Three Entry Points (Zero Inline Styles, Zero `< 640px` Chrome Bloat)

1. **Beat / Turn Card `Ask` Button (`public/components/ChatView.mjs`):**
   - Add optional `onAskReminder = null` and `selectionBarElement = null` to `ChatView`'s constructor allowed keys (`TypeError` on unknown/symbol keys or bad types).
   - Update `#appendHeaderActions` to accept `{ turn, beats = null, beat = null, onEdit, canRegenerateBeat = false }`:
     - Render a compact ghost button `Ask` (accessible label `Ask about <speaker> beat` or `Ask about turn #<seq>`) left of `Regenerate reply` / `Edit` on every rendered turn/beat card (Narrator, Cast NPC, Walk-on, Player, and Solo multi-beat turn cards).
     - In Solo multi-beat turn cards (`beat === null`), join all rendered beats' visible text (clamped cleanly at `12,000` chars) and stamp `data-beat-id` and `data-speaker-name` onto each `.beat-row` for accurate text-selection speaker attribution.
     - Disable `Ask` when `!this.#hasCampaign || this.#isCardActionDisabled() || this.#editingTurnId !== null`.
     - Clicking `Ask` invokes `this.#onAskReminder({ text, turnId: turn.id, beatId: beat?.id ?? null, turnSeq: turn.seq, speakerName })`.

2. **Text-Selection Action Bar (`public/components/ChatView.mjs`, `public/index.html`, `public/styles.css`):**
   - Add `<div id="chat-selection-bar" class="chat-selection-bar is-hidden" role="region" aria-label="Selected passage">` inside `.chat-stage` in `public/index.html` (pure CSS positioning, **zero `.style` property usage**).
   - Selection handling (browser-safe and `FakeDomEnvironment`-safe):
     - Read selection via `this.#windowRef?.getSelection?.() ?? this.#documentRef?.getSelection?.() ?? null` (never bare global `window`).
     - Walk `.parentNode` only (never `.closest()` or `.parentElement`, matching `FakeElement`/`FakeTextNode` in `tests/ui.test.mjs`) to verify both `anchorNode` and `focusNode` reside inside a `.beat-text` element inside the **same** `[data-turn-id]` card inside `#chat-view`.
     - Snapshot `#pendingSelectionQuote = { text, turnId, beatId, turnSeq, speakerName }` during `selectionchange` / `mouseup` / `keyup` (all listeners removed in `destroy()`), showing `#chat-selection-bar` anchored at top-center of `.chat-stage` with a clamped snippet + **`Ask about selection`** button.
     - Attach a `mousedown` listener on `#chat-selection-bar` that calls `event.preventDefault()` so clicking **`Ask about selection`** never collapses the browser selection before `click` fires.
     - On `click`, emit `#pendingSelectionQuote` via `this.#onAskReminder(...)`, clear `#pendingSelectionQuote`, clear browser selection ranges if present, and hide `#chat-selection-bar`.

3. **Composer `Remind me` Button (`public/components/ComposerBar.mjs`):**
   - Add optional `onOpenReminder = null` to `ComposerBar.#OptionValidation.AllowedKeys` (validated as `null` or `function`).
   - Add a `Remind me` button (`#composer-remind-btn`) inside `#composer-meta-row` next to `Talk it over`:
     - On `>= 640px`: sits inline in the composer tools row.
     - On `< 640px`: lives inside the collapsible `Tools` tray — **0px added** to the `< 640px` resting chrome height (`~215px` unchanged).
     - Clicking `Remind me` collapses `#composer-meta-row` on mobile and invokes `this.#onOpenReminder()` to open/reopen the floating Reminder panel without clearing its existing thread.
     - Add `setReminderHasHistory(hasHistory)` on `ComposerBar` so `#composer-tools-badge` and a subtle `.is-active` visual cue reflect when an in-memory reminder thread is waiting to be reopened.
     - Unlike `Talk it over`, `Remind me` remains **enabled during flashbacks** (including NPC-only flashbacks); disabled only when `!this.#campaignActive || this.#streaming`.

### 6.2 Floating / Full-Screen Panel (`public/components/StoryReminderPanel.mjs`, `public/index.html`, `public/styles.css`)

Mounted in `public/index.html` inside `#app`:
```html
<section id="story-reminder-panel" class="story-reminder-panel is-hidden" role="dialog" aria-modal="false" aria-label="Story reminder"></section>
```

- **Responsive CSS (`public/styles.css`, tokens only, zero raw colors):**
  - `z-index: 45` (above `.inspector-drawer` at `40`, below `.modal-backdrop` / `.world-state-modal-backdrop` at `60` and `.scene-image-lightbox` at `70`).
  - **`< 640px` (base — covers the screen):**
    `position: fixed; inset: 0; width: 100%; height: 100dvh; max-height: 100dvh; border-radius: 0; display: flex; flex-direction: column; background-color: var(--bg-drawer-solid); z-index: 45;`
  - **`>= 640px` (desktop floating card):**
    `top: auto; left: auto; right: var(--space-4); bottom: var(--space-4); width: min(460px, calc(100vw - 2 * var(--space-4))); height: auto; max-height: min(680px, calc(100dvh - 88px)); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg);`
  - Answer text elements use `white-space: pre-wrap; overflow-wrap: anywhere;` (matching `.composer-discuss-text` so `BeatTextFormatter.renderRichInto` preserves line breaks and bullets cleanly).
  - Uses `var(--bg-drawer-solid)` (opaque fallback), `min-height: 44px` on `pointer: coarse`, visible `:focus-visible` rings, respects `prefers-reduced-motion`.

- **In-Memory State Lifecycle (Fork 5):**
  - Holds `#stateByCampaign = new Map()` mapping `campaignId -> { pendingQuote, exchanges }` in browser memory until page refresh.
  - Each item in `exchanges`:
    ```js
    {
      id: string,
      question: string,
      quote: { text: string, turnId: string | null, beatId: string | null, turnSeq: number | null, speakerName: string | null } | null,
      answer: string,
      includedSecrets: false,
      citations: Array<{ seq: number, turnId: string }>,
      secretElaboration: { answer: string, citations: Array<{ seq: number, turnId: string }> } | null,
      elaborating: boolean,
    }
    ```
  - **Wire projection (`#serializeQuoteForApi` / `#serializeExchangesForApi`):**
    - Wire `quote`: `{ text: quote.text.slice(0, 12000), turnId: quote.turnId, beatId: quote.beatId, speakerName: quote.speakerName }` (strictly omitting UI-only `turnSeq`!).
    - Wire `exchanges`: for each exchange `e`, emit `{ question: e.question, quoteText: e.quote?.text ?? null, answer: e.answer, includedSecrets: false }`, followed (when `e.secretElaboration !== null`) by `{ question: e.question, quoteText: e.quote?.text ?? null, answer: e.secretElaboration.answer, includedSecrets: true }`. Keeping base `e.includedSecrets = false` preserves spoiler-free history for subsequent spoiler-free asks while giving secrets-mode calls full prior secret context.
    - When clicking **`Elaborate with secrets`** on exchange `k`, send `{ question: e.question, quote: projected(e.quote), includeSecrets: true, exchanges: serialized(exchanges.slice(0, k + 1)) }` so Step 2 sees its own spoiler-free answer and focuses on hidden GM canon.
  - **Closing (`Close` button or `Escape`)** hides the panel (`is-hidden`) and cancels any in-flight request via `AbortController`, **without** clearing `exchanges` or `pendingQuote`.
  - **Switching campaigns (`setCampaign(campaignId)`)** aborts any in-flight request, closes the panel, and swaps the active pointer to `#stateByCampaign.get(nextCampaignId)` (preserving prior campaigns' threads in memory until page refresh).
  - **Campaign deletion (`clearCampaign(campaignId)`)** deletes `campaignId` from `#stateByCampaign` when a campaign is deleted.
  - **Turn delete / edit / regenerate (`invalidateTurnQuote(turnId)`)** clears `pendingQuote` if `pendingQuote?.turnId === turnId` so a stale quote from a mutated/deleted turn is never sent.
  - **Workspace view switching (`WorldsApp.#enterWorkspaceView`)** calls `this.#storyReminderPanel?.setOpen(false)` when entering `Library` or `Builder` so the `z-index: 45` floating panel never lingers over secondary screens (while still keeping its in-memory thread intact when returning to Play!).
  - **`Clear` button** explicitly empties `exchanges` and `pendingQuote` for the active campaign (hidden/disabled when already empty).
  - **Attaching a new quote (`openWithQuote(quote)`)** opens the panel, sets `pendingQuote` to the new quote, preserves existing `exchanges`, and focuses `#story-reminder-input`.

- **Panel Anatomy & Interactions:**
  ```
  +------------------------------------------------------+
  | Remind me                            [Clear] [Close] |
  +------------------------------------------------------+
  | (Scrollable Q&A thread)                              |
  |                                                      |
  |   Quote · Turn #42 · Faye                            |
  |   "A stone like that holds the world's ribs..."      |
  |   You: The fuck's this                               |
  |                                                      |
  |   [Answer via BeatTextFormatter.renderRichInto]      |
  |   Sources: [#14] [#38]                               |
  |   [Elaborate with secrets]                           |
  |                                                      |
  |   +------------------------------------------------+ |
  |   | With secrets                                   | |
  |   | [Secrets-expanded answer...]                   | |
  |   | Sources: [#14] [#29]                           | |
  |   +------------------------------------------------+ |
  +------------------------------------------------------+
  | Attached: Turn #42 · Faye: "A stone like that..." [x]|
  | [ Ask about this passage or anything in the story...]|
  |                       [Cancel]  [Explain this] [Ask] |
  +------------------------------------------------------+
  ```
  - **Immediate loading states (Screen Law):**
    - While asking a new question: disables input/buttons, shows `Looking up...` on the pressed button (`Explain this` or `Ask`), and enables `Cancel` to abort cleanly via `AbortController` (suppressing `AlertBanner` on user-initiated abort).
    - While clicking **`Elaborate with secrets`** on a spoiler-free exchange: sets `elaborating = true`, changes that button to `Elaborating...` (disabled), disables submit buttons while running, keeps `Cancel` enabled to abort cleanly, and renders the nested **`With secrets`** block right beneath that exchange on completion (hiding the button once elaborated).
  - **Submitting:**
    - `AutoGrowTextarea` (`#story-reminder-input`): `Enter` submits `Ask`; `Shift+Enter` inserts newline.
    - **`Explain this`** button: enabled whenever `pendingQuote !== null && !busy`; sends `question: ''` with projected `pendingQuote`.
    - **`Ask`** (rightmost primary action): enabled when `(input.trim().length > 0 || pendingQuote !== null) && !busy`.
    - On success: clears `pendingQuote` and input (calling `AutoGrowTextarea.sync`), calls `await this.#refreshHealth()` in `WorldsApp` so `#spend-badge` updates immediately, scrolls the Q&A list to the new answer, and focuses the input for follow-up questions.
  - **Clickable `#turn` citations:**
    - Each citation pill (`#14`) calls `onJumpToTurn({ turnId, turnSeq: seq, beatId: null })`.
    - `WorldsApp` extracts its existing Inspector `onJumpToTurn` logic into a shared `#jumpToTurn({ turnId, turnSeq, beatId, closeInspector = false })` helper (eliminating duplication per Code Law).
    - On `< 640px` (where the panel covers the screen), clicking a citation pill also minimizes/closes the Reminder panel (`setOpen(false)` — keeping the thread intact!) so the jumped-to highlighted turn is immediately visible; on desktop (`>= 640px`), the floating panel stays open beside the chat.
  - **Null-safe shell mounting & `Escape` layering (`WorldsApp`, `InspectorDrawer`):**
    - `WorldsApp` constructs `StoryReminderPanel` only when `#story-reminder-panel` exists in the DOM (null-safe, matching `SceneRibbon`, so sibling UI test shells in `flashback-ui`, `beat-regenerate-ui`, `library-ui`, and `builder-ui` remain unbroken).
    - Dynamic `keydown` `Escape` listener attached ONLY while `StoryReminderPanel.isOpen()`, removed on close and `destroy()` (zero baseline `keydown` listener overhead).
    - Layering priority on `Escape`: Lightbox (`70`) > Modals & Inspector Migration/Restructure Modals (`60`, `.world-state-modal-backdrop` / `#modal-root` children) > Story Reminder Panel (`45`) > Inspector Drawer (`40`) > Top-Bar Mobile Menu (`20`). `InspectorDrawer.#escapeHandler` checks `event.defaultPrevented`, calls `event.preventDefault()`, and checks optional `callbacks.isOverlayAboveDrawerOpen` (`() => this.#storyReminderPanel?.isOpen() === true`) after its own z-index `60` migration/restructure modals and right before closing the drawer; `StoryReminderPanel`'s `Escape` yields to `#modal-root` children, `#chatView.isLightboxOpen()`, and `.world-state-modal-backdrop`.
  - **Error handling:**
    - Uses `AlertBanner` inside the panel with **`ErrorText.of(error)`** (never exposing `"Muse"` jargon in user-facing error text).

---

## 7. Assistant Calls (for Operator Confirmation)

1. **Button labels:** `Ask` on beat cards, `Ask about selection` on the chat selection bar, `Remind me` in composer tools, `Explain this` for 1-click quote lookup, and **`Elaborate with secrets`** on every spoiler-free answer.
2. **Always show `Elaborate with secrets` on spoiler-free answers:** No pre-check of secret data during spoiler-free mode (prevents meta-spoilers); if no hidden secrets exist, the elaborated answer says so plainly.
3. **Works in flashbacks:** Unlike `Talk it over` (which drafts player replies), `Remind me` stays enabled inside flashbacks (including NPC-only flashbacks).
4. **In-memory per-campaign retention:** Switching campaigns hides the panel and switches to that campaign's in-memory thread (still preserved until page refresh if you switch back), rather than mixing threads across campaigns.
5. **Text-selection bar placement:** Anchored cleanly at top-center inside `.chat-stage` via CSS classes (zero `.style` attributes, obeying the workspace Screen Law and avoiding clashes with mobile OS copy/paste toolbars).
6. **Follow-up context cap:** Send up to the 20 most recent serialized exchanges in `<prior_qa>` (excluding `includedSecrets: true` entries whenever `includeSecrets === false` so secrets never bleed back into a later spoiler-free ask).
7. **Step 1 failure resilience:** If Step 1 fails format repair, fall back to deterministic keyword/entity matching so Step 2 still answers instead of throwing a format error.
8. **Turn-jump citation behavior on mobile:** Clicking a `#turn` citation on `< 640px` closes (minimizes) the full-screen panel without clearing its thread so you can immediately see the highlighted turn, and tapping `Remind me` brings your thread right back.

---

## 8. Verification Plan

1. **Static Code-Law & Screen-Law Audits:**
   - `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> `0` hits across all touched `.mjs` files.
   - `tests/ui.test.mjs` static audit (updated `relativePaths` manifest with `public/components/StoryReminderPanel.mjs`) -> `0` inline `style=`, `0` `.style`, `0` raw colors outside `:root` / `:root[data-theme="light"]`, `0` `innerHTML`, `0` emojis, 1 top-level `export` per `.mjs` file.
   - Note: `tests/scribe.test.mjs` has a pre-existing hardcoded `src/scribe/` file-count assertion (`19`, already at `20` since `RelationshipRestructureService.mjs`); adding `StoryReminderContext.mjs` and `StoryReminderService.mjs` will be noted cleanly in the plan.
2. **Unit & Integration Tests (bounded serial runs):**
   - `tests/story-reminder.test.mjs` (new): real-shape multi-scene Ensemble & Solo fixtures modeled on *Echoes of Eldoria* / *Finally Unsealed* scale — tests Step 1 plan parsing (typed prefixes `G:`/`C:`/`N:`/`S:`/`I:`/`P:`/`T:`/`H:`, valid empty tags avoiding wasted repair, invalid repair + deterministic fallback), zero-leak spoiler-free isolation across all sources (`secretPremise`, `secretNotes`, unknown `deepNotes`, non-player Cast private fields & unintroduced Cast/NPCs, `card.hiddenFeatures` not known by player, other Cast `card_entries`/`brain_summaries`, hidden/closed-scene Scribe facts + unwitnessed `fact.ended.reason` + unwitnessed `thread.closed.how` + excluded `MigratedRetireReason`, hidden `I#`/`P#`/`R#` and hidden `RF#`/`RM#` under a `public` `R#` root including directional `to`-viewer check, `campaign_hooks`, NPC `wants`/`limit`, Ensemble empty-`witnessIds` cut-away turns, away `@Cast:` beats on `User` turns via `sceneStateBefore`, `mindPacket.thoughts`, and prior secret exchanges), full `includeSecrets: true` coverage, multi-page World State retrieval (> 50 rows), Solo (`runsScribe: false`) transcript search, flashback quoted-turn exception (excluding away beats on multi-beat target turns) + missing `turnId` graceful fallback, `#turn` citation validation, `RequestBudget` trimming, `RefusalRouter` fallback, user-facing errors without `"Muse"`, and strict `TypeError` unknown/symbol option-key validation.
   - `tests/reply-log.test.mjs`: updated `ExpectedActionCount: 51` and label assertions for all 4 new `ReplyLogAction` values.
   - `tests/store.test.mjs`: `getTurnContextWindow` (radius, flashback isolation, `characterId`/`thoughts`/`sceneLine`/`sceneStateBefore` hydration, missing turn `null`, invalid args) and `listTranscriptTurns` (ascending order, batched beats hydration, empty campaign).
   - `tests/http.test.mjs`: `POST /api/campaigns/:id/muse/remind` (`405`, `400` unknown/bad keys including rejected `quote.turnSeq`, `404` missing campaign, `429` `Llm` rate bucket, dead `muse` `409`, allowed during NPC-only flashback, `503` when service absent, Ensemble + Solo `200`).
   - `tests/ui.test.mjs`: updated `FakeDomConstants.ShellMainElements` (`chat-selection-bar`, `story-reminder-panel`), beat `Ask` button on Ensemble & Solo multi-beat cards, `.chat-selection-bar` `mousedown` `preventDefault()` + `.parentNode` walk + same-turn guard + emit/clear, `ComposerBar` `Remind me` button + flashback-enabled + `hasHistory` badge, `StoryReminderPanel` open/close thread preservation until `Clear`, per-campaign memory isolation, `Explain this`, `Elaborate with secrets` wire projection + loading + `Cancel` abort + nested secrets rendering with `BeatTextFormatter.renderRichInto`, clickable `#turn` citation jump (closing on mobile without clearing), `Escape` layering with `InspectorDrawer` / modals / lightbox / mobile menu without leaking `keydown` listeners, view-switch auto-close on Builder/Library, `#refreshHealth` spend sync, stale `pendingQuote` cleanup on delete/edit/regen, and `TypeError` option validation.
   - Sibling regression suites: `tests/muse.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/builder-ui.test.mjs`.
3. **Real-Browser Verification (scratch DB copy):**
   - Desktop (`1440 x 900`): highlight paragraph in transcript -> `Ask about selection` -> floating bottom-right panel -> ask `"The fuck's this"` -> verify spoiler-free answer + `#turn` citation jump -> click **`Elaborate with secrets`** -> verify secrets block -> close & reopen panel verifying thread persists until reload.
   - Phone (`360 x 800`): beat `Ask` & `Tools -> Remind me` -> verify full-screen panel coverage, resting `< 640px` chrome unchanged (`~215px`), `0` horizontal overflow, `#turn` citation minimizes panel to show highlighted turn, reopening restores thread.

---

## 9. What the Adversarial Builder-Check of Draft 1 Settled (`Gemini Carbon (High)`, 2026-12-26)

Every finding from the fresh builder-check was verified against the codebase and cured in Draft 2:
- **H1 (SQLite beat/turn schema & `isAwayStoredBeat`):** Fixed `getTurnContextWindow` and `listTranscriptTurns` to read real `beats` columns (`character_id`, `mind_packet_json`, `scene_line`) and `turns.scene_state_before_json` for `TurnRole.User` turns so `PlayerMessageReader.isAwayStoredBeat` works reliably.
- **H2 (4 epistemic spoiler leaks):** Restricted non-player Cast cards in spoiler-free mode to introduced characters and observable appearance fields (+ `card.hiddenFeatures` only when in `card.hiddenFeaturesKnownBy`); matched `WorldStateSlice` independent root/`RF#`/`RM#` visibility & directional owner/`knowers` (`character` + `subject`) rules; added independent visibility checks for `fact.ended` and `thread.closed` plus `MigratedRetireReason` exclusion; tightened Ensemble beat witness checks to require `playerCharacter.id` in `beat.witnessIds` (blocking empty-`witnessIds` villain cut-away scenes) and scoped the quoted-turn exception to non-away beats on `targetTurn` only.
- **H3 (Scribe API & enum alignment):** Unwrapped `{ state }` from `scribeService.loadState`, switched to 3-arg `ScribeKnowledge.knows(state, playerSubjectId, fact)` (preserving `state.subjectDomains` for `domain`-scoped facts) with name-match `playerSubjectId` fallback, and aligned to real `ScribeReplay.Status` values (`InForce`/`Replaced`/`Ended`/`Expired`).
- **H4 (`quote.turnSeq`, `4,000`-char cap, `ErrorText.friendly`):** Projected wire `quote` keys without UI-only `turnSeq`, raised `MaxQuoteLength` to `12,000`, switched to real `ErrorText.of(error)`, and kept `"Muse"` jargon out of `StoryReminderService` error messages.
- **H5 (Selection `mousedown` race, Node `window`, `.parentNode` walk):** Switched to `windowRef ?? documentRef` selection access, `.parentNode`-only DOM walk requiring same `[data-turn-id]`, snapshot on `selectionchange`, and `mousedown` `event.preventDefault()` on `#chat-selection-bar`.
- **M1–M5 (Catalog/plan tags, pagination, elaboration payload, Solo multi-beat cards, UI harness & `Escape` layering):** Added typed `<subjects>` (`C:`/`N:`/`S:`) + `<hooks>` and empty-tag non-null `parseLookupPlan`; wired `store.loadCurrentCardEntries`, `store.loadBrainSummaries`, and multi-page `WorldStateStore` collection; defined exact wire serialization for `Elaborate with secrets` preserving base `includedSecrets: false`; updated `ChatView.#appendHeaderActions` for Solo multi-beat turns + `.beat-row` attributes; documented `tests/ui.test.mjs` `relativePaths` & `ShellMainElements`, null-safe `StoryReminderPanel` mounting, `InspectorDrawer` / Builder / Library `Escape` and view-switch coordination.
- **L1–L2 & N1:** Added `pendingQuote` invalidation on delete/edit/regen, missing `turnId` fallback, `clearCampaign`, `#refreshHealth()` spend sync, `Cancel` during elaboration, `BeatTextFormatter.renderRichInto` + `white-space: pre-wrap`, and corrected dead-`muse` HTTP status to `409`.
