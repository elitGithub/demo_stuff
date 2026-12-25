# The turn brief, and a cast member the player describes

Status: Draft 2 (2026-12-25), after a builder check against the code (six claims corrected, thirteen uncovered paths given a rule, the conflicting prompt lines named). **Approved by the operator 2026-12-25: "OK, do it."** Plan: `docs/superpowers/plans/2026-12-25-turn-brief.md`. First piece of the scene-styles work of `RP #42` (second in the order of arrival). Part 1 was put to the operator the same day and answered "OK, let's try that, then." Part 2 is a bug fix (`GF-49`) proposed the same day and not ruled. Nothing here is built.

Evidence for both parts: `docs/RP-TUNING-LEDGER.md`, "RP #42 Playtest Log", batches 1 and 2; `docs/GAMEPLAY-FINDINGS-LEDGER.md`, `GF-44`, `GF-49`, `GF-50`.

## 1. What is wrong today

1. **Every reply is the same size.** The size of a reply is a fixed range taken from the campaign's Reply Length and written into the prompt twice: in the writer's rules ("Aim for 2–3 paragraphs (~250–380 words)") and as the last line of its stage note ("Yes, and: build directly on Frost's latest move with 2–3 paragraphs (~250–380 words) ..."). A 94-character line and a 665-character line both got 1,400 to 2,000 characters. In an Ensemble campaign a cast member with its own mind gets its own range every turn it is given a direction: Bram Oakhart wrote 1,360 to 1,800 characters on each of five turns, once when the player had spoken to nobody.
2. **The writer retells the player's turn.** The Director's note to the writer ("Intent") restates what the player just did. It sits in the stage note directly above the player's own line, so the writer reads the same move twice and writes it a third time. The rule "Never repeat or summarize what the player just wrote" exists only in the Solo Narrator's rules and loses there; the Ensemble Narrator and the cast minds have no such rule.
3. **Every reply ends the same way.** The Solo stage note ends on "then pause at an opening for Frost" every turn, the Ensemble Narrator's on "leaving named cast replies and Frost's next move open", a cast mind's on "giving Frost a vivid beat to play off".
4. **Standing rules push for more on every turn**, whatever the moment: "feel free to expand the moment by 1–2 beats with lively NPC dialogue ... and fresh hooks" (`Narrator.mjs:332`), "expanding the beat" (`:339`), "room to expand ... 1–2 beats ... vivid reaction ... counter-move, or fresh hook" (`CharacterBrain.mjs:450`), and the default campaign rule "Keep replies as rich late in the story as early ... do not shrink" (`RuleDefaults.mjs:86`).
5. **A cast member the player describes by her looks comes in as a nameless walk-on** (`GF-49`): the Director is not shown what cast members look like, and the scene gate admits an absent cast member only when the player's line names her.

## 2. Rulings this rests on (not reopened)

- Fork 4 (operator 2026-12-23): the turn follows the moment, "but it should not be lengthed. it should be more like - "this is a short turn. Describe ambience and a reaction", or "go into detail about..." from the director."
- Fork 5 (same day): no blanket rule against the world moving. "Cars hum, weather changes, people go. A neighbourhood isn't empty."
- Fork 6 (same day, the operator's words played back): one opening for the player, placed last; no question in the middle and a different one at the end.
- Fork 1 (same day): "if a character or an NPC is marked present, it doesn't have to speak".
- Wave 3 F7 (2026-12-07) took a `length` field away from the Director because it made every turn short. Section 4.2 is written against that happening again.

## 3. Goals, and what this is not

- A reply is as big as the moment the player's line made, decided each turn by the Director, said in words.
- The Director tells the writer what happens next, not what the player did.
- Reply Length stays as a setting and becomes the most a turn may run.
- A cast member the player describes arrives as herself.
- Not in this piece: the prose sample that leaks props (`GF-51`), the per-scene-type style sheets (Fork 3), the scene sheet (Forks 7 and 8), what the Narrator is handed about people (Fork 12), the drift between "you" and third person. Earlier long replies stay in the history the writer sees and will pull toward their size for a few turns.

## 4. Part 1: the turn brief

### 4.1 What the Director writes

The Director already writes a note for the Narrator (`<narrator>`) and one for each cast member or walk-on who acts (`<direction to="...">`). The note for the Narrator and the note for each cast member become a **brief** with a size and a fixed content:

`<narrator size="answer|beat|scene">...</narrator>`
`<direction to="{cast}" reacting="..." size="answer|beat|scene" ...>...</direction>`

The three sizes say what the writer writes, not how many words:

| Size | What is written |
|------|-----------------|
| `answer` | Only the direct answer or reaction to what the player just did. The clerk's "Whole or sliced?" |
| `beat` | That answer or reaction, and the world moving once: one stroke of the place, or one other person doing something. |
| `scene` | A full passage: the place in detail, an exchange played out. May run up to the campaign's Reply Length. |

The text of a brief names, in one or two sentences and never as finished prose or quoted speech (as today):
1. what each person it covers does or says next, in substance, one step;
2. for `beat` and `scene`, what in the place moves, when the Director wants something to;
3. where it stops: the thing left for the player to act on, which may be a look, a silence or something happening, and need not be a question.

It never restates what the player wrote. The writer has the player's line.

Walk-ons are written by the Narrator in its one reply, so a direction to a walk-on carries no size: the Narrator's size covers the whole passage, walk-on beats included. The Narrator's size is given even when its note is empty (`<narrator size="beat"/>`).

Example, *Echoes of Eldoria* `#16` (the player buys ale, tips the serving girl, notices a woman by the hearth). Today: four beats, 2,611 characters. As briefs: Narrator, `beat`: "The girl takes the coin, a little surprised, and moves on. The woman by the hearth meets his look, gives nothing away, and returns to her bowl. Stop on her." Bram: no direction.

### 4.2 How the Director chooses

- `answer`: the player did or said one small thing that one person answers.
- `beat`: the scene simply goes on. This is the ordinary turn.
- `scene`: the player arrives somewhere, a scene opens or changes, time passes, something breaks out, or the player looks around or asks an open question about the place.
- Never smaller than the moment: someone walking into a place gets the place.
- A person is given a direction only when she has a reason to act this turn. Being present is not a reason.
- In an Ensemble turn each brief has its own size; a cast member may get `answer` while the Narrator gets `beat`.
- A continue-the-scene turn is sized by the Director like any other.
- Today's lines that tell the Director to leave pacing to the writer, to keep a direction to "1 line", and to leave `<narrator/>` empty on plain talk are reworded to fit: the brief's text may be empty, its size never.

### 4.3 What the engine does with a size

- The size is carried with the note through the scene roster (which today rebuilds each direction and would drop it) to the writer, and is stored with the Director's plan, so a single beat written again from its stored direction keeps its size.
- **No size, an unknown size, or a speaker the Director never briefed** (a hand-off to the next speaker, a direction the engine makes up for a cast member the player addressed, every direction of a turn where the Director's answer was lost): `beat`.
- When the engine itself adds an arrival, a departure, an encounter or walk-on beats to the Narrator's note, an `answer` becomes a `beat`: the world is moving in that turn.
- When the scene changed, the Narrator's size is `scene`, whatever the Director gave or forgot (added after the plan review, 2026-12-25: the one thing an earlier attempt at a Director-set length got wrong was arriving somewhere and getting a line).
- A brief that names nothing (empty, or only the engine's own "Describe the scene.") makes the writer answer the player's move, not "the Intent".
- The pacing caps are unchanged. A direction they drop is not written, whatever its size.
- Flashbacks, encounter turns and continue turns go through the same builders and are sized the same way.

### 4.4 What the writers are told

- The fixed range leaves the rules of the Narrator and of a cast member's mind. In its place: the stage note says how much to write this turn; never more than the campaign's longest reply. The longest reply is the range that writer gets today in that situation (for example the Ensemble Narrator's smaller range when cast members also answer), now read as a ceiling.
- The engine's own standing rules that push for more (section 1, item 4: the Narrator's and the cast mind's "expand" lines) are reworded so that they bind only as far as the turn's size allows: room to expand and fresh hooks belong to a `scene`.
- Campaign rules are not reworded (changed at plan time, 2026-12-25: the default rules are also what stored campaigns, the generator and the templates are matched against, so rewording them reaches far beyond this piece). Instead each writer's rules say once that the size line of the stage note outranks every rule and campaign rule that asks for more.
- The rule that calls the stage note "loose creative intent ... never a script that limits your details" is reworded: the Intent says what happens this turn and where to stop; wording, gestures and details stay the writer's.
- The last line of the stage note is chosen by the brief's size. Draft wording, the Narrator in a Solo campaign:
  - `answer`: "Small turn. Write only what the Intent names, in a few sentences. Stop where it says."
  - `beat`: "Short turn. Write what the Intent names and let the place move once. A short paragraph or two. Stop where it says."
  - `scene`: "Full turn. Play out what the Intent names in up to {range} of {voice} prose. Stop where it says."
  The Ensemble Narrator, the cast mind, the continue-the-scene variants and a turn with no Intent text get the same three in their own words.
- "Never repeat or summarize what the player just wrote" is given to the Ensemble Narrator and to the cast minds as well.
- The tone block's line "never override the paragraph and word-range length target in this stage note" becomes "never override how much this stage note asks for".

### 4.5 Reply Length

The four tiers and their ranges stay as they are. The control keeps its name and gains a help line in the campaign window and in the Builder: "The most a turn may run. The Director decides each turn how much the moment needs." No stored value changes.

## 5. Part 2: a cast member the player describes (`GF-49`)

1. In the Director's cast list, each cast member who is not in the scene gains her visible looks (the card's age, hair, eyes, height, body, face and visible features, unknown ones left out; never hidden features).
2. New rule for the Director: when the player's line describes a person whose looks fit exactly one cast member who is not in the scene, that person is that cast member. Bring her in with `<npc_return handle="{slug}" seen="{the player's words that describe her}"/>` and direct her; make no walk-on for her. When the looks fit nobody, or more than one, a walk-on as today. The Director's present rules against unprompted cast arrivals are reworded to name this as the one more way in.
3. The scene gate admits an absent cast member, besides today's reasons, when her `<npc_return>` carries `seen` and every word of it is found in the player's line (letter case, spacing, punctuation and the kind of quotation marks ignored). The check runs at both places the roster is applied today. `seen` on a remote contact is ignored.
4. A cast member who arrives this way counts as addressed by the player for the pacing cap, so her direction is not the one dropped. She was there all along: she is given the player's line of that turn like anyone present, counts as a witness of it, and is not narrated as arriving (added after the plan review: an arriving cast member is otherwise not shown the line she is supposed to answer).
4a. The rule applies to a person who is there in the scene now, not to one the player only asks about, remembers or pictures.
4b. The looks are cut to the length the summary beside them is cut to.
5. When the gate still refuses her, the correction the Director gets on its second try says so in words: quote the player's own words in `seen`, or make a walk-on.
6. Limits. The gate confirms that the Director pointed at the player's own words; whether the looks fit is the Director's judgment, and a quote as thin as "a woman" passes the gate. She speaks through her own mind and her name shows on her beats from her first line, though the player character has not heard it. A walk-on already made for her is not converted; today's way round stands (a note naming her on a regenerate, or naming her in the next line).

## 6. Producer, consumer, persistence, screens, verification

| | Part 1 | Part 2 |
|---|---|---|
| Producer | `Director.mjs`: format lines and rules for `<narrator>` and `<direction>` (Solo and Ensemble), the size rules, the no-restating rule with a wrong/right pair, the format-repair lines; parse `size`. | `Director.mjs`: cast list lines (`:1256-1275`), the rule and the reworded arrival rules (`:1299-1302`), `seen` in the `<npc_return>` format line and parser (`:500-570`), the correction text. |
| Consumer | `SceneRoster.mjs` (`applyPlan` keeps `size` on each direction, `:1747-1772`, and on the ones it makes up, `:1826`); `TurnEngine.mjs` (`#buildNarratorDirection` `:3560-3658`, `#normalizeBrainDirection` `:2616`, the hand-off `:6650`, beat regenerate `:892`, `:1194-1203`, the lost-Director fallback); `ProseGuidance.mjs` (the three stage lines per writer and variant, the ceiling wording); `Narrator.mjs` (rules `:332-343`, stage note `:432-453`); `CharacterBrain.mjs` (`:450-451`, `:535-542`); `ToneBlock.mjs:10-11`. | `SceneRoster.mjs`: `#isCastArrivalAllowed` (`:375-417`), its `npc_return` call, the pacing cap's count of addressed cast (`:1805-1851`), the correction text (`:126-139`, `:2049-2107`); both `applyPlan` call sites (`Director.mjs:2168`, `TurnEngine.mjs:3253`). |
| Persistence, migration | None. The size travels in the Director's plan, which is already stored with the turn; a stored plan without sizes is read as `beat`. No campaign rule text changes. | None. |
| Templates, importers, screens | A help line under the Reply Length control in the campaign window and the Builder. Templates and importers do not carry Reply Length. The campaign generator's opening keeps its own target. | None. |
| Verification | The suites that pin today's wording (`engine`, `solo-engine`, `rp22-hygiene`); new tests per size, writer and variant, for a missing size, an unbriefed speaker, the raise from `answer` to `beat`, and a beat written again from a stored plan. In play: batch 3 of the Playtest Log against batches 1 and 2 (reply size against the size of the player's line; retold turns; closing lines). | `scene-roster`, `engine`, `rp22-hygiene` gate tests; new tests for `seen` found, `seen` not in the player's line, the pacing cap keeping her, the correction text, and looks never including hidden features. In play: the hearth scene replayed. |

## 7. Calls made in this draft, for the operator to strike

1. The standing "expand, add hooks, do not shrink" rules stop applying to small turns. They were added in earlier waves to keep replies lively; left as they are they contradict a brief that says "write only the answer".
2. Three sizes, not two, named `answer`, `beat`, `scene`. The middle one is the ordinary turn and is where "the world keeps moving" lives.
3. A missing size, and any speaker the Director did not brief, means `beat`.
4. The Narrator's size covers the walk-ons it voices; a walk-on gets no size of its own.
5. Reply Length keeps its name and values and gains a help line saying it is now the most a turn may run.
6. The gate trusts the Director on likeness and checks only that the quoted words are the player's.
7. Looks are shown for cast who are not in the scene only.
8. A cast member who arrives by description is named on her beats at once.
