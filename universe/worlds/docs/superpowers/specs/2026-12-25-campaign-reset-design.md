# Reset a campaign to turn one

Status: Draft 2 (2026-12-25), after the plan's draft and its adversarial review were read back into it (walk-ons, when play began, the extractor's read point, card fields, the card-entry rules, five tasks). Approved by the operator in principle ("Yes, exactly. It removes all the play."; "I said yes already, I am aware of what a RESET is"). The plan pass reads this as a builder and reports gaps; an adversarial plan review follows before any code.

**Built 2026-12-25**, five tasks, each built, tested and adversarially reviewed (plan: `docs/superpowers/plans/2026-12-25-campaign-reset.md`). What the builds and reviews changed against the text below is in section 9, items 9 to 17; where they differ, section 9 wins. Not done: a check in a browser.

Tracked in `docs/RP-TUNING-LEDGER.md`, row "Reset a campaign to turn one"; the code read behind it is that ledger's section *Reset to Turn One: code read for the design*. Line numbers are for the working tree at `c9a5df2` plus the uncommitted world defaults tasks; the builder confirms each.

## 1. Why

The operator, 2026-12-25: "a reset button to campaigns. So I can take echoes of Eldoria and reset it to turn one." The only way back today is Delete last turn, one turn at a time.

**Goal.** One action that takes a campaign back to its start: turn one stays, everything play produced goes, everything the operator authored stays.

**Not goals.** Rewinding to any other turn. An undo. Removing reply-log files. Touching lore, rules, settings, the premise or the spend log.

**It would be a failure if** a reset left the campaign in a state the engine cannot play from; removed something the operator authored that the database can tell from play; or ran while a turn, the after-turn job or a brain round was running.

## 2. Operator rulings

| # | Ruling |
|---|---|
| X1 | "a reset button to campaigns ... reset it to turn one." |
| X2 | Keep turn one and everything authored; remove everything play produced: "Yes, exactly. It removes all the play." |
| X3 | The limits of section 4 are known and accepted: "I am aware of what a RESET is". |

## 3. What a reset does

Everything below happens in one database transaction. If any step fails, nothing changes.

### 3.1 Which turns stay

- If the campaign's first turn (lowest `seq`) is an assistant turn, it stays and every later turn is removed. `keptSeq` is that turn's `seq`.
- Otherwise (the first turn is the player's, or there are no turns) no turn stays and `keptSeq` is 0.
- A campaign with nothing to remove (no turn after `keptSeq`) is still reset: the steps below run and are harmless.

Nothing marks a campaign's opening turns (`turns` has no such column), so "turn one" is taken literally.

### 3.2 The scene

The campaign's `scene_state_json` becomes, in this order of preference:

1. the `scene_state_before_json` of the first removed turn (the scene as it stood when play began);
2. when no turn is removed, the scene is left as it is;
3. when the first removed turn has no stored "before" state, the kept turn's `scene_state_after_json`;
4. when that is missing too, the reset is refused with a clear error and nothing changes.

The restored state goes through the store's own scene-state parser (`#parseSceneState`), as Delete last turn does (`SqliteStore.mjs:6410-6462`).

### 3.3 Table by table

| Data | What the reset does |
|---|---|
| `turns`, `beats` | Turns with `seq > keptSeq` are deleted; their beats, findings and turn-linked scene images cascade. |
| Flashback-exit knowledge entries | Before a removed assistant turn is deleted, the existing clean-up used by Delete last turn (`#cleanupFlashbackExitOnDelete`, `SqliteStore.mjs:11646`) runs for it, so the card entries a flashback exit wrote are removed. |
| `encounter_npcs` | Replaced from the snapshot (`encounter_npcs_before_json`) of the first removed turn, in order, that carries one (`#replaceEncounterNpcsInTx`). When no removed turn carries one, walk-ons are not touched. Nothing is deleted by turn number: the wizard stamps a campaign's opening walk-ons with turn 1, and a rule by number would delete them in a campaign whose first turn is the player's. |
| `campaign_hooks` | Every hook goes back to unused: status reset, consequence, started and resolved turn numbers cleared. Text, position and any hook the operator added later stay. No snapshot is used. |
| World state: `campaign_items`, `character_relationships`, `relationship_facets`, `relationship_milestones`, `character_pacts` | Rows made by play are deleted. "Made by play" means the row carries an origin mark (`source_turn_id` from the extractor, or `round_character_id` from the brain) AND was created at or after play began. "When play began" is the creation time of the first removed turn that carries a hooks snapshot, which is the first turn the engine played: wizard opening turns and imported turns carry none, and imported turns keep the dates of the chat they came from. When no removed turn was played by the engine, world state is not touched. The marks alone are not enough: the extractor and the brain also set them on rows they only update (`WorldStateStore.mjs:1512-1513`, 1724 to 1726), and those rows may be the operator's. A row created before play began stays, with whatever text play left on it. Any milestone with a turn number after `keptSeq` is deleted. Knowers cascade. `needs_review` is cleared on what stays. `campaigns.world_state_last_turn_seq` goes to 0 when a turn was removed, so the extractor reads the kept opening turn again (it reads only turns above that number, and what it had taken from the opening turn was created after play began and is removed). Counters are not lowered. No snapshot is used. With no turn to remove, world state is not touched. |
| Card fields the brain filled (`characters.card_json`) | A `field` proposal is only ever accepted on an empty card field (`SqliteStore.mjs:11289-11295`), so there is no older text. For each accepted `field` proposal: when the field still holds exactly the proposal's text it is emptied again; when the text differs, the operator has changed it and it stays. |
| `card_entries` | In this order: entries the operator wrote that a round retired go back to current (`retired_by_round_character_id` set, `author = 'operator'`); an entry the operator wrote that was replaced goes back to current when it has at least one later entry in its chain (`replaces_entry_id`), every later entry was written by a round, and none of them was retired by hand; it stays replaced when the operator wrote a later one, whose text then stands. Entries are put back newest first, and an older entry is not put back when its kind allows one current entry and the character already has a current one the operator wrote; every entry with `author = 'round'` is deleted; `needs_review` is cleared on what remains. |
| `brain_proposals`, `brain_reads`, `brain_summaries`, `brain_round_characters`, `brain_rounds` | All rows of the campaign are deleted, after the list of section 3.4 is collected and after the card entries are put back (deleting rounds nulls the links those steps read). |
| `findings` | All rows of the campaign are deleted. |
| `scene_images` | Those tied to a removed turn go with it. Those with no turn stay. |
| The Scribe's book (`scribe_books`), campaign types that run the Scribe | Replaced by a fresh book, built the way a new campaign's is: an empty log, then the character-subject sync and the filing of card facts that follow a campaign's creation. Each character's `scribe_subject_id` and the `filedFactIds` on their cards are renewed by that sync. Rulings, notes and answers given during play go with the old book. |
| `campaigns` | `scene_state_json` (3.2), `world_state_last_turn_seq`, `updated_at`. Nothing else. |
| `characters` | `card_json` changes in two ways only: card fields the brain filled are emptied (the row above), and `filedFactIds` is renewed with the fresh book. |
| `glossary_entries`, `campaign_rules`, `campaign_scene_styles`, `character_avatars`, `spend_log`, reply-log files | Untouched. |

### 3.4 What the reset reports

The result names what could not be put back, collected before the brain's rows are deleted:

- `removedTurnCount`, `keptOpening` (whether a first assistant turn stayed);
- `rewrittenRelationshipCharacters`: the names of the characters whose brain rewrote a relationship or facet that stays (rows that survive the world-state step and still carry a `round_character_id`).

Card fields are not in the result: the ones the brain filled are emptied again (3.3).

The page shows it after the reset, in a banner. Nothing is shown before the confirmation beyond the confirmation itself.

## 4. Limits, accepted (X3)

1. Withdrawn 2026-12-25. Draft 1 said a card field the brain rewrote could not be put back. That rested on a wrong reading: the brain can only fill a field that is empty, so the reset empties it again (3.3). What remains of this limit: a field the brain filled and the operator then edited keeps the operator's text.
2. A relationship the brain rewrote in place keeps the rewrite. The characters concerned are listed.
3. A world-state row with no origin mark is kept, whoever made it (hand edits, campaign presets, Pedant rulings, the migration and restructure passes).
4. Rulings, notes and answers the operator gave during play are in the Scribe's book and go with it.
5. There is no undo.

## 5. Guards

The reset is refused, with a conflict the page shows, while any of these holds for the campaign: a turn is in flight; the after-turn job is running; a brain round is running (`getRunningBrainRound`, `SqliteStore.mjs:3497`); any model call is active; the campaign is being deleted. These are the guards of Delete campaign (`Router.mjs:2509-2545`) plus the brain round. The route takes the exclusive campaign lock and aborts and clears the after-turn bookkeeping first, as Delete campaign does.

After the transaction the engine forgets its per-campaign bookkeeping status (`TurnEngine.mjs:1647-1650` does the same after a delete).

## 6. Shape of the build

| Layer | What |
|---|---|
| `src/store/WorldStateStore.mjs` | One method that removes the play-made world-state rows of a campaign and clears `needs_review` on the rest (3.3). |
| `src/store/SqliteStore.mjs` | One public method that does everything of 3.1 to 3.4 except the Scribe's book, in a transaction, and returns the result. It reuses `#parseSceneState`, `#replaceEncounterNpcsInTx`, `#cleanupFlashbackExitOnDelete`, `#clampCampaignWorldStateLastTurnSeq`, `#bumpChangeSeq`. |
| The Scribe | One way to give a campaign a fresh book: the sequence the wizard route and the importer already run after creating a campaign (`ZetaPlotImporter.mjs:660-705`; the plan names the exact calls), shared, not copied. |
| `src/engine/TurnEngine.mjs` | One method beside `deleteLastTurnPair`: lock, the bookkeeping and brain-round refusals, one store transaction holding the store reset and the fresh book, then the status clean-up. |
| `src/http/Router.mjs` | `POST /api/campaigns/:campaignId/reset`, body `{}`, with the guards of section 5; answers the result. |
| `public/api.mjs` | `resetCampaign(campaignId, { signal })`. |
| `public/components/CampaignModal.mjs`, `public/app.mjs` | A "Reset to turn one" button in the edit footer beside Delete (Save stays rightmost); it closes the window and asks for confirmation in the existing confirm modal (title "Reset campaign?", message naming the campaign and saying every turn after turn one and everything play produced is removed and that it cannot be undone, confirm label "Reset", busy label "Resetting..."). After the server answers, the page reloads that campaign as it does when a campaign is selected, and shows the result in the global banner. |

## 7. Seam matrix

| Seam | Producer | Consumer | Persistence, rollback | Screens | Verification |
|---|---|---|---|---|---|
| The reset | The campaign window's button | The route, the engine, the store, the world-state store, the Scribe | One transaction; refused states change nothing | Confirm modal; full reload of the campaign; result banner | Store tests on a campaign played through real commit paths: Solo and Ensemble; with and without an opening turn; hooks, walk-ons, world state, card entries (round-written, retired by a round, replaced by a round, flashback-exit entries), brain rows, findings, images, the book. Engine tests: refusals; a turn can be played after a reset. HTTP tests: statuses and guards. UI tests: confirmation before the request, reload and banner after. |
| The result | The store | The page's banner | Not stored | Banner text | Tests with an accepted `field` proposal and an accepted `rel_*` proposal |

Every test uses an isolated database. The proof on real data is the operator's reset of *Echoes of Eldoria*.

## 8. Order of building (for the plan to settle)

Five tasks, as the plan review cut them:

1. 1a: the store's reset of turns, scene, walk-ons, hooks and world state, with the world-state store method.
2. 1b: the store's reset of card fields, card entries, the brain's rows and findings, and the result.
3. 2a: the two character-sync methods move from the router to the Scribe's service and the wizard route and the importer call them there. No behaviour changes.
4. 2b: the fresh book, the engine method, the route and the client call.
5. 3: the button, the confirmation, the reload and the banner. After the server answers the page sets the banner, clears the Inspector drawer as the delete-campaign flow does, then reloads the campaign.

## 9. Calls made by the assistant

1. The list of what cannot be put back is shown after the reset, not before the confirmation.
2. Hooks are reset field by field and world state by its origin marks; neither uses a turn snapshot, because a snapshot restore would also undo what the operator added or edited later, and world-state snapshots are usually missing.
3. A campaign whose first turn is the player's keeps no turns.
4. A running brain round refuses the reset.
5. No safety copy of the database is made. The operator can copy the database file first if they want one.

Calls added after the plan's draft read the design as a builder (2026-12-25), recorded in the plan as rulings R1 to R4:

6. World state is "made by play" only when it is marked and was created after play began (the table of 3.3). The draft's own table would have deleted an authored relationship the brain had merely rewritten, together with its authored facets and milestones.
7. Among card entries the operator's latest word wins: an older entry is not put back over a later one the operator wrote, nor beside a current one of a kind that allows one.
8. `rewrittenRelationshipCharacters` is read from the rows that survive: the characters whose brain round is still named on a relationship or facet after the world-state step. A proposal does not record whether it created a row or rewrote one, so the proposals cannot say.
9. Walk-ons are restored from the first removed turn that carries a walk-on snapshot. When that turn was played inside a flashback and the restored scene is not one, the walk-ons the flashback had set aside are restored instead of the flashback's cast.
10. A flashback is play. When a flashback was begun right after the opening, before any normal exchange, the first removed turn was played inside it, so the stored "before" scene is the flashback. The reset then restores the scene and the walk-ons that flashback had set aside; a reset never leaves a campaign inside a flashback. The same holds for a flashback that is open when the reset runs: with no turn to remove, the scene and walk-ons it set aside are restored (this amends 3.2, which left the scene alone when nothing is removed); and when no removed turn carries a walk-on snapshot, the walk-ons the open flashback set aside are restored, since the scene that holds them is about to be overwritten.
11. A campaign with no authored opening whose first turn the AI wrote keeps that turn: turn one stays, whoever wrote it.
12. The reset undoes the brain's acts on card entries and keeps the operator's. So when a round retired the operator's status A, the operator then wrote status D and retired D by hand, A comes back: the operator never retired A.
13. When no removed turn was played by the engine, world state is not cleaned (section 4), so a relationship the brain only created survives too, and its character is named in `rewrittenRelationshipCharacters` with the rewritten ones. The list is "whose relationships to look at".
14. A brain field proposal whose text has no content (a lone dash) is stored on the card as the "unknown" mark, which is not the proposal's text, so the reset leaves that mark.
15. Card-entry candidates are walked by the time the brain's act on them took effect (the decision time of the accepted retire or replace proposal that names the entry), newest first; an entry's `updated_at` is only the fallback, because Keep rewrites it.
16. An operator entry that a round replaced, whose replacement the operator then edited or retired by hand, stays `replaced` (the operator's later word wins). Once the round's entry is deleted, no history leads to that older text any more.
17. The reset empties Scribe's book; it never renumbers it. When a book existed, the fresh book carries the old one's counters, so no subject or fact id is handed out a second time, and a kept world-state row that points at an old subject can go stale but can never be taken over by a different subject. This replaces the earlier rule that a reset campaign has a book exactly when a new campaign would: a campaign that had a book keeps an empty one.

Two limits of the "created after play began" rule, found by the second plan review and accepted under X3: a world-state row the extractor made before the first played turn stays (Update memory pressed on an opening or an imported history before play; or the very first played turn regenerated, or deleted and replayed, after its world-state snapshot had been cleared), and the opening is then read again on top of it; and a row the operator added by hand during play that play later touched is removed, since it then carries a mark and a date after play began. Both show in the Inspector and can be corrected by hand.

More limits the plan pass found, accepted under X3: a walk-on the operator added during play is removed with the rest when the first removed turn carries a walk-on snapshot; a world-state row the operator wrote that names a Scribe subject (not a character) may point to a subject the fresh book no longer has; when a flashback was begun before the first played turn, the restored scene is that flashback's; the confirmation says "after turn one" even for a campaign whose first turn is the player's, where no turn stays.
