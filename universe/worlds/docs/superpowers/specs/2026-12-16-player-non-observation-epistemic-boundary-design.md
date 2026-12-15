# Player-Stated Non-Observation & Epistemic Boundary Hardening Design Spec

Date: 2026-12-16
Scope: `universe/worlds` (RP Tuning Ledger `#28`)
Status: Approved (2026-12-16)

## Summary

Addresses an omnipotence / epistemic-leak cascade observed in *Finally Unsealed* (`6cc6fbfa`, Turn `#37`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl`, lines 51–60):

- The player explicitly fenced a subtle magical flaw as unseen by the party:
  `"The magic is clearly atrophied - the teleportation is skewed, slightly. The foursome behind me don't realize this, naturally, because they don't know any better, but I do. Only I."`
  In Scribe's book, `F105` (`his magical reservoir feels stale and diminished (hidden)`) was also hidden from all four cast members.
- **Stage 1 (`Director`, `deepseek/deepseek-v4.1-flash-1017`, line 51):** Inverted the player's explicit non-observation into a public binding `<fact>` (`Frost's teleport skewed and his magic is visibly atrophied`) and a cast `<direction>` (`weighing Frost's skewed magic`). `TurnEngine` injected that `<fact>` into `Scene facts:` for `Narrator` and all four `CharacterBrain`s directly under `Scene facts are binding; a word's usual picture never beats what was written.`
- **Stage 2 (`Narrator`, `google/gemini-3.8-flash`, line 52):** Obeyed the binding `<fact>` and dramatized `"skewed, slightly"` into a loud, unmissable spectacle in the shared Ensemble transcript (`"a ragged tear in space that dragged half a foot to the left... dry pop of misaligned static... slightly off-balance"`).
- **Stage 3 (`CharacterBrain` x4, `google/gemini-3.8-flash`, lines 53–56):** All four cast members acted on the leaked `<fact>`, Narrator spectacle, and raw player turn text (Taryn diagnosed `"severe thaumaturgic core atrophy"`, Morwen thought `"his magic is limping"`, Sylphira mocked `"If your magic's got a creak in its knee"`, and Lysandra thought `"*Atrophy.*"`).
- **Stage 4 (`Scribe`, line 59):** Filed `FULLER` on `F105` and marked `TOLD F105` to Taryn and Lysandra (`Pedant`, line 58, correctly caught 3 `LEAKS` on `F105`).
- Root cause:
  1. `Director.mjs` (`EpistemicRule` & `ClockFormatLines`) covers unspoken inner thoughts/memories, not **player-stated non-observation / bystander blindness**, and never warns that `<fact>` is **public shared canon injected into every cast member**.
  2. `Narrator.mjs` (`EpistemicRule` & `EnsembleSecretRule`) does not forbid dramatizing subtle or player-marked-unnoticed details into loud observable tells in the shared transcript read by all cast members, and `[Stage note]` carries no recency cue for epistemic blind spots.
  3. `CharacterBrain.mjs` (`Information boundary`) sits high in `system` `<rules>` (thousands of tokens before the raw player turn), does not explicitly bind the character to player-stated non-observation in both `<thoughts>` and `<reply>`, and `[Stage note]` carries no recency cue before the player turn.

---

## Locked Operator Rulings (2026-12-16)

- **Fork 1 — Option A (Prompt hardening across `Director`, `Narrator`, and `CharacterBrain`):** No extra LLM calls, runtime retry loops, schema changes, or DB/UI changes.
- **Fork 2 — Option B (`<rules>` + `Director` `<fact>` format line + Wrong/Right examples + 1-line recency cue in `[Stage note]` for `Narrator` and `CharacterBrain`):** Place the high-recency epistemic boundary cue inside `[Stage note]` right above the generation cue and turn transcript so `gemini-3.8-flash` (and similar models) honor player-stated blind spots even when reading raw player prose directly underneath.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Breaking existing test-pinned substrings in `tests/private-thoughts.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/engine.test.mjs`, or `tests/solo-engine.test.mjs`:
  - `EpistemicRule` in `Director` and `Narrator` MUST preserve `'Information boundary'`, `'*asterisks*'`, and `'NEVER hear or read unspoken inner thoughts'`.
  - `CharacterBrain` `Information boundary` MUST preserve `'Information boundary'`, `'shared world narration, routines, and visible actions in the transcript as canon'`, and `'NEVER hears or reads unspoken inner thoughts'`.
  - Existing `Director.Settings.EpistemicWrongExample`, `EpistemicRightExample`, `EnsembleEpistemicWrongExample`, and `EnsembleEpistemicRightExample` stay intact.
  - Director numbered rule indices (`9. Player agency` in Solo, `12. Player agency` in Ensemble) must not shift.
  - `Narrator.Settings.PhysicalStateAndPropRule` must remain after `Narrator.Settings.EpistemicRule`, and `Narrator.Settings.EnsembleSecretRule` / `SoloSecretRule` must remain immediately before `'6. Output:...'`.
  - `CharacterBrain` `[Stage note]` MUST place `StageEpistemicCue` **before** the `Yes, and:` line so `fullStageBody.endsWith(expectedCueWithPlayer)` (`tests/engine.test.mjs:23235`) stays untouched and green.
- Using *Finally Unsealed* or *Echoes of Eldoria* campaign names (`Frost`, `Taryn`, `Morwen`, `Sylphira`, `Lysandra`, `Silver-Skin`, `Bob`, `Vess`, `Seraphina`) in any new or edited prompt text.
- Changing `TurnEngine.mjs`, `StorySlice.mjs`, `PedantService.mjs`, `ScribeAnalyzer.mjs`, `SqliteStore.mjs`, or any UI component.

---

## Component Design

### 1. `src/engine/Director.mjs` (Solo + Ensemble)

1. Update the `<fact>` entry in `Director.Settings.ClockFormatLines` (line 174):
   - From:
     `'<fact key="{short-key}">{short scene fact; optional carry="yes" on scene change}</fact>'`
   - To:
     `'<fact key="{short-key}">{short public scene fact visible to all cast—never private thoughts, <secret_premise>, or details the player marked unnoticed by bystanders; optional carry="yes" on scene change}</fact>'`
2. Expand `Director.Settings.EpistemicRule` (line 284):
   - `'Information boundary (no mind-reading or bystander omniscience): Treat shared world narration, established routines, and visible actions inside *asterisks* as true canon that relevant NPCs know or see. However, NPCs and cast members NEVER hear or read unspoken inner thoughts, silent memories ("I recall...", "I think to myself..."), or secrets framed as unshared unless spoken aloud or revealed in play (unless telepathy is canon). When the player\'s narration states that bystanders or cast members do not notice, recognize, or realize something (such as a subtle slip, hidden flaw, or private observation), honor that blind spot strictly: NEVER upgrade it into a "visibly..." tell or put it into <fact> (which is public canon injected into every cast member), <situation>, <narrator>, or any <direction> as something an NPC noticed, suspects, or weighs.'`
3. Add four frozen mode-matched Wrong/Right example constants to `Director.Settings` (immediately after `EnsembleEpistemicRightExample`, line 288):
   - `BlindSpotWrongExample` (Solo — uses `<fact>` / `<narrator>`, never `<direction>`):
     `'WRONG <fact> / <narrator>: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or have the guard remark on the misfire.'`
   - `BlindSpotRightExample` (Solo):
     `'RIGHT <fact> / <narrator>: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the guard to react only to what the player said or visibly showed.'`
   - `EnsembleBlindSpotWrongExample` (Ensemble — includes required `to="..." reacting="player"` attributes):
     `'WRONG <fact> / <direction to="scout" reacting="player">: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or direct the scout to weigh the flawed spell.'`
   - `EnsembleBlindSpotRightExample` (Ensemble):
     `'RIGHT <fact> / <direction to="scout" reacting="player">: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the scout to react only to the player\'s spoken words and visible stance.'`
4. Inject into both prompts immediately after the existing epistemic examples:
   - **Solo** (`Director.mjs:1028`): add `settings.BlindSpotWrongExample`, `settings.BlindSpotRightExample` right after `settings.EpistemicRightExample`.
   - **Ensemble** (`Director.mjs:1266`): add `settings.EnsembleBlindSpotWrongExample`, `settings.EnsembleBlindSpotRightExample` right after `settings.EnsembleEpistemicRightExample`.

### 2. `src/engine/Narrator.mjs` (Solo + Ensemble)

1. Tighten `Narrator.Settings.EnsembleSecretRule` (line 81):
   - `'Secret boundaries: Treat <secret_premise> as GM-only knowledge—your narration is the shared sensory transcript read by every cast member, so NEVER reveal <secret_premise> or expose player-private observations as visible tells in prose, and walk-ons and non-cast NPCs NEVER know, suspect, or reference anything in <secret_premise> unless explicitly revealed in play.'`
2. Expand `Narrator.Settings.EpistemicRule` (line 83):
   - `'Information boundary: Treat shared world narration, established routines, and visible actions inside *asterisks* as canon relevant NPCs know or see; however, NPCs and walk-ons NEVER hear or read unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player\'s narration states a detail is subtle, internal, or unnoticed by bystanders, NEVER amplify or dramatize it into loud observable tells (stumbles, sparks, obvious glitches, audible misfires) that expose it to others in the scene.'`
3. Add frozen constant `StageEpistemicCue` to `Narrator.Settings` (near `StageCastPrefix` / `IntentPrefix`):
   - `'Epistemic boundary: Honor every player-stated blind spot, private thought, and unnoticed detail in this turn—never dramatize an unnoticed detail into an observable tell or let any NPC react to it.'`
4. Emit `settings.StageEpistemicCue` inside `[Stage note]` (`Narrator.mjs`, immediately after the `StageCastPrefix` check and before the `continueScene` / `Yes, and:` push) for both Solo and Ensemble turns (including `continueScene: true` and `nonExplicitRetry: true`).

### 3. `src/engine/CharacterBrain.mjs`

1. Add frozen constant `StageEpistemicCue` to `CharacterBrain.Settings` (near `IntentPrefix`):
   - `'Epistemic boundary: Honor every player-stated blind spot, private thought, or unnoticed detail in this turn—stay completely oblivious to anything the player marked as unseen or unshared in both <thoughts> and <reply>.'`
2. Expand the `Information boundary` rule in `rulesLines` (`CharacterBrain.mjs:383`):
   - `` `Information boundary: Treat shared world narration, routines, and visible actions in the transcript as canon; however, ${characterName} NEVER hears or reads unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player's narration explicitly states that bystanders or ${characterName} do not notice, recognize, or realize something, ${characterName} MUST stay completely oblivious to it in both <thoughts> and <reply>—even though it appears in the transcript.` ``
3. Emit `settings.StageEpistemicCue` inside `[Stage note]` (`CharacterBrain.mjs:444`, immediately before `stageLines.push(\`Yes, and: ...\`)`) so:
   - It sits directly between `Intent:` and `Yes, and:`, right above the raw player turn.
   - `fullStageBody.endsWith(expectedCueWithPlayer)` remains true on normal turns and `continueScene` remains the final line on continue turns.

### 4. Documentation & Ledger Sync

- Add Row `#28` to `universe/worlds/docs/RP-TUNING-LEDGER.md` recording the *Finally Unsealed* Turn `#37` failure, operator brainstorm rulings (Fork 1 Option A, Fork 2 Option B), spec/plan paths, and final status upon completion.

- **Test updates required by adding `Narrator.Settings.StageEpistemicCue` to `[Stage note]`:**
  - `tests/engine.test.mjs:19829-19845` (`stage note ends with the positive cue and carries no boundary text`) asserts exact equality on the full `Narrator` `[Stage note]` body for `soloWithDirection`, `soloBlankDirection`, and `ensembleWithDirection`; update those three expected strings to include `Narrator.Settings.StageEpistemicCue` right before the final cue while preserving the `BoundaryPrefix` (`'Player agency:'`) absence check.
  - `tests/engine.test.mjs:20300-20316` (`validates, deduplicates, orders, and omits stageCastNames...`) asserts `stageNoteLines[intentIndex + suite.TwoCount] === stageCueMode.expectedCue`; update it to assert `intentIndex + 1 === suite.ExpectedStageCastLine`, `intentIndex + 2 === Narrator.Settings.StageEpistemicCue`, and `intentIndex + 3 === stageCueMode.expectedCue` (using a named constant on `ISOLATION_SUITE`, zero magic numbers).

---

## Verification & Break-It Tests

Add a dedicated `describe(...)` suite at the bottom of `universe/worlds/tests/rp22-hygiene.test.mjs` verifying:
1. `Director.Settings.BlindSpotWrongExample`, `BlindSpotRightExample`, `EnsembleBlindSpotWrongExample`, `EnsembleBlindSpotRightExample`, `Narrator.Settings.StageEpistemicCue`, and `CharacterBrain.Settings.StageEpistemicCue` are frozen non-empty strings, and `Director.Settings.ClockFormatLines` marks `<fact>` as public/cast-visible and excludes private/unnoticed details.
2. Solo Director system prompt includes `EpistemicRule`, `BlindSpotWrongExample`, and `BlindSpotRightExample`, excludes `EnsembleBlindSpotWrongExample` / `EnsembleBlindSpotRightExample`, preserves `9. Player agency`, and covers `continueScene: true, includePlayer: true` plus refusal retry via `refusalPolicy: RefusalPolicy.NonExplicitOnly` (triggering internal `nonExplicitRetry: true` on the retry attempt).
3. Ensemble Director system prompt includes `EpistemicRule`, `EnsembleBlindSpotWrongExample`, and `EnsembleBlindSpotRightExample`, excludes `BlindSpotWrongExample` / `BlindSpotRightExample`, preserves `12. Player agency`, and covers `continueScene: true, includePlayer: true` plus refusal retry via `refusalPolicy: RefusalPolicy.NonExplicitOnly` (triggering internal `nonExplicitRetry: true` on the retry attempt).
4. Solo and Ensemble Narrator prompts include updated `EpistemicRule` (and `EnsembleSecretRule` for Ensemble) in `system`, and include `Narrator.Settings.StageEpistemicCue` inside `[Stage note]` before the final `Yes, and:` / `Continue the scene` cue across normal, `continueScene: true`, `continueScene: true, includePlayer: true`, and `nonExplicitRetry: true` modes.
5. `CharacterBrain.buildMessages(...)` includes the updated `Information boundary` rule in `system` (with and without `playerName`) and places `CharacterBrain.Settings.StageEpistemicCue` inside `[Stage note]` **before** the `Yes, and:` line (both normal and `continueScene` modes).
6. None of the new or edited constants/strings contain campaign-specific names (`Frost`, `Taryn`, `Morwen`, `Sylphira`, `Lysandra`, `Silver-Skin`, `Bob`, `Vess`, `Seraphina`).
7. Full existing engine regression passes:
   `node --test universe/worlds/tests/engine.test.mjs universe/worlds/tests/solo-engine.test.mjs universe/worlds/tests/rp22-hygiene.test.mjs universe/worlds/tests/private-thoughts.test.mjs universe/worlds/tests/story-drive-stage3-engine.test.mjs universe/worlds/tests/story-drive-stage4-engine.test.mjs`
