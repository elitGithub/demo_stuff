# World defaults: what is normal in a world, and the life of its streets

Status: Draft 2 (2026-12-24), after the builder check (section 12). The operator then gave the stroke count and said to go on to the plan (W12, W13). Questions 2 to 6 of section 10 went to the operator in the plan outline, to strike. **Go-ahead 2026-12-25: "Right, build."** Nothing was struck, so the assistant's picks for questions 2 to 6 stand and this draft is what is built. Step 1's plan: `docs/superpowers/plans/2026-12-25-world-defaults-1-normal-in-campaigns.md`.

Tracked as `RP #42` Forks 8 to 11 and 32 in `docs/RP-TUNING-LEDGER.md`, where each ruling is quoted in full. The text of the three sets is the ledger's *RP #42 Genre Baselines, Revision 3*, locked by the operator. The code read behind this document is the ledger's *RP #42 World Defaults: code read for the design*. Line numbers are for the working tree at `1be2a8e`; they were mapped by a read-only helper, checked by a second reviewer and spot-checked by the assistant, and the builder confirms each before using it.

This is the first of three pieces the operator ordered on 2026-12-24: world defaults, then scene styles, then secrets, events and the world moving (`2026-12-23-world-gm-design.md`).

## 1. Why

What play showed:

- Four fresh campaigns on the same one-line premise wrote the same town: the same neighbour and baker by name, the same opening images (`GF-45`).
- *Finally Unsealed* names four coins; the Director and Narrator wrote "groats" (`GF-35`), and the operator typed the exact-coin nudge eight times (`GF-37`).
- *Everyday Ecstasy* has no lore at all. Of the operator's 14 nudges there, six said what ordinary looks like in that world.
- When the Director did add street life by itself it was "chatter about the HOA and the garbage truck's schedule", and the operator answered "Do not focus on ambience such as garbage trucks, or the neighbourhood" (*Everyday Ecstasy* `#3`, `#8`).
- What a model is handed as a list, it writes into every scene (`GF-40`).

The operator: "each director needs to know what normal is." And: "A neighbourhood isn't empty."

**Goal.** A campaign knows what is normal in its kind of world without the operator typing it, and a scene in a public place has a little life of its own that is not the same every time.

**Not goals.** A list of what is ordinary in one campaign and nowhere else, beyond editing a heading. Indoor pools (content for later). The scene sheet, the Director's turn brief and the scene-type style sheets (the second piece). Ambience from off-screen events (the third piece; it waits for the dealer built here). A screen for editing the three sets.

**It would be a failure if** street life were written into every turn; an outdoor stroke landed in an indoor scene; a default contradicted what the campaign itself says; or making a campaign failed because of a default.

## 2. Operator rulings

| # | Ruling | Fork |
|---|---|---|
| W1 | Three sets and no more: "1. Modern day: present day western country/USA. Suburban or cityscape setting. 2. Fantasy (non-scifi): medieval europe defaults with/without magic. 3. Scifi - assumed high-tech, space, robots". | 9 |
| W2 | The text of the sets is Revision 3, locked. Core lines are "assumed only where the campaign says nothing". | 9 |
| W3 | Choosing a set copies its core lines into the campaign as always-on lore, one entry per heading. To override, the operator edits that heading in the campaign; the default is untouched. A reset copies the default's line back. The street-life pool is copied too and never sent whole. | 10 |
| W4 | Magic, or a sub-genre, is a heading that can be swapped. | 10 |
| W5 | Street life is dealt only from the pool of the place the scene is in ("only deal from Village or Town when the scene is actually in one, instead of pulling Road items into a tavern scene"). | 10 |
| W6 | When a scene opens or moves, the Director names its place type from the set's own list, or says none fits. None fits deals nothing. | 11 |
| W7 | "Keep the existing indoors / outdoors flag as a simple guard so outdoor pools don't get dealt into indoor scenes, and we can add indoor pools later as content." | 11 |
| W8 | World defaults are their own data, not templates: "I'm not talking about templates I'm talking about default world info. Templates, and existing campaigns, woul dneed to be linked to it." | 32 |
| W9 | Copied, not read live: "I thikn it should keep copying it. It saves us the hassle." | 32 |
| W10 | *Finally Unsealed* and *Echoes of Eldoria* are updated to it. The operator removes and recreates the other campaigns. | 32 |
| W11 | The Director may add ambience; it is not required every turn (Fork 4). The world still has to move: "Cars hum, weather changes, people go" (Fork 5). The Narrator is handed "the few dealt strokes" (Fork 12). | 4, 5, 12 |
| W12 | Five strokes are dealt for a scene: "Let's start with ac onservative 5". | operator 2026-12-24 |
| W13 | "get on to the plan and then build it. I would feel much better playtesting than having to review this code." Read by the assistant as leave to plan from this draft, with the operator's check being the playtest of each build step. | operator 2026-12-24 |

The only number the operator has given is W12. Five of the eight pools of Revision 3 hold five strokes or fewer (Town 5; Road, Ship and Station 4; Colony 3), so with five dealt they are dealt whole, against W3's "never sent whole", until they hold more strokes. More strokes are content.

## 3. The model

**A set** is one kind of world: Modern day, Fantasy or Science fiction. It holds headings and street-life pools.

**A heading** is one short statement of what is normal: World, Money, The day, Order, Word, Mending, Strangers, What draws eyes; Fantasy adds Magic, Science fiction adds Robots, AIs and aliens. Magic has two versions, with and without.

**A street-life pool** belongs to one place type (Suburb, City; Village, Town, Road; Ship, Station, Colony) and holds a handful of short strokes ("a smith's hammer", "a delivery van"). A pool is for outdoors or for indoors.

**A campaign names its set**, or names none. When a campaign is made with a set:

1. Each heading is copied into the campaign's lore as an always-on entry that remembers which heading it is.
2. The pools are copied into the campaign.
3. From then on the campaign owns both. Editing an entry overrides that heading. A reset copies the default line back. A later change to a default reaches the campaign only through a reset.

**A lore entry can stand for a heading.** The copied entries do. So can one of the campaign's own entries, or a template's: "Coinage & Wage Baseline" can be the campaign's Money. A heading that some entry already stands for is not copied, so nothing is said twice. More than one entry may stand for the same heading; nothing forbids it.

**Defaults give way to the campaign.** The models are shown the heading entries together, under one line saying these are the world's general normal and that the campaign's other lore wins where it says otherwise (W2).

**A scene has a place type.** When a scene opens or moves the Director names it from the campaign's pools, or names none. The engine then deals a few strokes from that pool, unless the scene is indoors and the pool is for outdoors (or the other way round). The strokes are kept with the scene.

## 4. Approaches weighed

| | Approach | Outcome |
|---|---|---|
| A | The sets are their own data file. The server copies headings and pools in one place, when a campaign is made with a set and when the operator asks for it on an existing campaign. | Chosen. Every way of making a campaign ends in the same store method, and an existing campaign is linked by the same code. |
| B | The Builder merges the headings into its draft on the client, as it merges a template. | Not chosen. The plain new-campaign window and existing campaigns never pass through the Builder, so the copy would have to exist twice. |
| C | A campaign reads its set live and stores only what it overrides, as campaign rules do. | Refused by the operator (W9). |
| D | The three sets are three more World Templates. | Refused by the operator (W8). |

## 5. Data shape

### 5.1 The defaults file

A new data file beside `roleplay-rules.json`, read by a new loader built as `RuleDefaults` is (`src/store/RuleDefaults.mjs:175`), held by the store and handed to the library store the same way (`SqliteStore.mjs:1102`, 1216). Its contents are Revision 3, unchanged.

| Part | Fields |
|---|---|
| File | The sets; the words that open a copied entry's name ("World default: "); the number of strokes dealt, added in build step 4 once the operator has given it |
| Set | `key` (`modern_day`, `fantasy`, `science_fiction`), `label`, `headings`, `pools` |
| Heading | `key`, `label`, and either `text` or `variants` (each with `key`, `label`, `text`; the first is the starting choice) |
| Pool | `label` (the place type), `setting` (`indoors` or `outdoors`, the values of `SceneSetting.mjs`), `lines` |

Heading keys: `world`, `money`, `day`, `order`, `word`, `mending`, `strangers`, `eyes`, and `magic` (Fantasy; variants `with`, `without`) or `machines` (Science fiction).

Pools: Suburb, City (Modern day); Village, Town, Road (Fantasy); Ship, Station, Colony (Science fiction). All are for outdoors except Ship and Station (section 10).

A pool has no key: it is known by its label, in the file and in a campaign. Labels are unique within a set and within a campaign, compared without case, and "none" is refused as a label.

Set keys and heading keys are data, checked against the loaded file, as rule ids are. They are not enums. The loader rejects an unknown key in the file loudly.

For the plan: sets, headings and pools cross layers as readonly DTOs, one per file. The word `none` and the name's opening words are frozen constants or come from the file, never literals. The options of every select come from the sets route, and a second select appears wherever a heading has `variants`, never because the set is Fantasy.

### 5.2 Stored

| Where | Field | Meaning |
|---|---|---|
| `campaigns` | `world_default` TEXT NULL | The set's key, or none |
| `campaigns` | `street_life_pools_json` TEXT, `[]` by default | The campaign's own pools: `label`, `setting`, `lines` |
| `glossary_entries` | `world_default_heading` TEXT NULL | The heading this entry stands for |
| Scene state (`campaigns.scene_state_json`, `turns.scene_state_*_json`) | `placeType` | The label of one of the campaign's pools, or null |
| Scene state | `dealtStreetLife` | The strokes dealt for this scene, a list of strings; empty when none |
| Director plan (`turns.director_plan_json`) | `placeType` | The place type after the gate, as the plan's other gated fields are stored (`TurnEngine.mjs:6005`) |
| Director plan | `dealtStreetLife` | The strokes dealt on this turn; empty when none were |

New columns arrive by guarded add-column steps like step 25 (`SchemaUpgrades.mjs:1793-1810`) and in `schema.sql` for a new database. No index is added. The schema version rises by one from whatever is latest when this is built (27 today, `SchemaUpgrades.mjs:23`; several tests pin 27, for example `tests/flashback-store.test.mjs:291`). No row is migrated: every campaign starts with no set.

A copied entry is an ordinary lore entry: always active, category `lore`, its line as Content, named with the file's opening words and the heading's label.

### 5.3 Sent and received

| Field | Where |
|---|---|
| `worldDefault` | The wizard payload (`WizardAllowedKeys`, `SqliteStore.mjs:260`; `WizardCampaignFields`, 376), the plain create route (`CampaignCreateKeys`, `Router.mjs:290`), the campaign patch (`SqliteStore.mjs:1877`) |
| `worldDefaultVariants` (heading key to variant key, used once when copying, never stored) | The wizard payload and the plain create route only; the patch refuses it |
| `worldDefault`, `streetLifePools` | The campaign as returned; `streetLifePools` also on the patch |
| The headings that were not copied because of a name clash, by label | The response of the wizard and of the copy action; shown as a notice where the operator is. A plain create writes no lore of its own and a set's labels are unique, so nothing can clash there. |
| `worldDefaultHeading` | A lore entry, in and out (`SqliteStore.mjs:216`, `Router.mjs:4777`) |
| The sets, for the selects | A new read route beside the rule defaults route (`Router.mjs:1888-1899`) |
| Copy defaults into this campaign | A new route on the campaign |
| Reset one heading (with a variant key when the heading has variants) | A new route under the lore entry routes (`Router.mjs:4798`) |
| `placeType`, `dealtStreetLife` | Scene state as returned to the page |

## 6. How it runs

### 6.1 Making a campaign

1. The Builder's scenario section and the plain new-campaign window each get a World default select: None, then the sets. A set whose heading has versions shows a second select for it.
2. The store keeps the set's key on the campaign.
3. After the campaign's own lore is in, the store copies each heading that no entry stands for. In the wizard path this comes after the lore loop (`SqliteStore.mjs:8919-8930`), not inside `createCampaign` (1601) before it; the plan gives `createCampaign` a stated way to leave the copy to its caller.
4. A heading with versions is copied in the version chosen; when none was chosen, in the file's first.
5. If a copied entry's name is already used by one of the campaign's entries (names are unique per campaign, `SqliteStore.mjs:11676`), that heading is not copied and the response names it. Creation never fails over a default.
6. The pools are copied into the campaign.

The Zeta importer and `scripts/seed-from-export.mjs` pass no set, so their campaigns have none until the operator picks one.

### 6.2 An existing campaign

- The campaign window shows the World default select and, beside it, a button: Copy defaults into this campaign.
- Saving the select only stores the set. It copies nothing, so saving a campaign never brings back a heading the operator deleted.
- The button copies each heading that no entry stands for, and copies the pools when the campaign has none. It never overwrites anything. It is also how a deleted heading comes back.
- Changing a campaign from one set to another changes nothing the campaign holds. The operator resets the headings and the pools they want from the new set.
- A campaign with no set can still have pools, and its scenes are dealt from them. Street life follows the pools, not the set.

### 6.3 Override and reset

- The lore entry form gets a select, "Stands for world default heading": none, or any heading in the file, whatever the campaign's set. It is how one of the campaign's own entries takes a heading's place, and it can be set before the campaign has a set.
- An entry that stands for a heading shows a pill with the heading's name in the lore list (`GlossaryTab.mjs:2667-2735`).
- Reset to default, on such an entry's form, replaces the entry's Content with the default line and touches nothing else on the entry. It asks for confirmation first, since the text it replaces may be the operator's own. For a heading with versions it asks which; that is how Magic is swapped. It is offered only when the campaign's set has that heading.

### 6.4 Defaults give way (W2)

`GlossaryMatcher` shows the always-on entries that stand for a heading together, ahead of the other always-on entries, under one line saying they are the world's general normal and that the campaign's other lore wins where it says otherwise (`GlossaryMatcher.mjs:317-318` and the always-on loop at 358). Every model that is sent lore through `GlossaryMatcher` gets them this way: the Director, the Narrator and the cast. The Scribe, the book pass and the lore generator read lore entries directly and are unchanged.

The line, as built in step 1: `World defaults (the entries titled "World default"): the general normal of this kind of world. Where this campaign's other lore says something different, the other lore wins.` It names the default entries by their title because nothing marks where the group ends. The operator was shown an earlier wording on 2026-12-25 and can change it.

### 6.5 Templates

- A template's defaults may name a set (`AllowedDefaultKeys`, `WorldTemplate.mjs:89`), and a template entry may stand for a heading (`AllowedEntryKeys`, `WorldTemplate.mjs:76`). Template validation and the seed loader are handed the world defaults to check both against (`WorldTemplateSeeds.load`, called at `LibraryStore.mjs:525`).
- Both travel every path a template takes, each of which rebuilds entries from a fixed list today: the server's resolve (`WorldTemplate.mjs:958-970`, defaults at 975 to 997), the Builder's merge and its save-as-template (`BuilderWorldSection.mjs:845-856`, 1330 to 1341, 1414), the draft (`BuilderDraftState.mjs:930-953`, 1010, 1080 to 1095, 1965 to 1996), the template editor's load and save (`WorldTemplateEditor.mjs:643-652`, 1074 to 1083), and saving a campaign as a template (`LibraryStore.mjs:583-690`).
- Applying a template in the Builder sets the draft's World default when the draft has none.
- The two fantasy world templates name `fantasy`. Their three always-on entries cover ground the Fantasy set covers, and one of them spans three headings ("Law, Medicine & Urban Magic"). They are re-cut by hand into entries that each stand for one heading and keep only what the template adds. The assistant drafts the re-cut for the operator to correct; it is content, not code.
- A campaign's edited pools are not saved into a template.
- Built-in templates already in a library change only through the Library's reset of starter templates (`LibraryStore.mjs:514-565`), which overwrites hand edits to them.

### 6.6 A scene opens or moves

- The Director gets one more tag beside `<busy>` and `<setting>`: `<place>`, whose allowed values are the labels of the campaign's pools, or `none`. Its format line is built for each campaign and left out when the campaign has no pools, so it cannot live in the frozen `ClockFormatLines` (`Director.mjs:176-184`, used at 1115 and 1362); `planTurn` is handed the pools at both of its calls (`TurnEngine.mjs:5742`, 5841). The tag is optional, so the repair lines that list required tags (`Director.mjs:198`, 203) do not name it.
- It is parsed where `<busy>` and `<setting>` are (`Director.mjs:1821-1836`), matched to a pool's label without case, and put on the plan.
- `SceneGate` gates it with `#gateEnvironmentField` (`SceneGate.mjs:167-187`), fed its own two inputs: the starting value is none when the scene or the location changed and the scene's place type otherwise; a change is allowed only when the scene or the location changed. So a place type is taken when the scene opened, moved, or had none; a move with nothing named leaves none; and a clock move, an arrival or a new fact cannot change it. A value that is not one of the campaign's pools counts as nothing named and is recorded with the turn's other rejected changes.
- The Director's own next state does not carry these fields (`Director.mjs:2254-2264`). The engine puts the gated place type and the scene's strokes into every turn's next state where it puts busy level and setting (`TurnEngine.mjs:6029-6047`), or they would be lost on the next turn.
- The store's scene state normaliser returns a fixed list of fields and drops the rest (`SqliteStore.mjs:9864-9881`). Both fields are added there, in `#parseSceneState` (9890), in the default scene state (1658) and in the hand-built flashback state (6550).
- The place type and the strokes are cleared when the player's own scene header moves the scene (beside busy level, setting and facts, `TurnEngine.mjs:5524-5526`) and when the operator edits the scene's location or setting by hand (`SqliteStore.mjs:1965-1967`; the fields the operator can edit are at `TurnEngine.mjs:176-186`). The Director then names the place afresh.

### 6.7 Dealing

- The deal happens after the Director's plan is adopted and gated (the main gate at `TurnEngine.mjs:3284`, the gated plan at about 5985 to 6010), because the place type comes from that plan. It cannot sit with the encounter roll, which runs before the Director plans (`TurnEngine.mjs:5616` against 5742).
- Strokes are dealt on a turn that ends with a place type and on which the scene opened, the location changed, or the scene had no place type before. A move from one village to another deals again.
- On a turn where the scene or location changed and no place type was taken, the scene's strokes are emptied.
- The guard: nothing is dealt when the scene's setting is known and differs from the pool's. When the scene's setting is not known, the pool is dealt.
- Five strokes are drawn (W12), or the whole pool when it holds fewer, without repeats, from the campaign's copy of that pool, with the engine's injected `random` (`TurnEngine.mjs:407-448`), by a small pure dealer in `src/engine/`. The number is read from the defaults file.
- They are stored in the scene state and on the turn's plan.
- Nothing is dealt in a flashback, as encounter rolls are inert there (`TurnEngine.mjs:257-275`).
- The place type named, the guard's result and the strokes dealt go into the turn's reply-log entry. `ReplyLog.appendTurn` takes a fixed set of fields (`src/openrouter/ReplyLog.mjs:228-274`), so the record sits inside its `scene` part.

### 6.8 Who is handed the strokes

- **The Narrator, on the turn they are dealt, if it writes that turn.** The engine folds them into the Narrator's direction, as it folds in an encounter brief (`#buildNarratorDirection`, `TurnEngine.mjs:3514-3565`). The Director could not have used them on that turn: they did not exist when it planned. In an ensemble campaign the Narrator does not write every turn (`TurnEngine.mjs:6197-6207`); dealt strokes do not force it to.
- **The Director, on every later turn of the scene.** They are part of the scene state it is shown (`Director.mjs:367-405`), with one line saying they are things going on around the scene that it may bring in when a turn has room.
- **Not the Narrator on later turns, and not the cast.** A stroke returns only if the Director puts it in its direction. This is what keeps three strokes from being written into every turn of a long scene.

A beat regenerate rebuilds the Narrator's direction from the stored plan (`TurnEngine.mjs:1332-1342`), so it takes the strokes from the plan, never from the scene state, which still holds them on later turns. A full regenerate plans again and deals again.

The two prompt lines (the `<place>` instruction and the line that introduces the strokes) are written in the plan for the operator's approval.

### 6.9 The campaign's pools

The campaign window gets a Street life section: one block per place type with its label, indoors or outdoors, and one stroke per line, plus Add place type and Reset to default. Reset replaces the campaign's pools with its set's, after a confirmation. A pool the operator adds here ("Tavern", indoors) becomes a place type the Director can name in that campaign.

## 7. Hook points

### 7.1 Store

| File and line | Today | Change |
|---|---|---|
| `src/store/` (new files) | | The defaults file, its loader, the DTOs |
| `SqliteStore.mjs:1601` `createCampaign`, 861 `InsertCampaignSql` | Inserts the campaign, its rules and styles | Keeps the set's key; copies headings and pools, or leaves the copy to its caller |
| `SqliteStore.mjs:8552` `createCampaignFromWizard`, 260, 376 | Builds the campaign, then inserts lore at 8919 to 8930 | Accepts the new keys; runs the copy after the lore loop |
| `SqliteStore.mjs:1869` `updateCampaign`, allowed keys at 1877 | Patches a campaign | Accepts the set (stored only) and the pools; clears place type and strokes when a scene edit changes location or setting (1965) |
| `SqliteStore.mjs` (new method) | | Copy defaults into a campaign (6.2); reset one heading (6.3) |
| `SqliteStore.mjs:216`, 7702, 7804, 11776 | Lore entry accepted keys, create, update, mapper | Thread `worldDefaultHeading` |
| `SqliteStore.mjs:9621`, 9864, 9890, 1658, 6550 | Scene state normaliser, parser, default, flashback state | The two scene fields |
| `SchemaUpgrades.mjs:804` steps, `schema.sql:13`, 312 | | Three columns |
| `WorldTemplate.mjs:76`, 89, 542, 958 to 997; `WorldTemplateSeeds.mjs:31`; `LibraryStore.mjs:525`, 613 | Template keys, validation, resolve, seeds, save from a campaign | The heading on an entry; the set in defaults; the world defaults handed in for checking |

### 7.2 Engine

| File and line | Today | Change |
|---|---|---|
| `Director.mjs:39`, 56 to 58, 1115, 1362 | Scene tags; format lines spread into both prompts | The `<place>` tag and its per-campaign line |
| `Director.mjs:1821-1836`, 2238 | Parses `<busy>`, `<setting>`; plan fields | Parses `<place>`; `placeType` on the plan |
| `Director.mjs:367-405` | Scene state section | The scene's strokes with their one line |
| `SceneGate.mjs:226`, 265, 555 to 590 | Validates and gates busy level and setting | Gates the place type (6.6) |
| `TurnEngine.mjs:5524-5526` | The player's header clears busy level, setting and facts on a move | Clears place type and strokes too |
| `TurnEngine.mjs:5742`, 5841 | The two `planTurn` calls | Hand over the campaign's pools |
| `TurnEngine.mjs:3284`, 5933 to 5955, 5985 to 6047 | The gate, the clamped second gate, the gated plan, the next scene state | Deal after the gate; put place type and strokes on the plan and the state every turn |
| `TurnEngine.mjs:3514-3565`, 1332 to 1342 | Folds the encounter brief into the Narrator's direction, live and on a beat regenerate | Folds in the strokes dealt on that turn, from the plan |
| `TurnEngine.mjs:3034`, `ReplyLog.mjs:228-274` | Reply log | The deal's record inside `scene` |
| `GlossaryMatcher.mjs:317-318`, 358 | Always-on entries in position order | Heading entries first, under their one line (6.4) |
| `src/engine/` (new file) | | The dealer |

Not changed: `StorySlice.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`.

### 7.3 Routes and screens

| File and line | Change |
|---|---|
| `Router.mjs:290`, 2145, 2175, 2427, 4777, 4798, 1888 | New keys on create, wizard, patch and lore routes; the sets route; the copy route; the reset route |
| `public/api.mjs:583`, 593, 1598 | The same fields and the new calls |
| `BuilderScenarioSection.mjs:271-283`, `src/store/BuilderDraft.mjs:25-42`, `BuilderDraftState.mjs:930-953`, 1010, 1080 to 1095, 1892, 1965 to 1996 | The select and its version; the draft keys; the payload |
| `BuilderWorldSection.mjs:845-856`, 923, 1330 to 1341, 1414 | A template's set and its entries' headings into the draft and back out |
| `CampaignModal.mjs:735-765` and its save path at 1530 | The select; the copy button; the Street life section |
| `GlossaryTab.mjs:658-670`, 2440 to 2457, 2600, 2667, 2741, 3035 to 3045 | The heading select carried through load, edit and save; the pill; Reset to default |
| `WorldTemplateEditor.mjs:643-652`, 1074 to 1083 | The template's set and an entry's heading |

Every screen change is phone-first, shows a loading state on its round-trip, keeps Save rightmost, and confirms only the two destructive actions (the two resets).

## 8. Seam matrix

| Seam | Producer | Consumer | Persistence, migration | Templates, importers, screens | Verification |
|---|---|---|---|---|---|
| The sets | The defaults file | The copy; the selects; the reset; template validation | The file; no table | The sets route; the Builder, campaign window, lore form and template editor selects | Loader tests: the three sets load; an unknown key is refused |
| A campaign's set | The Builder, the campaign window, a template's defaults | The copy; the reset | `campaigns.world_default`; none for existing campaigns | Wizard, plain create and patch routes; importer and seeder pass none | Store and HTTP tests on all three routes; a patch stores the set and copies nothing |
| Heading entries | The copy at creation; the copy button; the operator's select on an entry; a template entry | `GlossaryMatcher`, for every reader of lore | `glossary_entries.world_default_heading` | Lore tab pill, select and reset; Builder draft; template resolve, editor and both save-as-template paths | Store tests: copied once; a heading an entry stands for is skipped; a name clash skips and is reported, and creation succeeds; reset replaces Content only; Magic swaps. Matcher tests: heading entries come first under their line |
| Pools | The copy; the Street life section | The Director's `<place>` line; the dealer | `campaigns.street_life_pools_json` | The campaign window | Store and HTTP tests; a pool the operator adds becomes a place type; a duplicate label and "none" are refused |
| Place type | The Director's `<place>` tag | `SceneGate`; the dealer | Scene state and plan JSON; the turn's before and after snapshots carry it | Returned with scene state | Director parse tests; gate tests: taken on a scene or location change, none when unnamed on a move, not changed by a clock move, an unknown value counts as nothing named; cleared by the player's header and by an operator edit |
| Dealt strokes | The dealer | The Narrator's direction on that turn; the Director's scene state after | Scene state and plan JSON | The reply log | Dealer tests with an injected `random`: count, no repeats, the guard, none fits; engine tests: dealt after the plan, carried to the next turn, taken from the plan on a beat regenerate, none in a flashback, emptied on a move, dealt again on a move within one place type |

Every test uses an isolated database. The proof on real play is the operator's: a new Modern day campaign and *Finally Unsealed* after linking.

## 9. Order of building (for the plan to settle)

Each step ships both sides of its seams.

1. The defaults file and loader; the campaign's set; the copy of headings at creation and by the button; the heading on lore entries with its pill, select and reset; the selects in the Builder and the campaign window; the heading entries shown first under their line. After this step every new campaign knows what is normal.
2. Templates: the set in a template's defaults and the heading on template entries, through every path of 6.5; the re-cut of the two fantasy templates.
3. The place type: the scene fields, the Director's tag, the gate, the clearing.
4. Street life: the pools copied to the campaign, the dealer, the strokes to the Narrator and the Director, the reply log, the Street life section. A campaign made before this step gets its pools from the copy button or the section's reset.
5. *Finally Unsealed* and *Echoes of Eldoria*: the operator first marks which of their own entries stand for a heading, then picks Fantasy and presses the copy button. The assistant prepares the list of entries and headings from their lore, which needs the operator's leave to read it or a paste of it.

## 10. With the operator

| # | Question | The assistant's pick |
|---|---|---|
| 1 | How many strokes are dealt for a scene | Answered: five (W12). A pool that holds fewer is dealt whole. |
| 2 | When the Director marks a scene empty, are strokes still dealt? The pools hold people ("children on bikes", "pilgrims") as well as things ("smoke from the thatch"). | Nothing is dealt in a scene marked empty. This is a second guard, beyond W7. |
| 3 | Is the Narrator handed the strokes only on the turn they are dealt (6.8), or on every turn of the scene? | Only on that turn, because of `GF-40` and "Do not focus on ambience such as garbage trucks" |
| 4 | Do campaigns get the Street life section (6.9)? No ruling asks for it; W3 says the pools are copied, and without the section a campaign's copy can be neither seen nor changed. The other way is to keep pools in the file, read by the campaign's set, with no section. | Keep the section: it is the only way a campaign such as *Everyday Ecstasy* gets street life of its own |
| 5 | Which version of Magic is the starting choice for a Fantasy campaign | With: both fantasy templates and both fantasy campaigns have magic |
| 6 | Ship and Station pools: indoors or outdoors | Indoors: a scene aboard is indoors, and marked outdoors they would never be dealt |

Also open, and not a question for now: whether strokes are dealt again inside one long scene (not in this build, W3: "a few dealt per scene"; to watch in play), and that pools are small (four to seven strokes), so the same strokes return across scenes of one place type (more strokes are content).

## 11. Calls made by the assistant, for the operator's read at approval

1. The copy is done by the server in one place (section 4).
2. On an existing campaign the copy is a button, not a side effect of saving, and it never overwrites (6.2).
3. The three sets live in their file and have no editing screen.
4. A copied entry is named "World default: " and the heading's label. The name is shown to the models as the entry's title.
5. Any lore entry can be made to stand for a heading by a select on its form, with or without a set, and more than one may stand for the same heading.
6. Reset replaces an entry's Content only, after a confirmation.
7. The heading entries are shown to the models first and together, under one line that implements W2. Its wording comes with the plan.
8. Changing a campaign's set changes nothing the campaign holds.
9. The place type cannot be edited by hand in this build; busy level and setting can. Editing a scene's location or setting clears the place type and the strokes.
10. A pool is known by its label; "none" cannot be a label.
11. A campaign's edited pools are not saved into a template.
12. Nothing is dealt in a flashback. Dealt strokes do not force the Narrator to write a turn it would not have written.
13. When the scene's setting is not known, the guard lets the pool through.

## 12. Builder check (2026-12-24)

A fresh reviewer (Sonnet) read Draft 1 as a builder, with the workspace laws, the ledger's rulings and the code. It raised thirteen blocking questions, four wrong or loose references, a dozen missed code paths and four conflicts with the rulings. The assistant checked its main claims against the code before acting on them.

Settled from the rulings or the code and folded into this draft: the one-entry-per-heading rule and its index were dropped, since no ruling asked for them and they could fail a campaign's creation; W2 is now implemented (6.4), where Draft 1 sent defaults with nothing saying they give way; the heading select works before a campaign has a set, which makes step 5 possible; the copy on an existing campaign became a button; the gate's inputs, the carry-forward each turn, the clearing on a header move and on an operator edit, and a move within one place type are stated (6.6, 6.7); what Reset replaces (6.3); the starting version of a heading with versions (6.1); pools known by label (5.1); the plan's place type is the gated value (5.2); the skipped-heading report (5.3); the Narrator not writing on the dealing turn (6.8); the strokes on a beat regenerate come from the plan (6.8); the missed template, draft, lore form and reply-log paths and the corrected line references (section 7).

Left with the operator: the six questions of section 10.
