# World-Knowledge Fact Scoping & Scribe Domain Alignment (RP #34) — Implementation Plan

Date: 2026-12-17
Spec: `docs/superpowers/specs/2026-12-17-world-knowledge-fact-scoping-design.md` (Approved 2026-12-17)
Scope: `universe/worlds` (`RP #34`)
Status: Completed (2026-12-17; Task 1: 9b94535, Task 2 commit-ready)

## Execution Overview

Two self-contained tasks, each leaving the full test suite green and passing `code-law-audit` with zero hits:

- **Task 1 — Core 4-Tier Scope Parser, Log/Replay/Knowledge Engine & Pedant/TurnEngine Replay Wiring**
  - New `CampaignKnowledgeDomains`, `ScribeAnswer` 4-tier scope + RP #33 citation parity, `ScribeRepairFeedback`, `ScribeLogCore`, `ScribeReplay` (flashback detection + `subjectDomains`), `ScribeKnowledge` (`open`, `buildSubjectDomains`, `presentAt`, `domainKnowers`, `listeners`, `audience`, `knows`, `about`), `ScribeService` (scene synthesis, `#loadDomainSources`, `describeChanges`), `PedantService` (`LEDGER` scope tags, Rule 1, `resolveFinding` fallbacks), and `TurnEngine.#recoverMissingScenes` domain replay.
  - Updates affected existing tests (`tests/scribe.test.mjs`, `tests/engine.test.mjs`, `tests/seed.test.mjs`) and adds comprehensive unit + Turn `#192`/`#194` regression tests.
- **Task 2 — Scribe/BookPass Prompts, Director NPC Domain Seeding, Book HTTP API & Inspector UI**
  - `ScribeAnalyzer` & `BookPassService` (`KNOWLEDGE DOMAINS:` + 4-tier `=== FACTS` rules + `LEDGER` scope markers), `ScribeService` passing `knowledgeDomains` into `ScribeAnalyzer`, `TurnEngine` replacing glossary-only domain loop with `CampaignKnowledgeDomains.collect`, `Director` tightened status/affiliation `NpcKnowledgeBaseRule` + uncapped campaign domains, `Router` `/api/campaigns/:id/memory` `scope`/`domains`/search, and `InspectorDrawer` scope badges on Book cards & Findings `Active Rulings`.
  - Updates `tests/stage5-hooks-lorebook-engine.test.mjs` and adds prompt, Director, BookPass, HTTP, and UI tests, plus ledger sync.

---

## Task 1 — Core 4-Tier Scope Parser, Log/Replay/Knowledge Engine & Pedant/TurnEngine Replay Wiring

### Files to Create / Edit

1. **Create `src/engine/CampaignKnowledgeDomains.mjs`**
   - Frozen object `CampaignKnowledgeDomains` with `Settings` (`Zero`, `StringType`, `ObjectType`, `AllowedKeys: Object.freeze(['glossaryEntries', 'characters', 'encounterNpcs', 'scribeState'])`, `Errors`) and static-like method:
     ```js
     /**
      * @param {{glossaryEntries?: ReadonlyArray<object>, characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, scribeState?: object | null}} [sources]
      * @returns {readonly string[]}
      * @throws {TypeError}
      */
     collect(sources = {})
     ```
   - Validates `sources` is a plain object (`Object.getPrototypeOf(sources) === Object.prototype || Object.getPrototypeOf(sources) === null`) and rejects any unknown key with **`TypeError`** (never `PlainObjectCheck.assert`, which throws `RangeError`).
   - Validates each provided collection (`glossaryEntries`, `characters`, `encounterNpcs` must be arrays when defined; `scribeState` must be `null` or plain object when defined; otherwise throws `TypeError`).
   - Extracts trimmed lowercase non-empty domain strings from:
     1. `glossaryEntries[].knowledgeDomains`
     2. `characters[].knowledgeDomains`
     3. `encounterNpcs[].knowledgeDomains`
     4. `scribeState.facts[]` where `fact.status === ScribeReplay.Status.InForce` and `Array.isArray(fact.domains)`
   - Returns `Object.freeze([...domainSet].sort())`.

2. **Edit `src/scribe/ScribeAnswer.mjs`**
   - Import `WorldTemplate` from `../store/WorldTemplate.mjs`.
   - Export `Scope: Object.freeze({ Public: 'public', Domain: 'domain', Scene: 'scene', Hidden: 'hidden' })`.
   - Add `Settings` constants:
     - `SceneWord: 'scene'`
     - `DomainFieldLabel: 'fact.domains'`
     - `DomainSeparator: ','`
     - `Three: 3`
     - Getter `DomainPrefixPattern`: `/^domains?\s*:\s*([\s\S]*)$/i`
     - Getter `TrailingParenthesizedCitationScope`: `/^([\s\S]+?)\s*(\([^()]+\))\s+(hidden|scene|domains?\s*:[\s\S]+)$/i`
   - Add `parseScopeField(field)`:
     - `@param {string} field`
     - `@returns {Readonly<{scope: string, domains: readonly string[], error?: undefined}> | Readonly<{error: string}> | null}`
     - Checks `bare(field) === HiddenWord` -> `{ scope: Hidden, domains: [] }`, `bare(field) === SceneWord` -> `{ scope: Scene, domains: [] }`, `DomainPrefixPattern.exec(field.trim())` -> split on `,`, normalize via `WorldTemplate.normalizeKnowledgeDomains(rawParts, settings.DomainFieldLabel)` inside `try/catch` (returning `{ error: Reason.Shape }` on empty list or `TypeError`/`RangeError`), return `{ scope: Domain, domains: Object.freeze([...normalized].sort()) }`. Else `null`.
   - Add `isValidScopeField(field)`:
     - `@param {string} field`
     - `@returns {boolean}`
     - Returns `parsed !== null && !Object.hasOwn(parsed, 'error')`.
   - Update `extractTrailingCitation(value, { allowTrailingScope = false } = {})`:
     - First check strict end-of-string `TrailingParenthesizedCitation` (`/^([\s\S]+?)\s*(\([^()]+\))$/`). If `prefix.length > 0 && ScribeAnswer.citation(citation) !== null`, return `{ prefix, citation, trailingScope: null }`.
     - Next, if `allowTrailingScope`, check `TrailingParenthesizedCitationScope`: require `prefix.length > 0`, `ScribeAnswer.citation(citation) !== null`, and `ScribeAnswer.isValidScopeField(scopeText)`. Return `{ prefix, citation, trailingScope: scopeText }`.
     - Else `null`.
   - Update `extractFields(block, line)` for `block === settings.Facts`:
     - When `fields.length >= settings.FactFields` and `ScribeAnswer.citation(fields.at(settings.Last)) === null`:
       - **Step 1:** Call `extractTrailingCitation(fields.at(settings.Last))` (end-of-string citation). If matched, return `[...fields.slice(Zero, Last), match.prefix, match.citation]`. (Handles `| text (#4)`, `| hidden (#4)`, `| scene (#4)`, `| domain: cathedral, law (#4)`, `| recalls duel (#10) | domain: cathedral (#67)`.)
       - **Step 2:** Call `extractTrailingCitation(fields.at(settings.Last), { allowTrailingScope: true })`. If matched with `match.trailingScope !== null`, return `[...fields.slice(Zero, Last), match.prefix, match.citation, match.trailingScope]`. (Handles `| text (#4) hidden`, `| text (#4) scene`, `| text (#4) domain: cathedral`.)
       - **Step 3:** If `fields.length >= settings.MinFactFieldsWithTrailingHidden` (`4`) and `ScribeAnswer.isValidScopeField(fields.at(settings.Last))`, check `target = fields.at(settings.Last - settings.One)`: if `ScribeAnswer.citation(target) === null`, call `extractTrailingCitation(target)` and if matched return `[...fields.slice(Zero, Last - One), match.prefix, match.citation, fields.at(Last)]`. (Handles `| text (#4) | scene`, `| text (#4) | domain: cathedral`.)
   - Update `text(fields, { rejectScopeMarkers = false } = {})`:
     - Keep existing `HiddenWord` check; when `rejectScopeMarkers` is `true`, also reject any field where `ScribeAnswer.parseScopeField(field) !== null` (never runs on `CHANGES`, `SCENES`, `NIGHTS`, `THREADS`, `QUESTIONS`, or `CONTRADICTIONS`).
   - Update `Readers.FACTS(fields)`:
     - Parse optional trailing scope via `parseScopeField(fields.at(Last))` (return `Reason.Shape` on `{ error }`), extract `citationField` and `body`, parse optional pre-citation scope via `parseScopeField(body.at(Last))` (return `Reason.Shape` on `{ error }` or duplicate scope `scopeBefore && scopeAfter`), call `ScribeAnswer.text(core.slice(ThirdField), { rejectScopeMarkers: true })`, validate `label`, `category`, `citation`.
     - Emit `{ type: Fact, label, category, target, text, position: cited.first, hidden: effective.scope === Hidden, scope: effective.scope, domains: effective.domains }`.
   - Update `parseStory(text)` (`ScribeAnswer.mjs:1156-1162`):
     - Replace `ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord` with `ScribeAnswer.isValidScopeField(fields.at(settings.Last))` so `sourceCitation` is preserved for trailing `hidden`, `scene`, and `domain:` facts.

3. **Edit `src/scribe/ScribeRepairFeedback.mjs`**
   - Append concise scope-column guidance to `Settings.ReasonHints.Shape`: mention optional `| scene`, `| hidden`, or `| domain: tag1, tag2` before `| #n`.

4. **Edit `src/scribe/ScribeLogCore.mjs`**
   - Add private/frozen helper `ScribeLogCore.normalizeFactScope(operation)` validating optional `scope` (`Object.values(ScribeAnswer.Scope)`) and `domains` (array of non-empty lowercase strings via `WorldTemplate.normalizeKnowledgeDomains`, required non-empty when `scope === Domain`, empty/omitted otherwise; if `scope === Hidden`, `hidden` must be `true` or omitted; if `scope` omitted, derives `hidden ? Hidden : Public`).
   - `Resolvers.Fact`: persist `scope` and `...(domains.length > 0 ? { domains: [...domains] } : {})` alongside `hidden: scope === Hidden`.
   - `Resolvers.Refine` / `Change`: inherit `scope: named.scope ?? (named.hidden ? Hidden : Public)` and `...(Array.isArray(named.domains) && named.domains.length > 0 ? { domains: [...named.domains] } : {})` alongside `hidden: named.hidden`.
   - `Resolvers.Scene`: preserve `...(operation.flashback === true ? { flashback: true } : {})` on `outcome.draft`.
   - `Rulers.Pin` (`:1064-1121`): validate optional `scope`/`domains` (default from `winner` when present, else `operation` -> `hidden ? Hidden : Public`), store `scope` and `...(domains.length > 0 ? { domains: [...domains] } : {})` on `outcome.stored`.
   - `Rulers.AddFact` (`:1286-1352`): validate optional `scope`/`domains` (reject invalid `scope` or empty/invalid `domains` on `scope === Domain` with `InvalidOperation`), store `scope` and `...(domains.length > 0 ? { domains: [...domains] } : {})` on `outcome.stored`.
   - `keepFirst` (`:2070-2084`): copy `scope: fact.scope ?? (fact.hidden ? Hidden : Public)` and `...(Array.isArray(fact.domains) && fact.domains.length > 0 ? { domains: [...fact.domains] } : {})` onto each generated `Pin`.

5. **Edit `src/scribe/ScribeReplay.mjs`**
   - Import `ScribeKnowledge` from `./ScribeKnowledge.mjs` (check circular import: `ScribeKnowledge.mjs` imports `ScribeReplay.mjs` — to avoid a circular static dependency between `ScribeReplay` and `ScribeKnowledge`, build `subjectDomains` via a small helper or pass `ScribeKnowledge.buildSubjectDomains` cleanly: let's check! `ScribeKnowledge` only accesses `ScribeReplay.Status.InForce` inside `about()` at call time, so ESM live bindings work, OR even cleaner: keep `ScribeReplay` free of importing `ScribeKnowledge` by defining `ScribeReplay.buildSubjectDomains`? No, `ScribeKnowledge.buildSubjectDomains` belongs in `ScribeKnowledge` — wait: ESM handles circular module graphs cleanly when neither touches the other at module top-level evaluation! Verify `ScribeKnowledge.mjs` lines 1-30: it has ZERO top-level references to `ScribeReplay`, only inside `about()`!).
   - `ScribeReplay.file` (`:595`): derive `scope` (`operation.scope` if valid else `operation.hidden ? Hidden : Public`), `domains` (`scope === Domain && Array.isArray(operation.domains) ? Object.freeze([...operation.domains]) : Object.freeze([])`), and `hidden: scope === Hidden`.
   - `ScribeReplay.succeed` (`:687`): inherit `hidden: named.hidden`, `scope: named.scope ?? (named.hidden ? Hidden : Public)`, `domains: Object.freeze([...(named.domains ?? [])])`, and `audience` from `named`.
   - `ScribeReplay.Pinning.Pin` (`:1111-1134`, `made: true` branch): derive and store `hidden`, `scope`, and `domains` from `operation` identically to `ScribeReplay.file`.
   - `ScribeReplay.Conceal` (`:822`) & `applyConcealment` (`:1837`): set `hidden = true`, `scope = ScribeAnswer.Scope.Hidden`, `domains = Object.freeze([])`, `audience = ...`, `widened = null`, `told = []`.
   - `Scene` replay (`:1809-1824`):
     - Compute `hasFlashbackMessage`: `Array.isArray(messages) && messages.some((msg) => msg !== null && typeof msg === 'object' && typeof msg.position === 'number' && msg.position >= showing.firstPosition && msg.position <= showing.lastPosition && typeof msg.flashbackId === 'string' && msg.flashbackId.trim().length > 0)`.
     - Replace `wasPrivate` with `const wasFlashback = replaced !== undefined && replaced.flashback === true;`.
     - Store `flashback: wasFlashback || operation.flashback === true || hasFlashbackMessage` and `reach: (wasFlashback || operation.flashback === true || hasFlashbackMessage) ? ScribeAnswer.Reach.Private : operation.reach`.
   - `ScribeReplay.run(log, order, pending = null, fingerprints = null, edits = null, originals = null, messages = null, domainSources = null)`:
     - Compute `subjectDomains = ScribeKnowledge.buildSubjectDomains(subjects, domainSources)` and include `subjectDomains` inside `ScribeReplay.seal({ ..., subjectDomains })`.

6. **Edit `src/scribe/ScribeKnowledge.mjs`**
   - Import `ScribeCategory`, `ScribeText`, and `WorldTemplate` (or normalize strings directly without duplicating rules).
   - Remove now-unused `Layer` and `Settings.Opening` / `Settings.Closing` once `about()` sweep-line is replaced; add `Settings` constants (`Zero`, `ObjectType`, `StringType`, `AllowedDomainSourceKeys: Object.freeze(['characters', 'encounterNpcs'])`, `Errors`).
   - Update `open(scene)`:
     ```js
     return !scene.narrowed && scene.flashback !== true;
     ```
   - Add `buildSubjectDomains(subjects, domainSources)`:
     - Returns `{}` when `domainSources === null || domainSources === undefined`.
     - Validates `domainSources` is a plain object and rejects unknown keys with **`TypeError`**.
     - Builds survivor lookup from `subjects`, tracks `castLinkedSubjectIds` (from Cast `characters[].scribeSubjectId` resolved to active survivors).
     - Maps Cast `characters[].knowledgeDomains` via `scribeSubjectId` (or unique unlinked exact normalized `character.name` match on active `character`-kind subject).
     - Maps `encounterNpcs[].knowledgeDomains` via exact normalized `npc.name` (skipping unnamed NPCs where `normalizedNpcName.length === 0`) against active `character`-kind subjects (`label`/`name`/`aka`) whose survivor ID is NOT in `castLinkedSubjectIds`.
     - Returns frozen plain object `{ [survivorId]: Object.freeze([...sortedDomains]) }`.
   - Add `presentAt(state, position)`:
     - Calls `covering(state, position)`.
     - If `closed.length > 0`: intersection of attendees within `position` across `closed` -> `{ cover: Cover.Closed, there }`.
     - Else if `open.length > 0`: narrowest open scene's attendees within `position` -> `{ cover: Cover.Open, there }`.
     - Else: `{ cover: Cover.None, there: [] }`.
   - Add `domainKnowers(state, fact, subjectDomains = null)`:
     - Reads `map = subjectDomains ?? state.subjectDomains ?? null`.
     - If `map === null || !Array.isArray(fact.domains) || fact.domains.length === 0`, returns `[]`.
     - Returns survivor subject IDs in `map` whose domains intersect `fact.domains`.
   - Update `listeners(fact, cover, there, domainKnowers = [])`:
     - Exact 7-step precedence from spec §5.6 (`widened === Everyone` -> `Array.isArray(audience)` -> `Hidden` -> `Domain` [respecting `Cover.Closed` flashback isolation!] -> `Scene` -> `Public` [`noted || cover !== Cover.Closed` -> `Everyone`, else `Closed` room attendees]).
   - Update `audience(state, fact, subjectDomains = null)` and `knows(state, knower, fact, subjectDomains = null)`.
   - Update `about(state, knower, subject, subjectDomains = null)`:
     - Preserve `attended` scene calculation (`:220-254` using updated `open(scene)`).
     - Replace the sweep-line `stretches`/`events`/`depth`/`places` loop with direct per-wording evaluation via `ScribeKnowledge.knows(state, reader, wording, subjectDomains)`.

7. **Edit `src/scribe/ScribeService.mjs`**
   - Update `synthesizeSceneOperations` (`:608-610` & `:775-784`):
     - `const reach = isFlashbackTurn ? ScribeAnswer.Reach.Private : ScribeAnswer.Reach.Public;`
     - Include `...(group.flashbackId !== null ? { flashback: true } : {})` on synthesized scene ops.
   - Add private `#loadDomainSources(campaignId)` returning `{ characters: this.listAllCharacters(campaignId), encounterNpcs: typeof this.#store.listAllEncounterNpcs === defaults.FunctionType ? this.#store.listAllEncounterNpcs(campaignId) : [] }`.
   - Pass `domainSources` into every `ScribeReplay.run(...)` call in `ScribeService`: `loadState` (`:202`), `fileCardAppearance` (`:268`), `concealFact` (`:330`), `prepareFlashbackExitWidening` (`:922`), `ensureCharacterSubjects` (`:1004`), `withdrawFlashbackExit` (`:1053`), `updateMemory` (`:1117, 1168, 1195, 1464`), and `#applyTellOperations` (`:2051, 2057`, covering both `tellPreview` and `tellCommit`).
   - Update `describeChanges()` (`:1651-1665`): add `'subjectDomains'` to `coveredStateKeys`, and `'scope'`, `'domains'` to `factCoveredKeys`.

8. **Edit `src/scribe/PedantService.mjs`**
   - Update `Prompt` Rule 1 (`:47`): `"Never report a restricted ((hidden), (scene-only), or (domain: ...)) fact or a passing condition as contradicted."`
   - Update `LEDGER` restricted suffix (`:876-882`): emit `(domain: tag1, tag2)` when `fact.scope === Domain && fact.domains.length > 0`, `(scene-only)` when `fact.scope === Scene`, and `(hidden)` otherwise when `this.isRestricted(state, fact)`.
   - In `resolveFinding()` (`:1521, 1581, 1597-1622, 1640-1649`):
     - Build `domainSources` from `this.#scribeService.listAllCharacters(validatedCampaignId)` + `this.#store.listAllEncounterNpcs?.(validatedCampaignId) ?? []` and pass to `ScribeReplay.run(...)`.
     - Preserve `scope` and `domains` alongside `hidden` in the `Pin` and `AddFact` fallback rulings (`switchesBuildForm` and `removedBeforePin`).

9. **Edit `src/engine/TurnEngine.mjs`**
   - In `#recoverMissingScenes` (`:2270, 2293`): pass `domainSources = { characters: allCharacters, encounterNpcs: typeof this.#store.listAllEncounterNpcs === engineSettings.FunctionType ? this.#store.listAllEncounterNpcs(campaign.id) : [] }` to both `ScribeReplay.run(...)` calls.

### Break-It Tests for Task 1

- **`tests/scribe.test.mjs`:**
  - `ScribeAnswer`: all 4 scopes (`public`, `domain: cathedral, law`, `domains: arcane`, `scene`, `hidden`) before/after citation; RP #33 glued/piped parenthesized citations (`| domain: cathedral (#4)`, `| (#4) domain: cathedral`, `| text (#4) | domain: cathedral`, `| recalls duel (#10) | domain: cathedral (#67)`, `| scene (#4)`, `| (#4) scene`); `parseStory()` preserving `sourceCitation` on trailing `scene` and `domain:` spans; rejection of empty `domain:`, invalid `domain: <bad>`, duplicate `| hidden | scene | #4`; unpiped `"left the scene (#4)"` staying `public`; non-`FACTS` blocks (`QUESTIONS`, `CHANGES`, `NIGHTS`, `THREADS`) accepting `"scene"` / `"Scene?"`.
  - `ScribeReplay` + `ScribeKnowledge`:
    - Live `SceneType.Private` synthesizes `Reach.Public`; untagged facts are `Everyone`.
    - `scene` fact in `Open` scene restricts to `[subject, ...attendeesAtPosition, ...told]`.
    - `domain: cathedral` fact known to Cast + Encounter NPCs with `cathedral` + scene attendees + `TOLD`, hidden from outsiders.
    - Legacy stored `{ type: 'Scene', reach: 'Private' }` (no `flashback`, `narrowed: false`) replays as `Open`.
    - Flashback scene (`turn.flashbackId !== null` and `operation.flashback === true`) stays `Closed` for `public`, `domain`, and `scene` facts until `Told` exit `Widen`.
    - Operator `Narrow` ruling (`scene.narrowed === true`) stays `Closed`.
    - `Change`, `Refine`, `Pin` (`made: true`), `keepFirst`, and `PedantService.resolveFinding` preserve `scope` and `domains`; `Conceal` / `CONCEALED:` narrows `domain`/`scene`/`public` to `scope: 'hidden'` + explicit `audience` preserving prior domain knowers via `attachConcealKnowers`.
    - `ScribeKnowledge.about()` matches `knows()` on `public`, `domain`, `scene`, `hidden` in open and closed scenes.
    - `ScribeKnowledge.buildSubjectDomains`: merged subjects (`survivor`), Encounter NPC match without Cast collision, unnamed NPC (`name: ''`) skipped, unknown option key throws `TypeError`.
    - `ScribeService.describeChanges`: zero spurious `subjectDomains` / `scope` / `domains` noise on `tellPreview`/`tellCommit` and `concealFact`.
  - **Turn `#192`/`#194` Pedant regression:** indoor shop establishes `F673` (`public`), `F674` (`domain: cathedral`), `F675` (`scene`); at Apothecary's Gate, Encounter NPC Brother Aldous (`knowledgeDomains: ['cathedral']`) knows `F673` and `F674` (zero `SecretLeak`), does NOT know `F675` (`(scene-only)`), while untagged bystander has `F674` in `DOES NOT KNOW` with `(domain: cathedral)`.
  - Update existing assertions for the new contract at `tests/scribe.test.mjs:402, 772, 1141, 1480, 18666-18688`.
- **`tests/engine.test.mjs` & `tests/seed.test.mjs`:**
  - `CampaignKnowledgeDomains.collect` union across all 4 sources + unknown key throws `TypeError`.
  - `StorySlice.build` exposes `domain` facts to matching cast `CharacterBrain`, hides from non-matching cast, keeps `omniscient` seeing `public`/`domain`/`scene` and hiding `hidden`.
  - `TurnEngine` regeneration (`regenerateLatestTurn` / `regenerateBeat`) preserves `state.subjectDomains` in regenerated `<story_state>`.
  - Update old `SceneType.Private -> Closed` expectations at `tests/engine.test.mjs:5087, 5609, 6298, 6486, 17245` and `tests/seed.test.mjs:765, 1062`.

### Verification Commands (Task 1)

1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node --test /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs`
3. `node --test /var/www/demo_stuff/universe/worlds/tests/seed.test.mjs`
4. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (on all touched files)

---

## Task 2 — Scribe/BookPass Prompts, Director NPC Domain Seeding, Book HTTP API & Inspector UI

### Files to Edit

1. **Edit `src/scribe/ScribeAnalyzer.mjs`**
   - Add `Headings.KnowledgeDomains: 'KNOWLEDGE DOMAINS:'`, `Scene: ' scene'`, `DomainPrefix: ' domain: '` to `Settings`.
   - Update `PromptLines` (`StoryPrompt`):
     - Line `:129` `LEDGER` description: mention `pinned`, `hidden`, `scene`, or `domain: ...`.
     - `=== FACTS` block (`:137-139`): add `Label | category | statement | domain: tag1, tag2 | #n` and `Label | category | statement | scene | #n`.
     - Rule 7 (`:195`): allow `domain: ...`, `scene`, or `hidden` on restricted replacement facts.
     - Rule 8 (`:196`): replace scene-reach wording with all 4 visibility scopes (`public` default even indoors, `domain: tag1, tag2` preferring `KNOWLEDGE DOMAINS`, `scene` for private in-room disclosures, `hidden` for subject-only secrets), `TOLD` on restricted facts, `CONCEALED:`, and `FULLER:` scope inheritance, plus 2 concise Wrong/Right examples (public street decree mentioned indoors vs. church-internal protocol vs. private-room confession).
   - Update `NotesPromptLines` (`NotesPrompt`):
     - Line `:212` `LEDGER` description, `=== FACTS` block (`:220-222`), and Rule 6 (`:251`) to document `domain: tag1, tag2` and `scene` alongside `hidden`.
   - Update `LEDGER` formatter (`:503-516`): when `fact.widened !== ScribeLogCore.Settings.Everyone`, append `settings.Hidden` (`scope === Hidden` or `fact.hidden`), `settings.Scene` (`scope === Scene`), or `${settings.DomainPrefix}${fact.domains.join(settings.Comma)}` (`scope === Domain && fact.domains.length > 0`).
   - Update `input(state, player, stretch, profile = null, premise = '', secretPremise = '', knowledgeDomains = [])` and `notesInput(..., knowledgeDomains = [])`: emit `KNOWLEDGE DOMAINS:` section when `knowledgeDomains` is non-empty.

2. **Edit `src/scribe/ScribeService.mjs`**
   - Import `CampaignKnowledgeDomains` from `../engine/CampaignKnowledgeDomains.mjs`.
   - In `updateMemory()` and `tellPreview()`/`tellCommit()` (notes/story prompt builders): collect campaign domains via `CampaignKnowledgeDomains.collect({ glossaryEntries, characters, encounterNpcs, scribeState: state })` (guarding `typeof this.#store.listAllGlossaryEntries === defaults.FunctionType`) and pass to `ScribeAnalyzer.input()` / `ScribeAnalyzer.notesInput()`.

3. **Edit `src/scribe/BookPassService.mjs`**
   - Import `CampaignKnowledgeDomains` from `../engine/CampaignKnowledgeDomains.mjs`.
   - Update `Prompt`:
     - Line `:100` `LEDGER` description (`pinned`/`hidden`/`scene`/`domain`).
     - `=== FACTS` block (`:112-114`): add `domain: tag1, tag2` and `scene` lines.
     - Rules 4–5 (`:122-123`): match the 4-tier visibility rules and `TOLD` on restricted facts.
   - In `runForScene`: guard `typeof this.#store.listAllGlossaryEntries === types.Function` and `typeof this.#store.listAllEncounterNpcs === types.Function`, collect domains via `CampaignKnowledgeDomains.collect(...)`, and include `KNOWLEDGE DOMAINS:` in the user prompt (already covered by `RequestBudget` packing).

4. **Edit `src/engine/TurnEngine.mjs` & `src/engine/Director.mjs`**
   - `TurnEngine.mjs` (`:5159-5175`): replace the glossary-only domain loop with `CampaignKnowledgeDomains.collect({ glossaryEntries, characters: nonArchivedChars, encounterNpcs: allCampaignEncounterNpcs, scribeState: loadedScribe?.state ?? null })` (ensuring `loadedScribe` is available or loaded once without duplicate work).
   - `Director.mjs`:
     - Update `Settings.NpcKnowledgeBaseRule` (`:216`) to explicitly require assigning `knowledge="..."` on `<npc_add>` (and backfilling via `<npc_update>` when blank on active/remote NPCs) based on status, faction, church/order, guild, office, profession, or background (with concrete examples: lay-brother/priest -> church domain, guild factor -> trade/guild, watchman -> law/guard).
     - Update `Settings.NpcKnowledgeDomainsSuffixPrefix` (`:217`) to `' Active campaign knowledge domains: '`.
     - Replace `EncounterNpcRoster.parseKnowledgeDomains(glossaryDomains)` at `:773` with uncapped trim/lowercase/dedupe normalization so campaigns with >20 domains are not truncated.

5. **Edit `src/http/Router.mjs`**
   - In `GET /api/campaigns/:id/book` `enrichFact` (`:3353-3378`): add `scope` (`fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public)`) and `domains` (`Object.freeze([...(fact.domains ?? [])])`).
   - In `/book?query=` search filter (`:3433-3438`): include `Array.isArray(item.domains) ? item.domains.join(' ') : ''` and `item.scope ?? ''`.

6. **Edit `public/components/InspectorDrawer.mjs`**
   - Add private helper `#appendScopeBadge(container, item)` using existing `#buildBadge` variants and frozen copy constants:
     - Skip when `item.knownByLabels === 'Everyone'` or effective scope is `'public'`.
     - `scope === 'hidden'` (or `item.hidden` fallback): `this.#buildBadge('Hidden', 'is-warning')`
     - `scope === 'scene'`: `this.#buildBadge('Scene only')`
     - `scope === 'domain' && Array.isArray(item.domains) && item.domains.length > 0`: `this.#buildBadge(\`Domain: \${item.domains.join(', ')}\`)`
   - Call `#appendScopeBadge(headerRow, item)` on Book fact/relation/ruling cards (`:4663-4665`, replacing the old `if (item.hidden)` branch) AND wrap Findings `Active Rulings` title in `headerRow` (`item-card-row`, `:5266-5278`) calling `#appendScopeBadge(headerRow, ruling)`.

7. **Docs & Ledgers**
   - Update `docs/RP-TUNING-LEDGER.md` (`RP #34` -> `Done`) and `docs/MAJOR-TASKS-LEDGER.md` (move `RP #34` into Completed Foundations; keep `RP #35` queued).

### Break-It Tests for Task 2

- **`tests/scribe.test.mjs`:**
  - `ScribeAnalyzer.input` & `notesInput` include `KNOWLEDGE DOMAINS:` when non-empty and emit `scene` / `domain: cathedral, law` markers in `LEDGER`.
  - `ScribeService.updateMemory` forwards campaign domains (from glossary + characters + encounter NPCs + existing Scribe domain facts) into `ScribeAnalyzer`.
  - `BookPassService.runForScene` forwards `KNOWLEDGE DOMAINS:` and accepts `domain:` / `scene` facts without failing when store lacks optional `listAllGlossaryEntries`/`listAllEncounterNpcs` stubs.
- **`tests/engine.test.mjs` & `tests/stage5-hooks-lorebook-engine.test.mjs`:**
  - `Director.buildMessages` includes updated status/faction/church `NpcKnowledgeBaseRule`, `'Active campaign knowledge domains: '`, and >20 domains without silent truncation.
  - `TurnEngine` passes character, NPC, and Scribe book domains (not only glossary domains) into `Director`.
  - Update `tests/stage5-hooks-lorebook-engine.test.mjs:999` to `'Active campaign knowledge domains: arcane.'`.
- **`tests/http.test.mjs`:**
  - `GET /api/campaigns/:id/book` returns `scope` and `domains` for `public`, `domain`, `scene`, and `hidden` facts; `?query=cathedral` matches domain-scoped facts even when `"cathedral"` is only in `domains`.
- **`tests/ui.test.mjs`:**
  - `InspectorDrawer` renders `Domain: cathedral`, `Scene only`, and `Hidden` badges on Book cards and Findings `Active Rulings`, omits scope badges for `public` / `Everyone`-widened facts, and never emits nonexistent CSS classes or inline styles.

### Verification Commands (Task 2)

1. `node --test /var/www/demo_stuff/universe/worlds/tests/scribe.test.mjs`
2. `node --test /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs`
3. `node --test /var/www/demo_stuff/universe/worlds/tests/stage5-hooks-lorebook-engine.test.mjs`
4. `node --test /var/www/demo_stuff/universe/worlds/tests/http.test.mjs`
5. `node --test /var/www/demo_stuff/universe/worlds/tests/ui.test.mjs`
6. `node --test /var/www/demo_stuff/universe/worlds/tests/seed.test.mjs`
7. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (on all touched files)
