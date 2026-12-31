# Prompt Caching, Scribe Fact Scoping & Present-Only Relationships: Design

**Date:** 2026-12-31
**Ledger:** `RP #44` (`docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`)
**Status:** Draft 2 — approved by operator 2026-12-31 (`Yes4`); implementation plan drafted (`docs/superpowers/plans/2026-12-31-prompt-caching-fact-scoping-and-present-relationships.md`).

## 1. Problem & Measured Evidence

Playtest audit of *Echoes of Eldoria* (`4782dac5`) on 2026-12-31 (`local/reply-logs/echoes-of-eldoria-4782dac5.jsonl*`, 08:28–12:14 UTC) showed **\$4.33** spent across **19 turns** (`#192`–`#228`, 211 calls, ~\$0.20–\$0.25/turn; **\$5.06** combined with 2026-12-30's \$0.73), ending on `HTTP 402` out-of-credits at `#228` (`local/worlds.log`). Zero image generations ran.

Three stages accounted for **89.5% (\$3.88)** of today's spend:
- `director:play` (`google/gemini-4-argon`, \$4/M in, \$20/M out): **\$2.234** (51.5%), 19 calls, avg **26,183 prompt tokens**.
- `mind:play` (`google/gemini-3.8-flash`, \$0.75/M in, \$3.75/M out): **\$1.051** (24.3%), 55 calls (~2.9/turn), avg **24,276 prompt tokens** (max 34,099).
- `pedant:play` (`google/gemini-3.8-flash`): **\$0.595** (13.7%), 19 calls, avg **40,947 prompt tokens** (max **50,039**).

Root causes measured on turn `#228`:
1. **Unbounded relationship facets and absent pairs:**
   - Director `<relationships>` (42.0k chars) already used `relationshipsInScopePeopleOnly: true` (`2026-12-26`), yet **39.6k chars (94.5%)** came from **21 present-only pairs carrying 158 active `RF#` facets** (~7.5/pair), plus 2.3k chars from 11 named/off-scene/`subject` pairs.
   - Mind `<relationships>` (Seraphina: 23.4k chars) had no presence scoping: **39 absent pairs (8.5k chars, 36.4%)** + 15 present pairs (14.8k chars).
   - Pedant `LEDGER` (774 rows, 125.5k chars) contained **297 relationship rows** (`176 RF#`, `110 R#`, `11 RM#`), and **513 of its 642 `DOES NOT KNOW` rows (80%)** were `RF#` (327), `R#` (164), and `RM#` (22).
2. **Accumulated Scribe `List` and stale `Passing` facts:**
   - `StorySlice` `Scene facts` totaled **35.4k chars** across 5 present cast members (Frost alone: **95 in-force facts** — 40 `trait`, 25 `ability`, 16 `condition` = 8.8k chars).
   - Pedant `LEDGER` dumped **446 `F#` facts**, of which **366 (82%)** were `List` prose facts (`117 ability`, `116 trait`, `80 feature`, `53 background`) despite Pedant Rule 2 stating behavioral habits are not contradictions.
3. **Broken prompt caching and zero cache telemetry:**
   - `CharacterBrain` placed per-character `${characterName}` at byte 8 (`systemSections[0]`) and `<identity>`/`<portrayal>`/`<lorebook>`/`<relationships>` ahead of shared `<campaign_rules>` and `<rules>`, preventing characters 2–4 in the same turn (seconds apart) from reusing call 1's cached prefix.
   - `Director` placed static campaign premise/secret premise inside `user` after dynamic `system` `<relationships>` and interleaved with per-turn scene state.
   - `OpenRouterClient` sent no `cache_control` markers and ignored `usage.prompt_tokens_details.cached_tokens` / `cache_write_tokens`.
   - Inter-turn gaps averaged 8.6 min (14 of 18 gaps > 5 min), meaning prompt reduction is required for every turn while prompt caching delivers immediate savings on within-turn `mind` fan-out, retries/replans, and fast turns (<5 min).

## 2. Locked Operator Rulings

- **Fork 1 — Option A (2026-12-31):** Strict present-only relationships across Director, Mind, and Narrator (plus Pedant per Fork 2 Option A), per-pair active facet cap (all `pinned` + top `N` non-pinned active facets), and BrainRound prompt tightening to prefer `<rel_facet_update>` / `<rel_facet_fade>` over adding duplicate facets.
- **Fork 2 — Option A (2026-12-31):** Deterministic read-side scoping/caps in `StorySlice` and `PedantService` + write-side hygiene: deterministic auto-expiry of unpinned non-operator `condition` facts from earlier scenes on scene close (rollback-safe via `ScribeReplay.run`) and `ScribeAnalyzer` stop-rule matching `BookPass` Rule 4 against filing one-off actions/dialogue as `ability`/`trait`/`condition`. No destructive auto-deletes on stored SQLite book entries.
- **Fork 3 — Option A (2026-12-31):** Static-first prefix ordering across `CharacterBrain`, `Director`, `Narrator`, and `PedantService`; explicit `cache_control: { type: "ephemeral" }` breakpoints in `OpenRouterClient` (and forwarded through `FormatRepair.run`) for play stages; `cachedTokens` and `cacheWriteTokens` logged in `ReplyLog` (no `spend_log` SQLite schema migration).

**Inherited rulings (unchanged):**
- `RP #41` Fork 4: Director reads `<relationships>` and cites `refs="RF#,RM#"` + `focus`; `WorldStateSlice.resolveDirectionRefs` resolves cited rows directly from SQLite by code (even if a facet was omitted by the cap).
- `RP #41` split ownership: `BrainRound` owns Main Cast outgoing relationships; `WorldStateExtractor` owns Recurring/NPC/Subject relationships.
- `2026-12-26` merged walk-on rule: a walk-on merged into a cast card counts as that card when the card is present/remote (including during flashbacks via `suspendedEncounterNpcs`), so pairs stored under the old walk-on handle are preserved while that character is in the scene.
- `RP #34` epistemic isolation: `ScribeKnowledge.knows(state, viewerSubjectId, fact)` and 4-tier visibility (`public` / `domain` / `scene` / `hidden`) remain unchanged; flashback scenes never mutate or expire present-day state.

## 3. Architecture & Exact Changes

### Part A — Strict Present-Only Relationships & Facet Cap (Fork 1)

#### A1. `WorldStateSlice.select` & `WorldStateSlice.capFacets` (`src/engine/WorldStateSlice.mjs`)
Why a separate scope parameter is required: `TurnEngine.#selectWorldStateForScene` and `PedantService` put named absent characters and mentioned places into `subjectRefs` so **Items** and **Pacts** still resolve when mentioned. Reusing `subjectRefs` for strict present-only relationships would still include named absent characters (e.g., Crowe).

1. Export `WorldStateSlice.capFacets(facets, maxFacets)` (shared by `WorldStateSlice.select` and `PedantService.checkTurn` so zero logic is duplicated):
   - Constants on `WorldStateSlice.Settings`: `DefaultMaxFacetsPerRelationship: 4`, `FacetStrengthRank: Object.freeze({ deep: 3, steady: 2, faint: 1 })`, `FacetCodePrefixLength: 2`.
   - Validate `maxFacets` (`null` or positive safe integer, else `TypeError` / `RangeError`).
   - When `maxFacets === null`, return a frozen copy of `facets` unchanged.
   - Partition into `pinnedFacets` (`facet.pinned === true`) and `unpinnedFacets` (`facet.pinned !== true`).
   - Sort `unpinnedFacets` deterministically:
     1. `FacetStrengthRank[facet.strength] ?? 0` descending (`deep` > `steady` > `faint`),
     2. `updatedAt` descending (lexicographic ISO string compare),
     3. numeric `RF#` code descending (`parseInt(code.slice(2), 10)` — avoids random UUID `id` tie-breaks on same-ms transaction batches),
     4. `id` descending (final deterministic fallback).
   - Return `Object.freeze([...pinnedFacets, ...unpinnedFacets.slice(0, maxFacets)])` (never drops an operator-pinned facet).
2. Add two optional validated options to `WorldStateSlice.Settings.AllowedSelectOptionKeys` (strict `TypeError` / `RangeError` on invalid types/values; default off so existing unit tests and non-play callers keep current behavior unless opted in):
   - `relationshipScopeRefs`: `null` (default) or `ReadonlyArray<{kind: string, ref: string, label?: string}>` (validated via `#validateEntityRef`).
     - When non-null: build `relEntityKeys` (`${kind}:${ref}`) strictly from `relationshipScopeRefs`.
     - A relationship is included **only if BOTH ends** match strictly by kind and ref: `relEntityKeys.has(fromKey) && relEntityKeys.has(toKey)`. No cross-kind `relSubjectIds` fallback (prevents a departed homonym `npc:kael` from matching a present character's `subject:kael`) and no exemption for `EntityRefKind.Subject` ends (drops off-scene `subject` pairs like `Frost -> his wife`, `Frost -> Fort Oakhaven`, `Sub-Factor Vane -> brass siphon-rig`).
     - When `relationshipScopeRefs` is an empty array `[]`, zero relationships are selected (both `relationships` and `hiddenForViewer.relationships` are empty).
     - When `relationshipScopeRefs` is `null` / omitted, preserve existing `subjectRefs` + `relationshipsInScopePeopleOnly` behavior.
   - `maxFacetsPerRelationship`: `null` (default) or positive safe integer.
     - Apply `WorldStateSlice.capFacets(facets, maxFacetsPerRelationship)` to `visibleFacets` on every included relationship (omniscient, `relationshipsPublicOnly`, and `viewerRef` paths) AND to the per-relationship hidden facets pushed into `hiddenForViewer.relationships` (both hidden-root and visible-root paths).

#### A2. `TurnEngine.#selectWorldStateForScene` (`src/engine/TurnEngine.mjs`)
Add optional boolean `relationshipsPresentOnly = false` and optional `maxFacetsPerRelationship = null`:
- When `relationshipsPresentOnly` is `true`, collect `presentRelationshipRefs` strictly from:
  1. `sceneParticipantIds` (`EntityRefKind.Character`, plus each participant's surviving `scribeSubjectId` as `EntityRefKind.Subject`).
  2. `presentSubjectIds` and `remoteSubjectIds` (surviving `EntityRefKind.Subject`).
  3. Non-set-aside `encounterNpcs` where `TurnEngine.#isNonDepartedNpc(npc)` is true (`Active` or `Remote` -> `EntityRefKind.Npc` handle, **plus** the NPC's surviving Scribe `Subject` ref if matched by name/handle in `scribeState` so pre-arrival `subject`-keyed relationships to active NPCs stay intact).
  4. Merged walk-ons (`EncounterNpcRoster.isMerged(npc)` across both `encounterNpcs` and `suspendedEncounterNpcs`) **only** when `npc.mergedIntoCharacterId` is already in `presentRelationshipRefs` (`EntityRefKind.Character`).
  - Explicitly exclude: named absent characters from `namedText`, departed walk-ons, suspended flashback walk-ons (unless merged into a present character), and mentioned off-scene `subject`s.
- Forward `relationshipScopeRefs: presentRelationshipRefs` and `maxFacetsPerRelationship` to `WorldStateSlice.select(...)`.
- Thread `suspendedEncounterNpcs` (`nextState.flashback?.suspendedEncounterNpcs ?? engineSettings.EmptyEncounterNpcs`) to **all three** play callers (`directorWorldStateSelection`, `narratorWorldStateSelection`, and `#runCharacterBrainProse` -> `brainWorldStateSelection` in both `#executePipeline` and `regenerateBeat`) so merged walk-on pairs survive flashbacks under strict both-ends matching.
- Enable on all three play callers in `TurnEngine`:
  - **Director** (`directorWorldStateSelection`): `relationshipsPresentOnly: true`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship` (removing `relationshipsInScopePeopleOnly: true` and removing the `lastTimelineTurn` widening of Director's `namedText`, keeping player input + `oocNudge` for Items/Pacts).
  - **Narrator** (`narratorWorldStateSelection`): `relationshipsPresentOnly: true`, `relationshipsPublicOnly: true`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship`.
  - **CharacterBrain / Mind** (`brainWorldStateSelection`): `relationshipsPresentOnly: true`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship`.
- `WorldStateSlice.resolveDirectionRefs` is untouched (resolves cited `RF#`/`RM#` directly from SQLite by code).

#### A3. `BrainRoundRequest` Prompt Tightening (`src/brain/BrainRoundRequest.mjs`)
Update `BrainRoundRequest.Settings.Rule.RelationshipContinuity` to append:
> Prefer `<rel_facet_update>` or `<rel_facet_fade>` over adding a new `<rel_facet>` whenever an existing facet already covers the same feeling or tension; aim to keep at most 4 active facets per relationship by updating or fading older facets rather than stacking near-duplicates.

### Part B — Scribe Fact Pruning & Scoping (Fork 2)

#### B1. Deterministic Stale `condition` Expiry in `ScribeReplay.run` (`src/scribe/ScribeReplay.mjs`)
- Add `ConditionRetainSceneCount: 2` (retains current scene + immediately preceding closing scene) to `ScribeReplay.Settings`. Do **not** add an unused reason string or set `fact.ended` (leaving `fact.ended = null` on `Status.Expired` preserves `StoryReminderContext.mjs:1014-1021` spoiler-free visibility checks).
- In `ScribeReplay.run`, after `ScribeReplay.apply(book, rulings, ScribeReplay.Finishing)` and `scenes` sorting, **before** building `conflicts` and `subjects`:
  1. Collect `presentDayScenes = scenes.filter((scene) => scene.flashback !== true)`.
  2. If `presentDayScenes.length >= ScribeReplay.Settings.ConditionRetainSceneCount`:
     - Compute `cutoffPosition = presentDayScenes[presentDayScenes.length - ScribeReplay.Settings.ConditionRetainSceneCount].firstPosition`.
     - Build `flashbackMessageIds` from `messages` where `typeof message.flashbackId === 'string' && message.flashbackId.trim().length > 0`, AND `flashbackSceneSpans = scenes.filter((scene) => scene.flashback === true)` (fallback when `ScribeReplay.run` is called with `messages = null`, e.g., `SchemaUpgrades.mjs:1687`).
     - For every `fact` in `book.facts`:
       - Skip if `fact.status !== ScribeReplay.Status.InForce`.
       - Skip if `ScribeCategory.parse(fact.category)?.kind !== ScribeCategory.Kind.Passing` (only `condition` facts).
       - Skip if the canonical ruling/operator guard matches: `fact.pinned === true || fact.made === true || decided.has(fact.id) || fact.origin === ScribeLogCore.Origin.Operator || fact.origin === ScribeLogCore.Origin.Notes || edits.has(fact.id)`.
       - Skip if `flashbackMessageIds.has(fact.cite)` or `flashbackSceneSpans.some((span) => fact.position >= span.firstPosition && fact.position <= span.lastPosition)`.
       - Note on refinements: `ScribeReplay.succeed` already marks superseded `from` facts `Status.Replaced` and gives the successor `InForce` fact `fact.position = item.position`, so `fact.position` is already the latest renewal/refinement position.
       - If `fact.position < cutoffPosition`:
         - Set `fact.status = ScribeReplay.Status.Expired`.
         - Call `ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, ScribeCategory.Kind.Passing))` to remove it from `book.inForce`.
- **Properties:** Zero DB schema changes; zero stored-log mutation; 100% automatic rollback on turn delete/regenerate; flashback scenes never advance `presentDayScenes` or expire present-day conditions; `Router` `/memory`, `StorySlice`, `PedantService`, `ScribeAnalyzer`, and `BookPassService` all filter on `InForce` so expired conditions vanish from active prompts and active Book lists cleanly.

#### B2. `ScribeAnalyzer` Anti-Bloat Stop-Rule (`src/scribe/ScribeAnalyzer.mjs`)
- Update all 4 keys of `ScribeAnalyzer.Settings.PromptRule2Lines` (`Legacy`, `NoBelonging`, `NoRelation`, `Migrated`) to align with `BookPassService` Rule 4:
  - Explicitly include `ability` alongside `trait` and `condition`: *"Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition."*
- Tighten the `trait` and `ability` category descriptions in `ScribeAnalyzer.Settings` to require durable defining traits/capabilities rather than single-scene tactical actions.

#### B3. `StorySlice` Deterministic Per-Category Fact Cap (`src/engine/StorySlice.mjs`)
- Add frozen constants to `StorySlice.Settings`:
  - `UncappedCategories`: `Fixed` (`kind`, `age`, `eyes`, `hair`, `build`, `skin`), `Moving` (`status`, `location`, `role`), plus `aka`, `title`, `appearance`, `rule`, `belonging`.
  - `CategoryFactCaps`: `Object.freeze({ condition: 4, trait: 5, ability: 5, feature: 5, background: 5 })`, `DefaultListFactCap: 4`.
  - `KeywordMinTokenLength: 4`, `KeywordStopWords` (standard common English stop words).
- Add optional `capFactsPerCategory` boolean option to `StorySlice.build` (default `true`, added to `AllowedBuildOptionKeys`, non-boolean rejected with `TypeError`).
- When `capFactsPerCategory === true`:
  - Extract a `relevanceTokenSet` of lowercase tokens (`length >= 4`, non-stopword) from `[namedText, scene?.location, scene?.situation]` (null-safe for `scene: null` callers like `BrainRoundService`).
  - For each subject's `facts` list (already sorted `isRuling` desc -> `position` desc -> `index` asc):
    - Always keep every `isRuling` fact (`pinned`, `made`, `Operator`, `Notes`, `editOrigins`) and every fact whose category is in `UncappedCategories` (ruling facts do not consume the non-ruling cap).
    - For capped categories (`condition`, `trait`, `ability`, `feature`, `background`, and any custom `List` category):
      - Partition non-ruling facts into `matched` (at least one significant token in `fact.text` is in `relevanceTokenSet`) and `unmatched`.
      - Keep up to `cap` facts from `[...matched, ...unmatched]` (preserving newest `position` first within each tier).
    - Reassemble the subject's kept facts in original priority order.

#### B4. `PedantService` Scoped `F#` LEDGER & Present-Only Relationships (`src/scribe/PedantService.mjs`)
1. **Relationships (`WorldStateSlice.select` — zero dangling `RF#` IDs):**
   - Build `presentRelationshipRefs` in `PedantService.checkTurn` strictly from:
     - `playerCharacter` (when present/remote in `sceneState` or in `speakers`),
     - `speakers` (`speakerKind`, `speakerRef`),
     - `sceneState.presentIds` and `sceneState.remoteIds` (`EntityRefKind.Character`, plus surviving `scribeSubjectId` as `EntityRefKind.Subject`),
     - `activeEncounterNpcs` (`Active` / `Remote` -> `EntityRefKind.Npc` handle, plus surviving Scribe `Subject` ref when matched in `state`),
     - Merged walk-ons (`EncounterNpcRoster.isMerged(npc)`) whose `mergedIntoCharacterId` is in `presentRelationshipRefs`.
   - Run **per-speaker `speakerWorldSelection` first** with `relationshipScopeRefs: presentRelationshipRefs` and `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship` to collect `structuredUnknownCodes` and `DOES NOT KNOW:` lines.
   - Run **omniscient `worldSelection` second** with `relationshipScopeRefs: presentRelationshipRefs` and `maxFacetsPerRelationship: null` (so no hidden facet cited by a speaker is prematurely dropped).
   - In Pedant's relationship facet loop: split `relationship.facets` into `publicFacets` (`visibility === Public`) and `hiddenFacets` (`visibility === Hidden`). Keep `WorldStateSlice.capFacets(publicFacets, DefaultMaxFacetsPerRelationship)` **plus** every hidden facet whose `code` is in `structuredUnknownCodes`. Every `RF#` in `DOES NOT KNOW:` is guaranteed to exist in `LEDGER:` and `structuredByCode`.
   - Items and Pacts continue using full `worldStateSubjectRefs` (including mentioned characters/places).
2. **`F#` `publicFacts` scoping in `LEDGER`:**
   - Keep existing `relevantSubjectIds.has(survivor(fact.subject)) || (fact.target !== null && relevantSubjectIds.has(survivor(fact.target)))` matching so legacy `relation` facts targeting a present subject stay included.
   - Always include in `LEDGER` (uncapped):
     - All `isRuling` facts (`pinned`, `made`, `Operator`, `Notes`, `editOrigins`),
     - All `Fixed` (`kind`, `age`, `eyes`, `hair`, `build`, `skin`), `Moving` (`status`, `location`, `role`), `appearance`, `aka`, `title`, `rule`, `belonging`, and `relation` facts.
   - Exclude public non-ruling `trait` facts from `LEDGER` contradiction checks (Pedant Rule 2 explicitly treats behavioral habits as non-contradictions; do **not** filter `trait` in post-reply `state.facts` validation at lines 1739–1748 so ruling `trait` contradictions and `resolveFinding` remain intact).
   - For public non-ruling `ability`, `feature`, `background`, and custom `List` categories: include in `LEDGER` only when at least one significant non-stopword token (`length >= 4`) in `fact.text` overlaps `scanTokenSet` (already built from the reply + preceding 3 messages + location).
   - **Leak detection preserved 100%:** Every restricted `F#` fact (`hidden`, `scene`, `domain`) on `relevantSubjectIds` that a speaker does not know continues entering `DOES NOT KNOW:` and `LEDGER:` regardless of category or keyword overlap.

### Part C — Prompt Caching: Prefix Layout, `cache_control` & Telemetry (Fork 3)

#### C1. `OpenRouterClient`, `FormatRepair` & `ReplyLog` (`src/openrouter/OpenRouterClient.mjs`, `src/openrouter/FormatRepair.mjs`, `src/openrouter/ReplyLog.mjs`)
1. **Backwards-compatible cache metadata + flattening helper:**
   - Every prompt builder continues returning `{ role: string, content: string }` so `RequestBudget` and direct `buildMessages()` callers still see string `content`.
   - Support two optional validated properties on each entry in `messages` passed to `OpenRouterClient.complete` / `stream`:
     - `cacheable?: boolean` (caches the entire message as `[{ type: 'text', text: content, cache_control: { type: 'ephemeral' } }]`; if `content.length === 0`, falls back to plain string `''` to avoid provider HTTP 400 on empty text parts).
     - `cacheBreakpoint?: number` (safe integer `0 < cacheBreakpoint <= content.length`; splits `content` into `[{ type: 'text', text: content.slice(0, cacheBreakpoint), cache_control: { type: 'ephemeral' } }, ...(suffix.length > 0 ? [{ type: 'text', text: suffix }] : [])]`).
     - Validation: reject unknown message entry keys (allowed: `role`, `content`, `cacheable`, `cacheBreakpoint`), non-boolean `cacheable`, invalid/out-of-range `cacheBreakpoint`, or setting both `cacheable: true` and `cacheBreakpoint` with `TypeError` / `RangeError`.
   - Add static helper `OpenRouterClient.flattenMessageContent(content)` returning string text for both plain `string` and multipart `[{ type: 'text', text }]` arrays (rejecting invalid inputs with `TypeError`), so integration tests reading `JSON.parse(init.body).messages[i].content` cleanly extract full prompt text without breaking or silently neutering negative `.includes(...) === false` leak checks.
   - `promptChars` sums exact raw `content.length`; `OpenRouterClient.#logReply` already handles multipart `Array.isArray(message.content)` with secret redaction while preserving `cache_control`.
2. **`FormatRepair.run` forwarding (`src/openrouter/FormatRepair.mjs`):**
   - Add optional validated options `systemCacheable?: boolean` (default `false`) and `systemCacheBreakpoint?: number | null` (default `null`) to `FormatRepair.run` (rejecting both set together or invalid types/ranges).
   - Attach `cacheable` / `cacheBreakpoint` to `messages[0]` (`role: 'system'`) when building repair attempts.
   - Forward from `Director.mjs:1895` (`systemCacheable` / `systemCacheBreakpoint`), `PedantService.mjs:1655` (`systemCacheable: true`), and `ScribeService.mjs:1574` (`systemCacheable: true`).
3. **Cache hit telemetry (`complete`, `stream`, `generateImage`, `ReplyLog`):**
   - Update `OpenRouterClient.#extractUsage(rawUsage)` to parse `rawUsage.prompt_tokens_details`:
     - `cachedTokens`: non-negative truncated integer from `prompt_tokens_details.cached_tokens`, or `null` when absent/invalid.
     - `cacheWriteTokens`: non-negative truncated integer from `prompt_tokens_details.cache_write_tokens`, or `null` when absent/invalid.
   - Initialize `stream()`'s default fallback via `let usage = this.#extractUsage(null)` so streams without a `usage` frame still return `{ promptTokens: 0, completionTokens: 0, cachedTokens: null, cacheWriteTokens: null, costUsd: null }`.
   - `ReplyLog.append` persists the full `usage` object to `local/reply-logs/*.jsonl` with zero SQLite `spend_log` schema changes.

#### C2. Static-First Prefix Layout Across Play Stages

1. **`CharacterBrain.buildMessages` (`src/engine/CharacterBrain.mjs`) — Shared Within-Turn Cast Prefix:**
   - Order `system` sections into two contiguous zones joined by `\n\n`:
     - **Zone 1 (Shared static prefix — byte-identical across every cast member called in the same turn):**
       1. Role-neutral framing line + `RuleLines.Settings.AuthorityLine` (`You are playing a character in an ongoing adult fiction roleplay. Write only your character's own reply.\n${RuleLines.Settings.AuthorityLine}`).
       2. `<campaign>` (premise).
       3. Optional `flashbackFrameBlock` (identical across all cast responders in a flashback turn).
       4. `<campaign_rules>`.
       5. `<player_overrules>`.
       6. `<rules>` — replace `${characterName}` interpolations inside `<rules>` with role-neutral phrasing (`your character` / `this character`), replace `CanonRuleWithGlossary`/`CanonRuleWithoutGlossary` with a single unified `CanonRule` (*"When `<glossary>` is present, treat it as binding world canon..."*), and make `LorebookRule` unconditional (*"When `<lorebook>` is present, treat it as your character's lived memory..."*) so Zone 1 is 100% byte-identical across cast calls 1–4 on the same turn. Remove the replaced `CanonRuleWithGlossary` / `CanonRuleWithoutGlossary` constants so zero unused constants remain.
       7. `<active_encounters>` and `<remote_encounters>` (identical for all present cast in the same scene).
     - **Zone 2 (Per-character dynamic suffix — placed after `cacheBreakpoint`):**
       8. Role anchor (`You are playing ${characterName}.`) + `<identity>`.
       9. `<portrayal>`.
       10. `<lorebook>`.
       11. `<relationships>`.
       12. `<glossary>`.
       13. `<story_state>`.
       14. `<witnessed_memory>`.
   - Attach `cacheBreakpoint` on `messages[0]` at the exact end of Zone 1 (before `\n\n` + Zone 2), or `cacheable: true` if Zone 2 is empty.
   - Keep `voiceFewShotMessages`, `mergedHistory`, and `[Stage note]` (which anchors `${characterName}` immediately before generation) in their existing positions after `system`.

2. **`Director.planTurn` (`src/engine/Director.mjs`) — Static Campaign Prefix Ahead of Dynamic Turn State:**
   - Split `system` into two contiguous zones for both Solo and Ensemble via builders returning `{ systemPrompt, cacheable, cacheBreakpoint }` atomically (so Ensemble's `buildEnsemblePrompt(true)` swap at `line 1796` updates both `systemPrompt` and `cacheBreakpoint` together):
     - **Zone 1 (Static campaign prefix — byte-identical across normal turns and `<gate_correction>` replans; `nonExplicitRetry: true` intentionally swaps `directorGuidanceLines`):**
       - Role intro, `Strict rules`, static rules, campaign rules, scene styles, tagged output format, PLUS static campaign context moved from `user` into `system`:
         - `CAMPAIGN PREMISE`
         - `SECRET PREMISE` (when non-empty)
         - `STYLE NOTES` (Solo)
         - `WORLD DIRECTION` (when non-empty)
         - `SESSION FOCUS` (when non-empty)
         - `PLAYER OVERRULES` (Ensemble, when non-empty)
         - `PLAYER CHARACTER` (Solo, when non-empty)
     - **Zone 2 (Dynamic scene-scoped suffix — placed after `cacheBreakpoint`):**
       - `<relationships>` (strictly present-only + facet-capped via Part A, stable across turns within the same scene).
   - `user` holds only per-turn / scene-mutating state (`FLASHBACK FRAMING`, `CURRENT SCENE STATE`, `<scene_roster>`, `<departed_encounters>`, `CAST ROSTER` / `ENCOUNTER CONFIG`, `OPEN THREADS`, `<glossary>`, `CAMPAIGN HOOKS`, `CHARACTER WANTS`, `RECENT TURNS`, `ENCOUNTER ROLL`, `PLAYER SCENE HEADER`, `CURRENT TURN INPUT`, `<gate_correction>`).
   - Forward `cacheable` / `cacheBreakpoint` on `messages[0]` to `OpenRouterClient.complete` and `FormatRepair.run`.

3. **`Narrator.buildMessages` (`src/engine/Narrator.mjs`):**
   - Static sections (`<campaign>`, `<secret_premise>`, `<player>` in Solo, `<campaign_rules>`, `<player_overrules>`, `<rules>`) already precede dynamic sections (`<active_encounters>`, `<remote_encounters>`, `<glossary>`, `<story_state>`). (In Ensemble, `<rules>` stays identical across turns whenever `castNames` and `hasCastResponders` are unchanged.)
   - Attach `cacheBreakpoint` on `messages[0]` right after `<rules>` (end of static prefix), or `cacheable: true` when no dynamic system sections follow.

4. **`PedantService.checkTurn` (`src/scribe/PedantService.mjs`) & `ScribeService.updateMemory` (`src/scribe/ScribeService.mjs`):**
   - Set `cacheable: true` on `messages[0]` (`role: 'system'`) and pass `systemCacheable: true` to `FormatRepair.run`.
   - One-off/short utility stages (`BrainSummary`, `MuseService`, `FlashbackSummarizer`, `WorldStateExtractor`) remain plain uncached strings.

## 4. Contract Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Present-only relationships & facet cap | `TurnEngine.#selectWorldStateForScene` (Director, Mind, Narrator, with `suspendedEncounterNpcs`) + `PedantService.checkTurn` -> `WorldStateSlice.select` (`relationshipScopeRefs`, `maxFacetsPerRelationship`) + `WorldStateSlice.capFacets` | `Director`, `CharacterBrain`, `Narrator`, `PedantService` (`LEDGER` + `DOES NOT KNOW`); `resolveDirectionRefs` unchanged | None (all relationships & facets remain stored in SQLite) | None (`Book -> Memory` and `Relationships` UI still display all rows) | Unit tests for `WorldStateSlice.select` & `capFacets` (strict `kind:ref` both-ends match, homonym `npc` rejection, merged walk-ons in present & flashback, pinned-always + strength/`updatedAt`/numeric `RF#` tie-break, hidden facet cap); Solo + Ensemble `TurnEngine` & `PedantService` tests (including hidden `RF#` leak not dropped when >4 public facets exist); update 5 `RP41_TASK4_ENGINE_SUITE` tests (`tests/engine.test.mjs:34946-35076`); real-shape *Echoes* `#228` fixture |
| BrainRound facet consolidation | `BrainRoundRequest.Settings.Rule.RelationshipContinuity` | `BrainRoundService` LLM prompt | None | None | Prompt assertion in `tests/brain.test.mjs` / `tests/engine.test.mjs` |
| Stale `condition` auto-expiry | `ScribeReplay.run` (`ConditionRetainSceneCount: 2`, `Status.Expired`, `ScribeReplay.leave`, `fact.ended = null`) | `StorySlice`, `PedantService`, `ScribeAnalyzer`, `BookPassService`, `Router` `/memory`, `StoryReminderContext` | None (computed deterministically on replay; automatic rollback on turn delete/regenerate) | Existing `Book -> Memory` active view automatically hides `Expired` conditions | Multi-scene `ScribeReplay.run` tests: current + prior scene kept, older scene expired, 5-way ruling/operator/edited/refined/flashback (both `messages` and `messages = null`) preserved, `StoryReminderContext` spoiler-free check, rollback restores `InForce` |
| Scribe anti-bloat stop-rule | `ScribeAnalyzer.Settings.PromptRule2Lines` (`Legacy`, `NoBelonging`, `NoRelation`, `Migrated`) + `ability`/`trait` descriptions | `ScribeService.updateMemory` prompt | None | None | Prompt assertions + update literal check at `tests/scribe.test.mjs:10688` |
| `StorySlice` per-category fact cap | `StorySlice.build` (`capFactsPerCategory`, `CategoryFactCaps`) | `CharacterBrain` (`mind`), `Narrator` (`composer`) via `TurnEngine.#assembleBudgetedContext`, `BrainRoundService` (`scene: null`) | None | None | `StorySlice` tests: pinned/`Fixed`/`Moving`/`rule`/`belonging` uncapped, keyword-matched prioritized, newest capped per category, real-shape 95-fact Frost fixture |
| `PedantService` scoped `F#` `LEDGER` | `PedantService.checkTurn` | Pedant LLM prompt + finding validation (post-reply `state.facts` validation unfiltered on `trait`) | None | None | `PedantService` tests: `Fixed`/`Moving`/pinned/`belonging`/`relation` (including `fact.target`) always kept, unreferenced public `trait` omitted, keyword-matched `ability`/`feature`/`background` kept, ALL restricted facts kept in `DOES NOT KNOW` + `LEDGER` |
| Explicit `cache_control`, `FormatRepair` & `cachedTokens` | `CharacterBrain`, `Director.planTurn`, `Narrator`, `PedantService`, `ScribeService` (`cacheBreakpoint`/`cacheable`) -> `OpenRouterClient.#prepareRequest`, `#extractUsage`, `flattenMessageContent` + `FormatRepair.run` | OpenRouter `/chat/completions` (`complete` + `stream`), `ReplyLog`, 10 `fetchImpl` integration test suites | None (`spend_log` schema unchanged; `cachedTokens`/`cacheWriteTokens` logged in `ReplyLog` JSONL) | None | `OpenRouterClient` tests (multipart `cache_control` split, empty `cacheable: true` fallback, validation errors, `prompt_tokens_details` on `complete` + `stream` default, `ReplyLog` logging, `flattenMessageContent`, update 7 `tests/openrouter.test.mjs` usage `deepEqual` assertions); `FormatRepair` forwarding tests; byte-identical within-turn `CharacterBrain` Zone 1 test across 2+ cast members; `Director.planTurn` Zone 1 invariance + `SceneWantRules` breakpoint sync tests; update `fetchImpl` wire helpers across the 10 integration suites + affected `Director`/`CharacterBrain` prompt-placement tests |

## 5. Expected Impact (Measured Against Turn `#228` of *Echoes of Eldoria*)

- **Director `<relationships>`:** 42.0k chars (32 roots, 160 facets) -> ~10–14k chars (21 present pairs, <=4 unpinned facets/pair); static campaign prefix (~9–10k tokens) cache-marked ahead of `<relationships>`.
- **Mind (`CharacterBrain`) `<story_state>` + `<relationships>`:** `<story_state>` `Scene facts` 35.4k -> ~8–10k chars; `<relationships>` 23.4k -> ~6–9k chars; **~6–9k tokens of shared static prefix** byte-identical and cache-marked across all 2–4 cast calls within the same turn.
- **Pedant `LEDGER` + `DOES NOT KNOW`:** 774 LEDGER rows + 642 `DOES NOT KNOW` rows (~42.6k–50k tokens) -> ~120–180 LEDGER rows + ~140–190 `DOES NOT KNOW` rows (~10–14k tokens, **~70% reduction**).
- **Estimated cost reduction:** Even before changing Director's model from `gemini-4-argon`, total per-turn cost drops by ~45–55% (~\$0.22 -> ~\$0.10–\$0.12/turn); paired with a cheaper Director model or fast turns hitting cache, ~75–85% lower.

## 6. Known Limits & Non-Goals

- No destructive deletion or LLM-pruning of historical facts/facets in SQLite; full history stays visible in Inspector.
- Absent named characters' relationship trees are no longer injected into Director/Mind/Narrator/Pedant prompts (only their card/lorebook/glossary/witnessed memory).
- `spend_log` SQLite table is unchanged; cache hit rates are tracked in `local/reply-logs/*.jsonl` (`usage.cachedTokens`, `usage.cacheWriteTokens`).
- Providers that do not report `prompt_tokens_details` log `cachedTokens: null` and `cacheWriteTokens: null`.
