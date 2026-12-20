# Finding State "Fixed by Hand" on Reply Edit — Design Specification

Date: 2026-12-20
Scope: `universe/worlds`
Status: Approved by the operator 2026-12-20 ("Approved"), with the twelve calls of section 11 standing. Builder check done the same day. Plan written 2026-12-20 (`docs/superpowers/plans/2026-12-20-finding-fixed-by-hand.md`), awaiting operator approval; section 14 lists what planning changed here. Nothing built.
Ledgers: `RP #40` in `docs/RP-TUNING-LEDGER.md` (first piece of the Pedant work)

---

## 1. Problem Statement

When the Pedant is right about a small slip, the operator corrects the reply by hand in the chat and then dismisses the card (operator 2026-12-20: "What I did, I edited the model's reply in the RP chat, so the error is gone."). Worlds records only the dismissal. Two things follow:

1. Every true catch costs two steps: the edit, then the dismissal.
2. `dismissed` means both "the Pedant was wrong" and "the Pedant was right and I fixed it", so the operator's verdicts cannot be used to judge the Pedant.

Read from `local/worlds.sqlite` on 2026-12-20 (read-only): 50 findings across the two Ensemble campaigns, 46 dismissed. In *Finally Unsealed* seven of the dismissed ones were hand fixes: "Syphira" at `#3`, `#15`, `#35`, `#43`, `#109`, "his iron-gray eyes" at `#156`, "Her quick hazel eyes" at `#199`.

## 2. Operator Rulings (2026-12-20)

- "We'd need a way to have a "fixed by hand" state that matches "player edited AI response"".
- "And I agree to this build. When editing, immediately re-assess it."
- Nothing is corrected automatically on the Pedant's own certainty (objection of the same day; it bounds this design: the only thing that changes a reply here is the operator's own edit).

## 3. Facts Read From the Code and the Data (2026-12-20)

- **The edit.** `PATCH /api/campaigns/:id/turns/:turnId` with `text` and `beatId` (`src/http/Router.mjs:3578-3609`) calls `TurnEngine.editTurn` (`src/engine/TurnEngine.mjs:2010-2089`) under the campaign lock, after `#requireIdleCampaign` and `#abortCampaignBookkeeping`. Inside one store transaction it calls `store.updateBeatText` (`src/store/SqliteStore.mjs:5811-5845`), reports the turn as changed, and in a campaign that runs the Scribe withdraws the turn from the saved book. It reads and writes no finding. The route answers `200` with the mapped turn.
- **The states.** `FindingStatus` has `open`, `dismissed`, `ruled`, `told` (`src/store/enums/FindingStatus.mjs`). `findings.status` carries `CHECK (status IN ('open', 'dismissed', 'ruled', 'told'))` (`src/store/schema.sql:171`). No upgrade step has ever changed that `CHECK`.
- **Schema upgrades.** `SchemaUpgrades.Latest` is `25` (`src/store/SchemaUpgrades.mjs:16`). The runner in the `SqliteStore` constructor turns `foreign_keys` off for an upgrade, runs `schema.sql`, then every step above the stored version, sets `user_version`, runs `PRAGMA foreign_key_check`, and turns `foreign_keys` back on (`src/store/SqliteStore.mjs:1059-1150`). A fresh database runs no step. Step v21 is the precedent for widening a `CHECK`: create `<table>_v21`, copy with an explicit column list, drop the old table, rename, re-create the index (`SchemaUpgrades.mjs:288-327`, `1340-1346`). Step v24 added `speaker_kind`, `speaker_ref`, `speaker_label` to `findings` with `ALTER TABLE ... ADD COLUMN`, so an upgraded database holds those three columns last while `schema.sql` lists them after `speaker_character_id`.
- **How a quote is accepted when a finding is filed** (`src/scribe/PedantService.mjs`): a contradiction through `#appearsInReply(message, cleanedSaid)` (`:1617`; lower-cased word sequence over every block, punctuation and apostrophes dropped, `:392-399`); a misspelling through `#appearsInReply(message, cleanedWritten, { wordsOnly: true })` (`:1890`; whole-word match, `:371-390`); a leak through `#speakerBeatMatchesLeak(message, speakerEntry, claim.words)` (`:1752`, `:1803`; only Character blocks that belong to the speaker, `:437-472`). The stored `quote` is the text each test was given (`:1652`, `:1704`, `:1772`, `:1822`, `:1958`). `message` is built from the turn with `ScribeIntakeAdapter.fromTurns` (`:707-718`).
- **Store.** `resolveFinding(campaignId, findingId, status)` sets any valid status and does not look at the current one (`SqliteStore.mjs:7068-7083`). No method lists the findings of one turn. `dismissAllOpenFindings` touches `open` rows only.
- **Browser.** `onSaveEdit` (`public/app.mjs:1049-1064`) replaces the turn in the chat and refreshes memory; it does not call `#refreshFindings` (`:3854-3870`), so the Findings view and its badges are stale after an edit. The Findings view lists `open` findings only and offers no status filter; nothing in `public/` reads `finding.status`.
- **Other paths that change a reply** delete that turn's findings (full regenerate and turn-pair delete by `ON DELETE CASCADE`, single-beat regenerate by an explicit `DELETE`, `SqliteStore.mjs:6033`). They are not touched here.
- **The rule on the real history.** "The reported words are no longer in the saved reply" picks out exactly the seven hand fixes of section 1, and leaves the brass rim at `#168` (dismissed without an edit) alone. A plain substring test gets one wrong: the `#39` finding stores "the fourfold surge hit Morwen's blood" and the reply reads "The fourfold surge hit Morwen's blood". The Pedant's own word-level test does not have that problem.

## 4. Goals, Non-Goals, Anti-Goals

**Goals**

1. A fifth finding state, `fixed_by_hand`, stored in the database.
2. When a reply edit is saved, the server re-assesses that turn's open findings in the same transaction and moves to `fixed_by_hand` each one whose reported words are no longer there.
3. The operator sees the result at once: the card leaves the open list and the counts drop without a reload.

**Non-goals**

- The one-click replacement on the card (next piece; it will save through the same edit).
- A second Pedant run on the edited reply.
- A stored or visible "edited by the player" mark on the reply itself.
- Relabelling past findings.
- A list of resolved findings in the Inspector.

**Anti-goals (a build that does any of these fails)**

- A model call anywhere in this path.
- The browser deciding a finding's state.
- A finding already `dismissed`, `ruled` or `told` changing state because of an edit.
- A finding leaving `open` while its reported words are still in the reply.
- An edit that fails or rolls back leaving a finding marked.

## 5. Approaches

- **A. The server re-assesses on save, with the Pedant's own acceptance test (chosen).** The test that admitted the finding is run again on the edited turn; a finding that no longer passes is fixed by hand. No new matching rule exists to drift from the old one, and the `#39` case shows why a new one would be wrong.
- **B. A "Fixed" button on the card.** Rejected: it is still a second step after the edit, and the state would not be tied to the edit the operator asked it to match.
- **C. Derive the state when findings are read, store nothing.** Rejected: the verdict has to be stored to be filtered, synced and replayed later.
- **D. Run the Pedant again on the edited reply.** Not built: the edited text is the operator's own words, and a fresh run would raise cards against them. Listed in section 11 as a call.

## 6. Shared Contract Matrix

| Contract | Producer | Consumer | Persistence / Migration | UI | Verification |
|---|---|---|---|---|---|
| `FindingStatus.FixedByHand` (`'fixed_by_hand'`, label `Fixed by hand`) | `PedantService.reassessTurnFindings` | `SqliteStore.resolveFinding`, `listFindings` status filter, `Router` `GET .../findings?status=` | `findings.status` `CHECK`, schema v26 | none (non-open findings are not listed) | `tests/store.test.mjs`, `tests/scribe.test.mjs`, `tests/http.test.mjs` |
| `findings` table shape | `schema.sql` (fresh), `SchemaUpgrades` step 26 (upgrade) | every `findings` reader and writer in `SqliteStore` | rebuild with the widened `CHECK`, both indexes re-created | none | `tests/store.test.mjs` schema-upgrade suites; the nine test files that pin `ExpectedLatestVersion` (ten places) |
| Result of `TurnEngine.editTurn` and body of the `PATCH` route: `{ turn, fixedFindings }` (today: the turn alone) | `TurnEngine.editTurn` | `Router` edit route, `public/api.mjs` `editTurn`, `public/app.mjs` `onSaveEdit`, every test that reads the result | none | Findings view and badges refresh; one notice | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| What `TurnEngine` requires of a Pedant service: `checkTurn` and `reassessTurnFindings` (today: `checkTurn`) | `PedantService` | `TurnEngine` constructor check (`TurnEngine.mjs:364`) | none | none | `tests/engine.test.mjs` and the other suites whose Pedant stubs carry only `checkTurn` |

Whole-database sync is unchanged, with the consequence every schema step has: a database upgraded to v26 is refused by a copy of Worlds still on v25 (`SqliteStore.mjs:1062-1066`), so both PCs need this code before they sync.

## 7. Backend

### 7.1 `FindingStatus` (`src/store/enums/FindingStatus.mjs`)

Add `FixedByHand: 'fixed_by_hand'` and its `label()` case, `Fixed by hand`.

### 7.2 Schema v26 (`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`)

- `schema.sql`: the `status` `CHECK` becomes `('open', 'dismissed', 'ruled', 'told', 'fixed_by_hand')`.
- `SchemaUpgrades.Latest = 26`, and one step `version: 26`, guarded by `hasTable(findings)`, that follows the v21 pattern: create `findings_v26` with the `schema.sql` definition, copy all 17 columns with an explicit column list (`id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id, speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary, quote, status, created_at`), drop `findings`, rename, then create `idx_findings_campaign_status` and `idx_findings_campaign_created` again (dropping the table drops them, and `schema.sql` has already run by then).
- The step contains no `PRAGMA`; the runner owns foreign keys and the integrity check.
- This step is one job: the table change. It moves no data between states.

### 7.3 `SqliteStore` (`src/store/SqliteStore.mjs`)

One new read: the open findings of one turn, `listOpenFindingsForTurn(campaignId, turnId)`, returning rows mapped by `#mapFinding`, oldest first. It is bounded by what the Pedant files for one reply (the largest turn on record holds 11). The state change uses the existing `resolveFinding`.

### 7.4 `PedantService.reassessTurnFindings` (`src/scribe/PedantService.mjs`)

A synchronous method with no model call: `reassessTurnFindings({ campaignId, turnId })`.

1. Builds `message` from the stored turn alone: `store.getTurn`, the campaign's `playerCharacterId`, and the player character's name read the way `ScribeService.loadState` reads it (`src/scribe/ScribeService.mjs:216-222`), passed to `ScribeIntakeAdapter.fromTurns([turn], { playerCharacterId, playerName }).messages[0]`. `scribeService.loadState` is not called: an edit must not replay the whole book. That `fromTurns` call is already written twice in `checkTurn` (`:707-710`, `:721-724`); it becomes one helper used by all three places.
2. Loads the turn's open findings (7.3). None: returns an empty list.
3. For each finding, runs the acceptance test of its kind on `finding.quote`:
   - `contradiction`: `#appearsInReply(message, quote)`.
   - `name_mismatch`: `#appearsInReply(message, quote, { wordsOnly: true })`.
   - `secret_leak` with a stored speaker (any of `speakerCharacterId`, `speakerRef`, `speakerLabel` set): `#speakerBeatMatchesLeak(message, speakerEntry, quote)`, where `speakerEntry` is `{ speakerLabel, speakerRef, subject: null, npc: null, character }` and `character` is the stored character for `speakerCharacterId`, or null when that id is null or the character no longer exists. The method matches on the character id when it has one and on the names otherwise, and reads every name through optional access (`:437-472`).
   - `secret_leak` with all three speaker fields null: `#appearsInReply(message, quote)`.
4. A finding whose test no longer passes is set to `FindingStatus.FixedByHand` through `store.resolveFinding`. A finding whose `quote` is empty is left as it is.
5. Returns the changed findings (mapped rows), frozen; empty when none changed.

### 7.5 `TurnEngine.editTurn` (`src/engine/TurnEngine.mjs`)

Inside the existing transaction, after `updateBeatText`, when the text differs (`editedBeat.text !== text`, the gate the method already uses for `reportChangedTurns`) and a Pedant service is present, call `reassessTurnFindings` for that turn. The gate is the presence of the service only, not the campaign's Pedant setting: an open finding filed earlier is still fixed by an edit after the Pedant has been switched off.

`editTurn` returns `{ turn, fixedFindings }`: `turn` is what it returns today, `fixedFindings` the list from 7.4 (empty when the text did not differ, nothing changed, or no Pedant service is present). An exception in the re-assessment rolls the edit back with it; the store's transactions nest (`SqliteStore.mjs:9042-9085`), so `resolveFinding` inside `editTurn`'s transaction is part of it.

The constructor's check of a non-null Pedant service (`TurnEngine.mjs:364`) requires `reassessTurnFindings` beside `checkTurn`. The test stubs that carry only `checkTurn` gain the method.

### 7.6 HTTP (`src/http/Router.mjs`)

- The edit route answers with what `editTurn` returns: `{ turn, fixedFindings }`.
- `GET /api/campaigns/:id/findings?status=fixed_by_hand` works through `FindingStatus.label` with no change.
- `POST .../findings/:findingId/resolve` keeps its three actions. `fixed_by_hand` is never something the browser can ask for, and `PedantService.resolveFinding` refuses a finding that is not `open` (`PedantService.mjs:2007-2009`, answered as `409`).

## 8. Frontend

- `public/api.mjs` `editTurn`: returns `{ turn, fixedFindings }`.
- `public/app.mjs` `onSaveEdit`: pass `result.turn` to `replaceTurn`, so the chat's turn list holds turns only. Then, in a campaign that is not Solo, call the existing `#refreshFindings(campaignId)`. This is needed whether or not anything was fixed, because today the view is stale after any edit. It reloads the list from its first page, as resolving a card does today. When `fixedFindings` is not empty, show one notice through the existing global banner at its `info` level (`#setGlobalBanner`, `public/app.mjs:3494`): `1 finding marked fixed by hand.` or `N findings marked fixed by hand.`
- `public/components/InspectorDrawer.mjs`: no new card and no new list. The card disappears from `Open Findings` on the refresh; the top-bar badge, the Findings sub-tab badge, the Book tab badge and the Now button count drop with it, since all four read the open total.
- No new layout, colour or control, so the screen laws add nothing here beyond the existing loading state of the edit.

## 9. Edge Cases

| Case | Result |
|---|---|
| The saved text equals the old text | No re-assessment, `fixedFindings` empty |
| The saved text differs only in spacing | The re-assessment runs; the word-level tests ignore spacing, so nothing changes |
| The edit changes a beat that does not hold the reported words | The finding stays `open` |
| The edit changes only part of the reported words | The word sequence is gone, the finding is fixed by hand |
| Several open findings on the turn | Each is judged on its own |
| A later edit puts the words back | The finding stays `fixed_by_hand`; only `open` findings are re-assessed |
| The edited turn is the player's | It has no findings; nothing happens |
| Solo campaign, or no Pedant service | Nothing happens |
| Bookkeeping still running | `editTurn` already refuses with its conflict error |
| Regenerate, single-beat regenerate, turn delete | Unchanged: the turn's findings are deleted |

## 10. What This Makes Possible Later (not built here)

- The one-click replacement saves through this same edit and gets its own state, so a click and a hand fix can be told apart.
- When the 50 real verdicts are replayed against a changed Pedant, `fixed_by_hand` counts as "the Pedant was right" and `dismissed` as "the Pedant was wrong".

## 11. Calls Made by the Author (not operator rulings; strike any)

1. The stored value is `fixed_by_hand` and its label `Fixed by hand`.
2. "Re-assess" is the instant check of the turn's open findings on save. The Pedant is not run again on the edited reply.
3. Only `open` findings change. A finding already dismissed, ruled or told is left alone.
4. A later edit that restores the words does not reopen the finding.
5. Past findings are not relabelled; the seven hand fixes of section 1 stay `dismissed`.
6. The reply gets no stored or visible "edited by the player" mark.
7. The edit's result becomes the pair `{ turn, fixedFindings }` in the engine and on the wire, and every reader of the old result is changed with it; the notice wording is as in section 8.
8. Fixed findings are not listed anywhere in the Inspector; they are readable through the API filter and the database.
9. A leak finding with no stored speaker is tested against the whole reply; a finding with an empty quote is never changed.
10. An edit fixes an open finding even when the campaign's Pedant has since been switched off; only a missing Pedant service stops the re-assessment.
11. After an edit the Findings view reloads from its first page, as it does after a card is resolved.
12. The re-assessment reads the edited turn alone and does not load or replay the book.

## 12. Verification

- **Tests are built on the real records**, in an in-memory or temporary database, never `local/worlds.sqlite`: the `#156` beat with "his iron-gray eyes" against `F45` and the operator's correction to hazel; "Syphira" corrected to "Sylphira"; the `#259` leak "a writ in Lysandra's pouch" spoken by Morwen; the `#39` finding whose stored quote differs from the reply only in letter case (it must stay `open` when another beat of that turn is edited); the `#168` brass rim (it must stay `open` when the edit is elsewhere in the same beat). The original texts of `#156`, `#168` and `#199` are in the reply logs of the PC used on 2026-12-20.
- **Tests try to break it:** an edit with the same text; an edit of a different beat; a dismissed, a ruled and a told finding on the edited turn; two findings where only one is fixed; a leak whose words remain in another speaker's beat; a rollback (a failing re-assessment leaves the old text and the open finding); a v25 database with the three speaker columns last, upgraded to v26 with its rows, both indexes and a clean `foreign_key_check`; a fresh database; the `resolve` route still refusing a fixed finding; the `status=fixed_by_hand` filter.
- **Suites:** `tests/store.test.mjs`, `tests/scribe.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, the nine files that pin `ExpectedLatestVersion: 25` in ten places (`builder-drafts-store`, `flashback-store`, `library-store`, `relational-knowledge`, `scene-images-store`, `stage5-hooks-lorebook-core`, `store` twice, `story-drive-stage4-core`, `world-state-store`), and the sibling suites the Worlds rules require after a shared contract change (`tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`).
- **Real app before hand-off:** on a scratch copy of the database, in the browser at phone width and desktop width: edit a reply that has an open finding, see the card and the counts go and the notice appear; edit a reply without touching the reported words, see the card stay.

## 13. Suggested Tasks (for planning)

1. `FindingStatus`, `schema.sql`, schema step 26 and the pinned version numbers in the tests. The schema change comes first.
2. `SqliteStore.listOpenFindingsForTurn`, `PedantService.reassessTurnFindings`, `TurnEngine.editTurn`, the route's response.
3. `public/api.mjs`, `public/app.mjs` refresh and notice.

Each task ships the producer and every consumer of the contract it changes.

## 14. Amendments at Plan Time (2026-12-20)

1. **Task boundaries (replaces section 13).** The store read and `PedantService.reassessTurnFindings` are Task 2. `TurnEngine.editTurn`, the route and the browser are Task 3, together, because the edit's result changes shape (`{ turn, fixedFindings }`) and the browser is its consumer.
2. **Where the original sentences are (corrects section 12).** The reply logs on the PC used on 2026-12-20 rotated at 12:47 local time, after this document was written; the file that held turns `#65` to `#158` is gone. The originals of `#168` and `#199` are still in the logs. The pre-edit sentences of `#156` and `#109` are rebuilt in the plan from the saved sentence and the stored quote.
3. **Notice and refresh order (adds to section 8).** In `onSaveEdit` the memory refresh and the findings refresh are sent together, so a failure of one never stops the other. The notice is shown only when neither failed and the operator is still on the campaign the edit belongs to, so a warning is never overwritten and a notice never lands on another campaign.
4. **Signature (replaces the options object of sections 7.4 and 7.5).** `reassessTurnFindings(campaignId, turnId)` takes two positional arguments, like `dismissAllOpenFindings(campaignId)` beside it. An options object would need an unknown-key check that this class has no shared helper for.
5. **The message is built without the player (replaces step 1 of section 7.4).** `fromTurns` is given a null player id and name: they only label a player's own beats, which none of the three tests read. No campaign or character is looked up for it, and nothing is copied from `ScribeService.loadState`.
6. **A stored speaker id always has its character (corrects section 7.4, step 3).** The foreign key and `deleteCharacter`'s refusal (`SqliteStore.mjs:4193`) guarantee it, so there is no "character no longer exists" case to handle or test.
7. **Pinned versions (corrects sections 6 and 12).** The tests pin the schema version 18 times in 10 files, and once more as a list of step numbers (`tests/store.test.mjs:1985`); `tests/solo-store.test.mjs` is among them.
9. **A leak is looked for in the whole reply (replaces the speaker-scoped test of section 7.4, step 3, and call 9 of section 11; operator ruling 2026-12-20: "I thinkj we should probably resolve this, no?").** The review of Task 2 showed that a speaker matched at filing through a book subject's alias cannot be found again from the stored label and id, and the re-check took "speaker's beat not found" for "the words are gone". Every kind now uses its own filing test without the speaker: a name by whole word, a contradiction by word sequence, a leak by exact text or word sequence, each in any beat of the reply. A finding is therefore never fixed while its words stand anywhere in the reply. The cost: when another beat repeats a leak's words, the finding stays open until that copy is gone too. No character or speaker is looked up by the re-check any more.
8. **Who runs the tests (adds to section 12).** The orchestrator runs each task's test files and the sibling suites once before the reviewer is dispatched, as the Worlds rules require; the reviewer re-runs a file only to reproduce a finding.
