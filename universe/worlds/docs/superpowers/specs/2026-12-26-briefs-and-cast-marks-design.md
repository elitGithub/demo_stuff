# Briefs and cast marks: design

Status: Draft 2, 2026-12-26 (builder check folded in, section 12). Not approved. Operator, on the proposal that came out of batch 4: "Yes, go and implement" (yes to this design; the exact texts below are shown to the operator before the first code edit).

Part of `RP #42` (scene styles, second in the order of arrival). Follows the turn brief (`docs/superpowers/specs/2026-12-25-turn-brief-design.md`) and the scene sheets (`docs/superpowers/specs/2026-12-25-scene-sheets-design.md`). Findings it answers: `GF-56`, `GF-57`, `GF-58` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`), measured in batch 4 of the Playtest Log (`docs/RP-TUNING-LEDGER.md`).

## 1. Intent

The operator wants to play without watching the prose. Batch 4 (*Echoes of Eldoria* `#61` to `#83`, the first batch on the new engine) showed the narrator and the choice of who speaks improved, and three things left:

1. The cast solve the player's question before the player looks (`GF-56`).
2. A cast writer writes about 900 characters whatever size it is given (`GF-57`).
3. Every writer in a reply restages the same instant, and each cast writer repeats its own marks: eye colour, coat, "her voice dropping into a ... cadence" (`GF-58`).

## 2. What was measured (2026-12-26, read-only, the stored plans and the reply log of `#61` to `#83`)

- **The brief is where the conclusions come from.** `#67`: "put the pieces together aloud". `#81`, after the player said he would investigate himself: "point out how the pried cellar stone ... links his wife's killer directly to what Calderon wants buried down here". The investigation sheet ("leave the conclusions for the player to draw") is in the cast writer's stage note on `#83`, and the writer still concluded; the size line tells the writer to give "what the Intent names".
- **No brief is short.** The 29 non-empty briefs to cast run 195 to 582 characters, and 28 of them hold two to four comma-joined parts ("keep ..., examine ..., and point out ... before looking to ..."). The rule asks for "(one step)" in brackets. The rule's own examples are 104 to 145 characters.
- **The beat follows the brief.** A cast beat is 2.0 to 4.8 times its brief. Briefs of up to 260 characters gave beats of about 800 on average (13 beats); briefs of 287 and more gave about 990 (14 beats). An empty brief (`#79`, size `beat`) still gave 630: that is the writer's floor for "a short paragraph".
- **`answer` is not small.** `answer` 808 on average (5 beats, 481 to 1,129), `beat` 900 (23), `scene` 1,034 (2). The `answer` line asks for "a few sentences". The Director gave `beat` to 23 of 30 cast directions; its rule calls `beat` "the ordinary turn", for every person it directs.
- **The closing menus are in the briefs.** `#67`: "asking Frost whether he wants the assassin bound and searched or heard out".
- **The restaging is asked for.** The cast writer's rule 3 says "React directly through {name}'s own senses, physical impulse, perspective, and voice"; five writers in `#61` each did, to the same flash.
- **The voice mark is the card read aloud.** Seraphina's card says "Speaking style: Clipped, formal military cadence"; her writer narrates it ("the clipped cadence of an officer", "her voice dropping into a clipped, soldier's rasp") in 6 of 12 beats.
- **The looks and the earlier phrases are sent back every turn.** Each writer's `<story_state>` carries, under "Scene facts", one line per person in the scene with every fact the book holds in force for them: 3,410 characters for Artemis, 2,382 for Seraphina, 1,857 for Faye on `#83`. They open with the looks ("eyes: Sharp slate-grey eyes ...") and go on with the model's own earlier sentences filed as lasting facts ("ability: drops from a height with the light, soundless shock of an owl taking a bough", from the prose of `#63`; "trait: drops the officer's edge and steadies a buckling man with unhurried, grounding words", from `#71`) and with states that ended scenes ago ("condition: braced between Frost's stirrup and the tower ledge, broadsword in an angled guard", from `#61`, still sent in the cellar on `#83`). This is `GF-39`, already filed under `RP #42`, not brainstormed. The Scribe's prompt already forbids all three kinds of entry (`RP #13`, `RP #26`, `RP #36`); the model files them anyway.

## 3. Goals, non-goals, anti-goals

Goals:
- A brief to a cast member or to the narrator names one thing, and never a conclusion.
- When several cast members answer in one turn, at most one of them gets more than `answer`.
- An `answer` from a cast writer is the answer and nothing around it.
- A cast writer does not show again what an earlier speaker already showed, and does not describe its own looks and voice as a matter of course.

Non-goals (this piece):
- What the book sends the writers about a person (`GF-39`). It is the data cause behind the marks; it is its own piece (section 8).
- The narrator's size lines and the Solo narrator: the narrator kept to its sizes in batch 4.
- Campaign rule texts. As ruled for the turn brief, default campaign rules are not reworded.
- The Director's examples and tagged-format lines: they stay word for word.
- A rule against closing questions (section 12, item 1).

Anti-goals:
- A quiet, empty world. The operator (2026-12-23): "A neighbourhood isn't empty." Cast still act on their wants and offer things; they do not explain the plot.
- Lengths in numbers. Fork 4 (ruled): the turn follows the moment, from the Director's brief, not as a length. No number is added.
- Rules that get over-applied. Operator: "LLMs, like you, tend to OVER apply rules." Each text is narrow and says what to do instead.

## 4. Inherited rulings

- Fork 1: a present character does not have to speak (built; held in batch 4).
- Fork 4: reply size follows the moment and comes from the Director's brief.
- Turn brief: the size and the stop outrank campaign rules that leave pacing to the writer; campaign rule texts are not reworded.
- Wave 3 F9: scene styles are mood and texture only, never brevity or stalling. No sheet text changes here.
- Player agency: the Director directs the world and the NPCs, never the player character's choices.
- Operator 2026-12-25, on the sheets: "the guide is less of a 'describe this list of things' and more 'speak in this manner'", and "if I open a chat with you and say 'hi', you'd respond 'hello'. Same for the roleplayer".

## 5. Approaches

1. **Rules on the writers only** (tell each cast writer not to conclude, not to pad). Rejected: the investigation sheet already tells the writer to leave conclusions to the player and was not followed on `#83`; the writer is also told to deliver what the Intent names.
2. **Change the brief, the share-out of sizes, and two writer lines** (this design). The Director (`google/gemini-4-argon`) kept to its size and brief format in all 12 turns, so the rule goes where it is followed; the two writer lines remove an instruction that asks for the fault (restaging) and give `answer` a meaning that is not "a few sentences".
3. **Change what the book sends the writers.** The real cause of the stored marks; larger (the story slice is read by every prompt builder and pinned by many tests) and needs its own ruling. Kept for the next piece.

Chosen: 2, with 3 next.

## 6. The texts

Four texts in three files. Nothing else changes. In B3 and B4, `{name}`, `{aside}` and `{voice}` are the placeholders the code already fills; the texts hold no other markup.

### B1. The Director's brief rule (Solo and Ensemble)

`src/engine/Director.mjs`, `Settings.BriefRule` (one constant, used at the Solo rule 7 and the Ensemble rule 7 joins). Replaces the whole constant.

Now:

> Brief: the text inside <narrator> and <direction> says, in one or two sentences, what each person it covers does or says next in substance (one step), what in the place moves this turn if anything, and where the reply stops—what is left for the player to act on (a look, a silence, something happening; it need not be a question). Naming where the reply stops is part of the brief, whatever a campaign rule says about leaving pacing to the writer. NEVER restate what the player just wrote; the writer already has the player's line.

New:

> Brief: the text inside <narrator> and <direction> says, in one or two sentences, the one thing each person it covers does or says next, what in the place moves this turn if anything, and where the reply stops—what is left for the player to act on (a look, a silence, something happening; it need not be a question). One thing is one: an answer, one act, or one point made. A brief that strings several together (does this, notes that, then offers a third) is several turns: give the first and keep the rest for later turns; only a brief of size scene holds more. Naming where the reply stops is part of the brief, whatever a campaign rule says about leaving pacing to the writer. A brief gives what a person does, says, shows or notices. What it adds up to is the player's to work out: when the player is searching, questioning or working something out, hand over what is there to be found a piece at a time, and let nobody put the pieces together or name the answer unless the player asks that person what they make of it. A campaign rule that asks for a reveal is met by something found or shown, not by a person explaining it. A person tells what they know when asked, or when they have their own reason to say it now, and then that part only. NEVER restate what the player just wrote; the writer already has the player's line.

What changed against today's text: "what each person it covers does or says next in substance (one step)" became "the one thing each person it covers does or says next"; the stop is word for word as today; the sentences from "One thing is one" to "later turns; only a brief of size scene holds more." and from "A brief gives" to "that part only." are new.

### B2. The Director shares one turn among the cast who answer (Ensemble only)

`src/engine/Director.mjs`: a new constant `Settings.TurnSizeRuleEnsembleSharing`, joined with a space after `TurnSizeRuleBody` in the Ensemble rule 7 only, so that it ends the size sentence's line; `BriefRule` follows on its own line as today. The Solo Director directs no cast and does not get it.

> When several named Cast answer in one turn they share it: at most one of them gets beat or scene, the others get answer.

### B3. The cast writer's rule 3

`src/engine/CharacterBrain.mjs`, the third line of `rulesLines`. Two sentences are added; nothing is removed.

Now:

> Build on what the Narrator and earlier speakers just established without re-inventorying the scene—do not re-list the same object counts, aromas, or room descriptions from scratch. React directly through {name}'s own senses, physical impulse, perspective, and voice. Never repeat or summarize what the player just wrote.

New:

> Build on what the Narrator and earlier speakers just established without re-inventorying the scene—do not re-list the same object counts, aromas, or room descriptions from scratch. When earlier speakers this turn have already shown what happened, do not show it again; go straight to {name}'s own part. React directly through {name}'s own senses, physical impulse, perspective, and voice. The reader already knows how {name} looks, dresses and sounds: mention a look or a garment only when it matters to this beat, and let the speaking style show in the words of the lines instead of describing the voice. Never repeat or summarize what the player just wrote.

### B4. The cast writer's `answer` size line

`src/engine/ProseGuidance.mjs`, `Settings.CharacterSizeLines[TurnSize.Answer]`.

Now:

> Turn size — answer: give only {name}'s direct answer or reaction{aside}, in a few sentences of {voice} prose in {name}'s voice. Add no new topic, offer, or hook, and stop.

New:

> Turn size — answer: give only {name}'s direct answer or reaction{aside} and nothing around it—a plain line gets a plain line back, with no more staging than the answer needs—in {voice} prose in {name}'s voice. Add no new topic, offer, or hook, and stop.

The `beat` and `scene` lines for cast, and all narrator lines, stay as they are.

## 7. Contract matrix

| Producer | Consumer | Persistence / migration | Templates, importers, UI | Verification |
|----------|----------|-------------------------|--------------------------|--------------|
| `Director.Settings.BriefRule`, `TurnSizeRuleEnsembleSharing` (rule text in the Director's system prompt) | the Director model; the format-repair and gate-replan requests send the same system prompt | none: the rule is not stored; stored plans keep their shape (`size`, `beatGoal`) | none | the whole-text pin `BriefRule` in `tests/engine.test.mjs` (about line 784, asserted for Solo at 891 and Ensemble at 894); a new pin for the sharing sentence, directly after the size body in Ensemble and absent in Solo; the rule-numbering check (about lines 897 to 906) passes untouched; the Director's format repair on the small fallback model (about line 27980) and `tests/story-drive-stage3-engine.test.mjs` still pass with the longer system prompt |
| `CharacterBrain` rule 3 | each cast writer, on play, continue, and a single beat written again | none | none | no test pins rule 3 whole today: a new whole-text pin; `PerspectiveRuleFragment` (about line 29669) is a prefix of the unchanged opening and still holds |
| `ProseGuidance.Settings.CharacterSizeLines[Answer]` | the cast writer's stage note | none: nothing stored holds a size line (a mind packet stores thoughts, next and the direction) | none | the pinned `answer` lines with and without an Intent (about lines 23834 and 23835); `CastAnswerPrefix` (28654) is a prefix B4 keeps |

No schema step, no API field, no screen.

## 8. Not in this piece: what the book sends the writers (`GF-39`)

Stated here so it is not lost. The marks have a data cause that these texts only lean against: every writer is sent, every turn, each present person's looks and every "trait", "ability", "condition" and "background" line the book has in force for them, among them the model's own earlier sentences and states that ended scenes ago, under a heading the writer is told is binding. Three rounds of tightening the Scribe's prompt (`RP #13`, `RP #26`, `RP #36`) did not stop the filing. The assistant's lean for the next piece, to be put to the operator as its own ruling: stop relying on the Scribe model and change what the story slice hands a writer about a person (looks and current state apart from the rest; play-filed traits and abilities of cast who have a card not sent to writers). Nothing of it is built here.

## 9. Left to the builder

- Test names and helper reuse inside the existing suites.

## 10. Verification in play (batch 5)

Against batch 4: briefs to cast in characters and in things named; the share of `answer` among cast directions; cast beat size on `answer` and on `beat`; briefs that hold a conclusion on turns where the player is looking into something; beats that open on an event an earlier speaker of the same turn already showed; the counts of "voice dropping", eye colour and coat per cast beat; closing lines that lay out options.

## 11. The assistant's calls, for the operator to overrule

1. When the player is looking into something, the cast hand over what is there "a piece at a time" and nobody names the answer unless the player asks that person what they make of it.
2. At most one cast member in a turn gets `beat` or `scene`; the others get `answer`. It is a rule about the share-out, not a length.
3. The sentence about looks and voice goes to cast writers only, not to the narrator.
4. Closing questions are not ruled on (section 12, item 1).

## 12. What the builder check settled (Sonnet, fresh, read-only, 2026-12-26)

Each claim was read against the code by the assistant before it was taken.

1. **Draft 1 forbade a stop "on a choice of options laid out for the player". Removed.** The Solo Director's own RIGHT example ends on one ("The baker asks whether he wants it whole or sliced. Stop on her question.", `Director.mjs` about line 1182), and a shopkeeper's either-or is plain talk. The stop sentence is today's, word for word. The closing menus of batch 4 came from two or three cast members each closing their own beat; B2 and the `answer` line ("Add no new topic, offer, or hook, and stop") leave at most one cast member per turn room for a closing question. Counted again in batch 5.
2. **B2 said one cast member "carries the turn at beat or scene", which would force a `beat` when two people answer a small remark. Now "at most one".**
3. **B3 said "start from the last thing said or done", against the stage note's "Reacting to: player" and its Intent, both written before the earlier speakers answered. Now: do not show the event again; go straight to the character's own part.** The reacting target is untouched.
4. **B3's "only when it does something in this beat" leaned against the explicit sheet ("favour the physical details that belong to this person and this moment"). Now "only when it matters to this beat".**
5. **B4's "as brief as what it answers" had no clear referent on a continue turn. Now "and nothing around it".**
6. **"One piece per turn" is now "a piece at a time"**: two people who are each asked something both answer.
7. Facts taken, nothing changed for them: the Director's examples ("Notice Frost's shock and dead phone and press him ...", "presses his price and house rules") are one act with what prompts it, 104 to 145 characters, and stay; the tagged-format lines keep "what this person does or says next in substance"; campaign rule `D10` ("In <narrator>, name what active NPCs want or press toward this turn as macro intent") stands beside the brief rule today as it will tomorrow; at `beat` a cast writer still adds "one thing of {name}'s own" to the brief's one thing, which is what `beat` means; the size rule's "it bounds every rule above" does not reach the Ensemble's "Yes, and" rule, which is numbered below it (as today; left).
8. Facts for the hand-off: directions the engine makes up itself have an empty brief and size `beat` and are outside B1 and B2; a single beat written again uses its stored direction, so a reply from before this change keeps its old multi-part brief; the Director's system prompt grows by about 800 characters, which on a model with a tight context can push out the optional scene-want lines sooner.
9. Corrected in the matrix: nothing stored holds a size line.
