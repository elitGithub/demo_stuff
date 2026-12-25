# The Bookkeeping Model Is Told Whose Relationships It Keeps - Implementation Plan

**Date:** 2026-12-25
**Goal:** The world-state bookkeeping model stops writing relationship entries for Main Cast members, which the engine can only throw away. It is told, by name, whose relationships are its to write.
**Finding:** `GF-55` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`). The operator, 2026-12-25: "The fact that I keep seeing this ... or that this keeps poppiong up means there;s a fucking bug in the the code, why does it reutnr", and: "There's literally a bug in the engine".
**Status:** written by the assistant 2026-12-25; **approved by the operator the same hour ("Go")**. Task 1 built (Sonnet), rebuilt on `WorldStateRoster.buildEntries` (fix round 1), its texts replaced after the review (fix round 3; R1 to R4 below are final), scoped re-review (Opus) clean. Audit 0 hits; `world-state-extractor` 25 of 25 and the other suites it touches passing. **The plan is complete; handed off to the operator as commit-ready 2026-12-26.** Its effect on the model is shown only by play (behaviour 4).

All paths are relative to `/var/www/demo_stuff/universe/worlds/`.

## The bug (read from the code and the logs, 2026-12-25)

- After a turn the engine asks a bookkeeping model for world-state entries (`WorldStateExtractorService`: the extract of pending turns, and an audit when a scene ends). A relationship whose owner is a Main Cast member is written only by that member's brain round (`RP #41` Fork 3), so the engine drops any such entry the bookkeeping model writes (`WorldStateEntityResolver.isMainCastOwner`).
- The request shows the model every relationship of every Main Cast member, with its feelings lines, and tells it three times, as a prohibition, not to write them: the header of the relationship operations ("NEVER emit any relationship op whose "from" ... is a Main Cast character (Main Cast outgoing relationships are owned by Brain Rounds)"), rule 3 ("Main Cast outgoing relationships are owned by Brain Rounds and must NOT be emitted here."), and the labels `[Main Cast - BrainRound-owned]` and `[BrainRound-owned - read-only]`. Nowhere is it told, as a plain list, whose relationships ARE its to write.
- *Echoes of Eldoria*: 12 of 15 cast are Main Cast; since `#45` the scene is three of them. The step ran 7 times (`#55` to `#67`) and wrote entries for Main Cast on 2 of them (`#61`: one; `#67`: two), each dropped. That is asking a model for output the engine mostly has to discard.

## Behaviour fixed by this plan

1. The request gains a section `RELATIONSHIPS YOU KEEP:` directly after `ENTITY ROSTER`, holding the names of every roster entity whose relationships the bookkeeping model may write: everyone for whom `WorldStateEntityResolver.isMainCastOwner` is false (the player, Recurring Cast, walk-ons, subjects), in the roster's order, joined by `, `; the word `none` when there is nobody. The same predicate that drops an entry decides the list, so the two cannot disagree.
2. The two system prompts (extract and audit) say whose relationships to write in terms of that list; the three prohibitions about Main Cast are replaced by Q1 to Q3 below. The operation formats and every other rule stay word for word.
3. The check that drops a Main Cast entry stays exactly as it is. Nothing changes in who owns which relationship, in the roster's labels, or in what `ACTIVE WORLD STATE` shows.
4. Proof is in play, not in a test: the count of `world_state.main_cast_relation_rejected` lines per run of the step over the next batch, against 3 entries in 7 runs.

## The texts (exact)

**Q1.** Extract prompt, the line that opens the relationship operations (replaces today's line up to and including its colon):
> Relationship ops ("relationships") — write them ONLY for the entities named under RELATIONSHIPS YOU KEEP in the request: "from" (or the owner of the parent R#) must be one of those names. Every other character's relationships are kept by another part of the system; when a turn changes one of those, emit nothing for it:

**Q2.** Audit prompt, the start of the line that opens the relationship operations (replaces `Relationship ops ("relationships") — NEVER emit ops for Main Cast outgoing relationships (owned by Brain Rounds):`; the list of operation formats after it stays):
> Relationship ops ("relationships") — ONLY for the entities named under RELATIONSHIPS YOU KEEP in the request ("from", or the owner of the parent R#, must be one of those names); emit nothing for anyone else's:

**Q3.** Extract rule 3 and audit rule 4 (the number stays; replaces "Main Cast outgoing relationships are owned by Brain Rounds and must NOT be emitted here."):
> A relationship that starts from a character who is not named under RELATIONSHIPS YOU KEEP is not yours: emit no op for it, whatever the turn shows.

**Q4.** The request section:
> RELATIONSHIPS YOU KEEP:
> {names joined by ", ", or "none"}

## Correction after the build of Task 1 (2026-12-26)

The brief forbade changing `WorldStateRoster`, and the roster hands out only finished text lines. The builder therefore cut each entity's name back out of its line, by prefix and end markers. Read by the assistant and refused: a roster line with another prefix would make the whole bookkeeping step throw on every turn, and a name holding a marker would be cut short. The brief was wrong, not the builder. Fix round 1: `WorldStateRoster.buildEntries(options)` returns `{ name, line }` for each roster entity from the roster's own data; `buildLines` keeps its signature and exact output by mapping the entries to their lines (its two other callers are untouched); the service takes lines and names from the entries; the cutting code is removed; a name appears on the list once.

**Files after the correction:** `src/scribe/WorldStateRoster.mjs` is modified too.

## Correction after the review of Task 1 (2026-12-26): the texts Q1 to Q4 are replaced by R1 to R4

The review found a gap in the plan itself (Medium). The list `RELATIONSHIPS YOU KEEP` holds roster entities only, but the engine keeps a relationship from ANY owner that is not a Main Cast member, and `ACTIVE WORLD STATE` shows such rows: for example a relationship from "Harbor Guild", which is neither cast, nor a walk-on, nor a catalogued subject (the suite's own flow near `tests/world-state-extractor.test.mjs:2345`), or from a subject the roster's filter leaves out. With Q1 and Q3 the model was told to emit nothing for those, which the old prompt allowed. A list of who is allowed cannot be exact, because a new owner can appear in any turn; the list of who is NOT allowed can, because it is exactly what the check drops.

So the request now names both: the roster entities whose relationships the model keeps, with the door left open for any other entity, and, as the exact rule, the names whose relationships are kept elsewhere. The texts below replace Q1 to Q4 everywhere; nothing else of the plan changes.

**R1.** Extract prompt, the line that opens the relationship operations:
> Relationship ops ("relationships") — write them for the entities named under RELATIONSHIPS YOU KEEP in the request, and for any other entity that is not named under RELATIONSHIPS KEPT ELSEWHERE. When "from" (or the owner of the parent R#) is named under RELATIONSHIPS KEPT ELSEWHERE, emit nothing: those relationships are written by another part of the system:

**R2.** Audit prompt, the start of the line that opens the relationship operations (the list of operation formats after it stays):
> Relationship ops ("relationships") — for the entities named under RELATIONSHIPS YOU KEEP in the request and any other entity not named under RELATIONSHIPS KEPT ELSEWHERE; emit nothing whose "from" (or the owner of the parent R#) is named under RELATIONSHIPS KEPT ELSEWHERE:

**R3.** Extract rule 3 and audit rule 4 (the number stays):
> A relationship that starts from a character named under RELATIONSHIPS KEPT ELSEWHERE is not yours: emit no op for it, whatever the turn shows.

**R4.** The request sections, directly after `ENTITY ROSTER`, in this order:
> RELATIONSHIPS YOU KEEP:
> {kept names joined by ", "}, and any other entity not named under RELATIONSHIPS KEPT ELSEWHERE
>
> RELATIONSHIPS KEPT ELSEWHERE:
> {the other names joined by ", ", or "none"}

When there is no kept name, the first section's line reads `any entity not named under RELATIONSHIPS KEPT ELSEWHERE`. The kept names are the roster entities for which `WorldStateEntityResolver.isMainCastOwner` is false; the other names are the roster entities for which it is true; each name once, in roster order.

Also from the review, put right in the same round: the test helper `readRosterAndKeptSection` gets its `@throws`; the parse of a section's line into names stands once; the test of `buildEntries` compares its lines with the fixture's expected lines, not with `buildLines` (which is now made from them); an unused queued reply leaves the test that held it. Accepted as they are: a bad-options error from `buildEntries` names the `buildLines` options; a name that holds ", " reads as two on the joined line.

## Task 1 - The list, and the three sentences

**Files**
- Modify: `src/scribe/WorldStateExtractorService.mjs`
- Test: `tests/world-state-extractor.test.mjs`, and any other test that holds a copy of the three replaced sentences

**Steps**
- [ ] The two system prompts: Q1, Q2, Q3 in place of today's three sentences, character for character.
- [ ] Where a request's user text is assembled (the extract and the audit): the section Q4 directly after the `ENTITY ROSTER` section, built from the same entities the roster lists, keeping those for whom `WorldStateEntityResolver.isMainCastOwner(entity, characters)` is false. One helper builds it for both requests. Its header and the word `none` are settings.
- [ ] The message `MainCastOwnerRejected` and the check stay.

**Tests**
(a) Change: tests that pin the replaced sentences take Q1 to Q3.
(b) New, in `tests/world-state-extractor.test.mjs`, reusing the suite's helpers:
- "names whose relationships the model keeps": a campaign with a player, two Main Cast, one Recurring Cast and one walk-on: the extract request and the audit request each hold `RELATIONSHIPS YOU KEEP:` followed by the player, the Recurring Cast member and the walk-on in roster order, and neither Main Cast name on that line; the section stands directly after the roster.
- "says none when every relationship belongs to someone else": the section's line is `none` when the roster holds only Main Cast non-player entities.
- "the list and the check agree": for each roster entity, an entry written from it is dropped as a Main Cast entry exactly when its name is absent from the list.

**Orchestrator runs:** `world-state-extractor`, `engine`, `http`, `scribe`, `book-pass`, `world-state-store`.

**Reviewer attack list**
- Q1 to Q4 against the source, character for character; no "Main Cast ... owned by Brain Rounds" sentence left in either prompt.
- An entity the roster lists under two forms (a name and an alias; a walk-on with a handle): which form is on the list, and does the model's `from` in that form pass the check?
- A Solo campaign; a campaign with no player character; a flashback's cast.
- The request's size on a model with a small context: the new section against the step's budget.
- The repair request: does it carry the section too?
