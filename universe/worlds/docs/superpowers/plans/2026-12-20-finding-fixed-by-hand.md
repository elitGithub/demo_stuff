# Finding State "Fixed by Hand" on Reply Edit — Plan

Date: 2026-12-20
Spec: `docs/superpowers/specs/2026-12-20-finding-fixed-by-hand-design.md` (approved by the operator 2026-12-20; plan-time amendments in its last section)
Scope: `universe/worlds`
Status: Approved by the operator 2026-12-20 ("Yes"). Task 1 committed by the operator 2026-12-20 (`cc94721`; no reproducible defect in review; rehearsed on a scratch copy of the real database); Task 2 built, reviewed, fixed (the operator ruled the High review finding closed by testing leaks against the whole reply; design section 14, item 9), re-reviewed with no finding and committed by the operator 2026-12-20 (`5832198`); Task 3 built, fixed once before review (a test marker and three code-law hits) and reviewed 2026-12-20 with no finding at Medium or above; real-app check done at desktop width on a scratch copy (the card, the counts and the notice behave as designed); the phone-width play screen was ruled into the UI overhaul by the operator after his own look; committed by the operator 2026-12-20 (`c076bcf`). All three tasks are done. Adversarial review of this plan done 2026-12-20 (3 High, 5 Medium, 5 Low; each checked on the lines and cured in the text below).

**Goal:** when the operator saves an edit to a reply, every open Pedant finding on that turn whose reported words are gone becomes `fixed_by_hand`, at once and without a model call, and the Findings view shows it.

**Architecture:** one new status value and a rebuild of the `findings` table to accept it (schema v26). `PedantService` gains a synchronous re-assessment that runs its own per-kind quote test on the stored turn. `TurnEngine.editTurn` calls it inside the edit's transaction and returns `{ turn, fixedFindings }`; the route passes that on; the browser unwraps the turn, refreshes the Findings view and shows one notice.

**Tech:** Node (`node:sqlite`, `node --test`), vanilla ES modules in `public/`. No new dependency. No new file.

## Global constraints (every task)

- Code first, then the tests that try to break it. The implementer writes code and tests and runs no test. Before the reviewer is dispatched the orchestrator runs, once, one file at a time, as `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`, the task's listed test files and, after Tasks 2 and 3, the sibling suites named below; the reviewer gets that output and re-runs a file only to reproduce a finding.
- The orchestrator writes every state change (task start, review findings, fix-round proposals, completion) into `docs/RP-TUNING-LEDGER.md` (`RP #40`), `docs/MAJOR-TASKS-LEDGER.md` and this plan's Status line before each hand-off.
- "No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers." Tests use `:memory:` or a temporary directory the test removes, never `local/worlds.sqlite`.
- Git is read-only for agents. The operator commits, one task per commit. No file is deleted.
- Code laws: one declaration per file; frozen `Settings` constants, no magic strings or numbers; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method; braces always; no single-letter or `_` names; no private method with one caller; no unused symbol; no verbatim repeat inside a class or across classes; unknown option keys are refused with `TypeError`. The same laws apply to tests.
- Before reporting, the implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until it reports 0 hits and reads its own diff line by line.
- Tests replay the flow the operator uses (a reply is saved, the Pedant's findings are filed, the operator edits a beat) on the real sentences listed under *Fixtures*. Nobody breaks code to watch a test fail; nobody runs mutants.
- No model call is added anywhere. No number, cap, timeout or guard is added beyond those named here.
- Implementer and reviewer: Sonnet (the design is fixed by spec and plan). Reviewer directive: "Assume this code has defects and try to prove it. A finding counts only with an input that reproduces it; if you cannot break something, say so."
- Sibling suites the Worlds rules require after a shared Scribe or engine contract change (Tasks 2 and 3): `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

## Fixtures (the operator's real sentences, *Finally Unsealed*; read 2026-12-20 from the reply logs and, read-only, from the findings and beats tables)

| Key | Finding as stored | Sentence in the reply | The operator's edit |
|---|---|---|---|
| `#156` | `contradiction`, `F45`, `eyes`, book "Weathered hazel eyes that measure a fighter's stance in two seconds", quote `his iron-gray eyes`, speaker Lysandra | `I will give him a performance that brings tears to his iron-gray eyes.` (Lysandra's beat) | `...brings tears to his  hazel eyes.` (two spaces, as saved) |
| `#199` | `contradiction`, `F51`, `eyes`, book "Quick, merry brown eyes that miss nothing in her common room", quote `Her quick hazel eyes`, no speaker | `Her quick hazel eyes took in the stalled cart and the familiar tilt of Lysandra's chin with an exasperated twitch of her flour-streaked brow.` (Narrator beat) | `Her quick brown eyes took in ...` |
| `#168` | `contradiction`, `F15`, `eyes`, book "Striking green eyes behind round, black-rimmed eyeglasses", quote `brass rim of her cracked spectacles` | `She scrambled forward on her shins, leaning so close over the open calfskin that the brass rim of her cracked spectacles nearly scraped the drying ink.` (Taryn's beat) | none: dismissed without an edit |
| `#109` | `name_mismatch`, category `aka`, book "Sylphira Redbrook", quote `Syphira` | `Syphira came up the shale break like a cat over a backyard fence, mace already unhitched and turning a tight, soundless circle between her knuckles.` (Sylphira's beat) | `Sylphira came up ...` |
| `#39` | `secret_leak`, `F36`, quote `the fourfold surge hit Morwen's blood like ice-water poured into a hot furnace` (lower-case first letter), speaker Morwen | `The fourfold surge hit Morwen's blood like ice-water poured into a hot furnace.` (Morwen's beat; the turn has four more beats) | none |
| `#259` | `secret_leak`, `F859`, quote `a writ in Lysandra's pouch`, speaker Morwen (`speakerCharacterId`, `speakerKind` character, `speakerRef`, `speakerLabel` "Morwen Halgrave") | `"We are off this landing before the gate tally calls the hour — I will not have us standing in a queue with a writ in Lysandra's pouch and an inquisitor's seal on the arch."` (Morwen's beat) | none: marked told |

The pre-edit sentences of `#156` and `#109` are the saved sentence with the stored quote put back; their original log records were rotated out on 2026-12-20.

## Existing features that touch this data (each keeps or gains a test)

| Feature | Effect of this change | Test |
|---|---|---|
| Filing findings (`PedantService.checkTurn`) | Its two `fromTurns` calls move into one helper; behaviour unchanged | Task 2: the whole of `tests/scribe.test.mjs` stays green |
| Resolving a finding (ruled, told, dismissed) | A fixed finding is refused like any resolved one | Task 2 (service) and Task 3 (`409` over HTTP) |
| Dismiss all | Touches `open` rows only; a fixed finding is left | Task 2 |
| Listing with a status filter and the turn excerpt | `fixed_by_hand` is a valid filter; the excerpt of a finding whose words are gone falls back to the speaker's or first beat | Task 1 (filter), Task 3 (excerpt present over HTTP) |
| Full regenerate, single-beat regenerate, turn-pair delete | Unchanged: every finding of the turn goes, fixed ones included | Task 3: one case beside `tests/beat-regenerate.test.mjs:457` |
| Deleting a character a finding refers to | Unchanged: refused for any status | existing |
| Withdrawing an edited turn from the saved book | Unchanged, same transaction | existing `tests/engine.test.mjs` edit suites |
| Edit refused while bookkeeping runs | Unchanged | existing |
| Open counts (top bar, Findings sub-tab, Book tab, Now button) | Now refreshed after an edit | Task 3 |
| Whole-database sync | A v26 file is refused by v25 code (existing guard) | existing |

## Review focus

Five conditions the design implies and that are most likely to bite; each is pinned by a test in the task named.

1. A database that reached v25 by upgrades holds the three speaker columns last. After the rebuild every column of every row must hold its own value. Task 1.
2. The edit touches a different beat, or the same beat away from the words, and the stored quote differs from the reply in letter case (`#39`). The finding must stay open. Task 2.
3. A leak's words are removed from the speaker's beat but stand in someone else's. The finding stays open until the last copy goes (amended 2026-12-20; it was "is fixed" before the Task 2 review). A possessive (`Syphira's`) left in place keeps a misspelling open. Task 2.
4. The re-assessment throws. The old text and the open finding must both still be there. Task 3.
5. The Findings view has more findings than one page when an edit fixes one. The header count and the server's total agree and no fixed card remains. Task 3.

---

## Task 1 — The state value and schema v26

### Modify
1. `src/store/enums/FindingStatus.mjs`: add `FixedByHand: 'fixed_by_hand'` after `Told`, and the `label()` case returning `'Fixed by hand'`.
2. `src/store/schema.sql:171`: the `status` `CHECK` becomes `('open', 'dismissed', 'ruled', 'told', 'fixed_by_hand')`.
3. `src/store/SchemaUpgrades.mjs`:
   - `static Latest = 26` (`:16`).
   - `Settings`, beside `FindingsTable` (`:390`), gains: `CreateFindingsV26Sql` (`CREATE TABLE findings_v26 (...)` with exactly the columns, defaults, `CHECK`s and foreign keys of `schema.sql:155-173` after change 2), `CopyFindingsV26Sql` (`INSERT INTO findings_v26 (<17 columns>) SELECT <the same 17 columns> FROM findings`, columns named explicitly in this order: `id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id, speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary, quote, status, created_at`), `DropOldFindingsSql: 'DROP TABLE findings'`, `RenameFindingsV26Sql: 'ALTER TABLE findings_v26 RENAME TO findings'`, `CreateFindingsStatusIndexSql` and `CreateFindingsCreatedIndexSql` (the two statements of `schema.sql:192-193`, word for word).
   - One step appended after step 25 (`:1494-1514`), in the same form: `version: 26`, `apply(db)` returns when `!SchemaUpgrades.hasTable(db, settings.FindingsTable)`, otherwise executes create, copy, drop, rename, then the two indexes. No `PRAGMA` in the step.
4. Tests that pin the version, every one from 25 to 26 (18 values in 10 files, and one list):
   - `ExpectedLatestVersion: 25` in `tests/builder-drafts-store.test.mjs:23`, `tests/flashback-store.test.mjs:38`, `tests/library-store.test.mjs:29`, `tests/relational-knowledge.test.mjs:64`, `tests/scene-images-store.test.mjs:74`, `tests/stage5-hooks-lorebook-core.test.mjs:25`, `tests/store.test.mjs:13275` and `:13616`, `tests/story-drive-stage4-core.test.mjs:26`, `tests/world-state-store.test.mjs:41`.
   - `ExpectedLatest: 25` in `tests/store.test.mjs:9317`, `:9440`, `:9893`, `:11178`, `:11515`, `:12965`.
   - `LatestVersion: 25` in `tests/store.test.mjs:1984`, and the `Steps` list at `:1985`, which gains `26` at its end.
   - `ExpectedSchemaLatest: 25` in `tests/solo-store.test.mjs:25`.
   - Before reporting, the implementer searches `tests/` once more for `: 25,` beside `Latest` and for the `Steps` list, and changes any pin this list missed.

### Tests — `tests/store.test.mjs`, beside the schema-upgrade suites
- **The v25 fixture is built the way the v19 rebuild test builds its old database (`:13269-13352`):** a store is opened on a temporary file and given a campaign, a character and assistant turns through the store; the file is then reopened raw and one frozen SQL constant turns it back into a v25 file: create `findings_v25` with the 14 columns of the pre-v24 definition (`id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id, fact_id, category, book_text, summary, quote, status, created_at`) and the four-state `CHECK`; drop `findings`; rename; add `speaker_kind`, `speaker_ref`, `speaker_label` with `ALTER TABLE ... ADD COLUMN` so they sit last; create both indexes; insert the rows; `PRAGMA user_version = 25`. The rows: one per status (`open`, `dismissed`, `ruled`, `told`), among them the `#259` row with its four speaker values and the `#199` row with none.
- After that file is opened with `SqliteStore`: `user_version` is 26; every row reads back with each of its 17 values unchanged; `findings_v26` does not exist; `PRAGMA index_list('findings')` holds both index names; `PRAGMA foreign_key_list('findings')` holds the three references with `CASCADE`, `CASCADE`, `SET NULL`; `PRAGMA foreign_key_check` is empty.
- On that upgraded database, through the store: setting a row to `fixed_by_hand` succeeds; setting one to `nonsense` fails the `CHECK`; deleting a turn removes its findings (the foreign keys are live on the store's own connection).
- A fresh database: `insertFindings` with `status: FindingStatus.FixedByHand` stores the row; `listFindings(campaignId, { status: FindingStatus.FixedByHand })` returns it and no other; `listFindings(campaignId, { status: 'nonsense' })` throws `RangeError`.
- `FindingStatus.label('fixed_by_hand')` is `'Fixed by hand'`.
- Opening a database whose `user_version` is 27 throws the existing "newer than this app supports (26)" error.

Files the orchestrator runs for this task: `tests/store.test.mjs` and the nine other files of item 4.

## Task 2 — The re-assessment

### Modify `src/store/SqliteStore.mjs`
1. `Settings` (beside `DismissAllOpenFindingsSql`, `:611`): `ListOpenFindingsForTurnSql: 'SELECT * FROM findings WHERE campaign_id = ? AND turn_id = ? AND status = ? ORDER BY created_at ASC, id ASC'`.
2. After `listFindings` (`:6827`): `listOpenFindingsForTurn(campaignId, turnId)` returning `Array<object>` (rows through `#mapFinding`); both arguments through `#validateNonEmptyString`; `@throws {RangeError}`.

### Modify `src/scribe/PedantService.mjs`
1. New `static #messageForTurn(turn, playerCharacterId, playerName)` returning `ScribeIntakeAdapter.fromTurns([turn], { playerCharacterId, playerName }).messages[PedantService.Settings.Zero]`. The two calls in `checkTurn` (`:707-710` with `hydratedTurn`, `:721-724` with `turnWithBeats`) use it with the values they pass today (`campaign?.playerCharacterId ?? null`, `player`).
2. After `dismissAllOpenFindings` (`:2507`): `reassessTurnFindings(campaignId, turnId)`, two positional arguments like its neighbour, synchronous, returning a frozen array of the findings it changed (rows as `store.resolveFinding` returns them).
   - `campaignId` through `#assertCampaignId` (`:2518`); `turnId` a non-empty string, otherwise `RangeError('turnId must be a non-empty string.')`; a turn the store does not hold: `RangeError(`Turn not found: ${turnId}`)`.
   - Open findings from `store.listOpenFindingsForTurn`. None: return the frozen empty array before anything else is read.
   - `message` from `#messageForTurn(turn, null, null)`, where `turn` is `store.getTurn(campaignId, turnId)`. The player's id and name only label a player's beats (`ScribeIntakeAdapter.mjs:101-141`), and the three tests below read the text of every block and the speaker of Character blocks, so neither is needed and neither is looked up. `scribeService.loadState` is not called.
   - A finding with an empty `quote` is skipped. Otherwise the words are "still there" when (amended 2026-12-20 after the Task 2 review, operator ruling; design section 14, item 9): `FindingKind.NameMismatch`, `#appearsInReply(message, quote, { wordsOnly: true })`; every other kind, `#appearsInReply(message, quote)`, and for `FindingKind.SecretLeak` also when any block's text holds the quote exactly (`block.text.includes(quote)`, the other half of the test a leak was filed with). No speaker and no character is looked up.
   - Each finding whose words are not still there: `store.resolveFinding(campaignId, finding.id, FindingStatus.FixedByHand)`; its returned row joins the result.

### Tests — `tests/scribe.test.mjs` (harness as the suite at `:12268`; a real `SqliteStore` on `:memory:`, the reply saved as a turn with its beats, the findings filed with `store.insertFindings`, the operator's edit applied with `store.updateBeatText`), and `tests/store.test.mjs`
- `#156`: after the edit to "his  hazel eyes" the finding is returned with `status: 'fixed_by_hand'` and the turn has no open finding left.
- `#199`: the same for a Narrator beat and a finding with no speaker.
- `#168`: an edit in the same beat that leaves the words ("drying ink" becomes "wet ink") returns an empty list and the finding stays open.
- `#109`: the edit to "Sylphira" fixes it; an edit to "Syphira's" leaves it open.
- `#39`: editing another beat of the turn leaves the leak open although its stored quote starts lower-case; removing the sentence from Morwen's beat fixes it.
- `#259`: with the same words also placed in a second character's beat, the finding stays open while either copy stands and is fixed when the last one goes (amended 2026-12-20).
- A leak stored with a walk-on's label and reference, and the real `#194` leak stored with no speaker at all, are both tested against the whole reply (amended 2026-12-20).
- A leak whose stored quote starts inside a word stays open while the speaker's text still holds it exactly (added 2026-12-20).
- The reviewer's reproduction, through the real `checkTurn`: a leak filed for a walk-on matched through a book subject's alias stays open with no edit and after an edit to another beat, and is fixed when its words are removed (added 2026-12-20).
- On one turn hold an open, a dismissed, a ruled and a told finding with the same quote: after the edit only the open one changed.
- Two open findings, the edit removes the words of one: the result holds exactly that one.
- A finding with an empty quote is never changed.
- `resolveFinding` on a fixed finding throws `Finding is already resolved (fixed_by_hand)`; `dismissAllOpenFindings` leaves a fixed finding as it is and does not count it.
- A blank `campaignId`, a blank `turnId` and an unknown turn each throw `RangeError`.
- With a client that throws on any call and a Scribe service whose `loadState` throws, `reassessTurnFindings` still returns.
- `tests/store.test.mjs`: `listOpenFindingsForTurn` returns only that turn's open rows, oldest first, and none of another turn or campaign; blank arguments throw.

Files the orchestrator runs for this task: `tests/scribe.test.mjs`, `tests/store.test.mjs`, then the sibling suites.

## Task 3 — The edit applies it and the browser shows it

### Modify
1. `src/engine/TurnEngine.mjs` constructor (`:364`): a non-null `pedantService` must have both `checkTurn` and `reassessTurnFindings` as functions; the `TypeError` text is unchanged.
2. `src/engine/TurnEngine.mjs` `editTurn` (`:2010-2089`): `@returns {{turn: object, fixedFindings: ReadonlyArray<object>}}`. Inside the block that runs when `editedBeat.text !== text` (`:2064-2069`), after `reportChangedTurns`, when `this.#pedantService !== null`, call `this.#pedantService.reassessTurnFindings(campaignId, turnId)`. In every other case the list is a frozen empty array. The transaction returns `Object.freeze({ turn: updatedTurn, fixedFindings })`.
3. `src/http/Router.mjs` (`:3598-3607`): the route sends what `editTurn` returned.
4. `public/api.mjs` `editTurn` (`:1307-1314`): `@returns {Promise<{turn: object, fixedFindings: Array<object>}>}`.
5. `public/app.mjs` `onSaveEdit` (`:1049-1064`): `replaceTurn` receives the result's `turn`. In a campaign that is not Solo, the existing `try` awaits `Promise.all([this.#refreshMemory(campaignId), this.#refreshFindings(campaignId)])`, the form `onResolveFinding` uses (`:1677-1683`), so both requests are always sent and a failure of either shows the existing warning banner. After the `try`, when neither refresh failed, the result's `fixedFindings` is not empty and `this.#activeCampaignId === campaignId`, call `#setGlobalBanner(<notice>, WorldsApp.SyncUi.BannerLevels.Info)` with `1 finding marked fixed by hand.` for one and `<count> findings marked fixed by hand.` for more, both held as frozen constants beside the class's other user-facing strings.
6. Tests that hand `TurnEngine` a Pedant stub with `checkTurn` only gain `reassessTurnFindings` returning an empty array: `tests/engine.test.mjs:1482`, `:25039`, `:25229`, `:25352`, `:25768`, `:29955`, `tests/solo-engine.test.mjs:587`, and any other found by searching `tests/` for `checkTurn`. The Solo stub's method returns an empty array on purpose: a Solo edit does call it (the gate is the presence of the service) and finds no finding.
7. Readers of the old result, each changed to the pair:
   - `tests/engine.test.mjs:1457`, `:1731-1736` (`editedSpecificBeat.beats[1]`), `:13619-13631` (`editedAssistant.beats[...]`, `editedAssistant.rawText`); `tests/solo-engine.test.mjs:3304-3309`. They read `.turn`.
   - The two fake `PATCH` answers in `tests/ui.test.mjs`: `:15694-15695` (`jsonAnswer(APP_SUITE.Turn)`) and the Solo suite's at `:19241-19246` (`body: editedTurn`). Each answers `{ turn, fixedFindings: [] }`. The other `onSaveEdit:` entries in that file are `ChatView` stubs and do not change.
   - `tests/http.test.mjs:1253-1263`, the only turn `PATCH` there, asserts the status alone and does not change.
   - Before reporting, the implementer searches `tests/` once more for `editTurn(` and for `TurnEdit`, and changes any reader this list missed.

### Tests
- `tests/engine.test.mjs`, beside the edit suites (`:18171`), with a real `PedantService` and store:
  - `#156` through `engine.editTurn`: the result is `{ turn, fixedFindings }`, `turn` holds the new text, `fixedFindings` holds the one finding, the store shows it fixed.
  - Saving the same text returns an empty `fixedFindings` and leaves the finding open; saving a spacing-only change leaves it open.
  - An engine built with `pedantService: null`: the edit succeeds, `fixedFindings` is empty, the finding stays open.
  - A Pedant service whose `reassessTurnFindings` throws: `editTurn` throws, the beat holds its old text, the finding is open.
  - A Pedant object with `checkTurn` only is refused by the constructor with `pedantService must be null or a valid PedantService instance.`
- `tests/http.test.mjs`: the `#156` flow over HTTP: the `PATCH` body is `{ turn, fixedFindings }`; `GET .../findings?status=open` no longer lists the finding; `GET .../findings?status=fixed_by_hand` lists it with its turn excerpt; `POST .../findings/:id/resolve` on it with `action: 'dismissed'` answers `409`, and with `action: 'fixed_by_hand'` answers `400`; a `PATCH` that leaves the words (the `#168` edit) answers an empty `fixedFindings` and the finding stays listed as open.
- `tests/beat-regenerate.test.mjs`, beside `:457`: after a hand fix, a single-beat regenerate of that turn removes the fixed finding with the rest.
- `tests/ui.test.mjs`, in the `onSaveEdit` and Findings suites, driving the inline editor's Save as the operator does:
  - The chat shows the edited text, and the turn handed to the chat has no `fixedFindings` key.
  - A `GET .../findings?status=open` request follows the `PATCH`; the fixed card is gone; `#findings-badge`, the Findings sub-tab badge and the `Open Findings (N)` header show the server's new total.
  - The banner reads `1 finding marked fixed by hand.` for one and `2 findings marked fixed by hand.` for two.
  - With `fixedFindings` empty no notice appears and the findings request still happens.
  - In a Solo campaign there is no findings request and no notice.
  - When the findings request fails the warning banner shows and the notice does not. When the memory request fails the findings request has still been sent, the card is gone, the warning shows and the notice does not.
  - The operator switches to another campaign while the `PATCH` is still in flight (the held-request pattern of the suite at `:16505`): when it answers with one fixed finding, no notice appears on the other campaign.
  - With 26 open findings and one fixed by the edit: the header shows 25, 25 cards are listed, and none is the fixed one.
- `tests/solo-engine.test.mjs`: the edit test at `:3304` reads `.turn`.

Files the orchestrator runs for this task: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/ui.test.mjs`, then the remaining sibling suites.

### Real-app check (after the reviewer, before the hand-off)
On a scratch copy of the database, outside the repository, with the operator's go for the exact commands: at phone width and at desktop width, edit a reply that has an open finding so the reported words go, and see the card and the counts go and the notice appear; edit a reply without touching the reported words and see the card stay. The check needs no model call.

## Attack list (given to the implementer and the reviewer with each task)

1. A row's values land in the wrong columns after the rebuild (column order differs between fresh and upgraded databases).
2. An index or a foreign key of `findings` is missing after the rebuild; `foreign_keys` is left off.
3. A finding leaves `open` while its words are still in the reply: another beat edited, a case or punctuation difference, a possessive, the words in a different speaker's beat.
4. A finding that is dismissed, ruled or told changes state.
5. The edit commits but the findings do not, or the reverse.
6. The re-assessment loads the book or calls a model.
7. `fixedFindings` leaks into the chat's turn object, or a reader of the old result was missed.
8. The Findings view or a count is stale after an edit; a Solo campaign makes a findings request.
9. `fixed_by_hand` can be requested through the resolve route.
10. `checkTurn` behaves differently after its two calls moved into the helper.
