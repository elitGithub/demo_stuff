# Director initiative and in-world momentum: design

Status: Draft 2 (2026-12-26), after fresh builder check (section 8). **Approved by operator 2026-12-26: "Go".** Plan: `docs/superpowers/plans/2026-12-26-director-initiative.md` (awaiting adversarial plan review). No code.

Tracked as `GF-60` in `docs/GAMEPLAY-FINDINGS-LEDGER.md` and `RP #42` ("Director momentum & in-world initiative") in `docs/RP-TUNING-LEDGER.md`. Line references are for the working tree at `af33245`.

## 1. Why

Playtest audit of *Echoes of Eldoria* (`4782dac5`, `#59`–`#115`, read 2026-12-26) and *Finally Unsealed* (`6cc6fbfa`, `#272`–`#284`) showed the system stalling beats into permission-waiting loops and requiring `Continue` or `OOC:` nudges to keep scenes moving:

- From `#89` to `#115` in *Echoes of Eldoria*, it took 14 turns (including 2 empty `Continue` nudges `#96`, `#101` and 4 Muse Discuss calls) to leave one keep and open one chest three miles away.
- The Director itself wrote stalls directly into `<direction>` before any writer ran: `#100` (*"waiting on Frost's word to spur out"*), `#103` (*"waiting for his order to dismount"*), `#107` (*"on his mark"* / *"waiting on his signal"*), `#111` (*"waiting on his order before anyone turns the key"*), `#115` (*"waiting on his word to open it"*).
- *Echoes of Eldoria* had 0 campaign hooks and 1 accepted encounter roll across ~60 turns. Rule 4's ban on `"external interruptions when encounterRoll.triggered is false"` froze active in-scene opposition (the courier stayed mid-cinch across `#105`–`#107`) and 30 `OPEN THREADS` (such as Dorn's relief patrol warned "within the hour" at `#67`).
- `DoorwaySceneRule`'s `"Lead the way"` bridge-beat clause stalled `#98` (`"I'm ready for the saddle"`) in the kitchen and `#100` (`"Lead the way to that sheep-run, Artemis"`) at the postern gate.
- `TurnSizeRuleBody` subordinated `CHARACTER WANTS` (Rule 14) and `D9` (*"it bounds every rule above that asks to build forward or add fresh beats"*).
- World Defaults (`2026-12-24-world-defaults-design.md`) supplies passive street-life texture (and deals nothing in `Empty` scenes like `#101`–`#115`); it does not cure stalled dramatic beats or passive cast.

**Goal.** Give every campaign a live-adjustable 3-tier **Director initiative** knob (`Wait for player` / `Balanced` / `Pull the plot`) so the Director pushes characters to act on their wants, lets active opposition and seeded threads move on schedule, and carries clear departures through—while letting a passive-start protagonist (such as Frost in *Echoes of Eldoria*) be pulled into events early and dialled down as the player gains agency.

**Not goals.** Changing `CharacterBrain` or `Narrator` prose/length rules (`Turn Brief` and `Briefs and cast marks` stay intact); widening `SceneRoster.#isCastArrivalAllowed` to allow unprompted mid-scene absent cast teleports; loosening `SceneGate.Settings.TravelCuePattern`; replacing World GM (`2026-12-23-world-gm-design.md`); adding a new control to the Play screen (`SceneRibbon`, `ComposerBar`, or `InspectorDrawer`).

**It would be a failure if:** the Director started deciding the player's own dialogue/actions/choices (breaching Rule 17) or pre-resolving hostile hits on the player (`HostileOutcomeRule`); `Briefs and cast marks` (`GF-56`/`GF-57`) regressed into cast solving mysteries aloud or bloating replies; `SceneGate` clamped a valid `Balanced`/`Pull the plot` go-signal back into the old room; `Wait for player` lost its deliberate doorway bridge beat; or existing campaigns failed to upgrade cleanly to `Balanced`.

## 2. Operator rulings (2026-12-26)

| Fork | Ruling |
|---|---|
| Fork 1 (Scope) | **Option A:** Director momentum and in-world initiative charter first; keep `CharacterBrain` and `Narrator` prose/size rules intact. |
| Fork 2 (NPC autonomy vs. player agency) | **Option A with a 3-tier per-campaign knob:** `Wait for player` (lowest / C), `Balanced` (middleground / A, default), `Pull the plot` (highest / B), adjustable mid-campaign as the player character gains agency. |
| Fork 3 (Rule 4 split) | **Option A:** Keep unprompted mid-scene absent cast arrivals and out-of-nowhere ambushes gated by `encounterRoll`, while explicitly permitting in-scene opposition, live clocks, and already-seeded `OPEN THREADS` / people already "on their way" / lore-grounded local complications, scaled by the knob. |
| Fork 4 (`DoorwaySceneRule`) | **Option A:** Narrow bridge beats to genuinely tentative remarks or unfinished room business, and scale clear go-signals (`"Lead the way"`, `"I'm ready"`, `"Let's ride"`) with the 3-tier knob. |
| Fork 5 (Scope, default, UI placement) | **Option A:** Both Ensemble and Solo; default `Balanced` for new and existing campaigns; editable in Campaign Settings (`CampaignModal`) and Campaign Builder (`BuilderScenarioSection`) beside `ReplyLength` and `ContentCeiling`; no extra Play screen control. |

**Inherited (not reopened):**
- Rule 17 (`Player agency`): direct only the world, environment, and NPCs; never decide the player character's dialogue, actions, choices, or inner thoughts (except when `Include me` opt-in is active).
- `HostileOutcomeRule` (`RP #27`): obey canon defenses; never auto-hit or pre-resolve unsettled hostile impacts on the player.
- `Turn Brief` and `Briefs and cast marks` (`GF-56`–`GF-58`): `size="answer|beat|scene"`, Ensemble sharing (at most one cast member gets `beat`/`scene`), no restating the player's line, and no solving investigations for the player.
- `SceneRoster.#isCastArrivalAllowed` (`SceneRoster.mjs:417`): absent named cast arrive on scene changes (`sceneChanged`), accepted encounters, player mentions/descriptions, or OOC nudges; never unprompted mid-scene.
- `SceneGate.Settings.TravelCuePattern` (`SceneGate.mjs:28`): stays untouched to preserve `RP #22`'s anti-teleport gate against paired unrequested clock+location jumps (`tests/rp22-hygiene.test.mjs:1026,1203`).

## 3. Data shape and enum

### 3.1 New enum: `src/store/enums/DirectorInitiative.mjs`

Follows `ContentCeiling.mjs` (`TitleCase` cases, `Default`, `AllValues`, `isValid()`, `label()`, `fromName()`):

| Case | Stored value | Label |
|---|---|---|
| `WaitForPlayer` | `'wait_for_player'` | `Wait for player` |
| `Balanced` | `'balanced'` | `Balanced` |
| `PullThePlot` | `'pull_the_plot'` | `Pull the plot` |

- `Default`: `'balanced'` (`DirectorInitiative.Balanced`).

### 3.2 Persistence and schema upgrade (v29 -> v30)

- `src/store/schema.sql` (`campaigns` table, beside `content_ceiling` and `refusal_policy`):
  ```sql
  director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),
  ```
- `src/store/SchemaUpgrades.mjs`:
  - `SchemaUpgrades.Latest = 30`.
  - Step 30, guarded with `SchemaUpgrades.hasTable(db, settings.CampaignsTable) && !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.DirectorInitiativeColumn)` (matching steps 28–29 at `SchemaUpgrades.mjs:2361-2389`): adds `director_initiative` with `NOT NULL DEFAULT 'balanced'` and the `CHECK` constraint. Does not bump `local_change_seq`.
  - Every existing campaign (including *Echoes of Eldoria* and *Finally Unsealed*) starts on `'balanced'` automatically with zero data backfill.
- `src/store/SqliteStore.mjs`:
  - Add `DirectorInitiative: 'directorInitiative'` to `ProseKeys`, `directorInitiative: DirectorInitiative.Default` to `ProseDefaults`, and `DirectorInitiativeInvalid: 'directorInitiative must be a valid DirectorInitiative.'` to `ProseMessages`.
  - Add `'directorInitiative'` to `WizardAllowedKeys`, `WizardCampaignFields`, `updateCampaign`'s `allowedKeys`, `InsertCampaignSql`, `UpdateCampaignSql`, `#validateProseSettings`, and `#mapCampaign` (`directorInitiative: row.director_initiative`).
  - Invalid values throw `RangeError` (HTTP `400` via `Router`), never silently falling back to `'balanced'`, and never bumping `local_change_seq`.

### 3.3 HTTP routes and Builder draft

- `src/http/Router.mjs`: add `SqliteStore.Settings.ProseKeys.DirectorInitiative` to `Router.#Solo.CampaignCreateKeys` (`Router.mjs:309`). `POST /api/campaigns/from-wizard` uses `SqliteStore.Settings.WizardAllowedKeys`, and `PATCH /api/campaigns/:id` delegates key validation to `SqliteStore.updateCampaign`.
- `public/components/BuilderDraftState.mjs`:
  - Add `DirectorInitiative` (`WaitForPlayer`, `Balanced`, `PullThePlot`) and `DirectorInitiativeOptions` (`value`, `label`), plus `#Sets.DirectorInitiative`.
  - Add `directorInitiative: BuilderDraftState.DirectorInitiative.Balanced` to `createEmptyDraft().scenario`, `normalizeDraft()`, and `toWizardPayload()` (`fromLegacyDraft` delegates to `normalizeDraft`).
  - `BuilderDraft.mjs` stores `scenario` as a plain object (`PlainObjectDraftKeys`), so no change to `BuilderDraft.Settings.AllowedDraftKeys` is needed.
- Templates, Zeta importer, `scripts/seed-from-export.mjs`, `CampaignGeneratorService`, and `BuilderDraftState.buildScenarioContext`: unchanged (matches `ContentCeiling` and `RefusalPolicy`—they omit `directorInitiative`, so newly created campaigns take `'balanced'`).
- Campaign reset (`SqliteStore.resetCampaignToTurnOne`): keeps campaign settings including `director_initiative` untouched.

### 3.4 UI screens

- `public/components/CampaignModal.mjs`:
  - Append the **Director initiative** `<select>` and hint line inside `proseRow` (`.campaign-field-pair`, `CampaignModal.mjs:995-1080`, making an even 6-field grid—3x2 on desktop, stacked on phone—and preserving the DOM-order assertion in `tests/ui.test.mjs:25550-25553`).
  - Hint line: *"How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead."*
  - Populate from `campaign.directorInitiative` in edit mode (default `'balanced'`) and include `directorInitiative` in both create and edit payloads.
- `public/components/BuilderScenarioSection.mjs`:
  - Add the matching **Director initiative** `<select>` and hint line beside `Content ceiling` / `Refusal policy` in the Scenario section (`.builder-grid-2`), bound to `draft.scenario.directorInitiative`.
- No Play screen controls (`SceneRibbon`, `ComposerBar`, `InspectorDrawer`) are added (Fork 5). Both modals remain phone-first, with Save rightmost and no inline styles.

## 4. Director prompt architecture and exact texts

### 4.1 New pure helper: `src/engine/DirectorInitiativeGuidance.mjs`

Mirrors `ContentGuidance.mjs` (one declaration per file), with strict prototype and allowed-key checks on `options` (rejects non-plain objects and unknown option keys with `TypeError`; throws `RangeError` on invalid `directorInitiative`; defaults `null`/`undefined` to `DirectorInitiative.Default`).

Exposes:
- `DirectorInitiativeGuidance.directorLines(directorInitiative, { isSolo = false } = {})` -> returns a frozen array of prompt lines for the selected tier.
- Placed in `Director.mjs` immediately after `DoorwaySceneRule` and before `AntiLoopRule` in both Solo and Ensemble system prompts (preserving `tests/rp22-hygiene.test.mjs:467-471`'s `hooksIndex < doorwayIndex < antiLoopIndex` ordering).

### 4.2 SceneGate compatibility on dialogue go-signals

`SceneGate` (`src/engine/SceneGate.mjs:313-360`) and `TurnEngine` (`src/engine/TurnEngine.mjs:3510-3526`) trigger `isPairedUnrequestedRelocation` (replan + hard clamp back to the prior room) **only** when `clockWasRejected` is true alongside `<scene changed="yes">` and the player text does not match `TravelCuePattern`. Keeping the same day and time-of-day on `<scene changed="yes">` (letting `<duration>` accumulate minutes), or pairing a 1-step travel shift with `<time cause="story">{travel reason}</time>`, passes `SceneGate` cleanly without triggering `clockWasRejected`.

`DoorwaySceneRule` (T5) therefore instructs the Director explicitly: on a dialogue go-signal or companion-pulled scene transition without an explicit player time-skip cue, either keep the same day/time-of-day in `<scene changed="yes">` or emit `<time cause="story">{travel reason}</time>` for at most one time-of-day step—never `<time cause="player">` or an untagged `<scene>` clock jump.

### 4.3 Exact prompt texts

#### T1. `Director.Settings.TurnSizeRuleBody` (`Director.mjs:220`)

Replaces only the penultimate sentence so `TurnSize` governs prose/staging size rather than suppressing forward momentum.

> `answer = only the direct answer or reaction to what the player just did. beat = that answer or reaction plus the world moving once (one stroke of the place, or one other person doing something); this is the ordinary turn. scene = a full passage (the place in detail, an exchange played out), for when the player arrives somewhere, a scene opens or changes, time passes, something breaks out, or the player looks around or asks an open question about the place. Never pick smaller than the moment: someone walking into a place gets the place. The size is yours to set each turn: it bounds how much prose and staging a reply holds, and it outranks any campaign rule that leaves reply length or pacing to the writer. A short reply can still move the scene forward with a decisive NPC action, consequence, or shift.`

#### T2. `Director.Settings.BriefRule` (`Director.mjs:221`)

Clarifies only the opening sentence's stop clause so "where the reply stops" lands *after* the character's move instead of halting mid-action to ask `"Say the word"`. Every subsequent sentence of `Briefs and cast marks` (B1) stays word for word.

Opening sentence:
> `Brief: the text inside <narrator> and <direction> says, in one or two sentences, the one thing each person it covers does or says next, what in the place moves this turn if anything, and where the reply stops—after the character's move or world event lands, leaving a live outcome for the player to react to (a shift, a silence, a discovery, or something already in motion; never a character pausing mid-action to ask permission for something they would do on their own under your Director initiative setting).`

#### T3. Ensemble Rule 4 (`Director.mjs:1379`) and Solo Rule 2 (`Director.mjs:1126`)

Splits unprompted absent cast / out-of-nowhere ambushes from in-scene opposition, live clocks, and already-seeded consequences. Solo omits `OPEN THREADS` (Solo runs no Scribe and has no `OPEN THREADS:` section).

- **Ensemble Rule 4** (replaces final sentence):
  > `Otherwise, NEVER invent unprompted absent named cast arrivals or out-of-nowhere ambushes when encounterRoll.triggered is false and neither CURRENT TURN INPUT nor oocNudge explicitly brings them in or describes them (Described cast rule). This does NOT freeze the scene: opposition already in the scene, ticking clocks, and people or consequences already on their way in OPEN THREADS or RECENT TURNS still advance on their own schedule as your Director initiative setting directs.`
- **Solo Rule 2** (replaces `"Otherwise, do not invent unprompted external arrivals."`):
  > `Otherwise, do not invent out-of-nowhere external arrivals; active NPCs already in the scene, ticking clocks, and people or consequences already on their way in RECENT TURNS or active hooks still advance on their own schedule as your Director initiative setting directs.`

#### T4. `Director.Settings.SceneWantRules[0]` (`Director.mjs:310`, Ensemble only)

Removes `"Do not use one every turn"` so `CHARACTER WANTS` follows the initiative tier instead of fighting it, while keeping anti-repetition.

> `CHARACTER WANTS lists what characters in the scene privately want. Move the scene with them according to your Director initiative setting: direct a want's owner to act on it, or direct another character in the scene to notice it and bring it up or call it out. Vary which want drives a beat rather than repeating the same one turn after turn.`

#### T5. `Director.Settings.DoorwaySceneRule` (`Director.mjs:224`)

Removes the hardcoded `"Lead the way"` bridge-beat ban from the universal rule so each initiative tier sets its own transition rule without contradiction, and states the `SceneGate` clock rule cleanly.

> `Scene transitions & bridge beats (Doorway rule): Transition cleanly to a new location or time when the player explicitly moves, travels, sleeps, writes @: narration, sets a *[Day/Time]* header, or gives an OOC nudge. When the player stays in place (such as sitting back or drinking), stay in the current location and time; never invent an overnight jump or relocate the player past an explicit refusal. Follow your Director initiative setting below for dialogue-only departure cues (such as "Lead the way" or "Let's go"); when transitioning on a dialogue cue or companion-led move without an explicit player time-skip, keep the same day and time of day in <scene changed="yes"> (letting <duration> advance minutes) or emit <time cause="story">{travel reason}</time> for at most one time-of-day step—never <time cause="player"> or an untagged clock jump.`

#### T6. `DirectorInitiativeGuidance` per-tier texts (`src/engine/DirectorInitiativeGuidance.mjs`)

- **`wait_for_player` (`Wait for player`):**
  - Ensemble:
    > `Director initiative (Wait for player): Present cast and walk-ons may handle routine personal or logistical actions without asking permission, but defer to the player before acting on shared plot objects, tactical moves, or major scene shifts. In-scene actors react naturally to what happens right now; do not escalate off-screen threads or introduce unprompted complications while the player is deliberating—this bounds campaign rules that push quiet scenes forward. When the player only agrees in dialogue or gives a brief cue (such as "Ok, let's try Bram" or "Lead the way"), play a departure or bridge beat in the current scene so the player can take one more beat here before moving on.`
  - Solo:
    > `Director initiative (Wait for player): Active NPCs may handle routine personal or logistical actions without asking permission, but defer to the player before acting on shared plot objects, tactical moves, or major scene shifts. In-scene actors react naturally to what happens right now; do not escalate off-screen threads or introduce unprompted complications while the player is deliberating—this bounds campaign rules that push quiet scenes forward. When the player only agrees in dialogue or gives a brief cue (such as "Ok, let's try Bram" or "Lead the way"), play a departure or bridge beat in the current scene so the player can take one more beat here before moving on.`

- **`balanced` (`Balanced` — default):**
  - Ensemble:
    > `Director initiative (Balanced): Present cast and walk-ons act on their wants (including CHARACTER WANTS when listed), personal business, and already-agreed moves without pausing to ask "Say the word" or "Give the nod" (for example: dismounting once everyone agrees the ground will not hold, opening an item they have a personal stake in, or stepping into position). Pause for the player only at genuine unresolved forks or actions on the player's own person or spotlight moment. Opposition already in the scene does not freeze while the party talks—if the party hesitates, an active opponent finishes what they are doing and moves. When a scene slows down, surface an already-seeded OPEN THREAD, a person or patrol already established as on their way, or a lore-grounded local complication within the current place. On a clear go-signal ("Lead the way", "I'm ready", "Let's ride") with no unfinished business left in the room, transition straight into the departure or new scene (<scene changed="yes">) instead of stalling at the doorway; hold a bridge beat only for tentative remarks or unresolved business in the room.`
  - Solo:
    > `Director initiative (Balanced): Active NPCs act on their own wants, personal business, and already-agreed moves without pausing to ask permission (for example: moving out once everyone agrees, opening an item they have a stake in, or taking the obvious next step). Pause for the player only at genuine unresolved forks or actions on the player's own person or spotlight moment. Opposition already in the scene does not freeze while the player talks—if the player hesitates, an active opponent finishes what they are doing and moves. When a scene slows down, surface an active hook, a person or threat already established as on their way in RECENT TURNS, or a lore-grounded local complication within the current place. On a clear go-signal ("Lead the way", "I'm ready", "Let's go") with no unfinished business left in the room, transition straight into the departure or new scene (<scene changed="yes">) instead of stalling at the doorway; hold a bridge beat only for tentative remarks or unresolved business in the room.`

- **`pull_the_plot` (`Pull the plot`):**
  - Ensemble:
    > `Director initiative (Pull the plot): Act first unless the player explicitly tells characters to wait. Direct present cast and walk-ons to proactively pursue their wants (including CHARACTER WANTS when listed), take concrete initiative, follow through on opportunities, and pull a quiet or reluctant protagonist into motion rather than waiting for orders—while still obeying the Player agency rule above and Canon defenses (never auto-hit or pre-resolve hostile outcomes on the player). Drive the world forward: active opposition moves immediately on its own clock, people or patrols already on their way arrive, and seeded OPEN THREADS, ticking deadlines, or lore-grounded place complications press into the scene to create concrete momentum (still never teleporting absent named cast mid-scene without a scene change, encounter roll, or player cue). Carry clear go-signals straight into the next location, and when a scene's business is settled, have an active companion or urgent clock pull the group across the threshold into what comes next.`
  - Solo:
    > `Director initiative (Pull the plot): Act first unless the player explicitly tells NPCs to wait. Direct active NPCs to proactively pursue their wants, take concrete initiative, follow through on opportunities, and pull a quiet or reluctant protagonist into motion rather than waiting for orders—while still obeying the Player agency rule above and Canon defenses (never auto-hit or pre-resolve hostile outcomes on the player). Drive the world forward: active opposition moves immediately on its own clock, people or threats already on their way in RECENT TURNS arrive, and active hooks, ticking deadlines, or lore-grounded place complications press into the scene to create concrete momentum (still never inventing out-of-nowhere ambushes unrelated to the scene or hooks). Carry clear go-signals straight into the next location, and when a scene's business is settled, have an active NPC or urgent clock pull the player across the threshold into what comes next.`

## 5. Seam matrix

| Seam | Producer | Consumer | Persistence / migration | Templates, importers, UI | Verification |
|---|---|---|---|---|---|
| Initiative enum | `src/store/enums/DirectorInitiative.mjs` | `SqliteStore`, `DirectorInitiativeGuidance`, `Director` | None | `BuilderDraftState` mirrors the three values and labels (matching `ContentCeiling` / `RefusalPolicy` pattern) | Enum unit tests: `isValid`, `label`, `fromName`, `Default`, invalid throws `RangeError` |
| Campaign setting | `CampaignModal` (create + edit), `BuilderScenarioSection` (`BuilderDraftState.toWizardPayload`), HTTP `POST /api/campaigns`, `POST /api/campaigns/from-wizard`, `PATCH /api/campaigns/:id` | `SqliteStore` (`createCampaign`, `createCampaignFromWizard`, `updateCampaign`, `#mapCampaign`), `Director.planTurn` (`campaign.directorInitiative`) | `campaigns.director_initiative` column (`schema.sql`), `SchemaUpgrades` step 30 (v29 -> v30, `hasTable` + `!hasColumn` guard, no `local_change_seq` bump) | Templates, Zeta importer, seeder, `CampaignGeneratorService`, and `buildScenarioContext` omit it and inherit `'balanced'`; `CampaignModal` (inside `proseRow` `.campaign-field-pair`) and `BuilderScenarioSection` render the select + hint | Store tests: v29 -> v30 upgrade (existing rows default to `'balanced'`, `local_change_seq` unchanged); create/update/wizard round-trip + invalid value throws `RangeError` without bumping `local_change_seq`; HTTP tests on POST/PATCH/wizard + 400 on invalid value; UI tests in `tests/ui.test.mjs` (preserving `:25550-25553` DOM order) and `tests/builder-ui.test.mjs`; schema pin updates across all 12 test files pinning v29 (plus `tests/store.test.mjs:14748-14749,15052` newer-version `30` -> `31`) |
| Director initiative guidance | `src/engine/DirectorInitiativeGuidance.mjs` | `Director.mjs` (`buildAttemptRequest` for both Solo and Ensemble, placed between `DoorwaySceneRule` and `AntiLoopRule`; format-repair and gate-replan reuse the same system prompt) | None (derived per turn from `campaign.directorInitiative`) | None | Unit tests in `tests/engine.test.mjs` and `tests/solo-engine.test.mjs`: all 3 tiers emit exact Ensemble/Solo lines (Solo contains zero `OPEN THREADS` references), missing/null defaults to `Balanced`, invalid throws `RangeError`, unknown options key throws `TypeError`, no `"Lead the way"` bridge-beat contradiction in `Balanced`/`Pull the plot` |
| Updated Director rules & `SceneGate` transition seam | `Director.mjs` (`TurnSizeRuleBody`, `BriefRule`, Ensemble Rule 4, Solo Rule 2, `SceneWantRules[0]`, `DoorwaySceneRule`) | Director model (Solo & Ensemble), `SceneGate` (unchanged `TravelCuePattern`), `TurnEngine` | None | None | Updated pins in `tests/engine.test.mjs:784-785,4962`, `tests/solo-engine.test.mjs:5632`; `tests/rp22-hygiene.test.mjs:467-471,1026,1203` stays green; new engine test verifying `<scene changed="yes">` with same time-of-day or 1-step `<time cause="story">` on `"Lead the way"` passes `SceneGate` without replan/clamp; real-play check in *Echoes of Eldoria* (batch 6) |

## 6. Calls made by the assistant and known limits

1. **Stored field name & enum values:** `directorInitiative` / `director_initiative` with values `wait_for_player`, `balanced`, `pull_the_plot` (labels: `Wait for player`, `Balanced`, `Pull the plot`).
2. **Schema v30 with default `'balanced'`:** existing campaigns upgrade automatically to `Balanced`; the operator switches *Echoes of Eldoria* to `Pull the plot` in Campaign Settings when ready to playtest.
3. **No change to `SceneRoster` or `SceneGate` code gates:** mid-scene absent named cast arrivals remain gated by `encounterRoll`, scene changes, player mention/description, or OOC nudge, and `SceneGate.Settings.TravelCuePattern` stays intact so unrequested clock+location jumps remain blocked. Walk-ons/patrols already seeded as "on their way" can be introduced via `<npc_add>` / `<npc_return>` without weakening the cast gate, and dialogue go-signal transitions pass `SceneGate` cleanly by keeping the same clock or using 1-step `<time cause="story">`.
4. **Known limit — mid-scene `<fact>` updates/drops (`SceneGate.mjs:508-545`):** an autonomous NPC move mid-scene can add new `<fact>` entries, while updating or dropping an existing `<fact>` still requires a scene change, clock movement, or a shared content word with the player's text. Left untouched in this piece and watched in batch 6.
5. **No change to `CharacterBrain`, `Narrator`, `ProseGuidance`, or `roleplay-rules.json`:** strictly honors Fork 1 (Option A) and keeps `Turn Brief` + `Briefs and cast marks` measurements clean.
6. **Two-task build order (for the plan):** Task 1 — `DirectorInitiative` enum, schema v30 + 12 test-file pins, `SqliteStore`, `Router`, `DirectorInitiativeGuidance`, `Director.mjs` prompt updates, and store/HTTP/engine tests; Task 2 — `BuilderDraftState`, `BuilderScenarioSection`, `CampaignModal` (inside `proseRow`), and UI/builder tests.

## 7. Real-play verification (batch 6)

On *Echoes of Eldoria* (and *Finally Unsealed* when resumed):
- Count of Director `<direction>` briefs ending in permission-waiting (`"waiting on his word"`, `"Say the word"`, `"Give the nod"`) on already-agreed moves or personal-want actions (target: sharp drop vs. `#89`–`#115`).
- Clear departure cues (`"Lead the way"`, `"I'm ready"`) transitioning directly under `Balanced` / `Pull the plot` without requiring `Continue` or triggering `SceneGate` relocation clamps.
- Active in-scene opposition and seeded `OPEN THREADS` advancing when the party hesitates.
- Zero regression on Rule 17 (player agency), `HostileOutcomeRule`, and `GF-56` (cast solving mysteries aloud).

## 8. What the builder check settled (fresh read-only reviewer, 2026-12-26)

Every claim was verified on the lines before folding into Draft 2:

1. **Blocking — `SceneGate` + `TurnEngine` paired relocation collision (`SceneGate.mjs:27-28,313-360`, `TurnEngine.mjs:3510-3526,6098-6245`):** `"Lead the way"` / `"I'm ready"` does not match `TravelCuePattern`, so a dialogue go-signal paired with `<time cause="player">` or an untagged `<scene>` clock jump triggers `clockWasRejected` + `isPairedUnrequestedRelocation` and clamps the cast back into the old room. Fixed in Section 4.2 and T5 (`DoorwaySceneRule`) while keeping `TravelCuePattern` untouched (`tests/rp22-hygiene.test.mjs:1026,1203`).
2. **Blocking — Solo prompts referenced nonexistent `OPEN THREADS` (`CampaignTypeProfile.mjs:35`, `TurnEngine.mjs:5920`, `Director.mjs:1481`):** Solo runs no Scribe and never receives `OPEN THREADS:`. Fixed in T3 (Solo Rule 2) and T6 (Solo `balanced` and `pull_the_plot`), referencing `RECENT TURNS` and active hooks instead.
3. **Missed test counts & pins:** 12 test files pin schema v29 (not 11), plus `tests/store.test.mjs:14748-14749,15052` tests `PRAGMA user_version = 30` as newer-than-latest; `tests/engine.test.mjs:784-785,4962` and `tests/solo-engine.test.mjs:5632` pin exact Director rule text; `tests/ui.test.mjs:25550-25553` pins `CampaignModal` DOM order, so `Director initiative` must sit inside `proseRow` (`.campaign-field-pair`). All added to Sections 3.4 and 5.
4. **Clarifications folded in:** removed inaccurate unsaved-state diff claim from `CampaignModal` (3.4); added `hasTable && !hasColumn` guard for step 30 (3.2); required explicit prototype + allowed-key `TypeError` check in `DirectorInitiativeGuidance` (4.1); documented `SceneGate.mjs:508-545` mid-scene `<fact>` update/drop limit (6.4); polished T6 wording for `D9` bounding under `Wait for player`, `Include me` compatibility under `Pull the plot`, and optional `CHARACTER WANTS` under Ensemble.
