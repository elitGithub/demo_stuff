# Story Reminder Assistant ("Remind me") — Implementation Plan

Date: 2026-12-26
Design spec: `docs/superpowers/specs/2026-12-26-story-reminder-assistant-design.md` (Draft 2, Approved 2026-12-26)
Scope: `universe/worlds`
Status: Done (2026-12-27) — Task 1 Done (`fc08a3f`, `311f599`); Task 2 Done (`311f599`); Task 3 Done / Commit-ready (`0H/0M/0L/0N` on `Gemini Carbon (High)` scoped re-review after Fix Round 1; `0` audit hits; `ui` 650/650, `flashback-ui` 13/13, `beat-regenerate-ui` 4/4, `library-ui` 15/15, `builder-ui` 27/27, `http` 169/169; live scratch-server browser smoke check skipped because `src/config.mjs` has no DB-path env override without banned inline bootstrap)

---

## Plan Overview

Three commit-sized tasks executed one at a time, each code-law audited (`audit-js-diff.mjs` -> `0` hits), serially tested under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`, and adversarially reviewed before hand-off:

1. **Task 1 — Store Transcript Helpers, Epistemic Context & 2-Step `StoryReminderService`** (zero schema change; `SqliteStore`, `ReplyLogAction`, new `StoryReminderContext.mjs`, new `StoryReminderService.mjs`, tests in `store`, `reply-log`, `scribe`, and new `story-reminder.test.mjs`).
2. **Task 2 — HTTP Route, Server Wiring & Client API** (`Router.mjs`, `server.mjs`, `public/api.mjs`, tests in `http.test.mjs`).
3. **Task 3 — Play UI Entry Points, Floating/Full-Screen `StoryReminderPanel`, `InspectorDrawer` `Escape` Layering & `WorldsApp` Integration** (`index.html`, `styles.css`, `ChatView.mjs`, `ComposerBar.mjs`, `InspectorDrawer.mjs`, new `StoryReminderPanel.mjs`, `app.mjs`, tests in `ui.test.mjs` + sibling UI suites + scratch-DB browser check).

Global code & screen laws enforced across every task (including test files):
- 1 top-level `export` per `.mjs` file.
- Tag-only JSDoc (`@param`, `@returns`, `@throws`) on every touched class method and function; zero prose comments anywhere.
- Braces always; no single-letter or `_` identifiers; no unused symbols/constants; no magic strings/numbers; no single-caller private helpers.
- Strict `TypeError` on non-plain option objects, symbol keys, or unknown keys (`Object.getPrototypeOf` + `Reflect.ownKeys` / `Object.keys` + `Object.getOwnPropertySymbols`).
- Zero inline `style=` / `.style`, zero raw hex/rgb/hsl colors outside `:root` / `:root[data-theme="light"]` (note: `tests/ui.test.mjs:1784` matches `/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/`, so never put 3/4/6/8-digit `#NNN` turn-citation examples in `public/**/*.mjs` or `public/index.html`!), zero `innerHTML`, zero emojis, phone-first (`< 640px` resting chrome unchanged), `min-height: 44px` on `pointer: coarse`, `:focus-visible`, `prefers-reduced-motion`.

---

## Producer -> Consumer -> Persistence -> UI -> Verification Seam Matrix

| Seam | Task | Producer | Consumer | Persistence / Rollback | UI / Templates | Verification |
|---|---|---|---|---|---|---|
| `SqliteStore.getTurnContextWindow` & `listTranscriptTurns` | 1 | `src/store/SqliteStore.mjs` (`beats`: `character_id`, `mind_packet_json`, `scene_line`; `turns`: `scene_state_before_json` for `User` turns only; same-timeline `radius` rows before/after target) | `StoryReminderContext` | Read-only; zero schema change | None | `tests/store.test.mjs`, `tests/story-reminder.test.mjs` |
| Epistemic catalog, evidence assembly & transcript scoring | 1 | `src/scribe/StoryReminderContext.mjs` | `StoryReminderService` | None | None | `tests/story-reminder.test.mjs` |
| 2-step Muse orchestration, validation & citations | 1 | `src/scribe/StoryReminderService.mjs` | `Router` | `spend_log` (`SpendStage.Muse`); reply-log JSONL | None | `tests/story-reminder.test.mjs` |
| `ReplyLogAction` (`MuseRemindPlan`, `MuseRemindPlanRepair`, `MuseRemindAnswer`, `MuseRemindAnswerRepair`) | 1 | `src/openrouter/ReplyLogAction.mjs` | `OpenRouterClient` / `ReplyLogReader` / `tests/reply-log.test.mjs` (`47 -> 51`) | Reply-log JSONL | None | `tests/reply-log.test.mjs`, `tests/story-reminder.test.mjs` |
| `src/scribe/` timer/file-count invariant (`20 -> 22`) | 1 | `src/scribe/StoryReminderContext.mjs`, `src/scribe/StoryReminderService.mjs` | `tests/scribe.test.mjs:1363` | None | None | `tests/scribe.test.mjs` |
| `POST /api/campaigns/:id/muse/remind` + `isLlmRoute` + `server.mjs` wiring | 2 | `src/http/Router.mjs`, `src/server.mjs` | `WorldsApi.museRemind` | None | `StoryReminderPanel` via `WorldsApp` | `tests/http.test.mjs` |
| `WorldsApi.museRemind` | 2 | `public/api.mjs` (`#assertPlainOptions`) | `WorldsApp` | None | `StoryReminderPanel` | `tests/http.test.mjs`, `tests/ui.test.mjs` |
| Beat `Ask` button (rendered only when `onAskReminder !== null`) & `#chat-selection-bar` | 3 | `public/components/ChatView.mjs`, `public/index.html`, `public/styles.css` | `WorldsApp` -> `StoryReminderPanel.openWithQuote` | None | Ensemble + Solo transcript & `.chat-stage` | `tests/ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs` |
| Composer `Remind me` button | 3 | `public/components/ComposerBar.mjs` | `WorldsApp` -> `StoryReminderPanel.open` | None | `#composer-meta-row` (0px `< 640px` resting height) | `tests/ui.test.mjs`, `tests/flashback-ui.test.mjs` |
| `InspectorDrawer` `Escape` layering (`defaultPrevented` + `isOverlayAboveDrawerOpen`) | 3 | `public/components/InspectorDrawer.mjs` | `WorldsApp` | None | Prevents deadlock & double-close between z-index `60` modals, `45` reminder panel, and `40` drawer | `tests/ui.test.mjs` |
| Floating / full-screen `StoryReminderPanel` & `WorldsApp` wiring | 3 | `public/components/StoryReminderPanel.mjs`, `public/app.mjs`, `public/index.html`, `public/styles.css` | Browser user (`Escape` layering, view-switch close, shared `#jumpToTurn`, `#refreshHealth`, edit/delete/regen/reset/delete-campaign cleanup) | Browser RAM (`Map<campaignId, state>`) until page refresh or `Clear` | `z-index: 45` floating card (`>= 640px`) / full-screen overlay (`< 640px`) | `tests/ui.test.mjs` (`relativePaths` + `ShellMainElements`), `tests/library-ui.test.mjs`, `tests/builder-ui.test.mjs`, browser check |

---

## Task 1 — Store Transcript Helpers, Epistemic Context & 2-Step `StoryReminderService`

### Files to Create / Modify
- **Modify:** `src/store/SqliteStore.mjs`
- **Modify:** `src/openrouter/ReplyLogAction.mjs`
- **Create:** `src/scribe/StoryReminderContext.mjs`
- **Create:** `src/scribe/StoryReminderService.mjs`
- **Modify:** `tests/store.test.mjs`
- **Modify:** `tests/reply-log.test.mjs`
- **Modify:** `tests/scribe.test.mjs`
- **Create:** `tests/story-reminder.test.mjs`

### Exact Signatures & Values

#### 1.1 `src/store/SqliteStore.mjs`
Add frozen constants under `SqliteStore.Settings.Transcript` (reusing existing `TurnRole` import at `SqliteStore.mjs:68` and `#validateNonEmptyString` at `SqliteStore.mjs:9946`):
- `DefaultRadius: 2`, `MinRadius: 0`, `MaxRadius: 10`, `BeatBatchSize: 400`.
- SQL constants (using same-timeline `radius` rows before/after target so a present-day turn immediately following a multi-turn flashback still receives its `radius` prior present-day turns):
  - `SelectTargetTurnSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND id = ?`
  - `SelectPresentBeforeSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id IS NULL AND seq < ? ORDER BY seq DESC LIMIT ?`
  - `SelectPresentAfterSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id IS NULL AND seq > ? ORDER BY seq ASC LIMIT ?`
  - `SelectFlashbackBeforeSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id = ? AND seq < ? ORDER BY seq DESC LIMIT ?`
  - `SelectFlashbackAfterSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? AND flashback_id = ? AND seq > ? ORDER BY seq ASC LIMIT ?`
  - `SelectAllTranscriptTurnsSql`: `SELECT id, seq, role, mode, scene_number, flashback_id, raw_text, witness_ids_json, scene_state_before_json FROM turns WHERE campaign_id = ? ORDER BY seq ASC`
- Shared private helper `#hydrateTranscriptTurns(turnRows)` (called by both `getTurnContextWindow` and `listTranscriptTurns`, zero single-caller private helpers):
  - Batches beat queries in slices of `400` turn IDs: `SELECT id, turn_id, seq, speaker_type, character_id, speaker_name, text, witness_ids_json, mind_packet_json, scene_line FROM beats WHERE turn_id IN (...) ORDER BY turn_id ASC, seq ASC`.
  - Maps each beat to frozen `{ id, turnId, seq: Number(row.seq), speakerType: row.speaker_type, characterId: row.character_id, speakerName: row.speaker_name, text: row.text, witnessIds: JSON.parse(row.witness_ids_json), thoughts: parsedMindPacket?.thoughts ?? null, sceneLine: row.scene_line === 1 }`.
  - Maps each turn row to frozen `{ id: row.id, seq: Number(row.seq), role: row.role, mode: row.mode, sceneNumber: Number(row.scene_number), flashbackId: row.flashback_id, rawText: row.raw_text, witnessIds: JSON.parse(row.witness_ids_json), sceneStateBefore: row.role === TurnRole.User && row.scene_state_before_json !== null ? JSON.parse(row.scene_state_before_json) : null, beats: Object.freeze(beatsByTurnId.get(row.id) ?? []) }`.
- Public methods:
  - `getTurnContextWindow(campaignId, turnId, radius = SqliteStore.Settings.Transcript.DefaultRadius)`:
    - Validates `campaignId` and `turnId` via `#validateNonEmptyString`; validates `radius` is an integer in `[0, 10]` (non-number -> `TypeError`, out-of-range/non-integer -> `RangeError`).
    - Returns `null` if target turn does not exist in `campaignId`.
    - When `radius > 0`, queries `beforeRows` (reversed to ascending) and `afterRows` matching `targetRow.flashback_id` (`IS NULL` vs `= ?`), combines `[...beforeRows.reverse(), targetRow, ...afterRows]`, hydrates via `#hydrateTranscriptTurns`, and returns `Object.freeze({ targetTurn, turns })`.
  - `listTranscriptTurns(campaignId)`:
    - Validates `campaignId` via `#validateNonEmptyString`.
    - Returns `Object.freeze(this.#hydrateTranscriptTurns(rows))`.

#### 1.2 `src/openrouter/ReplyLogAction.mjs`
- Add 4 entries to `ReplyLogAction`, `ReplyLogAction.AllValues`, and `ReplyLogAction.label(value)`:
  - `MuseRemindPlan: 'muse_remind_plan'` -> `'Muse Remind Plan'`
  - `MuseRemindPlanRepair: 'muse_remind_plan_repair'` -> `'Muse Remind Plan Repair'`
  - `MuseRemindAnswer: 'muse_remind_answer'` -> `'Muse Remind Answer'`
  - `MuseRemindAnswerRepair: 'muse_remind_answer_repair'` -> `'Muse Remind Answer Repair'`
- Update `tests/reply-log.test.mjs`: `ExpectedActionCount: 51` and verify all 4 labels.

#### 1.3 `src/scribe/StoryReminderContext.mjs`
Single exported class `StoryReminderContext` with frozen `Settings` constants and pure static methods:
- **`StoryReminderContext.loadSnapshot({ store, scribeService, campaign, quote = null, includeSecrets = false })`**
  - Strict plain-object / allowed-keys / symbol-key `TypeError` validation.
  - Resolves:
    - `isEnsemble = CampaignTypeProfile.for(campaign.campaignType).runsScribe === true`
    - `allCharacters`: via `scribeService.listAllCharacters(campaign.id)` (or paginated `store.listCharacters` fallback).
    - `playerCharacter`: non-archived character matching `campaign.playerCharacterId`, else `null`.
    - `playerDomains`: normalized lowercase `Set<string>` from `playerCharacter?.knowledgeDomains ?? []`.
    - `scribeState`: if `isEnsemble`, `const { state } = scribeService.loadState(campaign.id)`; else `null`.
    - `playerSubjectId`: if `scribeState !== null && playerCharacter !== null`, resolve surviving subject ID via `ScribeKnowledge.survivor(scribeState, playerCharacter.scribeSubjectId)` when `scribeSubjectId` is non-empty, else unique normalized name match among surviving `Character` subjects (mirroring `ScribeKnowledge.buildSubjectDomains`).
    - `playerKnowerRefs`: when `playerCharacter === null`, `[]`; otherwise `[{ kind: EntityRefKind.Character, ref: playerCharacter.id }]` plus (when `playerSubjectId !== null`) `{ kind: EntityRefKind.Subject, ref: playerSubjectId }`.
    - `allTranscriptTurns = store.listTranscriptTurns(campaign.id)` and `turnsById` / `turnsBySeq` maps.
    - `contextWindow`: if `quote?.turnId` is a non-empty string, `store.getTurnContextWindow(campaign.id, quote.turnId, 2)` (may be `null` if deleted/missing); else `null`.
    - **Visibility helpers (exact Draft 2 Section 5.2.1 rules):**
      - `isBeatVisible(turn, beat)`: when `includeSecrets` -> `true`; reject `PlayerMessageReader.isAwayStoredBeat(turn, beat)`; when `playerCharacter === null` -> `true`; when `isEnsemble` -> `Array.isArray(beat.witnessIds) && beat.witnessIds.includes(playerCharacter.id)`; when Solo -> `!Array.isArray(beat.witnessIds) || beat.witnessIds.length === 0 || beat.witnessIds.includes(playerCharacter.id)`.
      - Quoted-turn exception on `contextWindow.targetTurn` ONLY: when `quote?.beatId` is provided, exempt that exact beat (still stripping `thoughts` in spoiler-free mode and rejecting `isAwayStoredBeat`); when `quote?.beatId` is null, exempt non-away beats on `targetTurn` (still stripping `thoughts`). Neighbor turns in `contextWindow.turns` (`seq !== targetTurn.seq`) remain strictly `isBeatVisible`.
      - `visibleTurnIdBySeq`: `Map<number, string>` containing every turn with >= 1 `isBeatVisible` beat (or witnessed `rawText` fallback when `beats.length === 0`), plus `contextWindow.targetTurn` when valid (`!== null`), or all turns when `includeSecrets === true`.
      - **Glossary (`store.listAllGlossaryEntries(campaign.id)`):** filter to entries with visible `definition` OR (`deepNotes` when `knownBy` includes `playerCharacter?.id` or `knowledgeDomains` intersects `playerDomains`) in spoiler-free mode; all non-empty entries (with `secretNotes`) in secrets mode.
      - **Scribe Book (Ensemble):**
        - Exclude `Removed` facts and `fact.ended?.reason === ScribeReplay.Settings.MigratedRetireReason`; suppress legacy `belonging`/`relation` when `campaign.worldStateMigratedAt !== null`.
        - In spoiler-free mode: include `InForce`, `Replaced`, `Ended`, `Expired` facts (exclude `Reported`/`Disputed`) where 3-arg `ScribeKnowledge.knows(scribeState, playerSubjectId, fact)` is `true`. Independently check `fact.ended?.cite`/`position` (or replacing fact via `knows`): if unwitnessed, present fact as current without `ended.reason`/replacement. Hide invisible `aka` aliases matching `StorySlice`. For `threads`, check opening visibility via `turnsById` witness check + `ScribeKnowledge.covering` fallback; for closed threads, independently check `thread.closed.cite`/`position` — if unwitnessed, present as `(open)` without `thread.closed.how`. Nights/scenes: open or player-attended only. Player overrules via `PlayerOverrules.lines(scribeState)` and `scribeState.operatorStatements ?? []`.
        - In secrets mode: all surviving subjects (all aliases), all non-`Removed` facts (excluding migrated/suppressed; tag non-player-known as `(hidden)` and `Disputed`/`Reported` as `(unverified)`), all open/closed threads with `closed.how`, all nights/scenes, plus `PlayerOverrules.lines(scribeState)` and `scribeState.operatorStatements ?? []`.
      - **World State (`store.worldState`, Ensemble):**
        - Multi-page collection across all pages using exact per-method allowed option keys (matching `WorldStateSlice.#collectAllPages` at `WorldStateSlice.mjs:193-206`):
          - `store.worldState.listItems(campaign.id, { status: WorldStateStore.Settings.AllStatusFilter, page, pageSize: WorldStateStore.Settings.MaxPageSize })` (reads `result.items`)
          - `store.worldState.listRelationships(campaign.id, { includeFaded: true, page, pageSize: WorldStateStore.Settings.MaxPageSize })` (reads `result.relationships`)
          - `store.worldState.listPacts(campaign.id, { status: WorldStateStore.Settings.AllStatusFilter, page, pageSize: WorldStateStore.Settings.MaxPageSize })` (reads `result.pacts`)
        - In spoiler-free mode: apply `WorldStateSlice` visibility & owner/knower rules independently per item, per pact, per relationship root `R#`, AND independently per child facet `RF#` and milestone `RM#` (directional `R#`: owner = `from` only, NEVER `to`; check `knowers` against both `EntityRefKind.Character` and `EntityRefKind.Subject` in `playerKnowerRefs`).
      - **Cast & Encounter NPCs:**
        - Determine `introducedCharacterIds` and `introducedNpcHandles` from visible turns (`characterId` / `speakerName`), visible Scribe subjects/facts/scenes, and visible World State rows; include current-scene `presentIds`/`remoteIds` and active/remote Encounter NPCs **only when** `includeSecrets === true || !isEnsemble || playerCharacter === null || presentIds.includes(playerCharacter.id) || remoteIds.includes(playerCharacter.id)` (preventing leaks during NPC-only flashbacks or unwitnessed Ensemble cut-aways).
        - Skip encounter NPCs with `mergedIntoCharacterId !== null`.
        - In spoiler-free mode: `playerCharacter` gets full `PlayerCardFields` + `card.hiddenFeatures` + `store.loadCurrentCardEntries(campaign.id, [playerCharacter.id])`. Other Cast members appear ONLY if in `introducedCharacterIds`, with observable appearance fields (`age, hair, eyes, height, body, face, features`), `speakingStyle`/`speakingQuirks` if witnessed speaking, and `card.hiddenFeatures` ONLY when `card.hiddenFeaturesKnownBy` includes `playerCharacter?.id` — NEVER `scenario`, `characterNote`, psychology, `card_entries`, or `brain_summaries`. Encounter NPCs appear ONLY if in `introducedNpcHandles`, with observable fields only (NEVER `wants`, `limit`, `knowledgeDomains`).
        - In secrets mode: all Cast (full `card` + `hiddenFeatures` + `store.loadCurrentCardEntries` + `store.loadBrainSummaries` loaded for matched Cast in Step 2), all non-merged NPCs (with `wants`, `limit`, `knowledgeDomains`), and all `campaignHooks = store.listCampaignHooks(campaign.id)`.
- **`StoryReminderContext.buildCatalog(snapshot, { budget, fixedTokens })`**
  - Builds `<catalog>` lines with typed prefixes `G:<id>`, `C:<id>` (annotated `(S:<subjectId>)` when linked in Ensemble), `N:<handle>`, `S:<id>` (unlinked surviving subjects), `I:<code>`, `P:<code>`, `T:<id>`, and (when `includeSecrets`) `H:<code>`, trimming lowest-priority lines cleanly to stay inside `budget`.
- **`StoryReminderContext.buildEvidence(snapshot, { plan, quote, question })`**
  - Merges Step 1's parsed picks (`plan`, which may be `null` on fallback) with deterministic direct matches from `quote?.text`, `quote?.speakerName`, and `question` (using `GlossaryMatcher.matchesEntry`, normalized entity/alias matching, and non-stopword tokens length `>= 4`).
  - Loads full formatted `<retrieved_lore>` blocks (Glossary, Cast — loading `store.loadCurrentCardEntries` / `store.loadBrainSummaries` in secrets mode for matched Cast — NPCs, Book subjects with active + historical facts, World State items/relationships with facets & milestones/pacts, Threads, Nights, `PlayerOverrules.lines(scribeState)` + `scribeState.operatorStatements`, and Hooks in secrets mode) with priority tags for budget trimming.
  - Scores all turns in `snapshot.allTranscriptTurns` outside `localContextTurnIds` (`+3` multi-word phrase, `+2` Step 1 search term / picked entity name, `+1` fallback token), picks top `12` (`(score DESC, seq DESC)`), orders chronologically (`seq ASC`), snaps long turns to `1,600` chars around the highest-scoring match window, and returns `{ localContextLines, retrievedLoreBlocks, matchedTurnEntries }`.

#### 1.4 `src/scribe/StoryReminderService.mjs`
Single exported class `StoryReminderService`:
- `static Settings`: frozen constants (`PlanMaxTokensCap: 500`, `AnswerMaxTokensCap: 1400`, `MaxQuestionLength: 2000`, `MaxQuoteLength: 12000`, `MaxExchangesInPrompt: 20`, `MaxGlossaryPicks: 10`, `MaxSubjectPicks: 10`, `MaxWorldStatePicks: 12`, `MaxThreadPicks: 8`, `MaxHookPicks: 8`, `MaxSearchTerms: 8`, `DefaultQuoteQuestion`, tags, allowed keys, error messages with ZERO `"Muse"` wording).
- `constructor({ store, client = null, scribeService, modelProvider = null, modelCatalog = null } = {})` with strict plain-object / allowed-keys / symbol-key `TypeError` validation.
- `static assertRemindInput(input)`: validates plain object, no symbols, allowed keys `['question', 'quote', 'includeSecrets', 'exchanges']`; validates `question` (`null | undefined | string`, `<= 2000`), `quote` (`null | undefined` or plain object with allowed keys `['text', 'turnId', 'beatId', 'speakerName']`, trimmed `text` length `1..12000`), requires at least one of non-blank `question` or non-null `quote` (`RangeError`), validates `includeSecrets` (`boolean`), validates `exchanges` array items (`{ question: string, quoteText: string | null, answer: non-empty string, includedSecrets: boolean }`).
- `static parseLookupPlan(rawText)`: returns `null` ONLY when zero recognized tags (`glossary`, `subjects`, `world_state`, `threads`, `hooks`, `search_terms`) exist; otherwise returns frozen plan object with typed-prefix-preserving capped arrays.
- `static parseAnswer(rawText)`: extracts first non-empty `<answer>...</answer>`, else `null`.
- `static extractCitations(answerText, visibleTurnIdBySeq)`: deduplicated in order of first appearance, matches `#(\d+)`, skips `#0` and any `seq` absent from `visibleTurnIdBySeq`, returns frozen `Array<{ seq: number, turnId: string }>`.
- `async ask(options = {})`:
  - Strict option check (`['campaignId', 'question', 'quote', 'includeSecrets', 'exchanges', 'signal']`), `assertRemindInput`, `AbortError.requireSignal`, campaign lookup.
  - Filters `<prior_qa>` to last `20` exchanges, dropping every `includedSecrets === true` exchange whenever `includeSecrets === false`.
  - Runs `StoryReminderContext.loadSnapshot(...)`.
  - Step 1 (`PlanPrompt` + `ContentGuidance.logicLines()`, `PlanMaxTokensCap: 500`, `RefusalRouter.run`, `ReplyLogAction.MuseRemindPlan`, 1-shot `FormatRepair` on `MuseRemindPlanRepair` only when `parseLookupPlan` returns `null` on non-empty non-truncated output; graceful `null` fallback to deterministic matching if repair still yields `null`).
  - Evidence assembly via `StoryReminderContext.buildEvidence(...)`.
  - Step 2 (`AnswerPrompt` tailored for `includeSecrets: false` vs `true` + `ContentGuidance.logicLines()`, `AnswerMaxTokensCap: 1400`, `RefusalRouter.run`, budget trimming dropping lowest-scored `<matching_turns>` first then oldest historical lore while keeping mandatory `<campaign>`, `<quote>`, `<local_context>`, `<prior_qa>`, `<question>`, `ReplyLogAction.MuseRemindAnswer`, 1-shot `FormatRepair` on `MuseRemindAnswerRepair`; throws `Could not get an answer.` if still `null`).
  - Returns `Object.freeze({ answer, includedSecrets, citations })`.

### Breaking Tests for Task 1
- `tests/store.test.mjs`: `getTurnContextWindow` (present-day radius including across an intervening flashback, flashback isolation, `characterId`/`thoughts`/`sceneLine`/`sceneStateBefore` User-only hydration, missing turn `null`, invalid args `TypeError`/`RangeError`) and `listTranscriptTurns` (ascending order, multi-turn beats hydration, empty campaign).
- `tests/reply-log.test.mjs`: `ExpectedActionCount: 51` + labels for all 4 new actions.
- `tests/scribe.test.mjs`: update `ExpectedFileCount` (`line 1363`) from `19` to `22` (verifying zero background timers across all 22 `src/scribe/*.mjs` files).
- `tests/story-reminder.test.mjs` (new, real-shape multi-scene Ensemble + Solo fixtures):
  1. **Zero-leak spoiler-free test (`includeSecrets: false`):** verifies NONE of `secretPremise`, glossary `secretNotes`, unqualified `deepNotes`, secret-only glossary entries, unintroduced Cast cards/aliases (including during NPC-only flashbacks), non-player Cast `scenario`/`characterNote`/psychology/`card_entries`/`brain_summaries`, unknown `card.hiddenFeatures`, unintroduced/merged Encounter NPCs or NPC `wants`/`limit`, `campaign_hooks`, hidden Scribe facts, unwitnessed `fact.ended.reason` / `thread.closed.how`, `MigratedRetireReason` facts, hidden `I#`/`P#`/`R#`, hidden `RF#`/`RM#` under a `public` `R#` root (including directional `to`-viewer check), Ensemble empty-`witnessIds` cut-away scenes, away `@Cast:` beats on `User` turns (`sceneStateBefore`), `mindPacket.thoughts`, or prior `includedSecrets: true` exchanges appear in Step 1 `<catalog>`, Step 2 prompt, or returned `citations`.
  2. **Secrets-mode test (`includeSecrets: true`):** verifies all GM canon above IS surfaced (with `(hidden)` / `GM Secret:` markers, `H:` hooks, `loadCurrentCardEntries`, `loadBrainSummaries`, `thoughts`, `PlayerOverrules.lines`, and multi-page World State `> 50` rows using exact per-method filter options).
  3. **2-step lookup + Solo (`runsScribe: false`) & null-`playerCharacter` test:** indirect metaphor quote ("a stone like that... Dorn") resolved by Step 1 `<search_terms>` + `<glossary>` + `<subjects>` (`C:`/`N:`) across older Solo turns with verified `#turn` citations.
  4. **Resilience & edge cases:** valid empty Step 1 tags skip `FormatRepair`; broken Step 1 triggers `MuseRemindPlanRepair` and falls back deterministically if repair fails; Step 2 `FormatRepair` (`MuseRemindAnswerRepair`); hallucinated/unwitnessed `#999` citations stripped; flashback quoted-turn exception (exempting only the quoted beat, still hiding an away `@Cast:` beat on the same `User` turn); deleted `quote.turnId` (`getTurnContextWindow === null`) graceful fallback; `RequestBudget` trimming order; `RefusalRouter` fallback to `logicFallback`; zero `"Muse"` wording in thrown errors; strict `TypeError`/`RangeError` on unknown/symbol keys (`quote.turnSeq` rejected).

### Task 1 Serial Verification Suites
- `tests/story-reminder.test.mjs`, `tests/store.test.mjs`, `tests/reply-log.test.mjs`, `tests/scribe.test.mjs`, `tests/muse.test.mjs`.

---

## Task 2 — HTTP Route, Server Wiring & Client API

### Files to Modify
- `src/http/Router.mjs`
- `src/server.mjs`
- `public/api.mjs`
- `tests/http.test.mjs`

### Exact Signatures & Values

#### 2.1 `src/http/Router.mjs`
- Import `StoryReminderService` from `../scribe/StoryReminderService.mjs`.
- Extend `Router.#Muse` (`Router.mjs:538`) frozen constants:
  - `RemindSegment: 'remind'`
  - `RemindLabel: 'museRemind'`
  - `RemindKeys: Object.freeze(['question', 'quote', 'includeSecrets', 'exchanges'])`
  - `StatusServiceUnavailable: 503`
  - `BadReminderService: 'storyReminderService must be null or provide ask().'`
  - `ReminderUnavailable: 'Story reminder service is not available.'`
- Constructor (`Router.mjs:1245`): accept optional `storyReminderService = null`; validate non-null has `typeof storyReminderService.ask === 'function'` (else `TypeError`), store on `#storyReminderService`. (Leaving default `null` keeps every existing `new Router(...)` call in `tests/http.test.mjs` intact.)
- `isLlmRoute` (`Router.mjs:1700`): add `segments[Router.#Muse.SubRouteIndex] === Router.#Muse.RemindSegment` inside the `Router.#Muse.Segment` branch so it enforces `RateLimiter.Bucket.Llm`.
- Route handler right beside `/muse/replies` & `/muse/discuss` (`Router.mjs:4621`):
  - Matches `segments.length === 5 && segments[3] === 'muse' && segments[4] === 'remind'`.
  - Method !== `POST` -> `405`.
  - If `this.#storyReminderService === null` -> `503` (`{ error: Router.#Muse.ReminderUnavailable }`).
  - `const campaign = this.#requireCampaign(campaignId)`.
  - `const body = await Security.readJsonBody(request, { allowEmpty: true })`.
  - `this.#assertAllowedKeys(body, Router.#Muse.RemindKeys, Router.#Muse.RemindLabel)`.
  - `StoryReminderService.assertRemindInput({ question, quote, includeSecrets, exchanges })` (`TypeError`/`RangeError` -> `400`).
  - No flashback `409` gate (works in present-day play AND in any flashback, including NPC-only flashbacks).
  - `this.#assertModelsAvailable(campaignId, Router.#Muse.AvailabilityOptions)` (dead `muse` -> `409`; dead `muse` never blocks `/turns`).
  - `this.#withCampaignLock(campaignId, { exclusive: false }, async () => this.#runWithAbortController(request, response, async (signal) => { if (campaign.campaignType !== CampaignType.Solo) { await this.#awaitCampaignBookkeeping(campaignId, { signal }); } return await this.#storyReminderService.ask({ campaignId, question, quote, includeSecrets, exchanges, signal }); }))`.
  - Responds `200` with `{ answer, includedSecrets, citations }`.

#### 2.2 `src/server.mjs`
- Import `StoryReminderService` from `./scribe/StoryReminderService.mjs`.
- Right after `museService` (`server.mjs:348`), construct:
  ```js
  const storyReminderService = new StoryReminderService({
    store: activeStore,
    client: activeClient,
    scribeService,
    modelCatalog: activeModelCatalog,
  });
  ```
- Pass `storyReminderService` into `new Router({ ..., storyReminderService })` (`server.mjs:436`).

#### 2.3 `public/api.mjs`
- Add `RemindPathSuffix: '/muse/remind'` under `WorldsApi.#Muse` and `MuseRemindKeys: Object.freeze(['question', 'quote', 'includeSecrets', 'exchanges', 'signal'])` + `MuseRemindContext: 'museRemind'` under `WorldsApi.#OptionValidation`.
- Add `async museRemind(campaignId, options = {})`:
  - Strict plain-object / allowed-keys / symbol-key `TypeError` check using the existing **`#assertPlainOptions`** helper (`api.mjs:1517`).
  - Sends `POST /api/campaigns/${encodeURIComponent(campaignId)}/muse/remind` with `{ question, quote, includeSecrets, exchanges }` and `{ signal }`.

### Breaking Tests for Task 2
- `tests/http.test.mjs`:
  - `GET /api/campaigns/:id/muse/remind` -> `405`.
  - Unknown body key or unknown `quote.turnSeq` key -> `400`; empty `question` + `null` `quote` -> `400`.
  - Unknown campaign ID -> `404`.
  - Missing `storyReminderService` (`null`) -> `503`.
  - Dead/unavailable `muse` model -> `409` on `/muse/remind`, while `POST /turns` still succeeds.
  - `RateLimiter.Bucket.Llm` rate limit enforcement -> `429`.
  - Allowed during an NPC-only flashback (`200`), contrasting `/muse/discuss` (`409`).
  - Ensemble & Solo end-to-end `200` returning `{ answer, includedSecrets, citations }` (and verifying `WorldsApi.museRemind` rejects unknown/symbol keys with `TypeError` and succeeds over HTTP).

### Task 2 Serial Verification Suites
- `tests/http.test.mjs`, `tests/story-reminder.test.mjs`, `tests/flashback-http.test.mjs`, `tests/muse.test.mjs`, `tests/ui.test.mjs`.

---

## Task 3 — Play UI Entry Points, Floating/Full-Screen `StoryReminderPanel`, `InspectorDrawer` `Escape` Layering & `WorldsApp` Integration

### Files to Create / Modify
- **Modify:** `public/index.html`
- **Modify:** `public/styles.css`
- **Modify:** `public/components/ChatView.mjs`
- **Modify:** `public/components/ComposerBar.mjs`
- **Modify:** `public/components/InspectorDrawer.mjs`
- **Create:** `public/components/StoryReminderPanel.mjs`
- **Modify:** `public/app.mjs`
- **Modify:** `tests/ui.test.mjs`

### Exact Signatures & Values

#### 3.1 `public/index.html`
- Inside `.chat-stage` (`index.html:55-58`), add right after `#chat-view`:
  ```html
  <div id="chat-selection-bar" class="chat-selection-bar is-hidden" role="region" aria-label="Selected passage"></div>
  ```
- Inside `#app` (`index.html:66`), right before `<div id="modal-root">`:
  ```html
  <section id="story-reminder-panel" class="story-reminder-panel is-hidden" role="dialog" aria-modal="false" aria-label="Story reminder"></section>
  ```

#### 3.2 `public/styles.css` (Tokens Only, Zero Raw Colors)
- `.chat-selection-bar`: anchored top-center inside `.chat-stage` (`position: absolute; top: var(--space-2); left: 50%; transform: translateX(-50%); z-index: 14; max-width: calc(100% - 2 * var(--space-4)); display: flex; align-items: center; gap: var(--space-2); padding: var(--space-1) var(--space-2); background-color: var(--bg-surface-elevated); border: 1px solid var(--border-strong); border-radius: var(--radius-pill); box-shadow: var(--shadow-md);`), with `.chat-selection-snippet` single-line ellipsis truncation.
- `.story-reminder-panel`:
  - Base (`< 640px` — covers full screen): `position: fixed; inset: 0; width: 100%; height: 100dvh; max-height: 100dvh; border-radius: 0; display: flex; flex-direction: column; background-color: var(--bg-drawer-solid); z-index: 45;`.
  - `@media (min-width: 640px)` (desktop floating card): `top: auto; left: auto; right: var(--space-4); bottom: var(--space-4); width: min(460px, calc(100vw - 2 * var(--space-4))); height: auto; max-height: min(680px, calc(100dvh - 88px)); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg);`.
- `.story-reminder-answer`, `.story-reminder-secret-answer`: `white-space: pre-wrap; overflow-wrap: anywhere;`.
- `.story-reminder-secret-block`: distinct left-accented nested card using existing tokens (`var(--bg-surface-elevated)`, `var(--border-strong)`).
- `.story-reminder-citation-btn`: compact pill button (`min-height: 32px`, `min-height: 44px` under `@media (pointer: coarse)`), visible `:focus-visible` ring.
- `.story-reminder-input-wrap::after, .story-reminder-input-wrap > .story-reminder-input`: capped `AutoGrowTextarea` (`min-height: 44px; max-height: clamp(100px, 20dvh, 180px);`, with `overflow: hidden` on `::after`).

#### 3.3 `public/components/ChatView.mjs`
- Extend constructor allowed keys with optional `onAskReminder = null` (function or null) and `selectionBarElement = null` (non-array object or null); strict `TypeError` checks.
- Add public `getLastTurnId()`: returns `this.#turns.length > 0 ? this.#turns[this.#turns.length - 1].id : null` (used by `WorldsApp` before full regenerate to invalidate stale `pendingQuote` on the replaced turn).
- Update `#appendHeaderActions(header, { turn, beats = null, beat = null, onEdit, canRegenerateBeat = false })`:
  - **Render `Ask` ONLY when `this.#onAskReminder !== null`** (preserves `tests/beat-regenerate-ui.test.mjs:1289-1292` where `onAskReminder` is omitted, and avoids dead no-op buttons!).
  - When rendered, place `Ask` ghost button (`ChatView.#AskButtonText = 'Ask'`, `aria-label` naming speaker or `turn #<seq>`) left of `Regenerate reply` / `Edit`.
  - Disable `Ask` when `!this.#hasCampaign || this.#isCardActionDisabled() || this.#editingTurnId !== null`.
  - In Ensemble (`beat !== null`): passes `{ text: beat.text.slice(0, 12000), turnId: turn.id, beatId: beat.id ?? null, turnSeq: turn.seq, speakerName }`.
  - In Solo (`beat === null`): joins all rendered beat texts (`beats.map(...)`, fallback `turn.rawText`, clamped to `12,000` chars) with speaker label, passing `beatId: beats.length === 1 ? (beats[0].id ?? null) : null`.
- In `#createCommittedBeatRow(beat, turnRole)`: stamp `data-beat-id` (when `beat.id` exists) and `data-speaker-name` on `.beat-row` so text selection inside multi-beat Solo turns resolves the exact beat and speaker.
- Selection bar logic (browser-safe & `FakeDomEnvironment`-safe):
  - Shared `#syncSelectionBar()` invoked on `selectionchange` (on `this.#documentRef`), `mouseup`, and `keyup` (on `this.#container`), and cleared via `#clearSelectionBar()` on `setCampaignActive(false)`, `setTurnsPage`, `startStreaming`, `startBeatRegenerating`, entering inline edit mode, and `destroy()` (removing all listeners).
  - Reads `const selection = this.#windowRef?.getSelection?.() ?? this.#documentRef?.getSelection?.() ?? null`.
  - Walks `.parentNode` only (never `.closest()`, `.parentElement`, or `node.nodeType === 1`, since `FakeElement` in `tests/ui.test.mjs:466-515` lacks `nodeType` — check `typeof node.getAttribute === 'function'` and `node.classList?.contains(...)`) from `selection.anchorNode` and `selection.focusNode` to find enclosing `.beat-text`, optional `.beat-row`, and `[data-turn-id]` inside `this.#container`; requires non-collapsed non-empty trimmed text and identical `[data-turn-id]` for anchor and focus.
  - Snapshots `this.#pendingSelectionQuote` and renders snippet + `Ask about selection` button inside `#selectionBarElement`.
  - Attaches `mousedown` listener calling `event.preventDefault()` on `#selectionBarElement` so browser selection never collapses before `click`.
  - Clicking `Ask about selection` invokes `this.#onAskReminder(snapshot)`, clears `#pendingSelectionQuote`, calls `selection?.removeAllRanges?.()`, and hides `#selectionBarElement`.

#### 3.4 `public/components/ComposerBar.mjs`
- Add optional `onOpenReminder = null` to `#OptionValidation.AllowedKeys` (validated `null | function`).
- Add `#remindButton` (`id="composer-remind-btn"`, text `Remind me`) inside `#composer-meta-row` next to `#discussButton`.
- Add `#reminderHasHistory = false` and public `setReminderHasHistory(hasHistory)` updating `#updateControls()` (setting `.is-active` on `#remindButton` and contributing to `hasActiveToolState` for `#composer-tools-badge`).
- `#remindButton.disabled = this.#isInputBlocked() || this.#onOpenReminder === null` (remains enabled during active flashbacks, including NPC-only flashbacks, while respecting streaming/flashback-submitting/no-campaign/unwired states).
- Clicking `#remindButton` collapses `#mobileToolsOpen` on `< 640px` (notifying `onMobileToolsOpenChange?.(false)`) and invokes `this.#onOpenReminder?.()`.

#### 3.5 `public/components/InspectorDrawer.mjs`
- In `#escapeHandler` (`InspectorDrawer.mjs:1479-1507`):
  - Return immediately if `event.defaultPrevented`.
  - Call `event.preventDefault()` whenever `InspectorDrawer` handles `Escape` (migration modal, restructure modal, or closing the drawer).
  - Keep `callbacks.isBlockingModalOpen` strictly for z-index `60+` modals (`CharacterModal`, `AvatarEditorModal`, `SceneImageModal`).
  - Support optional `callbacks.isOverlayAboveDrawerOpen` (default `null`) checked **after** `this.#migrationState.modalOpen` and `this.#relationsSubTab.handleEscape()`, right before `this.setOpen(false)` — preventing BOTH the z-index `60` migration-modal deadlock and the `StoryReminderPanel` + `InspectorDrawer` double-close!

#### 3.6 `public/components/StoryReminderPanel.mjs` (New, 1 Top-Level Export)
- Strict plain-object / allowed-keys / symbol-key constructor validation: `{ container, documentRef, onAsk, onJumpToTurn, onOpenChange = null, onHistoryChange = null }`.
- In-memory state: `#stateByCampaign = new Map()` (`campaignId -> { pendingQuote, exchanges }`), `#activeCampaignId = null`, `#open = false`, `#loading = false`, `#loadingSource = null`, `#abortController = null`, `#requestSeq = 0`, `#busyExternal = false`.
- Public methods:
  - `isOpen()`, `hasHistory(campaignId = this.#activeCampaignId)`
  - `setOpen(open)` (shows/hides without clearing; aborts in-flight request on close; notifies `onOpenChange`)
  - `open()` (opens panel, focuses `#story-reminder-input`)
  - `openWithQuote(quote)` (sets `pendingQuote`, preserves `exchanges`, opens panel, focuses `#story-reminder-input`)
  - `setCampaign(campaignId)` (aborts in-flight request, resets `#busyExternal = false`, closes panel, swaps active pointer to `#stateByCampaign` entry, notifies `onHistoryChange`)
  - `clearCampaign(campaignId)` (deletes from `#stateByCampaign`, resets current view if active, notifies `onHistoryChange`)
  - `invalidateTurnQuote(turnId)` (clears `pendingQuote` if `pendingQuote?.turnId === turnId`)
  - `setExternalBusy(busy)` (disables submit buttons while a story turn is streaming)
  - `destroy()` (aborts in-flight request and removes listeners)
- Wire serialization (Draft 2 Section 6.2):
  - Projects `quote` strictly as `{ text: quote.text.slice(0, 12000), turnId: quote.turnId, beatId: quote.beatId, speakerName: quote.speakerName }` (no `turnSeq`).
  - Serializes `exchanges` keeping base `includedSecrets: false`, plus an extra `{ ..., answer: e.secretElaboration.answer, includedSecrets: true }` entry when `e.secretElaboration !== null`.
  - Clicking **`Elaborate with secrets`** on exchange `k` sends `{ question: e.question, quote: projected(e.quote), includeSecrets: true, exchanges: serialized(exchanges.slice(0, k + 1)), signal }`, shows `Elaborating...` on that button, keeps `Cancel` enabled, suppresses `AlertBanner` on abort, and attaches `e.secretElaboration = { answer, citations }` rendered via `BeatTextFormatter.renderRichInto`.
  - Uses `AutoGrowTextarea.build(...)` + `AutoGrowTextarea.sync(...)` for `#story-reminder-input` (`Enter` = Ask, `Shift+Enter` = newline), `AlertBanner` + `ErrorText.of(error)` for errors, and `#turn` citation pills invoking `onJumpToTurn({ turnId, turnSeq: seq, beatId: null })`.
  - Avoid any 3/4/6/8-digit `#NNN` literal in strings/placeholders (so `tests/ui.test.mjs:1784` `rawHexColorPattern` never trips).

#### 3.7 `public/app.mjs`
- Null-safe mount: query `#story-reminder-panel` and `#chat-selection-bar`; construct `StoryReminderPanel` only when `#story-reminder-panel !== null`, and pass `onAskReminder` to `ChatView` and `onOpenReminder` to `ComposerBar` **only** when `this.#storyReminderPanel !== null` (preserving all 4 sibling UI test shells and `beat-regenerate-ui.test.mjs`).
- Extract shared `async #jumpToTurn({ turnId, turnSeq, beatId, closeInspector = false, closeReminderOnMobile = false })` reused by both `InspectorDrawer` (`closeInspector: true`) and `StoryReminderPanel` (`closeReminderOnMobile: true`: closes reminder panel without clearing when `this.#windowRef?.matchMedia?.('(max-width: 639px)')?.matches === true`).
- `onAsk`: guards `activeCampaignId` + `campaignLoadSeq`, calls `this.#api.museRemind(...)`, then calls `await this.#refreshHealth()` so `#spend-badge` updates immediately.
- `Escape` layering:
  - Attach dynamic `#reminderKeydownListener` ONLY while `StoryReminderPanel.isOpen()`, remove on close and `destroy()` (zero baseline `keydown` count overhead).
  - Yield in `#reminderKeydownListener` if `event.defaultPrevented`, `(this.#modalRoot?.children.length ?? 0) > 0`, `this.#chatView.isLightboxOpen()`, or `this.#documentRef.querySelector('.world-state-modal-backdrop') !== null`; when closing, call `event.preventDefault()`.
  - Pass `isOverlayAboveDrawerOpen: () => this.#storyReminderPanel?.isOpen() === true` to `InspectorDrawer` callbacks, and yield in `#mobileMenuKeydownListener` when `this.#storyReminderPanel?.isOpen() === true`.
- Full lifecycle sync:
  - `#enterWorkspaceView` (`app.mjs:3693`): call `this.#storyReminderPanel?.setOpen(false)` when entering `Library` or `Builder`.
  - Campaign switch: `this.#storyReminderPanel?.setCampaign(campaignId)`.
  - `resetCampaign` (`app.mjs:913`): call `this.#storyReminderPanel?.clearCampaign(targetCampaign.id)`.
  - `deleteCampaign` (`app.mjs:942-969`): call `this.#storyReminderPanel?.clearCampaign(targetCampaign.id)`, plus `this.#storyReminderPanel?.setCampaign(null)` when deleting the last remaining campaign.
  - `editTurn` (`app.mjs:1206`), `deleteLastTurnPair` (`app.mjs:1271`, both `deletedUserTurnId` and `deletedAssistantTurnId`), `regenerateTurn` (`app.mjs:5317`, capturing `previousLastTurnId = this.#chatView.getLastTurnId()` before `startView()`), and `regenerateBeat` (`app.mjs:5240`, `target.turnId`): call `this.#storyReminderPanel?.invalidateTurnQuote(...)`.
  - Streaming state: sync `this.#storyReminderPanel?.setExternalBusy(streaming)` alongside `this.#composerBar.setStreaming(streaming)` (and `setCampaign()` resets `#busyExternal = false` on mid-stream campaign switch).
  - `WorldsApp.destroy()` (`app.mjs:2754`): call `this.#storyReminderPanel?.destroy()` and remove `#reminderKeydownListener`.

### Breaking Tests for Task 3
- `tests/ui.test.mjs`:
  - Update `relativePaths` (`ui.test.mjs:1734`, alphabetically between `SceneStyleOptions.mjs` and `TimeOfDayOptions.mjs`) with `'components/StoryReminderPanel.mjs'` and `FakeDomConstants.ShellMainElements` (`ui.test.mjs:344`) with `['div', 'chat-selection-bar']` and `['section', 'story-reminder-panel']`.
  - Static audit verifies zero `.style`, zero `style=`, zero raw colors, zero `innerHTML`, zero emojis, 1 export per file, and new CSS selectors (`.chat-selection-bar`, `.story-reminder-panel`, `.story-reminder-secret-block`, `.story-reminder-citation-btn`).
  - `ChatView` tests: `Ask` button on Ensemble beat cards and Solo multi-beat turn cards (joining all beats, omitted when `onAskReminder === null`, disabled during editing/streaming/no campaign); `.chat-selection-bar` `.parentNode` walk (no `nodeType`), same-turn check, `mousedown` `preventDefault()`, click emit & clear, edit/regen/page-load cleanup, `destroy()` listener cleanup; `getLastTurnId()`.
  - `ComposerBar` tests: `Remind me` button enabled inside NPC-only flashback, disabled when `onOpenReminder === null` or streaming, collapses mobile `Tools` tray on click, `setReminderHasHistory(true)` activates `#composer-tools-badge`, strict `TypeError` on unknown keys.
  - `StoryReminderPanel`, `InspectorDrawer` & `WorldsApp` tests: open with quote -> `Explain this` & `Ask` -> wire projection omits `turnSeq` -> `Elaborate with secrets` sends exact serialized exchanges & renders nested `With secrets` via `BeatTextFormatter.renderRichInto` -> `Cancel` aborts both ask and elaboration without error banner -> `Close` preserves thread until `Clear` -> per-campaign memory isolation -> clickable `#turn` citation jumps via `#jumpToTurn` (minimizing panel on `< 640px` without clearing) -> `Escape` layering (both orderings: `ReminderPanel` before `InspectorDrawer` and `InspectorDrawer` before `ReminderPanel`, verifying zero double-close and zero deadlock when `.world-state-modal-backdrop` is open, `getDocumentListenerCount('keydown')` clean) -> view switch to `Builder`/`Library` closes panel without clearing -> `#refreshHealth` called -> `editTurn`/`deleteLastTurnPair`/`regenerateTurn`/`resetCampaign`/`deleteCampaign` cleanup -> `WorldsApp.destroy()` cleanup -> strict `TypeError` on unknown constructor keys.
- Sibling regression suites: `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/builder-ui.test.mjs`.
- Real-browser verification on scratch DB copy (desktop `1440 x 900` + phone `360 x 800`), or noted if local server lacks DB-path env override without banned inline bootstrap.

### Task 3 Serial Verification Suites
- `tests/ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/http.test.mjs`.

---

## Adversarial Plan Review Changelog (`Gemini Neon (High)`, 2026-12-26)

All 3 High, 3 Medium, 3 Low, and 1 Nit findings verified against the codebase and cured in Draft 2:
- **H1:** Split `WorldStateStore` pagination into exact per-method option keys (`listItems`: `status`, `listRelationships`: `includeFaded`, `listPacts`: `status`) matching `WorldStateSlice.#collectAllPages`.
- **H2:** Render `ChatView` `Ask` button only when `onAskReminder !== null` (and pass `onAskReminder` from `WorldsApp` only when `#story-reminder-panel` exists), keeping `tests/beat-regenerate-ui.test.mjs:1289-1292` green.
- **H3:** Added `InspectorDrawer.mjs` to Task 3 (`event.defaultPrevented` + `event.preventDefault()` + `isOverlayAboveDrawerOpen` checked after migration/restructure modals) eliminating both the z-index `60` deadlock and the `StoryReminderPanel` + `InspectorDrawer` double-close.
- **M1:** Gated current-scene Cast/NPC inclusion in spoiler-free Ensemble mode on player presence, and guarded `playerKnowerRefs` for `playerCharacter === null`.
- **M2:** Replaced nonexistent `state.overrules` with `PlayerOverrules.lines(scribeState)` + `scribeState.operatorStatements ?? []`.
- **M3:** Added `resetCampaign`, last-campaign `deleteCampaign`, `WorldsApp.destroy()`, `ChatView.getLastTurnId()` for `regenerateTurn`, and `#busyExternal = false` reset in `setCampaign`.
- **L1–L3 & N1:** Corrected `public/api.mjs` helper name to `#assertPlainOptions`; tightened `ComposerBar` `#remindButton.disabled` and `ChatView` selection-bar clears; added `rawHexColorPattern` and `FakeElement` `nodeType` guard notes; switched `getTurnContextWindow` to same-timeline `radius` rows before/after target so present-day turns after a flashback keep prior present-day neighbors.
