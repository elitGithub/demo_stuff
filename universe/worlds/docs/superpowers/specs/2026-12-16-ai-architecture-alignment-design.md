# AI Architecture Alignment — Cross-Layer Design Specification

Date: 2026-12-16
Scope: `universe/worlds`
Evidence base: `local/echoes-of-eldoria-ensemble-f6827d13.tar` (*Finally Unsealed* Turns 27–53, *Free Use Utopia* Turns 15–31, *Common Sense Reality* Turns 92–120, *Echoes of Eldoria (Solo)*, *Real.apk* Turns 3–55) and codebase audit.

## 1. Problem Statement & Core Principle

Playtest logs exposed two opposite symptoms caused by the same architectural flaw — **layers ignoring each other's contracts**:

- **Ensemble (*Finally Unsealed*) wastes tokens and words:** 1,247–2,127 visible words per turn (364w avg / 580w peak per cast member), 62k–64k prompt tokens per `mind` call (\$2.42 of \$2.79 total spend), all 4 cast `<lorebook>` blocks frozen at Turn 1, `<thoughts>` dropped on 34/63 calls, `Director` ignoring its own `<pacing>focused_one</pacing>` on 7/8 turns, `Narrator` running on 17/17 turns and narrating cast reactions before cast brains run, `Pedant` hitting `finishReason: length` on 13/30 calls with silent `reasoning: none` fallback, and `Scribe` burning up to 9,207 completion tokens for a 349-word update.
- **Solo (`Free Use Utopia`, `Common Sense Reality`, `Echoes of Eldoria (Solo)`) is clipped and short:** 180–350w on `deepseek-v4.1-flash-1017` vs. 514w on `gemini-3.8-flash` (`Real.apk`), driven by stale pre-Wave-3 `banter` text (`"Keep replies short... keep descriptions brief"`) silently copied from global SQLite `settings` into every campaign, competing length/tone cues, and paragraph-only targets without word-range anchors.

**Design invariant:** Every seam is designed end-to-end across **Producer -> Consumer -> Persistence -> UI/Defaults -> Verification** and shipped as complete producer+consumer waves so no layer can silently ignore another.

---

## 2. Cross-Layer Contract Matrix

| Seam | Producer(s) | Consumer(s) | Persistence / Schema | Verification |
|---|---|---|---|---|
| **1A. 4-Channel Memory** | `TurnEngine` (scene-break hook), `BrainRoundService` (auto-apply + `brain_summaries`), `ScribeService` / `BookPassService`, `HistoryWindow` | `CharacterBrain`, `Narrator`, `Director` (`SceneWants`) | `campaigns` / `settings` (`brainAutoApply`), `brain_summaries`, `card_entries` | `PedantService` + engine/brain tests |
| **1B. Knowledge Depth RAG** | `Director` (`<npc_add>`/`<npc_update>` `knowledge`), `GlossaryModal` / `CharacterModal` / `CampaignGeneratorService` | `GlossaryMatcher`, `CharacterBrain`, `Narrator`, `EncounterNpcRoster` | `glossary_entries` (`deep_notes`, `knowledge_domains_json`, `known_by_json`), `characters` (`knowledge_domains_json`), `encounter_npcs` (`knowledge_domains_json`) | Glossary gating + NPC domain tests |
| **2. Routing, `<pacing>` & Narrator Gate** | `Director` (`<pacing>`, optional `<narrator/>`, `<direction>`) | `SceneRoster`, `TurnEngine` (player-addressed protection, pacing clamp, conditional `composer`, budgeted `<next>`), `Narrator` | None (in-turn pipeline) | Engine routing + player-addressed tests |
| **3. Single Length Owner & Perspective Split** | `ProseGuidance` (word-anchored + speaker-scaled targets), `ToneBlock` (mood-only hierarchy) | `Narrator` (Solo + Ensemble), `CharacterBrain` (no scene-inventory re-tells, personal perspective) | None (uses existing `campaign.replyLength`) | ProseGuidance + prompt contract tests |
| **4. Live Protocol Defaults** | `SceneStyle.Defaults`, `roleplay-rules.json` | `SqliteStore`, `CampaignProtocolCopy`, `TurnEngine` | `campaign_scene_styles.customized`, `campaign_rules.customized`, `settings.sceneStyles` overrides-only + legacy stock migration | Upgrade + inheritance tests |
| **5. Dynamic Concealment, Pedant Scoping & Transport** | `CharacterCard` (`hiddenFeatures` + per-feature visibility), `CardFiling`, `ScribeAnalyzer` / `BookPassService` (`CONCEALED`), `OpenRouterClient` | `ScribeReplay`, `ScribeKnowledge`, `StorySlice`, `PedantService`, `ScribeService` | `card_json` (`hiddenFeatures` / `featureVisibility`), Scribe log `Conceal` op | Scribe replay, Pedant scoping, OpenRouter fallback tests |

---

## 3. Detailed Architecture by Seam

### Seam 1A — 4-Channel Memory & Live Character Brain

Four memory channels have strict, non-overlapping responsibilities in Ensemble:

1. **Immediate Turn Transcript (`HistoryWindow`) — Current Scene Only:**
   - Both Ensemble `Narrator` AND Ensemble `CharacterBrain` (`Main` and `Recurring`) pass **`currentSceneTurns` only** (`priorTurns.filter(t => t.sceneNumber === nextState.sceneNumber)`) to `HistoryWindow.buildMessages`. Earlier scenes never enter raw chat history (eliminating cross-scene meshing and cutting `mind` input from ~64k tokens to ~8–15k).
   - Solo (`CampaignTypeProfile.crossSceneNarratorHistory === true`) retains cross-scene raw history (`SoloNarratorHistoryMaxTurns: 100`) because Solo does not run Scribe or Brain Rounds.
   - **`<thoughts>` Anchor Fix in `HistoryWindow.mjs`:**
     - Retain full `<thoughts>` + `<reply>` + `<next>` on the character's **last 3 own turns** that have non-empty `mindPacket.thoughts` (within the current scene), not just `isLatestOwn`. Older own turns remain `<reply>`-only.
     - In `CharacterBrain.buildMessages`, when `voiceExamples` are rendered as the few-shot voice calibration `assistant` message, wrap a minimal 1-sentence `<thoughts>` header before `<reply>` (and `<next>none</next>` after) so the model always sees a valid `<thoughts>/<reply>/<next>` exemplar even on Turn 1 of a new scene when `currentSceneTurns` is empty.

2. **Chronological Witnessed Episodes (`brain_summaries`) — Strictly Chronological, Separate from Topic RAG:**
   - Chronological order != semantic similarity. Prior-scene episodic recall is stored and injected strictly in chronological scene/turn order, never mixed into semantic/keyword glossary matching.
   - `TurnEngine` loads stored `brain_summaries` via `store.loadBrainSummaries(character.id)` (filtering out summaries overlapping `currentSceneTurns` so the current scene is never duplicated), formats them oldest-to-newest inside `<witnessed_memory>` (capped to the most recent `N` summaries that fit budget, default up to 12 scene summaries, dropping oldest first under budget pressure), and injects `<witnessed_memory>` into `CharacterBrain` `system` right after `<story_state>`.
   - Both **Main** and **Recurring** characters who participated in a closed scene receive a chronological `brain_summaries` entry for that scene.

3. **Character Brain Subjective State (`<lorebook>` = `card_entries` + `SceneWants`) — Auto-Updated at Scene Breaks:**
   - `TurnEngine` post-turn async bookkeeping (`#scheduleBookkeeping`) gains a **Scene-Break Brain Round** step right after `Scribe` and `BookPassService` whenever `sceneChanged === true` (closing `previousSceneNumber`):
     - Collects all non-player cast members (`Main` and `Recurring`) who witnessed at least 1 turn in the closed scene.
     - For **Recurring** participants: generates/stores the chronological `brain_summaries` entry for the closed scene only (no `<lorebook>` edits).
     - For **Main** participants: runs `BrainRoundService.runForScene({ campaignId, sceneNumber: previousSceneNumber, characterIds, autoApply, signal })` which (a) writes the chronological `brain_summaries` entry for the closed scene and (b) updates `<lorebook>` (`Status`, `Relationship`, `Want`, `Belief`, `Like`, `Dislike`, etc.).
   - **Auto-Apply Setting (`brainRoundAutoApply`):**
     - New boolean setting in global settings (default `true`, whitelisted in `Router.#SettingsAllowedKeys` and `SqliteStore.updateSettings`) with optional per-campaign override (`campaigns.brain_auto_apply`, nullable -> inherits global, whitelisted in `POST/PATCH /campaigns` and `SqliteStore.createCampaign`/`updateCampaign`).
     - When `true`, `BrainRoundService` applies `add`/`replace`/`retire` operations directly to `card_entries` (recording an audit round row as `applied` so changes remain inspectable and editable in Character Sheet, without blocking future rounds on `ProposalsWaiting`).
     - When `false`, existing manual proposal-approval flow is preserved unchanged.
     - Manual "Run Brain Round" button continues to work in both modes.
   - **Store, Recurring, Wiring & Rollback Contracts (Builder-Verified):**
     - Split `SqliteStore` validation: `#checkSummaryCharacter` allows both `Main` and `Recurring` non-player, non-archived cast for `saveBrainSummary`/`rewriteBrainSummary`, while `#checkRoundCharacter` stays `Main`-only for `card_entries` proposals/mutations. Add nullable `scene_number INTEGER` column to `brain_summaries` (v18); skip any character with 0 witnessed turns in the closed scene (`turn_count >= 1` invariant preserved). Recurring participants write `brain_summaries` only (never `brain_round_characters` proposals or `brain_reads.read_seq` updates).
     - Wire optional `brainRoundService = null` into `TurnEngine` constructor and pass `brainRoundService` from `src/server.mjs`.
     - Concurrency & abort: Scene-Break Brain Round runs inside `TurnEngine.#scheduleBookkeeping` (already awaited by `runTurn` and `Router.mjs` before manual `POST /brain/rounds`, aborted cleanly by `regenerateLastTurn`, and rejected with `BookkeepingConflictMessage` on `deleteLastTurnPair`).
     - Rollback semantics: Scene-Break Brain Round only runs for the **closed** `previousSceneNumber` (turns already finalized before the new scene starts). If the operator later edits or deletes turns in `previousSceneNumber`, `store.reportChangedTurns` deletes/stales affected `brain_summaries` and flags affected `card_entries` with `needs_review = 1` for operator inspection (non-destructive; no destructive auto-revert of `card_entries`).
   - **Downstream payoff:** `SceneWants` automatically supplies fresh post-scene `Want` entries to `Director`, and `<lorebook>` `Status` no longer stays frozen at Turn 1.

4. **Shared Objective Continuity (`Scribe` / `BookPass` -> `StorySlice` `<story_state>`):**
   - Keeps its role as witness-filtered objective facts, relations, and open threads.
   - `ScribeAnalyzer` / `BookPassService` receive a reminder not to duplicate static appearance card lines already owned by cards, and `StorySlice` remains witness-filtered per character.

---

### Seam 1B — Per-Character & Per-NPC Knowledge Depth RAG (`<glossary>`)

World knowledge (`<glossary>`) is topic-triggered and **gated by character/NPC knowledge depth**, separate from `<lorebook>` and `<witnessed_memory>`.

1. **Three Visibility Tiers on `glossary_entries`:**
   - `definition` (existing): **Common** world knowledge known to an ordinary resident of the world (may be empty if the entry is strictly specialist-only, provided `deep_notes` or `secret_notes` is non-empty). Because SQLite cannot alter a column `CHECK` constraint in place, `SchemaUpgrades` (v19) performs a full table rebuild of `glossary_entries` (`glossary_entries_new` -> copy -> drop -> rename -> recreate `idx_glossary_campaign_pos`) with `CHECK (length(trim(definition)) > 0 OR length(trim(deep_notes)) > 0 OR length(trim(secret_notes)) > 0)`.
   - `deep_notes` (new `TEXT NOT NULL DEFAULT ''`): **Specialist** knowledge on the topic (e.g., pre-Schism rune-circle geometry, court charter law, military logistics).
   - `knowledge_domains_json` (new `TEXT NOT NULL DEFAULT '[]'`): normalized lowercase domain tags that unlock `deep_notes` (e.g. `["arcane"]`, `["nobility", "law"]`, `["military"]`).
   - `known_by_json` (new `TEXT NOT NULL DEFAULT '[]'`): explicit `characterId` allowlist that unlocks `deep_notes` (and specialist-only entries) even without a matching domain tag.
   - `secret_notes` (existing): **GM / Director / Narrator only** — never sent to any `CharacterBrain`.
   - Update validators and whitelists across `SqliteStore` (`GlossaryAllowedKeys`, `createGlossaryEntry`, `updateGlossaryEntry`, `listGlossaryEntries` search including `deep_notes`), `GlossaryMatcher.#select` (allow empty `definition` when `deepNotes` or `secretNotes` is non-empty), `WorldTemplate` (`AllowedEntryKeys` + entry validator), and `Router` (`POST/PATCH /glossary`).

2. **Character & Non-Major NPC Knowledge Domains:**
   - `characters.knowledge_domains_json` (new `TEXT NOT NULL DEFAULT '[]'`): domain tags declared on each cast member (e.g. Taryn: `["arcane", "ruins"]`; Lysandra: `["nobility", "law", "trade"]`; Morwen: `["military", "tactics"]`; Sylphira: `["underworld", "traps"]`). Whitelisted across `SqliteStore`, `Router` character create/patch routes, `CharacterTemplate`, `BuilderDraft`, and `ZetaPlotImporter` (default `[]`).
   - `encounter_npcs.knowledge_domains_json` (new `TEXT NOT NULL DEFAULT '[]'`): **Director assigns `knowledge="..."` on `<npc_add>` and `<npc_update>`** when non-major NPCs / walk-ons arrive (comma-separated domain tags, or empty for ordinary common-knowledge civilians). Whitelisted in `SqliteStore` (`NpcCreateKeys`, `NpcUpdateKeys`, `WizardOpeningNpcKeys`) and `EncounterNpcRoster`.
   - `Director.mjs` receives the campaign's active glossary domain vocabulary (collected from `glossary_entries.knowledgeDomains`) so Director assigns matching domain tags consistently to arriving walk-ons/NPCs.

3. **Consumer Filtering (`GlossaryMatcher.mjs`, `EncounterNpcRoster.mjs`, `TurnEngine.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`):**
   - `TurnEngine.#assembleBudgetedContext` forwards `characterId` and `characterDomains` into `GlossaryMatcher.selectForCharacter`.
   - **`GlossaryMatcher.selectForCharacter({ entries, haystackText, characterId, characterDomains, budget, usedTokens })`:**
     - If an entry matches (or `alwaysActive`):
       - Include `definition` (if non-empty).
       - Include `Deep knowledge: <deepNotes>` **ONLY IF** `characterId` is in `entry.knownBy` OR `entry.knowledgeDomains` intersects `characterDomains`.
       - If `definition` is empty and the character does not qualify for `deepNotes`, **omit the entire entry** (neither Morwen nor any unqualified character sees specialist-only lore).
       - Never include `secretNotes`.
   - **`GlossaryMatcher.selectForNarrator(...)`:**
     - Emits clearly labeled tiers inside `<glossary>`: common text, `Deep knowledge [domains: ...]: ...`, and `GM Secret: ...`.
     - `EncounterNpcRoster.formatBlock` / `formatRemoteBlock` includes `Knowledge: <domains | common only>` on each active/remote NPC.
     - `Narrator` (Solo & Ensemble) receives an explicit rule: *"Only NPCs whose `Knowledge` domains match a `[Deep knowledge]` entry (or named specialists) know that specialist lore; ordinary walk-ons know common folklore only, and no NPC knows `GM Secret`."*
   - **`GlossaryMatcher.selectForDirector(...)`:** Sees all tiers + domain tags so Director can route knowledge and assign walk-on domains accurately.

4. **UI & Generator Support:**
   - Glossary editor modal: add `Deep / Specialist Notes`, `Knowledge Domains` (tag input with campaign suggestions), and `Specific Cast Knowers` checkboxes.
   - Character sheet / Builder modal: add `Knowledge Domains` field.
   - `CampaignGeneratorService.generateGlossary` & `generateCast`: populate `deepNotes` and `knowledgeDomains` when generating new campaigns.

---

### Seam 2 — Routing, `<pacing>`, Conditional Narrator & Player-Addressed Protection

1. **Binding `<pacing>` Modes (`Director.mjs` + `SceneRoster.mjs` + `TurnEngine.mjs`):**
   - Add `FullGroup: 'full_group'` to `Director.Settings.Pacing` alongside `narrator_only`, `focused_one`, `intimate_deep`, `group_banter`.
   - Define exact semantics in `Director` prompt **and** enforce ceilings in `SceneRoster` / `TurnEngine`:
     - `narrator_only`: `0` cast responders; `Narrator` runs.
     - `focused_one`: `1` cast responder (1-on-1 exchange or single character directly engaged).
     - `intimate_deep`: up to `2` cast responders (close personal/emotional/intimate beat).
     - `group_banter`: up to `3` cast responders (lively multi-character exchange; quiet characters stay quiet).
     - `full_group`: up to `maxResponders` / all present cast (reserved for whole-party shocks, reveals, or group-wide actions).

2. **Deterministic Player-Addressed Protection (`SceneRoster.mjs` / `TurnEngine.mjs`):**
   - Scan `inSceneUserTurnLines` (non-private player speech/actions) against present and remote cast names + aliases (using `CastNameMatcher` / `ScribeText.normaliseName`).
   - Collect `addressedCharacterIds` (every present/remote non-player cast member explicitly named or addressed by the player in this turn).
   - `Director` prompt rule: *"Every present/remote character the player directly names or addresses MUST receive a `<direction>` tag."*
   - **Single enforcement point across all 3 `SceneRoster.applyPlan` call sites** (`Director.mjs:2014`, `TurnEngine.mjs:1632`, `TurnEngine.mjs:2280`): pass `addressedCharacterIds` and `maxResponders` consistently into `SceneRoster.applyPlan` (updating `SceneRoster.Settings.Pacing` to include `full_group`).
   - **Code enforcement rules:**
     - Effective cast responder cap = `Math.min(maxResponders ?? Infinity, Math.max(pacingCap, addressedInDirections.length))`.
     - **`narrator_only` behavior:** `walkOnDirections` remain enabled on `narrator_only` (since `Narrator` voices walk-ons). On cutaway scenes where the player is absent, `0` cast responders run; when the player is present and explicitly addresses present cast member(s), those addressed cast responders are preserved (while `Narrator` still runs because `pacing === narrator_only`).
     - When trimming excess `<direction>` entries down to the effective cap, **always preserve `addressedCharacterIds` first** (in Director's order), then fill remaining slots with non-addressed responders in Director's order.
     - If a player explicitly addressed a present cast member whom Director completely omitted from `<direction>` (and the player is in-scene), append a minimal fallback responder entry (`reacting: 'player'`, `beatGoal: ''`) up to `maxResponders` so addressed NPCs never silently ghost the player.

3. **Conditional Ensemble `<narrator>` Gate (`Director.mjs` + `TurnEngine.mjs` + `Narrator.mjs`):**
   - `Director` Ensemble prompt explicitly defines when `<narrator>` is filled vs. empty (`<narrator></narrator>` or `<narrator/>`):
     - **Fill `<narrator>`** when: location/time changed, a physical world event or magic effect occurred, walk-ons act/arrive/depart, or `pacing === narrator_only`.
     - **Leave `<narrator>` empty** on pure cast-to-player dialogue/banter in an established room with no walk-ons and no environmental/physical shift.
   - `TurnEngine` (`shouldRunNarrator`) continues to skip `composer` when `<narrator>` is empty and no arrivals/walk-ons/narrator-only triggers exist — saving a full LLM call and 300+ words on pure dialogue turns.
   - When `Narrator` *does* run with cast responders following (`hasCastResponders === true`), `Narrator` receives an explicit boundary rule: *"Named cast responders follow immediately—describe ONLY the physical environment, world effects, and walk-ons; NEVER narrate named cast members' facial expressions, emotions, or reactions."*

4. **Budgeted `<next>` Handoff (`TurnEngine.mjs` + `CharacterBrain.mjs`):**
   - `CharacterBrain` `<next>` handoffs remain active for natural back-and-forth, **subject to the turn's effective responder cap**: `queue.length + completedCastReplies < effectiveResponderCap` and `countForTarget < settings.maxRepliesPerCharacter`. `<next>` can never silently blow past the pacing cap.
   - Pass `turnPacing` and `plannedResponderCount` into both `Narrator.buildMessages` and `CharacterBrain.buildMessages` (initial planned count for Narrator and queued brains; updated `completed + queued` count for any speaker dynamically appended via `<next>`).

---

### Seam 3 — Single Owner of Length & Cross-Beat Perspective Split

1. **`ProseGuidance.mjs` — Sole Owner of Length (Word-Anchored + Speaker-Scaled):**
   - Replace paragraph-only strings with **paragraph + approximate word range** targets so `deepseek-v4.1-flash` and `gemini-3.8-flash` converge on consistent volume:

   | `ReplyLength` | Solo `Narrator` (carries whole turn) | Ensemble `Narrator` (when cast follows) | Ensemble `Narrator` (`narrator_only` / walk-on heavy) |
   |---|---|---|---|
   | `compact` | 1–2 paras (~120–200 words) | 1 short para (~50–90 words) | 1–2 paras (~120–200 words) |
   | `standard` | 2–3 paras (~250–380 words) | 1 para (~80–130 words) | 2–3 paras (~220–340 words) |
   | `detailed` | 3–5 full paras (~400–580 words) | 1–2 paras (~110–190 words) | 3–4 full paras (~320–460 words) |
   | `novelistic` | 5–8 rich paras (~650–900 words) | 2 paras (~180–260 words) | 4–6 rich paras (~480–700 words) |

   | `ReplyLength` | `CharacterBrain` (`1` speaker) | `CharacterBrain` (`2` speakers) | `CharacterBrain` (`3+` speakers) |
   |---|---|---|---|
   | `compact` | 1–2 short paras (~80–140 words) | 1 para (~60–100 words) | 1 crisp para (~45–80 words) |
   | `standard` | 1–2 full paras (~140–220 words) | 1–2 paras (~100–160 words) | 1–2 short paras (~70–115 words) |
   | `detailed` | 2–3 full paras (~210–320 words) | 1–2 full paras (~140–220 words) | 1–2 crisp paras (~95–155 words) |
   | `novelistic` | 3–4 rich paras (~320–460 words) | 2–3 paras (~220–320 words) | 2 paras (~150–220 words) |

   - Check: On a 4-elf + Narrator `Detailed` turn like *Finally Unsealed* Turn 53, total visible words drop from **2,127w** to **~550–800w**; on a `Solo` `Detailed` turn like *Free Use Utopia*, DeepSeek is explicitly anchored at **~400–580w** instead of drifting to 180w.

2. **Cross-Beat Perspective Split (Not a Reaction Ban):**
   - `Narrator` (when `hasCastResponders === true`): establishes the shared physical world change cleanly without narrating cast faces/feelings.
   - `CharacterBrain` rule: *"Build on what the Narrator and earlier speakers just established without re-inventorying the scene—do not re-list the same object counts, aromas, or room descriptions from scratch. React directly through {characterName}'s own senses, physical impulse, perspective, and voice."*
   - Preserves vivid, distinct character reactions to shared events (Sylphira grabbing a crust, Morwen testing the steak for illusions, Lysandra fighting her composure) while stopping 4× verbatim echoes of the Narrator's sensory paragraph.

3. **Authority Hierarchy in `ToneBlock.mjs`:**
   - Add an explicit hierarchy sentence: `Scene style and campaign tone steer mood, diction, and emotional texture only—never override the paragraph and word-range length target in this stage note.`

---

### Seam 4 — Live Protocol Defaults vs. Stored Snapshots

1. **Customization Tracking (`schema.sql` / `SchemaUpgrades` v17 + `SqliteStore.mjs`):**
   - **`campaign_scene_styles`:** add `customized INTEGER NOT NULL DEFAULT 0 CHECK (customized IN (0, 1))`.
   - **`campaign_rules`:** add `customized INTEGER NOT NULL DEFAULT 0 CHECK (customized IN (0, 1))`.
   - **Global `settings.sceneStyles`:** store **only user-customized overrides** (keys whose text differs from `SceneStyle.Defaults`). On `getSettings()`, merge `{ ...SceneStyle.Defaults, ...savedOverrides }`. Resetting a style deletes its override key.
   - **Campaign read (`getCampaign` / `listCampaignStyles` / `listCampaignRules`):**
     - Add `byId(ruleId)` on `RuleDefaults` (instance method used by `this.#ruleDefaults`).
     - For any row with `customized = 0` / `text_customized = 0`, return the live code default text (`SceneStyle.Defaults[style]` / `this.#ruleDefaults.byId(ruleId).text`).
     - For `campaign_rules`, use `text_customized INTEGER NOT NULL DEFAULT 0` (set to `1` only when the operator edits `rule.text`; toggling `enabled` leaves `text_customized = 0` so future wording improvements still flow in).
     - `GET /api/campaigns/:id/protocol` keeps flat `sceneStyles: { [style]: text }` backward-compatible for `CampaignModal` (with optional `customizedStyles` list and per-rule `textCustomized` boolean for UI reset indicators); "Reset to default" sets `customized = 0` / `text_customized = 0` and deletes any matching global override key.
   - **Campaign create (`CampaignProtocolCopy`):** inserts rows with `customized = 0` / `text_customized = 0` inheriting global overrides only where globally customized (marking `customized = 1` only if inherited from an explicit global customization).

2. **One-Time Legacy Stock Upgrade in `SchemaUpgrades` v17:**
   - Maintain a frozen map of exact known pre-Wave-3 stock strings for `SceneStyle` (`banter`, `tension`, `explicit`, `emotional`) and pre-Wave-3 `roleplay-rules.json` texts.
   - On upgrade to v17:
     - In global `settings.sceneStyles`: strip any key whose value matches either current `SceneStyle.Defaults` OR a known legacy stock string (leaving genuine operator edits intact as overrides).
     - In `campaign_scene_styles`: any row matching current default or a known legacy stock string is updated to current `SceneStyle.Defaults` with `customized = 0`; any other custom text gets `customized = 1` (preserved untouched).
     - In `campaign_rules`: any row whose text matches current `roleplay-rules.json` or known legacy stock text is updated to current text with `text_customized = 0`; any custom text gets `text_customized = 1` (preserved untouched).

---

### Seam 5 — Dynamic Concealment, Card Visibility, Pedant Scoping & Transport Contracts

1. **Card Visibility (`CharacterCard.mjs` + `CardFiling.mjs`):**
   - Change `CardFiling` slot `features` from `hidden: true` to **`hidden: false`** (visible attire, gear, scars, distinguishing marks).
   - Add two explicit card fields on `CharacterCard`:
     - `hiddenFeatures` (`string`, default `''`): added to `CharacterCard.Field` (`HiddenFeatures`), `AppearanceFields`, and `TextFields` (excluded from `BrainRound` `Field` proposal mutations so Brain Rounds never overwrite operator-authored hidden traits). Filed by `CardFiling` with `hidden: true`.
     - `hiddenFeaturesKnownBy` (`readonly string[]`, default `[]`): stored alongside `speechExamples` as a dedicated validated string-array field (NOT in `TextFields` or `AppearanceFields`). When mapped to `>= 1` subject IDs, `CardFiling` emits `hidden: true, audience: [...resolvedSubjectIds]`; when empty (`[]`), `CardFiling` emits `hidden: true` and **omits `audience`** (never `audience: []`, obeying `ScribeLogCore.Rulers.AddFact`).
   - Existing campaigns (`SchemaUpgrades` v20): existing `card_json` defaults `hiddenFeatures: ''`, `hiddenFeaturesKnownBy: []`. For any character whose `filedFactIds.features` points to a Turn-0 (`position === 0`) card-filed `feature` fact matching `card.features`, v20 appends a `ScribeLogCore.Ruling.Widen` (`to: Everyone`) so existing campaigns like *Finally Unsealed* immediately stop false-flagging teammates' visible attire (leaving any `position > 0` hidden facts untouched).

2. **Dynamic Fact Concealment in Scribe (`ScribeAnswer`, `ScribeLogCore`, `ScribeReplay`, `ScribeKnowledge`, `ScribeOperationFilter`, `ScribeAnalyzer`, `BookPassService`, `StorySlice`):**
   - Supports the exact operator scenario: *Lysandra hides her crest before entering Bellford -> her "noblewoman" status becomes hidden from everyone except those who already know it (Frost, Taryn, Morwen, Sylphira), and stays hidden from townspeople/newcomers until revealed via `TOLD`.*
   - **Distinct operation types (avoiding `ScribeReplay.run` ruling collision):**
     - Story / BookPass operation: `ScribeAnswer.Type.Conceal = 'Conceal'`.
     - Operator ruling: `ScribeLogCore.Ruling.ConcealFact = 'ConcealFact'` (distinct from `ScribeAnswer.Type.Conceal`, matching `Told` vs. `Widen`).
   - **Syntax & deterministic knower snapshotting:**
     - Scribe & BookPass syntax inside `=== CHANGES`:
       `F12 | Lysandra Mirelen | role | CONCEALED: hides her house crest before entering town | #54`
       (Parsed by `ScribeAnswer.Readers.CHANGES`; allowed in `BookPassService.Settings.AllowedTypes` and `ScribeOperationFilter.Settings.LabeledOperationTypes`, NOT blocked by `PinnedProtectedTypes` so pinned status/features can be concealed in play, and never dropping pre-existing absent knowers in `AbsentCastFilterTypes`.)
     - `ScribeIntakeAdapter` / `ScribeService` snapshots `existingKnowers` deterministically at intake (existing array audience if already restricted; otherwise `[fact.subject, ...currentSceneParticipantSubjectIds, ...previouslyToldIds]`), so the LLM never has to guess or spell knower lists. Operator `Ruling.ConcealFact({ fact, knowers })` accepts an explicit subject ID list.
   - **Replay & precedence invariants (`ScribeReplay.mjs` + `ScribeLogCore.mjs` + `ScribeService.mjs`):**
     - `Conceal` / `ConcealFact` resolves `ScribeReplay.follow(links, operation.fact)` and is added to `ScribeReplay` dependency producers (`[Change, Refine, End, Told, Conceal]`).
     - `ScribeReplay.succeed` (`Change` / `Refine`) **preserves `audience: named.audience ?? null`** alongside `hidden: named.hidden`, so refining a concealed fact never resets its visibility.
     - `Conceal` / `ConcealFact` sets `fact.hidden = true`, `fact.audience = [...existingKnowers]`, clears `fact.widened = null`, and clears `fact.told = []` (existing knowers are already inside `audience`). Chronological ordering between `Conceal`/`ConcealFact`, `Told`, and `Widen` is preserved in replay order (a `Widen` *after* a `Conceal` widens on top; a `Conceal` *after* an earlier `Widen` supersedes it).
     - `ScribeLogCore.editExpected` and `ScribeService.describeChanges` compare `earlier.audience` alongside `told` and `widened`.
     - **Downstream automatic enforcement:**
       - `StorySlice` (`viewer.omniscient === true`, i.e., Ensemble `Narrator` voicing townspeople/walk-ons) intentionally keeps `!fact.hidden` -> Bellford townspeople do NOT know Lysandra is a noblewoman. (Solo does not use `StorySlice`, receiving `<player>` private details and `<secret_premise>` directly with GM-only secrecy rules.)
       - `StorySlice` (`CharacterBrain` for Frost/Taryn/Morwen/Sylphira) checks `ScribeKnowledge.knows(state, viewer.subjectId, fact)` -> `true` (they still know).
       - `StorySlice` (`CharacterBrain` for newly met cast members in Bellford) -> `false` until revealed via `TOLD`.
       - `PedantService` automatically puts `F12` into `DOES NOT KNOW` for newly met cast members and NOT for prior knowers.
   - **Manual UI control (Character Sheet / Inspector Book):** Allow operator to click **Conceal** on any active fact (picking which characters currently know it, defaulting to current scene party) -> appends `ScribeLogCore.Ruling.ConcealFact`.

3. **Pedant `DOES NOT KNOW` Scoping (`PedantService.mjs`):**
   - Reorder `PedantService` prompt assembly so `relevantSubjectIds` is computed **before** building `unknownPairs`, and filter `DOES NOT KNOW:` strictly to `relevantSubjectIds` (matching `SUBJECT ROSTER`, keeping `ledgerFacts` aligned). Absent, unmentioned NPCs (e.g. Tralliska the Gray) never enter `DOES NOT KNOW`.

4. **Logic-Stage Token Budgets & Explicit Reasoning Fallback (`OpenRouterClient.mjs`, `ReplyLogAction.mjs`, `PedantService.mjs`, `ScribeService.mjs`, `BookPassService.mjs`, `BrainRoundService.mjs`):**
   - **OpenRouter payload contract:** Keep `reasoning: { effort, exclude: true }` (never combine `reasoning.effort` with `reasoning.max_tokens`, which OpenRouter rejects). Bound thinking spend via stage-sized `maxTokens` + `maxReasoningHeadroom` (decoupled from prose `replyReserve: 10500`):
     - `PedantService`: `MaxOutputTokens: 1500`, `MaxReasoningHeadroom: 4000` (total `5500` when reasoning enabled, eliminating `deepseek` `low` truncation).
     - `ScribeService`: `MaxOutputTokens: 2500`, `MaxReasoningHeadroom: 2000` (total `4500`, stopping 9,207-token thinking spirals).
     - `BookPassService` & `BrainRoundService`: `MaxOutputTokens: 2500`, `MaxReasoningHeadroom: 2000` (total `4500`).
   - **No silent reasoning degradation in `OpenRouterClient.#completeInternal()`:**
     - Add `ReplyLogAction.ReasoningFallback = 'reasoning_fallback'`.
     - When `complete()` Attempt 1 exhausts `max_tokens` with empty visible text (`finishReason === 'length'`) and falls back to `reasoning: 'none'`:
       - Return `reasoningFallback: true` and `fallbackFromReasoning: normalizedReasoning` on the completion object.
       - Log `ServerLog.warn('openrouter.reasoning_fallback', ...)` and record `action: ReplyLogAction.ReasoningFallback` on Attempt 2 in `ReplyLog`.
     - Scope explicitly to `complete()` (logic stages); `stream()` keeps its existing mandatory-reasoning retry (and logs `ServerLog.warn` if triggered).

---

## 4. Staged Delivery Plan (Complete Producer+Consumer Waves)

Every wave delivers both sides of its seam together (never half a seam):

- **Wave A — Live Protocol Defaults + Single Length Owner + Routing/`<pacing>` Enforcement (Seams 2, 3, 4):**
  - Immediate fix for **both** Solo shortness and Ensemble 2,100w bloat without touching memory/knowledge schema yet.
  - Files: `SceneStyle.mjs`, `roleplay-rules.json`, `CampaignProtocolCopy.mjs`, `SchemaUpgrades.mjs` (v17 style/rule customization + legacy upgrade), `SqliteStore.mjs`, `ProseGuidance.mjs`, `ToneBlock.mjs`, `Director.mjs`, `SceneRoster.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `TurnEngine.mjs`, Settings/Campaign UI.
- **Wave B — 4-Channel Memory & Live Character Brain (Seam 1A):**
  - Cuts *Finally Unsealed* `mind` input tokens by ~70–75% (~64k -> ~10–15k), fixes `<thoughts>` collapse, and brings `<lorebook>` + `SceneWants` + chronological `<witnessed_memory>` alive automatically at scene breaks.
  - Files: `TurnEngine.mjs`, `HistoryWindow.mjs`, `CharacterBrain.mjs`, `BrainRoundService.mjs`, `SqliteStore.mjs` (`brainAutoApply`), `SchemaUpgrades.mjs` (v18), Settings/Campaign UI.
- **Wave C — Knowledge Depth RAG (Seam 1B):**
  - Per-character & Director-assigned NPC knowledge domains + 3-tier `<glossary>` (`definition` / `deepNotes` / `secretNotes`).
  - Files: `schema.sql`, `SchemaUpgrades.mjs` (v19), `SqliteStore.mjs`, `GlossaryMatcher.mjs`, `EncounterNpcRoster.mjs`, `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `TurnEngine.mjs`, `CampaignGeneratorService.mjs`, Glossary/Character UI.
- **Wave D — Dynamic Concealment, Card Visibility, Pedant Scoping & Transport Contracts (Seam 5):**
  - Fixes RP #30 completely, adds `hiddenFeatures` + dynamic `CONCEALED` fact narrowing in Scribe/StorySlice/Pedant, and bounds Scribe/Pedant reasoning + surfaces `OpenRouterClient` fallbacks.
  - Files: `CharacterCard.mjs`, `CardFiling.mjs`, `ScribeAnswer.mjs`, `ScribeLogCore.mjs`, `ScribeReplay.mjs`, `ScribeKnowledge.mjs`, `ScribeAnalyzer.mjs`, `BookPassService.mjs`, `ScribeService.mjs`, `PedantService.mjs`, `OpenRouterClient.mjs`, `ReplyLogAction.mjs`, `SchemaUpgrades.mjs` (v20), Character/Book UI.

---

## 5. Verification Strategy

- Deterministic unit + integration test suites covering every cross-layer contract (no live API calls; isolated SQLite DBs):
  - Wave A: stale `banter` upgrade + live inheritance on untouched rows; `<pacing>` clamp + player-addressed preservation + optional `<narrator/>` skip; `ProseGuidance` word-anchored & speaker-scaled prompt assertions; Narrator/CharacterBrain perspective split.
  - Wave B: `currentSceneTurns`-only `CharacterBrain` history; multi-turn `<thoughts>` retention + voice-calibration anchor; scene-break auto `BrainRoundService` (auto-apply vs. approval mode) + chronological `<witnessed_memory>` injection for Main & Recurring.
  - Wave C: `GlossaryMatcher` domain/character gating (Taryn gets `deepNotes`, Morwen gets common only, specialist-only omitted); Director `<npc_add knowledge="...">` -> `EncounterNpcRoster` -> `Narrator` tier labels.
  - Wave D: `CardFiling` visible `features` vs. `hiddenFeatures` + `knownBy`; Scribe `CONCEALED` narrowing public fact -> hidden from newcomers & omniscient Narrator while preserved for prior knowers -> later `TOLD` reveal; Pedant `DOES NOT KNOW` scoped to `relevantSubjectIds`; `OpenRouterClient` `reasoningFallback` flag + logic-stage token caps.
- Post-wave live playtest replay verification against real *Finally Unsealed* and Solo (*Free Use Utopia*) turns checking per-turn words, prompt tokens, `<thoughts>` rate, `<lorebook>` freshness, and Pedant truncation rate.
