# Canon Defenses & No Auto-Hit Hostile Outcome Rules Design Spec

Date: 2026-12-15
Scope: `universe/worlds` (RP Tuning Ledger `#27`)
Status: Approved (2026-12-15)

## Summary

Addresses a player-agency & game-logic defect observed in *Finally Unsealed* (`6cc6fbfa`, Turn #21, `2026-12-15T13:37:36Z`, regenerated at `13:43:56Z`):

- On Turn #21, `Director` (`deepseek/deepseek-v4.1-flash-1017`) had `<secret_premise>` stating `"instant healing, near-indestructibility, ... Silver-Skin shifting demon-skin armor"` and recent turns stating `"Hardest defense in the demon lands"` and `"basic bolts"`.
- Despite that established canon, `Director` ignored the player's armor and durability to force a dramatic "wound heals" spectacle, emitting a binding `<fact>` (`Vess loosed a second bolt that opened Frost's upper arm — and watched the wound close before the blood finished running`) and `<direction>` (`put a bolt through the pale drapery and the arm beneath it, and then go very still when the wound closes`).
- `Narrator` (`google/gemini-3.8-flash`) obeyed the binding `<fact>` and `<direction>`, punching a mundane crossbow bolt through the player's forearm with zero chance for the player to react.
- Root cause: `Director.mjs`, `Narrator.mjs`, and `CharacterBrain.mjs` forbid speaking/choosing/thinking for the player, and forbid inventing unestablished pre-existing injuries, but none of them states:
  1. hostile actions against the player MUST obey established canon defenses, armor, barriers, durability, and power scale (never letting mundane attacks bypass established defenses for drama), and
  2. whenever no established canon logic settles a harmless defensive result — or whenever an attack would wound, grab, restrain, disarm, or inflict forced damage on the player — never auto-hit or pre-resolve the impact in `<fact>`, `<narrator>`, `<direction>`, or prose unless the player conceded the hit.

---

## Locked Operator Rulings (2026-12-15)

- **Fork 1 — Option A (Canon-defense logic + no pre-resolved wounds/hits on the player):** Obey established canon logic (armor, barriers, near-indestructibility, regenerative/defensive powers, power scale). When established logic clearly determines a harmless or canon-grounded defensive spectacle (such as an ordinary bolt stopping dead or glancing off impervious armor), the scene may show that dramatic defensive effect without inventing wounds or overriding player choices. Whenever no established logic settles the outcome — or whenever an attack would wound, grab, restrain, disarm, or damage the player — do NOT hit the player and do NOT pre-resolve the outcome in `<fact>`, `<narrator>`, `<direction>`, or prose unless the player explicitly conceded the hit; leave the attempt or incoming strike open for the player to react.
- **Fork 2 — Option A (All 3 stages):** Add the rule across `Director.mjs` (both Solo and Ensemble, plus a 1-line Wrong/Right `<direction>` / `<fact>` example), `Narrator.mjs` (both Solo and Ensemble), and `CharacterBrain.mjs`. Zero schema, glossary, or UI changes.

---

## Anti-Goals (A Build That Does Any of These Fails)

- Mutating the exact wording of existing `playerAgencyRule` (`Director.mjs:976-979`), `playerOwnershipRule` (`Narrator.mjs:262-265`), or `boundaryLine` (`CharacterBrain.mjs:372-374`) or shifting Director's numbered-rule indices (`9. Player agency` in Solo, `12. Player agency` in Ensemble), which existing tests pin verbatim.
- Banning canon-grounded harmless defensive contact outright (the operator explicitly wants established defenses—like a basic bolt pinging harmlessly off impervious armor—to be able to land for dramatic effect when canon logic supports it).
- Using *Finally Unsealed* or *Echoes of Eldoria* character/item names (`Frost`, `Bob`, `Vess`, `Silver-Skin`, `Seraphina`) inside the prompt rules or examples.
- Changing `GlossaryMatcher`, `SceneGate`, `SqliteStore`, or UI components.

---

## Component Design

### 1. `src/engine/Director.mjs` (Solo + Ensemble)

1. Add frozen rule and mode-matched Wrong/Right example constants to `Director.Settings` (matching the existing `EpistemicWrongExample` / `EnsembleEpistemicWrongExample` split):
   - `HostileOutcomeRule`:
     `'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, regenerative traits, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may direct that canon-grounded defensive effect without inventing wounds or overriding the player\'s choices. Whenever no established logic settles the outcome—or whenever an attack would wound, grab, restrain, disarm, or inflict forced damage on the player—NEVER pre-resolve the hit or bodily reaction in <fact>, <narrator>, or <direction> unless the player explicitly conceded it; direct the attempt or strike in flight so the player decides how to answer.'`
   - `HostileOutcomeWrongExample` (Solo — uses `<narrator>` / `<fact>`, never `<direction>` which Solo Rule 7 forbids):
     `'WRONG <narrator> / <fact>: The captain puts a crossbow bolt through the player\'s armored arm, opens a bleeding gash, and watches the wound close.'`
   - `HostileOutcomeRightExample` (Solo):
     `'RIGHT <narrator>: The captain looses a bolt at the player\'s chest—stopping harmlessly against established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.'`
   - `EnsembleHostileOutcomeWrongExample` (Ensemble — includes required `to="..." reacting="player"` attributes):
     `'WRONG <direction to="guard" reacting="player"> / <fact>: Put a crossbow bolt through his armored arm, open a bleeding gash, and watch the wound close.'`
   - `EnsembleHostileOutcomeRightExample` (Ensemble):
     `'RIGHT <direction to="guard" reacting="player">: Loose a bolt at his chest—stopping harmlessly against his established impervious armor (only if canon confirms that defense), or pausing with the shot in flight so the player answers.'`
2. Inject immediately after `settings.AntiLoopRule`:
   - **Solo** `systemPrompt` (`Director.mjs:1026`): `settings.HostileOutcomeRule`, `settings.HostileOutcomeWrongExample`, `settings.HostileOutcomeRightExample`.
   - **Ensemble** `buildEnsemblePrompt` (`Director.mjs:1261`): `settings.HostileOutcomeRule`, `settings.EnsembleHostileOutcomeWrongExample`, `settings.EnsembleHostileOutcomeRightExample`.
   - Because they sit in the unnumbered strict-rules block alongside `settings.DoorwaySceneRule` and `settings.AntiLoopRule`, all numbered rules (`9. Player agency` in Solo, `12. Player agency` in Ensemble) keep their exact numbers and text, and Solo never models banned `<direction>` tags.

### 2. `src/engine/Narrator.mjs` (Solo + Ensemble)

1. Add frozen constant to `Narrator.Settings`:
   - `HostileOutcomeRule`:
     `'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—mundane attacks never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as an ordinary bolt stopping dead or glancing off impervious armor), you may narrate that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or an attack would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate the attempt or incoming strike and pause for the player to react.'`
2. Push `settings.HostileOutcomeRule` immediately after `settings.PhysicalStateAndPropRule` in both:
   - **Solo** `rulesLines` (`Narrator.mjs:340`), and
   - **Ensemble** `rulesLines` (`Narrator.mjs:357`).

### 3. `src/engine/CharacterBrain.mjs`

1. Add frozen constant to `CharacterBrain.Settings`:
   - `HostileOutcomeRule`:
     `'Canon defenses & hostile outcomes on the player: Obey established armor, barriers, durability, and power scale from canon and recent turns—never bypass established defenses for drama. When established canon logic clearly determines a harmless defensive result (such as a mundane strike stopping against impervious armor), you may describe that canon-grounded effect without inventing wounds or controlling the player. Otherwise—whenever no established logic settles the outcome, or a move would wound, grab, restrain, disarm, or damage the player—never auto-hit or pre-resolve the impact unless the player conceded it; narrate your attempt or incoming strike and leave the outcome open for the player to react.'`
2. Include `settings.HostileOutcomeRule` immediately after `settings.PhysicalStateAndPropRule` in `rulesLines` (`CharacterBrain.mjs:384`).

---

## Verification & Break-It Tests

Add a dedicated `describe(...)` suite at the bottom of `tests/rp22-hygiene.test.mjs` verifying:
1. `Director.Settings.HostileOutcomeRule`, `HostileOutcomeWrongExample`, `HostileOutcomeRightExample`, `EnsembleHostileOutcomeWrongExample`, and `EnsembleHostileOutcomeRightExample` are frozen strings.
2. Solo Director system prompt includes `HostileOutcomeRule`, `HostileOutcomeWrongExample`, and `HostileOutcomeRightExample` and excludes `EnsembleHostileOutcomeWrongExample` / `EnsembleHostileOutcomeRightExample` (including `continueScene: true, includePlayer: true` and `nonExplicitRetry: true`), without shifting `9. Player agency`.
3. Ensemble Director system prompt includes `HostileOutcomeRule`, `EnsembleHostileOutcomeWrongExample`, and `EnsembleHostileOutcomeRightExample` and excludes `HostileOutcomeWrongExample` / `HostileOutcomeRightExample` (including `continueScene: true, includePlayer: true` and `nonExplicitRetry: true`), without shifting `12. Player agency`.
4. `Narrator.Settings.HostileOutcomeRule` is frozen and present in **both** Solo and Ensemble Narrator system prompts (including `continueScene: true, includePlayer: true` and `nonExplicitRetry: true`).
5. `CharacterBrain.Settings.HostileOutcomeRule` is frozen and present in `CharacterBrain.buildMessages(...)` system prompts (with and without `playerName`).
6. None of the new rule or example strings contain campaign-specific names (`Frost`, `Bob`, `Vess`, `Silver-Skin`, `Seraphina`).
7. Full existing engine regression passes:
   `node --test universe/worlds/tests/engine.test.mjs universe/worlds/tests/solo-engine.test.mjs universe/worlds/tests/rp22-hygiene.test.mjs universe/worlds/tests/private-thoughts.test.mjs`
