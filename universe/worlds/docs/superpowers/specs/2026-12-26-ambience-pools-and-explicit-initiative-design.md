# Ambience Pools, Place Types, Multi-Turn Rotation, and World-Driven Explicit Ceiling

Status: Draft 2 (2026-12-26), after fresh adversarial builder check (`Gemini Carbon (High)`; all 6 Blockers, 6 Mediums, and 1 Low folded in — see Section 8). **Approved by operator 2026-12-26 ("Go").** Plan: [2026-12-26-ambience-pools-and-explicit-initiative.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/plans/2026-12-26-ambience-pools-and-explicit-initiative.md). No code yet.

Extends Steps 3–4 of [2026-12-24-world-defaults-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-24-world-defaults-design.md) (`RP #42` Forks 8–11, 32) and resolves `GF-41` (`ContentCeiling` player-led clamp) based on Batch 5 analysis of *Everyday Ecstasy* (`#108`–`#162`, [everyday-ecstasy-a086edf3.jsonl](file:///var/www/demo_stuff/universe/worlds/local/reply-logs/everyday-ecstasy-a086edf3.jsonl)).

Line numbers below are verified against HEAD `af33245`.

---

## 1. Evidence and Problem Statement

Analysis of 28 committed turns (`#108`–`#162`, 27 on the turn-brief + scene-sheets engine) in *Everyday Ecstasy* (`a086edf3`):

1. **Unbuilt ambience infrastructure:** Step 1 of `world-defaults` shipped (`world-defaults.json`, `campaigns.world_default`, heading lore entries, copy/reset UI, `GlossaryMatcher` ordering). Steps 3–4 (`campaigns.street_life_pools_json`, Director `<place>`, `SceneGate` place gating, street-life dealer, Campaign Window Street life editor) are not built yet.
2. **Ambience collapses to vanilla reality once OOC nudges stop:** Without an OOC nudge, background details revert to generic modern life (`#112` passing car waves; `#114` dog barks, car door shuts; `#130` desks, monitors, coffee machine; `#152` "hum of the floor"; `#160` first unnudged turn after `#158`: *"a chair rolls somewhere, a phone rings twice"*). Ten of 27 turns since `#110` still required an OOC nudge.
3. **Static or nudged ambience freezes and repeats verbatim across multi-turn scenes:** In Scene 17 (`Softward Inc., Frost's office`), `#154` (nudged) introduces three vignettes through the glass; `#156` (nudged again) replays the exact same three vignettes in the same order. Only `#158` (*"Move the ambient sex scenes as people are moving"*) breaks the freeze—then `#160` drops back to vanilla office hum.
4. **Missing indoor pools:** Revision 3 of `world-defaults` has zero indoor pools for Modern Day or Fantasy (`Suburb`, `City`, `Village`, `Town`, `Road` are all `outdoors`), and `W7` blocks outdoor pools indoors—yet most scenes in *Everyday Ecstasy* (`#118`–`#162`: bus, offices, conference room, mall) and many scenes in *Echoes of Eldoria* / *Finally Unsealed* (taverns, halls, guildhouses) happen indoors.
5. **Player-led content ceiling fights premise-driven campaigns (`GF-41`):** `ContentCeiling.Explicit` tells Director and writers *"never escalate into explicit sexual detail unless the player clearly initiates or invites it"* (`src/engine/ContentGuidance.mjs:14,22`), causing NPCs in *Ecstasy* to stall (`#118`, `#120`) or revert to vanilla shock (`#132` Wren frozen staring in the doorway) until nudged.

**Goal.** Give every campaign editable indoor and outdoor ambience pools with per-scene shuffled deck rotation, a per-campaign Ambience cadence (`Off` / `Occasional` / `Steady`), and a 4th `ContentCeiling` tier (`Explicit (world-driven)`) so illusion-heavy and dramatic campaigns alike stay alive without constant OOC nudges.

**Non-goals (this piece).**
- World Template re-cut (Step 2 of `2026-12-24-world-defaults-design.md`): stays independent.
- Narrator phrasing-tic cleanup (`"one hand wrapped snug around the base..."`, `"wet little sound"`, `"dry as..."`) and Director binary closing-menu tightening: deferred until after playtesting this build.
- AI-generated street-life pools or per-scene manual `<place>` editing in the Scene Inspector.
- Off-screen World GM ambience events (deferred to `2026-12-23-world-gm-design.md`).

**Failure conditions.**
- Outdoor pools dealt into indoor scenes (or vice versa) when `setting` is known.
- Ambience dealt into `Empty` scenes, flashbacks, or campaigns with `ambienceCadence: 'off'`.
- Consecutive turns in a multi-turn scene repeating the exact same dealt strokes when the pool has enough entries to avoid it.
- Existing `Explicit (player-led)` campaigns silently switching to `Explicit (world-driven)`, or schema v30 losing/corrupting columns or foreign keys on `campaigns`.
- `Steady` ambience forcing `answer` turns to bloat or forcing the Ensemble Narrator to write turns it would otherwise skip.

---

## 2. Settled Operator Rulings

### Inherited from `2026-12-24-world-defaults-design.md` (not reopened)
- **W1–W3, W8–W9:** Three world-default sets (`modern_day`, `fantasy`, `science_fiction`) copied into campaigns, never read live; pools are copied into the campaign and never sent whole.
- **W5–W7, Q2, Q4, Q6:** Director names `<place>` on scene open/move (or `none`); strict `indoors`/`outdoors` setting guard (unknown setting lets pool through); nothing dealt when `busyLevel === Empty`; `SceneType.Private` does not block dealing when non-empty and `<place>` matches; Campaign Window provides a **Street life** editor; `Ship` and `Station` are `indoors`.
- **W12:** 5 strokes dealt on scene open/move (or the whole pool if fewer).
- **Opening-turn delivery (Section 6.8, Q3):** Narrator receives opening dealt strokes on the dealing turn only (never forcing Ensemble Narrator to run if skipped); single-beat regenerate reads `dealtStreetLife` from the stored plan.

### Newly ruled (2026-12-26)
- **Fork 1 (Option A):** Finish `world-defaults` Steps 3–4 (place types + editable pools + dealer) extended with indoor pools, multi-turn deck rotation + cadence, and `GF-41` world-driven explicit ceiling.
- **Fork 2 (Option A):** Per-scene shuffled deck + per-campaign `AmbienceCadence` (`off` / `occasional` [default] / `steady`). Opening deal = 5 strokes; each subsequent turn in the same scene draws 2 fresh unseen strokes from the remaining deck into the Director's scene state (reshuffling only when the deck empties, avoiding repeating the previous turn's strokes). `Steady` instructs the Director to weave one fresh stroke—or advance a prior background beat—on `beat`/`scene` turns when `<place>` is set and `busyLevel` is not `Empty`; `answer` turns stay tight, and Ensemble never fills `<narrator>` solely for ambience on pure cast dialogue turns.
- **Fork 3 (Option A):** Add starter indoor pools to Modern Day (`Office`, `Shop / Mall`, `Transit`, `Cafe / Bar`) and Fantasy (`Tavern / Inn`, `Hall / Guild`), and expand all 14 stock pools in `world-defaults.json` to 8–10 crisp strokes each.
- **Fork 4 (Option A):** Add 4th `ContentCeiling` value `explicit_open` (`Explicit (world-driven)`), widening `campaigns.content_ceiling` `CHECK` constraint. Allows Director, Narrator, and `CharacterBrain` to initiate or escalate into explicit sexual scenes, hooks, and background ambience when it fits the campaign premise, tone, relationship/attraction, or active character wants.

---

## 3. Data Shape & Enums

### 3.1 `src/store/enums/AmbienceCadence.mjs` (new)
Frozen enum matching existing enum conventions (`EnumNames.find`, `isValid`, `label`, `fromName`):
- `Off: 'off'` — label `'Off'`
- `Occasional: 'occasional'` — label `'Occasional'`
- `Steady: 'steady'` — label `'Steady'`
- `Default: 'occasional'`
- `AllValues: Object.freeze(['off', 'occasional', 'steady'])`

### 3.2 `src/store/enums/ContentCeiling.mjs` (modified)
Add 4th case and shared predicate:
- `ExplicitOpen: 'explicit_open'` — label `'Explicit (world-driven)'`
- `AllValues: Object.freeze(['fade_to_black', 'sensual', 'explicit', 'explicit_open'])`
- `allowsExplicit(value)`: returns `value === ContentCeiling.Explicit || value === ContentCeiling.ExplicitOpen`.

### 3.3 `src/store/WorldDefaultPool.mjs` (new) & `WorldDefaultSet.mjs` / `WorldDefaults.mjs` / `world-defaults.json`
- `world-defaults.json` adds:
  - Root keys: `openingDealCount: 5`, `turnDealCount: 2` (`typeof !== 'number'` -> `TypeError`; non-positive or non-integer -> `RangeError`).
  - Per-set `pools` array (must be non-empty in `world-defaults.json`; `RangeError` if empty) of `{ label, setting, lines }` where `setting` is `'indoors'` or `'outdoors'` (`SceneSetting.AllValues`).
  - **14 stock pools (8–10 concise strokes each):**
    - **Modern day (`modern_day`):**
      - `Suburb` (`outdoors`): sprinklers ticking across a lawn; a lawnmower droning a block over; a delivery van idling at a curb; a school bus braking at the corner; someone walking a restless dog; a jogger passing with earbuds in; kids weaving past on bikes; a neighbor hauling bins to the curb; a car door thudding shut down the street.
      - `City` (`outdoors`): steady street traffic and braking tires; a city bus pulling in with a hydraulic sigh; jackhammers and cones around sidewalk work; steam rising from a corner food cart; pigeons scattering off a crosswalk; the low rumble of a train under the grate; bike couriers weaving between cabs; shoppers streaming past glass storefronts; sirens fading two avenues away.
      - `Office` (`indoors`): keyboards clacking across an open-plan floor; the espresso machine hissing near the break counter; a copier humming through a thick stack; rolling chairs and low chatter behind glass partitions; coworkers strolling past with laptops and mugs; a desk phone ringing twice before someone grabs it; a huddle breaking up by a whiteboard; elevator doors chiming down the hall; a courier dropping parcels at reception.
      - `Shop / Mall` (`indoors`): hangers sliding along metal clothing rails; the low hum of escalators and concourse chatter; a receipt printer buzzing at the register; shoppers comparing bags outside a bright storefront; a store clerk straightening a front display; music drifting softly from ceiling speakers; fitting-room curtains brushing open and shut; a janitor rolling a mop cart past the fountain.
      - `Transit` (`indoors`): doors hissing shut as the vehicle lurches forward; overhead straps swaying in time with the brakes; a driver or speaker calling out the next stop; passengers scrolling on phones behind steamed glass; someone shifting bags to clear a seat; turnstiles clicking down the platform; footsteps hurrying for closing doors; tires or rails droning under the floor.
      - `Cafe / Bar` (`indoors`): milk steaming loud behind the counter; ceramic mugs or glasses clinking on trays; a door chime ringing as a regular slips in; low laughter from a corner booth; a server weaving between tight tables; chairs scraping back on tiled or wooden floors; ice rattling into a tall glass; a playlist murmuring under overlapping talk.
    - **Fantasy (`fantasy`):**
      - `Village` (`outdoors`): hens and geese scattering from a cartwheel; woodsmoke curling from thatched eaves; a smith's hammer ringing steady down the lane; children driving goats toward the common; women trading news while hauling buckets at the well; a grain cart creaking toward the mill; dogs barking at a passing rider; wash flapping stiffly on a rope line.
      - `Town` (`outdoors`): stall hawkers calling prices over the crowd; a temple or market bell tolling the hour; apprentices darting through alleys on errands; two watchmen strolling past on their round; pack mules jostling past timber storefronts; a crier reading a notice at the square; coopers hammering hoops beside a yard; cartwheels rattling over worn cobbles.
      - `Road` (`outdoors`): a dusty pedlar resting beside a milestone; pilgrims walking single-file toward a shrine; a shepherd nudging a slow flock off the verge; a guarded merchant wagon groaning through ruts; crows lifting from a wayside hedge; a courier horse pounding past in a spray of grit; ruts pooled with rainwater between wheel tracks; woodcutters dragging brush from the treeline.
      - `Tavern / Inn` (`indoors`): tankards thumping onto scarred oak tables; a kettle or stewpot simmering over the hearth; boots stomping mud off by the front door; dice rattling in a leather cup at a back bench; a server weaving through benches with a loaded tray; benches scraping as regulars make room; someone tuning a lute or humming off-key near the fire; the cellar trapdoor thudding shut behind the bar; cold draft slipping in whenever the latch lifts.
      - `Hall / Guild` (`indoors`): quills scratching across ledger sheets at a side table; clerks calling out contract numbers from the board; wax seals cracking and parchment rustling; petitioners murmuring while waiting their turn; iron-shod boots echoing off flagstones; braziers or tallow lamps guttering in a draft; runners slipping in and out with sealed tubes; heavy doors thumping closed down the corridor.
    - **Science fiction (`science_fiction`):**
      - `Ship` (`indoors`): the low thrum of the drive vibrating through deck plates; a wheeled maintenance drone humming down the corridor; crew passing with lit data slates; stars sliding slowly across a reinforced viewport; air recyclers cycling with a faint hiss; bulkhead hatches sealing with a soft pneumatic click; a deck-wide chime announcing a shift change; boots ringing against grated catwalks.
      - `Station` (`indoors`): grav-sled cargo loaders gliding along marked lanes; promenade stall vendors calling over holo-signs; a slow customs queue shuffling past scanners; a cleaning bot dodging ankles along the concourse; docking clamps clanging faintly through the hull; announcement chimes echoing across the atrium; off-duty crews trading rumors at a noodle counter; viewport shutters tinting against bright orbital glare.
      - `Colony` (`outdoors`): rain drumming on corrugated prefab roofs; heavy harvesters rumbling across the perimeter ridge; a supply shuttle descending on blue thruster glare; dust swirling around atmospheric scrubbers; perimeter beacons pulsing amber in the haze; colonists hauling crates between dome airlocks; wind whining against guy-wires and solar arrays; comms chatter crackling from a nearby rover.
- `WorldDefaultPool` (readonly DTO, one file): `{ label, setting, lines }`.
- `WorldDefaults.normalizePools(rawPools)` (shared validator for campaign mutations; accepts `[]` so a campaign can remove all pools):
  - Rejects non-arrays (`TypeError`) and lists exceeding `MaxPoolsPerCampaign: 32` (`RangeError`).
  - Each pool must be a plain object with exact keys `label`, `setting`, `lines` and zero symbol keys (`Reflect.ownKeys` check -> `TypeError` on unknown/symbol keys).
  - `label`: non-empty trimmed well-formed string (`1..60` chars), rejects control chars/newlines/`<`/`>`/`|` (`RangeError`), rejects case-insensitive `'none'` (`RangeError`), rejects case-insensitive duplicate labels within the list (`RangeError`).
  - `setting`: valid `SceneSetting` (`'indoors'` or `'outdoors'`, `RangeError` otherwise).
  - `lines`: non-empty array (`1..50` entries) of non-empty trimmed well-formed strings (`1..240` chars), rejecting control chars/newlines/`<`/`>` (`RangeError`); deduplicates case-folded trimmed duplicates within a pool while preserving first occurrence order so `dealOpening` and `dealTurn` never emit repeats.

### 3.4 Persistence & Schema Step 30 (`schema.sql`, `SchemaUpgrades.mjs`, `SqliteStore.mjs`, `BuilderDraft.mjs`)
- `SchemaUpgrades.Latest` increments from `29` to `30` (11 test suites pinning `29` are updated in the plan).
- `schema.sql` (`campaigns` table):
  - `content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open'))`
  - `ambience_cadence TEXT NOT NULL DEFAULT 'occasional' CHECK (ambience_cadence IN ('off', 'occasional', 'steady'))`
  - `street_life_pools_json TEXT NOT NULL DEFAULT '[]'`
- `SchemaUpgrades` Step 30:
  - Relies on `SqliteStore` constructor's outer `PRAGMA foreign_keys = OFF`, transaction wrapper, `PRAGMA foreign_key_check`, and `finally` `PRAGMA foreign_keys = ON` (`SqliteStore.mjs:1224-1305`)—**never** emits `PRAGMA foreign_keys` or `BEGIN`/`COMMIT` inside `apply(db)`. Direct unit tests calling `step30.apply(rawDb)` outside `SqliteStore` set `PRAGMA foreign_keys = OFF` outside any transaction first.
  - Idempotency guard: checks `hasAmbience = hasColumn(db, 'campaigns', 'ambience_cadence')`, `hasPools = hasColumn(db, 'campaigns', 'street_life_pools_json')`, and `hasExplicitOpen = tableSql.includes("'explicit_open'")` via `SchemaUpgrades.Settings.SelectTableSql`. Returns immediately as a no-op when all three hold.
  - When rebuilding: creates `campaigns_v30` with the exact `schema.sql` column definitions; runs an explicit 31-column `INSERT INTO campaigns_v30 (...) SELECT ... FROM campaigns` (reading `ambience_cadence` / `street_life_pools_json` if already present, else `'occasional'` / `'[]'`, never `SELECT *` because upgraded DBs place earlier `ALTER TABLE` columns after `created_at, updated_at`); drops `campaigns`; renames `campaigns_v30` to `campaigns`; recreates `CREATE INDEX IF NOT EXISTS idx_campaigns_updated_at ON campaigns (updated_at DESC, id DESC)`.
- Scene state JSON fields (`campaigns.scene_state_json`, `turns.scene_state_before_json`, `turns.scene_state_after_json`, and `flashback.suspendedScene`):
  - `placeType: string | null` (default `null`)
  - `dealtStreetLife: readonly string[]` (default `[]` — opening strokes dealt on scene open/move)
  - `ambienceDeck: readonly string[]` (default `[]` — remaining shuffled unseen strokes for this scene)
  - `lastTurnAmbience: readonly string[]` (default `[]` — strokes dealt on the most recent turn for anti-repeat across reshuffles)
  - `#parseSceneState` (`SqliteStore.mjs:10398-10440`) defaults all four fields both at top level AND on `parsed.flashback.suspendedScene` when a DB was upgraded mid-flashback.
- Stored Director plan JSON (`turns.director_plan_json`):
  - `placeType: string | null` (the gated place type)
  - `dealtStreetLife: readonly string[]` (opening strokes dealt on this turn, if any; `[]` on non-opening turns)
  - `turnAmbience: readonly string[]` (the per-turn rotated strokes shown to the Director on this turn, if any; `[]` otherwise)
  - `ambienceGuard: string | null` (guard outcome for logging/inspection)
- `SqliteStore`:
  - `createCampaign(dto, options)`: accepts optional `ambienceCadence` (default `AmbienceCadence.Default`) and optional `streetLifePools` (validated via `WorldDefaults.normalizePools`). When `streetLifePools` is omitted, `copyWorldDefaults` is true, and `worldDefault !== null`, copies the set's pools into `street_life_pools_json`.
  - `createCampaignFromWizard(payload)`: adds `ambienceCadence` and `streetLifePools` to both `WizardAllowedKeys` and `WizardCampaignFields` (`SqliteStore.mjs:263, 394`); when `streetLifePools` is omitted and `worldDefault !== null`, copies the set's pools alongside headings after the lore loop and re-fetches `finalCampaign = this.getCampaign(campaignId)` before returning so `result.campaign.streetLifePools` is never stale even when the wizard payload has no opening turn.
  - `copyWorldDefaults(campaignId)`: preserves existing Step 1 keys and extends them: returns `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }`, where `poolsCopied` is the integer count of pools copied (`0` if the campaign already had pools; never overwrites existing pools).
  - `updateCampaign(campaignId, patch)`: accepts `ambienceCadence` and `streetLifePools` (validated).
    - If `patch.sceneState` changes `location` (case-insensitive) or `setting` without explicitly supplying `placeType`, clears `placeType: null`, `dealtStreetLife: []`, `ambienceDeck: []`, `lastTurnAmbience: []`.
    - If `patch.streetLifePools` removes the pool matching `sceneState.placeType` (or flips that pool's `setting` so it conflicts with a known `sceneState.setting`), clears `placeType: null`, `dealtStreetLife: []`, `ambienceDeck: []`, `lastTurnAmbience: []`.
- `BuilderDraft` (`src/store/BuilderDraft.mjs` + `public/components/BuilderDraftState.mjs`):
  - Stores `ambienceCadence` on `draft.scenario.ambienceCadence` (beside `draft.scenario.contentCeiling`), validated against `AmbienceCadence.isValid` when provided in `BuilderDraft.validateInput` and normalized/serialized in `BuilderDraftState`.

---

## 4. Engine Behavior

### 4.1 `ContentGuidance` (`src/engine/ContentGuidance.mjs`)
Add `ContentCeiling.ExplicitOpen` rules:
- **Director (`DirectorCeilingRules[ExplicitOpen]`):**
  `Content ceiling (Explicit, world-driven): You may select <style>explicit</style> whenever explicit sexual activity is happening or when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; you may also direct explicit ambient background life when the campaign premise calls for it.`
- **Prose (`ProseCeilingRules[ExplicitOpen]` — sent to Narrator and CharacterBrain):**
  `Content ceiling (Explicit, world-driven): Explicit sexual content among consenting adult characters is permitted whenever it fits the campaign premise, tone, relationship/attraction, or active character wants—characters and NPCs may openly initiate or escalate from flirting to sex on their own, and background ambience may include explicit sexual detail when the premise calls for it, without waiting for the player to escalate first.`
- `TurnEngine.mjs` (`:1099` and `:6328`): replace `contentCeiling !== ContentCeiling.Explicit` with `!ContentCeiling.allowsExplicit(contentCeiling)`.

### 4.2 `StreetLifeDealer` (`src/engine/StreetLifeDealer.mjs`, new)
Single exported class (one-declaration-per-file law) with `static GuardReason = Object.freeze({ Ok: 'ok', Disabled: 'disabled', Flashback: 'flashback', NoPool: 'no_pool', EmptyScene: 'empty_scene', SettingMismatch: 'setting_mismatch' })`. All option-object methods (`evaluateGuard`, `dealOpening`, `dealTurn`) validate plain objects and reject unknown or symbol keys with `TypeError` (`Reflect.ownKeys`). Uses the engine's injected `random` (`() => number`):
- `matchPool(pools, placeType)`: case-insensitive trimmed label lookup; returns `WorldDefaultPool | null`.
- `evaluateGuard({ pool, setting, busyLevel })`:
  - `pool === null` -> `NoPool`
  - `busyLevel === BusyLevel.Empty` -> `EmptyScene`
  - `setting !== null && pool.setting !== setting` -> `SettingMismatch` (unknown `setting === null` passes per `2026-12-24-world-defaults-design.md` Call 13)
  - otherwise -> `Ok`
- `dealOpening({ pool, setting, busyLevel, count, random })`:
  - Checks `evaluateGuard`. If not `Ok`, returns `{ dealt: [], remainingDeck: [], guardReason }`.
  - Fisher-Yates shuffles a copy of `pool.lines` with `random`.
  - Takes `dealt = shuffled.slice(0, Math.min(count, shuffled.length))` and `remainingDeck = shuffled.slice(dealt.length)`.
  - Returns `{ dealt, remainingDeck, guardReason: 'ok' }`.
- `dealTurn({ pool, setting, busyLevel, remainingDeck, lastTurnStrokes, count, random })`:
  - Checks `evaluateGuard`. If not `Ok`, returns `{ dealt: [], remainingDeck: [...remainingDeck], guardReason }`.
  - Filters `remainingDeck` to lines still present in `pool.lines` (so mid-scene edits never emit deleted lines).
  - Draws up to `target = Math.min(count, pool.lines.length)` from the front of the valid `remainingDeck`.
  - If fewer than `target` strokes were available, builds a fresh shuffled refill from `pool.lines` excluding strokes already drawn on this turn:
    - Places strokes NOT in `lastTurnStrokes` ahead of strokes in `lastTurnStrokes` (each group Fisher-Yates shuffled) so consecutive turns never repeat a stroke whenever `pool.lines.length > count + lastTurnStrokes.length`.
  - Draws the remaining needed strokes from the refill, leaving the rest as `nextRemainingDeck`.
  - Returns `{ dealt, remainingDeck: nextRemainingDeck, guardReason: 'ok' }`.

### 4.3 `Director` (`src/engine/Director.mjs`)
- New tag constant: `Place: 'place'`, registered in **both** `RecognisedTags` and `SoloRecognisedTags` (`Director.mjs:102, 126`) and defaulted on `directorMissed` (`:1765, 2185`).
- `planTurn` accepts new optional inputs: `streetLifePools = []`, `ambienceCadence = AmbienceCadence.Default`, `turnAmbienceStrokes = []`.
- **Format line (Solo & Ensemble):** Spliced immediately after `<setting>` (not after `...ClockFormatLines`) ONLY when `!inFlashback && ambienceCadence !== AmbienceCadence.Off && streetLifePools.length > 0`:
  `<place>{label1 (setting1) | label2 (setting2) | ... | none — OPTIONAL: set when a scene opens, moves, or has no place type yet; omit otherwise}</place>`
  (Not added to `SoloRepairLines` / `EnsembleRepairLines` required-tag lists because it is optional.)
- **Tag parsing:** Reads `<place>...</place>`:
  - Missing tag or empty/whitespace body (`<place></place>`, `<place/>`) -> `placeType: null, placeTypeExplicitNone: false, placeTypeInvalid: false`.
  - Case-insensitive `'none'` -> `placeType: null, placeTypeExplicitNone: true, placeTypeInvalid: false`.
  - First checks case-insensitive match of raw trimmed text against `streetLifePools`; if not matched, strips trailing `\s*\((?:indoors|outdoors)\)\s*$` (in case the model copied the setting hint) and matches again -> `placeType: matchedPool.label, placeTypeExplicitNone: false, placeTypeInvalid: false`.
  - Anything else -> `placeType: null, placeTypeExplicitNone: false, placeTypeInvalid: true`.
- **Scene state rendering (`#formatSceneStateSection`, now taking `isSolo`):**
  - Shows `Place type: <placeType>` when `preState.placeType` is set and `ambienceCadence !== AmbienceCadence.Off`.
  - When `turnAmbienceStrokes.length > 0` and `ambienceCadence !== AmbienceCadence.Off`:
    - `Occasional` (Solo & Ensemble):
      `Ambient background strokes (optional—weave one into <narrator> when a turn has room, and never repeat an earlier turn's background vignette verbatim):` followed by `- <stroke>` lines.
    - `Steady` (Solo):
      `Ambient background strokes (steady ambience—weave one fresh stroke into your <narrator> brief on every beat or scene turn, or move an earlier background moment forward so the world stays alive; keep answer turns tight without forced ambience; never repeat a prior turn's background vignette verbatim):` followed by `- <stroke>` lines.
    - `Steady` (Ensemble):
      `Ambient background strokes (steady ambience—whenever <narrator> is writing a beat or scene turn, or <pacing> is narrator_only, weave one fresh stroke into <narrator> or move an earlier background moment forward so the world stays alive; never fill an otherwise empty <narrator/> solely for ambience on pure cast dialogue turns; keep answer turns tight; never repeat a prior turn's background vignette verbatim):` followed by `- <stroke>` lines.

### 4.4 `SceneGate` (`src/engine/SceneGate.mjs`)
- Validate unknown/symbol option keys on `SceneGate.evaluate` with `TypeError` (`Reflect.ownKeys`).
- Add `RejectionKind.Place: 'place'` and `RejectionReason.InvalidPlaceType: 'invalid_place_type'`.
- Inside `SceneGate.evaluate(...)`:
  - `placeChangeAllowed = effectiveSceneChanged || locationChanged` (stricter than `environmentChangeAllowed`: clock moves, arrivals, and facts cannot change a scene's place type).
  - `basePlaceType = placeChangeAllowed ? null : (effectivePreState.placeType ?? null)`.
  - If `plan.placeTypeInvalid === true`: push `{ kind: 'place', reason: 'invalid_place_type' }`, `nextPlaceType = basePlaceType`.
  - Else if `plan.placeTypeExplicitNone === true`:
    - If `placeChangeAllowed || basePlaceType === null`: `nextPlaceType = null`.
    - Else: push `{ kind: 'place', reason: 'environment_change_blocked' }`, `nextPlaceType = basePlaceType`.
  - Else: `nextPlaceType = SceneGate.#gateEnvironmentField({ reportedValue: plan.placeType, baseValue: basePlaceType, environmentChangeAllowed: placeChangeAllowed, rejectionKind: 'place', rejectedChanges })`.
- Return `nextPlaceType` in the frozen result object.

### 4.5 `TurnEngine` (`src/engine/TurnEngine.mjs`) & `ReplyLog`
- **Player scene header (`:5787-5805`):** When `headerLocationChanged`, also reset `placeType: null`, `dealtStreetLife: []`, `ambienceDeck: []`, `lastTurnAmbience: []` on `effectivePreState`.
- **Full regenerate after manual Scene Inspector / pool edit (`regenerateLastTurn`, `:746-788`):** Whenever `locationEdited`, `settingEdited`, or `(currentState.placeType ?? null) === null && (afterState.placeType ?? null) !== null`, reset `clonedPreState.placeType = null`, `clonedPreState.dealtStreetLife = Object.freeze([])`, `clonedPreState.ambienceDeck = Object.freeze([])`, `clonedPreState.lastTurnAmbience = Object.freeze([])` so regenerate never resurrects a cleared place type or stale deck.
- **Clamped paired relocation (`:6215-6240`):** When re-running `SceneGate.evaluate` with `clampPairedRelocation === true`, override `placeType: effectivePreState.placeType ?? null, placeTypeExplicitNone: false, placeTypeInvalid: false` on the clamped plan so an aborted destination's `<place>` never leaks into the current scene.
- **Pre-Director turn deal (turns 2+ of a scene):**
  - If `!inFlashback && campaign.ambienceCadence !== AmbienceCadence.Off && effectivePreState.placeType !== null && campaign.streetLifePools.length > 0`:
    - Match pool and call `StreetLifeDealer.dealTurn(...)` with `turnDealCount` (2).
    - Pass `turnAmbienceStrokes = turnDeal.dealt` on `baseDirectorOptions` (so both `attemptZero` and `director_gate_replan` receive the same strokes).
  - Else `turnDeal = null`, `turnAmbienceStrokes = []`.
- **Post-Gate opening deal & state update:**
  - `locationChanged = gateResult.nextLocation.trim().toLowerCase() !== preState.location.trim().toLowerCase()`.
  - If `inFlashback`: `nextPlaceType = null`, `openingDealt = []`, `nextDeck = []`, `nextLastTurn = []`, `ambienceGuard = 'flashback'`.
  - Else if `campaign.ambienceCadence === AmbienceCadence.Off`: `nextPlaceType = null`, `openingDealt = []`, `nextDeck = []`, `nextLastTurn = []`, `ambienceGuard = 'disabled'`.
  - Else if `gateResult.nextPlaceType === null`:
    - `openingDealt = []`, `nextDeck = []`, `nextLastTurn = []`, `ambienceGuard = 'no_pool'`.
  - Else if `gateResult.sceneChanged || locationChanged || effectivePreState.placeType === null || gateResult.nextPlaceType !== effectivePreState.placeType`:
    - Opening deal! Match pool for `gateResult.nextPlaceType`, run `StreetLifeDealer.dealOpening(...)` with `openingDealCount` (5).
    - If `opening.guardReason === 'setting_mismatch' || opening.guardReason === 'no_pool'`, clear `nextPlaceType = null`, `openingDealt = []`, `nextDeck = []`, `nextLastTurn = []` (so a mis-tagged outdoor pool indoors never locks out valid `<place>` tags on later turns); otherwise `nextPlaceType = gateResult.nextPlaceType`, `openingDealt = opening.dealt`, `nextDeck = opening.remainingDeck`, `nextLastTurn = opening.dealt`; `ambienceGuard = opening.guardReason`.
  - Else (continuing same scene & same `placeType`):
    - Re-check `postGuard = StreetLifeDealer.evaluateGuard({ pool: activePool, setting: gateResult.nextSetting, busyLevel: gateResult.nextBusyLevel })`.
    - If `postGuard === 'ok' && turnDeal !== null && turnDeal.guardReason === 'ok'`: `nextPlaceType = gateResult.nextPlaceType`, `effectiveTurnAmbience = turnDeal.dealt`, `nextDeck = turnDeal.remainingDeck`, `nextLastTurn = turnDeal.dealt`, `ambienceGuard = 'ok'`.
    - Else if `postGuard === 'setting_mismatch' || postGuard === 'no_pool'`: clear `nextPlaceType = null`, `effectiveTurnAmbience = []`, `nextDeck = []`, `nextLastTurn = []`, `ambienceGuard = postGuard`.
    - Otherwise (suppressed turn such as `EmptyScene`): preserve `nextPlaceType = gateResult.nextPlaceType`, `effectiveTurnAmbience = []`, `nextDeck = effectivePreState.ambienceDeck ?? []`, `nextLastTurn = effectivePreState.lastTurnAmbience ?? []`, `ambienceGuard = postGuard !== 'ok' ? postGuard : (turnDeal?.guardReason ?? 'no_pool')`.
    - `openingDealt = []` (Narrator only receives opening strokes on the dealing turn).
- **Narrator direction (`#buildNarratorDirection`):**
  - Accepts `openingAmbienceStrokes = []` (passed `openingDealt` live, and `storedPlan.dealtStreetLife ?? []` on `regenerateBeat`).
  - When `openingAmbienceStrokes.length > 0`, appends an ambient strokes block to the Narrator's direction (`Ambient background details for this place (weave naturally where they fit; do not list them all mechanically): ...`). Does NOT set `addsWorldEvent = true` (so it never raises `answer` to `beat` or forces Ensemble Narrator to run when skipped).
- **Persistence & Rollback:**
  - `nextState` stores `placeType`, `dealtStreetLife: openingDealt.length > 0 ? openingDealt : (gateResult.sceneChanged || locationChanged ? [] : (effectivePreState.dealtStreetLife ?? []))`, `ambienceDeck: nextDeck`, `lastTurnAmbience: nextLastTurn`.
  - Delete-last-turn and full regenerate restore exact deck state via `scene_state_before_json` / `scene_state_after_json`.
  - `gatedPlan` stores `placeType`, `dealtStreetLife: openingDealt`, `turnAmbience: turnAmbienceStrokes`, `ambienceGuard`.
- **Reply log (`ReplyLog.mjs` & `ReplyLogReader.mjs`):**
  - `loggedScene` includes `placeType`, `ambienceGuard`, `dealtStreetLife` (opening strokes dealt on this turn, or `turnAmbience` strokes dealt to Director, or `[]`). `ReplyLogReader` displays `place=<label>` when present.

---

## 5. HTTP API & Frontend UI

### 5.1 Routes (`src/http/Router.mjs` & `public/api.mjs`)
- `GET /api/protocol/world-defaults`: returns `{ sets, openingDealCount, turnDealCount }` where each set includes `pools`.
- `POST /api/campaigns` (`CampaignCreateKeys`): add `ambienceCadence`, `streetLifePools`.
- `POST /api/campaigns/from-wizard` (`WizardAllowedKeys` + `WizardCampaignFields`): add `ambienceCadence`, `streetLifePools`.
- `PATCH /api/campaigns/:id`: forwards `ambienceCadence`, `streetLifePools`, and widened `contentCeiling` to `store.updateCampaign`. Requires `this.#requireIdleCampaign(campaignId)` whenever `body.streetLifePools !== undefined || body.ambienceCadence !== undefined` (matching `sceneState` idle-campaign protection).
- `POST /api/campaigns/:id/world-defaults`: requires `this.#requireIdleCampaign(campaignId)`; returns `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }`.

### 5.2 Frontend (`BuilderScenarioSection.mjs`, `BuilderDraftState.mjs`, `CampaignModal.mjs`, `app.mjs`, `styles.css`)
- **Content ceiling select** (both Builder Scenario and Campaign Window): add option `Explicit (world-driven)` (`explicit_open`) directly below `Explicit (player-led)`.
- **Ambience cadence select** (both Builder Scenario and Campaign Window, placed beside World default): `Off`, `Occasional` (default), `Steady`, with a short hint (`Steady keeps background life moving on every beat/scene turn`). Stored at `draft.scenario.ambienceCadence` in `BuilderDraftState`. Rendered independently of `loadWorldDefaults !== null`.
- **Campaign Window — Street life section** (`CampaignModal.mjs`):
  - Rendered independently of `loadWorldDefaults !== null` (only `World default`, `Copy defaults`, and `Reset to default` depend on loaded `worldDefaultSets`, guarding `Array.isArray(set?.pools)`).
  - Create-mode auto-prefill: tracks `state.poolsCustomized = false` (flipped `true` on any user pool edit/add/remove, reset `false` on `Reset to default`); when `World default` changes in Create mode and `!state.poolsCustomized`, replaces draft pools with the newly selected set's pools (or `[]` for `None`).
  - Each pool card: `Place name` text input (required marker), `Setting` select (`Indoors` / `Outdoors`), multiline `Strokes (one per line)` textarea (required marker), and `Remove` button.
  - Controls: `+ Add place type` button; `Reset to default` button (shown when `worldDefault` is selected; uses `ConfirmModal` via `onRequestConfirm` with explicit `confirmLabel: 'Reset pools'` / `busyLabel: 'Resetting...'`).
  - Modal stacking safety: migrate `CampaignModal` to `ModalLayer.mount`/`unmount`, wire `onRequestConfirm` + `isConfirmOpen` from `public/app.mjs:845`, and guard `CampaignModal`'s `Escape` and backdrop dismiss handlers on `!this.#isConfirmOpen?.()`.
  - Copying defaults in Edit mode (`Copy defaults into this campaign`): updates modal draft pools if `poolsCopied > 0`, preserves `WorldDefaultChoices.skippedNotice(skippedWorldDefaultHeadings)` in the status notice, and in `public/app.mjs:880-883` calls `this.#applyUpdatedCampaign(result.campaign)` so `WorldsApp` never retains stale `streetLifePools: []` if the modal is closed without saving.
  - Phone-first layout, CSS tokens only in `public/styles.css`, zero inline `style` attributes, zero raw colors, loading state on every round-trip, Save rightmost.

---

## 6. Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Stock pools & deal counts | `src/store/world-defaults.json`, `WorldDefaults`, `WorldDefaultPool`, `WorldDefaultSet` | `SqliteStore` copy on create/wizard/button, `TurnEngine` deal counts, `Router` protocol route | Static JSON file; no DB table | `GET /api/protocol/world-defaults`, `CampaignModal` create-mode prefill & reset | `tests/world-defaults.test.mjs`: all 14 pools load (8–10 strokes, indoor + outdoor), duplicate/none/symbol/delimiter/unknown-key validation throws `TypeError`/`RangeError` |
| `AmbienceCadence` & `streetLifePools` on campaign | `CampaignModal`, `BuilderScenarioSection` / `BuilderDraftState`, `POST /campaigns`, `POST /from-wizard`, `PATCH /campaigns/:id`, `POST /world-defaults` | `TurnEngine`, `Director`, `StreetLifeDealer` | Schema v30 (`campaigns.ambience_cadence`, `campaigns.street_life_pools_json`); defaults `'occasional'` / `'[]'` | `BuilderScenarioSection` (`draft.scenario.ambienceCadence`), `CampaignModal` (`ambienceCadence` + Street life editor + `ModalLayer` stacking), `app.mjs` campaign sync; importers/seeders default safely | `tests/store.test.mjs`, `tests/http.test.mjs` (incl. `#requireIdleCampaign` 409), `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`: CRUD, copy-without-overwrite, pool validation, scene-edit & pool-removal clearing |
| `ContentCeiling.ExplicitOpen` (`GF-41`) | `ContentCeiling.mjs`, `CampaignModal`, `BuilderScenarioSection`, `BuilderDraftState` | `ContentGuidance.directorLines` / `proseLines` (`Director`, `Narrator`, `CharacterBrain`), `TurnEngine` `allowsExplicit` clamp | Schema v30 widens `campaigns.content_ceiling` `CHECK` via guarded `campaigns_v30` rebuild + `idx_campaigns_updated_at` + outer `foreign_key_check` | Both Content ceiling selects gain 4th option; existing `explicit` campaigns remain `Explicit (player-led)` | `tests/store.test.mjs` (v29 -> v30 + downgrade-reopen idempotency + FK check + all 4 values), `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs` |
| `<place>` tag & gating | `Director` Solo + Ensemble prompts & tag parser (incl. `RecognisedTags`, `SoloRecognisedTags`, splice after `<setting>`) | `SceneGate.evaluate`, `TurnEngine` (incl. `clampPairedRelocation` + `regenerateLastTurn`) | Stored on `scene_state_json.placeType` and `director_plan_json.placeType` (rolled back with turn snapshots, defaulted on `flashback.suspendedScene`) | Returned in campaign `sceneState`; logged in `ReplyLog` `scene.placeType` | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/rp22-hygiene.test.mjs`: open/move accept, clock/arrival/fact block, empty vs invalid tag, `none`, clamp/header/edit/regen clearing |
| Per-scene deck & multi-turn rotation | `StreetLifeDealer` (`dealOpening`, `dealTurn`, `static GuardReason`) | `TurnEngine` -> Narrator on opening deal, Director on subsequent turns (Solo & Ensemble with `isSolo` Steady rule), `ReplyLog` | `scene_state_json` (`dealtStreetLife`, `ambienceDeck`, `lastTurnAmbience`), `director_plan_json` (`dealtStreetLife`, `turnAmbience`, `ambienceGuard`) | `ReplyLogReader` summary; rollback/regenerate restores exact deck | New `tests/street-life-dealer.test.mjs` + real-shape multi-turn *Everyday Ecstasy* office fixture in `tests/solo-engine.test.mjs` + Ensemble test (verifying skipped Narrator stays skipped on `Steady`) in `tests/engine.test.mjs` + `tests/beat-regenerate.test.mjs` + `tests/flashback-engine.test.mjs` |

---

## 7. Author Calls (open for operator to strike)

1. **`openingDealCount: 5`, `turnDealCount: 2`** stored in `world-defaults.json` (not magic literals in engine code).
2. **Opening deal does not raise `answer` to `beat` and never forces Ensemble Narrator to run:** when a scene opens/moves, Narrator is already `scene`; if `<place>` is filled mid-scene on an `answer` turn, strokes remain optional background texture.
3. **`AmbienceCadence.Off` hides `<place>` from the Director** and suppresses all dealing, keeping token overhead zero for campaigns that disable ambience.
4. **Mid-scene pool edits prune deleted strokes safely:** `StreetLifeDealer.dealTurn` ignores any stroke in `remainingDeck` removed from the campaign's pool, and `updateCampaign` clears `sceneState.placeType` if the active pool was deleted or flipped to a mismatched setting.
5. **Creating a campaign in `CampaignModal` tracks `poolsCustomized`** so switching World defaults before saving swaps in the newly selected set's pools cleanly until the user edits them. Editing an existing campaign never overwrites existing pools on save—only via explicit Reset (with `ConfirmModal`) or Copy when empty.
6. **Existing *Everyday Ecstasy* configuration after build (manual operator edits, not automated):** switch `Content ceiling` -> `Explicit (world-driven)`, `Ambience` -> `Steady`, click `Copy defaults into this campaign`, override `What draws eyes` / `Strangers` and remove the contradictory *"avoid explicit descriptions beyond necessary narrative context"* sentence from `STYLE NOTES`, and tailor `Office`, `Transit`, `Shop / Mall`, `Suburb` pools.

---

## 8. Builder Check Summary (`Gemini Carbon (High)`, read-only, 2026-12-26)

All 6 Blockers, 6 Mediums, and 1 Low from the adversarial builder check were verified against the code and folded into Draft 2:
- **B1:** Removed nested `PRAGMA foreign_keys` / `BEGIN` / `COMMIT` from Step 30 `apply(db)` (handled by `SqliteStore`'s outer upgrade wrapper).
- **B2:** Guarded Step 30 on all 3 schema checks (`ambience_cadence`, `street_life_pools_json`, `'explicit_open'`), using an explicit 31-column `INSERT`/`SELECT` preserving existing values on downgrade-reopen.
- **B3:** Split `Steady` Director wording on `isSolo` so Ensemble `Steady` never fills `<narrator>` solely for ambience on pure cast dialogue turns.
- **B4:** Added `TurnEngine.regenerateLastTurn` clearing of `clonedPreState` place/deck fields after manual Scene Inspector edits or pool removal.
- **B5:** Preserved `copyWorldDefaults` keys `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }` and added `WorldsApp.#applyUpdatedCampaign` refresh.
- **B6:** Placed `ambienceCadence` in `draft.scenario.ambienceCadence` (`BuilderDraft` + `BuilderDraftState`), added `WizardCampaignFields` + post-copy `getCampaign` re-fetch in `createCampaignFromWizard`, and migrated `CampaignModal` to `ModalLayer` + `onRequestConfirm`/`isConfirmOpen` with explicit reset button labels.
- **M7–M12 & L13:** Added `poolsCustomized` tracking + `loadWorldDefaults`-independent rendering in `CampaignModal`; cleared leaked `<place>` in `clampPairedRelocation`; treated empty `<place></place>` as missing, matched raw before stripping setting hints, added `Place` to both recognised-tag lists, and spliced `<place>` right after `<setting>`; hardened `WorldDefaults.normalizePools` (empty array allowed on campaigns, symbol keys, dedup, delimiter/control/UTF-16 checks, bounds); preserved `nextLastTurn` on suppressed turns and defaulted `flashback.suspendedScene` fields in `#parseSceneState`; added `#requireIdleCampaign` on pool/cadence patches and copy route plus unknown-key `TypeError` checks on `SceneGate.evaluate` and `StreetLifeDealer`; kept `GuardReason` as `static` inside `StreetLifeDealer`.
- **Verified clean:** zero triggers/views on `campaigns` (`idx_campaigns_updated_at` is the sole index); zero missed `ContentCeiling` consumers; zero `CONTEXT_TIGHT` token impact when pools are empty; `director_gate_replan` and `FormatRepair` paths clean; `InspectorDrawer.onSaveScene` vs `#setCharacterPresence` clearing clean.
