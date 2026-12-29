# Explicit Flow, ReplyLength-Scaled Beats, and Scene-Style Craft Rules

Status: Draft 2 (2026-12-29), after fresh adversarial builder-check review (both Blockers, all 3 Mediums, and all 3 Lows folded in — see Section 6). **Approved by operator 2026-12-29.** Plan: `docs/superpowers/plans/2026-12-29-explicit-flow-turn-size-and-craft.md`.

Addresses `GF-69` in [GAMEPLAY-FINDINGS-LEDGER.md](file:///var/www/demo_stuff/universe/worlds/docs/GAMEPLAY-FINDINGS-LEDGER.md) from live *Freeuse World V2* (`d47a3582`, Turns `#24`–`#151`) playtest analysis ([freeuse-world-v2-d47a3582.jsonl](file:///var/www/demo_stuff/universe/worlds/local/reply-logs/freeuse-world-v2-d47a3582.jsonl)).

Line numbers verified against HEAD `ca18f7e`.

---

## 1. Evidence and Problem Statement

In *Freeuse World V2* (`d47a3582`, Turns `#24`–`#151`, including post-`GF-66` turns `#132`–`#151`), four engine-side prompt and pacing bottlenecks keep ongoing explicit and active in-scene turns short, clipped, and deadpan even when `replyLength = 'detailed'` (`3–5 full paragraphs`) and `contentCeiling = 'explicit_nsfw'`:

1. **`TurnSize="beat"` ignores `ReplyLength`, and `TurnSize="scene"` excludes active in-scene exchanges:**
   - [Director.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Director.mjs#L245) defines `beat` as *"the ordinary turn"* and limits `scene` to arrivals, location changes, time skips, outbreaks, and looking around. In *Freeuse World V2*, `17/22` logged turns — and `100%` of ongoing intimate turns (`#24`–`#28`, `#32`–`#38`, `#42`–`#44`, `#132`, `#136`–`#139`, `#145`–`#149`) — received `size="beat"`.
   - [ProseGuidance.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/ProseGuidance.mjs#L129-L136) hardcodes `SoloSizeLines[TurnSize.Beat]` to `"a short paragraph or two"`, `EnsembleSizeLines[TurnSize.Beat]` to `NarratorSpans` (`"a short paragraph"` / `"a short paragraph or two"`), and [CharacterSizeLines[TurnSize.Beat]](file:///var/www/demo_stuff/universe/worlds/src/engine/ProseGuidance.mjs#L167-L174) to `"a short paragraph"` — completely ignoring `ReplyLength` (`Compact`, `Standard`, `Detailed`, `Novelistic`). Because [ProseGuidance.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/ProseGuidance.mjs#L126-L127) states that the `[Stage note]` size line *"outranks every rule and campaign rule that asks for more"*, `beat` turns averaged ~170–270 tokens (`#137`: 174 tok, `#149`: 172 tok) while `ReplyLength: Detailed` only ever took effect on scene arrivals (`#30`, `#40`, `#134`, `#143`, `#151`).
2. **`BriefRule` micro-brakes and errand-rushed `wants` cut flowing scenes off mid-beat:**
   - [Director.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Director.mjs#L246) mandates `"One thing is one ... Naming where the reply stops is part of the brief"`. On active intimate turns, Grok obeyed with hard freeze-frame stops (`#136`: *"Stop on that next stroke"*, `#147`: *"Stop on that answer while she is still full of him"*, `#149`: *"Stop on that ask while she is still taking him"*) and task-focused `wants` (`"finish this and zip the bag before they leave"`).
3. **`explicit` has zero positive craft rules and `ToneBlock` flattens casual worlds into deadpan clerk-talk:**
   - [roleplay-rules.json](file:///var/www/demo_stuff/universe/worlds/src/store/roleplay-rules.json#L60) defines only `X1` (*"No restart"* — transition back to conversation/daily routine after finishing) for `style: "explicit"`, compared to 6 craft rules for `emotional` (`E1`–`E6`) and 4 for `banter` (`B1`–`B4`).
   - [ToneBlock.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/ToneBlock.mjs#L8) hardcodes `"relaxed and matter-of-fact where it is casual"`, steering playful/uninhibited scenes toward detached, matter-of-fact narration.
4. **Stock `ContentGuidance` (`ExplicitNsfw`) uses negative/safety-priming wording and sits buried mid-`<rules>`:**
   - [ContentGuidance.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/ContentGuidance.mjs#L22-L23) opens with a minors/children warning phrase and explicitly quotes banned euphemisms (`"into her"`, `"what is left"`, `"each one"`, `"intimate sounds"`, `"sensuality"`), priming caution and negative-prompt backfire.
   - Both [Narrator.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs#L386-L389) and [CharacterBrain.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs#L472-L475) inject `proseContentGuidance` only inside `<rules>` (item 14 of 17 in Solo Narrator, ~18k–20k tokens before the final turn on long histories), never reinforcing it in `[Stage note]` on `explicit` turns.

**Goals.**
1. Scale `beat` spans by `ReplyLength` (and `speakerCount` for `CharacterBrain`) across Solo Narrator, Ensemble Narrator, and Ensemble Cast while keeping `answer` strictly tight and `TurnSizeRuleEnsembleSharing` unchanged.
2. Broaden `Director`'s `scene` criteria to include rich active in-scene exchanges (flowing intimate interplay, substantive debate, heavy combat clashes, deep emotional turns) and allow `size="scene"` briefs to sketch a flowing, layered beat with a multi-turn pacing and anti-slop guard (lingering and escalating one notch inside the current phase rather than rushing to climax/aftermath or padding with generic clichés).
3. Add two positive `explicit` craft rules (`X2`, `X3`) in `src/store/roleplay-rules.json` and sync them idempotently onto existing campaigns in Schema Step 34 (`SchemaUpgrades.Latest = 34`).
4. De-deadpan `ToneBlock.Settings.FixedLine`, rewrite stock `ContentGuidance` `ExplicitNsfw` prose & director rules into clean positive wording, and mirror the active prose content guidance line into `[Stage note]` strictly when `sceneStyle === SceneStyle.Explicit`, `!nonExplicitRetry`, and `ContentCeiling.allowsExplicit(resolvedCeiling)`.

**Non-goals.**
- No changes to `GF-67` (Solo NPC sticking/queueing/freezing or `<npc_leave>` lifecycle) or `GF-68` (World GM / Solo living-ambience engine mode).
- No changes to `answer` size lines or `TurnSizeRuleEnsembleSharing` (`at most one` cast member gets `beat`/`scene`; secondary commenters on a shared event stay on `answer`, preserving `GF-44` and `GF-57` fixes).
- No numeric word-count caps added to `beat` spans or Director briefs (preserving `2026-12-25-turn-brief-design.md` Fork 4 and `2026-12-26-briefs-and-cast-marks-design.md` anti-goals).
- No changes to `refusalPolicy`, `ProseNonExplicitRetryLine`, `LogicNonExplicitRetryLine`, or campaign UI forms (new rules `X2`/`X3` render automatically in the existing `Rules & Styles` `Explicit` rule group).

**Failure conditions.**
- `answer` turns scale with `ReplyLength` or grow longer on plain remarks (`GF-44` regression).
- Ensemble multi-speaker turns drop `TurnSizeRuleEnsembleSharing` or let 3+ speakers all receive multi-paragraph `beat` spans (`GF-57` regression).
- `nonExplicitRetry: true` under ANY explicit ceiling (`Explicit`, `ExplicitOpen`, or `ExplicitNsfw`) leaks `Content guidance:` into `[Stage note]` OR leaves `explicit` `styleText`/`styleRuleLines` (`X1`/`X2`/`X3`) active (must omit `contentGuidanceLine` from `[Stage note]` AND flip `sceneStyle` to `SceneStyle.Emotional` in `TurnEngine.#resolveAttemptStyle`).
- A non-`explicit` turn (`none`, `travel`, `banter`, `combat`, `tension`, `emotional`, `investigation`) or a non-explicit ceiling (`fade_to_black`, `sensual`) emits `Content guidance:` in `[Stage note]`.
- `ProseGuidance.narratorSizeLine`, `ProseGuidance.characterSizeLine`, `ToneBlock.lines`, or `ContentGuidance.stageGuidanceLine` silently ignore unknown string/symbol option keys or invalid types instead of throwing `TypeError`/`RangeError`; `Narrator.buildMessages` or `CharacterBrain.buildMessages` accept invalid `sceneStyle` values instead of throwing `RangeError`.
- Schema Step 34 duplicates `X2`/`X3`, overwrites user-customized rules, collides with existing `position` values on custom-rule campaigns, seeds bare 0-rule test campaigns, or fails idempotency when re-run.
- New rules `X2`/`X3` violate Wave 3 F9 (`ForbiddenStylePatterns` in `tests/rule-defaults.test.mjs`).

---

## 2. Settled Operator Rulings (2026-12-29)

### Inherited from prior specs (not reopened)
- `2026-12-25-turn-brief-design.md` (Fork 4): Reply size follows the moment from the Director's brief (`answer | beat | scene`), expressed in natural prose spans without word-count numbers; `answer` stays short (`GF-44`).
- `2026-12-26-briefs-and-cast-marks-design.md`: Ensemble cast share a turn (`at most one` gets `beat`/`scene`, others get `answer`); investigation briefs hand over clues one piece at a time without naming conclusions.
- `2026-12-25-scene-sheets-design.md` (Wave 3 F9) & `2026-12-29` `GF-66`: Scene styles steer mood/diction/texture only (never brevity or stalling); `explicit_nsfw`, per-campaign `worldDirection`, editable `proseContentGuidance`/`directorContentGuidance`, and `refusalPolicy` fallback clamps remain intact.

### Newly ruled (2026-12-29)
- **Fork 1 (Option A):** Keep `answer` tight everywhere; scale `beat` spans with `ReplyLength`; broaden Director's `scene` criteria so rich active exchanges qualify for `scene`.
- **Fork 2 (Option B scoped to `style === explicit`):** Add enabled `explicit` craft rules `X2` and `X3` to `roleplay-rules.json` (synced via Schema Step 34); de-deadpan `ToneBlock.FixedLine`; rewrite stock `ContentGuidance` `ExplicitNsfw` into clean positive wording; inject `Content guidance:` into `[Stage note]` only when `sceneStyle === SceneStyle.Explicit` (and `!nonExplicitRetry`, explicit ceiling allowed).
- **Fork 3 (Option A amended — multi-turn pacing & anti-slop guard):** Keep `"One thing is one + Stop on..."` on `answer` and ordinary `beat`; on `size="scene"`, allow a flowing layered beat and keep intimate `wants` engaged in the moment, explicitly instructing the AI to expand the scene across multiple turns (lingering in the current phase and escalating one notch with concrete character-specific detail rather than rushing to climax/aftermath or padding with generic clichés).
- **Fork 4 (Option B):** Scale `beat` by `ReplyLength` (and `speakerCount` for `CharacterBrain`) across Solo Narrator, Ensemble Narrator, and Ensemble Cast, while keeping `answer` and `TurnSizeRuleEnsembleSharing` tight so multi-NPC comments on the same event stay short while substantive exchanges (e.g. political debate or 1-on-1 intimacy) scale appropriately.

---

## 3. Shared-Contract Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Scaled `beat` spans (`ReplyLength` + `speakerCount`) | `src/engine/ProseGuidance.mjs` (`SoloBeatSpans`, `EnsembleNarratorWithCastBeatSpans`, `CharacterBrainBeatSpans`, `soloBeatSpan`, `ensembleNarratorBeatSpan`, `characterBrainBeatSpan`, updated `SoloSizeLines[Beat]` / `CharacterSizeLines[Beat]` / `narratorSizeLine` / `characterSizeLine`) | `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs` | None (derived at prompt build time from `campaign.replyLength`, `hasCastResponders`, `speakerCount`) | None (existing `ReplyLength` control unchanged) | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs` |
| Broadened `scene` criteria, multi-turn `BriefRule` flow, and intimate `wants` pacing | `src/engine/Director.mjs` (`TurnSizeRuleBody`, `BriefRule`), `src/engine/ContentGuidance.mjs` (`DirectorCeilingRules[ExplicitNsfw]` & `DirectorCeilingRules[ExplicitOpen]`) | Director LLM (Solo & Ensemble, play / continue / regenerate / flashback / gate-replan) | None (runtime prompt text) | `GET /api/campaigns/:id/protocol` & `GET /api/protocol/defaults` automatically expose updated stock `ContentGuidance` defaults to `CampaignEditorView` | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/refusal-routing.test.mjs` |
| Positive `explicit` craft rules (`X2`, `X3`) | `src/store/roleplay-rules.json` (`X2`, `X3`), `src/store/RuleDefaults.mjs` (loads JSON automatically) | `SqliteStore` (`createCampaign`, `createCampaignFromWizard`, `resetCampaignRules`, `getCampaignRules`), `RuleLines.style`, `Narrator`, `CharacterBrain`, `CampaignProtocolCopy` | `src/store/SchemaUpgrades.mjs` (`Latest = 34`, Step 34 idempotently inserts missing `X2`/`X3` rows into `campaign_rules` for existing campaigns with rules) | `RuleGroups.group` & `CampaignEditorView -> Rules & Styles` automatically render `X2`/`X3` under the `Explicit` group; no UI code changes required | `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, plus all suites pinning `SchemaUpgrades.Latest` (11 test files) |
| De-deadpanned `ToneBlock` + positive `ContentGuidance` + `style === explicit` `[Stage note]` mirror | `src/engine/ToneBlock.mjs` (`FixedLine`, `contentGuidanceLine`), `src/engine/ContentGuidance.mjs` (`ProseCeilingRules[ExplicitNsfw]`, `DirectorCeilingRules[ExplicitNsfw]`, `stageGuidanceLine`), `src/engine/TurnEngine.mjs` (`#resolveAttemptStyle` returning `sceneStyle` and flipping `explicit -> emotional` across all explicit ceilings on `nonExplicitRetry`, forwarding `sceneStyle` at all 6 Narrator/CharacterBrain build & run call sites) | `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs` | None | `CampaignEditorView` reads updated stock defaults via `ContentGuidance.defaultRulesMap()`; existing custom `prose_content_guidance` overrides are preserved and mirrored into `[Stage note]` on `style === explicit` | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/refusal-routing.test.mjs`, `tests/beat-regenerate.test.mjs` |

---

## 4. Detailed Design

### 4.1 `ProseGuidance` Scaled `beat` Spans (`src/engine/ProseGuidance.mjs`)

1. **Add beat-span lookup tables in `ProseGuidance.Settings` (natural prose spans, strictly below each tier's `scene` target, no word-count numbers):**
   - `SoloBeatSpans` (shared by Solo Narrator and Ensemble standalone Narrator when `hasCastResponders === false`):
     - `[ReplyLength.Compact]`: `'a short paragraph'`
     - `[ReplyLength.Standard]`: `'a short paragraph or two'`
     - `[ReplyLength.Detailed]`: `'two to three full paragraphs'`
     - `[ReplyLength.Novelistic]`: `'three to four rich paragraphs'`
   - `EnsembleNarratorWithCastBeatSpans` (when `hasCastResponders === true`):
     - `[ReplyLength.Compact]`: `'a short paragraph'`
     - `[ReplyLength.Standard]`: `'a short paragraph'`
     - `[ReplyLength.Detailed]`: `'a paragraph'`
     - `[ReplyLength.Novelistic]`: `'a short paragraph or two'`
   - `CharacterBrainBeatSpans`:
     - `OneSpeaker`:
       - `[ReplyLength.Compact]`: `'a short paragraph'`
       - `[ReplyLength.Standard]`: `'a short paragraph'`
       - `[ReplyLength.Detailed]`: `'one to two full paragraphs'`
       - `[ReplyLength.Novelistic]`: `'two to three rich paragraphs'`
     - `TwoSpeakers`:
       - `[ReplyLength.Compact]`: `'a short paragraph'`
       - `[ReplyLength.Standard]`: `'a short paragraph'`
       - `[ReplyLength.Detailed]`: `'a full paragraph'`
       - `[ReplyLength.Novelistic]`: `'one to two paragraphs'`
     - `ThreePlusSpeakers`:
       - `[ReplyLength.Compact]`: `'a short paragraph'`
       - `[ReplyLength.Standard]`: `'a short paragraph'`
       - `[ReplyLength.Detailed]`: `'a crisp paragraph'`
       - `[ReplyLength.Novelistic]`: `'a full paragraph'`
   - Remove the now-unused `NarratorSpans` object from `ProseGuidance.Settings`.

2. **Add public static lookup methods (reusing shared private helpers so every private helper has 2+ callers):**
   - `static soloBeatSpan(replyLength)` -> `#lookupByReplyLength(Settings.SoloBeatSpans, replyLength)`.
   - `static ensembleNarratorBeatSpan(replyLength, hasCastResponders = false)` -> calls `#lookupEnsembleNarratorByPresence(Settings.EnsembleNarratorWithCastBeatSpans, Settings.SoloBeatSpans, replyLength, hasCastResponders)`.
   - `static characterBrainBeatSpan(replyLength, speakerCount = 1)` -> calls `#lookupCharacterBrainByTier(Settings.CharacterBrainBeatSpans, replyLength, speakerCount)`.
   - Refactor `#lookupEnsembleNarratorParagraphTarget` (2 callers: `ensembleNarratorRuleParagraphTarget` / `ensembleNarratorStageParagraphTarget`) and `ensembleNarratorBeatSpan` to share `#lookupEnsembleNarratorByPresence(withCastTable, standaloneTable, replyLength, hasCastResponders)` (preserving `HasCastRespondersTypeError`).
   - Refactor `#lookupCharacterBrainParagraphTarget` and `characterBrainBeatSpan` to share `#lookupCharacterBrainByTier(tierTable, replyLength, speakerCount)` (preserving `SpeakerCountTypeError` on non-number / non-positive-integer `speakerCount`).

3. **Update size-line templates & strict option contracts:**
   - `SoloSizeLines[TurnSize.Beat]` (`ProseGuidance.mjs:132-133`):
     `'Turn size — beat: write {named} and let the place move once, in {span} of {voice} prose, and {stop}.{tail}'`
   - `EnsembleSizeLines[TurnSize.Beat]` (`ProseGuidance.mjs:140-141`) already uses `{span}` (unchanged).
   - `CharacterSizeLines[TurnSize.Beat]` (`ProseGuidance.mjs:170-171`):
     `'Turn size — beat: give {name}\'s answer or reaction{aside} and one thing of {name}\'s own—a move, a remark, a look—in {span} of {voice} prose, and {stop}.'`
   - `SoloSizeLines[TurnSize.Answer]`, `EnsembleSizeLines[TurnSize.Answer]`, `CharacterSizeLines[TurnSize.Answer]`, and all `TurnSize.Scene` templates remain unchanged.
   - `NarratorSizeKeys`: replace `'hasCastResponders'` with `'beatSpan'` (`['size', 'isSolo', 'continueScene', 'includePlayer', 'hasIntent', 'voice', 'beatSpan', 'target', 'playerShort']`); remove `'hasCastResponders'` from `NarratorSizeFlags`.
   - `CharacterSizeKeys`: add `'beatSpan'` (`['size', 'hasIntent', 'characterName', 'voice', 'beatSpan', 'target']`).
   - Add `BeatSpanKey: 'beatSpan'` to `ProseGuidance.Settings`.
   - In `#requireSizeOptions` (`ProseGuidance.mjs:203-223`):
     - Keep calling `ProseGuidance.#requirePlainObject(options, settings.SizeOptionsObjectError)` (keeping `#requirePlainObject` at 2 callers: `resolve` and `#requireSizeOptions`).
     - Change `for (const key of Object.keys(options))` to `for (const key of Reflect.ownKeys(options))` so unknown symbol keys are also rejected with `new TypeError(\`${settings.UnknownSizeOptionError}${String(key)}\`)`.
     - Validate `key === settings.BeatSpanKey` with `ArgumentCheck.requireNonEmptyString(options[key], key)` (`TypeError` on non-string, `RangeError` on blank); keep `ArgumentCheck.requireString(options[key], key)` for all other string keys.
   - In `Narrator.buildMessages` (`Narrator.mjs:478-492`): compute `stageBeatSpan = isSolo ? ProseGuidance.soloBeatSpan(prose.replyLength) : ProseGuidance.ensembleNarratorBeatSpan(prose.replyLength, hasCastResponders)` and pass `beatSpan: stageBeatSpan` (dropping `hasCastResponders`) to `ProseGuidance.narratorSizeLine(...)`.
   - In `CharacterBrain.buildMessages` (`CharacterBrain.mjs:559-566`): compute `characterStageBeatSpan = ProseGuidance.characterBrainBeatSpan(prose.replyLength, speakerCount)` and pass `beatSpan: characterStageBeatSpan` to `ProseGuidance.characterSizeLine(...)`.

### 4.2 Director `TurnSize`, `BriefRule`, and Intimate `wants` Pacing (`src/engine/Director.mjs`)

1. **Broaden `Director.Settings.TurnSizeRuleBody` (`Director.mjs:245`):**
   - Replace with:
     `'answer = only the direct answer or reaction to what the player just did (use answer when several characters comment on the same event). beat = that answer or reaction plus the world moving once (one stroke of the place, or one other person doing something); this is the ordinary turn. scene = a full passage (the place in detail, or an active exchange played out with real flow), for when the player arrives somewhere, a scene opens or changes, time passes, something breaks out, the player looks around or asks an open question about the place, OR when an active exchange calls for full immersion and flow—such as an unfolding explicit intimate sequence, a substantive debate or negotiation, a heavy clash, or a deep emotional turn. Never pick smaller than the moment: someone walking into a place gets the place, and a rich active exchange gets room to breathe. The size is yours to set each turn: it bounds how much prose and staging a reply holds, and it outranks any campaign rule that leaves reply length or pacing to the writer. A short reply can still move the scene forward with a decisive NPC action, consequence, or shift.'`
   - Keep `TurnSizeRuleEnsembleSharing` (`Director.mjs:244`) intact verbatim (`"When several named Cast answer in one turn they share it: at most one of them gets beat or scene, the others get answer."`).

2. **Amend `Director.Settings.BriefRule` (`Director.mjs:246`) with flowing `size="scene"` arcs + multi-turn pacing & anti-slop guard:**
   - Replace with:
     `'Brief: the text inside <narrator> and <direction> says, in one or two sentences, the one thing each person it covers does or says next, what in the place moves this turn if anything, and where the reply stops—after the character\'s move or world event lands, leaving a live outcome for the player to react to (a shift, a silence, a discovery, or something already in motion; never a character pausing mid-action to ask permission for something they would do on their own under your Director initiative setting). On answer and beat turns, one thing is one: an answer, one act, or one point made—do not string several turns together. On a size="scene" turn, you may sketch a flowing, layered beat (concrete sensory immersion, playful give-and-take, and one notch of escalation) that lands on a live opening for the player—always expand an active scene across multiple turns by lingering inside the current phase with character-specific detail rather than rushing straight to climax, resolution, or aftermath in one reply or padding with generic clichés. Naming where the reply stops is part of the brief, whatever a campaign rule says about leaving pacing to the writer. A brief gives what a person does, says, shows or notices. What it adds up to is the player\'s to work out: when the player is searching, questioning or working something out, hand over what is there to be found a piece at a time, and let nobody put the pieces together or name the answer unless the player asks that person what they make of it. A campaign rule that asks for a reveal is met by something found or shown, not by a person explaining it. A person tells what they know when asked, or when they have their own reason to say it now, and then that part only. NEVER restate what the player just wrote; the writer already has the player\'s line.'`

### 4.3 Positive `explicit` Craft Rules (`src/store/roleplay-rules.json`) & Schema Step 34 (`src/store/SchemaUpgrades.mjs`)

1. **Append two enabled `explicit` rules to `src/store/roleplay-rules.json` (after `X1` at position 57):**
   - `X2` (position 58):
     ```json
     { "id": "X2", "title": "Stay in the moment", "stages": ["narrator", "character"], "style": "explicit", "enabled": true, "text": "Let active intimate beats unfold across multiple turns with concrete physical sensation, rhythm, and responsiveness—escalate one notch at a time instead of rushing straight to completion or back to errands." }
     ```
   - `X3` (position 59):
     ```json
     { "id": "X3", "title": "Playful, distinct voices", "stages": ["narrator", "character"], "style": "explicit", "enabled": true, "text": "Keep characters vocal, expressive, and genuinely engaged in their own distinct voices—let them tease, react, and show real enjoyment that fits the character and world rather than turning detached or generic." }
     ```
   - Both pass all `ForbiddenStylePatterns` (`slow the pace`, `hold back`, `guard their words`, `keep replies short`, `keep descriptions brief`).

2. **Schema Step 34 (`src/store/SchemaUpgrades.mjs`, `SchemaUpgrades.Latest = 34`):**
   - Guard `if (SchemaUpgrades.hasTable(db, settings.CampaignsTable) && SchemaUpgrades.hasTable(db, settings.CampaignRulesTable))`:
   - Load `const v34Rules = new RuleDefaults().list().filter((rule) => settings.V34AddedRuleIds.includes(rule.ruleId));` where `V34AddedRuleIds: Object.freeze(['X2', 'X3'])`.
   - For each campaign row in `SELECT id FROM campaigns`:
     - Query existing `rule_id` rows (`SELECT rule_id FROM campaign_rules WHERE campaign_id = ?`). If `existingRuleIds.size === 0`, skip (matches Step 17's behavior on bare test DBs).
     - Query `SELECT COALESCE(MAX(position), 0) AS max_position FROM campaign_rules WHERE campaign_id = ?` and initialize `let nextPosition = Number(maxRow.max_position);`.
     - For each rule in `v34Rules`:
       - If `existingRuleIds.has(rule.ruleId)`, continue.
       - `nextPosition += 1;` (places `X2` at 58 and `X3` at 59 on standard 57-rule campaigns, and safely after custom rules on customized campaigns without position collision).
       - Run `INSERT OR IGNORE INTO campaign_rules (id, campaign_id, rule_id, title, stages_json, style, text, enabled, text_customized, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` with `randomUUID()`, `CampaignProtocolCopy.flagFrom(rule.enabled)`, `CampaignProtocolCopy.Settings.DisabledFlag`, `nextPosition`, and `now`.
   - Fully idempotent on re-run.

### 4.4 `ToneBlock`, Positive Stock `ContentGuidance`, and Scoped `[Stage note]` Mirror

1. **`ToneBlock.mjs` (`src/engine/ToneBlock.mjs`):**
   - Update `FixedLine` (`:8`):
     `"The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed, lively, or playful where it is casual)."`
   - Add `'contentGuidanceLine'` to `AllowedKeys`:
     `Object.freeze(['styleNotes', 'worldDirection', 'styleText', 'contentGuidanceLine', 'styleRuleLines'])`.
   - Add `ContentGuidance: 'Content guidance'` to `Label`.
   - In `ToneBlock.lines(input)`: validate `contentGuidanceLine` when `contentGuidanceLine !== undefined` (`ArgumentCheck.requireString(contentGuidanceLine, settings.Field.ContentGuidanceLine)`), and pass `[settings.Label.ContentGuidance, contentGuidanceLine]` into `CampaignLines.labeled([...])` right after `[settings.Label.SceneStyle, styleText]`. When `contentGuidanceLine` is omitted or blank, `CampaignLines.labeled` omits it cleanly.

2. **`ContentGuidance.mjs` (`src/engine/ContentGuidance.mjs`):**
   - Import `SceneStyle` from `'../store/enums/SceneStyle.mjs'`.
   - Rewrite stock `ProseCeilingRules[ContentCeiling.ExplicitNsfw]` (`:22-23`) into positive-only language (keeping the consenting-adults anchor, dropping the minors/children warning trigger and the quoted banned euphemisms):
     `'Content ceiling (Explicit / NSFW, active): Write vivid, candid, uninhibited adult erotica among consenting adult characters. Name sexual anatomy, arousal, bodily fluids, touch, rhythm, sound, and physical reactions directly in concrete sensory detail with playful warmth and character-specific voice. Active characters and NPCs openly initiate, tease, and escalate on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.'`
   - Rewrite stock `DirectorCeilingRules[ContentCeiling.ExplicitNsfw]` (`:35-36`) into positive-only language with the multi-turn intimate `wants` pacing cue:
     `'Content ceiling (Explicit / NSFW, active): Stage all sexual action and adult background life strictly among consenting adult characters. Actively select <style>explicit</style> by default whenever sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name concrete sexual acts, positions, physical reactions, and candid adult background vignettes plainly inside <narrator>, <direction>, and <situation>. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.'`
   - Add the same intimate-flow sentence to `DirectorCeilingRules[ContentCeiling.ExplicitOpen]` (`:33-34`):
     `'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.'`
   - Add `AllowedStageOptionKeys: Object.freeze(['sceneStyle', 'nonExplicitRetry', 'customText'])` and `EmptyText: ''` to `ContentGuidance.Settings`.
   - Add `static stageGuidanceLine(contentCeiling, options = {})` (NOT destructured in the parameter list so raw `options` is validated!):
     - Resolves `resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling)`.
     - Calls `ContentGuidance.#readOptions(options, settings.AllowedStageOptionKeys)` (validates plain object, rejects unknown string/symbol keys via `ArgumentCheck.requirePlainOptions`, validates `nonExplicitRetry` boolean and `customText` nullable string).
     - Reads `const sceneStyle = options.sceneStyle === undefined ? SceneStyle.None : options.sceneStyle;` and validates `SceneStyle.label(sceneStyle)` (`RangeError` on invalid value).
     - Returns `settings.EmptyText` unless `!nonExplicitRetry && sceneStyle === SceneStyle.Explicit && ContentCeiling.allowsExplicit(resolvedCeiling)`.
     - Otherwise returns `customText !== null ? customText : settings.ProseCeilingRules[resolvedCeiling]`.

3. **`Narrator.mjs`, `CharacterBrain.mjs`, and `TurnEngine.mjs` (`sceneStyle` plumbing):**
   - `Narrator.buildMessages` & `Narrator.narrate`: accept optional `sceneStyle = SceneStyle.None` (import `SceneStyle`); validate `SceneStyle.label(sceneStyle)`; compute `contentGuidanceLine = ContentGuidance.stageGuidanceLine(campaign.contentCeiling, { sceneStyle, nonExplicitRetry, customText: campaign.proseContentGuidance ?? null })` and pass `contentGuidanceLine` into `ToneBlock.lines(...)`; forward `sceneStyle` from `narrate` to `buildMessages`.
   - `CharacterBrain.buildMessages` & `CharacterBrain.reply`: accept optional `sceneStyle = SceneStyle.None` (import `SceneStyle`); validate `SceneStyle.label(sceneStyle)`; compute `contentGuidanceLine = ContentGuidance.stageGuidanceLine(campaign.contentCeiling, { sceneStyle, nonExplicitRetry, customText: campaign.proseContentGuidance ?? null })` and pass `contentGuidanceLine` into `ToneBlock.lines(...)`; forward `sceneStyle` from `reply` to `buildMessages`.
   - `TurnEngine.#resolveAttemptStyle` (`TurnEngine.mjs:4017-4039`):
     - Broaden the non-explicit retry guard from `contentCeiling === ContentCeiling.ExplicitNsfw` to `ContentCeiling.allowsExplicit(contentCeiling)` so `nonExplicitRetry: true` under `Explicit`, `ExplicitOpen`, OR `ExplicitNsfw` flips `sceneStyle` to `SceneStyle.Emotional` (switching `styleText` and `styleRuleLines` away from `explicit` / `X1`–`X3` as well as omitting `Content guidance:` from `[Stage note]`):
       ```js
       if (
         nonExplicitRetry &&
         ContentCeiling.allowsExplicit(contentCeiling) &&
         effectiveStyle === SceneStyle.Explicit
       ) {
         return Object.freeze({
           sceneStyle: SceneStyle.Emotional,
           styleText: campaign.sceneStyles[SceneStyle.Emotional] ?? SceneStyle.Defaults[SceneStyle.Emotional],
           styleRuleLines: RuleLines.style(campaign.rules, stage, SceneStyle.Emotional),
         });
       }
       return Object.freeze({ sceneStyle: effectiveStyle, styleText, styleRuleLines });
       ```
   - Forward `sceneStyle: attemptStyle.sceneStyle` at all 6 Narrator / CharacterBrain payload/call sites in `TurnEngine.mjs`:
     1. Solo `buildSoloNarratorMessages` (`:4205`)
     2. Solo returned payload (`:4307`)
     3. Ensemble `buildMessages` (`:4435`)
     4. Ensemble returned payload (`:4488`)
     5. CharacterBrain `buildMessages` (`:4951`)
     6. CharacterBrain `reply` (`:5035`)
   - Beat-regenerate (`:1338`, `:1491`), continue, and flashback all route through `#prepareNarratorRunnerContext` and `#runCharacterBrain`, inheriting `sceneStyle: attemptStyle.sceneStyle` automatically.

---

## 5. Verification Plan

1. **Unit & contract tests (including exact existing pins to update):**
   - `tests/rule-defaults.test.mjs`: update `ExpectedIds` / `ActiveIds` with `X2`, `X3`; verify `X2`/`X3` text, `stages`, `style: 'explicit'`, `enabled: true`, positions 58/59, and `ForbiddenStylePatterns` compliance.
   - `tests/refusal-routing.test.mjs`: verify updated stock `ExplicitNsfw` / `ExplicitOpen` wording (positive-only, no minors trigger phrase, no quoted euphemism list), verify `ContentGuidance.stageGuidanceLine` returns active/custom guidance ONLY when `sceneStyle === 'explicit' && !nonExplicitRetry && ContentCeiling.allowsExplicit(ceiling)`, returns `''` on every non-explicit style, on `fade_to_black`/`sensual`, and on `nonExplicitRetry: true`, and throws `TypeError`/`RangeError` on non-plain options, unknown string/symbol keys, or invalid `sceneStyle`.
   - `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`:
     - Update existing pinned default-`Detailed` `Turn size — beat:` assertions (`tests/engine.test.mjs:9253, 20169, 20171, 20217, 20234, 20266, 20285-20287, 20911-20913, 23841-23842, 28724`, `tests/solo-engine.test.mjs:4825-4827`) and direct `narratorSizeLine`/`characterSizeLine` option fixtures (`tests/engine.test.mjs:20619-20623`).
     - Update pinned `Director.TurnSizeRuleBody`/`BriefRule` (`tests/engine.test.mjs:782-783`), `ToneBlock.FixedLine` (`tests/engine.test.mjs:12462`), and `ExplicitNsfw` prose/director markers (`tests/engine.test.mjs:36844-36851`, `tests/solo-engine.test.mjs:8917-8924`).
     - Add new coverage for:
       - `ProseGuidance` beat spans across all 4 `ReplyLength` tiers (`Compact`, `Standard`, `Detailed`, `Novelistic`), `hasCastResponders` (`true`/`false`), and `speakerCount` (`1`, `2`, `3+`), unknown symbol keys on `narratorSizeLine`/`characterSizeLine`, blank `beatSpan` `RangeError`, while `answer` stays tight and unchanged.
       - `ToneBlock.lines` updated `FixedLine`, `Content guidance:` placement when non-empty (including standalone non-empty `contentGuidanceLine`), omission when empty, and `TypeError` on unknown keys / non-string `contentGuidanceLine`.
       - `Narrator` and `CharacterBrain` `[Stage note]` including `Content guidance:` on `sceneStyle: 'explicit'` (stock and custom override), omitting it on non-explicit styles (`none`, `travel`, `banter`, `emotional`, etc.), omitting it on `fade_to_black`/`sensual`, throwing `RangeError` on invalid `sceneStyle`, and omitting `Content guidance:` + flipping `styleText`/`styleRuleLines` away from `explicit` on `nonExplicitRetry: true` across `Explicit`, `ExplicitOpen`, and `ExplicitNsfw` through `TurnEngine`.
       - `Director` `TurnSizeRuleBody` broadened `scene` criteria, `TurnSizeRuleEnsembleSharing` unchanged, and `BriefRule` multi-turn `scene` flow + anti-slop guard.
   - `tests/store.test.mjs` (including `NewerVersionPattern` at `:14761`) + all 10 other Schema-version-pinned test files (`stage5-hooks-lorebook-core`, `scene-images-store`, `flashback-store`, `world-state-store`, `library-store`, `relational-knowledge`, `builder-drafts-store`, `solo-store`, `story-drive-stage4-core`, `relationship-tree-store`): bump pinned `33` -> `34` and add dedicated Step 34 migration tests (v33 DB upgrades to v34, seeds `X2`/`X3` onto existing campaigns at positions 58/59, appends after custom rules without collision, leaves bare 0-rule campaigns untouched, and is idempotent on re-run).
2. **Live playtest verification (post-commit):**
   - Regenerate `#147` / `#149` (or play 3–4 turns in a fresh scene) in *Freeuse World V2* and compare turn sizes (`scene` vs `beat`), output token counts, and prose flow/playfulness in `local/reply-logs/freeuse-world-v2-d47a3582.jsonl`.

---

## 6. Builder-Check Resolutions (Draft 1 -> Draft 2)

Reviewed by a fresh read-only builder subagent against HEAD `ca18f7e` (2026-12-29); all findings verified against source and folded in:
- **Blocker 1:** Broadened `TurnEngine.#resolveAttemptStyle` (`:4017-4039`) from `contentCeiling === ExplicitNsfw` to `ContentCeiling.allowsExplicit(contentCeiling)` so `nonExplicitRetry: true` under `Explicit` / `ExplicitOpen` also flips `sceneStyle` to `Emotional` and strips explicit `styleText` and `X1`–`X3` rules.
- **Blocker 2:** Changed `ContentGuidance.stageGuidanceLine(contentCeiling, options = {})` to avoid parameter destructuring so `ContentGuidance.#readOptions(options, settings.AllowedStageOptionKeys)` validates raw `options` (plain object + unknown string/symbol keys).
- **Medium 3:** Aligned Failure Conditions with §4.4 (`ProseGuidance`/`ToneBlock`/`ContentGuidance` reject unknown string/symbol keys; `Narrator`/`CharacterBrain` validate `SceneStyle.label(sceneStyle)`).
- **Medium 4:** Preserved `ProseGuidance.#requirePlainObject` at 2 callers (`resolve` + `#requireSizeOptions`), switched `#requireSizeOptions` to `Reflect.ownKeys(options)`, and pinned `ArgumentCheck.requireNonEmptyString` for `beatSpan`.
- **Medium 5:** Documented all exact existing test pins affected by `ReplyLength.Default === 'detailed'`, `ContentGuidance` marker changes, `Director`/`ToneBlock` text pins, and `tests/store.test.mjs:14761`.
- **Lows 6–8:** Corrected all line-number citations to HEAD `ca18f7e`, locked the single Step 34 `nextPosition` arithmetic (`Number(maxRow.max_position)` + 1 per inserted rule), and added `ToneBlock.lines` standalone `contentGuidanceLine` test coverage.
