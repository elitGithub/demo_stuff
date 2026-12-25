# RP Tuning Wave 3 Implementation Plan — Enterprise Prose Engine Core

Date: 2026-12-07
Spec: `docs/superpowers/specs/2026-12-07-rp-tuning-wave-3-design.md`
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Items #5, #6, #15; Decisions F1–F10)

Execution rule: one task at a time — implementer -> orchestrator mechanical `git diff` code-law audit (zero code-law hits may reach the reviewer, including `@throws` on every async or throwing helper in `src/`, `public/`, and `tests/`, tag-only docblocks, zero prose comments, braces always, no single-letter or `_` variables, no magic strings/numbers, no verbatim duplication, no single-caller private wrappers) -> adversarial reviewer -> orchestrator claim check -> operator commit before next task.

---

## Task 1: Switchable Rule Defaults, Lean Positive Rules, Unclamped `SceneStyle.Defaults` & `SqliteStore.updateCampaign` Upsert

### Files
- Edit: `src/store/RuleDefaults.mjs`
- Edit: `src/store/roleplay-rules.json`
- Edit: `src/store/enums/SceneStyle.mjs`
- Edit: `src/store/SqliteStore.mjs`
- Edit: `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/seed.test.mjs`, `tests/ui.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

### Exact Changes
1. **`src/store/RuleDefaults.mjs`:**
   - Update `RuleDefaults.Settings.EntryKeys` (`:10`) to `Object.freeze(['id', 'title', 'stages', 'style', 'text', 'enabled'])`.
   - In constructor (`:71-79`), pass `enabled: entry.enabled` (instead of hardcoded `true`) into `new CampaignRule({ ... })` (`CampaignRule` throws `TypeError` when `enabled` is non-boolean; missing `'enabled'` key throws `RangeError` at `:67`).
2. **`src/store/roleplay-rules.json`:**
   - Add explicit boolean `"enabled"` to every rule entry.
   - Active core (`"enabled": true`, rewritten per spec Section 1):
     - Director: `D2`, `D5`, `D6`, `D7`, `D9`, `D10`
     - Narrator: `N6`, `N7`, `N12`, `N13`, `N14`
     - Character: `C2`, `C3`, `C4`, `C7`, `C8`
     - World: `W1`
   - Opt-in core guardrails (`"enabled": false`, positively reframed per spec Section 1):
     - Director: `D1`, `D3`, `D4`, `D8`
     - Narrator: `N1`, `N2`, `N3`, `N4`, `N5`, `N8`, `N9`, `N10`, `N11`
     - Character: `C1`, `C5`, `C6`, `C9`, `C10`, `C11`, `C12`
     - Add new rule `C13` (`title`: `"Asterisk actions"`, `stages`: `["character"]`, `style`: `null`, `enabled`: `false`, `text`: `"Format your spoken dialogue in \"double quotes\" and wrap your third-person actions and expressions in *asterisks* (for example, *She set the brush down.* \"Nine.\")."`).
   - Scene style rules (`T1`–`T3`, `E1`–`E6`, `B1`–`B4`, `K1`–`K2`, `V1`, `I1`–`I2`, `X1`): keep `"enabled": true`, updating `T2`, `E1`, `E4`, `E5`, `B2`, `B3`, `X1` to the positive phrasing in spec Section 1.
3. **`src/store/enums/SceneStyle.mjs`:**
   - Rewrite `SceneStyle.Defaults.tension` (`:34-35`) and `SceneStyle.Defaults.banter` (`:38-39`) to the exact unclamped strings in spec Section 1. Leave `explicit`, `combat`, `emotional`, `travel`, `investigation` unchanged.
4. **`src/store/SqliteStore.mjs`:**
   - Update `SqliteStore.Settings.SelectCampaignRulesSql` (`:194-197`) to `ORDER BY position, rule_id`.
   - In `updateCampaign` (`:956-965`): when `Number(result.changes) === SqliteStore.Settings.NoRows`:
     - Look up `const defaultRule = this.#ruleDefaults.list().find((candidate) => candidate.ruleId === ruleEdit.ruleId);`.
     - If `defaultRule === undefined`, throw `new RangeError(`${messages.RuleUnknown}${ruleEdit.ruleId}`)`.
     - Else insert a new `CampaignRule` constructed from `defaultRule` with `enabled: ruleEdit.enabled ?? defaultRule.enabled`, `text: trimmedText ?? defaultRule.text`, `position: defaultRule.position` via `CampaignProtocolCopy.insertRules(this.#db, campaignId, [insertedRule], now)`.
5. **Existing test collisions to update:**
   - `tests/rule-defaults.test.mjs`: add `'enabled'` to custom fixture rules, add `'C13'` to `ExpectedIds`, verify active vs opt-in `enabled` split, verify missing `'enabled'` throws `RangeError` and non-boolean `'enabled'` throws `TypeError`, verify positive texts.
   - `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/seed.test.mjs` (`:521`), `tests/ui.test.mjs` (create-mode checkboxes), `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`: update assertions assuming every rule defaults to `enabled: true` (e.g. `D1` is now `false`, `C13` added with `false`) or literal old `SceneStyle.Defaults.tension`/`banter` strings.

### Task 1 Break-It Tests
- `tests/rule-defaults.test.mjs`: missing `enabled` key -> `RangeError`; string/number `enabled` -> `TypeError`; exact active-core vs opt-in count per stage + `C13` present with `enabled: false`; `tension`/`banter` contain no brevity/stalling phrases.
- `tests/store.test.mjs`:
  - `SqliteStore.createCampaign` copies each rule's `RuleDefaults` `enabled` state and respects `ruleSwitches` overrides for both `true -> false` and `false -> true`.
  - `SqliteStore.updateCampaign({ rules: [{ ruleId: 'C13', enabled: true, text: '...' }] })` on a legacy campaign row missing `C13` inserts `C13` cleanly and returns rules deterministically ordered by `(position, rule_id)`.
  - `SqliteStore.updateCampaign({ rules: [{ ruleId: 'NO_SUCH_RULE', enabled: true }] })` still throws `RangeError`.
- Run: `node --test tests/rule-defaults.test.mjs tests/store.test.mjs tests/http.test.mjs tests/seed.test.mjs tests/ui.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs`.

---

## Task 2: Engine Primitives (`HistoryMessages`, Pass-Through `ReplyStream`, `WitnessFilter` Own-`mindPacket`, `HistoryWindow.buildMessages` Walk-On + Character Modes) & Scribe Quoted-Dialogue `trait` Guard

### Files
- Create: `src/engine/HistoryMessages.mjs`
- Edit: `src/engine/ReplyStream.mjs`
- Edit: `src/engine/WitnessFilter.mjs`
- Edit: `src/engine/HistoryWindow.mjs`
- Edit: `src/scribe/ScribeService.mjs`
- Edit: `tests/engine.test.mjs`, `tests/scribe.test.mjs`

### Exact Changes
1. **`src/engine/HistoryMessages.mjs` (new file, frozen static class):**
   - `static Settings = Object.freeze({ ... })` (error messages, `RoleUser: TurnRole.User`, `RoleAssistant: TurnRole.Assistant`).
   - `static normalize(historyMessages, { openingLeadIn, sectionSeparator })`:
     - Validates `Array.isArray(historyMessages)`, each entry is a plain object (`Object.getPrototypeOf` check), `typeof entry.role === 'string'`, `TurnRole.label(entry.role)`, `ArgumentCheck.requireString(entry.content, ...)`.
     - Drops blank trimmed entries.
     - Merges consecutive same-role entries with `sectionSeparator`.
     - If first entry has `role === TurnRole.Assistant`, unshifts `{ role: TurnRole.User, content: openingLeadIn }`.
     - Returns mutable array of `{ role, content }`.
   - `static appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator })`:
     - Copies `normalizedHistory`; if last entry has `role === TurnRole.User`, pops it and prepends `${lastEntry.content}${sectionSeparator}${finalUserContent}`.
     - Returns `Object.freeze({ historyMessages: Object.freeze(merged.map((entry) => Object.freeze({ role: entry.role, content: entry.content }))), finalUserContent: combinedFinal })`.
   - `static { Object.freeze(this); }`.
2. **`src/engine/ReplyStream.mjs`:**
   - Update `ReplyStream.run({ ..., splitterOptions = null, stripWrapperTag = null })`:
     - Validate `splitterOptions === null` or plain object (`ReplyStreamSplitter` validates object shape).
     - Validate `stripWrapperTag`: `null` or string matching `ReplyStreamSplitter.Settings.TagNamePattern` (`TypeError` if non-string, `RangeError` if invalid tag name).
     - Throw `RangeError` if both `splitterOptions !== null` and `stripWrapperTag !== null`.
     - Mode A (`splitterOptions !== null`): preserve existing `ReplyStreamSplitter` behavior unchanged.
     - Mode B (`splitterOptions === null && stripWrapperTag === null`): pass every non-empty `deltaChunk` directly to `onDelta`, accumulate `raw`, set `visible = raw` (falling back to `streamResult.text` when no deltas arrived).
     - Mode C (`splitterOptions === null && stripWrapperTag !== null`): stream through a small helper `#createWrapperStripper(tagName)` that buffers only when a partial `<${tagName}` or `</${tagName}` prefix sits at the tail of a chunk (case-insensitive), strips exact opening `<${tagName}(?:\\s[^>]*)?>` (plus leading whitespace/newline immediately following a stripped opening tag before the first emitted visible character) and closing `</${tagName}>`, emits all other text immediately, and flushes any non-tag tail on `finish()`. Also run fallback strip on `streamResult.text` when `accumulatedRaw.length === 0 && raw.length > 0`.
3. **`src/engine/WitnessFilter.mjs`:**
   - Extend `selectWitnessedBeats(options = {})` with `includeOwnMindPacket = false`:
     - Validate `typeof includeOwnMindPacket === 'boolean'` (`TypeError`).
     - When `includeOwnMindPacket === false`: preserve exact existing turn/beat object shapes.
     - When `includeOwnMindPacket === true`:
       - Attach `sceneStateAfter: turn.sceneStateAfter ?? null` on each returned turn.
       - On each returned beat: if `beat.characterId === characterId && beat.mindPacket !== null && typeof beat.mindPacket === 'object'`, attach `mindPacket: Object.freeze({ thoughts: typeof beat.mindPacket.thoughts === 'string' ? beat.mindPacket.thoughts : '', next: typeof beat.mindPacket.next === 'string' ? beat.mindPacket.next : null })`; otherwise attach `mindPacket: null`.
4. **`src/engine/HistoryWindow.mjs` (`buildMessages`):**
   - Add `characterId = null` option to `HistoryWindow.buildMessages(options = {})`:
     - Extract shared helper `#normalizeOptionalCharacterId(characterId)` used by both `HistoryWindow.build` and `HistoryWindow.buildMessages` (eliminates duplication).
     - When `trimmedCharacterId === null && onlyNarratorAssistant === true` (Ensemble Narrator):
       - Keep BOTH `SpeakerType.Narrator` and `SpeakerType.WalkOn` in `role: TurnRole.Assistant` while keeping `SpeakerType.Character` strictly in `role: TurnRole.User`.
       - Group consecutive Narrator/WalkOn beats in the same assistant turn into one assistant block: format `SpeakerType.WalkOn` as `@${trimmedSpeakerName}: ${trimmedText}` (using `NarratorBeatSplitter.Settings.AtSign`, `Colon`, `Space`), format a `SpeakerType.Narrator` beat immediately following a `SpeakerType.WalkOn` in the same run as `@: ${beatText}`, join the run with `ParagraphSeparator`, and wrap with `#wrapNarration` only when `wrapAssistantNarration === true`. Flush the run before any `SpeakerType.Character` beat (which emits `role: TurnRole.User`).
     - When `trimmedCharacterId !== null`:
       - Throw `RangeError` if `onlyNarratorAssistant === true || wrapAllAssistantBeats === true`.
       - Collect turns via `WitnessFilter.selectWitnessedBeats({ turns, characterId: trimmedCharacterId, maxTurns: Math.max(turns.length, 1), includeOwnMindPacket: true })`.
       - Validate `typeof turn.role === 'string'` + `TurnRole.label(turn.role)`, skip beats where `typeof beat.speakerName !== 'string' || typeof beat.text !== 'string' || beat.text.trim().length === 0`.
       - Find latest own character beat (`turnIndex`, `beatIndex` where `turn.role === TurnRole.Assistant && beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId`).
       - Render turns:
         - `TurnRole.User` -> single `TurnRole.User` item joining `SpeakerLabel.line(beat, turn.role, false)` with `LineSeparator`.
         - `TurnRole.Assistant` -> per beat:
           - Own character beat: if latest own beat AND `beat.mindPacket !== null`, emit `TurnRole.Assistant` with `<thoughts>...</thoughts>` (only when `thoughts.trim().length > 0`), `<reply>${trimmedText}</reply>`, `<next>${trimmedNext || 'none'}</next>` joined by `LineSeparator`; else emit `TurnRole.Assistant` with `<reply>${trimmedText}</reply>`.
           - Any other beat (Narrator, walk-on with `characterId: null`, or another cast member): emit `TurnRole.User` with `SpeakerLabel.line(beat, turn.role, false)`.
       - Feed `renderedTurns` into the same `slice(-maxTurns)` + oldest-first whole-turn budget + merge + `[Scene opens.]` lead-in loop.
5. **`src/scribe/ScribeService.mjs` (quoted-dialogue `trait` & fact-ID subject-label hard guards):**
   - Add frozen constants to `ScribeService.Settings`:
     - `TraitCategory: 'trait'`
     - `QuotedDialogueTraitPattern: /^(?:states|says|said|asks|asked|tells|told|replies|replied|whispers|whispered|mutters|muttered|shouts|shouted|calls|called|remarks|remarked|declares|declared|adds|added|answers|answered|comments|commented)\s+["\u201c'\u2018]/i`
     - `FactOperationTypes: Object.freeze([ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change, ScribeAnswer.Type.Refine])`
     - `LabeledOperationTypes: Object.freeze([ScribeAnswer.Type.Subject, ScribeAnswer.Type.Alias, ScribeAnswer.Type.Fact, ScribeAnswer.Type.Change, ScribeAnswer.Type.Refine, ScribeAnswer.Type.End, ScribeAnswer.Type.Told])`
   - Add `static #shouldDropStoryOperation(operation)`: returns `true` when:
     - `operation.type === ScribeAnswer.Type.Scene`, OR
     - (`FactOperationTypes.includes(operation.type) && operation.category === TraitCategory && typeof operation.text === 'string' && QuotedDialogueTraitPattern.test(operation.text.trim())`), OR
     - (`LabeledOperationTypes.includes(operation.type)` and any of `[operation.label, operation.name, operation.target, operation.listener]` is a string matching `ScribeAnswer.Settings.FactId` after `.trim()`).
   - In `catchUp` (`:928`): filter `llmOps` with `!ScribeService.#shouldDropStoryOperation(operation)`. Leave `tellPreview` and `ScribeReplay` untouched.

### Task 2 Break-It Tests
- `tests/engine.test.mjs`:
  - `HistoryMessages`: empty/blank entries dropped, consecutive same-role merged, leading assistant gets `openingLeadIn`, trailing user merged with `finalUserContent`, invalid inputs throw `TypeError`/`RangeError`.
  - `ReplyStream`: `splitterOptions: null, stripWrapperTag: null` forwards raw deltas immediately (`visible === raw`); `stripWrapperTag: 'narration'` strips split-chunk `<narrat` + `ion>\n@Slaver: "Pay up."</nar` + `ration>` so live deltas start with `@Slaver:` and never leak tags, passes through partial `<notnarration>` cleanly, rejects simultaneous `splitterOptions` + `stripWrapperTag` (`RangeError`) and bad tag names (`TypeError`/`RangeError`), handles non-streaming `streamResult.text` fallback.
  - `WitnessFilter`: `includeOwnMindPacket: false` omits `mindPacket`; `includeOwnMindPacket: true` attaches frozen `mindPacket` ONLY to own character beats and `null` to every other character's beat even when another character's beat carries a `mindPacket` (secret isolation proof); invalid non-boolean throws `TypeError`.
  - `HistoryWindow.buildMessages` Ensemble Narrator walk-on mode (`onlyNarratorAssistant: true`): keeps `SpeakerType.Narrator` and `SpeakerType.WalkOn` together in `role: 'assistant'` with `@Name:` / `@:` directives (both tagless `wrapAssistantNarration: false` and legacy `wrapAssistantNarration: true`), while keeping `SpeakerType.Character` strictly in `role: 'user'`.
  - `HistoryWindow.buildMessages` character mode: conflict guard with `onlyNarratorAssistant` / `wrapAllAssistantBeats`; latest own beat gets `<thoughts>/<reply>/<next>`, older own beats get `<reply>` only, latest own beat with `mindPacket: null` gets `<reply>` only, empty `thoughts` omits `<thoughts>`; Narrator/walk-on/other cast go to `role: 'user'`; consecutive `user` beats merge cleanly; leading assistant gets `[Scene opens.]`; whole-turn budget drops oldest turns cleanly; non-witnessed turns excluded.
- `tests/scribe.test.mjs`:
  - `ScribeService.catchUp`: drops LLM `FACTS` / `CHANGES` `trait` rows matching `states "..."`, `says "..."`, `asks '...'`, curly-quoted `states “...”`; preserves genuine lasting traits (`speaks softly`, `always says "never trust a guard"`, `hates iron shackles`), preserves non-`trait` categories (`background`, `condition`, `belonging`), and preserves `tellPreview` manual entries.
- Run: `node --test tests/engine.test.mjs tests/scribe.test.mjs`.

---

## Task 3: Tagless `Narrator` & Clean Story Stream

### Files
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **`src/engine/Narrator.mjs`:**
   - Replace manual history normalization & trailing-user merge (`:132-157`, `:253-257`) with `HistoryMessages.normalize` and `HistoryMessages.appendFinalUser`.
   - Clean up `Narrator.Settings`:
     - Remove unused `Tag.ThisTurn`, `Tag.Clock`, `Tag.ToneAndStyle`, `Tag.Direction`, and `UnclosedNarrationPattern`.
     - Add frozen `StageNoteOpen: '[Stage note]'`, `StageNoteClose: '[/Stage note]'`, `IntentPrefix: 'Intent: '`, and `NarrationTagPattern: /<\/?narration(?:\s[^>]*)?>/gi` (keep `Tag.Narration: 'narration'`).
   - Replace `playerOwnershipRule` (`:125`) with the crisp 2-sentence plain-language agency rule from spec Section 3.
   - Update Solo and Ensemble `<rules>` to the exact loose-leash, "Yes, and", Third-Person Past, Detailed (3–5 Solo / 2–3 Ensemble paragraphs), tagless wording and past-tense `WRONG:` / `RIGHT:` example in spec Section 3.
   - Move reference state blocks into `systemSections` (after `<rules>`):
     - Solo: `<scene_state>`, `<active_encounters>`, `<glossary>` (when non-empty).
     - Ensemble: `<glossary>`, `<story_state>` (when non-empty).
   - Build compact `[Stage note]\n...\n[/Stage note]` in final `user` message:
     - `ToneBlock.lines({ styleNotes: campaign.styleNotes, styleText: trimmedStyleText, styleRuleLines })`
     - `trimmedClockLine` (if non-empty)
     - `${settings.IntentPrefix}${trimmedDirection}` (if non-empty)
     - Positive `"Yes, and"` + Detailed third-person past cue (Solo vs Ensemble per spec Section 3).
   - Final `user` message: `${stageNoteBlock}${settings.SectionSeparator}${trimmedThisTurn}` when `trimmedThisTurn.length > 0`, else `stageNoteBlock`, merged via `HistoryMessages.appendFinalUser`.
   - In `Narrator.narrate`:
     - Call `ReplyStream.run({ ..., splitterOptions: null, stripWrapperTag: settings.Tag.Narration })`.
     - Finalize `narration`: if `TagReader.read(raw, settings.Tag.Narration)` yields non-empty bodies, join trimmed bodies with `SectionSeparator`; else `raw.replace(settings.NarrationTagPattern, settings.EmptyText).trim()`.
2. **`src/engine/TurnEngine.mjs`:**
   - Replace `[0]`/`[1]` token estimates in `#assembleBudgetedContext` (`:780-782`, `:795-797`, `:832-833`) and Solo Narrator budgeting (`:1336-1338`, `:1402-1404`) with `TurnEngine.#estimateMessagesTokens(budget, messages) + budget.estimate(engineSettings.ParagraphSeparator)` (plus `budget.estimate(historyWrapper)` for legacy text mode).
   - Pass `wrapAssistantNarration: false` in BOTH Ensemble (`:820`) and Solo (`:1437`) `HistoryWindow.buildMessages` calls.
3. **Existing test updates:**
   - Update `Narrator` & Solo/Ensemble `TurnEngine` assertions in `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, and `tests/http.test.mjs` for tagless Narrator replies, state blocks in `system`, `[Stage note]` + un-wrapped `thisTurn` in final `user`, plain-language agency, and tagless history.

### Task 3 Break-It Tests
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:
  - `Narrator.buildMessages` (Solo & Ensemble): reference state blocks live in `system` (NOT `user`); final `user` contains `[Stage note]...[/Stage note]` followed by un-wrapped `thisTurn` (no `<this_turn>`, `<direction>`, `<tone_and_style>`, `<clock>`, or `<narration>` tags); plain-language agency rule & Third-Person Past + Detailed paragraph targets present; past-tense Solo `WRONG:`/`RIGHT:` present.
  - `Narrator.narrate`: streams tagless prose immediately with zero wrapper tags; defensively strips stray `<narration>\n@Slaver: "Nine."\n</narration>` during BOTH live streaming (`onDelta` starts with `@Slaver:`) and finalization so Ensemble `NarratorBeatSplitter` splits walk-ons cleanly.
  - `TurnEngine` Solo & Ensemble: stored legacy `<narration>...</narration>` beats replay into Narrator history as clean tagless prose (`wrapAssistantNarration: false`).
- Run: `node --test tests/engine.test.mjs tests/solo-engine.test.mjs tests/http.test.mjs`.

---

## Task 4: State & Intent `Director` & Removal of `length` Clamp

### Files
- Edit: `src/engine/Director.mjs`
- Edit: `src/engine/CharacterBrain.mjs` (drop `direction.length` validation & `length="..."` attribute only — full `CharacterBrain` upgrade is Task 5)
- Edit: `src/engine/TurnEngine.mjs` (drop `length` from `brainDirection` `:1728` and `<next>` handoff queue `:1927`)
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **`src/engine/Director.mjs`:**
   - Remove `Director.#ResponderLengths` (`:79-83`), `Director.#AttrNames.Length`, and `Director.Settings.Length` (`:130-137`).
   - Update `Director.Settings.StyleDescriptions` (`:200`, `:202`):
     - `[SceneStyle.Tension]`: `'charged atmosphere, subtext, unspoken stakes, forward dramatic edge'`
     - `[SceneStyle.Banter]`: `'lively wit, teasing, expressive personality, buoyant back-and-forth'`
   - Replace `playerAgencyRule` (`:576`) with the plain-language agency rule from spec Section 2.
   - Update Solo `soloStrictRules[0]` (`:583`, `"Yes, and"` compliance) and `soloStrictRules[6]` (`:589`, macro intent, no micro-choreography, no quoted dialogue/prose).
   - Update Solo `<narrator>` format line (`:618`) and add the exact `WRONG <narrator>:` / `RIGHT <narrator>:` lines from spec Section 2 immediately below it.
   - In `buildEnsemblePrompt` (`:835`), append the Ensemble `"Yes, and"` numbered rule immediately after `playerAgencyRule` and before `Forced encounter disposition` (shifting `Forced encounter disposition` from `16` -> `17` with `SceneWantRules`, `13` -> `14` without).
   - Update Ensemble `<narrator>` format line (`:863`) + add Ensemble `WRONG <narrator>:` / `RIGHT <narrator>:` lines immediately below it.
   - Update Ensemble `<direction>` format line (`:864`) to drop `length="short|medium|long"`: `<direction to="{slug}" reacting="{slug or player}">{optional 1-line macro intent, emotional stake, or hook; leave phrasing, gestures, and pacing to the character}</direction>`.
   - In `Director.planTurn` fallback responders (`:1075-1084`) and parsed `<direction>` responders (`:1405-1441`): emit `Object.freeze({ characterId, slug, name, beatGoal, reacting })` with no `length` property (ignoring any stray `length="..."` attribute if a model emits one).
2. **`src/engine/CharacterBrain.mjs` (minimal length-removal edit):**
   - Remove `CharacterBrain.Settings.Attr.Length` (`:38`), `trimmedLength` validation (`:237`), and `${settings.Attr.Length}="${trimmedLength}"` from `<direction>` tag (`:301`).
3. **`src/engine/TurnEngine.mjs`:**
   - Remove `length: entry.length` (`:1728`) and `length: Director.Settings.Length.Medium` (`:1927`).
4. **Existing test collisions to update:**
   - Remove `Director.Settings.Length` references across `tests/engine.test.mjs` and `tests/http.test.mjs` (11 sites in `tests/http.test.mjs`: `:875, :907, :1439, :1745, :3852, :4523, :4524, :4549, :4685, :4686, :6419`).
   - Update `Director` prompt assertions in `tests/engine.test.mjs` and `tests/solo-engine.test.mjs` (`AGENCY_SUITE`, `SCENE_WANTS_SUITE`, `HYGIENE_SUITE`, `DIRECTOR_SUITE`) for new `playerAgencyRule`, Solo Rule 1 & Rule 7, Ensemble `"Yes, and"`, `ForcedNumber` (`17`/`14`), `WRONG`/`RIGHT` examples, and unclamped `StyleDescriptions`.

### Task 4 Break-It Tests
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:
  - `Director.Settings.Length` is `undefined`; `<direction>` prompt contains no `length=`; responder DTOs (parsed and fallback) contain `{ characterId, slug, name, beatGoal, reacting }` with no `length` property even when a model emits `<direction to="lize" reacting="player" length="short">...</direction>`.
  - Solo and Ensemble prompts include plain-language `playerAgencyRule`, `"Yes, and"` rule, `WRONG <narrator>:` / `RIGHT <narrator>:` examples, and unclamped `StyleDescriptions.tension` / `StyleDescriptions.banter`.
  - Ensemble `Forced encounter disposition` numbering is `17.` with `SceneWantRules` and `14.` without.
- Run: `node --test tests/engine.test.mjs tests/solo-engine.test.mjs tests/http.test.mjs`.

---

## Task 5: `CharacterBrain` Native Multi-Turn History, Clean Older History, Few-Shot Voice Priming & Clean Story Stream

### Files
- Edit: `src/engine/CharacterBrain.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `tests/engine.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **`src/engine/CharacterBrain.mjs`:**
   - Clean up `CharacterBrain.Settings`:
     - Remove `Attr`, `Tag.VoiceExamples`, `Tag.ThisTurn`, `Tag.Clock`, `Tag.ToneAndStyle`, `Tag.PlayerNote`, `Tag.Direction`.
     - Add frozen `RoleAssistant: 'assistant'`, `EmptyHistoryMessages: Object.freeze([])`, `OpeningLeadIn: '[Scene opens.]'`, `StageNoteOpen: '[Stage note]'`, `StageNoteClose: '[/Stage note]'`, `PlayerNotePrefix: 'Player note: '`, `ReactingPrefix: 'Reacting to: '`, `IntentPrefix: 'Intent: '`, `VoiceCalibrationOpen: '[Voice calibration — sample of how '`, `VoiceCalibrationClose: ' speaks and moves; not part of the current scene.]'`, `DefaultCueTarget: 'the scene'`.
   - `CharacterBrain.buildMessages(options = {})` & `CharacterBrain.reply(options = {})`:
     - Accept `historyMessages = settings.EmptyHistoryMessages` (forwarded from `reply` to `buildMessages`) alongside legacy `history = settings.EmptyText`.
     - Normalize `historyMessages` via `HistoryMessages.normalize(historyMessages, { openingLeadIn: settings.OpeningLeadIn, sectionSeparator: settings.SectionSeparator })`.
     - Build `systemSections`:
       1. Role line + `RuleLines.Settings.AuthorityLine`
       2. `<campaign>` (premise)
       3. `<identity>`
       4. `<portrayal>` (`CharacterCard.requestValue(parsedCard.characterNote).trim()`, moved into `system`)
       5. `<lorebook>`
       6. `<campaign_rules>` + `<player_overrules>`
       7. `<rules>` (exact unnumbered lines from spec Section 4: `"Yes, and"` expansion, continuous third-person past book prose with 2–3 paragraphs unless `<campaign_rules>` ask for `*asterisk*`, plain-language `boundaryLine`, witnessed knowledge, optional `LorebookRule`, 1–2 sentence light `<thoughts>` + `<reply>` + `<next>` output shape)
       8. `<story_state>` (moved into `system`, when non-empty).
     - Native few-shot voice priming (`voiceExamples` from `parsedCard.speechExamples`):
       - When `voiceExamples.length > 0`, create 2 frozen messages `[ { role: 'user', content: ... }, { role: 'assistant', content: '<reply>...</reply>' } ]` placed right after `system` and before `historyMessages` (remove `<voice_examples>` from `system`).
     - Build compact `[Stage note]\n...\n[/Stage note]` in `finalUserContent`:
       - `ToneBlock.lines(...)`, optional `trimmedClockLine`, optional `Player note: ...`, `Reacting to: ${trimmedReacting}`, optional `Intent: ${trimmedBeatGoal}`, positive `"Yes, and"` 2–3 paragraph third-person past cue.
     - Assemble `finalUserContent`: optional legacy `<history>` ONLY when `normalizedHistory.length === 0 && trimmedHistory.length > 0`, `[Stage note]` block, and clean `trimmedThisTurn` (no `<this_turn>` XML wrapper) joined by `SectionSeparator`.
     - Apply `HistoryMessages.appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator: settings.SectionSeparator })`.
     - Return `Object.freeze([systemMessage, ...voiceFewShotMessages, ...mergedHistoryMessages, finalUserMessage])`.
2. **`src/engine/TurnEngine.mjs`:**
   - In `#assembleBudgetedContext` (`:812-828`): when `historyMode === engineSettings.HistoryMode.Messages`:
     - If `historyCharacterId !== null`: call `HistoryWindow.buildMessages({ turns: historyTurns, characterId: historyCharacterId, maxTurns: historyMaxTurns, budget, usedTokens: TurnEngine.#estimateMessagesTokens(budget, withSliceMessages), includeSceneHeaders: false })`.
     - Else: existing Ensemble Narrator call (`wrapAssistantNarration: false`, `onlyNarratorAssistant: true`, `awayBeatMode`).
   - In `CharacterBrain` stage (`:1742-1805`):
     - Pass `historyMode: engineSettings.HistoryMode.Messages` to `#assembleBudgetedContext`.
     - Pass `historyMessages` (instead of `history`) in `buildMessages` callback and `CharacterBrain.reply(...)`.
3. **Existing test updates:**
   - Update `CharacterBrain` and `TurnEngine` assertions in `tests/engine.test.mjs` and `tests/http.test.mjs` for multi-message `CharacterBrain` output, `<portrayal>`/`<story_state>` in `system`, few-shot `speechExamples`, `[Stage note]` + clean `thisTurn`, book prose default, and native `historyMessages`.

### Task 5 Break-It Tests
- `tests/engine.test.mjs`:
  - `CharacterBrain.buildMessages`: `<portrayal>` and `<story_state>` live in `system` (NOT final `user`); `<voice_examples>` absent from `system` and emitted as alternating `user`/`assistant` (`<reply>...</reply>`) pair right after `system`; strict `user`/`assistant` alternation preserved across every combination of `{ with/without speechExamples } x { empty history / user-first history / assistant-first history / trailing-user history }`; legacy `history` string emitted ONLY when `historyMessages` is empty; `[Stage note]` + un-wrapped `thisTurn` in final `user`; 1–2 sentence `<thoughts>` and continuous third-person past book prose rules present; opt-in `C13` in `ruleLines` enables `*asterisk*` formatting.
  - `TurnEngine` Ensemble multi-turn test: `CharacterBrain` receives native multi-turn `historyMessages` where its latest prior own beat has `<thoughts>/<reply>/<next>`, its earlier prior own beat has `<reply>` ONLY, another character's private `thoughts` NEVER appear anywhere in the request, and multi-message budgeting accounts for `system` state + few-shot voice messages without overflowing `budget.limitTokens`.
- Run: `node --test tests/engine.test.mjs tests/http.test.mjs`.

---

## Task 6: Edit Campaign Manual Reset Buttons (`CampaignModal`, `WorldsApp`, CSS), Per-Tab Campaign Pinning & Ledger

### Files
- Edit: `public/components/CampaignModal.mjs`
- Edit: `public/app.mjs`
- Edit: `public/styles.css`
- Edit: `docs/RP-TUNING-LEDGER.md`
- Edit: `tests/ui.test.mjs`

### Exact Changes
1. **`public/app.mjs`:**
   - **Edit Campaign reset wiring (`#editCampaignBtn` click at `:1274-1284`):** pass `loadDefaultProtocol: () => this.#api.getProtocolDefaults()` alongside `loadProtocol: () => this.#api.getCampaignProtocol(campaign.id)` in `this.#campaignModal.open({ ... })`.
   - **Per-tab campaign pinning (playtest multi-tab refresh fix 2026-12-07):**
     - Add frozen storage/query constants (`ActiveCampaignStorageKey: 'worlds_active_campaign_id_v1'`, `CampaignQueryParam: 'campaign'`).
     - On `selectCampaign(campaignId)` (and when clearing/deleting active campaign), persist the tab's active campaign ID in `sessionStorage` (guarded for unavailable/throwing storage) and update URL search param via `history.replaceState` (`?campaign=<id>`, preserving other params and hash).
     - On `init()`, resolve preferred campaign ID from URL `?campaign=` first, then `sessionStorage`, then fall back to `this.#campaigns[0].id` (if preferred ID exists in loaded `campaigns` list or can be fetched via `this.#api.getCampaign(preferredId)` when beyond page 1; ignore missing/deleted IDs cleanly). Keep tests without `window`/`sessionStorage`/`history` safe via defensive checks or injectable options.
2. **`public/components/CampaignModal.mjs`:**
   - Add frozen constants to `#Ids` (`ResetRulesButton: 'campaign-reset-rules-btn'`, `ResetStylesButton: 'campaign-reset-styles-btn'`), `#Css` (`ProtocolSectionHeader: 'protocol-section-header'`), and `#Text` (`ResetRules: 'Reset rules to defaults'`, `ResetStyles: 'Reset scene styles to defaults'`, `LoadingDefaults: 'Loading defaults...'`, `ResetRulesFailed: 'Could not load default rules: '`, `ResetStylesFailed: 'Could not load default scene styles: '`, `LoadDefaultProtocolTypeError: 'loadDefaultProtocol must be null or a function.'`).
   - In `open(...)`: accept optional `loadDefaultProtocol = null`, validate `loadDefaultProtocol === null || typeof loadDefaultProtocol === 'function'` (`TypeError`), initialize `loadDefaultProtocol`, `loadedRulesById: new Map()`, `resettingRules: false`, `resetRulesError: ''`, `resettingStyles: false`, `resetStylesError: ''` on `this.#state`.
   - When `loadProtocol()` resolves (`:284-298`), populate `state.loadedRulesById` mapping `rule.ruleId -> rule`.
   - Update `#createProtocolSection(state, { headingText, loadingText, failedText, headerAction = null, appendLoaded })`:
     - Wrap `heading` and optional `headerAction` inside a `<div class="protocol-section-header">`.
   - Compute `const isBusy = state.busy || state.resettingRules || state.resettingStyles;` and use `isBusy` to disable all inputs, reset buttons, Escape/backdrop close, and `Save` (plus guard submit and reset click handlers).
   - In Edit mode when `state.protocolPhase === Loaded && typeof state.loadDefaultProtocol === 'function'`:
     - Render `Reset rules to defaults` (`id="campaign-reset-rules-btn"`, showing `'Loading defaults...'` when `state.resettingRules`) in Rules `.protocol-section-header` and render inline danger alert when `state.resetRulesError.length > 0`.
     - Render `Reset scene styles to defaults` (`id="campaign-reset-styles-btn"`, showing `'Loading defaults...'` when `state.resettingStyles`) in Scene styles `.protocol-section-header` and render inline danger alert when `state.resetStylesError.length > 0`.
   - Reset handlers (both guard `if (this.#state !== state) { return; }` on resolve/reject):
     - **Reset rules:** clears `state.ruleErrors.clear()`, rebuilds `state.groups` from `defaults.groups` using `persistedRule = state.loadedRulesById.get(defaultRule.ruleId) ?? null` -> `{ rule: persistedRule ?? defaultRule, enabled: defaultRule.enabled, text: defaultRule.text, isNewFromDefaults: persistedRule === null }`, preserves any persisted rule in `state.loadedRulesById` absent from `defaults.groups` under its existing group key, leaves `styleEntries` and `timeRollOdds` untouched.
     - **Reset scene styles:** updates each `styleEntry.text` from `defaults.sceneStyles[styleEntry.option.value]` (preserving `styleEntry.loaded`), leaves `groups` and `timeRollOdds` untouched.
   - In submit (`:877-895`): push `{ ruleId: entry.rule.ruleId, enabled: entry.enabled, text: trimmedText }` into `changedRules` whenever `entry.isNewFromDefaults === true`, otherwise keep existing diff check (`enabledChanged || textChanged`).
3. **`public/styles.css`:**
   - Add `.protocol-section-header` beside `.protocol-section` (`:1318`) with flex row, `justify-content: space-between`, `align-items: center`, `flex-wrap: wrap`, `gap: var(--space-2)` (existing CSS tokens only, phone-first wrap).
4. **`docs/RP-TUNING-LEDGER.md`:**
   - Mark rows `#5`, `#6`, and `#15` `Done (2026-12-07)`.

### Task 6 Break-It Tests
- `tests/ui.test.mjs`:
  - `CampaignModal` Edit-mode reset tests:
    1. Both `#campaign-reset-rules-btn` and `#campaign-reset-styles-btn` hidden in Create mode or when `loadDefaultProtocol` is omitted (`null`); visible in Edit mode once protocol loads.
    2. Clicking `Reset rules to defaults` shows `'Loading defaults...'`, disables `Save`/inputs/other reset button while pending, updates rule checkboxes/textareas from defaults (including newly introduced `C13` with `isNewFromDefaults: true`), preserves any persisted custom rule absent from defaults, clears stale `ruleErrors`, and leaves `styleEntries` untouched.
    3. Clicking `Reset scene styles to defaults` shows `'Loading defaults...'`, updates scene style textareas from defaults while preserving `loaded` baseline, and leaves `groups` untouched.
    4. Clicking `Cancel` after either reset sends zero `PATCH` calls.
    5. Clicking `Save` sends `payload.rules` (including newly introduced `C13` with both `enabled` and `text`, plus every modified persisted rule) and `payload.sceneStyles` (every changed style).
    6. Rejecting `loadDefaultProtocol` renders inline danger alert inside the corresponding section without closing the modal or corrupting draft state.
    7. Closing/reopening modal while `loadDefaultProtocol` is in flight drops stale resolve/reject cleanly (`this.#state !== state`).
  - `WorldsApp` Edit Campaign wiring test: opening Edit Campaign calls `GET /api/campaigns/:id/protocol` and clicking either reset button fetches `GET /api/protocol/defaults` and persists on `Save`.
- Full 12-suite verification sweep after Task 6:
  `node --test tests/openrouter.test.mjs tests/store.test.mjs tests/solo-store.test.mjs tests/http.test.mjs tests/ui.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/scribe.test.mjs tests/generator.test.mjs tests/rule-defaults.test.mjs tests/zeta-plot-import.test.mjs tests/catalog.test.mjs`
