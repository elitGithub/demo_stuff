# AI Architecture Alignment — 4-Wave Implementation Plan

Date: 2026-12-16
Spec: [2026-12-16-ai-architecture-alignment-design.md](../specs/2026-12-16-ai-architecture-alignment-design.md)
Ledger: [RP-TUNING-LEDGER.md](../../RP-TUNING-LEDGER.md) (`#31`, folding `#30`)

## Execution & Gate Protocol

- 7 tasks across 4 complete producer+consumer waves (A1, A2, B1, C1, C2, D1, D2).
- Every task follows: Implementer subagent -> `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` (exit 0, zero hits) + orchestrator diff check -> Fresh adversarial reviewer -> Orchestrator verifies every claim -> Fix Medium+ / code-law hits + scoped re-review -> Advance to next task.
- All tests use isolated in-memory or temporary SQLite databases (never `local/worlds.sqlite`).

---

## Wave A — Live Protocol Defaults, Single Length Owner & Routing Enforcement

### Task A1 — Live Protocol Defaults & Legacy Stock Upgrade (Schema v17)

**Files:**
- `src/store/RuleDefaults.mjs` — add instance `byId(ruleId)` returning the matching default rule definition or `null`.
- `src/store/enums/SceneStyle.mjs` — add frozen `LegacyDefaults` table containing exact known pre-Wave-3 stock strings (`banter`, `tension`, `explicit`, `emotional`) for safe migration detection without touching operator-authored text.
- `src/store/CampaignProtocolCopy.mjs` — support `customized` / `textCustomized` flags when inserting campaign styles and rules; inherit global overrides only where globally customized.
- `src/store/schema.sql` — add `customized INTEGER NOT NULL DEFAULT 0 CHECK (customized IN (0, 1))` to `campaign_scene_styles` and `text_customized INTEGER NOT NULL DEFAULT 0 CHECK (text_customized IN (0, 1))` to `campaign_rules`.
- `src/store/SchemaUpgrades.mjs` — bump `Latest` to `17`; add v17 migration:
  - Add `campaign_scene_styles.customized` and `campaign_rules.text_customized`.
  - Clean global `settings.sceneStyles`: drop keys whose value matches current `SceneStyle.Defaults[style]` or `SceneStyle.LegacyDefaults[style]` (keep genuine custom edits as overrides).
  - Update `campaign_scene_styles`: rows matching current default or `LegacyDefaults` become current `SceneStyle.Defaults[style]` with `customized = 0`; other custom texts become `customized = 1`.
  - Update `campaign_rules`: rows matching current `roleplay-rules.json` text or known legacy stock text become current default text with `text_customized = 0`; other custom texts become `text_customized = 1`.
- `src/store/SqliteStore.mjs` —
  - `getSettings()`: merge `{ ...SceneStyle.Defaults, ...savedOverrides }`.
  - `updateSettings()`: persist only style keys that differ from `SceneStyle.Defaults` (store `{}` or delete key when matching default).
  - Campaign style/rule reads: return live `SceneStyle.Defaults[style]` when `customized === 0` and live `this.#ruleDefaults.byId(ruleId).text` when `text_customized === 0` (preserving `enabled` toggles independently of `text_customized`).
  - Campaign style/rule writes: set `customized = 1` / `text_customized = 1` when text differs from live default, and `0` when text matches live default (so "Reset to defaults" restores live inheritance).
- `src/http/Router.mjs` — keep `GET /api/campaigns/:id/protocol` returning flat `sceneStyles: { [style]: text }` plus `customizedStyles` metadata and per-rule `textCustomized`; support resetting global `sceneStyles` to defaults.
- **Tests to break it:** `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`:
  - Existing DB with pre-Wave-3 `banter` (`"Keep replies short..."`) in global `settings` AND in an existing campaign upgrades cleanly to live `SceneStyle.Defaults.banter` with `customized = 0`.
  - Custom operator-edited `banter` survives v17 migration untouched with `customized = 1`.
  - Toggling a campaign rule's `enabled` flag leaves `text_customized = 0` so live rule wording still propagates.
  - Brand-new campaign created after v17 inherits live defaults and does not copy stale global stock strings.

### Task A2 — Single Length Owner, Perspective Split & `<pacing>` / Player-Addressed Routing

**Files:**
- `src/engine/ProseGuidance.mjs` —
  - Replace paragraph-only tables with word-anchored targets:
    - Solo `Narrator`: `compact` (`1–2 paragraphs (~120–200 words)`), `standard` (`2–3 paragraphs (~250–380 words)`), `detailed` (`3–5 full paragraphs (~400–580 words)`), `novelistic` (`5–8 rich paragraphs (~650–900 words)`).
    - Ensemble `Narrator` when cast follows (`hasCastResponders: true`): `compact` (`1 short paragraph (~50–90 words)`), `standard` (`1 paragraph (~80–130 words)`), `detailed` (`1–2 paragraphs (~110–190 words)`), `novelistic` (`2 paragraphs (~180–260 words)`).
    - Ensemble `Narrator` when `narrator_only` / walk-on heavy (`hasCastResponders: false`): `compact` (`1–2 paragraphs (~120–200 words)`), `standard` (`2–3 paragraphs (~220–340 words)`), `detailed` (`3–4 full paragraphs (~320–460 words)`), `novelistic` (`4–6 rich paragraphs (~480–700 words)`).
    - Ensemble `CharacterBrain` scaled by speaker count (`1` vs `2` vs `3+`):
      - `1`: `compact` `1–2 short (~80–140w)`, `standard` `1–2 full (~140–220w)`, `detailed` `2–3 full (~210–320w)`, `novelistic` `3–4 rich (~320–460w)`.
      - `2`: `compact` `1 (~60–100w)`, `standard` `1–2 (~100–160w)`, `detailed` `1–2 full (~140–220w)`, `novelistic` `2–3 (~220–320w)`.
      - `3+`: `compact` `1 crisp (~45–80w)`, `standard` `1–2 short (~70–115w)`, `detailed` `1–2 crisp (~95–155w)`, `novelistic` `2 (~150–220w)`.
- `src/engine/ToneBlock.mjs` — add explicit hierarchy rule: scene style and campaign tone steer mood/voice only and never override the `[Stage note]` length target.
- `src/engine/Director.mjs` —
  - Add `FullGroup: 'full_group'` to `Director.Settings.Pacing` and `ValidValues`.
  - Define exact `<pacing>` rules in Ensemble Director prompt (`narrator_only`, `focused_one` = 1, `intimate_deep` = 1–2, `group_banter` = 2–3, `full_group` = all present on whole-party shocks).
  - Add player-addressed rule: every present/remote character the player directly names/addresses MUST receive a `<direction>`.
  - Make `<narrator>` explicitly optional: leave empty (`<narrator/>`) on pure cast-to-player dialogue in an established room with no walk-ons or physical/environmental shifts.
  - Pass `addressedCastIds` and `maxResponders` to `SceneRoster.applyPlan` at `Director.mjs:2014`.
- `src/engine/SceneRoster.mjs` —
  - Add `FullGroup: 'full_group'` and frozen pacing ceilings (`NarratorOnly: 0`, `FocusedOne: 1`, `IntimateDeep: 2`, `GroupBanter: 3`, `FullGroup: Infinity`).
  - Add deterministic `findAddressedCastIds({ playerText, characters, participantIds })` using normalized cast names/aliases (excluding private thoughts).
  - Enforce pacing ceiling + player-addressed protection in `applyPlan`:
    - `walkOnDirections` stay enabled even on `narrator_only`.
    - When player is present and addresses present/remote cast members, preserve all addressed cast members first (even raising effective cap above `pacingCap`, up to `maxResponders`), and synthesize minimal `{ characterId, reacting: 'player', beatGoal: '' }` fallback entries for any addressed present cast member omitted by Director.
    - Return `effectiveResponderCap` on the roster result for `TurnEngine`.
- `src/engine/Narrator.mjs` —
  - Accept `hasCastResponders = false` (boolean) in `buildMessages`/`narrate`.
  - When Ensemble and `hasCastResponders === true`, use the framing length target and add explicit rule: describe ONLY physical environment, world effects, and walk-ons — never narrate named cast facial expressions or emotional reactions.
- `src/engine/CharacterBrain.mjs` —
  - Accept `speakerCount = 1` (positive integer) in `buildMessages`/`reply` and look up speaker-scaled length targets from `ProseGuidance`.
  - Add cross-beat perspective rule: build on Narrator/earlier speakers without re-inventorying shared object counts, aromas, or room descriptions; react directly through `{characterName}`'s own senses, impulse, perspective, and voice.
- `src/engine/TurnEngine.mjs` —
  - Compute `addressedCastIds` from non-private `inSceneUserTurnLines` and pass `addressedCastIds` + `maxResponders` into both `SceneRoster.applyPlan` sites (`:1632`, `:2280`).
  - Pass `hasCastResponders` to `Narrator.narrate` and `speakerCount` to `CharacterBrain.reply` (initial planned count, updated to `completed + queued` for `<next>` additions).
  - Enforce `queue.length + completedCastReplies < effectiveResponderCap` on `<next>` handoffs (`:3638-3659`).
- **Tests to break it:** `tests/scene-roster.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`:
  - `focused_one` with 4 `<direction>` tags clamps to 1 when player addressed nobody; preserves both when player explicitly addressed 2 characters; synthesizes fallback if Director omitted an addressed present character.
  - `narrator_only` keeps `walkOnDirections`; cutaway (player absent) drops cast; in-scene player addressing a cast member preserves them.
  - Empty `<narrator/>` on pure dialogue skips `composer`.
  - `<next>` handoff cannot exceed `effectiveResponderCap`.
  - `ProseGuidance` emits word-anchored targets for Solo and speaker-scaled targets for 1 / 2 / 3+ Ensemble speakers, plus perspective rule and Narrator `hasCastResponders` boundary.

---

## Wave B — 4-Channel Memory & Live Character Brain (Schema v18)

### Task B1 — Current-Scene History, `<thoughts>` Anchor, Chronological `<witnessed_memory>` & Scene-Break Auto Brain Rounds

**Files:**
- `src/store/schema.sql` — add `brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1))` to `campaigns`, and `scene_number INTEGER CHECK (scene_number IS NULL OR scene_number >= 1)` to `brain_summaries`.
- `src/store/SchemaUpgrades.mjs` — bump `Latest` to `18`; add v18 migration adding `campaigns.brain_auto_apply` and `brain_summaries.scene_number`.
- `src/store/SqliteStore.mjs` —
  - Global setting `brainRoundAutoApply` (default `true`), whitelisted in `updateSettings`.
  - Campaign column `brainAutoApply` (nullable boolean, inherits global `brainRoundAutoApply`), whitelisted in `createCampaign`/`updateCampaign`.
  - Split `#checkSummaryCharacter` (allows both `Main` and `Recurring` non-player non-archived cast) from `#checkRoundCharacter` (`Main` only). Allow `saveBrainSummary` / `rewriteBrainSummary` with optional `sceneNumber` and nullable `roundCharacterId` for Recurring summary-only entries (check FK / schema nullability on `brain_summaries.round_character_id`!).
  - Add `applyBrainRoundMutationsDirectly(...)` (or auto-apply path inside `finishBrainRoundCharacter`) applying `add`/`replace`/`retire` to `card_entries` in a transaction while recording the audit round as `completed`/`applied` (zero pending `ProposalsWaiting`).
- `src/engine/HistoryWindow.mjs` —
  - Retain full `<thoughts>` + `<reply>` + `<next>` on up to the character's **last 3 own turns** that have non-empty `mindPacket.thoughts` (not only `isLatestOwn`).
- `src/engine/CharacterBrain.mjs` —
  - Accept `witnessedMemory = ''` in `buildMessages`/`reply`; inject `<witnessed_memory>...</witnessed_memory>` in `system` right after `<story_state>` when non-empty.
  - In `voiceFewShotMessages`, include a brief 1-sentence `<thoughts>` and `<next>none</next>` around `<reply>` so the model always sees a valid `<thoughts>/<reply>/<next>` exemplar on Turn 1 of a new scene.
- `src/brain/BrainRoundService.mjs` —
  - Add `runForScene({ campaignId, sceneNumber, characterIds, autoApply, signal })`:
    - Collects turns from `sceneNumber` witnessed by each character; skips any character with 0 witnessed turns in that scene.
    - For `Recurring` characters: generates/stores chronological `brain_summaries` entry with `sceneNumber` only (never touches `card_entries` or `brain_reads`).
    - For `Main` characters: generates/stores chronological `brain_summaries` entry with `sceneNumber` AND runs Brain Round `<lorebook>` update (auto-applying when `autoApply === true`, creating proposals when `false`).
- `src/engine/TurnEngine.mjs` & `src/server.mjs` —
  - Accept optional `brainRoundService = null` in `TurnEngine` constructor; wire from `src/server.mjs`.
  - Pass **`currentSceneTurns` only** (`priorTurns.filter(t => t.sceneNumber === nextState.sceneNumber)`) to `CharacterBrain` history (matching Ensemble `Narrator`).
  - Load `store.loadBrainSummaries(character.id)`, filter out summaries overlapping `currentSceneTurns` (`summary.sceneNumber === nextState.sceneNumber` or `summary.toSeq >= firstCurrentSceneSeq`), format oldest-to-newest (budgeted, dropping oldest first under budget pressure), and pass as `witnessedMemory` into `CharacterBrain`.
  - In `#scheduleBookkeeping`, when `sceneChanged === true` (`previousSceneNumber !== nextState.sceneNumber`) and `brainRoundService !== null`, run `brainRoundService.runForScene` for participating Main + Recurring cast of `previousSceneNumber` right after `Scribe` / `BookPassService`.
- `src/http/Router.mjs` & `public/` UI — whitelist `brainRoundAutoApply` in settings and `brainAutoApply` in campaigns; add toggle in Inspector Settings & Campaign Modal.
- **Tests to break it:** `tests/brain.test.mjs`, `tests/engine.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`:
  - `CharacterBrain` receives ONLY `currentSceneTurns` (prior scene turns excluded from `historyMessages`) and receives chronological `<witnessed_memory>` from prior scenes in oldest-to-newest order.
  - Last 3 own turns with `<thoughts>` retain `<thoughts>` in `HistoryWindow`; voice calibration includes `<thoughts>`.
  - Scene transition triggers `brainRoundService.runForScene` in bookkeeping: Main gets auto-applied `<lorebook>` + `brain_summaries`; Recurring gets `brain_summaries` only without throwing; `autoApply: false` creates proposals instead.
  - `regenerateLastTurn` aborts in-flight scene-break bookkeeping cleanly without corrupting state.

---

## Wave C — 3-Tier Knowledge Depth RAG (Schema v19)

### Task C1 — Glossary 3-Tier Schema Rebuild, Store, Domain-Gated Matcher & Director NPC Domains

**Files:**
- `src/store/schema.sql` & `src/store/SchemaUpgrades.mjs` — bump `Latest` to `19`:
  - Full SQLite table rebuild of `glossary_entries` adding `deep_notes TEXT NOT NULL DEFAULT ''`, `knowledge_domains_json TEXT NOT NULL DEFAULT '[]'`, `known_by_json TEXT NOT NULL DEFAULT '[]'`, and updated `CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)`.
  - Add `knowledge_domains_json TEXT NOT NULL DEFAULT '[]'` to `characters` and `encounter_npcs`.
- `src/store/SqliteStore.mjs` —
  - Normalize domain tags (trimmed lowercase deduplicated strings) and `knownBy` character ID arrays.
  - Whitelist `deepNotes`, `knowledgeDomains`, `knownBy` in `GlossaryAllowedKeys`, `createGlossaryEntry`, `updateGlossaryEntry`, `listGlossaryEntries` (including `deep_notes` in search).
  - Whitelist `knowledgeDomains` in character CRUD and `NpcCreateKeys`, `NpcUpdateKeys`, `WizardOpeningNpcKeys`.
- `src/engine/GlossaryMatcher.mjs` —
  - Allow empty `definition` when `deepNotes` or `secretNotes` is non-empty.
  - `selectForCharacter({ entries, haystackText, characterId, characterDomains, budget, usedTokens })`: emit common `definition` (if non-empty); append `Deep knowledge: ...` ONLY when `characterId` is in `knownBy` OR `knowledgeDomains` intersects `characterDomains`; omit specialist-only entries (`definition === ''`) entirely for unqualified characters; never emit `secretNotes`.
  - `selectForNarrator(...)` & `selectForDirector(...)`: emit labeled tiers (common, `Deep knowledge [domains: ...]: ...`, `GM Secret: ...`).
- `src/engine/EncounterNpcRoster.mjs` — parse `knowledge` attribute on `<npc_add>` / `<npc_update>`, persist `knowledgeDomains`, and render `Knowledge: <domains | common only>` in `<active_encounters>` / `<remote_encounters>`.
- `src/engine/Director.mjs` — pass campaign's active glossary domain vocabulary into Director prompt; add `knowledge="{comma-separated domains or blank}"` attribute guidance on `<npc_add>` / `<npc_update>`.
- `src/engine/Narrator.mjs` — add explicit rule restricting `[Deep knowledge]` glossary lore to NPCs whose `Knowledge:` domains match.
- `src/engine/TurnEngine.mjs` — forward `characterId` and `characterDomains` into `GlossaryMatcher.selectForCharacter` in `#assembleBudgetedContext`, and pass glossary domain vocabulary into `Director.planTurn`.
- **Tests to break it:** `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/store.test.mjs`:
  - Specialist-only glossary entry (empty `definition`, non-empty `deepNotes`, `knowledgeDomains: ['arcane']`) saves in SQLite, is visible to Taryn (`arcane`), and completely omitted from Morwen (`military`).
  - Two-tier entry gives Morwen common `definition` only and Taryn `definition` + `Deep knowledge`.
  - Director `<npc_add knowledge="arcane, nobility">` persists to `encounter_npcs` and renders `Knowledge: arcane, nobility` in Narrator `<active_encounters>`.

### Task C2 — Knowledge Depth Templates, Generator, HTTP Routes & UI

**Files:**
- `src/store/WorldTemplate.mjs`, `src/store/CharacterTemplate.mjs`, `src/store/BuilderDraft.mjs`, `src/import/ZetaPlotImporter.mjs` — whitelist and round-trip `deepNotes`, `knowledgeDomains`, `knownBy` (defaulting to `''` / `[]` for legacy data).
- `src/generator/CampaignGeneratorService.mjs` — include `deepNotes` and `knowledgeDomains` in `generateGlossary`, `generateCast`, and `#formatGlossaryContext`.
- `src/http/Router.mjs` — validate `deepNotes`, `knowledgeDomains`, `knownBy` on glossary, character, encounter NPC, and template routes.
- `public/components/` — expose `Deep / Specialist Notes`, `Knowledge Domains`, and `Specific Cast Knowers` in Glossary modal/builder and `Knowledge Domains` on Character modal/sheet.
- **Tests to break it:** `tests/http.test.mjs`, `tests/generator.test.mjs`, `tests/library-store.test.mjs`, `tests/ui.test.mjs`.

---

## Wave D — Card Visibility, Dynamic Concealment, Pedant Scoping & Transport Contracts (Schema v20)

### Task D1 — Card Visibility (`hiddenFeatures`) & Scribe Dynamic `CONCEALED` Narrowing

**Files:**
- `src/store/CharacterCard.mjs` —
  - Add `HiddenFeatures: 'hiddenFeatures'` to `CharacterCard.Field`, `AppearanceFields`, and `TextFields`.
  - Add `hiddenFeaturesKnownBy` as a dedicated validated string-array field alongside `speechExamples` (NOT in `TextFields` or `AppearanceFields`).
- `src/scribe/CardFiling.mjs` —
  - Set `features` slot to `hidden: false`.
  - Add `hiddenFeatures` slot (`category: Feature`, `kind: List`, `hidden: true`); resolve `hiddenFeaturesKnownBy` character IDs to subject IDs — pass `audience: [...subjectIds]` ONLY when `>= 1` subject resolves, omit `audience` when empty.
- `src/store/SchemaUpgrades.mjs` — bump `Latest` to `20`: for existing campaigns, widen Turn-0 (`position === 0`) card-filed `features` facts matching `card.features` via `ScribeLogCore.Ruling.Widen` (`to: Everyone`) so visible gear stops false-flagging teammates immediately.
- `src/store/SqliteStore.mjs` — exclude `hiddenFeatures` from `BrainRound` `Field` proposal mutations.
- `src/scribe/ScribeAnswer.mjs` — add `Type.Conceal = 'Conceal'` and `ConcealedWord = 'CONCEALED:'` in `Readers.CHANGES` (`F12 | Label | category | CONCEALED: reason | #n`).
- `src/scribe/ScribeLogCore.mjs` — add `Ruling.ConcealFact = 'ConcealFact'` (distinct from `ScribeAnswer.Type.Conceal`); validate `fact` + non-empty `knowers` subject IDs; update `editExpected` to check `earlier.audience`.
- `src/scribe/ScribeReplay.mjs` —
  - Handle `Conceal` and `ConcealFact` (resolving `ScribeReplay.follow(links, operation.fact)`): set `fact.hidden = true`, `fact.audience = [...knowers]`, `fact.widened = null`, `fact.told = []`.
  - Ensure chronological replay precedence between `Conceal`/`ConcealFact`, `Told`, and `Widen` (process `Widen` and `ConcealFact` in entry order so a later `Conceal` supersedes an earlier `Widen` and a later `Widen` supersedes an earlier `Conceal`).
  - Update `succeed` (`Change`/`Refine`) to preserve `audience: named.audience ?? null` alongside `hidden: named.hidden`.
  - Include `ScribeAnswer.Type.Conceal` in dependency producers (`:1578`).
- `src/scribe/ScribeOperationFilter.mjs` — add `ScribeAnswer.Type.Conceal` to `LabeledOperationTypes`; do NOT block concealed visibility on pinned facts (`PinnedProtectedTypes`) and do NOT drop pre-existing absent knowers.
- `src/scribe/ScribeIntakeAdapter.mjs` & `src/scribe/ScribeService.mjs` — snapshot `existingKnowers` deterministically at intake for `Conceal` ops (`[fact.subject, ...currentKnowersOrSceneParticipants]`); update `describeChanges` to compare `earlier.audience`; add `concealFact` operator method.
- `src/scribe/ScribeAnalyzer.mjs` & `src/scribe/BookPassService.mjs` — document `CONCEALED:` in `=== CHANGES` prompts and add `ScribeAnswer.Type.Conceal` to `BookPassService.Settings.AllowedTypes`.
- **Tests to break it:** `tests/scribe.test.mjs`, `tests/book-pass.test.mjs`, `tests/store.test.mjs`:
  - Lysandra crest scenario end-to-end: public `role: noblewoman` -> `CONCEALED:` -> Frost/party still know (`ScribeKnowledge.knows === true`), Bellford newcomer & omniscient Narrator do NOT know (`StorySlice` hides it), Pedant flags leak if newcomer mentions it -> subsequent `TOLD` reveals it to newcomer only.
  - `Refine`/`Change` on a concealed fact preserves `audience`.
  - `Widen` before `Conceal` is superseded by `Conceal`; `Widen` after `Conceal` widens cleanly.
  - `CardFiling` files `features` as `hidden: false` and `hiddenFeatures` with empty `knownBy` (no `audience` key) vs. populated `knownBy` (`audience: [...]`).
  - v20 upgrade widens Turn-0 `features` without touching `position > 0` hidden facts.

### Task D2 — Pedant `DOES NOT KNOW` Scoping, Logic-Stage Token Caps, `OpenRouterClient` Fallback Visibility & UI

**Files:**
- `src/scribe/PedantService.mjs` —
  - Compute `relevantSubjectIds` **before** building `unknownPairs`, and filter `DOES NOT KNOW:` strictly to `relevantSubjectIds` (matching `SUBJECT ROSTER`, keeping `ledgerFacts` aligned).
  - Raise `MaxReasoningHeadroom` from `1500` to `4000` (`1500 + 4000 = 5500` total when reasoning enabled).
- `src/scribe/ScribeService.mjs`, `src/scribe/BookPassService.mjs`, `src/brain/BrainRoundService.mjs` —
  - Use stage-sized `MaxOutputTokens: 2500` + `MaxReasoningHeadroom: 2000` (4,500 cap) instead of passing raw prose `replyReserve` (`10,500`) to `ScribeService`.
- `src/openrouter/ReplyLogAction.mjs` — add `ReasoningFallback: 'reasoning_fallback'`.
- `src/openrouter/OpenRouterClient.mjs` —
  - In `#completeInternal()`, when Attempt 1 exhausts `max_tokens` with empty visible text (`finishReason === 'length'`) and retries at `reasoning: 'none'`: log `ServerLog.warn('openrouter.reasoning_fallback', ...)`, record `action: ReplyLogAction.ReasoningFallback` in `ReplyLog`, and return `reasoningFallback: true, fallbackFromReasoning: normalizedReasoning` on the result object (default `reasoningFallback: false, fallbackFromReasoning: null` on normal completions).
  - In `stream()`, log `ServerLog.warn` if mandatory-reasoning retry triggers.
- `src/http/Router.mjs` & `public/components/` —
  - Wire `POST /api/campaigns/:id/book/conceal` (CSRF-protected) for manual `ConcealFact` on any active fact.
  - Validate `hiddenFeatures` and `hiddenFeaturesKnownBy` in card routes.
  - Expose `Hidden features` + `Known by` in Character modal/sheet and `Conceal` action in Inspector Book.
- **Tests to break it:** `tests/scribe.test.mjs`, `tests/openrouter.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`:
  - Absent unmentioned NPC hidden fact (`Tralliska the Gray`) is excluded from Pedant `DOES NOT KNOW`.
  - `ScribeService` passes capped `maxTokens: 2500, maxReasoningHeadroom: 2000` (never `10500`).
  - `OpenRouterClient.complete` returns `reasoningFallback: true`, logs `ServerLog.warn`, and tags `ReplyLog` retry with `reasoning_fallback`.
  - HTTP conceal endpoint narrows fact to selected knowers and rejects invalid CSRF / unknown fact / empty knowers.
