# Director relationship scope: design

**Date:** 2026-12-26
**Status:** Draft 2, after the review of Draft 1 (Sonnet, fresh, read-only, section 11). Written by the assistant after the operator's ruling of 2026-12-26 ("Let's make it so that the director only received present and named characters"). **Approved by the operator 2026-12-26 ("yes"), the assistant's calls of section 10 and part B included.**
**Size:** a small change (one option, one call site, one rule sentence).

## 1. Intent

The Director is sent every relationship that touches anyone in the scene. Most of those are with people who are not there. They cost money on every Director call and put absent people in front of the model that plans the scene. The operator ruled: the Director receives the relationships of present and named characters only.

## 2. What was measured (2026-12-26, read-only, *Echoes of Eldoria* and the spend log of 2026-12-25)

- The Director's `<relationships>` block on `#87`: 12,661 characters, 43 pair lines (8,098 characters), 22 feelings (4,465 characters), no key moments. It was 483 characters on `#3`.
- On `#87`, 25 of the 43 pairs have a card at one end who is not in the scene (Dorn, Turin Reed, Margo Halstead and others), 9 have a walk-on who had already left (`#81`, `#83`), and one has a person known only to the book.
- What the rule of section 6 would have kept, estimated from the logs for each of the 44 Director calls of 2026-12-25 that carried a block (names matched by label and alias against the scene roster, the player's line and the reply before it): 310 of 1,222 pair lines, about 40% of the block's characters. Removed: about 960 tokens per call on average, about 0.4 cents at that model's price (4 USD per million tokens in). On `#87` itself 14 of 43 pairs stay, because that exchange named Dorn.
- The Director used the block: from `#35` on, 67 of 85 notes to cast cited codes; 122 citations of a feeling (`RF#`).
- 59 citations in the Director's plans were of a pair's own code (`R#`). Only `RF#` and `RM#` can be cited (`WorldStateSlice.Settings.PositiveRefCodePattern`); an `R#` is dropped with `relationship.ref_dropped`, reason `invalid_code`. 53 such lines were logged that day (a plan that was replanned or cut off never reached a writer). The rule's wording invites it: "When a bond, active facet (RF#), or milestone (RM#) bears on ... cite its codes".
- The stored pairs of *Echoes of Eldoria* by kind of end: 80 card to card, 9 with a walk-on, 1 card to a book-only person stored under a slug (`his-wife`), 1 between two book entries. No walk-on of that campaign has been merged into a card.

## 3. Goals, non-goals, anti-goals

**Goals**
- The Director's `<relationships>` block holds a pair only when its people are in the scene or named.
- Nothing else that reads relationships changes.

**Non-goals**
- What the writers, the narrator and the pedant are sent.
- How names are matched.
- Re-keying stored relationships when a walk-on is merged into a card or two book entries are merged (the open item "book and world state following a merge").

**Anti-goals**
- A cast member losing its own relationships. Each writer keeps its full own view, as today.
- A pair vanishing while the player is talking about that person.
- A pair between two people who are both there being dropped because one of them is stored under an older identity.

## 4. Inherited rulings

- RP #41, fork 4 (2026-12-21): the Director reads the relationship trees and picks with `refs="RF#,RM#"` and `focus`; code resolves the cited rows into the writer's stage note. Stands. This design changes which pairs the Director reads, not that it reads them.
- The player's note names people too: an absent cast member and a book subject named in the note bring their pair into the Director's block (test "includes absent cast and subject named in oocNudge during ensemble Go on... turn in Director <relationships>"). Stands.
- Operator, 2026-12-26: writers are left as they are.

## 5. Approaches

1. **An option on the selection (picked).** `WorldStateSlice.select` gains a boolean that drops a relationship when one of its people is out of scope. The Director's call turns it on. The scope set already exists inside the selection, so the rule is one condition in one place, and every other caller keeps today's behaviour by default.
2. **Filter in the turn engine after the selection.** The engine would have to rebuild the selection's own scope keys. The same logic twice. Rejected.
3. **Send no relationships to the Director.** Against RP #41 fork 4 and against the ruling above. Rejected.

## 6. The design

### A. Which pairs the Director is sent

**In scope** (unchanged, `TurnEngine.#selectWorldStateForScene`): everyone present or remote in the scene, each one's book subject, every walk-on that has not departed, and every card, departed walk-on or book subject whose name or alias appears in the named text.

**The rule, new, for the Director only.** A relationship is sent when today's test passes (at least one end in scope) and neither end is a card or a walk-on that is out of scope. In the operator's words: a pair is dropped when one of its people is a card or a walk-on who is neither in the scene nor named.

**Ends that are book-only (kind `subject`) never cause the drop.** The engine cannot tell reliably whether a book-only person is there or named: some are stored under a slug that naming cannot reach (`his-wife`), some under an id that a later merge absorbed. Those pairs follow today's rule (sent when the other end is in scope). In *Echoes of Eldoria* that is 2 of 91 pairs.

**A walk-on that was merged into a card counts as that card.** A merge leaves the walk-on's stored pairs under its old handle. With the rule on, a merged walk-on is put in scope whenever the card it was merged into is in scope, so those pairs are not lost while that person is there.

**The named text for the Director, widened (the assistant's call).** Today: the player's line and the player's note. New: those two, and from the previous turn in the timeline (the reply before this one) each beat's speaker name and text. Reason: when the cast brings up an absent person, or someone speaks and then leaves, and the player answers without repeating the name, the pair would otherwise drop out in the middle of the exchange.

**How:**
- `WorldStateSlice.select`: new option `relationshipsInScopePeopleOnly` (boolean, default `false`), listed in `AllowedSelectOptionKeys`, a non-boolean rejected with `TypeError` and the message `relationshipsInScopePeopleOnly must be a boolean.`. In the relationship loop, whether each end is in scope is worked out once (`entityKeys` has its `kind:ref` key, or `subjectIdSet` has its ref: today's two tests). A relationship with neither end in scope is skipped (today). With the option on, a relationship is also skipped when an end whose kind is not `subject` is out of scope.
- `TurnEngine.#selectWorldStateForScene`: new option of the same name, default `false`, passed through to `WorldStateSlice.select`. With it on, in the walk-on loop, a walk-on for which `EncounterNpcRoster.isMerged` is true and whose card is already among the collected refs is added as an `npc` ref.
- The Director's call (`directorWorldStateSelection`): passes `relationshipsInScopePeopleOnly: true`, and its `namedText` gains, for each beat of `lastTimelineTurn`, the beat's `speakerName` and `text` (nothing when there is no previous turn).
- The narrator's call, the writers' call and the pedant's two calls are not touched and get the default.

**Facts that follow (nothing to build):**
- A walk-on who has left is out unless named. On `#87` that is Joren and Old Armand, 9 pairs.
- When the player's character is not in the scene (a flashback without them) and is not named, the pairs with the player's character are out too.
- Names match as whole words against a card's name and aliases, a walk-on's name and handle, or a book subject's label, name and other names. "Dorn" matches because the card has that alias; a nickname with no alias does not.
- The previous turn is the last one in the timeline whatever scene it was in; inside a flashback it is the flashback's last turn; on the first turn of a campaign there is none.
- The gate replan and the refusal retry reuse the same Director options, so they send the same block.
- `refs` are resolved from the store by code, not from the block. Nothing changes there.
- The same call serves the Solo Director, which gets the narrower block too.

### B. Citing a pair's own code (the assistant's proposal, not in the operator's ruling)

A real small fault: the rule tells the Director to cite a bond's code, the engine accepts only `RF#` and `RM#`, and the citation is thrown away. 53 logged drops on 2026-12-25.

**Now** (`Director.Settings.RelationshipContinuityRule`, Ensemble only):

> Relationship continuity: Check <relationships> before writing <direction>. When a bond, active facet (RF#), or milestone (RM#) bears on how a speaker feels or reacts right now (even during practical/tactical scenes), cite its codes in refs="RF#,RM#" and set focus="..." so their true dynamic shapes their tone. Never copy another character's private facet into <situation>, <narrator>, or a different character's <direction>.

**New:**

> Relationship continuity: Check <relationships> before writing <direction>. When a bond, active facet (RF#), or milestone (RM#) bears on how a speaker feels or reacts right now (even during practical/tactical scenes), set focus="..." so their true dynamic shapes their tone, and cite the facets and milestones that bear on it in refs="RF#,RM#". Only RF# and RM# codes can be cited; the R# at the start of a pair line cannot. Never copy another character's private facet into <situation>, <narrator>, or a different character's <direction>.

Nothing else in the Director's prompt changes. The pair lines keep their `R#` (a test pins it and the tagged output format names only `RF#,RM#`). The sentence is 113 characters longer.

## 7. Contract matrix

| Seam | Producer | Consumer | Persistence / migration | Templates, importers, UI | Verification |
|---|---|---|---|---|---|
| Director's `<relationships>` block | `TurnEngine` Director call, through `#selectWorldStateForScene` and `WorldStateSlice.select` (new option on), formatted by `WorldStateSlice.formatForPrompt` as today | `Director.plan` option `relationshipsText` (unchanged), Solo and Ensemble, first plan, gate replan and refusal retry | none; nothing stored changes | none | selection tests and real-flow engine tests (plan, Task 1); block size and `ref_dropped` count in play |
| `WorldStateSlice.select` options | the three engine callers and the pedant's two calls | the selection | none | none | default-off test proves the other callers' result is unchanged; non-boolean and unknown key rejected |
| Relationship rule sentence (part B) | `Director.Settings.RelationshipContinuityRule` | the Ensemble Director's system prompt | none | none | the sentence pinned whole in the Ensemble prompt; absent from the Solo prompt as today |

## 8. Left to the builder

Nothing of substance. Names of test constants and the placing of the new tests beside the RP #41 Task 4 suite.

## 9. Verification in play

On the next *Echoes of Eldoria* turns, read-only: the size and pair count of the Director's block against `#87` (12,661 characters, 43 pairs); every pair in it has its cards and walk-ons in the scene or named; `relationship.ref_dropped` lines with reason `invalid_code` against 53 on 2026-12-25; the Director's prompt tokens per call.

## 10. The assistant's calls, for the operator to overrule

1. The previous reply (its speakers and its text) counts as "named" for the Director.
2. Book-only people never cause a pair to be dropped.
3. A merged walk-on counts as its card.
4. Part B is included. It can be struck without touching part A.
5. The option lives on `WorldStateSlice.select` and is off by default, so the narrator, writers and pedant cannot change by accident.

## 11. What the review of Draft 1 settled (Sonnet, fresh, read-only, 2026-12-26)

Draft 1 dropped a pair unless both ends were in scope, whatever their kind. The review showed three ways that loses a pair between two people who are both there, each traced in code; the assistant checked each and the stored data of *Echoes of Eldoria*:

- A walk-on merged into a card keeps its stored pairs under the old handle (the merge rewrites witnesses only), and a departed walk-on is in scope only when named. No such row exists in *Echoes of Eldoria* today; the merge is one day old. Answered in Draft 2: a merged walk-on counts as its card.
- A pair stored with a `subject` end under a slug, or under a book id that a later merge absorbed, can never be brought into scope by naming. One such row exists in *Echoes of Eldoria* (`his-wife`). Answered in Draft 2: book-only ends never cause the drop.
- The widened named text read beat text only, so someone who spoke in the previous reply and then left was not counted. Answered in Draft 2: the speaker names are read too.

Also from the review: the player's character is in scope only through the scene lists or by name (stated as a fact in section 6); two of the plan's tests would have passed before the change (corrected in the plan); the ledger update was missing from the plan (added). Claims of Draft 1 the review confirmed in code: the scope rules, the Director's selection used only for its relationship lines, the previous turn correct in normal, continue, regenerate and flashback flows, beats always carrying text, the replan and retry reusing the options, the Solo Director getting the block without the rule, `refs` resolved from the store, the other callers unchanged by a default of `false`, the two existing tests still passing, the tight-window test's margin.

The assistant's own correction: its proposal to the operator said the walk-on pairs would stay; on `#87` both walk-ons had already left, so under the ruling their pairs go too unless named.

## 12. Amendment after the adversarial review of the build (fix round 1, approved by the operator 2026-12-26: "Run a fix round")

The review of the build (Opus) showed two places where section 6 A did not hold. Both are built and re-reviewed.

- **Flashbacks.** A flashback sets the present-day walk-ons aside (`sceneState.flashback.suspendedEncounterNpcs`), so the Director's call did not see them. Now the Director's call hands them to `#selectWorldStateForScene` as `suspendedEncounterNpcs`. A set-aside walk-on is never in scope by presence; it is in scope when named, or when merged into a card that is in scope.
- **"A merged walk-on counts as that card" runs both ways.** Naming a merged walk-on by its old name also puts the card it became in scope (for the Director only). The merged check runs after the naming pass, so the result does not depend on the order of the walk-ons.

Known limits, left as they are:
- A named archived card is not matched (as before this piece), so its pairs never reach the Director; it does come in through the old name of a walk-on merged into it.
- When a new live walk-on reuses the name of a walk-on that was merged into a card, saying that name also brings in that card's pairs.
- The Solo Director gets pairs only for named cards (Solo keeps only the player's character as present).
- The tight-window test has 38 tokens to spare after part B (it was 76).
