# Prompt Caching, Scribe Fact Scoping & Present-Only Relationships: Implementation Plan

**Date:** 2026-12-31
**Design Spec:** `docs/superpowers/specs/2026-12-31-prompt-caching-fact-scoping-and-present-relationships-design.md` (Draft 2, approved 2026-12-31)
**Ledger:** `RP #44` (`docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`)
**Status:** Draft 2 — approved by operator 2026-12-31 (`begin`); **All 3 Tasks Complete / Commit-ready** (`Task 1 FR1` clean `0H/0M/0L/0N/0CL`; `Task 2 FR1` clean `0H/0M/0L/0N/0CL`; `Task 3 FR1` clean `0H/0M/0L/0N/0CL`, `0` audit hits across 27 files).

---

## Global Invariants (Apply to Every Task)

- **No database access:** Never query or touch `local/worlds.sqlite` or run inline `node -e` scripts bootstrapping app stores/configs. Every test uses isolated in-memory SQLite or temp directories cleaned up in `try/finally`.
- **Code-law gate:** Before reporting back, every implementer runs `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` across all touched JS/MJS files (0 hits) and inspects `git diff` line by line: tag-only JSDoc (`@param` with `[optional]` brackets, `@return`, `@throws`), zero unused symbols/constants, braces always, no magic strings/numbers, no single-letter or `_` throwaway names, no single-caller private helpers, strict `TypeError` on unknown config/option keys.
- **Bounded serial verification:** Run target and sibling test files **one at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
- **Zero SQLite schema migrations** across all 3 tasks.

---

## Task 1 — Present-Only Relationships, Per-Pair Facet Cap & BrainRound Consolidation (Spec Part A)

### Goal
Scope relationships strictly to present/remote scene participants (both ends matching by `kind:ref`), cap non-pinned active facets per pair at 4 (preserving all pinned facets), preserve merged walk-on pairs across present & flashback turns, and tighten BrainRound to consolidate facets instead of stacking duplicates.

### Files & Exact Signatures

1. **`src/engine/WorldStateSlice.mjs`**
   - Add to `WorldStateSlice.Settings`:
     - `DefaultMaxFacetsPerRelationship: 4`
     - `FacetStrengthRank: Object.freeze({ deep: 3, steady: 2, faint: 1 })`
     - `FacetCodePattern: /^RF(\d+)$/i`
     - `NumericRadix: 10`
     - `AllowedSelectOptionKeys`: add `'relationshipScopeRefs'` and `'maxFacetsPerRelationship'`.
     - `Labels.RelationshipScopeRef: 'relationshipScopeRefs entry'`
     - `Messages`: `RelationshipScopeRefsArray`, `MaxFacetsInvalid`, `FacetsArrayInvalid`.
   - Export static method `WorldStateSlice.capFacets(facets, maxFacets)`:
     - Validates `Array.isArray(facets)` (`TypeError`) and `maxFacets === null || (Number.isSafeInteger(maxFacets) && maxFacets > 0)` (`TypeError` for non-integer/non-number, `RangeError` for `<= 0`).
     - When `maxFacets === null`, returns `Object.freeze([...facets])`.
     - Partitions into `pinnedFacets` (`facet.pinned === true`) and `unpinnedFacets` (`facet.pinned !== true`).
     - Sorts `unpinnedFacets` deterministically (using code-unit `<`/`>` comparison on ISO strings and IDs, matching SQLite `BINARY` order rather than host-locale `localeCompare`):
       1. `(FacetStrengthRank[right.strength] ?? 0) - (FacetStrengthRank[left.strength] ?? 0)`,
       2. `updatedAt` descending (`rightUpdated > leftUpdated ? 1 : rightUpdated < leftUpdated ? -1 : 0`),
       3. numeric `RF#` code descending (`parseInt(match[settings.One], settings.NumericRadix)` when matching `FacetCodePattern`, `0` otherwise),
       4. `id` descending (code-unit compare).
     - Returns `Object.freeze([...pinnedFacets, ...unpinnedFacets.slice(0, maxFacets)])`.
   - Update `WorldStateSlice.select(options)`:
     - Accept `relationshipScopeRefs = null` and `maxFacetsPerRelationship = null`.
     - Validate `relationshipScopeRefs` (`null` or array of entries validated via `#validateEntityRef`).
     - Validate `maxFacetsPerRelationship` (`null` or positive safe integer).
     - When `relationshipScopeRefs !== null`:
       - Build `relEntityKeys = new Set(validatedRelRefs.map((entry) => `${entry.kind}:${entry.ref}`))`.
       - In the relationship loop, include a relationship **only if** `relEntityKeys.has(fromKey) && relEntityKeys.has(toKey)` (strict `kind:ref` match on both ends; no cross-kind `subjectIdSet` fallback; no `EntityRefKind.Subject` exemption).
     - Apply `WorldStateSlice.capFacets(..., maxFacetsPerRelationship)` to:
       - `visibleFacets` on every included relationship across all 3 visibility paths (`validatedViewerRef === null && !relationshipsPublicOnly`, `relationshipsPublicOnly`, and `validatedViewerRef !== null`), AND
       - the per-relationship hidden facets buffered before pushing into `hiddenRelationships` (both hidden-root and visible-root paths, so `R#` roots and `RM#` milestones are untouched and only `RF#` facets are capped per pair).
   - Leave `WorldStateSlice.resolveDirectionRefs` untouched.

2. **`src/engine/TurnEngine.mjs`**
   - Update `#selectWorldStateForScene` options (`src/engine/TurnEngine.mjs:2841-3048`):
     - Add `relationshipsPresentOnly = false` and `maxFacetsPerRelationship = null` (validate types cleanly).
     - When `relationshipsPresentOnly === true`, build `presentRelationshipRefs` (deduped via `kind:ref`) strictly from:
       1. `sceneParticipantIds` (`EntityRefKind.Character`, plus each participant's surviving `scribeSubjectId` via `ScribeKnowledge.survivor` as `EntityRefKind.Subject`).
       2. `presentSubjectIds` and `remoteSubjectIds` (surviving `EntityRefKind.Subject`).
       3. Non-set-aside `encounterNpcs` where `TurnEngine.#isNonDepartedNpc(npc)` is true (`EntityRefKind.Npc` handle), **plus** homonym-safe Scribe `Subject` refs:
          - Collect `characterOwnedSubjectIds` (surviving `scribeSubjectId` of every character in `characters`) and `characterNameSlugs` (normalized names, aliases, and `WorldStateEntityResolver.normalizeSlug(...)` of every character in `characters`).
          - Match `npc.name`/`npc.handle` against surviving `scribeState.subjects` (excluding any subject whose `id` is in `characterOwnedSubjectIds` so a walk-on homonym like `kael-porter` named `Kael` never leaks absent Cast Kael's `subject`-keyed pairs).
          - When `npc.name` does not collide with `characterNameSlugs`, also add `EntityRefKind.Subject` with `WorldStateEntityResolver.normalizeSlug(npc.name)` so pre-Scribe / Solo `subject`-slug pairs (e.g., `subject:sub-factor-vane`) stay included.
       4. Merged walk-ons (`EncounterNpcRoster.isMerged(npc)` across both `encounterNpcs` and `suspendedEncounterNpcs`) **only** when `npc.mergedIntoCharacterId` is already in `presentRelationshipRefs` (`EntityRefKind.Character`).
     - Pass `relationshipScopeRefs: relationshipsPresentOnly ? presentRelationshipRefs : null` and `maxFacetsPerRelationship` to `WorldStateSlice.select(...)`.
   - Thread `suspendedEncounterNpcs` (`activeFlashback?.suspendedEncounterNpcs ?? nextState.flashback?.suspendedEncounterNpcs ?? engineSettings.EmptyEncounterNpcs`) into:
     - `narratorWorldStateSelection` (`TurnEngine.mjs:4416`),
     - `#runCharacterBrainProse` (called from both `#executePipeline` around `TurnEngine.mjs:7200-7235` and `regenerateBeat` around `TurnEngine.mjs:1312-1362`) -> `brainWorldStateSelection` (`TurnEngine.mjs:4869`).
   - Update all three play callers in `TurnEngine`:
     - **Director** (`directorWorldStateSelection`, ~line 6181): `relationshipsPresentOnly: true`, `relationshipsInScopePeopleOnly: false`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship`; remove the `lastTimelineTurn` widening of Director's `namedText` (keep player input + `oocNudge` for Items/Pacts).
     - **Narrator** (`narratorWorldStateSelection`, ~line 4416): `relationshipsPresentOnly: true`, `relationshipsPublicOnly: true`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship`.
     - **CharacterBrain / Mind** (`brainWorldStateSelection`, ~line 4869): `relationshipsPresentOnly: true`, `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship`.

3. **`src/brain/BrainRoundRequest.mjs`**
   - Update `BrainRoundRequest.Settings.Rule.RelationshipContinuity` (`line 100`) to append:
     `Prefer <rel_facet_update> or <rel_facet_fade> over adding a new <rel_facet> whenever an existing facet already covers the same feeling or tension; aim to keep at most 4 active facets per relationship by updating or fading older facets rather than stacking near-duplicates.`

### Breaking Tests & Affected Existing Tests
- **`tests/world-state-store.test.mjs` / `tests/relationship-tree-store.test.mjs`:**
  - `WorldStateSlice.capFacets`: pinned facets always kept even when `> maxFacets`; unpinned sorted `deep > steady > faint` -> code-unit `updatedAt` desc -> numeric `RF#` desc (same-ms batch tie-break) -> code-unit `id` desc; rejects invalid `facets` (`TypeError`) and `maxFacets` (`0`, `-1`, `'4'`, `1.5`).
  - `WorldStateSlice.select`: `relationshipScopeRefs` enforces strict `kind:ref` both-ends match; empty `[]` yields 0 relationships; departed homonym `npc:kael` does NOT match present `subject:kael`; off-scene `subject` pairs (`Frost -> his wife`, `Sub-Factor Vane -> brass siphon-rig`) are dropped while Items/Pacts on `subjectRefs` still include mentioned places/people; `hiddenForViewer.relationships` buffers and caps only `RF#` facets while preserving `R#` roots and `RM#` milestones; rejects invalid `relationshipScopeRefs` / `maxFacetsPerRelationship` with `TypeError`/`RangeError`.
- **`tests/engine.test.mjs`:**
  - Update all **9** pre-Fork-1 `RP41_TASK4_ENGINE_SUITE` tests:
    - `TestScopeFlashbackWalkOnNamed` (`34752-34779`), `TestScopeMergedOldName` (`34780-34801`), `TestScopeMergedWalkOnOrder` (`34803-34843` — put `taryn.id` in `presentIds` so multi-merged-walk-on roster-order independence remains verified), `TestScopeNobodyAbsentNamed` / `TestScopeAliasNamed` / `TestScopePreviousReplyText` / `TestScopeDepartedSpeaker` / `TestScopeBookOnlyEnd` (`34946-35076`), and `TestDirectorOocNudgeRelationships` (`35687-35769` — assert absent `Taryn -> Corve` is excluded from `<relationships>` while an Item/Pact named in `oocNudge` still resolves).
  - Add real-shape *Echoes of Eldoria* `#228` fixture test (5 present cast + 1 active NPC + absent Crowe + departed walk-on + homonym walk-on sharing an absent Cast name + off-scene `subject` pairs + 10 facets per present pair including 2 pinned): verifies Director, Mind, and Narrator receive only present pairs, homonym walk-on never pulls absent Cast's `subject`-keyed pairs, pre-spawn active NPC `subject`-slug pair preserved, each pair capped at `pinned + 4` active facets, and `resolveDirectionRefs` still resolves an uncapped `RF#` by code.
  - Add flashback + `regenerateBeat` regression test verifying a merged walk-on pair (`CastA -> npc:merged-handle`) survives in Director, Narrator, and Mind when `CastA` and `CastB` (`mergedIntoCharacterId`) are present in a flashback (`suspendedEncounterNpcs`).
- **`tests/solo-engine.test.mjs`:**
  - Verify Solo **Director** keeps player <-> active/remote NPC pairs (including pre-Scribe `subject`-slug pairs), drops departed NPC & off-scene `subject` pairs, and applies the 4-facet cap.
- **`tests/brain.test.mjs`:**
  - Assert `BrainRoundRequest.buildMessages` includes the new `<rel_facet_update>` / `<rel_facet_fade>` / `at most 4 active facets` consolidation guidance.

### Serial Verification Command Sequence (Task 1)
1. `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits.
2. Serial `node --test`: `world-state-store.test.mjs`, `relationship-tree-store.test.mjs`, `brain.test.mjs`, `beat-regenerate.test.mjs`, `flashback-engine.test.mjs`, `book-pass.test.mjs`, `stage5-hooks-lorebook-engine.test.mjs`, `solo-engine.test.mjs`, `engine.test.mjs`, `http.test.mjs`, `ui.test.mjs`.

---

## Task 2 — Scribe Stale Condition Expiry, Stop-Rule, `StorySlice` Fact Cap & `PedantService` Scoping (Spec Part B)

### Goal
Eliminate unbounded `condition`/`trait`/`ability`/`feature`/`background` prompt bloat in `StorySlice` and `PedantService`, expire stale unpinned `condition` facts deterministically on replay (rollback-safe, flashback-safe), and tighten `ScribeAnalyzer` against filing one-off tactics as permanent facts — while keeping 100% of restricted leak detection intact.

### Files & Exact Signatures

1. **`src/scribe/ScribeReplay.mjs`**
   - Add `ConditionRetainSceneCount: 2` to `ScribeReplay.Settings` (do NOT add an unused reason constant; leave `fact.ended = null` on expired facts so `StoryReminderContext.mjs:1014-1021` treats them cleanly as `Expired`).
   - Inside `ScribeReplay.run` (`src/scribe/ScribeReplay.mjs:1955-1958`), after `scenes` sorting and `ScribeReplay.apply(book, rulings, ScribeReplay.Finishing)` and **before** building `subjects` (`2158`) and `conflicts` (`2230`), guarded by `if (sources === null)` (so the recursive `originals` pre-pass at line `1377` before `edits` is populated skips redundant work):
     - Compute `presentDayScenes = scenes.filter((scene) => scene.flashback !== true)`.
     - If `presentDayScenes.length >= settings.ConditionRetainSceneCount`:
       - `cutoffPosition = presentDayScenes[presentDayScenes.length - settings.ConditionRetainSceneCount].firstPosition`.
       - Build `flashbackMessageIds` from `messages` (where `typeof message.flashbackId === 'string' && message.flashbackId.trim().length > 0`) AND `flashbackSceneSpans = scenes.filter((scene) => scene.flashback === true)` (covers `messages === null` callers like `SchemaUpgrades.mjs:1687`).
       - For every `fact` in `book.facts`:
         - Skip if `fact.status !== status.InForce`.
         - Skip if `ScribeCategory.parse(fact.category)?.kind !== ScribeCategory.Kind.Passing`.
         - Skip canonical ruling/operator guard: `fact.pinned === true || fact.made === true || decided.has(fact.id) || fact.origin === ScribeLogCore.Origin.Operator || fact.origin === ScribeLogCore.Origin.Notes || edits.has(fact.id)`.
         - Skip if `flashbackMessageIds.has(fact.cite)` or `flashbackSceneSpans.some((span) => fact.position >= span.firstPosition && fact.position <= span.lastPosition)`.
         - If `fact.position < cutoffPosition`:
           - `fact.status = status.Expired;`
           - `ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, ScribeCategory.Kind.Passing));`

2. **`src/scribe/ScribeAnalyzer.mjs`**
   - Update all 4 keys of `ScribeAnalyzer.Settings.PromptRule2Lines` (`Legacy`, `NoBelonging`, `NoRelation`, `Migrated`, lines ~228-236) to include `ability` alongside `trait` and `condition`:
     `"Never file one-off remarks, tips, quoted dialogue, single-turn tactics, haggling, or fleeting visual beats as ability, trait, or condition."`
   - Update `ability` (`ScribeAnalyzer.mjs:188`) and `trait` (`ScribeAnalyzer.mjs:193`) descriptions to:
     - `ability`: `'  ability (a durable learned skill, magic, craft, or trained capability — never a single-turn tactic, one-off improvisation, or momentary move)'`
     - `trait`: `'  trait (a durable defining habit, demeanor, or temperament that holds across scenes — never a one-off gesture, spoken line, or passing mood)'`

3. **`src/engine/StorySlice.mjs`**
   - Add to `StorySlice.Settings`:
     - `AllowedBuildOptionKeys`: add `'capFactsPerCategory'`.
     - `CapFactsBooleanError: 'capFactsPerCategory must be a boolean.'`
     - `UncappedCategories: Object.freeze(new Set(['kind', 'age', 'eyes', 'hair', 'build', 'skin', 'status', 'location', 'role', 'aka', 'title', 'appearance', 'rule', 'belonging']))`
     - `CategoryFactCaps: Object.freeze({ condition: 4, trait: 5, ability: 5, feature: 5, background: 5 })`
     - `DefaultListFactCap: 4`
     - `KeywordMinTokenLength: 4`
     - `KeywordStopWords`: frozen Set of common >=4-char English function words (`this`, `that`, `these`, `those`, `with`, `without`, `from`, `they`, `them`, `their`, `there`, `where`, `when`, `what`, `which`, `have`, `been`, `were`, `will`, `would`, `could`, `should`, `does`, `done`, `into`, `onto`, `over`, `under`, `about`, `after`, `before`, `through`, `while`, `against`, `across`, `behind`, `between`, `within`, `inside`, `outside`, `toward`, `towards`, `until`, `upon`, `still`, `just`, `only`, `also`, `very`, `more`, `most`, `some`, `such`, `than`, `then`, `each`, `both`, `every`, `other`, `another`, `always`, `never`, `your`, `ours`, `hers`, `himself`, `herself`, `itself`, `around`, `down`, `back`, `here`, `even`).
   - Export two shared static helpers (reused by both `StorySlice.build` and `PedantService.checkTurn` — zero duplication):
     - `StorySlice.isRulingFact(state, fact)`: canonical ruling check `fact.pinned === true || fact.made === true || fact.origin === ScribeLogCore.Origin.Operator || fact.origin === ScribeLogCore.Origin.Notes || (state?.editOrigins !== undefined && Object.hasOwn(state.editOrigins, fact.id)) || (state?.decidedFacts !== undefined && Object.hasOwn(state.decidedFacts, fact.id))`.
     - `StorySlice.hasKeywordOverlap(text, tokenSet)`: tokenizes `text` via `StorySlice.#tokenizePhrase` and returns `true` iff any token has `length >= KeywordMinTokenLength`, is NOT in `KeywordStopWords`, and is present in `tokenSet`.
   - Accept `capFactsPerCategory = true` in `StorySlice.build(options)`, validated strictly with `typeof capFactsPerCategory !== settings.BooleanType -> throw new TypeError(...)`.
   - When `capFactsPerCategory === true`:
     - Build `relevanceTokenSet` from `[namedText, scene?.location, scene?.situation]` filtered by `token.length >= KeywordMinTokenLength && !KeywordStopWords.has(token)` (null-safe when `scene === null`).
     - Per subject, partition facts by category while preserving all `StorySlice.isRulingFact(state, fact)` facts and all `UncappedCategories` facts unconditionally.
     - For each capped category (`CategoryFactCaps[category] ?? DefaultListFactCap`), partition non-ruling facts into `matched` (`StorySlice.hasKeywordOverlap(fact.text, relevanceTokenSet)`) and `unmatched`, take up to `cap` from `[...matched, ...unmatched]` (preserving newest `position` desc within each tier), and restore original priority order (`isRuling` desc -> `position` desc -> `index` asc).

4. **`src/scribe/PedantService.mjs`**
   - Import `StorySlice` from `../engine/StorySlice.mjs` and `WorldStateEntityResolver` from `../store/WorldStateEntityResolver.mjs`.
   - Add to `PedantService.Settings`:
     - `AlwaysIncludedPublicCategories: Object.freeze(new Set(['kind', 'age', 'eyes', 'hair', 'build', 'skin', 'status', 'location', 'role', 'appearance', 'aka', 'title', 'rule', 'belonging', 'relation']))`
     - `ExcludedPublicContradictionCategories: Object.freeze(new Set(['trait']))`
   - Update `PedantService.checkTurn` relationship selection (~lines 1210-1340):
     - Build `presentRelationshipRefs` strictly from:
       - `playerCharacter` (when present/remote in `sceneState` or in `speakers`),
       - `speakers` (`speakerKind`, `speakerRef`),
       - `sceneState.presentIds` & `sceneState.remoteIds` (`EntityRefKind.Character` + surviving `scribeSubjectId` as `EntityRefKind.Subject`),
       - `activeEncounterNpcs` (`EntityRefKind.Npc` handle + homonym-safe surviving Scribe `Subject` ref excluding character-owned `scribeSubjectId`s + non-colliding `WorldStateEntityResolver.normalizeSlug(npc.name)` `Subject` ref),
       - merged walk-ons (`EncounterNpcRoster.isMerged(npc)` across `allEncounterNpcs`) whose `mergedIntoCharacterId` is already in `presentRelationshipRefs`.
     - Run per-speaker `speakerWorldSelection` **first** with `relationshipScopeRefs: presentRelationshipRefs` and `maxFacetsPerRelationship: WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship` to collect `structuredUnknownCodes` and `DOES NOT KNOW:` lines.
     - Run omniscient `worldSelection` **second** with `relationshipScopeRefs: presentRelationshipRefs` and `maxFacetsPerRelationship: null` (so zero hidden `RF#` codes in `structuredUnknownCodes` can be dropped).
     - In the relationship facet loop (`lines 1317-1340`): partition `activeFacets` into `publicFacets` (`!rootIsHidden && facet.visibility === WorldStateVisibility.Public`) and `hiddenFacets`; keep `WorldStateSlice.capFacets(publicFacets, WorldStateSlice.Settings.DefaultMaxFacetsPerRelationship)` **plus** every hidden facet whose `code` is in `structuredUnknownCodes`.
   - Update `PedantService.checkTurn` public `F#` `LEDGER` filtering (~lines 1044-1080):
     - Keep existing subject/target scoping: `relevantSubjectIds.has(survivor(fact.subject)) || (fact.target !== null && relevantSubjectIds.has(survivor(fact.target)))`.
     - Always include `StorySlice.isRulingFact(state, fact)` facts and categories in `AlwaysIncludedPublicCategories`.
     - Skip non-ruling public facts in `ExcludedPublicContradictionCategories` (`trait`).
     - For other non-ruling public `List` categories (`ability`, `feature`, `background`, custom): include only when `StorySlice.hasKeywordOverlap(fact.text, scanTokenSet)` is `true` (so common function words like `against`/`without`/`between` never match unreferenced facts).
     - Leave restricted `F#` facts (`DOES NOT KNOW:` + restricted `LEDGER:` entries) and post-reply `state.facts` validation (`lines 1739-1748`) completely unchanged.

### Breaking Tests & Affected Existing Tests
- **`tests/scribe.test.mjs`:**
  - `ScribeReplay.run` condition expiry suite:
    - 3 present-day scenes: Scene 1 unpinned `condition` becomes `Status.Expired` (dropped from `InForce`, `fact.ended === null`), Scene 2 and Scene 3 conditions stay `InForce`.
    - Pinned, `made`, `decided`, `Operator`, `Notes`, operator-edited (`edits`), and Scene-2-refined conditions stay `InForce`.
    - Flashback scenes do NOT increment present-day scene count and flashback conditions do NOT expire (tested both with `messages` and with `messages = null`).
    - Rollback (withdrawing Scene 3 turns/entries and replaying) restores Scene 1's condition to `InForce`.
  - Update literal checks in `tests/scribe.test.mjs:10680` (`PromptAnyValueAfterBelonging[1]` `trait (`) and `10688` (`PromptRule2Lines.Legacy`) and verify all 4 `PromptRule2Lines` keys forbid `ability, trait, or condition` and `ability`/`trait` descriptions are updated.
  - `PedantService.checkTurn` scoping suite:
    - Hidden `RF5` leak is NOT dropped when present pair `R1` has 4 `public` `deep` facets (`RF1..RF4`) + 1 `hidden` `steady` facet (`RF5`) unknown to speaker -> `RF5` appears in both `DOES NOT KNOW:` and `LEDGER:`, and leak finding validates cleanly.
    - Absent/named relationship pairs excluded from `LEDGER:` and `DOES NOT KNOW:` while Items/Pacts on mentioned places stay included.
    - Homonym active walk-on never pulls absent Cast's `subject`-keyed relationships into Pedant.
    - Public `Fixed`/`Moving`/pinned/`belonging`/`relation` (including `fact.target`) always included; unreferenced public `trait` omitted; keyword-matched `ability`/`feature`/`background` included while stop-word-only / unreferenced ones are omitted; restricted `trait` STILL appears in `DOES NOT KNOW:` and `LEDGER:` and produces a `SecretLeak` finding.
    - Real-shape *Echoes* `#228` Pedant fixture proving >65% LEDGER & `DOES NOT KNOW:` row reduction.
- **`tests/story-reminder.test.mjs`:**
  - Verify `Status.Expired` condition (`fact.ended = null`) is excluded from spoiler-free `StoryReminderContext` output.
- **`tests/engine.test.mjs`:**
  - `StorySlice.build` per-category cap suite: real-shape 95-fact Frost fixture (`40 trait`, `25 ability`, `16 condition` + `Fixed` + `Moving` + `pinned` + keyword-matched older `ability`), verifying all `Fixed`/`Moving`/`pinned`/`decided`/`rule`/`belonging` kept, keyword-matched older fact promoted into the 5-fact cap, stop-words do not falsely promote facts, capped totals honored, `capFactsPerCategory: false` opt-out works, non-boolean throws `TypeError`, and `scene: null` (`BrainRoundService`) works cleanly.

### Serial Verification Command Sequence (Task 2)
1. `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits.
2. Serial `node --test`: `scribe.test.mjs`, `book-pass.test.mjs`, `story-reminder.test.mjs`, `relational-knowledge.test.mjs`, `brain.test.mjs`, `flashback-engine.test.mjs`, `stage5-hooks-lorebook-engine.test.mjs`, `solo-engine.test.mjs`, `engine.test.mjs`, `http.test.mjs`, `ui.test.mjs`.

---

## Task 3 — Prompt Caching (`cache_control`), Static-First Prefix Layout, `FormatRepair` Forwarding & `cachedTokens` Telemetry (Spec Part C)

### Goal
Reorder play-stage prompts static-before-dynamic so within-turn `CharacterBrain` calls share a byte-identical cached prefix and `Director`/`Narrator`/`Pedant`/`Scribe` preserve static prefixes across turns and retries; serialize explicit `cache_control: { type: 'ephemeral' }` breakpoints in `OpenRouterClient` + `FormatRepair`; log `cachedTokens` and `cacheWriteTokens` in `ReplyLog`.

### Files & Exact Signatures

1. **`src/openrouter/OpenRouterClient.mjs`**
   - Add to `OpenRouterClient.Settings`:
     - `AllowedMessageKeys: Object.freeze(['role', 'content', 'cacheable', 'cacheBreakpoint'])`
     - `CacheControlEphemeral: Object.freeze({ type: 'ephemeral' })`
     - Strict validation error messages for unknown message keys (`TypeError`), non-boolean `cacheable` (`TypeError`), non-integer/out-of-range `cacheBreakpoint` (`TypeError` / `RangeError`), mutually exclusive `cacheable: true` + non-null `cacheBreakpoint` (`RangeError`), and invalid `flattenMessageContent` input (`TypeError`).
   - Export static helper `OpenRouterClient.flattenMessageContent(content)`:
     - If `typeof content === 'string'`, return `content`.
     - If `Array.isArray(content)`, validate each part is a plain object; concatenate `part.text` for `part.type === 'text'` parts (joining with `''`), returning a string.
     - Otherwise throw `TypeError`.
   - Update `#prepareRequest`:
     - Validate `messageEntry` keys against `AllowedMessageKeys` (`TypeError` on unknown keys).
     - Explicit unset semantics: `cacheable === undefined || cacheable === false` is disabled (`TypeError` on any non-boolean when provided); `cacheBreakpoint === undefined || cacheBreakpoint === null` is unset (`TypeError` on non-integer/non-number, `RangeError` if `<= 0` or `> content.length`); setting `cacheable === true` AND `cacheBreakpoint !== null && cacheBreakpoint !== undefined` throws `RangeError`.
     - Compute `promptChars` from raw `messageEntry.content.length`.
     - Serialize `payload.messages` entries:
       - Plain `{ role, content }` string when neither `cacheable === true` nor non-null `cacheBreakpoint` is set, OR when `cacheable === true && content.length === 0`.
       - When `cacheable === true && content.length > 0`: `{ role, content: [{ type: 'text', text: content, cache_control: { type: 'ephemeral' } }] }`.
       - When non-null `cacheBreakpoint` is set: `{ role, content: [{ type: 'text', text: content.slice(0, cacheBreakpoint), cache_control: { type: 'ephemeral' } }, ...(cacheBreakpoint < content.length ? [{ type: 'text', text: content.slice(cacheBreakpoint) }] : [])] }`.
   - Update `#extractUsage(rawUsage)`:
     - Read `rawUsage.prompt_tokens_details?.cached_tokens` -> `cachedTokens` (non-negative truncated int or `null`) and `rawUsage.prompt_tokens_details?.cache_write_tokens` -> `cacheWriteTokens` (non-negative truncated int or `null`).
     - Return `{ promptTokens, completionTokens, cachedTokens, cacheWriteTokens, costUsd }`.
   - Update `stream()` (`line 1158`): initialize `let usage = this.#extractUsage(null);` so no-usage streams still return `cachedTokens: null, cacheWriteTokens: null`.

2. **`src/openrouter/FormatRepair.mjs`**
   - Add `AllowedRunOptionKeys` validation (`TypeError` on unknown keys or symbol keys, matching the strict Security law) to `FormatRepair.run`, including optional `systemCacheable = false` and `systemCacheBreakpoint = null`:
     - Reject non-boolean `systemCacheable` (`TypeError`), invalid `systemCacheBreakpoint` (`TypeError`/`RangeError` if not `null` or safe integer in `1..systemPrompt.length`), and both `systemCacheable === true` and `systemCacheBreakpoint !== null` (`RangeError`).
   - Attach `cacheable: true` or `cacheBreakpoint: systemCacheBreakpoint` onto `messages[0]` (`role: 'system'`) passed to `client.complete(...)`.

3. **`src/engine/CharacterBrain.mjs`**
   - Replace `CanonRuleWithGlossary` and `CanonRuleWithoutGlossary` in `CharacterBrain.Settings` with a single unified `CanonRule` (removing unused constants); update `LorebookRule` to be unconditional (*"When `<lorebook>` is present..."*).
   - Reorder `system` in `CharacterBrain.buildMessages` into two contiguous zones joined by `\n\n`:
     - **Zone 1 (Shared static prefix — byte-identical across all cast members in the same turn):**
       1. Role-neutral framing line + `RuleLines.Settings.AuthorityLine` (`You are playing a character in an ongoing adult fiction roleplay. You write only your character's own reply.\n${RuleLines.Settings.AuthorityLine}` — keeps `'You write only'` so existing stage detection remains accurate).
       2. `<campaign>`.
       3. Optional `flashbackFrameBlock`.
       4. `<campaign_rules>`.
       5. `<player_overrules>`.
       6. Role-neutral `<rules>` (replacing `${characterName}` interpolations with `your character` / `this character`, using unified `CanonRule` and unconditional `LorebookRule`).
       7. `<active_encounters>` and `<remote_encounters>`.
     - **Zone 2 (Per-character dynamic suffix):**
       8. Role anchor `You are playing ${characterName}.` (always emitted at top of Zone 2, even when `identityBlock === null`) + optional `<identity>`.
       9. `<portrayal>`.
       10. `<lorebook>`.
       11. `<relationships>`.
       12. `<glossary>`.
       13. `<story_state>`.
       14. `<witnessed_memory>`.
   - Attach `cacheBreakpoint: zone1Text.length` on `messages[0]` (Zone 2 is always non-empty because `You are playing ${characterName}.` is always present).

4. **`src/engine/Director.mjs`**
   - Refactor both Solo and Ensemble system prompt construction inside `Director.planTurn` into builders returning `{ systemPrompt, cacheable, cacheBreakpoint }` atomically:
     - **Zone 1 (Static campaign prefix):** Role intro, `Strict rules`, static rules, campaign rules, scene styles, tagged output format, PLUS static campaign context moved from `user` into `system`: `CAMPAIGN PREMISE`, `SECRET PREMISE` (if non-empty), `STYLE NOTES` (Solo), `WORLD DIRECTION` (if non-empty), `SESSION FOCUS` (if non-empty), `PLAYER OVERRULES` (Ensemble, if non-empty), `PLAYER CHARACTER` (Solo, if non-empty).
     - **Zone 2 (Dynamic scene-scoped suffix):** `<relationships>` (when non-empty).
     - Set `cacheBreakpoint = zone1Text.length, cacheable = false` when Zone 2 is non-empty, else `cacheable = true, cacheBreakpoint = null`.
     - In Ensemble mode, `buildEnsemblePrompt(true)` at `line 1796` swaps `{ systemPrompt, cacheable, cacheBreakpoint }` atomically when `sceneBlocks.length > 0` so `cacheBreakpoint` never drifts into Zone 1.
   - Keep only per-turn/scene-mutating sections in `userPromptSections` (`FLASHBACK FRAMING`, `CURRENT SCENE STATE`, `<scene_roster>`, `<departed_encounters>`, `CAST ROSTER` / `ENCOUNTER CONFIG`, `OPEN THREADS`, `<glossary>`, `CAMPAIGN HOOKS`, `CHARACTER WANTS`, `RECENT TURNS`, `ENCOUNTER ROLL`, `PLAYER SCENE HEADER`, `CURRENT TURN INPUT`, `<gate_correction>`).
   - Attach `cacheable` / `cacheBreakpoint` onto `messages[0]` for `client.complete(...)`, return `systemCacheable` and `systemCacheBreakpoint` on `RefusalRouter`'s `executeAttempt` result (`Director.mjs:1871-1905`), and pass those exact attempt values to `FormatRepair.run(...)` (`Director.mjs:1895`) so even a `nonExplicit: true` fallback uses its own exact `cacheBreakpoint`.

5. **`src/engine/Narrator.mjs`**
   - Partition `system` sections into:
     - **Zone 1 (Static prefix):** opening `roleLine + AuthorityLine`, `<campaign>`, `<secret_premise>`, optional `flashbackFrameBlock`, `<player>` (Solo), `<player_voice>`, `<campaign_rules>`, `<player_overrules>`, `<rules>`.
     - **Zone 2 (Dynamic per-turn suffix):** `<scene_state>` (Solo), `<active_encounters>`, `<remote_encounters>`, `<glossary>`, `<story_state>`.
   - Attach `cacheBreakpoint: zone1Text.length` on `messages[0]` when Zone 2 is non-empty, or `cacheable: true` when Zone 2 is empty.

6. **`src/scribe/PedantService.mjs` & `src/scribe/ScribeService.mjs`**
   - Set `cacheable: true` on `messages[0]` (`role: 'system'`) in `PedantService.checkTurn` and `ScribeService.updateMemory`, and pass `systemCacheable: true` to `FormatRepair.run` (`PedantService.mjs:1655`, `ScribeService.mjs:1574`).

### Breaking Tests & Existing Integration Test Updates
- **`tests/openrouter.test.mjs`:**
  - Multipart `cache_control: { type: 'ephemeral' }` split on `cacheBreakpoint` and whole-message `cacheable: true` across both `complete()` and `stream()`.
  - Empty-string `cacheable: true` falls back to plain string `''`.
  - Validation rejections: unknown message key (`TypeError`), non-boolean `cacheable` (`TypeError`), out-of-range/non-integer `cacheBreakpoint` (`TypeError`/`RangeError`), both `cacheable: true` and non-null `cacheBreakpoint` (`RangeError`); `cacheable: false` + `cacheBreakpoint: null` accepted cleanly.
  - `OpenRouterClient.flattenMessageContent` on strings, multipart text arrays, and invalid input (`TypeError`).
  - `prompt_tokens_details` extraction (`cachedTokens`, `cacheWriteTokens`) on `complete()`, `stream()` (both with usage frame and default no-usage fallback), and `generateImage()`; update the 7 existing `assert.deepEqual(usage, ...)` checks (`lines 510, 700, 739, 2086, 2163, 2311, 3941`).
  - `ReplyLog` logging preserves `cache_control` in `requestMessages` (with secret redaction) and writes `usage.cachedTokens` / `usage.cacheWriteTokens`.
- **`tests/format-repair.test.mjs` & `tests/reply-log.test.mjs`:**
  - `FormatRepair.run` forwards `systemCacheable` / `systemCacheBreakpoint` to `messages[0]`, rejects unknown option keys (`TypeError`) and invalid/conflicting cache options.
  - `ReplyLog` records `cachedTokens` and `cacheWriteTokens` cleanly.
- **11 `fetchImpl` integration test suites (`OpenRouterClient.flattenMessageContent` migration):**
  - Update wire-payload readers (including secondary inline `new OpenRouterClient({ fetchImpl })` helpers at `tests/engine.test.mjs:27674`, `tests/solo-engine.test.mjs:7134, 8993`, `tests/scribe.test.mjs:11937`, and `tests/cast-alias-collision.test.mjs:214, 606`) across: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/generator.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/http.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/private-thoughts.test.mjs`, and `tests/cast-alias-collision.test.mjs` so zero string-method crashes and zero silently-neutered negative `.includes(forbidden) === false` leak checks occur.
  - Update affected prompt-structure/placement & wire `deepEqual` tests:
    - `tests/engine.test.mjs`: `9424, 9548` (role-neutral `<rules>`), `10649-10703` (`CharacterBrain` section order & unconditional `LorebookRule`), `14653-14659` (Director overrule in `system`), `20739, 21505` (wire `deepEqual`), `23965-23989, 24355-24370, 24759-24905, 30628` (`CharacterBrain` `<rules>` / `CanonRule`), `24952-24967, 37559-37655, 38566-38589` (Ensemble Director static sections in `system`), `28847-28848, 29826` (`You are playing <Name>.` lookup in Zone 2 instead of byte-0 `.startsWith('You are <Name>')`).
    - `tests/solo-engine.test.mjs`: `2718-2720, 2837` (`PLAYER CHARACTER:` in `system`), `5900-5970, 9525-9650, 9684-9752, 9865-9866` (Solo Director static sections in `system`).
    - `tests/rp22-hygiene.test.mjs`: `532, 1501` (`CharacterBrain` `<rules>`).
- **New caching invariant tests (in `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`):**
  - **Within-turn `CharacterBrain` shared prefix:** Play an Ensemble turn with 2+ cast responders (and a flashback turn with 2+ cast responders) and assert `wireCalls[mind1].messages[0].content[0]` (text + `cache_control: { type: 'ephemeral' }`) is **byte-for-byte identical** to `wireCalls[mind2].messages[0].content[0]`, while `content[1].text` starts with `You are playing <Name>.` and carries each character's own `<identity>`, `<lorebook>`, `<relationships>`, `<story_state>`.
  - **`Director.planTurn` prefix invariance + `SceneWantRules` + `RefusalRouter` repair sync:** Assert Zone 1 (`content[0].text` + `cache_control`) is byte-identical across consecutive turns and `<gate_correction>` replans (Solo and Ensemble); when `SceneWantRules` is added in Ensemble, `content[0].text` still ends cleanly before `<relationships>` (`content[1].text`); on a `nonExplicit` fallback + `FormatRepair`, the repair request carries the fallback attempt's exact `cacheBreakpoint`.
  - **`Narrator` (Solo `<scene_state>` in Zone 2, Ensemble), `PedantService`, `ScribeService` & `FormatRepair`:** Assert `cache_control: { type: 'ephemeral' }` is sent on primary calls and preserved on format-repair retries, and Solo Narrator Zone 1 stays byte-identical across turns when `<scene_state>` changes.

### Serial Verification Command Sequence (Task 3)
1. `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits.
2. Serial `node --test`: `openrouter.test.mjs`, `format-repair.test.mjs`, `reply-log.test.mjs`, `turn-engine-reply-log.test.mjs`, `refusal-routing.test.mjs`, `beat-regenerate.test.mjs`, `flashback-engine.test.mjs`, `private-thoughts.test.mjs`, `cast-alias-collision.test.mjs`, `rp22-hygiene.test.mjs`, `story-drive-stage3-engine.test.mjs`, `story-drive-stage4-engine.test.mjs`, `stage5-hooks-lorebook-engine.test.mjs`, `book-pass.test.mjs`, `generator.test.mjs`, `scribe.test.mjs`, `solo-engine.test.mjs`, `engine.test.mjs`, `http.test.mjs`, `ui.test.mjs`.

---

## Execution Order

1. Operator approves this plan (Draft 2).
2. Execute **Task 1** -> code-law audit -> serial verification -> adversarial review (`Gemini Carbon (High)`) -> hand-off -> operator commits.
3. Execute **Task 2** -> code-law audit -> serial verification -> adversarial review (`Gemini Carbon (High)`) -> hand-off -> operator commits.
4. Execute **Task 3** -> code-law audit -> serial verification -> adversarial review (`Gemini Carbon (High)`) -> hand-off -> operator commits.
