# Player-Stated Non-Observation & Epistemic Boundary Hardening — Implementation Plan

Date: 2026-12-16
Design Spec: [2026-12-16-player-non-observation-epistemic-boundary-design.md](../specs/2026-12-16-player-non-observation-epistemic-boundary-design.md)
Scope: `universe/worlds` (RP Tuning Ledger `#28`)

Single focused task (one commit), following AGENTS.md: code first, break-it tests, `code-law-audit` 0 hits, adversarial review, ledger sync.

---

## Task 1 — Enforce Player-Stated Non-Observation & Epistemic Boundaries Across `Director`, `Narrator`, and `CharacterBrain`

### Files
- `universe/worlds/src/engine/Director.mjs`
- `universe/worlds/src/engine/Narrator.mjs`
- `universe/worlds/src/engine/CharacterBrain.mjs`
- `universe/worlds/tests/engine.test.mjs`
- `universe/worlds/tests/rp22-hygiene.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`

### Exact Changes
1. **`src/engine/Director.mjs`:**
   - Update index `5` (`<fact>`) of `Director.Settings.ClockFormatLines` (`Director.mjs:174`):
     - `'<fact key="{short-key}">{short public scene fact visible to all cast—never private thoughts, <secret_premise>, or details the player marked unnoticed by bystanders; optional carry="yes" on scene change}</fact>'`
   - Update `Director.Settings.EpistemicRule` (`Director.mjs:284`):
     - `'Information boundary (no mind-reading or bystander omniscience): Treat shared world narration, established routines, and visible actions inside *asterisks* as true canon that relevant NPCs know or see. However, NPCs and cast members NEVER hear or read unspoken inner thoughts, silent memories ("I recall...", "I think to myself..."), or secrets framed as unshared unless spoken aloud or revealed in play (unless telepathy is canon). When the player\'s narration states that bystanders or cast members do not notice, recognize, or realize something (such as a subtle slip, hidden flaw, or private observation), honor that blind spot strictly: NEVER upgrade it into a "visibly..." tell or put it into <fact> (which is public canon injected into every cast member), <situation>, <narrator>, or any <direction> as something an NPC noticed, suspects, or weighs.'`
   - Keep `EpistemicWrongExample`, `EpistemicRightExample`, `EnsembleEpistemicWrongExample`, and `EnsembleEpistemicRightExample` untouched; add 4 frozen constants immediately after `EnsembleEpistemicRightExample` (`Director.mjs:288`):
     - `BlindSpotWrongExample: 'WRONG <fact> / <narrator>: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or have the guard remark on the misfire.'`
     - `BlindSpotRightExample: 'RIGHT <fact> / <narrator>: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the guard to react only to what the player said or visibly showed.'`
     - `EnsembleBlindSpotWrongExample: 'WRONG <fact> / <direction to="scout" reacting="player">: The player writes that their ward slipped slightly and only they noticed, so you emit <fact>the mage\'s ward visibly faltered</fact> or direct the scout to weigh the flawed spell.'`
     - `EnsembleBlindSpotRightExample: 'RIGHT <fact> / <direction to="scout" reacting="player">: Keep <fact> strictly to what bystanders actually saw (the ward snapped up in time), and direct the scout to react only to the player\'s spoken words and visible stance.'`
   - In **Solo** `systemPrompt` (`Director.mjs:1028`), insert `settings.BlindSpotWrongExample` and `settings.BlindSpotRightExample` immediately after `settings.EpistemicRightExample`.
   - In **Ensemble** `buildEnsemblePrompt` (`Director.mjs:1266`), insert `settings.EnsembleBlindSpotWrongExample` and `settings.EnsembleBlindSpotRightExample` immediately after `settings.EnsembleEpistemicRightExample`.

2. **`src/engine/Narrator.mjs`:**
   - Add `StageEpistemicCue` to `Narrator.Settings` immediately after `StageCastPrefix` (`Narrator.mjs:79`):
     - `StageEpistemicCue: 'Epistemic boundary: Honor every player-stated blind spot, private thought, and unnoticed detail in this turn—never dramatize an unnoticed detail into an observable tell or let any NPC react to it.'`
   - Update `Narrator.Settings.EnsembleSecretRule` (`Narrator.mjs:81`):
     - `'Secret boundaries: Treat <secret_premise> as GM-only knowledge—your narration is the shared sensory transcript read by every cast member, so NEVER reveal <secret_premise> or expose player-private observations as visible tells in prose, and walk-ons and non-cast NPCs NEVER know, suspect, or reference anything in <secret_premise> unless explicitly revealed in play.'`
   - Update `Narrator.Settings.EpistemicRule` (`Narrator.mjs:83`):
     - `'Information boundary: Treat shared world narration, established routines, and visible actions inside *asterisks* as canon relevant NPCs know or see; however, NPCs and walk-ons NEVER hear or read unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player\'s narration states a detail is subtle, internal, or unnoticed by bystanders, NEVER amplify or dramatize it into loud observable tells (stumbles, sparks, obvious glitches, audible misfires) that expose it to others in the scene.'`
   - In `Narrator.buildMessages` (`Narrator.mjs:410`, immediately after the `StageCastPrefix` check and before the `continueScene` / `Yes, and:` push):
     - `stageLines.push(settings.StageEpistemicCue);`

3. **`src/engine/CharacterBrain.mjs`:**
   - Add `StageEpistemicCue` to `CharacterBrain.Settings` immediately after `IntentPrefix` (`CharacterBrain.mjs:104`):
     - `StageEpistemicCue: 'Epistemic boundary: Honor every player-stated blind spot, private thought, or unnoticed detail in this turn—stay completely oblivious to anything the player marked as unseen or unshared in both <thoughts> and <reply>.'`
   - Update the `Information boundary` entry in `rulesLines` (`CharacterBrain.mjs:383`):
     - `` `Information boundary: Treat shared world narration, routines, and visible actions in the transcript as canon; however, ${characterName} NEVER hears or reads unspoken inner thoughts, silent memories, or secrets framed as unshared unless spoken aloud or revealed in play. When the player's narration explicitly states that bystanders or ${characterName} do not notice, recognize, or realize something, ${characterName} MUST stay completely oblivious to it in both <thoughts> and <reply>—even though it appears in the transcript.` ``
   - In `CharacterBrain.buildMessages` (`CharacterBrain.mjs:444`, immediately before `stageLines.push(\`Yes, and: ...\`)`):
     - `stageLines.push(settings.StageEpistemicCue);`

4. **`tests/engine.test.mjs`:**
   - Update `stage note ends with the positive cue and carries no boundary text` (`engine.test.mjs:19829-19845`):
     - Update the three expected strings (`soloWithDirection`, `soloBlankDirection`, `ensembleWithDirection`) to include `Narrator.Settings.StageEpistemicCue` immediately before `suite.SoloCueFrost` / `suite.EnsembleCueFrost` (using `Narrator.Settings.LineSeparator`), keeping the `BoundaryPrefix` absence check intact.
   - Update `ISOLATION_SUITE` (`engine.test.mjs:20156`) to add `ThreeCount: 3`, and update `validates, deduplicates, orders, and omits stageCastNames...` (`engine.test.mjs:20314-20316`) to assert:
     - `stageNoteLines[intentIndex + suite.OneCount] === suite.ExpectedStageCastLine`
     - `stageNoteLines[intentIndex + suite.TwoCount] === Narrator.Settings.StageEpistemicCue`
     - `stageNoteLines[intentIndex + suite.ThreeCount] === stageCueMode.expectedCue`

5. **`tests/rp22-hygiene.test.mjs`:**
   - Add a dedicated `describe('RP #28 player-stated non-observation & epistemic boundary rules', ...)` block with a frozen `EpistemicBlindSpotSuite` fixture (zero magic strings/numbers, zero unused keys, zero single-letter or `_` identifiers):
     - Assert `Director.Settings.BlindSpotWrongExample`, `BlindSpotRightExample`, `EnsembleBlindSpotWrongExample`, `EnsembleBlindSpotRightExample`, `Narrator.Settings.StageEpistemicCue`, and `CharacterBrain.Settings.StageEpistemicCue` are frozen non-empty strings, `Director.Settings.ClockFormatLines` includes the public/cast-visible `<fact>` warning, and none of the new/edited constants (excluding the untouched pre-existing `EpistemicWrongExample`/`RightExample`) contain banned campaign names (`Frost`, `Taryn`, `Morwen`, `Sylphira`, `Lysandra`, `Silver-Skin`, `Bob`, `Vess`, `Seraphina`).
     - Assert Solo Director system prompt includes `Director.Settings.EpistemicRule`, `BlindSpotWrongExample`, `BlindSpotRightExample` (placed right after `EpistemicRightExample`), excludes `EnsembleBlindSpotWrongExample` / `EnsembleBlindSpotRightExample`, and preserves `9. Player agency:` across normal, `continueScene: true, includePlayer: true`, and refusal retry (`refusalPolicy: RefusalPolicy.NonExplicitOnly`).
     - Assert Ensemble Director system prompt includes `Director.Settings.EpistemicRule`, `EnsembleBlindSpotWrongExample`, `EnsembleBlindSpotRightExample` (placed right after `EnsembleEpistemicRightExample`), excludes `BlindSpotWrongExample` / `BlindSpotRightExample`, and preserves `12. Player agency:` across normal, `continueScene: true, includePlayer: true`, and refusal retry (`refusalPolicy: RefusalPolicy.NonExplicitOnly`).
     - Assert Solo and Ensemble Narrator prompts include updated `EpistemicRule` (before `PhysicalStateAndPropRule`) and `EnsembleSecretRule` (for Ensemble), and emit `Narrator.Settings.StageEpistemicCue` inside `[Stage note]` right before the final `Yes, and:` / `Continue the scene` cue across normal, `continueScene: true`, `continueScene: true, includePlayer: true`, and `nonExplicitRetry: true` modes.
     - Assert `CharacterBrain.buildMessages(...)` includes the updated `Information boundary` rule (with and without `playerName`) and emits `CharacterBrain.Settings.StageEpistemicCue` inside `[Stage note]` right before `Yes, and:` across normal and `continueScene` modes (while preserving `endsWith` on the final `Yes, and:` cue in normal mode).

6. **`docs/RP-TUNING-LEDGER.md`:**
   - Add Row `#28` to Tracked Improvements (`Done (2026-12-16)`) referencing the *Finally Unsealed* Turn `#37` incident, locked operator rulings (Fork 1 Option A, Fork 2 Option B), spec, and plan, plus a brief `## RP #28 Player-Stated Non-Observation & Epistemic Boundary Decisions (2026-12-16)` decision table.

### Verification Commands
1. `node --test /var/www/demo_stuff/universe/worlds/tests/rp22-hygiene.test.mjs /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/solo-engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/private-thoughts.test.mjs /var/www/demo_stuff/universe/worlds/tests/story-drive-stage3-engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/story-drive-stage4-engine.test.mjs`
2. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/engine/Director.mjs /var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs /var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/rp22-hygiene.test.mjs`
