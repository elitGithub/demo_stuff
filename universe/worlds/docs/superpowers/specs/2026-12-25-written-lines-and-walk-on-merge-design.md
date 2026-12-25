# Lines written for someone who is not in the scene, and merging a walk-on into a cast member

Status: Draft 2 (2026-12-25), after a builder check against the code. The check showed that Draft 1 rested on two things that are not true (stored cut-away lines do not all record only their speaker as witness; a stored line carries no link to the walk-on who spoke it), so the way a scene line is recorded and what a merge does to earlier lines were both redone. Follows `GF-52` and the operator's ruling of the same day. **Approved by the operator 2026-12-25 ("Yes, approved'"), with its eight calls.** Plan: `docs/superpowers/plans/2026-12-25-written-lines-and-walk-on-merge.md`.

## 1. The ruling

Operator, 2026-12-25: "Then I agree with your view. The director must dcide, and it is up to the player to make it clear. If I write "she takes his hand in hers" she's THERE. If I narrate - or use narration '@:' to say something like "elsewhere...", the director should know its not there. Also, director should be able to merge npcs that are clearly that one specific npc."

Read as two pieces:
- **Part 1.** When the player writes a line for a cast member who is not in the scene, the Director decides from what the line says, and from the player's narration, whether it happens in the scene.
- **Part 2.** When a walk-on is clearly one specific cast member, the Director can merge her into that cast member.

Not read into it (named so it can be struck): merging two walk-on entries that are one person; a button for the operator to merge by hand.

## 2. What happens today (`GF-52`, *Echoes of Eldoria* `#16` to `#23`)

- A line `@Name: ...` for a cast member who is not Present or Remote before the turn is an "away" line (`PlayerMessageReader`, decided from the presence lists alone, again each time the stored turn is read). The Director is shown it marked "(away, not in the scene)", and its rule 1 ends "a line marked "(away, not in the scene)" describes an absent character elsewhere—NEVER bring them in". The Narrator does not see the line; since 2026-12-02 only the character herself is recorded as its witness; the Scribe leaves it out of the scene.
- The scene gate does not read such lines, so nothing in them can admit her.
- A walk-on cannot become a cast member. A walk-on's stored line holds no link to her entry, only the speaker name the Narrator happened to write.
- In the played scene the walk-on by the hearth kept speaking, gave a name of her own, and the cast member the operator meant walked in as a second woman once the player's own line named her.

## 3. Goals, and what this is not

- What the player wrote decides where a line happens. The player makes it clear; the Director reads it; unclear stays elsewhere.
- A cut-away stays possible with no new syntax: a line that happens elsewhere, or the player's narration saying so.
- A walk-on who is clearly a cast member becomes her, with no second person.
- Nothing already stored is rewritten: no earlier line changes its speaker, and no stored cut-away changes its meaning.
- Everything a turn changes can be undone by deleting or regenerating that turn, and a regenerate lets the Director decide afresh.
- Not here: Solo campaigns (no cast); flashbacks (a line written for an absent cast member already joins the flashback); a written line bringing someone in on a call; a merge of two walk-ons; a merge into a cast member who is already in the scene; an operator button.

## 4. Part 1: the Director decides where a written line happens

### 4.1 What the Director is told

- A line the player wrote this turn for a cast member who was not in the scene is shown marked "(not in the scene before this line)". Lines of earlier turns that stayed cut-aways keep today's mark.
- Rule 1's last sentence is replaced. Draft: "A line marked "(not in the scene before this line)" was written by the player for a Cast member who was not here. Decide from the line and from the player's narration where it happens. If it happens in this scene (they act on, answer or are seen by someone or something here), they ARE here and have been all along: emit `<npc_return handle="{slug}" here="yes"/>`. If it happens elsewhere, if the player's narration places it elsewhere, or if it is not clear, it is a cut-away: NEVER bring them in or emit `<direction>` for them. Talking ABOUT an absent character NEVER makes them present or remote."
- A cast member brought in this way has already acted this turn: the Director gives her a `<direction>` only for something more she does, never to redo what the player wrote for her.

### 4.2 What the gate and the engine do

1. `here="yes"` on `<npc_return>` is read. The gate admits an absent non-player cast member on it only when the player wrote a line for her in this turn; the set of cast the player wrote for is handed to the roster each time it is applied (the Director's call, the engine's re-apply, the clamp, the replan). `here` with no such line is ignored and the ordinary arrival rules apply. Two cast written for in one turn are judged one by one.
2. She counts as there all along: she is given this turn's lines, is a witness of the player's turn, is not narrated as arriving, does not count as an arrival for the scene gate, and the timeline notice does not say she arrived.
3. She is NOT counted as spoken to (a cast member admitted on a description is): the player wrote her line, so she writes a beat of her own this turn only when the Director directs her. The roster result therefore carries two lists, the described and the written-for; both mean "there all along", only the first means "addressed".
4. The line or lines the player wrote for her this turn become lines of the scene: the Narrator and the cast who answer are shown them, and everyone in the scene is recorded as a witness.
5. **How it is recorded.** Each stored line gains one stored yes/no: "taken as a line of the scene though its speaker was not in it before the turn". It is written when the turn is committed. "Away" becomes: absent before the turn (as today) AND not so marked. Every line stored before this change has no mark and reads exactly as today. One schema step, one column.
6. **Regenerate.** The mark "(not in the scene before this line)" is worked out from who was in the scene before the turn, never from the stored yes/no, so on a regenerate the Director is asked again and may decide the other way; the commit then stores the new answer.

### 4.3 Examples

| The player writes | The Director decides |
|---|---|
| `@Seraphina: She takes his hand in hers. "Seraphina."` | Here. She is in the scene and has been. |
| `@: Elsewhere, at the keep...` then `@Halden: He counts the silver twice.` | Elsewhere: the narration says so. |
| `@Lize: I wonder how they are faring.` | Not clear: elsewhere, as today. |
| `@Halden: Back at the keep, he bars the solar door.` | Elsewhere: the line says so. |

## 5. Part 2: merging a walk-on into the cast member she is

### 5.1 What the Director writes

`<npc_merge handle="{walk-on handle}" into="{cast slug}"/>`

Rule, draft: "When a walk-on in the scene is clearly one specific Cast member who is not in the scene (the walk-on's looks fit exactly one Cast member listed with looks:, or the player's line or narration says who they are), merge them: emit `<npc_merge handle="{handle}" into="{slug}"/>` and from then on direct the Cast member, not the walk-on. Never merge on a guess, and never into a Cast member who is already Present or Remote."

The gate accepts a merge when the handle is a walk-on now in the scene and `into` is a non-player cast member who is neither Present nor Remote. It is applied after returns and before directions, and wins over a return of the same cast member in the same answer; a direction to the merged handle goes to the cast member. Otherwise the merge is refused, the Director is told why, and it may answer once more, as with the other roster refusals. Whether the looks fit is the Director's judgment.

### 5.2 What a merge does

1. **The walk-on is retired, not removed.** Her entry stays, marked as merged into that cast member (one new stored field on a walk-on's entry). She can no longer be brought back or directed, the Director's lists show her as "is {cast name}", and her handle stays taken, so no later walk-on inherits it. What the world state and the Scribe's book already hold about her keeps pointing at an entry that exists.
2. **The cast member is in the scene and counts as there all along** (as in 4.2, item 2), and from the turn the walk-on was introduced she is added as a witness of the lines of that scene, so her own mind is shown what was said and done while she was "the woman by the hearth".
3. **Her earlier lines are not re-named.** They stay in the record under the name they were played under. Her own mind is told, in its note for the turn, which name or names she went by, and that those lines were hers. (A stored line carries no link to the walk-on, only a name the Narrator wrote, which may vary from line to line or be shared by two walk-ons; re-naming by that name would be guesswork over stored turns.)
4. **The timeline** says who she turned out to be ("the woman by the hearth is Seraphina Valecrest") in place of "left" and "arrived".
5. **Undo.** The merging turn records which lines gained her as a witness. Deleting that turn takes her out of those lists again; the walk-on's entry and the scene come back through the snapshots that already exist. A regenerate of the turn undoes the same before the Director is asked again, so it may decide differently. Her brain's reading mark is moved back so that the lines she now witnesses count as unread.

### 5.3 Left for later, and what is true until then

- The Scribe's book keeps its entry for the walk-on beside the cast member's. Folding one into the other uses a ruling the book has but that a deleted turn cannot take back today; that needs its own design.
- World-state rows about the walk-on (things she held, a relationship someone has with her) stay under her retired entry. Re-pointing them meets the rule that two people have one relationship row, and the per-turn world-state snapshot is taken too late to undo it.
- The name the story used for her ("Maren") does not become an alias of the cast member: a later line written as `@Maren:` would start a new walk-on.
- A merge when the walk-on was introduced in an earlier scene: she is added as a witness from her introduction on, also for turns she sat out.

## 6. Producer, consumer, persistence, screens, verification

| | Part 1 | Part 2 |
|---|---|---|
| Producer | `Director.mjs`: rule 1, `here` on the `<npc_return>` format line and parser; `SpeakerLabel` / `PlayerMessageReader`: the mark on this turn's line. | `Director.mjs`: `<npc_merge>` (recognised tags, format line, repair lines, parser), the rule; the Director's walk-on lists showing a merged entry. |
| Consumer | `SceneRoster.mjs` (`#isCastArrivalAllowed`, the written-for list beside the described one, the correction text); `TurnEngine.mjs` (which cast the player wrote for this turn, passed at every roster application; her lines among this turn's lines; witnesses; the consumers of the described list, each deciding whether it means "there all along" or "addressed"); `PlayerMessageReader.isAwayStoredBeat` and its readers (`HistoryWindow`, `ScribeIntakeAdapter`, `MuseService`, `SceneImageService`, the Scribe's filters), which need no change beyond the one test. | `SceneRoster.mjs` (`applyPlan`: the merge, its rejections among the reasons that allow a second answer, the correction text; a merged entry cannot return or be directed); `TurnEngine.mjs` (apply at commit; there all along; the note in her mind's request; regenerate order); `SqliteStore.mjs` (witnesses added inside the turn's commit; undo on delete and on regenerate; the brain's reading mark; the reset to turn one); `CharacterBrain.mjs` (the note). |
| Persistence, migration | One schema step: a nullable yes/no on a stored line. Old rows are untouched and read as today. | The same schema step: a nullable link from a walk-on's entry to the cast member she was merged into. The list of lines that gained a witness travels in the Director's plan stored with the turn. |
| Templates, importers, screens | The composer's preview says "(away)" for such a line today; it says "(not in scene)" so as not to promise a cut-away. Importers and opening turns write no mark. | The timeline notice (`SceneChangeSummary`); the Inspector's walk-on list shows a merged entry as merged and offers no return. |
| Verification | The four examples of 4.3 through real turns; two cast written for in one turn; a cut-away still isolated in history, the Scribe and scene images; delete and regenerate with the decision reversed; an old stored turn read as before. In play: *Echoes of Eldoria* `#18` replayed. | Real turns with a walk-on who spoke over several turns under more than one name; a refused merge; merge plus return in one answer; delete, regenerate and reset; her mind's request holding the earlier lines and the note. In play: the hearth scene replayed from `#16`. |

## 7. Calls made in this draft, for the operator to strike

1. **Earlier lines keep the name they were played under.** After a merge the hearth woman's old lines still read "hearth-woman"; Seraphina's own mind is told they were hers and is shown them. Re-naming stored lines was Draft 1's intent and is dropped: the only handle on them is a speaker name the Narrator wrote.
2. The Director says a written line is in the scene with `here="yes"` on the tag that brings her in; without it, bringing her in is an ordinary arrival and her line stays a cut-away.
3. A cast member the player wrote for is not made to answer in the same turn; she writes only if the Director gives her something more to do.
4. "Not clear" means elsewhere.
5. A merge needs the cast member to be out of the scene.
6. The book and the world state do not follow a merge in this piece (5.3).
7. A written line never brings someone in on a call, and neither works inside a flashback.
8. One schema step, two nullable fields.

## 8. What the build settled beyond this draft (2026-12-25)

The plan carries the detail; where it differs from the sections above, the plan wins. Behaviour decided while planning and building, each from a review finding:

1. Earlier lines: she is taken as a witness from the player's turn of the exchange that introduced the walk-on, never of cut-aways or flashback turns. Her own model, the Director and the Narrator are each told the walk-on's earlier name ("Earlier names ...", "earlier called ...").
2. A merged walk-on never comes back as a walk-on: her old handle means the cast member; with the cast member archived it is an unknown handle. Her handle can never be added again; her name can, only by or beside another walk-on who bears the same name.
3. A brain round of hers that is running when the merge is committed no longer writes her reading mark forward again, so the lines she gained are read by her next round. Undoing a merge does not put the mark back where it stood; she reads a few turns again.
4. A campaign reset undoes merges before it clears the review flags, so no kept relationship row is left flagged.
5. In the Inspector a merged entry has no control that brings her back, on the link alone; saving the scene editor never sends a merged entry's presence. The controls on the Active and Remote cards stay (a merged entry reaches them only if her presence is changed through the API).
6. A turn that changes the scene and merges shows no "is" notice on the timeline, as such a turn shows no arrivals.
7. The Ensemble Director's system prompt is about 22,200 characters with the merge rule. A fallback Director model with a context under about 13,200 tokens can no longer have a malformed answer repaired (the repair request no longer fits and is skipped).
8. Still as 5.3 says: after a merge the Scribe's extraction over earlier turns can write relationship or "who knows" rows under the walk-on's name.
9. Found beside this work, older than it, not fixed: `GF-53` (a pair stored without a walk-on snapshot does not give walk-ons back) and `GF-54` (the scene editor open during a turn sends a departed walk-on back as active on Save).
