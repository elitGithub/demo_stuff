# Canon Defenses & No Auto-Hit Hostile Outcome Rules — Implementation Plan

Date: 2026-12-15
Design Spec: [2026-12-15-canon-defense-no-autohit-design.md](../specs/2026-12-15-canon-defense-no-autohit-design.md)
Scope: `universe/worlds` (RP Tuning Ledger `#27`)

Single focused task (one commit), following AGENTS.md: code first, break-it tests, `code-law-audit` 0 hits, adversarial review, ledger sync.

---

## Task 1 — Add Canon Defenses & No Auto-Hit Rules Across `Director`, `Narrator`, and `CharacterBrain`

### Files
- `universe/worlds/src/engine/Director.mjs`
- `universe/worlds/src/engine/Narrator.mjs`
- `universe/worlds/src/engine/CharacterBrain.mjs`
- `universe/worlds/tests/rp22-hygiene.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`

### Exact Changes
1. **`src/engine/Director.mjs`:**
   - Add to `Director.Settings` (frozen strings right after `AntiLoopRule`):
     - `HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, regenerative traits, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may direct that canon-grounded defensive effect without inventing wounds or overriding the player\'s choices. Whenever no established logic settles the outcome—or whenever an attack would wound, grab, restrain, disarm, or inflict forced damage on the player—NEVER pre-resolve the hit or bodily reaction in <fact>, <narrator>, or <direction> unless the player explicitly conceded it; direct the attempt or strike in flight so the player decides how to answer.'`
     - `HostileOutcomeWrongExample: 'WRONG <narrator> / <fact>: The captain puts a crossbow bolt through the player\'s armored arm, opens a bleeding gash, and watches the wound close.'`
     - `HostileOutcomeRightExample: 'RIGHT <narrator>: The captain looses a bolt at the player\'s chest—stopping harmlessly against established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.'`
     - `EnsembleHostileOutcomeWrongExample: 'WRONG <direction to="guard" reacting="player"> / <fact>: Put a crossbow bolt through his armored arm, open a bleeding gash, and watch the wound close.'`
     - `EnsembleHostileOutcomeRightExample: 'RIGHT <direction to="guard" reacting="player">: Loose a bolt at his chest—stopping harmlessly against his established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.'`
   - In **Solo** `systemPrompt` (`Director.mjs:1026`), insert immediately after `settings.AntiLoopRule`:
     `settings.HostileOutcomeRule`, `settings.HostileOutcomeWrongExample`, `settings.HostileOutcomeRightExample`.
   - In **Ensemble** `buildEnsemblePrompt` (`Director.mjs:1261`), insert immediately after `settings.AntiLoopRule`:
     `settings.HostileOutcomeRule`, `settings.EnsembleHostileOutcomeWrongExample`, `settings.EnsembleHostileOutcomeRightExample`.
2. **`src/engine/Narrator.mjs`:**
   - Add to `Narrator.Settings` (frozen string right after `PhysicalStateAndPropRule`):
     - `HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may narrate that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or an attack would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate the attempt or incoming strike and pause for the player to react.'`
   - Push `settings.HostileOutcomeRule` immediately after `settings.PhysicalStateAndPropRule` in both Solo (`Narrator.mjs:340`) and Ensemble (`Narrator.mjs:357`).
3. **`src/engine/CharacterBrain.mjs`:**
   - Add to `CharacterBrain.Settings` (frozen string right after `PhysicalStateAndPropRule`):
     - `HostileOutcomeRule: 'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as a mundane strike stopping against impervious armor), you may describe that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or a move would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate your attempt or incoming strike and leave the outcome open for the player to react.'`
   - Include `settings.HostileOutcomeRule` immediately after `settings.PhysicalStateAndPropRule` in `rulesLines` (`CharacterBrain.mjs:384`).
4. **`tests/rp22-hygiene.test.mjs`:**
   - Add a dedicated `describe(...)` block using a frozen suite fixture (zero inline magic strings/numbers, zero unused keys):
     - Assert all 5 `Director.Settings` hostile-outcome constants, `Narrator.Settings.HostileOutcomeRule`, and `CharacterBrain.Settings.HostileOutcomeRule` are non-empty frozen strings and contain none of the campaign-specific names (`Frost`, `Bob`, `Vess`, `Silver-Skin`, `Seraphina`).
     - Verify Solo Director system prompt includes `HostileOutcomeRule`, `HostileOutcomeWrongExample`, and `HostileOutcomeRightExample` (and excludes Ensemble examples) across normal, `continueScene: true, includePlayer: true`, and `nonExplicitRetry: true` modes without shifting `9. Player agency:`.
     - Verify Ensemble Director system prompt includes `HostileOutcomeRule`, `EnsembleHostileOutcomeWrongExample`, and `EnsembleHostileOutcomeRightExample` (and excludes Solo examples) across normal, `continueScene: true, includePlayer: true`, and `nonExplicitRetry: true` modes without shifting `12. Player agency:`.
     - Verify Solo and Ensemble Narrator system prompts include `Narrator.Settings.HostileOutcomeRule` across normal, `continueScene: true, includePlayer: true`, and `nonExplicitRetry: true` modes.
     - Verify `CharacterBrain.buildMessages(...)` includes `CharacterBrain.Settings.HostileOutcomeRule` with and without `playerName`.
5. **`docs/RP-TUNING-LEDGER.md`:**
   - Update entry `#27` to `Done (2026-12-15)` referencing the spec and plan, and add a brief `## RP #27 Canon Defenses & No Auto-Hit Decisions (2026-12-15)` decision table.

### Verification Commands
1. `node --test /var/www/demo_stuff/universe/worlds/tests/rp22-hygiene.test.mjs /var/www/demo_stuff/universe/worlds/tests/engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/solo-engine.test.mjs /var/www/demo_stuff/universe/worlds/tests/private-thoughts.test.mjs`
2. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs /var/www/demo_stuff/universe/worlds/src/engine/Director.mjs /var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs /var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs /var/www/demo_stuff/universe/worlds/tests/rp22-hygiene.test.mjs`
