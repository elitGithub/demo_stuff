# Story drive

Date: 2026-12-05
Scope: `universe/worlds`
Absorbs: `docs/superpowers/specs/2026-11-30-roleplay-rules-design.md` (the role-play rules design). That document's
decisions and Parts 1-6 hold as written except where this document amends them (section "Amendments to the role-play
rules design"). A builder reads both.

## Why

The operator's play-test of The Unchained Princess (2026-12-05, Ensemble, built by hand in the Campaign Builder): it is
"already consistent and much better" than other AI role-play, but "it didn't drive the story forward enough". Other
platforms "push in stuff and let the player decide how to react"; Zeta "is very focused on driving conflict". What Worlds
misses is "the 'expand on player's prompt' way": in Zeta's run of the same plot, the first rounds add "ambience, world,
personality. This is stuff I feel is necessary for an immersive roleplay."

What Zeta's opening did (checked in `universe/seed-plots/zeta-plot-chat-the-unchained-princess.json`, first eight bot
turns): every push came from inside the scene. Gorv the slaver upsells on his own (the virginity price, an
examination, a mute charm) and keeps the deal once paid (he hands over the key). The narrator adds the torch, a cart
outside, two other girls who flinch at the word "mute". Mirra runs her own test ("Say please." / "No.").

What Worlds does today (checked in code 2026-12-05):
- The fixed Narrator lines ask for restraint: "brief walk-ons", "short, grounded lines", "brief, concrete sensory
  details", "avoid long static scenery dumps" (`src/engine/Narrator.mjs:221-234`). Nothing tells any stage to build on
  the player's line.
- In Ensemble, an NPC like Gorv is a bare name in `sceneState.activeWalkOns` (Director `<walkons>`). The NPC record
  with locked traits (`encounter_npcs`, `src/store/schema.sql:249-268`) exists only in Solo
  (`CampaignTypeProfile.mjs:20`, `:37`). No NPC has a personality or wants in either mode.
- The Director rewrites the time of day as free text every turn and the code takes any value
  (`Director.mjs:1041-1066`); only the day number is held from going back (`:1056`). Morning, then midnight, then
  morning again is possible.
- The encounter chance is two numbers per campaign, "1 in N" for public and for private scenes
  (`campaigns.encounter_public_odds` / `encounter_private_odds`, `EncounterRoller.mjs:137`, `:237`). Place size, time
  of day and indoors or outdoors play no part.
- Story hooks are generated and edited in Builder step 1, sent along with every later generator call
  (`CampaignBuilderModal.mjs:1210-1217`) but never put in a generator prompt (`CampaignGeneratorService.mjs:1505-1520`)
  and never saved: the create route has no hooks key (`Router.mjs:112-122`) and the campaign table has no column.
  No stage has ever seen a hook.
- Campaign style notes sit at the top of the system message (`Narrator.mjs:199-209`); the scene style text sits in the
  last message, where the model starts writing (`Narrator.mjs:278-279`; the same in `CharacterBrain.mjs`). The scene
  style text is one global text per style from Settings (`TurnEngine.mjs:1029-1034`, defaults in
  `src/store/enums/SceneStyle.mjs`), the same for every campaign. In the operator's "freeuse world" test the generic
  texts ("desire, hesitation and dominance", "the sense that something is about to break") pulled a light, absurd
  campaign into dark undertones it did not want.

## Operator decisions (2026-12-05)

1. **Where the push comes from:** first from what is in the scene (people present with their own personality, which
   the Narrator writes from); second from rolled encounters, which the code rolls and hands to the Director and the
   Narrator; third from the campaign's hooks. Outside things arrive only through the roll or a hook, never because the
   Director made them up.
2. **NPC personality:** the Director writes it when an NPC arrives, from the role and the scene, and it is saved with
   the NPC and locked like appearance, "so Gorv stays Gorv".
3. **The player's narration beats the stored personality.** Operator's example: "Gorv was sleazy, but once the gold
   was in his hands, he's not one to go back on his deal" beats a stored "Gorv is sleazy and will try to steal from
   Frost". The clashing part is replaced, not added beside it.
4. **Avoid stereotypes.** A word's usual picture must not beat what was written. Operator's examples: the AI reads
   "sleazy" as "liar"; "The mall was mostly empty, with only a handful of people" became "the horde of people walking
   around" because "mall" overruled "mostly empty".
5. **Scene facts:** the Director saves what the player states about the scene as scene facts that stay on every turn
   of the scene. They can evolve with a cause ("morning mall = mostly empty, afternoon mall = crowded").
6. **Encounter chance:** the Director judges the scene, the code rolls. The chance comes from a table, not from a
   number the model names.
7. **Time:** the code holds it. It advances only by the player ("player narration, as always, moves time"), by the
   story with a cause, or by a time roll counted "per activity and narration": talk alone does not move the clock.
   "Models have this tendency to randomly pick the time."
8. **Hooks:** kept "as open threads so it can use them whenever necessary to provide conflicts".
9. **Expansion is taught by rules** as the baseline. *Amended 2026-12-07 (Wave 4):* an optional per-campaign **Prose
   Sample** (1–2 paragraph style exemplar for `Narrator`) is supported when provided, alongside `CharacterBrain`
   few-shot `speechExamples` (Wave 3 F6).
10. **One protocol:** the expansion rules join the role-play rules list; the role-play rules design is merged into
    this one, so restraint and push are written together and tuned per campaign without code.
11. **The Director records every change** with new tags in its existing request (no extra request per turn).
12. **Tone wins, per campaign:** each campaign gets its own copy of the scene style texts, editable in the campaign
    window. The campaign's tone (style notes) and the scene style "should sit together": "Even an explicit scene can
    be done with humor" (operator's example line: "oh honey right here? Well, you owe me coffee... *eyeroll*").
13. **People who belong to the place** may be added without a roll, when the scene starts or when the player turns to
    someone, as many as the busy level fits ("A shop with no shopkeeper wouldn't make much sense in most
    scenarios"). Later arrivals come from a roll, a hook or the player.
14. **Ensemble gets NPC records** (Part A).
15. **Existing campaigns get the defaults** when the build ships.

## Goals, non-goals, anti-goals

Goals:
- NPCs present (encounter NPCs in Solo, walk-ons and strangers in Ensemble) act on a saved personality and wants, and
  the Narrator writes from them.
- What the player states about an NPC or the scene stays true until the player or a real cause changes it.
- Time never jumps or reverses at random.
- The encounter chance follows how busy the place is, day or night, and indoors or outdoors.
- The Director has the campaign's unused hooks and brings one in when the story needs conflict.
- Every Narrator and character request carries rules that ask for expansion, and the campaign's tone sits with the
  scene style at the end of the request.

Non-goals:
- Encounter Regions (who you meet by region), Large Encounter Groups, One Card per Speaker, Organizations and Factions
  Pages: each has its own ledger entry.
- Editable fixed prompt text (Major Task #2 part 1) and keyword lorebooks (part 2).
- Example passages in prompts (decision 9; amended 2026-12-07 for Wave 4 optional per-campaign Prose Sample).
- An extra model request per turn (decision 11).

Anti-goals (a build that does these fails even if it works):
- A model reply that moves the clock backwards, or sets a time of day without a cause, is applied.
- A model reply that rewrites an NPC's personality or a scene fact without passing the gate (Part H) is applied.
- An unused hook reaches the Narrator, a character, or any request other than the Director's.
- The global scene style texts reach a turn of a campaign that has its own copy.
- An outside arrival or event that neither a roll, a hook nor the player brought in. (People who belong to the place
  are not arrivals: decision 13.)

## Words

- **NPC record**: a row of `encounter_npcs` (today Solo only). After this build, both modes.
- **Personality**: three texts on an NPC record: **manner** (traits described by how they show, never bare
  adjectives), **wants** (what the NPC is after in the scene), **limit** (a line the NPC will not cross).
- **Scene fact**: a short keyed line the scene holds ("crowd: a handful of people"); a new text for the same key
  replaces the old.
- **Clock**: the day number plus a time of day from a fixed sequence.
- **Busy level**, **setting**: how busy the place is (empty, sparse, busy, packed) and indoors or outdoors; the
  Director picks them; they key the encounter table.
- **Hook**: a campaign story hook; **unused** until the Director starts it, then **started**.
- **The gate**: the code checks that decide whether a change from the Director to a locked value is applied (Part H).

## Part A: NPC personality, and NPC records in Ensemble

- `encounter_npcs` gains manner, wants and limit. The Director writes all three in `<npc_add>` when an NPC arrives,
  from its role and the scene. Sanitizing and length as the existing appearance field
  (`EncounterNpcRoster.Settings.MaxAppearanceLength`).
- The Director's instructions (fixed line, both modes): describe manner by behaviour and give the limit in words
  ("oily flattery, upsells everything; keeps a paid deal"), never bare adjectives a model will stretch.
- Today's rule 3 (`Director.mjs:548`) locks species, gender, age and appearance and lets `<npc_update>` change role,
  demeanor and status freely. Manner, wants and limit join the locked list, with one difference: the Director may
  change them through `<npc_update>`, and the gate (Part H) decides whether the change is applied.
- `demeanor` stays as it is (my call): it is the NPC's current attitude in the scene (wary, amused, hostile), which
  changes freely; manner is the stable personality. Existing Solo rows get empty manner, wants and limit; the Director
  fills them on the NPC's next `<npc_update>`, which the gate treats as a new value (Part H).
- The active NPCs' personality reaches the Narrator and the Director in the existing `<active_encounters>` block
  (`EncounterNpcRoster.formatActiveBlock`). Characters (Ensemble) see an NPC's name, role, appearance and manner,
  what can be observed, never its wants or limit (my call: characters know only what they witnessed).
- **Ensemble gets NPC records** (ruled 2026-12-05): walk-ons and rolled strangers become NPC records
  with the same tags Solo uses (`<npc_add>`, `<npc_update>`, `<npc_leave>`, `<npc_stay>`, `<npc_return>`), replacing
  `<walkons>` and `sceneState.activeWalkOns`. Rolled absent cast members (`targetKind: cast`) are unchanged.
  `activeWalkOns` has 27 readers in `Director.mjs`, `SqliteStore.mjs`, `public/app.mjs` and
  `public/components/InspectorDrawer.mjs`; the plan maps each one.
- Who may be added without a roll (decision 13), in both modes: people who belong to the place, when the scene starts
  or when the player turns to someone, as many as the busy level fits. This replaces Solo rule 2's "do not invent
  unprompted NPCs" (`Director.mjs:549`) and widens Ensemble rule 4 (`Director.mjs:775`) for these people only.

## Part B: scene facts

- The scene state holds a list of scene facts, each a key and a text.
- The Director records a fact when the player's text states something about the scene (decision 5) and may add facts
  of its own when the scene introduces them.
- A new text for an existing key replaces it; the Director can also drop a key. The gate (Part H) decides.
- On a scene change, facts are cleared unless the Director carries a key over in the same reply (as `<npc_stay>` does
  for NPCs).
- Facts reach the Director, the Narrator and every character on every turn of the scene, in the scene state block.
- Fixed line for the Narrator and characters: scene facts are binding; a word's usual picture never beats them.

## Part C: time

- The clock is a day number and a time of day from a fixed sequence of eight steps (ruled 2026-12-06): Dawn,
  Morning, Noon, Afternoon, Dusk, Evening, Night, Midnight. After Midnight comes Dawn of the next day: the day number
  goes up on that step, so Midnight belongs to the day it ends (my call).
- It only moves forward. Three causes:
  1. **The player**: the player's text moves time ("the next morning", "hours later"); the Director reports the new
     clock with cause `player`.
  2. **The story**: travel, sleep, a long wait; the Director reports the new clock with cause `story` and a short
     reason.
  3. **The time roll**, counted per activity and narration (ruled 2026-12-05): the Director reports how many
     activities the turn holds (someone does something that takes time: walking somewhere, eating, haggling, a
     fight); pure talk counts none; a narration turn (`TurnMode.Narrator`, the player lets the story run) counts at
     least one. After the Director's reply, the code rolls "1 in N" once per counted item; each hit moves the clock
     one step. The Narrator's and characters' requests show the resulting clock ("the clock moves to Evening this
     turn") so the prose shows it. N: 1 in 4 per item (ruled 2026-12-06: with eight steps a full day takes about 32
     counted items when neither the player nor the story moves time), stored and edited per campaign beside the
     encounter table, with that default in the defaults file.
- The player's narration moves time as always (cause 1); the roll is in addition to it.
- The code applies a reported clock only if it is later than the current one and carries a cause. A time of day
  outside the sequence, an earlier time, or a change without a cause is ignored. The `<scene>` line keeps its shape;
  its time part becomes a value of the sequence.
- The Director's request shows the current clock, and the fixed line: time moves only for these causes.
- No model other than the Director can move the clock.
- When the time roll moves the clock and the Director also reports a later clock with a cause, the later of the two
  applies; they do not add up (accepted 2026-12-06).
- Starting value: the Builder's opening time field and the generator's opening time become a choice from the
  sequence; the store's default stays Morning (`SqliteStore.mjs:685`). Existing free-text values are read as the step
  with the longest name they contain, case ignored ("Late afternoon" is Afternoon, not Noon; "midnight" is Midnight,
  not Night), else Morning (accepted 2026-12-06; longest name is my call, since "afternoon" holds "noon" and
  "midnight" holds "night"). Every place that shows the time (history lines, the Scribe, the Solo scene line) shows
  the step's label.
- Regenerate re-rolls the time roll, as it re-rolls the encounter roll today (accepted 2026-12-06). The clock, scene facts, busy
  level and setting live in the scene state, so the turn's existing `sceneStateBefore` snapshot restores them on
  regenerate and delete; personality lives on NPC records, restored by the existing `encounter_npcs_before_json`
  snapshot, which Ensemble now uses too.

## Part D: the encounter table

- Each turn the Director reports the busy level (Empty, Sparse, Busy, Packed) and the setting (Indoors, Outdoors).
  They are kept in the scene state and pass the gate (Part H).
- When no busy level or setting exists yet (a new campaign's first turn, existing campaigns), the roll uses today's
  public or private odds (my call). The two odds columns therefore stay, as that fallback.
- The table gives a "1 in N" chance for each busy level, setting and light (Day, Night): 16 values per campaign, the
  same form as today's odds (0 means never). Light comes from the clock: Evening, Night and Midnight count as Night;
  Dawn to Dusk count as Day (ruled 2026-12-06).
- The roll at the start of a turn uses the scene as it stood when the turn began. It replaces the two odds numbers in
  `EncounterRoller.rollEncounter` and `rollSoloEncounter` (`TurnEngine.mjs:954-971`); what is rolled after a hit
  (cast or stranger in Ensemble, slots in Solo) is unchanged. The public/private scene type keeps its other uses.
- The table lives in the campaign's encounter config (`campaigns.encounter_config_json`), with defaults in the
  defaults file (Part F). It is edited where the encounter config is edited today: Builder step 4 and the Encounters
  tab. Default values (operator's go 2026-12-05, "that's a start"), "1 in N" per turn:

  | Busy level | Indoors, day | Indoors, night | Outdoors, day | Outdoors, night |
  |---|---|---|---|---|
  | Empty | 30 | 40 | 20 | 30 |
  | Sparse | 15 | 20 | 12 | 15 |
  | Busy | 8 | 12 | 6 | 10 |
  | Packed | 5 | 6 | 4 | 5 |

## Part E: hooks

- Hooks are saved with the campaign: the Builder sends its step 1 hooks on create; the create route accepts them; the
  campaign window shows the list and lets the operator add, edit and remove hooks, on campaigns made before this too.
- Each hook is unused or started. The Director's request lists the unused hooks with their ids, with the fixed line:
  bring one in when the story needs conflict or one fits where the story is; leave the player free to answer.
- The Director starts a hook with a tag naming its id; the code marks it started and stops sending it. From then on
  the hook is ordinary story: in Ensemble the Scribe files it in the book as it files anything else.
- An unused hook goes to no request but the Director's. It is not put in the book's threads: a thread written into the
  book from the start is visible to every character (`StorySlice.mjs:800-806`), so a hook such as "a rival buyer is
  hunting Mirra" would reach Mirra before it happened.
- A turn that started a hook and is regenerated or deleted returns the hook to unused (as the Scribe log withdraws a
  removed turn).

## Part F: the rules protocol

The role-play rules design's defaults file, per-campaign copy and campaign window (its Parts 1-3) are the protocol.
This build adds rules to that list and revises some drafts; the operator reviews the wording here before the plan.

New rules:

| Id | Stages | Title | Text (draft) |
|---|---|---|---|
| D9 | director | Push when quiet | When the scene goes quiet or circles, push: a present NPC acts on their wants, or an unused hook comes in as conflict. Leave the player free to answer. |
| D10 | director | Name the NPCs' moves | In `<narrator>`, say what the NPCs present want this turn and what they do about it. |
| N12 | narrator | Build on the player's line | Take what the player just wrote and build on it: show how the place and the people present answer it. |
| N13 | narrator | Texture | Every reply adds a concrete sensory detail of the current place and a detail of the world (customs, prices, objects, other people) that fits the scene. |
| N14 | narrator | NPCs act | NPCs present act on their manner and wants without being asked: they offer, demand, haggle, interrupt, refuse, within their limit. |
| W1 | director, narrator, character | Words are not stereotypes | What was written beats a word's usual picture: "mostly empty" means few people, even in a mall; a sleazy merchant is not a liar unless shown to be. |

Revised drafts:

| Id | Change |
|---|---|
| D7 | "Plot from choices": now "The plot comes from the characters' and the player's choices, the people present, rolled encounters and the campaign's hooks: no single path the player must take, no stock events (a jealousy scene, nursing someone, accidental contact) as filler." ("no forced drama" is dropped: hooks bring conflict.) |
| C3 | "Initiative": now "Take initiative from your own goals: raise topics, make plans, test people, act, so the player has something to answer, without deciding anything for the player." |

Fixed lines rewritten (not switchable; the restraint they carried moves into switchable rules where it is still
wanted): in `Narrator.mjs:221-234`, "brief walk-ons", "short, grounded lines", "brief, concrete sensory details" and
"avoid long static scenery dumps" lose their length words. Draft for the scenery clause in both modes: "Pair action
and dialogue with concrete sensory detail of the current moment; no static scenery paragraph that stops the action."

The rest of the role-play rules list (D1-D8, N1-N11, C1-C12, the style rules) stays as drafted. D1 ("No unrolled
events") and N11 stay: outside events come only from a roll or a hook (decision 1).

## Part G: tone and scene style per campaign

- On creation, a campaign gets its own copy of the scene style texts, copied from the global Settings texts, which
  become the defaults for new campaigns. After creation, the campaign's copy is the only source for its turns.
- The campaign window shows the style texts beside the rules, each editable.
- In the Narrator and every character request, one block at the end of the request (where the scene style text is
  today) holds, together: the campaign's style notes, the effective scene style's text from the campaign's copy, and
  the style rules for that style, with the fixed line: "The campaign tone governs how this scene style is written."
  The style notes move there from the system message (not sent twice).
- The Director keeps its style notes as today; it picks the style.

## Part H: the gate

The code decides whether a Director change to a locked value is applied:
- **Clock**: Part C.
- **Scene facts**: applied when the scene changed this turn, or the clock moved this turn, or the player's text on
  this turn shares a content word with the new text (same tokenizing as `GlossaryMatcher`). Otherwise ignored. (My
  call: the player's word is the only evidence code can check that the player stated it.)
- **Busy level and setting**: these are picked from a list, so a word check cannot apply. Applied when the scene
  changed, the place in the `<scene>` line changed, the clock moved, an encounter or hook came in, or a scene fact
  passed the gate on this turn (my call). Otherwise ignored, so the chance does not drift on the Director's whim.
- **NPC personality**: applied when the player's text on this turn names the NPC (its name, or a word of its handle or
  role). Otherwise ignored.
- **New records** (a new NPC, a new fact key, the first busy level of a scene): applied as today; the lock starts once
  a value exists.
- Ignored changes are logged where the Director's misses are logged today; the turn goes on.

## Amendments to the role-play rules design

- Decision 5 ("the saved scene style texts are not touched") is reversed by Part G.
- Non-goal "Rewriting the existing fixed prompt lines ... except Part 5" is widened by Part F's fixed-line rewrite.
- Part 4: style rules go in the end block of Part G with the tone and the style text, not in the system-message rules
  block. Core rules stay where Part 4 puts them.
- "The rules" gains Part F's new and revised rules.

## Existing campaigns

Ruled 2026-12-05 (replaces the role-play rules design's decision 6): when the build ships, every existing campaign
without a copy gets the defaults copied in (rules all on, scene style texts from the global Settings texts, the
encounter table). Clock values are read as Part C says.

## Approaches

Where the push comes from:
1. Inside the scene only (people present, texture). Ruled out by the operator: rolled encounters and hooks push too.
2. **Scene, rolls and hooks** (chosen): outside things only through the code's roll or a hook.

Who records the changes:
1. **The Director, with new tags in its existing request** (chosen): no added request or wait; its prompt grows.
2. A separate request before the Director: more focused, one more call and more wait per turn.

How expansion is taught:
1. **Rules** (chosen): few tokens; telling is weaker than showing.
2. Rules plus example passages from Zeta exports: strong on style, risks copied words, costs tokens every turn. Kept as
   a later experiment.

How tone wins:
1. Move the style notes to the end: cheap; the generic texts stay beside them.
2. **Per-campaign scene style texts, sitting with the tone** (chosen).

## Order of building (my proposal)

1. Rules protocol and tone (the role-play rules design plus Parts F and G).
2. Clock (Part C).
3. Scene facts, busy level, setting and the encounter table (Parts B and D) with the gate (Part H).
4. NPC personality and Ensemble NPC records (Part A).
5. Hooks (Part E).

## Open questions (operator)

1. RULED 2026-12-05: the encounter table defaults in Part D.
2. RULED 2026-12-05: the time roll counts per activity and narration (Part C). RULED 2026-12-06: its N is 1 in 4;
   the clock has eight steps (Dawn, Morning, Noon, Afternoon, Dusk, Evening, Night, Midnight); Dusk counts as Day
   light (Part D); the later of roll and Director wins, old free-text times are mapped, and Regenerate re-rolls.
3. RULED 2026-12-05: existing campaigns get the defaults (rules, scene style texts, table) copied in when the build
   ships; this replaces the role-play rules design's decision 6. The operator also removes and reimports the test
   campaigns.
4. RULED 2026-12-05: Ensemble gets NPC records (Part A).
5. RULED 2026-12-05: people who belong to the place (the slaver in his hall, a shopkeeper, a passer-by on a busy
   street) may be added by the Director without a roll, but only when the scene starts or when the player turns to
   someone, and only as many as the busy level fits. Anyone who arrives later comes from a roll, a hook or the player.
   A place without its usual people (an automated shop) is a setting the campaign states, not a rule.

## Related ledger items

- Narrator Dialogue Task 3 (a Narrator length word) touches the same Narrator lines as Part F.
- Encounter Regions will key the table by region; Large Encounter Groups changes what a hit rolls.
- Major Task #3's walk-on promotion wizard reads `activeWalkOns`; after Part A it reads NPC records.

## Known limits

- Rules, personality, facts and hooks add tokens to every request that carries them.
- The gate checks words, not meaning: a player sentence that shares a word with a model's change lets it through.
- The Director may still miss a tag; the turn goes on with the old values.

## Security and code laws

- Hooks, rule texts, style texts and table values are validated on the server; campaign identity comes from the
  route. Text reaches the page through DOM text nodes only.
- Enums for time of day, busy level, setting, light and hook state, with `label()`; DTOs between layers; no magic
  strings; the project code laws in `/var/www/demo_stuff/CLAUDE.md` apply to tests too.

## Tests

Tests use isolated databases only. They try to break:
- the clock: backwards, a time outside the sequence, a change with no cause, Midnight to Dawn crossing the day, the time
  roll with zero, one and several counted activities, a narration turn counting at least one, a roll and a Director
  cause on the same turn (the later wins), a regenerated turn;
- the gate: a fact, busy level, setting or personality change with and without a matching player word, on a scene
  change, on a clock move, on a narrator-mode turn;
- the table: every cell reached, 0 means never, the roll using the scene as the turn began;
- hooks: create with hooks, edit and remove, unused hooks in the Director request only, start, start of an unknown or
  already started id, regenerate and delete returning a hook, a campaign with none;
- NPC records in Ensemble: add, update, leave, stay, return, personality in `<active_encounters>`;
- tone: the end block with notes, style text and style rules; the campaign copy beating changed global texts; style
  `none`; style notes sent once;
- the role-play rules design's own test list.
