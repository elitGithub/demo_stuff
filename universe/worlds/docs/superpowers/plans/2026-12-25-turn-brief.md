# The Turn Brief, and a Cast Member the Player Describes - Implementation Plan

**Date:** 2026-12-25
**Goal:** A reply is as big as the moment the player's line made: the Director gives each writer a brief with a size, the writers write to it, Reply Length becomes the ceiling. A cast member the player describes by her looks arrives as herself.
**Spec:** `docs/superpowers/specs/2026-12-25-turn-brief-design.md` (Draft 2, approved by the operator 2026-12-25: "OK, do it."). Where a task below differs from the design, the task wins.
**Status:** texts written by the assistant; task steps drafted against the code; **adversarial plan review (Opus) done 2026-12-25: three blockers, six mediums, five text conflicts, all folded in** (the texts above and "Corrections after the adversarial plan review"). Build in progress, task by task.

All paths are relative to `/var/www/demo_stuff/universe/worlds/`. Line numbers are for the working tree at commit `08d6fdb`; the builder confirms each and finds places by name.

## New files

- `src/store/enums/TurnSize.mjs` (beside `TurnMode` and `TurnDuration`): the three sizes, TitleCase cases, `label()`, and the default.

No other new file. New tests go into the existing suites named in each task.

## Global constraints (bind every task)

- No database access: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers.
- The builder runs no test and does not start the app; the orchestrator runs the suites one file at a time under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 300 node --test tests/<file>`.
- Git is read-only. Every file change goes through Edit or Write. No file is deleted. No dependency is added.
- Code laws: one declaration per file; tag-only docblocks (`@param`, `@returns`, `@throws`, `[optional]`); braces always; no single-letter or `_` names; no magic strings or numbers outside frozen settings (tests included); no private method with one caller; no single-use wrapper; no default on a parameter every caller passes; no unused symbol; no verbatim repeat inside a class or across classes; no swallowed errors; unknown option keys rejected with `TypeError`.
- Every prompt text below is used exactly as written here (placeholders in `{braces}` are filled by the code as today's lines are). A builder who finds a text that cannot work as written stops and reports; it does not reword.
- No campaign rule text changes (`src/store/RuleDefaults.mjs` is not touched).
- `universe/worlds2/` is never read or changed.

## The sizes

| Value | Meaning |
|-------|---------|
| `answer` | only the direct answer or reaction to what the player just did |
| `beat` | that answer or reaction plus the world moving once; the ordinary turn; **the default** for a missing or unknown size and for any speaker the Director did not brief |
| `scene` | a full passage, up to the range the writer gets today for the campaign's Reply Length |

A size is read from the Director's reply trimmed and lower-cased; anything that is not one of the three is the default.

## Exact texts

`{player}`, `{name}`, `{voice}`, `{target}` stand for what the same lines use today (the player's short name, the character's name, the stage or rule voice, the range for the campaign's Reply Length in that situation).

### T1. Director: the size rule (joined onto the rule that describes `<narrator>` in Solo, onto the responder rule in Ensemble; the opening sentence differs by mode, the rest is one frozen setting)

Opening sentence, Solo:
> Turn size: every `<narrator>` carries size="answer|beat|scene", which says how much the reply holds.

Opening sentence, Ensemble:
> Turn size: every `<narrator>` and every named-Cast `<direction>` carries size="answer|beat|scene", which says how much that reply holds.

The rest, both modes:
> answer = only the direct answer or reaction to what the player just did. beat = that answer or reaction plus the world moving once (one stroke of the place, or one other person doing something); this is the ordinary turn. scene = a full passage (the place in detail, an exchange played out), for when the player arrives somewhere, a scene opens or changes, time passes, something breaks out, or the player looks around or asks an open question about the place. Never pick smaller than the moment: someone walking into a place gets the place. The size is yours to set each turn: it bounds every rule above that asks to build forward or add fresh beats, and it outranks any campaign rule that leaves pacing to the writer.

### T2. Director, both modes: the brief rule (one frozen setting, placed directly after T1)

> Brief: the text inside `<narrator>` and `<direction>` says, in one or two sentences, what each person it covers does or says next in substance (one step), what in the place moves this turn if anything, and where the reply stops—what is left for the player to act on (a look, a silence, something happening; it need not be a question). Naming where the reply stops is part of the brief, whatever a campaign rule says about leaving pacing to the writer. NEVER restate what the player just wrote; the writer already has the player's line.

### T3. Director, Solo rule 7 (replaces today's rule 7)

> 7. Always emit `<pacing>narrator_only</pacing>` and a `<narrator size="answer|beat|scene">` brief—leave specific gestures, props, and phrasing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside `<narrator>`. NEVER emit `<direction>`, `<walkons>`, or `<offscreen>`.

### T4. Director, Solo format line for `<narrator>` (replaces today's; the existing WRONG/RIGHT pair about quoted dialogue stays, with `size="beat"` added to its RIGHT tag; the pair below is added after it)

> `<narrator size="answer|beat|scene">{brief: what active NPCs do or say next in substance, what in the place moves, where the reply stops; NEVER restate the player's own move; NEVER write quoted dialogue ("...") or finished prose}</narrator>`
> WRONG `<narrator>`: Frost steps up to the counter and asks the baker for a loaf of the dark rye.
> RIGHT `<narrator size="answer">`: The baker asks whether he wants it whole or sliced. Stop on her question.

### T5. Director, Ensemble format line for `<narrator>` (replaces today's; its WRONG/RIGHT pair stays, with `size="beat"` added to its RIGHT tag)

> `<narrator size="answer|beat|scene">{brief, OPTIONAL text: fill ONLY when location or time changed, a physical world event or magic effect occurred, walk-ons act/arrive/depart, or <pacing> is narrator_only; leave the text empty on pure cast-to-player dialogue or banter in an established room with no walk-ons or environmental shifts, but ALWAYS give the size (<narrator size="beat"/>); direct specific active or remote walk-ons via <direction to="{handle}"> instead; leave specific gestures and phrasing to the Narrator; NEVER restate the player's own move; NEVER put cast reactions, dialogue, or replies here—even under an anonymous label like "the stranger" or "the woman"—and NEVER write quoted dialogue ("...") or finished prose}</narrator>`

### T6. Director, Ensemble format line for `<direction>` (replaces today's)

> `<direction to="{slug-or-handle}" reacting="{slug-or-handle or player}" size="{answer|beat|scene; named Cast only}" refs="{optional comma-separated RF#,RM# codes}" focus="{optional short relational/emotional tone cue}">{brief: what this person does or says next in substance and where their beat stops; NEVER restate the player's own move; leave phrasing and gestures to the character or Narrator}</direction>`

### T7. Director, Ensemble: one sentence appended to the responder rule (both variants of rule 5)

> Outside full_group, give a `<direction>` only to someone with a reason to act this turn—spoken to, acted upon, or with something of their own to do now; being present is not a reason.

### T8. Director, the repair-line lists: one line appended to each

Solo:
> Keep size="answer|beat|scene" on `<narrator>`.

Ensemble:
> Keep size="answer|beat|scene" on `<narrator>` and on each named-Cast `<direction>`.

### T9. Narrator rules, Solo

Rule 1 (replaces today's):
> 1. Role & "Yes, and": You bring the world, active NPCs, and walk-ons to life while the player controls {playerRef}. Embrace "yes, and"—accept what the player just introduced and take it forward. How far is set by this turn's size in [Stage note]: only a turn of size scene has room to expand with extra beats, props, and fresh hooks.

Rule 3 (replaces today's; `{hint}` is today's second-person hint):
> 3. Prose style & size: Write continuous {voice} book prose with double-quoted ("...") dialogue woven naturally into action (for example, {example}). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. The Turn size line of [Stage note] says how much this turn holds; it outranks every rule and campaign rule that asks for more, and a reply never runs past {target}.{hint}

Rule 5 (replaces today's):
> 5. Stage note: The Intent in [Stage note] says what happens this turn and where to stop; the wording, gestures, and details are yours. Never echo it as prose.

Rule 4 is unchanged (it already holds "Never repeat or summarize what the player just wrote").

### T10. Narrator rules, Ensemble

Rule 1: the clause `ground the room with vivid sensory texture, expanding the beat with grounded props and movement` becomes `ground the room in sensory texture as far as this turn's size in [Stage note] allows`. The rest of rule 1 is unchanged.

Rule 4: the sentence `Treat [Stage note] as loose creative intent for this turn, not prose to echo.` becomes `The Intent in [Stage note] says what happens this turn and where to stop; never echo it as prose. Never repeat or summarize what the player just wrote.` The rest of rule 4 is unchanged.

Rule 5 (replaces today's):
> 5. Prose style & size: Write continuous {voice} book prose with double-quoted ("...") dialogue (no Name: speaker prefixes inside prose and no *asterisk* stage-direction blocks; use @Name: / @: on its own line only to switch between scene narration and walk-on beats). The Turn size line of [Stage note] says how much this turn holds; it outranks every rule and campaign rule that asks for more, and your part never runs past {target}.{hint}

### T11. Narrator stage note, last line, Solo

Player turn:
> Turn size — answer: write only what the Intent names, in a few sentences of {voice} prose, and stop where it says. Add no other event, person, or hook.
> Turn size — beat: write what the Intent names and let the place move once, in a short paragraph or two of {voice} prose, and stop where it says.
> Turn size — scene: play out what the Intent names in up to {target} of {voice} prose, with NPC dialogue and grounded world follow-through, and stop where it says.

Continue, the player not written: each of the three above is preceded by `Continue the scene from the previous beat. ` and followed by ` Do not speak, act, or decide for {player}.`

Continue, the player included: each of the three is preceded by `Continue the scene from the previous beat. ` and followed by ` Weave in a brief, natural in-character reaction or short response (1–2 sentences) from {player} grounded in their voice.`

### T12. Narrator stage note, last line, Ensemble (`{tail}` is ` Leave named cast replies and {player}'s next move open.`)

Player turn:
> Turn size — answer: write only what the Intent names (any walk-on beats included), in a few sentences of {voice} prose.{tail}
> Turn size — beat: write what the Intent names (any walk-on beats included) and let the room move once, in {span} of {voice} prose.{tail}

`{span}` is `a short paragraph` when cast members also answer this turn (the Narrator's ceiling is then as small as one paragraph) and `a short paragraph or two` when the Narrator writes alone.
> Turn size — scene: play out what the Intent names in up to {target} of {voice} prose total (room texture plus any walk-on beats in the scene).{tail}

Continue, the player not written: preceded by `Continue the scene from the previous beat. `; `{tail}` becomes ` Do not speak, act, or decide for {player}; leave named cast replies and {player}'s next move open.`

Continue, the player included: preceded by `Continue the scene from the previous beat. `; `{tail}` becomes ` Weave in a brief, natural in-character reaction or short response (1–2 sentences) from {player} grounded in their voice, leaving named cast replies and {player}'s next move open.`

### T13. When nothing was named (any Narrator variant, any size)

Applies when the Intent is empty, and also when it holds only the engine's own default line (`Describe the scene.`), which names nothing for this turn: `what the Intent names` reads `the direct answer or reaction to {player}'s latest move` on a player turn and `what follows from the previous beat` on a continue turn; `stop where it says` reads `stop there`.

### T14. Cast mind rules

First rule (replaces today's):
> Play "yes, and" in character: accept what just happened and answer it as {name} would—even when {name} resists, challenges, or sets terms. How far the exchange moves is set by this turn's size in [Stage note]: only a turn of size scene has room for extra beats, counter-moves, or a fresh hook.

Second rule: its last sentence `Aim for {target}.` becomes `The Turn size line of [Stage note] says how much this turn holds; it outranks every rule and campaign rule that asks for more, and a reply never runs past {target}.` The rest is unchanged.

Third rule: one sentence appended: ` Never repeat or summarize what the player just wrote.`

### T15. Cast mind stage note, the size line (replaces the "Yes, and: react directly ..." line; the "Continue scene: ..." line that may follow it is unchanged)

> Turn size — answer: give only {name}'s direct answer or reaction (what the Intent names), in a few sentences of {voice} prose in {name}'s voice. Add no new topic, offer, or hook, and stop.
> Turn size — beat: give {name}'s answer or reaction (what the Intent names) and one thing of {name}'s own—a move, a remark, a look—in a short paragraph of {voice} prose, and stop where the Intent says.
> Turn size — scene: play {name}'s part out in up to {target} of {voice} prose—build on established scene details through {name}'s own perspective without re-inventorying the room—and stop where the Intent says.

When the Intent is empty: `(what the Intent names)` is left out and `stop where the Intent says` reads `stop there`.

### T16. Tone block, the length line (replaces today's)

> Scene style and campaign tone steer mood, diction, and emotional texture only—never override how much this stage note asks for.

### T17. Reply Length help line (campaign window and Builder, under the control)

> The most a turn may run. The Director decides each turn how much the moment needs.

### T18. Director cast list, a cast member who is not Present (appended to her line before `| summary:`)

> ` | looks: {the card's age, hair, eyes, height, body, face and features, in that order, each through the card's own request value, unknown ones left out, joined by "; "}`

Left out entirely when every one of them is unknown. `hiddenFeatures` is never read here.

### T19. Director, Ensemble: the described-cast rule (a new numbered rule after rule 4; later rules renumber)

> Described cast: when CURRENT TURN INPUT describes a person who is there in the scene now (not one only asked about, remembered, or pictured) and whose looks fit exactly one Cast member listed with looks: and presence absent, that person IS that Cast member and has been there all along—bring them in with `<npc_return handle="{slug}" seen="{the player's exact words that describe them}"/>`, give them a `<direction>`, and do NOT `<npc_add>` a walk-on for them. When the looks fit nobody, or more than one, use a walk-on.

In rule 1 the parenthesis `(only on explicit arrival, scene transition, player/OOC cue, or accepted encounter)` becomes `(only on explicit arrival, scene transition, player/OOC cue, accepted encounter, or a described match under the Described cast rule)`.

In rule 4 the words `neither CURRENT TURN INPUT nor oocNudge explicitly brings them in` become `neither CURRENT TURN INPUT nor oocNudge explicitly brings them in or describes them (Described cast rule)`.

### T20. Director format line for `<npc_return>` (replaces today's)

> `<npc_return handle="{slug-or-handle}" seen="{only for an absent Cast member the player described: the player's exact describing words}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}"/>`

### T21. Gate correction, one sentence appended when a rejected roster action is an unprompted cast arrival

> The one exception to the listed handles: an absent Cast member the player described as there in the scene. Bring them in by quoting the player's exact describing words in seen="..." on `<npc_return>`; if you cannot, use `<npc_add>` for a walk-on.

## Corrections after the adversarial plan review (2026-12-25)

These bind the tasks below. Where a task step says otherwise, the correction wins. The texts T1, T2, T7, T9, T10, T12, T13, T14, T19 and T21 above already carry the review's wording changes.

1. **A brief that names nothing (Task 2).** `TurnEngine#buildNarratorDirection` returns `Readonly<{direction: string, size: string, named: boolean}>`. As first built, `named` was false when the Intent was empty or held only the engine's own default line (`Describe the scene.`). **Changed by Task 2's fix round 1 (2026-12-25), which this item now describes: the engine no longer writes the default line at all; `named` is true exactly when the Director gave a note, the engine added an arrival, a walk-on line, an encounter or walk-on beats, or the player gave an out-of-character nudge; the quiet-room note is still written and names nothing.** `Narrator.buildMessages` and `Narrator.narrate` take a new option `intentNamed` (boolean; when a caller leaves it out it is true exactly when the direction text is not empty), and the size line's `hasIntent` is `intentNamed`, so T13 applies to the default line too.
2. **A scene change is a `scene` (Task 2).** When the plan says the scene changed, the Narrator's size is `scene` whatever the Director gave, a missing size included. This sits beside the raise from `answer` to `beat` in `#buildNarratorDirection`, which is given the plan's scene-changed flag. Cast minds are not raised.
3. **`beat` never exceeds the ceiling (Task 2).** `ProseGuidance.narratorSizeLine` also takes `hasCastResponders` and uses T12's `{span}`.
4. **Examples carry sizes (Task 1).** Every RIGHT example in the Director's settings that shows a `<narrator>` tag or a `<direction>` to a named Cast member gains `size="beat"` (found by the review at `Director.mjs:211`, `:307`, `:309`); examples whose target is a walk-on (`:213`, `:313`) get none. WRONG examples are not touched.
5. **T1 has two opening sentences (Task 1).** `TurnSizeRuleSoloOpening`, `TurnSizeRuleEnsembleOpening` and the shared `TurnSizeRuleBody` are three settings; the Solo rule joins the Solo opening and the body, the Ensemble rule the Ensemble opening and the body.
6. **Looks are cut like the summary (Task 4).** The looks text of T18 is cut with the same settings the summary uses (`SummaryMaxLength`, `SummaryEllipsisLength`, `Ellipsis`). No new number.
7. **A described cast member was there all along (Task 4; the task does change `TurnEngine`).** `SceneRoster.applyPlan` returns `describedCastIds` (the non-player cast it admitted on `seen`), and the plan stored with the turn keeps them. In `TurnEngine` such a member is not in the arriving set: she is given the player's line of this turn like anyone present (`:4402-4404`, the set built at `:3433-3452`), is a witness of the player's turn (`:6144-6148`), and gets no "Describe the arrival of ..." line (`:3597-3602`). A single beat written again reads `describedCastIds` from the stored plan and treats her the same (`:1060`).
8. **`seen` that is not a string is ignored (Task 4):** it is read only when the entry holds a string (`SceneRoster.mjs:290` builds some entries from a bare handle).
9. **Tests the plan missed.** Task 1 also changes `tests/engine.test.mjs` "emits full_group + player-addressed + optional narrator guidance ..." (`OptionalNarratorFragment`, removed by T5). Task 2 also changes "enforces Narrator hasCastResponders boundary and CharacterBrain speakerCount + perspective split ..." (it expects the ranges and "without re-inventorying the room" in the final user message; it passes size `scene`).
10. **Known and left as it is.** On pure cast talk with an empty Narrator brief the Narrator is still skipped (`TurnEngine.mjs:6246-6255`), so the place moves on such a turn only through what a cast member writes. A started hook does not raise a size. A `seen` as thin as one common word passes the gate (design 5.6). A described arrival while the player character is out of the scene is not counted as addressed.

## Tasks

The four tasks below are filled in against the code (files, interfaces, steps, tests, orchestrator runs, reviewer attack list).

- **Task 1 - The Director writes sized briefs.** The enum; T1 to T8; `size` parsed on `<narrator>` and on each `<direction>`; the plan carries the Narrator's size and each responder's size; `SceneRoster.applyPlan` keeps a direction's size and gives the default to a direction it makes up; the sizes are stored with the plan. No writer reads a size yet: after this task the Director's notes stop restating the player's move and carry sizes, and reply sizes are unchanged.
- **Task 2 - The writers write to the size.** `ProseGuidance` owns T11, T12, T13, T15 and the ceiling wording; `Narrator` (T9, T10) and `CharacterBrain` (T14) take the size; `ToneBlock` (T16); `TurnEngine` hands each writer its size on every path (player turn, continue, encounter, flashback, hand-off to the next speaker, a direction made up for an addressed cast member, the lost-Director fallback, a single beat written again from a stored plan), raising `answer` to `beat` when it adds an arrival, a departure, an encounter or walk-on beats to the Narrator's note.
- **Task 3 - The help line.** T17 in the campaign window and the Builder.
- **Task 4 - A cast member the player describes.** T18 to T21; `seen` parsed on `<npc_return>` and kept through both places the roster is applied; `SceneRoster.#isCastArrivalAllowed` admits on `seen` (every word of it found in the player's line; letter case, spacing, punctuation and the kind of quotation marks ignored); `seen` on `<npc_remote>` is ignored; a cast member admitted this way counts as addressed for the pacing cap.

## Task 1 - The Director writes sized briefs

**Status (2026-12-25):** built (Sonnet), committed by the operator as `91731df`, reviewed (Opus): nothing of Medium or higher, every text T1 to T8 identical to the plan, no writer request changed. Audit 0 hits. Runs: `scene-roster` 26, `solo-engine` 83, `beat-regenerate` 10, `flashback-engine` 9, `book-pass` 19, `stage5-hooks-lorebook-engine` 8, `http` 163, `campaign-reset` 33 pass; `engine` 543 of 544 and `rp22-hygiene` 22 of 23, both failures older than this work (a wall-clock test; a stored-direction expectation stale since `ab94215`, rewritten by Task 2). Three code-law hits in the tests go to Task 2 as its Step 0.

**Files**
- Create: `src/store/enums/TurnSize.mjs` (beside `TurnMode`, `TurnDuration`)
- Modify: `src/engine/Director.mjs`, `src/engine/SceneRoster.mjs`
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scene-roster.test.mjs`

**Interfaces**
- Consumes: `EnumNames.find(values, label, text)`; `Director.#readAttr`; `SceneRoster.applyPlan`.
- Produces: `TurnSize` = `{ Answer: 'answer', Beat: 'beat', Scene: 'scene', Default: 'beat', AllValues, Settings: { UnknownMessage }, label(value): string` (throws `RangeError`), `resolve(value): string }`. `resolve` takes any value: a string naming one of the three after trim and lower-case (through `EnumNames.find`) gives that value, everything else gives `Default`.
- Plan object: new key `narratorSize`; every `rawDirections` entry and every responder carries `size`. Walk-on directions carry none.

**Facts the order rests on**
- `TagReader` reads a self-closing `<narrator size="beat"/>` with its attributes.
- `gatedPlanPayload` spreads `...plan` (`TurnEngine.mjs:6054-6068`): sizes are stored with no `TurnEngine` change.
- `#normalizeBrainDirection` (`:2616`) drops unknown keys, so no writer sees a size yet.
- Later rules are numbered from the array length (`Director.mjs:1083`, `:1319-1328`): an unnumbered line must not be its own element.

**Steps**
- [ ] Create `TurnSize.mjs` as above.
- [ ] `Director.#AttrNames`: add `Size: 'size'`. `Director.Settings`: add `TurnSizeRule` (T1), `BriefRule` (T2), `ResponderReasonSentence` (T7). T8: its Solo line is the last element of `SoloRepairLines`, its Ensemble line the last element of `EnsembleRepairLines`.
- [ ] Solo: replace rule 7 (`:1076`) with T3, then join `TurnSizeRule` and `BriefRule` onto that same element with `settings.LineSeparator`.
- [ ] Ensemble: `responderRuleLine` (both variants, `:1294-1296`) gets a space and `ResponderReasonSentence`; the element in `ensembleStrictRules` is `[responderRuleLine, settings.TurnSizeRule, settings.BriefRule].join(settings.LineSeparator)`.
- [ ] Solo format lines (`:1120-1122`): T4's format line; the existing WRONG line; the existing RIGHT line with `<narrator size="beat">`; then T4's WRONG and RIGHT lines.
- [ ] Ensemble format lines (`:1368-1371`): T5; WRONG unchanged; RIGHT with `<narrator size="beat">`; T6.
- [ ] Parse: `let narratorSize = TurnSize.Default;` beside `narratorDirective` (`:1659`); at `:1888-1891` set it with `TurnSize.resolve(narratorTags[0].attributes[settings.Attr.Size])`. At `:2012-2019` add `size: TurnSize.resolve(directionTag.attributes[settings.Attr.Size])`.
- [ ] Missed plan (`:1702-1711`): each responder gets `size: TurnSize.Default`. Add `narratorSize` to the frozen `plan` (`:2215-2250`).
- [ ] `SceneRoster.applyPlan`: read `const size = TurnSize.resolve(rawDirection.size);` with the other direction fields (`:1672-1690`), put `size` on the cast responder (`:1747-1757`), and `size: TurnSize.Default` on the made-up direction (`:1826-1836`).

**Tests**
(a) Change:
- `engine.test.mjs`: "enforces disjoint slugs, player/absent responder exclusion, ..." and "falls back cleanly on full miss after one repair retry ...": the expected responder objects gain `size`. "includes place-native walkons allowance, ambience guidance, and no-quotes guard ...": `EnsembleNarratorAmbience` becomes T5's wording. "emits Ensemble state-and-intent rules, ...": narrator template, direction template and RIGHT example become T5, T6 and the sized RIGHT line. "emits Solo Yes-and compliance, macro intent Rule 7, ...": Rule 7, template and RIGHT example become T3, T4 and the sized line.
- `solo-engine.test.mjs`: "includes player agency boundary and consecutive rule numbering ...": `DirectorRuleSevenSolo`, both narrator templates, both `DirectorRight*`. "includes physical-presence rules for npc_add and npc_return ...": `RuleSevenSolo`.

(b) New:
- `engine.test.mjs`, model "enforces disjoint slugs ..." (`createWorldFixture`, `createScriptedClient`, `Director.planTurn`):
  - "reads the brief size from the narrator and direction tags": `size=" Scene "` gives `scene`, `answer` gives `answer`, `huge` and a missing attribute give `beat`; `<narrator size="answer"/>` gives `narratorSize` `answer` and `narratorDirective` empty; walk-on directions have no `size` key.
  - "gives the default size on a lost Director answer": `narratorSize` and every responder `beat`.
  - "tells the Director the size and brief rules": T1 and T2 in both modes; T7 in Ensemble for `maxResponders` null and 2; rule numbers run with no gap.
  - "asks for sizes in the repair request": each mode's repair call holds T8.
  - "stores the sizes with the turn", model "re-runs SceneRoster.applyPlan under clampPairedRelocation: ..." (`runTurn`): stored `narratorSize` and `responders[].size` equal the tags, also after the clamped re-apply and a gate replan.
- `scene-roster.test.mjs`, model the arrival tests (`buildBaseRoster`): "keeps a direction's size and defaults a made-up one".

**Orchestrator runs:** `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scene-roster.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/flashback-engine.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- Odd-case, padded, empty, unquoted or single-quoted `size` (the last two give `beat`).
- Two `<narrator>` tags, different sizes.
- A reply that needed the repair pass.
- Duplicate `<direction>`, different sizes (first wins).
- Forced relation on: numbers still consecutive.
- Any writer prompt that changed.

## Task 2 - The writers write to the size

**Status (2026-12-25):** built (Sonnet), uncommitted on `91731df`. Audit 0 hits. Runs: `engine` 550 of 551 (the wall-clock test), `solo-engine` 83, `rp22-hygiene` 23 (after a one-line fix of a leftover variable name), `beat-regenerate` 11, `scene-roster` 26, `flashback-engine` 9, `flashback-http` 7, `book-pass` 19, `stage5-hooks-lorebook-engine` 8, `generator` 15, `campaign-reset` 33, `http` 163, `ui` 625. Review (Opus): every text T9 to T16 identical to the plan, every row of both tables right; one MEDIUM: the engine's own filler (the default line, and the quiet-room note beside it) counted as a named brief. **Fix round 1** (brief `sdd-snapshots/turn-brief/task-2-fix-1-and-task-3-brief.md`, built together with Task 3): the default line is gone, `named` is decided as correction 1 now says; three verbatim repeats in the tests folded. Scoped re-review (Opus): nothing of Medium or higher, no law hit. **Task 2 complete; uncommitted.**

**Files**
- Modify: `src/engine/ProseGuidance.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `ToneBlock.mjs`, `TurnEngine.mjs`
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/beat-regenerate.test.mjs`

**Interfaces**
- Produces:
  - `ProseGuidance.narratorSizeLine({ size, isSolo, continueScene, includePlayer, hasIntent, voice, target, playerShort }): string` (T11, T12, T13).
  - `ProseGuidance.characterSizeLine({ size, hasIntent, characterName, voice, target }): string` (T15).
  - `ProseGuidance.ceilingSentence(subject, target): string`, the sentence shared by T9, T10 and T14; `subject` is one of the frozen `ProseGuidance.Settings.CeilingSubject` values (`a reply`, `your part`).
  - Both line builders: an unknown key or non-boolean flag throws `TypeError`, an unknown size `RangeError` (`TurnSize.label`). Texts sit in frozen `ProseGuidance.Settings` objects keyed by size; placeholders are filled with a replacer function, so `$` in a name stays as typed.
  - The `*ParagraphTarget` methods stay (the campaign generator calls them).
  - `Narrator.buildMessages` and `Narrator.narrate`: new option `turnSize = TurnSize.Default`, checked with `TurnSize.label(turnSize)` beside the boolean checks, passed from `narrate` to `buildMessages`.
  - `CharacterBrain`: no new option. `direction.size` is optional; absent means `TurnSize.Default`; present is checked with `TurnSize.label`.
  - `TurnEngine#buildNarratorDirection` takes `narratorSize` too and returns `Readonly<{direction: string, size: string}>`.
  - `TurnEngine#prepareNarratorRunnerContext` takes `narratorSize` (the resolved size).

**Every path that builds a Narrator request** (all through `TurnEngine.mjs:3834` Solo or `:4050` Ensemble, their returned payloads near `:3938` and `:4108`, and `Narrator.narrate` at `:4258`)

| Path | Entry | Size |
|---|---|---|
| Player turn, continue (both kinds), encounter, flashback, regenerate last turn | `:6262`, `:6283` | `plan.narratorSize`, raised |
| Gate replan | same | the adopted plan's |
| Lost Director | same | `beat` |
| Single beat written again | `:1347`, `:1368` | stored `directorPlan.narratorSize`, `beat` when the plan or key is missing, raised |
| Refusal, degenerate and non-explicit retries | the same two builders | the same size |

**Every path that builds a cast-mind request** (`:4544` budget build and `:4627` call, both fed `brainPromptDirection`, `:4503-4510`)

| Path | Entry | Size |
|---|---|---|
| Responder from the plan (player turn, continue, encounter, flashback) | `:6485` | the responder's |
| Made up for an addressed cast member | `SceneRoster.mjs:1826` | `beat` |
| Lost Director | `Director.mjs:1702`, via `:3246` | `beat` |
| `<next>` hand-off | `:6650` | `beat` |
| Beat again, stored `mindPacket.direction` | `:1171` | stored, else `beat` |
| Beat again, matched plan responder | `:1191` | stored, else `beat` |
| Beat again, neither | `:1198` | `beat` |

**Steps**
- [ ] `ProseGuidance`: add the settings and the three methods. With `hasIntent` false apply T13 (Narrator) and T15's last paragraph (cast mind).
- [ ] `Narrator` rules: Solo 1, 3, 5 from T9 (`:332`, `:334`, `:336`); Ensemble 1, 4, 5 from T10 (`:339`, `:342`, `:343`). Stage note: replace `:432-453` with one `narratorSizeLine` call; `voice` is `narratorStageVoice`, `target` is the stage target chosen as today, `hasIntent` is `trimmedDirection.length > settings.Zero`. Remove the unused `ensembleStageProseClause`.
- [ ] `CharacterBrain`: `:450` and `:451` from T14; replace `:534-536` with `characterSizeLine` (`hasIntent` from `trimmedBeatGoal`; `target` is `characterStageParagraphTarget`). The "Continue scene" lines stay.
- [ ] `ToneBlock.Settings.LengthHierarchyLine`: T16.
- [ ] `#normalizeBrainDirection`: add `size: TurnSize.resolve(rawDirection.size)`. The literals at `:1198-1203` and `:6650-6658` get `size: TurnSize.Default`.
- [ ] `#buildNarratorDirection`: start from `TurnSize.resolve(narratorSize)`; if it is `answer` and the method adds an arrival line (`:3597-3602`), an arrived, remote or left walk-on line, an encounter brief or `Encounter:` line, or walk-on beats, return `beat`. The default scene line, the quiet-room note and the OOC nudge do not raise. `beat` and `scene` are never changed.
- [ ] Both callers pass `directorPlan?.narratorSize` / `plan.narratorSize`, use `.direction` for the Intent and hand `.size` to `#prepareNarratorRunnerContext`, which passes `turnSize` at `:3834`, `:4050` and in both returned payloads.

**Tests**
(a) Change. Expected rules and cues become T9 to T15; a test asserting the range in the final user message passes size `scene`.
- `engine.test.mjs`: "solo system carries the player block, ..." (`SoloRuleOne`, `Three`, `Five`); "ensemble system carries the walk-on dialogue rule, ..." (`EnsembleRuleOne`, `Four`, `Five`); "stage note ends with the positive cue ..." (both cues); "validates, deduplicates, orders, and omits stageCastNames ..." (`ExpectedEnsemble*Cue*`); "omits empty card blocks, ..." (`a vivid beat`); "formats [Stage note] lines, positive Yes-and cue, ..." (both cues); "emits Task 5 rules in system ..." (`RuleYesAnd`, `RuleThirdPersonProse`); "places state blocks in system, ..." (targets); "adapts Ensemble Narrator.buildMessages across ReplyLength, ..." and "applies ReplyLength, ProseTense, ... CharacterBrain.buildMessages ..." (size `scene`); `TestArcSurvival` (stored direction gains `size`).
- `solo-engine.test.mjs`: "enforces player ownership and direction instructions ..." (rules and cues); "passes playerName through TurnEngine.runTurn ..." (cues); "adapts Solo Narrator.buildMessages ..." (size `scene`).
- `rp22-hygiene.test.mjs`: "includes Narrator EpistemicRule, ..." and "includes CharacterBrain Information boundary ..." (`Yes, and:` prefix becomes `Turn size — `); "caps re-plan at 1 on double-failure, ..." (direction gains `size`).
- `beat-regenerate.test.mjs`: "preserves refs and focus from mindPacket.direction ..." (gains `size`).

(b) New, expected lines written out in a frozen suite object:
- `engine.test.mjs`, model "stage note ends with the positive cue ...": "ends the Narrator stage note with the line for its size": 3 sizes x Solo and Ensemble x player turn, continue, continue with player; with and without Intent (T13); no `turnSize` gives the `beat` line; `turnSize: 'huge'` throws `RangeError`.
- Model "formats [Stage note] lines, ...": "ends the cast mind stage note with the line for its size": 3 sizes, with and without `beatGoal`, continue line after it; missing `size` is `beat`.
- "builds size lines from checked options": an extra key and a string flag throw `TypeError`.
- Model the clamp test (real `runTurn`): "raises answer to beat when the engine adds to the note": arrival with empty brief, arrived, remote and left walk-on, encounter, walk-on beats; a plain `answer` stays; `scene` stays. Solo and Ensemble.
- "sizes unbriefed speakers as beat": `<next>` hand-off, addressed cast member without a direction, lost Director.
- `beat-regenerate.test.mjs`, model the refs-and-focus test (`createEnsembleStoreFixture`, `seedMultiBeatLatestTurn`): "writes one beat again at its stored size": Narrator from `narratorSize`, cast from `mindPacket.direction`, then from plan responders, then a plan without sizes.

**Orchestrator runs:** as Task 1, plus `tests/generator.test.mjs`.

**Reviewer attack list**
- Find a request whose stage note size differs from its path's row above, a refusal retry first.
- A player name containing `$&` or `{target}`.
- A turn with three responders at `scene`: rule and stage line carry the same smaller range.
- A flashback turn and a regenerate of a turn stored before this change.
- A walk-on-only Ensemble turn sent `answer`.
- Grep for any surviving `Yes, and:`, `Aim for`, `loose creative intent`.

## Task 3 - The help line

**Status (2026-12-25):** built with Task 2's fix round (Sonnet), uncommitted. T17 under the Reply length control in the campaign window and the Builder; the Builder's hint paragraphs go through one `#createHint`. Runs: `ui` 626, `builder-ui` 25 pass. Scoped review (Opus): nothing found. Not checked in a browser. **Complete.**

**Files**
- Modify: `public/components/CampaignModal.mjs`, `public/components/BuilderScenarioSection.mjs`
- Test: `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`

**Interfaces**
- Consumes: `CampaignModal#createHintLine(text)`; `BuilderScenarioSection.Settings.Css.Hint` (`field-hint`).
- Produces: `ReplyLengthHint` (T17) in each component's frozen text settings. No method or option changes.

**Steps**
- [ ] `CampaignModal`: keep the field from `#createField` for Reply length (near `:997`) in a constant, append `this.#createHintLine(CampaignModal.#Text.ReplyLengthHint)` to it, then add the field to `proseRow`.
- [ ] `BuilderScenarioSection` (near `:508-522`): same, with a paragraph built as `soloHint` is (`:852-855`): class `cfg.Css.Hint`, text `cfg.Text.ReplyLengthHint`.

**Tests**
(a) No existing test changes (the grid test reads `replyLengthSelect.parentNode.parentNode`, which holds).
(b) `ui.test.mjs`, model `WAVE_4_PROSE_AND_SAMPLING_UI_SUITE.TestCampaignModalCreateAndValidation`: "shows the Reply Length help line under the control", in create and edit mode: one `.field-hint` with T17 inside the select's own field, after the select. `builder-ui.test.mjs`, model "edits scenario.visualStyle in BuilderScenarioSection, ...": the same on `#builder-scenario-reply-length`, and still once after a re-render.

**Orchestrator runs:** `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`; then the flow in a browser on a scratch database copy, phone width first.

**Reviewer attack list**
- Line repeated after a re-render.
- Line outside its field, breaking the phone grid.
- Busy state in the campaign window.
- T17 typed twice in one component.
- Saved `replyLength` changed.

## Task 4 - A cast member the player describes

**Status (2026-12-25):** built (Sonnet), uncommitted. Texts T18 to T21 identical to the plan. Five Ensemble rule-number constants and one test title the plan had not listed were corrected after the first run. Review (Opus): the gate, the order, the caps, the engine's treatment of her and the regenerate held; one MEDIUM outside the plan's file list: the timeline notice (`public/components/SceneChangeSummary.mjs`) read "<Name> arrived". **Fix round 1** (brief `sdd-snapshots/turn-brief/task-4-fix-1-brief.md`): the notice skips a member in the turn's `describedCastIds`; she no longer counts toward the scene gate's arrival signal (`TurnEngine#hasCastArrival`); two test law hits fixed and the new rule pinned by its whole text. Scoped re-review (Opus): nothing found. Runs after it: `engine` 552 of 553 (the wall-clock test), `scene-roster` 29, `scene-change-summary` 6, `solo-engine` 83, `rp22-hygiene` 23. **Complete.**

**Files**
- Modify: `src/engine/Director.mjs`, `src/engine/SceneRoster.mjs`
- Test: `tests/engine.test.mjs`, `tests/scene-roster.test.mjs`, `tests/solo-engine.test.mjs`, `tests/rp22-hygiene.test.mjs`

**Interfaces**
- Consumes: `CharacterCard.requestValue`, `CharacterCard.Field`, `CharacterCard.UnknownLabel`; `GlossaryMatcher.tokenize` (letters and digits only, lower case, so spacing, punctuation and quotation marks fall away).
- Produces: `npcReturns` entries carry `seen` when the attribute is non-empty; `SceneRoster.#isCastArrivalAllowed(entry, context, isDescribed)`, no default, both callers pass it.
- No `TurnEngine` change: the check sits inside `applyPlan`, so it runs at `Director.mjs:2168`, `TurnEngine.mjs:3253` and the clamp re-apply `:5947`, each given the player's line without thoughts and away beats.

**Steps**
- [ ] `Director.Settings`: `CastLookFields` (frozen: `Age`, `Hair`, `Eyes`, `Height`, `Body`, `Face`, `Features` of `CharacterCard.Field`), `LooksPrefix` (` | looks: `), `LooksSeparator` (`; `). `#AttrNames`: `Seen: 'seen'`.
- [ ] Cast lines (`:1256-1275`): for a non-player member whose presence is not `Present`, map `CastLookFields` through `requestValue`, collapse whitespace as the summary does, drop empty and `UnknownLabel` values, and put the result before `| summary:` (T18). `hiddenFeatures` is not in the list.
- [ ] Rules: T19's two rewordings in rules 1 and 4; insert T19 as rule `5.`; renumber the responder rule to `6.` (both variants) and the hard-coded `6.`-`11.` to `7.`-`12.`.
- [ ] `NpcFormatLines` `<npc_return>` line: T20.
- [ ] `#parseNpcDeltaTags`: read `seen`; add `...(seen.length > settings.Zero ? { seen } : {})`.
- [ ] `SceneRoster.applyPlan`, return loop (`:1376-1400`): `isDescribed` is true when the tokens of `returnEntry.seen` (a string) are not empty and every one is among the tokens of `playerText`. Pass it to `#isCastArrivalAllowed`, which returns true for it beside the first four conditions. The remote caller (`:1461`) passes `false`.
- [ ] A local `describedCastIds` collects a resolved non-player cast id that was absent and `isDescribed`. The addressed loop (`:1794`) runs over `addressedCastIds` and then these.
- [ ] `formatGateCorrection`: add T21 to `Settings.GateCorrection`; push it as one more line when an actionable rejection is `UnpromptedCastArrival`.

**Tests**
(a) Change:
- Ensemble rule numbers shift by one (12, 13, 14, 17 become 13, 14, 15, 18): `engine.test.mjs` "includes place-native walkons allowance, ..." (also `EnsembleRuleFourNoExternal`, T19) and "emits Ensemble state-and-intent rules, ..."; `solo-engine.test.mjs` "includes forcedRelation and solo canon rules in Director and Narrator prompts ..." and "includes player agency boundary and consecutive rule numbering ..."; `rp22-hygiene.test.mjs` "includes Ensemble hostile outcome rule and examples ..." and "includes Ensemble Director EpistemicRule, EnsembleBlindSpot examples, ...". Solo numbers do not move.

(b) New, shaped on the design's hearth scene (`#16`) with a full cast:
- `scene-roster.test.mjs`, model "blocks unprompted absent Cast arrival on return and remote, ..." (`buildBaseRoster`): "admits an absent cast member on the player's own words": admitted with curly quotes, other case and extra spacing; refused for one word not in the line, an empty or punctuation-only `seen`, an empty `playerText`; `seen` on `npc_remote` refused; a partial word (`ear` against `hearth`) refused.
- "keeps a described arrival under the pacing cap": `focused_one` with another direction first, and `narrator_only`: she is the responder, size `beat` when undirected.
- "says how to admit her in the correction": T21 present for that reason, absent for `unknown_handle` alone.
- `engine.test.mjs`, model the cast list test "shows the Director roster summary as unknown": "shows looks for cast who are not present": order, unknown and `?` left out, line absent when all unknown, `hiddenFeatures` text nowhere in the prompt, none for Present or the player.
- `engine.test.mjs`, model the clamp test: "brings in a described cast member through runTurn": `seen` survives the parse, she speaks, a gate replan and the clamp re-apply keep her, a regenerate of the turn does too.

**Orchestrator runs:** as Task 1.

**Reviewer attack list**
- A thought in asterisks or an away beat quoted in `seen`.
- `seen` words scattered across the line in another order (passes by design; confirm nothing looser).
- `maxResponders` 0 or 1 with two described arrivals.
- A card with hidden features equal to a visible word.
- `seen` on `<npc_remote>` together with `<npc_return>` for the same member.
- A looks value holding `|` or a newline.

## Self-review

| Design item | Task, step |
|---|---|
| 4.1 brief | 1: rules, formats, parse |
| 4.2 choosing | 1: T1, T7, T8 |
| 4.3 engine | 1: parse, `applyPlan`; 2: path tables, raise |
| 4.4 writers | 2: rules and stage-note steps, `ToneBlock` |
| 4.5 Reply Length | 3 |
| 5.1 looks | 4: cast lines |
| 5.2 rule | 4: rules, T20 |
| 5.3 gate | 4: return loop |
| 5.4 addressed | 4: `describedCastIds` |
| 5.5 correction | 4: `formatGateCorrection` |
| 5.6 limits | no code; 4 attacks |

Where the code forced a choice:
- `src/engine/Narrator.mjs:175-204`, `src/engine/CharacterBrain.mjs:260-289`: these builders destructure options and have no allowed-keys check; an unknown key is ignored today. No check is added; `turnSize` and `direction.size` are validated by value. Only the new `ProseGuidance` methods reject unknown keys.
- `src/engine/TurnEngine.mjs:3605-3607`: an empty brief with nothing else gives the Intent `Describe the scene.`, so T13 is not reached from the engine; only a direct builder call reaches it.
- `src/engine/TurnEngine.mjs:3595-3602`: with a non-empty brief the engine adds no arrival line for a cast member, so `answer` is not raised then. A remote walk-on line counts as an arrival.
- `src/engine/Director.mjs:1083`, `:1319-1328`: T1 and T2 are joined onto the preceding rule to keep numbering whole.
- `src/engine/Director.mjs:1257-1262`: T18 says "not Present", so a Remote member gets looks, while the design and T19 speak of absent. The player is left out.
- `src/engine/Director.mjs:185-191`: the `<npc_return>` line is shared, so Solo gets T20 too (it says "only for an absent Cast member", and Solo has none). T8 was split into a Solo and an Ensemble line after this was found.
- `src/engine/SceneRoster.mjs:375-389`: she counts as addressed whenever `seen` checks out, also when a scene change or note would have admitted her anyway.
- `universe/worlds/AGENTS.md` asks for fixtures shaped from real reply logs. The two real Director answers of *Echoes of Eldoria* `#17` (the first, refused plan with `<npc_return handle="aria-luminelle"/>`, and the replan with the `hearth-woman` walk-on), read by the assistant with the operator's leave, are handed to the builders of Tasks 1 and 4 in their briefs as the shape to build Ensemble fixtures on; Solo fixtures follow the real-shape fixtures the suites already hold.
- Task 3's check in a browser is not done by the assistant (starting the app from its session would share the operator's cloud save); the look of the help line is the operator's to see.
