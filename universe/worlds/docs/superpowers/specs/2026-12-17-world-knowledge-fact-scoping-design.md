# World-Knowledge Fact Scoping & Scribe Domain Alignment (RP #34) — Design Spec

Date: 2026-12-17
Scope: `universe/worlds` (RP Tuning Ledger `#34`)
Status: Approved (2026-12-17)

## 1. Summary & Root Cause

Observed in *Finally Unsealed* (`6cc6fbfa-0a00-4060-9b7d-715a62a7c082`, Turns `#192` and `#194`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`):

- On Turn `#192`, Master Corve mentioned public Cathedral inquiry seals posted at the Apothecary's Gate while the party was inside his shop (`SceneType.Private`). Scribe recorded `F673` (`Cathedral of Saint Vaelen | feature | inquisitorial inquiry seals posted at the Apothecary's Gate... | #192`), and earlier recorded `F624` (`Bellford | feature | the Mage Tower annex sits two alleys north of the Guildhall`) indoors.
- `ScribeService.synthesizeSceneOperations()` (`src/scribe/ScribeService.mjs:608-610`) mapped every `SceneType.Private` turn to `ScribeAnswer.Reach.Private` (`Closed`).
- `ScribeKnowledge.listeners()` (`src/scribe/ScribeKnowledge.mjs:101-129`) restricted **every** story fact from a `Closed` scene to `[fact.subject, ...attendeesThere, ...told, ...widened]` regardless of whether the fact was public world info, faction/domain info, or a private-room disclosure.
- `PedantService` (`src/scribe/PedantService.mjs:850-883`) marked `F673` `(hidden)` and added `Brother Aldous does not know F673` to `DOES NOT KNOW`, flagging Cathedral lay-brother Brother Aldous for `SecretLeak` on Turn `#194` when he read his own church's public street seals aloud.

**Underlying architectural disconnect:** `SceneType.Private` in Worlds governs encounter odds and indoor ambience — not secrecy. Meanwhile, Worlds already models character world-knowledge via normalized `knowledgeDomains` across `glossary_entries`, `characters`, and Director-assigned `encounter_npcs` (RP #31 Wave C / RP #32), yet Scribe, `StorySlice`, and `PedantService` ignored `knowledgeDomains` and locked "who knows what" to the room where the player first heard the fact.

---

## 2. Locked Operator Rulings (2026-12-17)

1. **Fork 1 -> Option A (4-tier Scribe visibility aligned with `knowledgeDomains`):** Decouple `SceneType.Private` from blanket Scribe lockdown (only flashbacks and explicit operator `Narrow` rulings stay `Closed`). Facts carry one of four visibility scopes:
   - `public` (default): `Everyone` knows it (common world knowledge, public geography, public decrees, public events — regardless of indoor/outdoor scene).
   - `domain`: `domain: tag1, tag2` — specialist/faction/institutional knowledge known to `[fact.subject, ...matchingDomainSubjects, ...sceneAttendeesAtPosition, ...told, ...widened]`.
   - `scene`: confidential in-room event or disclosure known only to `[fact.subject, ...sceneAttendeesAtPosition, ...told, ...widened]`.
   - `hidden`: secret known only to `[fact.subject, ...told, ...widened]` (or explicit `audience` from `CONCEALED:` / `hiddenFeaturesKnownBy` / operator `AddFact`).
2. **Fork 2 -> Option A (Advisory campaign domain vocabulary + normalized tags):** Collect the campaign's active `knowledgeDomains` across `glossary_entries`, `characters`, `encounter_npcs`, and in-force domain-scoped Scribe facts, and pass them as `KNOWLEDGE DOMAINS:` to `ScribeAnalyzer` and `BookPassService`. Prefer existing tags; allow new normalized lowercase tags validated via `WorldTemplate.normalizeKnowledgeDomains`.
3. **Fork 3 -> Option A (Legacy stored `reach: 'Private'` scenes open on replay):** Treat legacy non-flashback `reach: 'Private'` scenes persisted in `scribe_books.book_json` as open on replay; keep flashback scenes (`scene.flashback === true`) and operator `Narrow`-ruled scenes (`scene.narrowed === true`) `Closed`. Immediately un-hides `F673`, `F624`, and other past indoor public facts on next load with zero DB migration.
4. **Fork 4 -> Option A + NPC status/affiliation domain seeding:** Keep `ScribeKnowledge` as the strict single source of truth across `StorySlice`, `PedantService`, `SceneImageService`, and Book API/UI (no fuzzy Pedant prompt override). Tighten `Director.mjs` (`NpcKnowledgeBaseRule`) and `TurnEngine.mjs` active domain collection so non-major NPCs receive `knowledge="..."` on `<npc_add>` (and backfilled on `<npc_update>` when blank) based on their **status, faction, church/order, guild, office, profession, or background** (e.g., a Cathedral lay-brother gets the church/cathedral domain).

---

## 3. Anti-Goals (A Build That Does Any of These Fails)

- Adding a SQLite schema migration or altering `scribe_books` / `findings` / `encounter_npcs` tables (RP #35's `findings.speaker_subject_id` is a separate task).
- Adding a fuzzy prompt override in `PedantService` telling the LLM to second-guess `DOES NOT KNOW`.
- Weakening flashback isolation: facts recorded inside a flashback turn (`turn.flashbackId !== null`) MUST stay `Closed` to flashback witnesses until explicit `Told` exit `Widen` — even if tagged `public` or `domain`.
- Weakening operator `Narrow` rulings (`scene.narrowed === true`), `CONCEALED:` / `ConcealFact`, `hiddenFeaturesKnownBy`, or `TOLD` / `Widen` precedence.
- Dropping RP #33 parenthesized citation tolerance on any of the 4 `=== FACTS` scope shapes.
- Adding direct Book editing UI (stays in Wave 2C).

---

## 4. Contract Seam Matrix

| Layer | File(s) | Responsibility / Contract | Change in This Wave |
|---|---|---|---|
| Shared Domain Vocabulary | `src/engine/CampaignKnowledgeDomains.mjs` (new) | Collects deduplicated, sorted, lowercase campaign domains from `glossaryEntries`, `characters`, `encounterNpcs`, and `scribeState.facts` (`scope === 'domain'`). | New frozen utility; replaces glossary-only loop in `TurnEngine.mjs` and supplies `ScribeService` and `BookPassService`. |
| NPC Domain Producer | `src/engine/Director.mjs`, `src/engine/TurnEngine.mjs` | Passes full `CampaignKnowledgeDomains.collect(...)` to Director; requires `<npc_add>` / `<npc_update>` `knowledge="..."` assignment from NPC status, faction, church/order, guild, office, profession, or background. | Updated `TurnEngine.mjs` domain collector + `Director.mjs` `NpcKnowledgeBaseRule` & suffix copy. |
| Scribe & BookPass Producers | `src/scribe/ScribeAnalyzer.mjs`, `src/scribe/BookPassService.mjs`, `src/scribe/ScribeAnswer.mjs`, `src/scribe/ScribeRepairFeedback.mjs` | Prompts document all 4 fact scopes (`public` default, `domain: ...`, `scene`, `hidden`) and include `KNOWLEDGE DOMAINS:`. `LEDGER` marks `hidden`, `scene`, and `domain: ...`. `ScribeAnswer` parses all 4 shapes (before/after citation + RP #33 parenthesized citations), validates domains via `WorldTemplate.normalizeKnowledgeDomains`, and rejects invalid/conflicting markers into repair feedback. | Updated prompts, `LEDGER` markers, `ScribeAnswer.Scope`, `ScribeAnswer.extractFields`, `ScribeAnswer.Readers.FACTS`, `ScribeAnswer.text`. |
| Core Log, Replay & Knowledge | `src/scribe/ScribeLogCore.mjs`, `src/scribe/ScribeReplay.mjs`, `src/scribe/ScribeKnowledge.mjs`, `src/scribe/ScribeService.mjs`, `src/scribe/ScribeIntakeAdapter.mjs` | Live scenes synthesize `Reach.Public`; flashbacks synthesize `Reach.Private` + `flashback: true`. Replay detects flashbacks via `operation.flashback` or `messages[i].flashbackId`, builds `state.subjectDomains` from Cast + Encounter NPCs, and preserves `scope`/`domains` across `Fact`/`Change`/`Refine`/`AddFact`/`Pin` (cleared on `Conceal`). `ScribeKnowledge` evaluates `open(scene)`, `presentAt(state, position)`, `domainKnowers`, `listeners`, `audience`, `knows`, and `about` consistently. | Updated `ScribeLogCore`, `ScribeReplay`, `ScribeKnowledge`, `ScribeService`. (`ScribeIntakeAdapter.attachConcealKnowers` inherits updated `ScribeKnowledge.audience` automatically.) |
| Runtime Consumers | `src/engine/StorySlice.mjs`, `src/scribe/PedantService.mjs`, `src/engine/SceneImageService.mjs` | `StorySlice` (`<story_state>`), `PedantService` (`isRestricted`, `DOES NOT KNOW`, `LEDGER` scope tags), and `SceneImageService` consume `ScribeKnowledge` with `state.subjectDomains`. | `PedantService` updates `LEDGER` markers & Rule 1 copy for `(scene-only)` / `(domain: ...)` and passes domain sources on replay in `resolveFinding`; `StorySlice` & `SceneImageService` inherit automatically from `state.subjectDomains`. |
| Persistence / Migration | `scribe_books.book_json` (existing JSON column) | Zero SQLite migration. Legacy `Fact` ops without `scope` default to `hidden ? 'hidden' : 'public'`, `domains: []`. Legacy non-flashback `reach: 'Private'` scenes replay as open (`flashback: false`, `narrowed: false`). | Backwards-compatible in-place replay; zero DB schema version bump. |
| HTTP API & UI | `src/http/Router.mjs`, `public/components/InspectorDrawer.mjs` | `GET /api/campaigns/:id/book` adds `scope` (`'public' \| 'domain' \| 'scene' \| 'hidden'`) and `domains` (`string[]`) to each enriched fact/relation/ruling. Inspector Book tab renders concise scope badge (`Hidden`, `Scene only`, `Domain: ...`) beside `Pinned` and existing `Who knows:` pills. | Updated `Router.mjs` `enrichFact` + `InspectorDrawer.mjs` Book fact/relation/ruling cards. |
| Verification & Docs | `tests/scribe.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md` | Unit + break-it + integration tests covering all 4 scopes, Turn `#192`/`#194` regression, legacy `reach: 'Private'` replay, flashback isolation, `Narrow` ruling, `CONCEALED` on domain facts, `Director` NPC domain seeding, Book API/UI badges, and `code-law-audit`. | Updated in the same wave. |

---

## 5. Component Design

### 5.1 New Shared Utility: `src/engine/CampaignKnowledgeDomains.mjs`

A small frozen helper with one responsibility: collecting the canonical sorted list of campaign knowledge domains across all four sources.

```js
/**
 * @param {{glossaryEntries?: ReadonlyArray<object>, characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, scribeState?: object | null}} [sources]
 * @returns {readonly string[]}
 * @throws {TypeError}
 */
collect(sources = {})
```

- Validates `sources` is a plain object and rejects unknown option keys loudly with **`TypeError`** directly (do not use `PlainObjectCheck.assert`, which throws `RangeError`; match `ScribeRepairFeedback.#assertPlainOptions`).
- Extracts trimmed lowercase non-empty strings from:
  1. `glossaryEntries[].knowledgeDomains`
  2. `characters[].knowledgeDomains`
  3. `encounterNpcs[].knowledgeDomains`
  4. `scribeState.facts[]` where `fact.status === ScribeReplay.Status.InForce` and `Array.isArray(fact.domains)`
- Returns `Object.freeze([...domainSet].sort())`.

Used by:
- `TurnEngine.mjs` (replacing the glossary-only loop at lines `5160-5175` so `Director` sees character, NPC, and Scribe domains too).
- `ScribeService.mjs` (passing `knowledgeDomains` into `ScribeAnalyzer.input()` and `ScribeAnalyzer.notesInput()`).
- `BookPassService.mjs` (passing `knowledgeDomains` into its scene audit prompt).

### 5.2 NPC Status & Affiliation Domain Seeding (`Director.mjs`, `TurnEngine.mjs`)

1. **`TurnEngine.mjs`:**
   - Pass `glossaryEntries`, `allCharacters` (non-archived), `workingPreEncounterNpcs` (and/or `store.listAllEncounterNpcs(campaign.id)`), and `loadedScribe?.state ?? null` into `CampaignKnowledgeDomains.collect(...)`.
   - Forward the resulting sorted array as `glossaryDomains` (keeping the existing option name avoids breaking existing `Director.buildMessages` test callers, while updating the prompt label).
   - Also pass `domainSources = { characters: allCharacters, encounterNpcs: typeof this.#store.listAllEncounterNpcs === 'function' ? this.#store.listAllEncounterNpcs(campaign.id) : [] }` into BOTH `ScribeReplay.run(...)` calls in `TurnEngine.#recoverMissingScenes()` (`TurnEngine.mjs:2270, 2293`) so `regenerateLatestTurn` and `regenerateBeat` preserve `state.subjectDomains` in regenerated `<story_state>` slices.
2. **`Director.mjs`:**
   - Update `Director.Settings.NpcKnowledgeBaseRule`:
     > `'NPC knowledge domains (knowledge): When adding a non-major NPC via <npc_add>, ALWAYS assign comma-separated knowledge domains matching their status, faction, church/order, guild, office, profession, or background (for example, a lay-brother or priest of a church gets that church/religion domain, a guild factor gets trade/guild, a city watchman gets law/guard; leave blank ONLY for ordinary civilians with no faction, institutional, or specialist standing). For existing active or remote NPCs in <scene_roster> whose role or affiliation implies domains while knowledge is blank, backfill them via <npc_update>.'`
   - Update `Director.Settings.NpcKnowledgeDomainsSuffixPrefix` to `' Active campaign knowledge domains: '`.
   - In `Director.mjs:773`, normalize `glossaryDomains` without applying `EncounterNpcRoster`'s 20-item per-NPC cap (dedupe/trim/lowercase directly so campaigns with >20 domains are not silently truncated).

### 5.3 Four-Tier Scope Syntax & Parser (`ScribeAnswer.mjs`)

1. **New enum on `ScribeAnswer`:**
   ```js
   Scope: Object.freeze({
     Public: 'public',
     Domain: 'domain',
     Scene: 'scene',
     Hidden: 'hidden',
   }),
   ```
   Add `Settings.SceneWord: 'scene'` and `Settings.DomainPrefixPattern` (`/^domains?\s*:\s*([\s\S]*)$/i`, exposed via getter like existing RegExp settings in `ScribeAnswer`).

2. **Helper `ScribeAnswer.parseScopeField(field)`:**
   Returns `{ scope, domains }` or `null` (when `field` is not a scope marker) or `{ error: ScribeAnswer.Reason.Shape }` (when `field` starts with `domain:` / `domains:` but fails domain validation):
   - `ScribeAnswer.bare(field) === settings.HiddenWord` -> `{ scope: Scope.Hidden, domains: Object.freeze([]) }`
   - `ScribeAnswer.bare(field) === settings.SceneWord` -> `{ scope: Scope.Scene, domains: Object.freeze([]) }`
   - `settings.DomainPrefixPattern.exec(field.trim())`:
     - Splits capture group 1 on `,` (rejects empty result).
     - Normalizes and validates via `WorldTemplate.normalizeKnowledgeDomains(rawParts, 'fact.domains')` (catching `TypeError`/`RangeError` -> `{ error: reasons.Shape }`).
     - If `normalized.length === 0`, returns `{ error: reasons.Shape }`.
     - Sorts and freezes `normalized` -> `{ scope: Scope.Domain, domains: Object.freeze([...normalized].sort()) }`.
   - Otherwise returns `null`.

3. **RP #33 Parenthesized Citation Parity in `ScribeAnswer.extractFields(block, line)` and `ScribeAnswer.parseStory()`:**
   Generalize the trailing-hidden handling in `FACTS` to handle all three non-public scope markers (`hidden`, `scene`, `domain: ...` / `domains: ...`), strictly checking end-of-string parenthesized citations **before** trailing scope fields (because `WorldTemplate.normalizeKnowledgeDomains` permits parentheses and `#`, so checking `parseScopeField` first would misread `domain: cathedral (#4)` as domain `'cathedral (#4)'`):
   - **Step 1 — End-of-string trailing parenthesized citation on `fields.at(-1)`** (when `ScribeAnswer.citation(fields.at(-1)) === null`):
     - Call `extractTrailingCitation(fields.at(-1))` (strict end-of-string `/^([\s\S]+?)\s*(\([^()]+\))$/`).
     - If matched, split into `[...fields.slice(0, -1), match.prefix, match.citation]`.
     - Handles `| text (#4)`, `| hidden (#4)`, `| scene (#4)`, `| domain: cathedral, law (#4)`, and `| recalls duel (#10) | domain: cathedral (#67)` cleanly; leaves unpiped prose ending in `"left the scene (#4)"` as `public` prose because `parseScopeField('left the scene')` returns `null`.
   - **Step 2 — Citation glued before trailing scope in `fields.at(-1)`** (`| text (#4) hidden`, `| text (#4) scene`, `| text (#4) domain: cathedral, law`):
     - Call `extractTrailingCitation(fields.at(-1), { allowTrailingScope: true })` matching `/^([\s\S]+?)\s*(\([^()]+\))\s+(hidden|scene|domains?\s*:[\s\S]+)$/i` ONLY when `ScribeAnswer.citation(citation) !== null` and `parseScopeField(scopeText)` returns a valid non-error scope.
     - Split into `[...fields.slice(0, -1), match.prefix, match.citation, scopeText]`.
   - **Step 3 — Scope in its own final piped field (`fields.at(-1)`)** (`| text (#4) | scene`, `| text (#4) | domain: cathedral`, `| text | (#4) | scene`):
     - If `fields.length >= MinFactFieldsWithTrailingHidden` (`4`) and `parseScopeField(fields.at(-1))` is a valid non-error scope marker, inspect `fields.at(-2)`: if `ScribeAnswer.citation(fields.at(-2)) === null`, call `extractTrailingCitation(fields.at(-2))` and split `[...fields.slice(0, -2), match.prefix, match.citation, fields.at(-1)]`.
   - **`ScribeAnswer.parseStory()` (`ScribeAnswer.mjs:1156-1162`):**
     - Replace `ScribeAnswer.bare(fields.at(settings.Last)) === settings.HiddenWord` with `ScribeAnswer.isValidScopeField(fields.at(settings.Last))` so `sourceCitation` is preserved when `FACTS` ends with trailing `| hidden`, `| scene`, or `| domain: ...` (including glued `(#a, #b) scene` / `(#a, #b) domain: cathedral`).

4. **`ScribeAnswer.Readers.FACTS(fields)`:**
   - Inspect tail (`fields.at(-1)`) via `parseScopeField`:
     - If `{ error }` -> return `reasons.Shape`.
     - If valid scope -> `scopeAfter = parsed`, `withoutTail = fields.slice(0, -1)`.
   - Extract `citationField = withoutTail.at(-1)`, `body = withoutTail.slice(0, -1)`.
   - Inspect `body.at(-1)` via `parseScopeField` (only when `body.length > 0`):
     - If `{ error }` -> return `reasons.Shape`.
     - If valid scope -> if `scopeAfter !== null` (conflicting/duplicate scope markers like `| hidden | scene | #n`), return `reasons.Shape`; else `scopeBefore = parsed`, `core = body.slice(0, -1)`.
   - Validate `core.length >= settings.FactFields`, `text = ScribeAnswer.text(core.slice(ThirdField), { rejectScopeMarkers: true })` (keeping `rejectScopeMarkers = false` by default so shared callers `CHANGES`, `SCENES`, `NIGHTS`, `THREADS`, `QUESTIONS`, and `CONTRADICTIONS` never reject legitimate prose like `"Scene?"` or `"scene"`), `label`, `category`, `citation`.
   - Resolve `effective = scopeBefore ?? scopeAfter ?? { scope: Scope.Public, domains: Object.freeze([]) }`.
   - Return:
     ```js
     Object.freeze({
       type: ScribeAnswer.Type.Fact,
       label,
       category: parsed.category,
       target: parsed.target,
       text,
       position: cited.first,
       hidden: effective.scope === ScribeAnswer.Scope.Hidden,
       scope: effective.scope,
       domains: effective.domains,
     })
     ```
   - Update `ScribeRepairFeedback.Settings.ReasonHints.Shape` with a concise scope-column reminder (`optional | scene, | hidden, or | domain: tag1, tag2`).

### 5.4 Scribe & BookPass Prompts and `LEDGER` Display (`ScribeAnalyzer.mjs`, `BookPassService.mjs`)

1. **`ScribeAnalyzer.PromptLines` (`StoryPrompt`), `NotesPromptLines` (`NotesPrompt`), and `BookPassService.Prompt`:**
   - Update `=== FACTS` template block in all three prompts:
     ```
     === FACTS
     Label | category | statement | #n
     Label | category | statement | domain: tag1, tag2 | #n
     Label | category | statement | scene | #n
     Label | category | statement | hidden | #n
     ```
   - Rewrite `StoryPrompt` Rule 8 (and `NotesPrompt` Rule 6, `BookPassService.Prompt` Rules 4–5):
     - **Default (no scope tag = public):** Common world knowledge, public geography, public decrees/notices, open reputations, and events anyone in the world or town could know — **even if first mentioned indoors in a private room**.
     - **`domain: tag1, tag2`:** Specialist, institutional, faction, church, guild, noble-court, or local-insider facts known to anyone holding a matching domain (plus people present in the scene where it was stated). Prefer exact tags from `KNOWLEDGE DOMAINS` when present; introduce a short lowercase tag only for a new faction/specialty.
     - **`scene`:** Confidential events, private conversations, deals, wounds, or disclosures made behind closed doors that ONLY the people present in that scene witnessed (not general world info mentioned during that conversation).
     - **`hidden`:** A subject's unspoken private thoughts, or a secret concealed even from others present in the room.
     - Keep `TOLD` (revealing a `hidden`, `scene`, or `domain` fact to someone who did not yet know it), `CONCEALED:` (narrowing an open or domain fact to current knowers), and `FULLER:` (preserving the scope/domains of the fact it extends; write a separate more-restricted fact if the added detail is narrower).
     - Add 2 concrete Wrong/Right examples illustrating indoor public decree (`public`) vs. faction-internal protocol (`domain: cathedral`) vs. private-room confession (`scene`).
   - Update Rule 7 (`status`, `location`, `role`, `relation` replacement): allow `domain: ...`, `scene`, or `hidden` when restricted.
2. **Input assembly (`ScribeAnalyzer.input`, `ScribeAnalyzer.notesInput`, `BookPassService`):**
   - Accept optional `knowledgeDomains = []`. When non-empty, include section `KNOWLEDGE DOMAINS:\n<comma-separated sorted domains>` right after `PLAYER CHARACTER:` / premises.
3. **`LEDGER` fact markers (`ScribeAnalyzer.mjs:503-516`, `:129`, `:212`, `BookPassService.mjs:100`):**
   - If not widened to `Everyone`:
     - `scope === Scope.Hidden` (or `fact.hidden`): append `' hidden'`
     - `scope === Scope.Scene`: append `' scene'`
     - `scope === Scope.Domain && fact.domains.length > 0`: append `` ` domain: ${fact.domains.join(', ')}` ``
   - Update `ScribeAnalyzer.PromptLines` (`:129`), `NotesPromptLines` (`:212`), and `BookPassService.Prompt` (`:100`) `LEDGER` marker descriptions to mention `pinned`, `hidden`, `scene`, and `domain: ...` so Scribe and BookPass see existing scopes accurately.

### 5.5 Core Log, Replay & Flashback Detection (`ScribeLogCore.mjs`, `ScribeReplay.mjs`, `ScribeService.mjs`)

1. **`ScribeService.synthesizeSceneOperations()` (`src/scribe/ScribeService.mjs:608-610`):**
   - Live scenes (`!isFlashbackTurn`): ALWAYS `reach: ScribeAnswer.Reach.Public`, `flashback: false` (omit `flashback` key on live ops to keep JSON compact).
   - Flashback turns (`isFlashbackTurn === true`): `reach: ScribeAnswer.Reach.Private`, `flashback: true`.
   - `canExtendGroup` already splits on `currentGroup.flashbackId === turnFlashbackId`, so flashback and live turns never share a scene group.
2. **`ScribeLogCore.mjs`:**
   - `Resolvers.Fact`: persist `hidden`, `scope: operation.scope ?? (operation.hidden ? Scope.Hidden : Scope.Public)`, and `...(Array.isArray(operation.domains) && operation.domains.length > 0 ? { domains: [...operation.domains] } : {})`.
   - `Resolvers.Refine` / `Change`: inherit `hidden: named.hidden`, `scope: named.scope ?? (named.hidden ? Scope.Hidden : Scope.Public)`, and `...(Array.isArray(named.domains) && named.domains.length > 0 ? { domains: [...named.domains] } : {})`.
   - `Resolvers.Scene`: preserve `...(operation.flashback === true ? { flashback: true } : {})`.
   - `Rulers.AddFact` & `Rulers.Pin`: accept optional `scope` (must be a valid `ScribeAnswer.Scope` value if provided; if `scope === Scope.Hidden`, `hidden` must be `true` or omitted; if `scope === Scope.Domain`, `domains` must be a non-empty normalized array) and `domains`; default cleanly from `hidden` when omitted so existing callers/tests need zero changes.
   - `ScribeLogCore.keepFirst` (`ScribeLogCore.mjs:2070-2084`): copy `scope` and `domains` from the source fact alongside `hidden`.
   - Update `ScribeLogCore.tell()` / `TOLD` validation: allow `TOLD` on any restricted fact (`ScribeKnowledge.audience(state, fact) !== Everyone`), not just `fact.hidden === true` (it already checks `currentAudience === Everyone`, which automatically supports `scene` and `domain` facts too!).
3. **`ScribeReplay.mjs`:**
   - `ScribeReplay.file` (`ScribeReplay.mjs:595`):
     ```js
     const rawScope = typeof operation.scope === 'string' && Object.values(ScribeAnswer.Scope).includes(operation.scope)
       ? operation.scope
       : (operation.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public);
     const rawDomains = rawScope === ScribeAnswer.Scope.Domain && Array.isArray(operation.domains)
       ? operation.domains
       : [];
     ```
     Stores `hidden: rawScope === ScribeAnswer.Scope.Hidden`, `scope: rawScope`, `domains: Object.freeze([...rawDomains])`.
   - `ScribeReplay.Pinning.Pin` (`ScribeReplay.mjs:1111-1134`, `made: true` branch when `winner === undefined`): normalize and store `hidden`, `scope`, and `domains` from `operation` identically to `ScribeReplay.file`.
   - `ScribeReplay.succeed` (`ScribeReplay.mjs:687`): inherits `hidden: named.hidden`, `scope: named.scope`, `domains: Object.freeze([...(named.domains ?? [])])`, and `audience` from `named`.
   - `Conceal` & `applyConcealment`: sets `fact.hidden = true`, `fact.scope = ScribeAnswer.Scope.Hidden`, `fact.domains = Object.freeze([])`, `fact.audience = ScribeReplay.resolveAll(...)`, `fact.widened = null`, `fact.told = []`.
   - `Scene` replay (`ScribeReplay.mjs:1809-1824`):
     - Determine `isFlashback`:
       1. `operation.flashback === true`, OR
       2. `Array.isArray(messages)` and any message with `showing.firstPosition <= message.position && message.position <= showing.lastPosition` has a non-empty string `message.flashbackId`!
     - Replace `wasPrivate` sticky-reach with `const wasFlashback = replaced !== undefined && replaced.flashback === true;`.
     - Store `flashback: wasFlashback || isFlashback` on the replayed scene object.
   - `ScribeReplay.run(log, order, pending = null, fingerprints = null, edits = null, originals = null, messages = null, domainSources = null)`:
     - Computes `subjectDomains = ScribeKnowledge.buildSubjectDomains(subjects, domainSources)` and seals it onto `state.subjectDomains` (`Readonly<Record<string, readonly string[]>>`, `{}` when `domainSources === null`).
     - Preserves `ScribeReplay.Inputs.set(state, ...)` identity.

### 5.6 Unified Knowledge Engine (`ScribeKnowledge.mjs`)

1. **`ScribeKnowledge.open(scene)`:**
   ```js
   return !scene.narrowed && scene.flashback !== true;
   ```
   - Operator `Narrow` rulings (`scene.narrowed === true`) -> `Closed`.
   - Flashback scenes (`scene.flashback === true`) -> `Closed`.
   - All live scenes (including legacy stored `reach: 'Private'` scenes where `flashback !== true && !narrowed`) -> `Open`.

2. **`ScribeKnowledge.buildSubjectDomains(subjects, domainSources)`:**
   - Returns `{}` when `domainSources === null || domainSources === undefined`.
   - Validates `domainSources` is a plain object (rejects unknown keys loudly with `TypeError`; allowed keys: `characters`, `encounterNpcs`).
   - Builds a survivor lookup map from `subjects` (`subject.id -> survivorId`).
   - Tracks `castLinkedSubjectIds` (survivor IDs linked to Cast characters via `character.scribeSubjectId`) so Encounter NPC name fallback never collides onto an unrelated linked Cast character.
   - For each Cast character with non-empty `knowledgeDomains`:
     - Primary match: `character.scribeSubjectId` -> survivor ID (if active in `subjects`).
     - Fallback (when `scribeSubjectId` is null): exact normalized `character.name` match against active `character`-kind subject (`label` or `name`), only if unique and not linked to another Cast character.
     - Unions normalized lowercase domains onto that survivor ID.
   - For each `encounterNpc` with non-empty `knowledgeDomains`:
     - Computes `normalizedNpcName = ScribeText.normaliseName(npc.name ?? '')`; skips unnamed NPCs where `normalizedNpcName.length === 0`.
     - Matches active `character`-kind subjects whose normalized `label`, `name`, or `aka` equals `normalizedNpcName` and whose survivor ID is not in `castLinkedSubjectIds`.
     - Unions normalized lowercase domains onto the matched survivor ID(s).
   - Freezes each subject's sorted deduplicated domain array and freezes the outer map object.

3. **`ScribeKnowledge.presentAt(state, position)`:**
   - Calls `const { closed, open } = ScribeKnowledge.covering(state, position)`.
   - If `closed.length > 0`: returns `{ cover: Cover.Closed, there: <intersection across closed scenes of attendees within position> }` (exact existing closed-scene intersection logic).
   - Else if `open.length > 0`: takes `const scene = ScribeKnowledge.narrowest(open)` and returns `{ cover: Cover.Open, there: scene.present.filter((attendee) => within(attendee, position)).map((attendee) => attendee.subject) }`.
   - Else: returns `{ cover: Cover.None, there: [] }`.

4. **`ScribeKnowledge.domainKnowers(state, fact, subjectDomains = null)`:**
   - Uses `const map = subjectDomains ?? state.subjectDomains ?? null`.
   - If `map === null || !Array.isArray(fact.domains) || fact.domains.length === 0`, returns `[]`.
   - Builds lowercase `factDomainSet = new Set(fact.domains.map((tag) => tag.toLowerCase()))`.
   - Returns all survivor subject IDs in `Object.entries(map)` whose domain list intersects `factDomainSet`.

5. **`ScribeKnowledge.listeners(fact, cover, there, domainKnowers = [])`:**
   ```js
   const everyone = ScribeKnowledge.Everyone;
   const origins = ScribeLogCore.Origin;
   const scopes = ScribeAnswer.Scope;
   if (fact.widened === everyone) {
     return everyone;
   }
   if (Array.isArray(fact.audience)) {
     return Object.freeze([...new Set([fact.subject, ...fact.audience, ...fact.told, ...(fact.widened ?? [])])]);
   }
   const scope = fact.scope ?? (fact.hidden ? scopes.Hidden : scopes.Public);
   if (scope === scopes.Hidden) {
     return Object.freeze([...new Set([fact.subject, ...fact.told, ...(fact.widened ?? [])])]);
   }
   if (scope === scopes.Domain) {
     if (cover === ScribeKnowledge.Cover.Closed) {
       return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
     }
     return Object.freeze([...new Set([fact.subject, ...domainKnowers, ...there, ...fact.told, ...(fact.widened ?? [])])]);
   }
   if (scope === scopes.Scene) {
     return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
   }
   const noted = fact.origin === origins.Notes || fact.origin === origins.Operator;
   if (noted || cover !== ScribeKnowledge.Cover.Closed) {
     return everyone;
   }
   return Object.freeze([...new Set([fact.subject, ...there, ...fact.told, ...(fact.widened ?? [])])]);
   ```
   *Invariants verified:*
   - Public story fact in a live indoor (`SceneType.Private`) scene -> `cover === Cover.Open`, `scope === 'public'` -> `Everyone`.
   - Public story fact in a legacy stored `reach: 'Private'` live scene -> `open(scene) === true`, `cover === Cover.Open` -> `Everyone`.
   - Public or `domain` story fact inside a **flashback** or operator **`Narrow`** scene -> `cover === Cover.Closed` -> restricted to `[subject, ...there, ...told, ...widened]` (never leaks!).
   - `domain: cathedral` fact in a live scene -> known to `[fact.subject, ...cathedralDomainSubjects, ...sceneAttendees, ...told, ...widened]`.
   - `scene` fact in a live scene -> known to `[fact.subject, ...sceneAttendees, ...told, ...widened]`.
   - `hidden` fact -> known to `[fact.subject, ...told, ...widened]`.
   - `CONCEALED:` fact (`Array.isArray(fact.audience)`) -> known only to explicit `audience` + `told` + `widened`.
   - Widened to `Everyone` -> `Everyone`.

6. **`ScribeKnowledge.audience(state, fact, subjectDomains = null)` & `knows(state, knower, fact, subjectDomains = null)` & `about(state, knower, subject, subjectDomains = null)`:**
   - `audience` calls `presentAt(state, fact.position)` and `domainKnowers(state, fact, subjectDomains)` and delegates to `listeners`.
   - `knows` delegates to `heard(audience(state, fact, subjectDomains), survivor(state, knower))`.
   - `about`: **replace** the old sweep-line `stretches`/`events`/`depth`/`places` loop (`ScribeKnowledge.mjs:218-289`, removing the now-unused `Layer` and `Settings.Opening`/`Closing` constants while keeping the `attended` scene calculation at `:220-254`) and evaluate each wording in `chains` directly via `ScribeKnowledge.knows(state, reader, wording, subjectDomains)` so `about` and `knows` are guaranteed 100% identical across `open` and `closed` scenes.

### 5.7 Services, Pedant, HTTP API & Book UI

1. **`ScribeService.mjs`:**
   - Add private `#loadDomainSources(campaignId)` returning `{ characters: this.listAllCharacters(campaignId), encounterNpcs: typeof this.#store.listAllEncounterNpcs === 'function' ? this.#store.listAllEncounterNpcs(campaignId) : [] }`.
   - Pass `domainSources` to `ScribeReplay.run(...)` in `loadState`, `updateMemory`, `fileCardAppearance`, `concealFact`, `ensureCharacterSubjects`, `prepareFlashbackExitWidening`, `withdrawFlashbackExit`, and `#applyTellOperations` (covering both `tellPreview` and `tellCommit` at `ScribeService.mjs:2051, 2057`).
   - Collect campaign domains via `CampaignKnowledgeDomains.collect({ glossaryEntries: typeof this.#store.listAllGlossaryEntries === 'function' ? this.#store.listAllGlossaryEntries(campaignId) : [], characters: domainSources.characters, encounterNpcs: domainSources.encounterNpcs, scribeState: state })` and pass into `ScribeAnalyzer.input()` and `ScribeAnalyzer.notesInput()`.
   - Update `ScribeService.describeChanges()` (`ScribeService.mjs:1651-1665`): add `'subjectDomains'` to `coveredStateKeys` and `'scope'`, `'domains'` to `factCoveredKeys` so `tellPreview`/`tellCommit` never emit spurious `"Something else in the book would change: subjectDomains"` or `"also changes (scope, domains)"` lines.
2. **`BookPassService.mjs`:**
   - Guard `typeof this.#store.listAllGlossaryEntries === types.Function` and `typeof this.#store.listAllEncounterNpcs === types.Function`, collect campaign domains via `CampaignKnowledgeDomains.collect(...)`, and include `KNOWLEDGE DOMAINS:` in the audit input message.
3. **`PedantService.mjs`:**
   - Because `loadState(campaignId)` populates `state.subjectDomains` from both Cast `characters` and `encounter_npcs`, `this.isRestricted(state, fact)` and `ScribeKnowledge.knows(state, speakerEntry.subject.id, fact)` automatically evaluate all 4 scopes and domain knowers!
   - Update `LEDGER` restricted suffix (`PedantService.mjs:876-882`):
     - If `!this.isRestricted(state, fact)` -> bare `base`.
     - Else if `fact.scope === ScribeAnswer.Scope.Domain && Array.isArray(fact.domains) && fact.domains.length > 0` -> `` `${base} (domain: ${fact.domains.join(', ')})` ``.
     - Else if `fact.scope === ScribeAnswer.Scope.Scene` -> `${base} (scene-only)`.
     - Else -> `${base} (hidden)`.
   - Update `PedantService.Prompt` Rule 1: `"Never report a restricted ((hidden), (scene-only), or (domain: ...)) fact or a passing condition as contradicted."`
   - In `resolveFinding()` (`PedantService.mjs:1521, 1581, 1597-1622, 1640-1649`): pass `domainSources` into `ScribeReplay.run(...)` calls, and preserve `scope` and `domains` alongside `hidden` on the `Pin` / `AddFact` fallback branches (`switchesBuildForm` and `removedBeforePin`).
4. **`Router.mjs` (`GET /api/campaigns/:id/book`):**
   - `enrichFact(fact)` adds:
     ```js
     scope: fact.scope ?? (fact.hidden ? ScribeAnswer.Scope.Hidden : ScribeAnswer.Scope.Public),
     domains: Object.freeze([...(fact.domains ?? [])]),
     ```
     alongside existing `hidden`, `knownBy`, `knownByLabels`.
   - Include `item.domains` in the `/book?query=` text filter (`Router.mjs:3433-3438`).
5. **`public/components/InspectorDrawer.mjs` (Book tab & Findings Active Rulings):**
   - Extract a small helper `#appendScopeBadge(container, item)` used on both Book fact/relation/ruling cards (`:4656-4672`) and Findings `Active Rulings` cards (`:5266-5278`). When `item.scope` is non-public (and `item.knownByLabels !== 'Everyone'`):
     - `scope === 'hidden'` -> `this.#buildBadge('Hidden', 'is-warning')`
     - `scope === 'scene'` -> `this.#buildBadge('Scene only')` (default variant; no nonexistent `is-muted`)
     - `scope === 'domain'` -> `this.#buildBadge(\`Domain: \${item.domains.join(', ')}\`)` (default variant)
   - Uses existing `#buildBadge(...)` tokens only (no inline styles, no raw colors).

---

## 6. Verification Plan

1. **Parser & Core Unit Tests (`tests/scribe.test.mjs`):**
   - `ScribeAnswer`: all 4 `=== FACTS` scopes (`public`, `domain: tag1, tag2`, `domains: ...`, `scene`, `hidden`) before and after citation, plus RP #33 parenthesized citations (`| scene (#4)`, `| (#4) scene`, `| domain: cathedral (#4)`, `| (#4) domain: cathedral`, `| recalls duel (#10) | domain: cathedral (#67)`), `parseStory()` `sourceCitation` preservation on trailing `scene` / `domain:`, invalid/empty `domain:`, conflicting `| hidden | scene | #4`, unpiped prose ending in `"left the scene (#4)"` staying `public`, and non-`FACTS` blocks (`QUESTIONS`, `CHANGES`, `NIGHTS`, `THREADS`) continuing to accept `"scene"` / `"Scene?"` text.
   - `ScribeReplay` + `ScribeKnowledge`:
     - Live `SceneType.Private` scene synthesizes `Reach.Public`; untagged facts are `Everyone` (`F673` / `F624` Turn `#192` shape).
     - `scene`-scoped fact in an `Open` live scene restricts to `[subject, ...attendeesAtPosition, ...told]`.
     - `domain: cathedral` fact in a live scene is known by Cast + Encounter NPCs holding `cathedral` AND by room witnesses AND `TOLD` subjects, and NOT by outsiders.
     - Legacy stored `{ type: 'Scene', reach: 'Private' }` (no `flashback`, `narrowed: false`) replays as `Open` (`F673` / `F624` immediately public).
     - Flashback scene (`turn.flashbackId !== null` / `operation.flashback === true`) stays `Closed` for `public`, `domain`, and `scene` facts until `Told` exit `Widen`.
     - Explicit operator `Narrow` ruling (`scene.narrowed === true`) stays `Closed`.
     - `Change` / `Refine` (`FULLER:`), `Pin` (`made: true`), `keepFirst`, and `PedantService.resolveFinding` preserve `scope` and `domains`; `Conceal` / `CONCEALED:` narrows `domain`/`scene`/`public` facts to `scope: 'hidden'` + explicit `audience` (preserving existing domain knowers via `attachConcealKnowers`).
     - `ScribeKnowledge.about()` matches `ScribeKnowledge.knows()` across `public`, `domain`, `scene`, and `hidden` in open and closed scenes.
     - `ScribeKnowledge.buildSubjectDomains` resolves merged subjects via `survivor`, matches Encounter NPCs without colliding onto linked Cast characters, skips unnamed NPCs (`name === ''`), and rejects unknown option keys with `TypeError`.
     - `ScribeService.describeChanges` emits zero spurious `subjectDomains` / `scope` / `domains` noise on `tellPreview`/`tellCommit` and `concealFact`.
   - Update existing test expectations that explicitly asserted the old `SceneType.Private -> Closed` contract or pre-`scope` `ScribeAnswer` row shape: `tests/scribe.test.mjs` (`:402`, `:772`, `:1141`, `:1480`, `:18666-18688`), `tests/stage5-hooks-lorebook-engine.test.mjs` (`:999`), `tests/engine.test.mjs` (`:5087`, `:5609`, `:6298`, `:6486`, `:17245`), and `tests/seed.test.mjs` (`:765`, `:1062`).
2. **Pedant & Turn `#192`/`#194` Regression (`tests/scribe.test.mjs`):**
   - Turn `#192` indoor shop conversation establishes `F673` (`public`) and `F674` (`domain: cathedral`) and `F675` (`scene`).
   - Turn `#194` at the Apothecary's Gate: Encounter NPC Brother Aldous (`knowledgeDomains: ['cathedral']`) knows `F673` and `F674` (zero `DOES NOT KNOW` entries, zero `SecretLeak`), while `F675` (`scene`) remains in his `DOES NOT KNOW` and DOES trigger `SecretLeak` if leaked; an untagged civilian without `cathedral` has `F674` in `DOES NOT KNOW` with `(domain: cathedral)` in `LEDGER`.
3. **Engine, Director, Regeneration & Campaign Domains (`tests/engine.test.mjs`):**
   - `CampaignKnowledgeDomains.collect` unions glossary, character, encounter NPC, and Scribe book domains (and rejects unknown keys with `TypeError`).
   - `Director.buildMessages` includes updated status/faction/church NPC domain rule and receives non-glossary domains (>20 domains without truncation).
   - `StorySlice.build` exposes `domain`-scoped Scribe facts to matching cast `CharacterBrain` and hides them from non-matching cast while keeping `omniscient` Narrator seeing `public`/`domain`/`scene` and hiding `hidden`.
   - `TurnEngine` regeneration (`regenerateLatestTurn` / `regenerateBeat` via `#recoverMissingScenes`) preserves `state.subjectDomains` so regenerated `CharacterBrain` beats retain domain-scoped facts.
4. **HTTP API & Book UI (`tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - `GET /api/campaigns/:id/book` returns `scope` and `domains` alongside `knownBy` / `knownByLabels`, and `?query=` matches `domains`.
   - `InspectorDrawer` renders `Domain: cathedral`, `Scene only`, and `Hidden` badges cleanly on both Book cards and Findings `Active Rulings`.
5. **Code-law audit:** `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` with zero hits across all touched files.
