# Character Brain Implementation Plan

> **For agentic workers:** this plan is executed with the operator's loop in `/var/www/demo_stuff/CLAUDE.md` ("How
> work is run"): one task at a time, an implementer subagent builds, an adversarial reviewer attacks, the operator
> commits. Code first, then tests that try to break it. No TDD. Agents never commit. Steps use checkboxes.

**Goal:** every character card gets a lorebook of entries; a brain round the operator starts by hand proposes
changes to a main character's lorebook, which wait for approval; the Director moves scenes with what characters
want.

**Architecture:** entries, rounds, proposals, read points and summaries are rows in new SQLite tables behind
`SqliteStore`. A new `src/brain/` folder holds the round (pure request builders and answer readers, and one service
that runs a round inside an open event-stream request under the shared campaign lock). The browser gains a
Lorebook section in the card window, a Brain tab in the drawer and an approval notice.

**Tech stack:** Node 24, ESM `.mjs`, `node:sqlite`, `node:test`, no framework, no new dependency.

**Spec:** `docs/superpowers/specs/2026-11-28-character-brain-design.md` (approved 2026-11-28). The spec is the
authority. Where this plan and the spec disagree, the spec wins and the disagreement is reported, not settled by
the implementer.

Scope: `universe/worlds`. Fourteen tasks, in order, one commit each (the operator's).

Amended 2026-12-02: Task 13 is replaced by Tasks 13a, 13b and 13c, after the operator's re-brainstorm of the
review lists and the notice (the spec carries the rulings). A builder check was folded in and the operator
approved the amendment on 2026-12-02.

## Global Constraints

- Operator laws apply as written in `/var/www/demo_stuff/CLAUDE.md`: no database access except stores a test
  creates itself (`:memory:` or a temporary file the test removes); git read-only; no dependency added; nothing
  deleted; every file change through Edit or Write, never sed, awk, heredocs or scripts; never read `.env` or
  anything under `local/`; no emojis anywhere.
- Code laws apply to source and tests: one declaration per file; enums TitleCase with `label()`; tag-only docblocks
  (`@param`, `@returns`, `@throws`) on every method, no prose comments; braces always; no single-letter or
  throwaway names; no magic strings or inline literals (frozen constants; in tests, suite constants); no private
  method with one caller; no swallowed errors; no defensive fallbacks on guaranteed values.
- Screen laws: phone-first; every server round-trip shows a loading state at once; Save or Accept rightmost,
  Cancel or Drop left of it; required fields marked; lists paginate (25, "Showing X of Y", "Load more"); a click
  shows its result where the operator is looking; text reaches the page through `textContent` only; no inline
  styles, no raw colours.
- `tests/ui.test.mjs` holds a static audit of `public/` (pinned file list, no `innerHTML`, no `.style`, no raw
  colours, no prose `//` comments, one export per file). Every new browser file is added to its pinned list.
- Existing files keep their line endings (most source and test files are CRLF). `git diff --check` stays clean.
- New tables are declared in `src/store/schema.sql` with `CREATE TABLE IF NOT EXISTS`. `SchemaUpgrades.Latest`
  stays 1. Every store write runs inside the store's transaction helper and calls `#bumpChangeSeq()`.
- A table's definition is final in the task that adds it. The operator may start the app between tasks, which
  creates the tables in the live database; a later change to a created table would need an upgrade step, and this
  plan has none. A task that finds it must change an earlier table stops and reports.
- Stored spend stages stay: a round request records under `SpendStage.Mind`, a summary request under
  `SpendStage.Scribe`.
- Run the ten test files one at a time, from `universe/worlds`, each as
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>.test.mjs`
  (catalog, config, engine, http, openrouter, scribe, seed, store, sync, ui). All ten pass at the end of every
  task. From Task 13a on there are thirteen (generator, solo-engine and solo-store came with later work) and all
  thirteen pass at the end of every task.
- Line numbers below are from HEAD `cd2adb7`; find the place by the name given when the number has moved. Tasks
  13a, 13b and 13c give theirs from HEAD `af34144`.

## Review Focus

Inputs the spec implies and that are most likely to bite the operator. Each has its test in the task named.

1. A campaign with more than a thousand imported turns: the Brain tab's counts must come from counts alone and a
   first round must be one request per character. Test in Task 5 (1,500 seeded turns; counting never reads turn
   text) and Task 9 (first round writes no summary whatever the gap).
2. A model answer that is not clean: code fences around the tags, prose before and after, upper-case tag names,
   single-quoted attributes, an unclosed tag, the same entry targeted twice. Tests in Task 8.
3. Text that looks like a tag: an entry, a person's name or a summary line holding `<` or `>` must never open or
   close a section of a request. Decided in this plan: such text is refused at input and dropped from model
   answers (Task 1, Task 8). The spec does not state this; it is listed under "Decisions made in this plan".
4. The same thing done twice: a double click or a second browser tab accepts or drops a proposal already decided,
   retires an entry already retired, starts a second round. Tests in Task 1, Task 6, Task 10, Task 13b.
5. The page going away mid-round: a reload, the app stopping, a restart. Rows must end interrupted, stored
   summaries must survive and not be paid for twice. Tests in Task 9 and Task 10.
6. Added 2026-12-02. A list that moves under a click: a row arriving, leaving or changing place between the
   operator's look and the click accepts or drops the wrong proposal, and neither can be undone. Tests in Task
   13b (a refresh that would add, remove or reorder rows is held; one that changes a row in place is not).

## Decisions made in this plan (operator to check)

- Entry text, a person's name and summary lines may not contain `<` or `>` (Review Focus 3).
- The round's code lives in a new folder `src/brain/`; the Lorebook section and the Brain tab are their own
  component files (`public/components/LorebookSection.mjs`, `public/components/BrainTab.mjs`).
- Conflicts raised by the store use a new `ConflictError` (`name` `'ConflictError'`, `statusCode` 409), which the
  router already maps to 409 by name.
- `StorySlice` takes `scene: null` for the round: no scene header, people given as `presentSubjectIds`.
- The availability check takes the slots to look at; the round checks `brainRound` (and `scribe` when it will
  write summaries), every other route checks the five slots it checks today.
- A changed turn is reported with the witnesses of the box that changed (an edit) or of all its boxes (a removed
  turn).

Added 2026-12-02 with Tasks 13a to 13c:

- The fit check is one store method used by Accept and by the pending list.
- The two taken-slot sentences exist once; the entry routes add "Edit that one." to them.
- A row action in the tab is a callback that returns a promise; the tab shows busy, removal and refusal from it.
- The app keeps the active campaign's brain status, lowers it by one on a successful row action, and feeds the
  headings, the tab pill and the notice from it.
- One debounced refresh in the app replaces `#reloadBrainWhenShown`; it reads the counts alone when another tab
  is selected.
- A refresh reads as many rows of a list as are on screen, and a whole page when the whole list is on screen.
- Kind labels and card-field labels are shared from `LorebookSection` and `CharacterModal`, not copied.

Added 2026-12-02 after the builder check (`task13-amend-check-report.md`):

- Accept all sends the ids of the rows it applies, and the route takes ids in place of a character. Approved
  by the operator, 2026-12-02.
- The tab keeps the two counts apart from the Round block's status.
- A row action that succeeds moves `#brainListSeq` on, so an answer asked for before it is dropped.
- A held list drops a row the operator decides and ends when it equals the screen; its line is `List changed`
  only.
- The Round block's lines and an open summaries list keep their rows through a refresh; three Task 12 tests
  change with that, and three more with the refresh reading counts on every tab and on campaign load.
- Task 13b is large. It may be cut into two commits when it is proposed, as Tasks 5, 8 and 9 were.

---

### Task 1: Entries: storage, routes, client

**Files:**
- Create: `src/store/enums/EntryKind.mjs`, `src/store/enums/EntryAuthor.mjs`, `src/store/enums/EntryState.mjs`,
  `src/store/ConflictError.mjs`, `src/store/CardEntryRules.mjs`
- Modify: `src/store/schema.sql`, `src/store/SqliteStore.mjs`, `src/http/Router.mjs`, `public/api.mjs`
- Test: `tests/store.test.mjs`, `tests/http.test.mjs`

**Interfaces:**
- Produces enums, each frozen with `label(value)` and `AllValues`:
  - `EntryKind`: `Direction 'direction'`, `Status 'status'`, `Relationship 'relationship'`, `Want 'want'`, `Belief
    'belief'`, `Like 'like'`, `Dislike 'dislike'`, `SexualPreference 'sexual_preference'`, `Trait 'trait'`, `Habit
    'habit'`, `Ability 'ability'`, `Other 'other'`. Labels as the spec's table ("Sexual preference").
  - `EntryAuthor`: `Operator 'operator'` ("You"), `Round 'round'` ("Brain").
  - `EntryState`: `Current 'current'`, `Replaced 'replaced'`, `Retired 'retired'`.
- Produces `ConflictError extends Error` with `name = 'ConflictError'`, `statusCode = 409`.
- Produces `CardEntryRules` (frozen object, pure):
  - `Settings`: `MaxTextLength: 500`, `MaxAboutLength: 60` (equal to `ScribeAnswer.Settings.MaxLabel`), the
    single-line pattern `/[\p{Cc}\p{Zl}\p{Zp}]/u`, the visible-character pattern `/[\p{L}\p{N}\p{P}\p{S}]/u`
    (text and person must also be well formed, `isWellFormed()`: `'text must be well-formed text.'`),
    `TagCharPattern: /[<>]/u`, `Messages` (every message below), `RequestOrder` (the eleven non-direction kinds in
    the spec's request order), `SingleSlotKinds: [status, relationship]`, `RoundKinds` (the eleven).
  - `checkText(text) -> string` (trimmed; throws `TypeError('text must be a string.')`, `RangeError('text must be 1
    to 500 characters.')`, `RangeError('text must be a single line without control characters.')`,
    `RangeError('text must hold visible characters.')`, `RangeError('text must not contain < or >.')`).
  - `checkAbout(kind, about) -> string | null` (throws `RangeError('about is required for a relationship.')`,
    `RangeError('about must be 1 to 60 characters.')`, `RangeError('about is only accepted for a relationship.')`,
    `RangeError('about must hold a name.')` when nothing is left after normalising, and the single-line,
    visible-character and tag-character errors with `about` in place of `text`).
  - `samePerson(first, second) -> boolean`, each argument `{ aboutName, aboutCharacterId, linked: { name, slug,
    aliases } | null }`: true when the normalised names match (`ScribeText.normaliseName`), or when either is
    linked and the linked character's name, slug or an alias normalises to the other's name, or both link the same
    id.
  - `requestLines(entries) -> string[]`: current non-direction entries as `{label}: {text}` /
    `Relationship with {aboutName}: {text}`, ordered by `RequestOrder`; inside a kind the given order is kept (the
    store hands entries over oldest first).
- Produces store methods (all `@throws {TypeError|RangeError|ConflictError}`; unknown campaign, character or entry
  returns `null`):
  - `listCardEntries(campaignId, characterId, { state = EntryState.Current, limit = 25, after = null } = {}) ->
    { items, total, nextCursor } | null`. `state` is `current` or `retired`. Order: Direction first, then
    `RequestOrder`, then oldest first. "Oldest first" is `position ASC` everywhere: an entry gets one more than
    the highest `position` among its character's rows when it is first written, and a later version inherits it,
    so an edited entry keeps its place and entries written in the same instant keep their order. The cursor
    carries the rank and the position.
  - `loadCurrentCardEntries(campaignId, characterIds) -> Map<string, ReadonlyArray<entry>>` (all current entries of
    those characters, oldest first, for request building; an id with none maps to an empty array).
  - `createCardEntry(campaignId, characterId, { kind, about = null, text }) -> entry | null`
  - `editCardEntry(campaignId, characterId, entryId, { text }) -> entry | null` (new current version, old one
    `replaced`; unchanged text returns the entry untouched)
  - `retireCardEntry(...)`, `restoreCardEntry(...)`, `keepCardEntry(...) -> entry | null`
  - `listCardEntryHistory(campaignId, characterId, entryId, { limit = 25, after = null } = {}) -> page | null`
  - Entry shape: `{ id, campaignId, characterId, kind, aboutName, aboutCharacterId, text, author, state,
    replacesEntryId, roundCharacterId, retiredByRoundCharacterId, needsReview, hasHistory, createdAt, updatedAt }`.
- Produces routes under `/api/campaigns/:id/characters/:cid/entries` (spec "Part 1, HTTP") and client methods on
  `WorldsApi`: `listCardEntries(campaignId, characterId, { state, limit, after, signal })`,
  `createCardEntry(campaignId, characterId, payload, { signal })`, `editCardEntry(campaignId, characterId, entryId,
  payload, { signal })`, `retireCardEntry`, `restoreCardEntry`, `keepCardEntry`, `listCardEntryHistory`.

- [ ] **Step 1: Schema.** Add `card_entries` to `schema.sql` exactly as the spec's "Part 1, Storage" lists its
  columns, constraints and index (`idx_card_entries_character_state`), with CHECK constraints for `kind`, `author`,
  `state` and `needs_review`. Its two round columns reference `brain_round_characters`, so this step also adds
  `brain_rounds` and `brain_round_characters` in their final form, exactly as the spec's "Part 2, Storage" lists
  them (CHECK constraints on every enum and 0/1 column; indexes on `brain_round_characters(round_id)` and
  `brain_round_characters(character_id)`), declared before `card_entries`. Nothing writes to those two tables
  until Task 5; their state values are the lower-case names of Task 5's `RoundState` and `RoundCharacterState`.
- [ ] **Step 2: Enums, `ConflictError`, `CardEntryRules`** as above.
- [ ] **Step 3: Store methods.** Rules, each from the spec's "Entries": the character must not be the player for
  create, edit and restore (`ConflictError('The player character has no lorebook.')`); slot rule on create and
  restore, with `samePerson` for relationships (`ConflictError` with `` `${name} already has a relationship entry
  for ${aboutName}. Edit that one.` `` or `` `${name} already has a status entry. Edit that one.` ``); edit and
  retire of an entry that is not current: `ConflictError('This entry is not current.')`; restore of one that is not
  retired: `ConflictError('This entry is not retired.')`; `about` is linked to a cast character when it matches
  exactly one non-archived character of the campaign by name, slug or alias; an operator version has
  `round_character_id` NULL and `needs_review` 0; `keepCardEntry` clears `needs_review` and is a no-op when it is
  clear; edit (on the old row), retire and restore clear `needs_review` in the same statement, and restore also
  sets `retired_by_round_character_id` to NULL; an unknown campaign, character or entry is `null` before any
  other input is checked.
- [ ] **Step 4: Player flag.** In `updateCharacter`, when `isPlayer` goes from false to true, clear `needs_review`
  on that character's entries in the same transaction (both routes that set the flag go through
  `updateCharacter`; Task 6 adds the dropping of pending proposals at the same place).
- [ ] **Step 5: Routes.** Place the entry routes before the generic `/characters/:cid` block (`Router.mjs:765`).
  `GET` list (`state` must be `current` or `retired`, `limit` 1 to 50, `after` through `#parseCursorParam`), `POST`
  create (201), `PATCH /:eid`, `POST /:eid/retire`, `POST /:eid/restore`, `POST /:eid/keep`, `GET /:eid/history`.
  Mutations: `#assertAllowedKeys`, `#requireIdleCampaign`. A `null` from the store is 404 `Not found.`.
  `ConflictError` already maps to 409, `TypeError` and `RangeError` to 400.
- [ ] **Step 6: Client methods** in `public/api.mjs`, following the conventions of the existing ones.
- [ ] **Step 7: Tests that try to break it.**
  - `store.test.mjs`: every kind created and listed in order; text at 0, 1, 500, 501 characters, a tab, a line
    break, `<`, `>`; `about` at 0, 1, 60, 61, on a non-relationship, missing on a relationship; a second status; a
    second relationship by the same name in another case, by an alias of a linked character, by a name entry
    followed by a linked one for the same person; edit makes a version, keeps the chain and `hasHistory`; unchanged
    edit changes no row; edit and retire of a replaced entry; restore into a taken slot; history order and paging;
    list paging across kinds with a cursor; the player refused for create, edit, restore and allowed for list,
    retire, keep; making a character the player clears her marks; an entry id of another character is `null`;
    deleting the character and deleting the campaign remove the rows; the change sequence moves on every write and
    not on a no-op; `loadCurrentCardEntries` leaves out replaced and retired entries.
  - `http.test.mjs`: every route's status and body; unknown ids 404; bad input 400 with the store's message; each
    409; unsupported body keys 400; a mutation refused with 409 while a turn is in flight; missing CSRF 403.
- [ ] **Step 8: Run** all ten test files, one at a time.

### Task 2: Entries in the reply request

**Files:**
- Modify: `src/engine/CharacterBrain.mjs`, `src/engine/TurnEngine.mjs`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Consumes: `store.loadCurrentCardEntries`, `CardEntryRules.requestLines`, `EntryKind`.
- Produces: `CharacterBrain.buildMessages` and `CharacterBrain.reply` accept `entries = []` (the character's
  current entries, any kind; Direction is filtered inside). New constants in `CharacterBrain.Settings`: tag
  `lorebook`, rule line `LorebookRule: 'Your lorebook is what you have come to feel, believe and want. Let it
  colour what you say and do; do not recite it.'`.

- [ ] **Step 1: `<lorebook>` section.** In the system message, directly after `<identity>`, or after `<campaign>`
  when `<identity>` is left out: the lines of `CardEntryRules.requestLines(entries)`. No non-direction entry: no
  section and no rule line. With a section, `LorebookRule` is added to `<rules>` before the output-shape lines.
- [ ] **Step 2: Load once per turn.** `TurnEngine` loads `loadCurrentCardEntries` for the turn's non-player
  characters with the campaign snapshot and passes each responder her own array to `buildMessages` and `reply`.
- [ ] **Step 3: Her box only.** Move the per-responder call of `#assembleBudgetedContext` (`TurnEngine.mjs:1158`)
  inside the responder's failure handling (`:1195-1234`), so "Mandatory prompt exceeds context budget for {name} on
  model {model}." drops her box with the existing `warning` event (`stage` `mind`, `` `${name} failed: ...` ``) and
  the turn goes on. The Narrator's assembly is not touched.
- [ ] **Step 4: Tests that try to break it** (`engine.test.mjs`): the section's lines and order with one entry of
  every kind; its place with and without `<identity>`; no entries, and only Direction entries, give no section and
  no rule line; the text of a Direction, replaced, retired entry never appears in any request of the turn (search
  for the entry text, not the tag name); another character's entry never appears in a responder's request; the
  Narrator's and the Director's requests hold no entry text; with a catalog context so small that her mandatory
  part cannot fit, her box is dropped with a warning, a second responder still answers and the turn commits; the
  section counts toward the mandatory size (a budget that fits without it and not with it drops her box).
- [ ] **Step 5: Run** all ten test files.

### Task 3: Card window: Lorebook section

**Files:**
- Create: `public/components/LorebookSection.mjs`
- Modify: `public/components/CharacterModal.mjs`, `public/app.mjs`, `public/styles.css`
- Test: `tests/ui.test.mjs`

**Interfaces:**
- Consumes: the client methods of Task 1.
- Produces: `LorebookSection` with `constructor({ documentRef, api, campaignId, character, sectionId,
  requestRender, onChanged, isCurrent, isOpen })` (`character` is `null` for an unsaved character; `sectionId` is
  the element's id; `requestRender(returnFocusId, { takeFocus })` asks the window to redraw keeping focus;
  `onChanged()` is called once after every successful entry action; `isCurrent()` says whether the section is
  still the one on screen; `isOpen` is the open state it starts with), `build() -> HTMLElement` (the
  `<details>` element, id `char-section-lorebook`, title `Lorebook`), `load()` (first open), and no other public
  member. `CharacterModal` gains constructor options `api` and `onEntriesChanged`; `app.mjs` passes `api` here and
  `onEntriesChanged` in Task 13, when the notice's recount gives it something to do.

- [ ] **Step 1: Section.** A seventh `<details>` after "Role and portrayal", built by `LorebookSection`, not shown
  when the character is the player, and for an unsaved character showing only `Save the character first, then add
  entries.`. Entries load when the section is first opened: `Loading entries...`; on failure the message and a
  `Retry` button (`lorebook-retry`).
- [ ] **Step 2: Rows and actions** as the spec's "Card window": kind label and person, text, `You` or `Brain`, a
  `Needs review` pill, `Edit`, `Remove`, `History` (only with `hasHistory`); Direction rows carry `Read only by the
  brain round.`; `Add entry` (`lorebook-add`) opens the form with `lorebook-kind` (required), `lorebook-about`
  (shown and required only for Relationship), `lorebook-text` (required, single-line input), `Cancel` then `Save`;
  editing a row swaps its text for an input with `Cancel` then `Save`; `Retired (N)` toggle with `Restore` per row;
  25 per list with `Showing X of Y` and `Load more`. Ids: `lorebook-entry-edit-{id}`, `-remove-{id}`,
  `-history-{id}`, `-restore-{id}`, `lorebook-load-more`, `lorebook-retired-toggle`, `lorebook-save`,
  `lorebook-cancel`.
- [ ] **Step 3: Behaviour.** Every action sends at once, shows its own busy state, shows a refusal (400, 409) as an
  inline danger alert in the section, and never touches the window's `[Cancel, Save]` footer or its dirty state.
  Text being typed is kept in the section's state across redraws. An answer that arrives after the window was
  closed or opened for another character is dropped.
- [ ] **Step 4: Styles** for the entry rows with existing tokens only (no new colour).
- [ ] **Step 5: Tests that try to break it** (`ui.test.mjs`): the pinned file list and the seven sections; hidden
  for the player; the unsaved-character line; load, failure, retry; add with and without the person field; a
  refusal shown and the form kept; edit, remove, restore, history, each paging; busy states; typed text survives a
  redraw; the window's Cancel after an add leaves the entry saved and sends no card request; a late answer after
  close and after reopening for another character changes nothing; `onEntriesChanged` called once per successful
  action and never on a failure.
- [ ] **Step 6: Run** all ten test files.

### Task 4: Settings: Brain round model and turn number

**Files:**
- Modify: `src/store/SqliteStore.mjs`, `src/http/Router.mjs`, `src/openrouter/ModelAvailabilityService.mjs`,
  `src/openrouter/ModelCatalog.mjs`, `src/openrouter/recommended-models.json`, `src/server.mjs`,
  `public/components/InspectorDrawer.mjs`
- Test: `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/catalog.test.mjs`, `tests/ui.test.mjs`

**Interfaces:**
- Produces: `settings.models.brainRound` (string, default `''`); `settings.brainRoundTurns` (integer, default 50,
  minimum 10); `ModelAvailabilityService.TurnSlots` (frozen: director, composer, main, recurring, scribe) and
  `blockingMessage(campaignId, { slots = ModelAvailabilityService.TurnSlots, includeOverrides = true } = {})`.

- [ ] **Step 1: Slot** `brainRound`, label `Brain round model`, in every place the spec's "Settings" lists:
  `getSettings` (default, rebuild, JSDoc), `updateSettings` (`allowedModelSlots`), `Router.#ModelSlots`,
  `ModelAvailabilityService.#Slots`, `ModelCatalog.#DefaultSlots` with `recommended-models.json` (`defaultSlots`
  gets `brainRound` with the same id as `director`), `WorldsServer.seedDefaultModelsIfEmpty`, and in the drawer
  `#ModelSlots`, the first draft object (`:204`) and `setSettings` (`:487-494`).
- [ ] **Step 2: Number** `brainRoundTurns`, label `Turns a brain round reads in full`: `getSettings` default 50;
  `updateSettings` allowed key, integer of at least 10 (`RangeError('brainRoundTurns must be an integer of at least
  10.')`); the settings route's allowed keys (`Router.mjs:344-358`); the drawer's draft, `setSettings` and a number
  field in the Settings form beside the other numbers.
- [ ] **Step 3: Availability scope.** `blockingMessage` looks only at the slots it is given and at character
  overrides only when `includeOverrides` is true. Every existing caller keeps today's behaviour (the five slots and
  the overrides), so an unserved `brainRound` model never refuses a turn. `checkSlotChanges` covers all six slots.
- [ ] **Step 4: Tests that try to break it:** the slot read, saved, trimmed, dropped by nothing, seeded only when
  all six are blank; an existing database (settings rows without the new keys) reads `''` and 50; the number at 9,
  10, 10.5, a string, missing; an unserved `brainRound` does not refuse turn, regenerate, Scribe update, Tell or
  Muse and does give a Settings warning; `blockingMessage` with `slots: ['brainRound']` ignores an unserved
  director model and overrides; the drawer shows, prefills and saves both; a catalog file without the new default
  refuses to load.
- [ ] **Step 5: Run** all ten test files.

### Task 5: Round storage: rounds, reads, summaries, coverage

**Files:**
- Create: `src/store/enums/RoundState.mjs`, `src/store/enums/RoundCharacterState.mjs`,
  `src/store/enums/ProposalAction.mjs`, `src/store/enums/ProposalState.mjs`, `src/store/enums/CoverageReason.mjs`
- Modify: `src/store/schema.sql`, `src/store/SqliteStore.mjs`
- Test: `tests/store.test.mjs`

**Interfaces:**
- Produces enums: `RoundState` (`Running`, `Done`, `Interrupted`), `RoundCharacterState` (`Queued`, `Running`,
  `Done`, `Failed`, `Interrupted`), `ProposalAction` (`Add 'add'`, `Replace 'replace'`, `Retire 'retire'`, `Field
  'field'`), `ProposalState` (`Pending`, `Accepted`, `Dropped`), `CoverageReason` (`NothingNew 'nothing_new'`
  "nothing new", `ProposalsWaiting 'proposals_waiting'` "proposals waiting"), stored lower-case.
- Produces store methods:
  - `getBrainReadSeq(characterId) -> number` (0 without a row)
  - `countWitnessedTurns(campaignId, characterId, { afterSeq, upToSeq = null }) -> number` and
    `listWitnessedTurnSeqs(campaignId, characterId, { afterSeq, upToSeq = null }) -> number[]` (ascending). A turn
    counts when a box of it lists the character in `witness_ids_json` (`json_each`); neither reads `raw_text` or
    box text.
  - `listBrainCharacters(campaignId, { limit = 25, after = null } = {}) -> page | null` of non-archived, main,
    non-player characters by name: `{ characterId, name, slug, readSeq, firstRound, newTurns, storedSummaries,
    staleSummaries, pendingProposals, draft, covered, reason, lastRow }` (`firstRound`: no `brain_reads` row;
    `draft`: her card core is entirely empty and no finished row of hers has `draft` 1; `covered` and `reason` by
    the spec's "Who a round covers"; `lastRow` her row of the newest round or `null`).
  - `loadBrainCoverage(campaignId) -> ReadonlyArray<same shape>` (every such character, unpaged, for the service
    and for the status count).
  - `createBrainRound(campaignId, { model, toSeq, characters: [{ characterId, fromSeq, draft }] }) -> { round,
    rows }`; `ConflictError('A brain round is already running for this campaign.')` when one is `running`.
  - `startBrainRoundCharacter(rowId) -> boolean`, `failBrainRoundCharacter(rowId, message) -> boolean`,
    `finishBrainRoundCharacter(rowId, { proposals, readFromSeq, readToSeq, readTurns, summarisedTurns,
    skippedTurns, droppedTags, truncated, spendId }) -> boolean`, each false and without effect when the row is not
    in the state it moves from (`queued` for start, `running` for the other two) or its character is gone, archived,
    recurring or the player (then the row is marked failed with `` `${name} is no longer a main character in
    play.` `` when it still exists). `finish` inserts the proposals as `pending`, marks the row `done` and sets
    the read point to the row's `to_seq`, in one transaction. A proposal is `{ action, entryId, kind, aboutName,
    field, text }`.
  - `endBrainRound(roundId, state) -> void` (`Done` or `Interrupted`; with `Interrupted`, rows still queued or
    running become `interrupted`).
  - `interruptOpenBrainRounds() -> number` (every `running` round and its queued or running rows, message `The app
    stopped during this round.`).
  - `getRunningBrainRound(campaignId)`, `getLastBrainRound(campaignId) -> { id, state, startedAt, finishedAt,
    characters, proposals, costUsd } | null` (cost: the sum of `cost_usd` of the spend rows its rows and the
    summaries written by its rows point to, `null` when none is known).
  - `loadBrainSummaries(characterId) -> ReadonlyArray<summary>` (ascending `from_seq`), `listBrainSummaries(
    campaignId, characterId, { limit = 25, after = null } = {}) -> page | null` (newest first),
    `saveBrainSummary(rowId, { fromSeq, toSeq, turnCount, text, spendId }) -> boolean` (insert; false as for the
    row methods), `rewriteBrainSummary(rowId, summaryId, { turnCount, text, spendId }) -> boolean` (clears `stale`),
    `deleteBrainSummary(summaryId) -> void`. Summary: `{ id, characterId, fromSeq, toSeq, turnCount, text, stale,
    createdAt, updatedAt }`.

- [ ] **Step 1: Schema.** `brain_proposals`, `brain_reads` and `brain_summaries` exactly as the spec's "Part 2,
  Storage" lists them, with CHECK constraints for every enum column and 0/1 column, an index on
  `brain_proposals(campaign_id, state)` and a unique index on `brain_summaries(character_id, from_seq)`.
  `brain_rounds` and `brain_round_characters` exist since Task 1 and are not changed.
- [ ] **Step 2: Enums and store methods** as above.
- [ ] **Step 3: Tests that try to break it:** 1,500 seeded turns with mixed witnesses: counts and seq lists are
  right, and a store whose turn and box text columns are unreadable garbage still counts (the queries select no
  text); coverage for archived, recurring, player, nothing new, proposals waiting, a stale summary with nothing
  new, first round; `draft` true only with an entirely empty card and no finished draft row; a second running
  round refused; the row methods return false and write nothing from the wrong state and for a character deleted,
  archived, made recurring or made the player after the round began; `finish` moves the read point, `fail` does
  not; `endBrainRound(Interrupted)` and `interruptOpenBrainRounds` touch only open rows; cost sums rows and
  summaries and is `null` without prices; summaries unique per character and `from_seq`; rewrite clears `stale`
  and keeps the boundaries; cascades on character, round and campaign delete; every write moves the change
  sequence.
- [ ] **Step 4: Run** all ten test files.

### Task 6: Proposals and review in the store

**Files:**
- Modify: `src/store/SqliteStore.mjs`
- Test: `tests/store.test.mjs`

**Interfaces:**
- Consumes: Task 1 and Task 5.
- Produces:
  - `listPendingBrainProposals(campaignId, { limit = 25, after = null } = {}) -> page | null`, by character name
    then `created_at`, `id`: `{ id, characterId, characterName, action, kind, aboutName, field, text, entryId,
    currentText, basedOnChangedTurn }` (`currentText` the target's text for a change or a retire; the last from her
    row's `stale`).
  - `acceptBrainProposal(campaignId, proposalId, { text = null } = {}) -> { proposal, entry | null } | null`
  - `dropBrainProposal(campaignId, proposalId) -> proposal | null`
  - `acceptAllBrainProposals(campaignId, { characterId = null } = {}) -> { accepted, skipped }` (order
    `created_at`, `id`)
  - `listEntriesNeedingReview(campaignId, { limit = 25, after = null } = {}) -> page | null` (current and retired
    entries with `needs_review` 1, each with `characterName`)
  - `countBrainWaiting(campaignId) -> { pending, needsReview }`

- [ ] **Step 1: Accept** in one transaction, by action, as the spec's "Proposals and review": `add` creates a
  current entry (author `round`, `round_character_id` the proposal's row); `replace` makes the target `replaced`
  and the new version current; `retire` retires the target and sets `retired_by_round_character_id`; `field` sets
  the card field. An edited text passes `CardEntryRules.checkText` for entries. Refusals, all `ConflictError`:
  `This proposal has already been decided.`; `This entry changed since the round ran.` (target not current, or a
  slot taken for an add); `This field has been filled in since the round ran.`. An entry accepted from a stale row
  gets no `needs_review`.
- [ ] **Step 2: Drop, accept all, lists, counts.** Accept all skips the ones that are refused, leaves them pending
  and counts them.
- [ ] **Step 3: Player flag.** Extend Task 1's step in `updateCharacter`: also drop her pending proposals.
- [ ] **Step 4: Tests that try to break it:** each action accepted; an edited accept; an edited text that fails
  the entry check; an add into a slot taken since; a change and a retire of an entry edited or retired since; a
  field filled since; a second accept and a drop after accept; accept all in order with a refused one in the
  middle, per character and for all; nothing but accepted text reaches `loadCurrentCardEntries`; counts after
  every action; needs-review lists current and retired marked entries and no others; making a character the
  player, through the character patch and through the campaign's `playerCharacterId`, drops her pending proposals
  and clears her marks.
- [ ] **Step 5: Run** all ten test files.

### Task 7: `StorySlice` without a scene

**Files:**
- Modify: `src/engine/StorySlice.mjs`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Produces: `StorySlice.build` accepts `scene: null`. No header lines then (no location, time, present, remote or
  situation line). The people it covers are `presentSubjectIds` (with `remoteSubjectIds` empty): their state as the
  viewer knows it, the viewer's own facts, relations between the viewer and those people, the open threads that
  touch them, the facts about anything in `namedText`. Budget, ordering and the `<story_state>` wrapper are as
  with a scene. With a scene, nothing changes.

- [ ] **Step 1: Implement** the `scene: null` path.
- [ ] **Step 2: Tests that try to break it:** no header line of any kind; relations appear toward a person who is
  in `presentSubjectIds` and is not in the campaign's current scene; a fact the viewer does not know never appears;
  a hidden fact never appears; the budget still cuts line by line; an empty people list gives the viewer's own
  facts only; every existing `StorySlice` test passes unchanged.
- [ ] **Step 3: Run** all ten test files.

### Task 8: Round requests: stretches, summaries, the round request, reading answers

**Files:**
- Create: `src/brain/BrainStretches.mjs`, `src/brain/BrainSummaryRequest.mjs`, `src/brain/BrainRoundRequest.mjs`,
  `src/brain/BrainRoundAnswer.mjs`
- Modify: `src/engine/CharacterBrain.mjs` (`identityBlock(card)` made usable from outside)
- Test: `tests/engine.test.mjs`

**Interfaces (all pure, frozen objects with static-style functions):**
- `BrainStretches.cut({ olderSeqs, storedSummaries, maxTurns }) -> ReadonlyArray<{ fromSeq, toSeq, seqs }>`:
  `olderSeqs` ascending; a seq inside a stored summary's range is covered and skipped; the rest are cut oldest
  first into runs of at most `maxTurns`, a run ending where a covered seq interrupts it.
- `BrainSummaryRequest.Settings`: `MaxLines: 5`, tags `summary`, `turns`, and the request wording of the spec's
  "How much a round reads". `BrainSummaryRequest.buildMessages({ name, turnsText }) -> [system, user]`;
  `BrainSummaryRequest.read(text) -> ReadonlyArray<string>` (body of `<summary>` or the whole text; trimmed
  non-empty lines; lines failing `CardEntryRules.checkText` dropped; at most five kept).
- `BrainRoundRequest.Settings`: every tag (`campaign`, `identity`, `author_intent`, `lorebook`, `rules`,
  `story_state`, `earlier`, `witnessed`), the rule lines of the spec's "The request" and "Empty card" verbatim, the
  revised-summary rule line, `RevisedPrefix: 'Revised, turns {first} to {last}:'`, the thirteen draft field names.
  `BrainRoundRequest.buildMessages({ campaign, character, card, entries, draft, storyState, earlier, witnessed })
  -> { messages: [system, user], aliases: Map<string, string> }`: `entries` current entries of any kind (Direction
  goes to `<author_intent>`, the rest to `<lorebook>` with `[e1]`, `[e2]` in `CardEntryRules` request order);
  `earlier` an array of `{ fromSeq, toSeq, text, revised }` oldest first; empty blocks left out with their tags
  and with the rule lines that name them; `aliases` maps `e1` to the entry id. The identity block is the one
  `CharacterBrain` builds; export it from `CharacterBrain` as `identityBlock(card)` and use it in both places.
- `BrainRoundAnswer.read({ text, aliases, entries, draft, cast }) -> { proposals, droppedTags, none }`:
  `proposals` as Task 5's proposal shape; `cast` the non-archived characters for linking `about`. Rules: the
  spec's "Reading the answer", with precedence retire over replace over add-become-change, first of the same tag
  wins, two adds for one empty slot keep the first, `<field>` only when `draft`.

- [ ] **Step 1: Implement** the four modules.
- [ ] **Step 2: Tests that try to break it:**
  - Stretches: nothing stored; a stored summary at the start, in the middle (a gap on both sides) and at the end;
    exactly `maxTurns`, one more, one less; sparse seqs; never a seq covered twice; never across a stored summary.
  - Summary reading: six lines, an empty answer, no tag, text around the tag, a 501-character line, a line with
    `<`, blank lines, a code fence around the tag.
  - Round request: every block present and absent with its rule lines; Direction only in `<author_intent>` and
    never in `<lorebook>`; no database id anywhere in either message; the empty-card variant swaps the speaking
    rule and adds the field line; revised summaries carry the prefix and add the rule line; the first rule line
    names only the blocks present.
  - Answer reading: each tag alone; prose before and after; upper-case tag names; a code fence; single-quoted
    attributes (dropped); an unclosed tag; an unknown kind; kind `direction`; an alias not offered; an alias of a
    Direction entry; text over 500, with a line break, with `<`; a duplicate of a current entry in another case;
    a relationship without `about`, with an `about` over 60, with `about` on a like; add for a person with a
    current relationship (by name and by alias of a linked character) becomes a change; add status with a current
    status becomes a change; two adds for one empty slot; retire and replace and an add-become-change on one
    target; two replaces of one target; `<field>` outside a draft; an unknown field name; two of one field;
    `<none/>` alone, with proposals, absent with nothing kept; the dropped count.
- [ ] **Step 3: Run** all ten test files.

### Task 9: The round service

**Files:**
- Create: `src/brain/BrainRoundService.mjs`, `src/brain/BrainRoundEvent.mjs`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Consumes: Tasks 4 to 8; `HistoryWindow`, `WitnessFilter`, `RequestBudget`, `StorySlice`, `scribeService.
  loadState`, `scribeService.listAllCharacters`, `client.complete`.
- Produces `BrainRoundEvent` (frozen): `RoundStarted 'round_started'`, `CharacterStarted 'character_started'`,
  `SummaryDone 'summary_done'`, `CharacterDone 'character_done'`, `CharacterFailed 'character_failed'`, `Done
  'done'`.
- Produces `BrainRoundService`:
  - `constructor({ store, client, scribeService, modelCatalog, modelAvailability })`
  - `plan({ campaignId, characterIds = null }) -> { model, scribeModel, maxTurns, replyReserve, toSeq, characters:
    [{ characterId, name, fromSeq, firstRound, newTurns, draft }], needsScribe }`. Throws errors carrying
    `statusCode`: 404 `Not found.` (unknown campaign or listed id); 409 for each refusal of the spec's "How it
    runs", with its exact message, the availability ones from `modelAvailability.blockingMessage(campaignId, {
    slots, includeOverrides: false })`.
  - `async run({ campaignId, characterIds = null, signal = null, emit = null }) -> { roundId, state, pending,
    needsReview }`. `emit(eventName, payload)` may be async. Payloads: `round_started { roundId, characters: [{
    characterId, name, newTurns }] }`, `character_started { characterId }`, `summary_done { characterId, written
    }`, `character_done { characterId, proposals, readTurns, summarisedTurns, skippedTurns, droppedTags, truncated
    }`, `character_failed { characterId, message }`, `done { roundId, state, pending, needsReview }`.
  - Messages (frozen constants): `` `Turn ${seq} is too long for the Scribe model to summarise.` ``, `` `${name}'s
    older turns could not be summarised.` ``, `` `${name}'s round returned nothing usable.` ``.

- [ ] **Step 1: `plan`.** Coverage from `store.loadBrainCoverage`; `needsScribe` true when a character it
  will run is not in her first round (operator, 2026-11-30; spec "How it runs").
- [ ] **Step 2: `run`,** per the spec's "How it runs", "How much a round reads" and "The request":
  1. `plan`, then `store.createBrainRound`; load the book once (`scribeService.loadState`) and the turns up to
     `toSeq`; emit `round_started`.
  2. Per character in name order: `startBrainRoundCharacter` (skip her when false); emit `character_started`.
  3. Turns read in full: the newest `maxTurns` turns she witnessed in (`fromSeq`, `toSeq`], cut from the oldest
     until they fit beside the mandatory system message (`HistoryWindow.build` with her id, `maxTurns`, the round
     model's budget and the mandatory tokens as `usedTokens`).
  4. Stale summaries of hers: rewrite each from the boxes she witnessed in its range now (`rewriteBrainSummary`),
     or `deleteBrainSummary` when none is left; emit `summary_done` after each.
  5. Not her first round: `BrainStretches.cut` over her witnessed turns before the turns read in full; each
     stretch is cut further to what fits the Scribe model (a single turn that does not fit fails her with the
     turn's number); one `client.complete` per stretch (`stage` `scribe`, `maxTokens` the reply reserve),
     `saveBrainSummary`, emit `summary_done`. A summary with no usable line fails her.
  6. Assemble in the spec's order: mandatory, `<earlier>` (her summaries between her read point and the turns read
     in full, plus those rewritten in step 4 that lie behind her read point as revised; whole, newest first, while
     they fit), `<witnessed>`, then `StorySlice.build` with `scene: null`, her as a non-omniscient viewer, the
     people of the turns sent and of her relationship entries, and the text of `<witnessed>` and `<earlier>` as
     `namedText`.
  7. `client.complete` (`stage` `mind`, `maxTokens` the reply reserve); `BrainRoundAnswer.read`; nothing kept and
     no `<none/>` fails her; otherwise `finishBrainRoundCharacter` with the counts (`truncated` from the client's
     result) and emit `character_done`.
  8. Any failure for her: `failBrainRoundCharacter` with the message, emit `character_failed`, go on. A store
     method returning false (her row was failed or she changed meanwhile) ends her part silently: emit
     `character_failed` with the row's stored message.
  9. Always, in a `finally`: `endBrainRound` (`Done`, or `Interrupted` when the signal aborted), and emit `done`
     unless aborted. An abort stops before the next request and is not reported as a character failure.
- [ ] **Step 3: Tests that try to break it** (scripted client, fake catalog, `:memory:` store): the plan's every
  refusal and status; a first round with 300 turns sends one request and writes no summary; a second round with
  130 new turns and a limit of 50 writes two summaries then the round request, with `<earlier>` oldest first and
  the newest 50 in `<witnessed>`; a model that fits 30 of her turns summarises the other 100; an unknown context
  length still reads at most the limit; a stretch too big for the Scribe model is split; a single turn too big
  fails her with its number; a summary is built only from boxes she witnessed (a secret box of another character
  in the same turn never appears in any request); a failed summary keeps the ones stored and fails her alone; a
  round stopped after two of three summaries and run again writes only the third, also after ten more turns were
  played and after the limit was changed; a stale summary behind her read point is rewritten and sent as revised,
  one with no turn left is deleted; a character with nothing new and a stale summary gets a request with no
  `<witnessed>` and keeps her read point; a failing character does not stop the next; nothing usable; `<none/>`;
  a truncated answer; the read range and counts stored; the read point moves only on success; an abort between
  characters and during a request ends the round interrupted with queued rows interrupted and no `done` event; a
  character archived, made recurring, made the player or deleted while her request is in flight stores nothing;
  spend rows carry the right stage and are linked; the round's `<story_state>` has no scene header.
- [ ] **Step 4: Run** all ten test files.

### Task 10: Routes and client for the brain; restart step

**Files:**
- Modify: `src/http/Router.mjs`, `src/server.mjs`, `public/api.mjs`
- Test: `tests/http.test.mjs`

**Interfaces:**
- Consumes: `BrainRoundService`, Task 5 and Task 6 store methods.
- Produces routes: `GET /api/campaigns/:id/brain` -> `{ covered, pending, needsReview, running, modelConfigured,
  lastRound }`; `GET .../brain/characters`; `GET .../brain/characters/:cid/summaries`; `GET .../brain/proposals`;
  `POST .../brain/proposals/:pid/accept` `{ text? }`; `POST .../brain/proposals/:pid/drop`; `POST
  .../brain/proposals/accept-all` `{ characterId? }`; `GET .../brain/review`; `POST .../brain/rounds` `{
  characterIds? }` (event stream).
- Produces client methods: `getBrainStatus`, `listBrainCharacters`, `listBrainSummaries`, `listBrainProposals`,
  `acceptBrainProposal(campaignId, proposalId, payload, { signal })`, `dropBrainProposal`,
  `acceptAllBrainProposals(campaignId, payload, { signal })`, `listBrainReview`, `runBrainRound(campaignId,
  payload, { onEvent, signal })`.

- [ ] **Step 1: Wiring.** `WorldsServer.create` builds `BrainRoundService` and passes it to `Router` (new
  validated constructor option `brainRoundService`). After the startup sync pull and before the server listens,
  call `store.interruptOpenBrainRounds()`.
- [ ] **Step 2: Read routes** with paging checks as the entry routes. Review mutations: `#assertAllowedKeys`,
  `#requireIdleCampaign`.
- [ ] **Step 3: Round route.** Add it to `isLlmRoute` (`Router.mjs:276-287`). Call `service.plan` first and answer
  its errors as plain JSON. Then, inside `#withCampaignLock(campaignId, { exclusive: false }, ...)`, stream
  `service.run` through an `SseStream` the way the turn route does (abort on disconnect, registered in
  `#activeControllers`, `error` event on an unexpected failure), ending with the service's `done`.
- [ ] **Step 4: Tests that try to break it:** each read route's shape, paging and 404; accept, drop, accept all
  with each 409 and with unsupported keys; review mutations refused while a turn is in flight; the round route's
  every refusal as JSON with its status; the event order for two characters; a turn posted while the round's
  stream is held open runs to its `done`; campaign delete refused during a round and allowed after; a second
  round refused while one is open; the client closing the stream aborts the round and the next status shows it
  interrupted; the round counts once against the `Llm` bucket; a store left with a running round is interrupted
  when the server is created, and a server created on a clean store changes nothing (the change sequence does not
  move).
- [ ] **Step 5: Run** all ten test files.

### Task 11: Changed turns

**Files:**
- Modify: `src/store/SqliteStore.mjs`, `src/engine/TurnEngine.mjs`
- Test: `tests/store.test.mjs`, `tests/engine.test.mjs`

**Interfaces:**
- Produces: `store.reportChangedTurns(campaignId, { turns: [{ seq, witnessIds }], removed }) -> { failedRows,
  markedEntries, staleSummaries }`; message constant `` `A turn changed while ${name}'s round was running. Run it
  again.` ``.

- [ ] **Step 1: Store,** per the spec's "Changed turns", in one transaction. "She witnessed it" means her id is in
  that turn's `witnessIds`; `S` is the lowest reported seq.
  - Open round: every queued or running row with a reported seq inside (`from_seq`, `to_seq`] that she witnessed
    becomes `failed` with the message above.
  - Finished rows whose read range holds a reported seq she witnessed: `stale` 1; `needs_review` 1 on current
    entries with that `round_character_id` and on retired entries with that `retired_by_round_character_id`.
  - Her summaries whose range holds a reported seq she witnessed: `stale` 1.
  - When `removed`: every read point above `S - 1` becomes `S - 1`; every read range reaching `S` ends at `S -
    1` (a range starting at `S` or later becomes empty: both ends NULL); every summary reaching `S` ends at `S -
    1` and is stale, one starting at `S` or later is deleted.
- [ ] **Step 2: Engine.** In the same transaction as the change, and not inside `#withdrawFromSavedBook`:
  `editTurn` reports the edited turn with the edited box's witnesses (`removed: false`); `deleteLastTurnPair`
  reports both turns, each with the union of its boxes' witnesses, read before the delete (`removed: true`);
  `regenerateLastTurn` reports the old reply the same way in its `beforeCommit` step (`removed: true`).
- [ ] **Step 3: Tests that try to break it:** an edit inside, before and after a read range; a character who did
  not witness the box is untouched; a character who arrived in the reply of a deleted pair is marked through the
  reply; an edit moves no read point; a delete moves read points back and cuts ranges; a turn played into a
  reused number is counted as new and its later edit marks no old row; entries made current and entries retired by
  the row are marked, operator versions and accepted card fields are not; a change to a summarised turn marks no
  entry and makes her summary stale ahead of and behind her read point; a removed turn cuts or deletes summaries;
  an edit, a delete and a regenerate while a round is open fail her queued or running row, and what the service
  then tries to store for her is refused (Task 9's false return) while finished characters of that round follow
  the marking rule; a campaign with no book still reports; the three engine paths each call the report once inside
  their transaction (a failing report rolls the turn change back).
- [ ] **Step 4: Run** all ten test files.

### Task 12: Brain tab: the Round block

**Files:**
- Create: `public/components/BrainTab.mjs`
- Modify: `public/components/InspectorDrawer.mjs`, `public/app.mjs`, `public/styles.css`
- Test: `tests/ui.test.mjs`

**Interfaces:**
- Consumes: Task 10's client methods.
- Produces: tab id `brain`, label `Brain`, between Findings and Settings (button id `drawer-tab-brain`).
  `BrainTab` with `constructor({ documentRef, callbacks, requestRender })`, `build() -> HTMLElement`, setters
  `setCampaign(campaignId)`, `setStatus(status)`, `setCharactersPage(page, { append })`, `setSummariesPage(
  characterId, page, { append })`, `setRunning(state)`, `applyRoundEvent({ event, data })`, `setError(message)`.
  Drawer methods forwarding to it: `setBrainStatus`, `setBrainCharactersPage`, `setBrainSummariesPage`,
  `setBrainRunning`, `applyBrainRoundEvent`. Callbacks (typeof-guarded): `onLoadBrain`, `onLoadMoreBrainCharacters(
  after)`, `onRunBrainRound(characterIds | null)`, `onStopBrainRound`, `onLoadBrainSummaries(characterId, after)`.
  The app keeps one abort controller per running round, keyed by campaign id.

- [ ] **Step 1: Tab and Round block** as the spec's "Brain tab": the character lines (exact new-turn count; "about
  N in full" and "about N older in M summaries" from counts, the estimates being `min(newTurns, limit)` and
  `ceil((newTurns - limit) / limit)` less the stored ones; the first-round line `older ones left to the book`;
  `card will be drafted`; `1 summary to rewrite`; the reason and no Run button for a character not covered), `Run`
  per covered character (`brain-run-{characterId}`), `Run all (N)` (`brain-run-all`, N the covered count), the
  last-round line, the unconfigured line `Brain round model is not configured. Set it in Settings.` with Run
  disabled, `Nothing new for any main character since the last round.` when nobody is covered, the `Summaries (N)`
  toggle (`brain-summaries-{characterId}`) with paging and the `Out of date` pill. 25 per list with `Showing X of
  Y` and `Load more`.
- [ ] **Step 2: Running.** Run starts the stream; the block then shows a line per character from the events
  (`waiting`, `summarising, N written`, `thinking...`, `done, N proposals`, `failed: {message}`) and `Stop`
  (`brain-stop`) in place of the Run buttons; Stop reads `Stopping...` until the stream has ended. A refusal (409)
  shows its message in the block. After `done`, an interruption or an error, the tab reloads its status and
  characters.
- [ ] **Step 3: App wiring.** `onTabChange('brain')` loads status and the first characters page; campaign switch
  resets the tab; a running round keeps running across tab, drawer and campaign changes; the app keeps each
  running round's progress from its events, keyed by campaign id, whichever campaign is on screen, and hands it to
  the tab only for the active campaign (so coming back mid-round shows the lines as they stand); list answers for
  a campaign that is not the active one are dropped; once a round has ended the tab reloads from the server.
- [ ] **Step 4: Tests that try to break it:** the pinned file list and the six tabs (the focus test listing the
  tabs); loading states for the first load, Load more and the summaries toggle; each kind of character line; a
  character with proposals waiting has no Run and Run all does not count her; the estimates say "about" and the
  finished line shows the event's real numbers; run one and run all send the right body; each event changes its
  line; Stop aborts and Run returns only after the stream ended; a 409 at start; a failed character can be run
  after the round; switching campaign mid-round does not show the old round's lines, and switching back shows the
  server's state; a late characters page for a campaign the operator left is dropped; text and toggles keep their
  state across drawer redraws and focus is kept.
- [ ] **Step 5: Run** all ten test files.

### Task 13 (amended 2026-12-02): replaced by Tasks 13a, 13b and 13c

The spec's "Proposals and review", "The two review lists" and "The notice" are the authority for all three. Line
numbers are from HEAD `af34144`. Thirteen test files are run at the end of each task.

### Task 13a: Review on the server: the list says what no longer fits

**Files:**
- Modify: `src/store/SqliteStore.mjs`, `src/http/Router.mjs`, `public/api.mjs` (docblocks only)
- Test: `tests/store.test.mjs`, `tests/http.test.mjs`

**Interfaces:**
- Changes: every item of `SqliteStore.listPendingBrainProposals` gains `refusal: string | null`.
- Changes: `SqliteStore.acceptAllBrainProposals(campaignId, { proposalIds })` takes the ids to apply (a non-empty
  array of distinct non-empty strings) in place of `characterId`. It applies the campaign's pending proposals
  among them in the order they were made (`created_at`, then id) and returns `{ accepted, skipped }`, `skipped`
  being the number of ids given less `accepted` (an id that is unknown, decided, of another campaign, or that no
  longer fits). The `COALESCE` in its query (`SqliteStore.mjs:2459`) goes.
- Changes: `POST .../brain/proposals/accept-all` takes `{ proposalIds }` only: a non-empty array of distinct
  non-empty strings, else 400 `proposalIds must be a non-empty array of distinct proposal ids.` (a frozen
  constant, worded as the existing `CharacterIdsShape`). No upper bound of its own; the request body limit
  every route has applies. `Router.#Brain.AcceptAllKeys` becomes `['proposalIds']`; the `characterId` checks and
  their 404 (`Router.mjs:1426-1436`) go (operator, 2026-12-02).
- Changes: `Router.#requireIdleCampaign` (`Router.mjs:2648`) answers 409 with `Something else is running for this
  campaign. Try again when it has finished.`, a frozen constant with no campaign id in it.
- Texts: `SqliteStore.Settings.EntryMessages.statusTaken(name)` and `relationshipTaken(name, aboutName)` return
  the fact alone (`{name} already has a status entry.`, `{name} already has a relationship entry for
  {aboutName}.`). A new `EntryMessages.editThatOne(fact)` returns the fact followed by `Edit that one.`. The two
  entry paths that refuse a taken slot (`SqliteStore.mjs:1396`, `:1523`) raise it, so what they answer does not
  change by a character.
- `public/api.mjs`: the docblock of `acceptAllBrainProposals` (`{proposalIds: Array<string>}`). Nothing there
  changes what it does.

- [ ] **Step 1: One fit check.** The checks at the top of each branch of `#applyBrainProposal`
  (`SqliteStore.mjs:5656`) become one private method that takes a `brain_proposals` row and returns the refusal
  text or `null` and writes nothing: an add whose slot is taken returns the taken-slot fact (no longer
  `EntryChanged`); a field whose card field is not blank returns `FieldFilled`; a replace or a retire whose target
  is missing or not current returns `EntryChanged`. `#applyBrainProposal` calls it first and returns its refusal
  as it is.
- [ ] **Step 2: The list.** `listPendingBrainProposals` calls the same method for every row of the page it
  returns and puts the result in `refusal`. It stays a read: the change sequence does not move.
- [ ] **Step 3: Accept all, its route, the in-flight text,** as under Interfaces.
- [ ] **Step 4: Tests that try to break it.**
  Store: a row of each action that fits has `refusal` `null`; an add into a status slot taken since the round; an
  add into a relationship slot taken since, by the same name, by the linked character and through an alias; a
  replace and a retire whose target was edited since, was retired, and was retired then restored (fits again); a
  field filled since, and emptied again (fits again); for every flagged row `acceptBrainProposal` throws a
  `ConflictError` whose message is the list's text, and for every row not flagged it succeeds; accept all given
  every id of a character applies the fitting ones in the order they were made and skips exactly the flagged
  ones; given some of her ids it leaves her others pending; an unknown id and a decided one count as skipped
  and change nothing; no ids, a repeated id and a non-string throw; thirty rows over
  two pages keep each flag on its row; reading the list leaves the change sequence where it was; the entry
  paths' taken-slot texts are what they were (their existing tests pass untouched). Existing tests that change:
  the add rows of the refusal tables (`tests/store.test.mjs:6447`, `tests/http.test.mjs:7175`) expect the
  taken-slot fact; the accept-all tests (`tests/store.test.mjs:6520-6553`, `tests/http.test.mjs:7588-7590`) are
  rewritten for ids.
  Http: the proposals route returns `refusal`, `null` and each text; accepting a flagged row is a 409 with the
  same text; accept all with no body, an empty list, a repeated id, a non-string id and a `characterId` key is
  a 400, with her pending ids a 200 and its two counts, and an unknown id is skipped and not a 404; while a turn
  is in
  flight accept, drop, accept all, an entry route and the character route answer 409 with the new text and no
  campaign id (the three expectations at `tests/http.test.mjs:3329`, `:5144`, `:6240` follow); a solo campaign
  still gets its 400 from every brain route.
- [ ] **Step 5: Run** all thirteen test files.

### Task 13b: Brain tab: the two review lists

**Files:**
- Modify: `public/components/BrainTab.mjs`, `public/components/InspectorDrawer.mjs`, `public/app.mjs`,
  `public/styles.css`; `public/components/LorebookSection.mjs` and `public/components/CharacterModal.mjs` only to
  share their label lists
- Test: `tests/ui.test.mjs`

**Interfaces:**
- Consumes: Task 13a's `refusal` on proposal rows; the client methods `listBrainProposals`, `listBrainReview`,
  `acceptBrainProposal`, `dropBrainProposal`, `acceptAllBrainProposals`, `keepCardEntry`, `retireCardEntry`,
  `restoreCardEntry` (`public/api.mjs:580-791`), which exist.
- Produces, `BrainTab`: `setProposalsPage(page, { append })` and `setReviewPage(page, { append })` put a page on
  screen (the tab opened, Load more, after Accept all); `mergeProposalsRefresh(page)` and
  `mergeReviewRefresh(page)` take a background refresh and apply the spec's rule (in place, or held behind the
  line); `setListsRefreshing(isRefreshing)`; `setWaitingCounts({ pending, needsReview })`, the numbers of the
  two headings and of both "Showing X of Y" lines, kept apart from the Round block's status so that
  `setRunning(null)` and the loading and error states do not lose them; `getShownRows() -> { characters: number,
  proposals: { rows: number, complete: boolean }, review: { rows: number, complete: boolean } }`, `complete`
  meaning the list on screen has no next cursor.
- Produces, drawer methods that forward to it: `setBrainProposalsPage`, `setBrainReviewPage`,
  `mergeBrainProposalsRefresh`, `mergeBrainReviewRefresh`, `setBrainListsRefreshing`, `getBrainShownRows`.
  `setBrainStatus` also hands `pending` and `needsReview` to `setWaitingCounts`.
- Produces, callbacks (typeof-guarded): `onLoadMoreBrainProposals(after)`, `onLoadMoreBrainReview(after)`, and
  the row actions `onAcceptBrainProposal(proposalId, text | null)`, `onDropBrainProposal(proposalId)`,
  `onAcceptAllBrainProposals(proposalIds)`, `onKeepEntry(characterId, entryId)`, `onRemoveEntry(characterId,
  entryId)`, `onRestoreEntry(characterId, entryId)`. A row action returns a promise: resolved when the request
  has succeeded (accept all resolves with `{ accepted, skipped }`), rejected with an `Error` whose message is
  the refusal. The tab shows busy, removal and refusal from that promise. When the answer arrives after the
  operator has left the campaign the app touches neither its stored status nor the tab.
- Produces, app: `WorldsApp` keeps the active campaign's brain status and one debounced refresh. Constructor
  option `brainRefreshDebounceMs`, default the frozen `WorldsApp.BrainRefreshDebounceMs = 500`, as `ComposerBar`
  takes `previewDebounceMs`. `#reloadBrainWhenShown` goes; its callers ask for the refresh.
- Labels: the kind labels come from `LorebookSection`'s list (`LorebookSection.mjs:51-64`) through a static
  `LorebookSection.kindLabel(value)`, and the card-field labels from `CharacterModal`'s nested `#CardSections`
  (`CharacterModal.mjs:28-85`) through a static `CharacterModal.fieldLabel(name)`. No third copy.
  `CampaignBuilderModal`'s own copies are not part of this task.
- Test harness: the fake brain server of the app suite (`tests/ui.test.mjs:13153`) answers `.../brain/proposals`
  and `.../brain/review`; the harness (`:1137`) answers `GET .../brain`, `.../brain/proposals` and
  `.../brain/review` with zero counts and empty pages by default; the harness builds the app with a short pause
  (a suite constant) so that existing waits hold, and the 500 is asserted on the frozen constant.
- Ids: `brain-proposals-heading` and `brain-review-heading` (both `tabindex="-1"`), `brain-accept-{id}`,
  `brain-drop-{id}`, `brain-edit-{id}`, `brain-edit-text-{id}`, `brain-accept-all-{characterId}`,
  `brain-proposals-more`, `brain-proposals-show`, `brain-remove-{id}`, `brain-restore-{id}`, `brain-keep-{id}`,
  `brain-review-more`, `brain-review-show`. There is no `brain-accept-all`.
- Texts, frozen constants: `Waiting for your approval ({n})`, `Needs review ({n})`; `New: {kind}`, `Change:
  {kind}`, `Retire: {kind}`, `Card: {field label}`, the kind of a relationship reading `Relationship with
  {person}`; `was:`, `now:`; `Based on a turn that has since changed.`; `Edit`, `Cancel`, `Drop`, `Accept`,
  `Accept all`, `Remove`, `Restore`, `Keep`, `Show`; `List changed`, `Refreshing...`, `Finish or cancel the open
  edit first.`, `{N} accepted, {M} could not be applied.`, `Nothing waits for your approval.`, `Nothing needs
  review.`.

- [ ] **Step 1: Both lists in every state.** `build()` returns early while a round runs (`BrainTab.mjs:511-538`)
  and while the status loads or failed (`:540-557`). The two lists are built after the Round block in each of
  those states too, with their counts from `setWaitingCounts`. `setRunning(null)` and `setError` leave the
  lists, their counts, their typed text and a held change alone; `setCampaign` clears all of it.
- [ ] **Step 2: Rows.** Proposals in the server's order, a group being the consecutive rows of one `characterId`
  under her name with her `Accept all`. Each row as the spec's "The two review lists" gives it; a row with
  `refusal` shows it and Drop alone. A needs-review row reads `{character name}, {kind}: {text}` with the
  changed-turn line, and `Remove` then `Keep` for state `current`, `Restore` then `Keep` for `retired`. Each list
  has its pager: 25 a page, `Showing X of Y` with X the rows on screen and Y the list's count from
  `setWaitingCounts`, and Load more while the list has a next cursor. The empty line shows when the list has no
  row on screen, no next cursor and nothing held.
- [ ] **Step 3: Edit.** As the spec gives it. The box is required (`aria-required`, the visible marker the card
  window's required fields use). Typed text is held in the tab by proposal id and survives a redraw, a refresh,
  Show and a change of drawer tab.
- [ ] **Step 4: Actions.** A click shows the button busy at once and a second click on a busy row does nothing.
  On a refusal the message shows on the row and the row and its typed text stay. On success, and only while the
  campaign the action was sent for is still the active one:
  - the row leaves the list on screen and a held list;
  - an accepted change or retire whose `entryId` is a row of the needs-review list takes that row off too;
  - the app lowers its stored status by one for each row that left (pending for Accept and Drop, needs-review
    for Keep, Remove, Restore and the row an accept took with it), hands it to `setBrainStatus`, moves
    `#brainListSeq` on so that an answer asked for earlier is dropped, and asks for the refresh;
  - focus moves by the spec's rule: only when it is still on the row that left or nowhere, to the first row
    after it whose main button is enabled, else the nearest before it, else the list's heading;
  - when the list now shows no row and has a next cursor, the tab asks for the next page at once (its Load more
    callback) and shows its loading line.
  `Accept all` shows on a group that has a row without `refusal`. It is disabled with its line while an edit box
  is open in her group, and disabled without a line while a row of hers is busy. It sends the ids of her rows on
  screen that have no `refusal`. On success the tab shows `{N} accepted, {M} could not be applied.` under the
  list's heading until the operator's next action there, and the app calls `#loadBrain` at once (the status, the
  characters and the first page of both lists).
- [ ] **Step 5: The refresh, in the app.** One private method asks for a refresh of a campaign; calls inside the
  pause become one. When it fires for the active campaign, and never for a solo one: it reads the status; when
  Brain is the drawer's selected tab it also reads as many characters as are on screen (at least 25) and, for
  each list, as many rows as `getBrainShownRows` reports (at least 25 when that list is complete on screen;
  none when it shows no row and is not complete, which Step 4's own page load covers), in requests of at most 50
  that follow the cursor. It calls `setBrainListsRefreshing(true)` when the requests start and `(false)` in a
  `finally`, so also when the answer is dropped. It applies the status, hands the characters to
  `setBrainCharactersPage` and each list to its merge method. An answer for a campaign the operator has left, or
  older than a later load, refresh or row action (`#brainListSeq`), is dropped. A failed refresh shows the tab's
  error line when Brain is the selected tab and a warning in the global banner otherwise, and leaves the lists
  as they are; `setStatus` and both merge methods clear the tab's error line.
  The Round block on a refresh: `setCharactersPage` without `append` today sets every open summaries list to
  loading with no rows (`BrainTab.mjs:376-385`). It keeps the rows instead, marks the toggle busy and asks for
  the first page as today; the rows are replaced when that page arrives. The Task 12 tests that pin the blank
  state (`tests/ui.test.mjs:12447`, `:12482`, `:13945`) change to that. `setRunning(null)` stays as built.
  Load more of either list is not dropped by a refresh: its page is appended when the campaign is still active
  and the list's cursor is still the one it was asked with, a held change is dropped and a refresh is asked for;
  otherwise the page is dropped. Either way the button's busy state ends.
  Callers: a turn played, edited, deleted and regenerated (the three
  places `#reloadBrainWhenShown` is called today, `app.mjs:324`, `:363` and `:2005`, the last serving play and
  regenerate), a round's `character_done` and `done` and its end (in place
  of the `#loadBrain` at `app.mjs:807`), and every row action that succeeded. Opening the tab and Retry keep
  calling `#loadBrain`, at once, which now also reads the first page of both lists and shows them. The refresh
  now reads the counts after every turn of an ensemble campaign whichever tab is selected, so the Task 12 test
  `tests/ui.test.mjs:13711` (no brain request after a turn change on another tab) changes to one counts request
  and no list request, and the tests that count requests around a round's end (`:13383`, `:13414`, `:13446`)
  wait for the refresh.
- [ ] **Step 6: The merge rule, in the tab.** A refresh brings a list's rows and next cursor.
  - Same ids in the same order as the screen: the rows are replaced where they stand, the cursor is taken and a
    held list is dropped.
  - Otherwise the refresh is held, in place of an older held one. The rows present in both are replaced where
    they stand. `List changed` and `Show` take the place of the `Showing X of Y` line; Load more stays.
  - A row that leaves the screen leaves the held list too. When the held list then has the same ids in the same
    order as the screen, it is applied as in the first case and the line goes.
  - `Show` puts the held list and its cursor on screen and focuses the list's heading.
  - A page set without `append`, and a page appended, drop a held list.
- [ ] **Step 7: Styles** for the rows, the edit box, the held line and the refreshing line with existing tokens
  only (no new colour, no inline style); the action row wraps on a phone.
- [ ] **Step 8: Tests that try to break it** (`ui.test.mjs`): each kind of proposal row with its buttons in
  order, and a relationship's person in its head; a row with `refusal` has the message and Drop alone; the
  changed-turn line; a current and a retired needs-review row with their buttons; edit then accept sends the
  typed text, cancel puts the round's text back, two boxes open at once, a blank box is refused by the server
  and the message stays on the row with the box; a 409 keeps the row and its typed text; a double click sends
  one request; accept all sends exactly her rows on screen without `refusal` (not a flagged row, not another
  character's, not rows of hers beyond the page), shows its report line with skipped ones, reloads the whole tab
  so her Round line follows, is disabled with its line while an edit is open in her group, disabled without it
  while a row of hers is busy, enabled for another character's group, absent on a group with no row that fits,
  and there is no button above the groups; an accepted change takes its target's needs-review row and both
  counts drop; the heading, `Showing X of Y`, the pill and the stored status equal after every action; focus
  after a row leaves from a middle row, the last row and the only row, past a busy row, and unmoved when the
  operator has gone to another row's edit box; the last row on screen of a list with more loads the next page by
  itself and the empty line does not show; an action answered after a campaign switch changes neither campaign's
  counts nor the tab; both lists and their counts present while a round runs, while the Round block loads and
  after a Round-block error; a burst of triggers (a `character_done`, `done` and the round's end) sends one
  refresh; refreshing shows its line, blanks nothing, and the line goes when the answer is dropped; a refresh in
  flight when an accept succeeds is dropped and the accepted row does not come back; a refresh that changes a
  row in place (a refusal appears, the note appears); one that adds, removes or reorders rows is held with `List
  changed` and Show; a hold ends by itself when a later refresh equals the screen and when the operator decides
  the one row that differed; a row decided while a change is held is not brought back by Show; a click on a
  held, already decided proposal shows the refusal on it; Load more while a refresh runs appends its page and
  releases its button, and while a change is held drops the hold; a failed refresh shows the error line and the
  next good one clears it; an open summaries list and the character lines keep their rows through a refresh;
  typed text and focus survive a refresh, a held refresh and Show; a held change is shown when the tab is opened
  again; the refresh reads the counts alone when another tab is selected; no brain request on a solo campaign;
  a late answer after a campaign switch is dropped and a switch clears counts, typed text and a held change;
  loading states for both lists' first load and Load more; the static audit (the two label statics, no third
  copy of either label list).
- [ ] **Step 9: Run** all thirteen test files.

### Task 13c: The notice

**Files:**
- Modify: `public/index.html`, `public/app.mjs`, `public/styles.css`
- Test: `tests/ui.test.mjs`

**Interfaces:**
- Consumes: Task 13b's stored brain status and its debounced refresh.
- Produces: a region in `index.html` after `#global-status-banner` (`index.html:35`):
  `div#approval-banner.alert-banner.is-warning.is-hidden[role=status][aria-live=polite]` holding
  `span#approval-banner-text` and `button#approval-banner-review` (`Review`). The UI test shell's id list
  (`tests/ui.test.mjs:751`) gains the three ids.

- [ ] **Step 1: The notice.** `Brain: {n} entries wait for your approval`, and `Brain: 1 entry waits for your
  approval` for one; n is pending plus needs-review of the stored status. Hidden at zero, with no campaign and
  on a solo campaign. It is drawn again from the stored status every time that status changes (a load, a
  refresh, a drop by one after a row action), so it always equals the tab pill and the two headings. A campaign
  switch clears the stored status and hides the notice at once, until the new campaign's status arrives; when
  that read fails the notice stays hidden and the failure shows as the other campaign loads' failures do.
- [ ] **Step 2: Review** opens the drawer (`setOpen(true)`) on the Brain tab (`setTab`), which loads the tab as
  opening it by hand does, and moves keyboard focus to the Brain tab button (`drawer-tab-brain`).
- [ ] **Step 3: Triggers.** On the load of an ensemble campaign the status is read once, at once: by the tab's
  own load when Brain is the drawer's selected tab (the drawer asks for it on a campaign change,
  `InspectorDrawer.mjs:481`), otherwise by one status read beside the other loads at `app.mjs:1262`, dropped by
  `loadSeq` as they are. The Task 12 test `tests/ui.test.mjs:13340` (no brain request until the tab opens)
  changes to that one read. The refresh gains four callers:
  `CharacterModal`'s `onEntriesChanged` (passed for the first time, `app.mjs:243`), a character saved (`onSave`,
  `app.mjs:247`), a character deleted (`onDeleteCharacter`, `app.mjs:577`) and the active campaign saved
  (`app.mjs:203`). On a solo campaign none of them sends a brain request.
- [ ] **Step 4: Tests that try to break it:** hidden at zero, singular at one, plural above; equal to the pill
  and the headings after each row action in the tab; Review opens the drawer on the Brain tab from a closed
  drawer and from another tab, the tab loads and focus is on the Brain tab button; a campaign load reads the
  status once, with Brain selected and with another tab selected; a switch hides the notice at once and a failed
  status read leaves it hidden; switching to a solo campaign hides the notice and sends no brain request,
  switching back shows the ensemble's count; a late status after a campaign switch is dropped; one refresh after
  the pause for each of a card-window entry action, a
  character save, a character delete, a campaign save, a turn edit, delete and regenerate, a `character_done`
  and a `done`, and a burst of them becomes one; a global banner message does not overwrite the notice and a
  chat redraw does not remove it; the static audit (the three ids in the shell list, no inline style, no raw
  colour).
- [ ] **Step 5: Run** all thirteen test files.

### Task 14: The Director; README and ledger

**Files:**
- Create: `src/engine/SceneWants.mjs`
- Modify: `src/engine/Director.mjs`, `src/engine/TurnEngine.mjs`, `README.md`, `docs/MAJOR-TASKS-LEDGER.md`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Produces `SceneWants.build({ characters, preState, entriesByCharacterId, playerCharacterId }) -> { wantLines,
  preferenceLines }`, each an array of `{ slug, text }`: non-archived, non-player characters in
  `preState.presentIds` then `preState.remoteIds`, roster order inside each; wants newest first; `preferenceLines`
  empty unless `(preState.pinnedStyle ?? preState.style) === SceneStyle.Explicit`, else one line per character
  with anything to say: `Kinks: ...`, `Likes: ...`, `Dislikes: ...` from the card (blank ones left out, joined by
  ` | `), then her current Sexual preference entries, newest first, joined by `; `. (`playerCharacterId` added
  2026-12-04: the player's card holds sexuality fields too, and the Director counts a character as the player by
  that id or by her own flag.)
- Produces: `Director.planTurn` accepts `wantLines = []` and `preferenceLines = []`; constants for the headers
  `CHARACTER WANTS:` and `INTIMATE PREFERENCES:` and the three rule lines of the spec's "Part 3" verbatim.

- [ ] **Step 1: Blocks.** After `OPEN THREADS:` and the glossary block, before `RECENT TURNS:`, each line
  `- {slug}: {text}`. After the mandatory text and the glossary, want lines are added whole while they fit, then
  preference lines, then the recent turns as today; the first line that does not fit ends both blocks. A block
  with no line is left out with its header. The three rule lines follow rule 10, all three whenever either block
  is present (operator, 2026-12-04); the player-agency rule and the rules after it move down.
- [ ] **Step 2: Engine.** `TurnEngine` builds the lines with `SceneWants.build` from the entries it already loads
  for the turn (Task 2) and passes them to `planTurn`.
- [ ] **Step 3: README and ledger.** README: what a lorebook entry is, what a brain round does and how to run and
  review one, the two settings, the limits of the spec's "Known limits". `docs/MAJOR-TASKS-LEDGER.md`: Major Task
  #1 marked built, with the spec and plan paths.
- [ ] **Step 4: Tests that try to break it:** the blocks' place and format; present before remote and roster
  order; wants newest first; the player, archived and absent characters never listed; preferences only with an
  explicit pin or an explicit style and never from a pin of another style; a character with only card fields, only
  entries, neither; under a small budget the oldest recent turns go first and a want line is whole or absent; no
  block and no rule line without lines; Direction, beliefs and summaries never in the Director's request; the
  Director's output handling is unchanged (an existing plan-parsing test with the new blocks in the input).
- [ ] **Step 5: Run** all thirteen test files.

---

## Spec coverage

| Spec section | Task |
|---|---|
| Part 1: Entries, Storage, HTTP | 1 |
| Part 1: In the character's own reply request | 2 |
| Part 1: Card window | 3 |
| Part 2: Settings | 4 |
| Part 2: Who a round covers, Storage | 5 |
| Part 2: Proposals and review (store) | 6 |
| Part 2: The request (the round's `<story_state>`) | 7 |
| Part 2: How much a round reads, The request, Empty card, Reading the answer | 8 |
| Part 2: How it runs | 9 |
| Part 2: routes, Restart | 10 |
| Part 2: Changed turns | 11 |
| Part 2: Brain tab (Round block) | 12 |
| Part 2: Proposals and review (the list's refusal, accept all per character, the in-flight text) | 13a |
| Part 2: Brain tab (The two review lists) | 13b |
| Part 2: The notice | 13c |
| Part 3: the Director; Build order's README and ledger | 14 |
