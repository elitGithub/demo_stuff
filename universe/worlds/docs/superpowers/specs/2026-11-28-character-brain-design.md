# Character brain: card lorebook, brain round, Director wants (Major Task #1)

Status: approved by the operator (2026-11-28). Two builder checks done and folded in (see "Builder checks");
decision 16 was folded in after them.

Amended 2026-12-02 after the operator's re-brainstorm of the Brain tab's review lists and the notice. Every
changed passage is marked "operator, 2026-12-02" or listed under "Calls I made"; the rulings are quoted in
`progress.md` of the folder named below. A third builder check was folded in (see "Builder checks") and the
operator approved the amendment on 2026-12-02.

Rulings and the facts checked in the code are kept in
`~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/character-brain/rulings.md`.

## Why

Worlds keeps what happened (the Scribe's book) but a character keeps nothing of her own between scenes.

- A character's private thoughts are saved on her box (`beats.mind_packet_json`, written at
  `src/engine/TurnEngine.mjs:1264`) and shown to the operator. Nothing reads them again: `HistoryWindow`,
  `StorySlice` and `WitnessFilter` never touch them.
- The card (`characters.card_json`: 21 text fields plus speech examples, `src/store/CharacterCard.mjs`) is written
  only by the operator and never moves with the story. It has no place for relationships, a status, beliefs, wants,
  or where the character is headed.
- In the seeded Hero Gone campaign every card is empty (`scripts/seed-from-export.mjs:934`); what is known about a
  character sits on her page in the book.

Operator's intent (2026-11-28): every AI roleplay tool fails on "memory, world facts, and character relations";
"each main character get their own AI brain, facts, history, dreaming, relationship trail". Zeta's plot (an About
text and one labelled entry per character: Appearance, Personality, Relationship with X, Status, First person,
Second person) "is a prime example of a basic build, but I want a smarter version where the 'brain' evolves this."
Example: as the story goes on the AI adds "also learned to love green pepper" to Lize's entry; "This doesn't exist
at the start, this is an evolution."

## Operator decisions (2026-11-28)

1. No per-turn Thinker: "per-turn memory is pointless. Memory happens afterwards, can be run once every given
   time".
2. Scene memory stays what it is: "its just a scribe jotting down facts. Those facts are handed to the model on
   its next reply."
3. The brain is a separate round: "an async flow takes the active campaign's main cast and gives them a round of
   processing, figureing out what they believe in, how their relationship has evolved, etc."
4. Started by hand: "For now ... this can be a manual call I run. At some point inthe future maybe we'll add a
   cron."
5. Steered by the lore, and gradual: "Lize will love Frost, and with the story progressing towards a harem will
   develop a deeper romantic love for her harem-mates, but she won't start hating Frost suddenly".
6. The steering text lives in "a character lorebook entry".
7. What a round writes: beliefs, one line per relationship with the earlier line kept (the trail), and what the
   character wants next; replies get the current lines only ("Yes that sounds about right").
8. The brain is "for the main cast only, with the walk-ins and recurring getting minimal (if any) fact books to
   maintain consistency".
9. "each card becomes the entry. The book is the trace of the adventure log."
10. Split card: "Model may add facts to a character (let's say, sexual preferneces evolve, character gains a new
    trait or ability) but the core is mine to control to keep things consistent." And: "I liked TST's model with
    option to just add entries."
11. "Player card (me): defined at start of plot (or in the case of imported, if exists add it, if not just let me
    fill it.)"
12. Review first: a round's changes wait for the operator, with "a clear note that something needs player
    approval".
13. "Director sees them. Scenbe has to be moved based on that, too. Example - in an explicit scene, the fact that
    Collete would like Frost to perfrom a given sexual act on her, makes Lize point it out, and mention it/call
    COllette out."
14. Build in three parts in this order (card lorebook, brain round, Director): "Sounds fine, let's run it."
15. How much a round reads: a setting with a default of 50 turns, "but with a twist. A scribe can summarize 'what
    happen inthe last N turns' and keep track." The summary is written per character from what she witnessed
    ("option 1, definitely"), and it is short: "We already have a log of what's going on, we can jsut extend it to
    'what happened in the last N turns' SHORT summary."
16. On the finished design: the 50 turns count the operator's messages as well as the replies ("I think it should
    be everything. After all, data includes what player responded and how."); old imported turns need no
    summaries ("For those imported from Zeta, the book already has info."); "Editing should modify the summary -
    stuff changed."; the turn number's lower bound of 10 stands ("Yes I supposed so."); "Summaries live in the
    brain, yes."

## Goals, non-goals, anti-goals

- **Goals:** every character card has a lorebook, a list of entries the operator can add to at will; a main
  character's lorebook evolves through brain rounds the operator starts by hand; nothing a model proposes reaches a
  character before the operator accepts it, and a clear notice says when something waits; the card's fixed fields
  stay the operator's; change is gradual and follows the operator's direction; how an entry changed over time is
  kept; the Director moves scenes with what characters want.
- **Non-goals (later, see "Later"):** a per-turn Thinker; giving a character her earlier thoughts back; mood or
  trust meters; an off-screen life for absent characters and rumour spreading; a timer; keyword-triggered entries;
  a world lorebook editor (Major Task #2); the Zeta plot importer and the plot builder (Major Task #3); rounds for
  recurring characters, walk-ons or the player; tool-use memory.
- **Anti-goals:** a model changing a filled card field, an appearance value, the way of speaking of a card that has
  one, or a Direction entry; a proposal taking effect unreviewed; a round writing to the Scribe's book, to turns or
  to scene state; the app putting a Direction entry into any reply or Director request; the app putting one
  character's lorebook or summaries into another character's or the Narrator's request (the Director is the only
  other reader, and only of wants and explicit-scene preferences; what the Director makes of them reaches others as
  its own direction, which is the point of decision 13); a summary built from anything its character did not
  witness; JSON output formats; losing an entry's history; numeric limits with no stated basis.

## Words

- **Card core:** the existing fixed fields of a card. The operator's. A round never proposes a change to a filled
  field; for a card that is entirely empty it may propose a first draft, which the operator accepts field by field.
- **Lorebook:** the list of entries on a card.
- **Entry:** one line of a lorebook: a kind, for a relationship the person it is about, a text, and who wrote it.
- **Brain round:** one model request per covered character, started by the operator, that proposes changes to
  that character's lorebook.
- **Proposal:** one change a round suggests. It does nothing until the operator accepts it.
- **Turn:** one row of the story, as everywhere in Worlds: the operator's message is one turn and the reply to it
  is another. Fifty turns are twenty-five messages and twenty-five replies.
- **Read point:** per character, the last turn her finished rounds have covered. A character with none starts
  at 0.
- **Read range:** for one round request, the first and last turn that were sent in it in full.
- **Summary:** a few short lines about a stretch of older turns, written for one character from what she
  witnessed.

## Part 1: the card lorebook

### Entries

Kinds (an enum, TitleCase cases, `label()`):

| Kind | Stored | Label | Written by |
|---|---|---|---|
| Direction | `direction` | Direction | operator only; read only by the brain round |
| Status | `status` | Status | operator, round |
| Relationship | `relationship` | Relationship | operator, round |
| Want | `want` | Want | operator, round |
| Belief | `belief` | Belief | operator, round |
| Like | `like` | Like | operator, round |
| Dislike | `dislike` | Dislike | operator, round |
| SexualPreference | `sexual_preference` | Sexual preference | operator, round |
| Trait | `trait` | Trait | operator, round |
| Habit | `habit` | Habit | operator, round |
| Ability | `ability` | Ability | operator, round |
| Other | `other` | Other | operator, round |

- **Direction** is the operator's intent for the character: where she is headed and what must never happen
  ("Loves Frost. Grows to love her harem-mates. Never turns on Frost."). It is not something anyone in the story
  knows, so the app puts it into no reply request and no Director request.
- **Text:** required, trimmed, well-formed, one line of 1 to 500 characters with at least one letter, number,
  punctuation mark or symbol, no control characters and no line or paragraph separators (`\p{Cc}`, `\p{Zl}`, `\p{Zp}`; line breaks are refused, so the
  text boxes are single-line inputs), and neither `<` nor `>` (the requests are built from tagged sections). Basis
  for 500:
  the longest labelled line in the four entries of `universe/seed-plots/zeta-plot-the-hero-s-finally-gone.json` is
  244 characters; the cap is about twice that.
- **Person (`about`):** required for Relationship, 1 to 60 characters (the existing name limit,
  `ScribeAnswer.Settings.MaxLabel`), under the same checks as the text, and it must hold a name (something is
  left after normalising); not accepted for any other kind. It is stored as written. When it matches
  exactly one non-archived cast character (name, alias or slug, compared as `ScribeText.normaliseName` does), the
  entry also stores that character's id.
- **One current entry per slot:** a character has at most one current Status entry and at most one current
  Relationship entry per person. Two relationship entries are about the same person when their normalised names
  match, or when either is linked to a cast character whose name, slug or alias matches the other's name. The
  operator adding a second is refused with a message naming the existing one ("Lize already has a relationship
  entry for Frost. Edit that one."). Every other kind may hold any number of entries.
- **States:** `current` (in force), `replaced` (an earlier version), `retired` (closed).
- **Operator edit:** makes a new current version written by the operator; the old one becomes `replaced`. An edit
  that leaves the text unchanged does nothing. Only the text can be edited, not the kind or the person. The
  operator's version carries no link to a round and is never marked by a later turn change. An edited entry keeps
  its place in the list.
- **Operator remove:** the entry becomes `retired` and stays readable. Restore makes it current again, refused
  when its slot is taken. There is no permanent delete; entries go with their character or campaign.
- **A decision clears the mark:** editing, removing or restoring an entry marked "needs review" clears the mark in
  the same step, as Keep does. Restoring an entry that a round retired also forgets that round's retirement.
- **Place:** every entry has a place among its character's entries, given when it is first written and inherited
  by its later versions. "Oldest first" means by place.
- **History:** the chain of earlier versions of one entry, newest first.
- **Who has a lorebook:** every character except the player (`characters.is_player`), main and recurring; a
  hand-written entry on a recurring character is the "minimal consistency" of decision 8. The player's card has
  none: the player is not generated and gets no direction, so nothing would read it. For the player, adding,
  editing and restoring an entry are refused; reading, retiring and keeping still work. When a character is made
  the player her lorebook is kept, unused and not shown; at that moment her pending proposals are dropped and her
  needs-review marks cleared, so nothing waits on a card that cannot be opened. This happens wherever the player
  flag is set: the character route and the campaign route (`Router.mjs:597-633`) both do it.

### In the character's own reply request

`CharacterBrain.buildMessages` gains the character's current entries (all kinds except Direction) as a
`<lorebook>` section in the system message, directly after `<identity>`, or after `<campaign>` when the card is
empty and `<identity>` is left out:

```
<lorebook>
Status: Free at last now that the Hero is gone; no longer shy about clinging to Frost.
Relationship with Frost: In love; the secrecy is starting to wear on her.
Relationship with Gamel: Childhood friend, no romantic feelings.
Want: Tell her mother herself before Viola does.
Belief: Viola has guessed the secret.
Like: Learned to love green pepper.
Ability: Can now bake Viola's honey bread.
</lorebook>
```

- One line per entry: `{label}: {text}`, a relationship as `Relationship with {person}: {text}`.
- Order: Status, Relationship, Want, Belief, Like, Dislike, Sexual preference, Trait, Habit, Ability, Other; inside
  a kind oldest first, so the block changes only when an entry does and the system message stays stable across a
  scene.
- It is a mandatory part, like `<identity>`: it is built inside `buildMessages`, so the existing budgeter counts
  it. No entry is ever cut. A longer lorebook leaves less room for `<story_state>` and `<history>` in her replies,
  exactly as a longer card does today; those two are trimmed to fit as they are now.
- **When the mandatory parts alone do not fit:** today that error ("Mandatory prompt exceeds context budget for
  Lize on model ...") is raised outside the per-character failure handling (`TurnEngine.mjs:1158`, the `try` starts
  at `:1195`) and fails the whole turn. This design moves her request's assembly inside that handling: her box is
  dropped with the warning the operator already sees for a failed reply, and the turn goes on, as the reply-tuning
  design rules for a failed brain call.
- No current entries: no section.
- One line is added to `<rules>` (draft wording): "Your lorebook is what you have come to feel, believe and want.
  Let it colour what you say and do; do not recite it."

### Storage

A new table, declared in `src/store/schema.sql` with `CREATE TABLE IF NOT EXISTS`. New tables need no upgrade
step, so `SchemaUpgrades.Latest` stays 1.

`card_entries`: `id`, `campaign_id` (campaigns, CASCADE), `character_id` (characters, CASCADE), `kind` (CHECK, the
twelve values), `about_name` (NULL unless relationship), `about_character_id` (characters, SET NULL), `text`
(CHECK not blank), `author` (CHECK `operator`, `round`), `round_character_id` (the round request that made this
version current; NULL for operator versions; SET NULL), `retired_by_round_character_id` (the round request whose
accepted proposal retired it; SET NULL), `state` (CHECK `current`, `replaced`, `retired`), `replaces_entry_id`
(card_entries, SET NULL), `position` (the entry's place, 1 or more), `needs_review` (0/1), `created_at`,
`updated_at`, and a CHECK that a person is set for a relationship and for nothing else. Index on (`character_id`,
`state`, `kind`, `position`).

Every write goes through the store, inside its transaction helper, and bumps the change sequence so the sync sees
it.

### HTTP

All under `/api/campaigns/:id/characters/:cid/entries`, with the host, origin and CSRF checks every mutation has
today, `#assertAllowedKeys`, the `Api` rate bucket, and `#requireIdleCampaign` on mutations as the character
routes do (so a change is refused with 409 while a turn is running; the section shows that message).

- `GET ...?state=current|retired&limit=&after=` returns `{items, total, nextCursor}` (limit 1 to 50, default 25).
- `POST ...` `{kind, about?, text}` returns 201 and the entry.
- `PATCH .../:eid` `{text}` returns the new current version.
- `POST .../:eid/retire`, `POST .../:eid/restore`, `POST .../:eid/keep` (clears the needs-review mark).
- `GET .../:eid/history?limit=&after=` returns earlier versions, newest first.

Refusals: 404 for an unknown campaign, character or entry (an entry of another character is unknown); 400 for a
bad kind, text or person; 409 for a taken slot, for an add, edit or restore on the player character, and for a
retire or edit of an entry that is not current.

### Card window

A seventh section, "Lorebook", after "Role and portrayal".

```
v Lorebook                                         [Add entry]
  Direction                                              You
    Loves Frost. Grows to love her harem-mates.
    Never turns on Frost.
    Read only by the brain round.            [Edit] [Remove]
  Relationship with Frost               Brain   [History]
    In love; the secrecy is starting to wear on her.
                                             [Edit] [Remove]
  Like                                  Brain
    Learned to love green pepper.            [Edit] [Remove]
  Showing 3 of 3
  > Retired (2)
```

- The section loads its entries when it is opened (own request; "Loading entries..." while it runs; a failure
  shows in the section with a Retry button).
- Direction entries come first, then the order used in the request.
- Each row: kind (and person), text, who wrote it ("You" or "Brain"), a "Needs review" pill when marked, and Edit,
  Remove, and History when it has earlier versions.
- "Add entry" opens a form inside the section: kind (required), person (shown and required for Relationship),
  text (required, single line); Cancel left, Save right.
- Every entry action saves at once and shows its own busy state. It does not wait for the window's Save and is not
  undone by the window's Cancel; the window's footer keeps `[Cancel, Save]` for the card core.
- Lists show 25 with "Showing X of Y" and Load more: current entries, retired entries, and a history.
- Not shown on the player's card. On a new character that is not saved yet the section shows "Save the character
  first, then add entries."

## Part 2: the brain round

### Who a round covers

A character is covered when all of these hold:

- she is not archived, is tier `main`, and is not the player;
- she witnessed at least one turn after her read point (a turn counts when at least one of its boxes lists her in
  `witnessIds`, as `WitnessFilter` decides), or one of her stored summaries is out of date because a turn in it
  changed (see "Changed turns");
- she has no proposals waiting. A character whose earlier proposals are undecided is not read again until they
  are, so nothing is proposed twice ("Lize has proposals waiting. Decide them first.").

The operator starts a round for every covered character or for one of them.

### How much a round reads

**In full:** the newest turns the character witnessed since her read point, at most N of them, and fewer when N of
them do not fit the Brain round model. N is a new setting, "Turns a brain round reads in full", default 50
(decision 15): fifty turns are twenty-five of the operator's messages and twenty-five replies. The bound also
covers a model whose context length the catalog does not know, as the history windows do for replies.

**A character's first round writes no summaries** (decision 16). A character who has no read point yet gets the
newest N turns in full and nothing else; everything older is left to the book, which already holds its facts. On
the imported Hero Gone campaign the first round is therefore one request per main character. The same holds for a
character whose first round comes late in a campaign played in Worlds.

**From her second round on, older turns are summarised, not dropped** (decision 15). Every turn she witnessed
since her read point that is not read in full is an older turn. Older turns reach her round as short summaries,
written per character and only from what she witnessed:

- **Stretches:** the older turns that no stored summary of hers covers yet are cut into stretches, oldest first,
  at most N turns each, never across a stored summary. A stretch is also never more than fits the Scribe model;
  what does not fit starts the next stretch. A single turn too long for the Scribe model fails her round with a
  message naming it ("Turn 812 is too long for the Scribe model to summarise."), as the Scribe's own update does.
- **Writing:** one request per stretch goes to the Scribe model (`settings.models.scribe`, spend stage `scribe`).
  It gets only the boxes she witnessed in those turns, the selection `<witnessed>` uses, and writes what happened
  in at most five lines of one sentence each. Five lines for fifty turns is the "SHORT" of decision 15; the number
  is tuned in play. (Amended 2026-12-19: five lines is asked for in the prompt only; the reader no longer cuts at
  five lines, see `2026-12-17-brain-summary-uncapped-parser-design.md`.)
- **Keeping:** each summary is stored with its character and its first and last turn, and its boundaries are not
  moved by later play or by a change in Settings. A turn is covered by at most one stored summary of hers. A
  round that was stopped therefore picks up where it left off.
- **Use:** her round request carries every stored summary of hers that lies between her read point and the turns
  read in full, oldest first. She never gets a summary of a turn she did not witness, and no one else's summary.
- **A changed turn rewrites its summary** (decision 16). When a turn she witnessed is edited, deleted or
  regenerated, her summary that covers it is marked out of date. Her next round first writes every out-of-date
  summary of hers again, from the boxes she witnessed in its stretch as they then are, one request each; a
  summary with no turn left is deleted. A summary rewritten this way is given to that round even when it lies
  behind her read point, introduced as revised, so the change reaches her. If that round fails for her, the
  rewritten summary stays undelivered and later rounds send it as revised until one of her rounds finishes after
  the rewrite (operator, 2026-12-01). When a stored summary's turns no longer fit the Scribe model,
  her round fails with "{name}'s summary of turns {first} to {last} no longer fits the Scribe model: it needs about
  {n} tokens, {m} are available ({model}, context {c})." (operator, 2026-12-01).
- **Cost and time:** in play with a round at least every N turns, and no edits of summarised turns, this step
  never runs. Otherwise it is one cheap request per stretch of N older turns and one per rewritten summary, one
  after another, before her round request; the Brain tab shows the progress, and a stopped round keeps the
  summaries it paid for.

Summary request (draft wording):

```
You are a scribe. Write what happened in these turns as {name} witnessed them, in at most five lines of one
sentence each: what was done, said, decided, promised or changed between people. Past tense, facts only, no
interpretation, nothing that is not in the turns.
Answer only with: <summary>one line per sentence</summary>

<turns>...the boxes {name} witnessed in this stretch, oldest first, "Speaker: text"...</turns>
```

Reading it (amended 2026-12-19, see `2026-12-17-brain-summary-uncapped-parser-design.md`): the body of `<summary>`,
or the whole text when the tag is missing; a body with line breaks is read line by line, a body without any is split
into sentences with `Intl.Segmenter`; empty lines dropped; no cap on the number of lines and none on their length;
each line passes the entry text hygiene check (well-formed, visible, no control characters, no `<` or `>`) or is
dropped. No line
left: that character's round fails with "{name}'s older turns could not be summarised." Her read point stays, and
the summaries already stored for earlier stretches are kept.

### How it runs

`POST /api/campaigns/:id/brain/rounds` with `{characterIds?}` (left out: every covered character). The answer is
an event stream, built like the turn route's (`SseStream`), with these events: `round_started` (the characters
this round will run with their new-turn counts), `character_started`, `summary_done` (how many of her summaries
are written or rewritten so far), `character_done` (proposal count, turns read in full, turns summarised, turns
left out, tags dropped, truncated), `character_failed` (message), `done` (pending total), and `error` as today.

Refused before the stream opens, as plain JSON:

- unknown campaign, or a listed id that is not a character of it: 404;
- a listed character who is archived, recurring or the player: 409, "{name} is not a main character in play.";
- a listed character with proposals waiting: 409, the message above;
- a listed character with nothing new: 409, "Nothing new for Lize since her last round.";
- nobody covered: 409, "Nothing new for any main character since the last round.";
- a blank Brain round model: 409, "Brain round model is not configured.";
- a Brain round model no provider serves: 409, with the availability message for that slot;
- when a character this round will run is past her first round (she has a read point): a blank Scribe model, 409,
  "Scribe model is not configured."; a Scribe model no provider serves, 409, with the availability message for that
  slot. Any such round may need summaries (more than N new turns, an out-of-date summary, or a Brain round model
  too small for N of her turns), so the Scribe model is required for all of them (operator, 2026-11-30);
- a round already running for the campaign: 409, "A brain round is already running for this campaign."

The route is added to the router's `isLlmRoute` list, so it sits in the `Llm` rate bucket.

- **The operator keeps playing.** The round holds the shared campaign lock (`#withCampaignLock` with
  `exclusive: false`, as the Muse does): it counts as a running model operation, so the campaign cannot be deleted
  under it, and it does not block turns. It writes only its own tables.
- **It lives as long as its request.** Worlds has no background jobs and this design adds none. Stop, a closed or
  reloaded page, or the app stopping aborts the round: the character in flight and every character still queued
  are marked interrupted, characters already finished keep their proposals and read points, summaries already
  stored stay, and the round is marked interrupted. The round's end is always recorded (a `finally`), whatever
  stopped it. A later timer would call the same route and hold the request open.
- **Steps:** (1) in one transaction, create the round and one row per character with `from_seq` (her read point)
  and `to_seq` (the campaign's newest turn now); the story is read once as it stands at this moment: the book
  (`scribeService.loadState`) and the turns up to `to_seq`. (2) For each character in name order, one after
  another: choose the turns to read in full; write again her out-of-date summaries, then write the summaries her
  older turns still need (none in her first round), one request after another, storing each as it arrives; then
  build the round request, call
  `client.complete` with `maxTokens` set to the reply reserve, read the answer, and in one transaction store her
  proposals, mark her row done and move her read point to `to_seq`. A failure (model error, a summary with no
  usable line, nothing usable in the round's answer) marks her row failed with the message and leaves her read
  point alone; the round goes on with the next character.
- **A character who changed while the round ran:** before anything of hers is stored (each summary, and her
  result) the store checks that she still exists and is still a non-archived, non-player main character. If not,
  what arrived is discarded, her row (when it still exists) is marked failed with "{name} is no longer a main
  character in play.", and the round goes on.
- **A turn that changed while the round ran:** see "Changed turns".
- **Restart:** after the sync pull at app start (in `WorldsServer.create`, never in the store's constructor, which
  the sync also uses to open files), rounds and character rows still marked running or queued by an earlier process
  are marked interrupted ("The app stopped during this round.").

### The request

Model: the new Brain round slot. Budget: `contextLength(model) - replyReserve`, estimated as every other call
(`RequestBudget`).

System message (draft wording; the sections, tags and rules are the design):

```
You keep the inner life of {name}, a character in an ongoing adult fiction roleplay. You write no story text.
From what {name} lived through, you update what {name} has come to feel, believe and want.

<campaign>
Premise: {campaign premise}
Style: {campaign style notes}
</campaign>

<identity>
...the identity block of the reply request, from the card core...
</identity>

<author_intent>
{each Direction entry on its own line}
</author_intent>

<lorebook>
[e1] Status: ...
[e2] Relationship with Frost: ...
[e3] Like: ...
</lorebook>

<rules>
Work only from <story_state>, <earlier> and <witnessed>. Never invent an event.
<author_intent> is the author's plan for {name}. Move toward it only as far as the witnessed events carry, and
never propose anything it rules out. {name} does not know it: never copy or restate it in anything you write.
Change in small steps from where {name} stands in <lorebook>. A feeling deepens, cools or shifts by one step; it
never reverses unless the witnessed events plainly force it.
Propose only what changed. Most rounds change a few entries. No change is a valid answer.
Never restate <identity>. Never propose a change to name, appearance or way of speaking.
One entry is one short line of at most 500 characters, written as {name} sees it.
{name} may be wrong: a belief is what {name} thinks, not what is true.
Answer only with these tags, attribute values in double quotes:
<add kind="status|relationship|want|belief|like|dislike|sexual_preference|trait|habit|ability|other" about="{person, for a relationship}">text</add>
<replace id="e2">new text</replace>
<retire id="e3"/>
<none/>
</rules>
```

User message:

```
<story_state>...what {name} knows now about the people she was with...</story_state>
<earlier>...the summaries of her older turns since her last round, oldest first...</earlier>
<witnessed>...the newest turns {name} witnessed since her last round, oldest first, "Speaker: text"...</witnessed>
```

- `[e1]`, `[e2]` are short names made for this one request for her current entries (never Direction entries). The
  model never sees a database id.
- The tag for the operator's intent is `<author_intent>`, not `<direction>`: reply requests already carry a
  `<direction>` tag with a different meaning.
- **Choosing the turns read in full** (before any summary is written): the newest N turns she witnessed in
  (`from_seq`, `to_seq`]; if they do not all fit beside the mandatory system message, the oldest of them are taken
  out until the rest fit. Whole turns only. Everything she witnessed in the window before the chosen turns is an
  older turn (see "How much a round reads").
  - If not even her newest turn fits beside the mandatory system message, no request is sent: her row fails with
    "{name}'s newest turn does not fit the Brain round model: turn {seq} needs about {n} tokens, {m} are left beside
    her card and rules ({model}, context {c})." and her read point stays. The numbers are there so the operator can
    find out why the model is unusable; the mandatory-prompt failure carries the same numbers (operator,
    2026-11-30).
  - A stored summary of hers that reaches into the chosen turns (a round stopped, then N raised) is kept whole:
    the turns read in full start after it, and it is sent in `<earlier>`. Nothing is left out, read twice or paid
    for twice (operator, 2026-11-30).
- **Assembly order, stopping at the budget:**
  1. The system message is mandatory (the existing error applies if it alone does not fit, and fails her row).
  2. `<earlier>`: her stored summaries between her read point and the chosen turns, and the summaries rewritten
     in this round that lie behind her read point (each of those under a line "Revised, turns {first} to
     {last}:"), added whole, newest first, while they fit.
  3. `<witnessed>`: the chosen turns, newest first, while they fit. The first and last turn sent are her request's
     read range.
  4. `<story_state>` from `StorySlice` with what is left, with her as a non-omniscient viewer, so only what
     `ScribeKnowledge.knows` lets her know.
- Turns that reach the round neither in full nor through a summary (the older turns of a first round, or turns
  squeezed out in steps 2 and 3 on a model too small for N of hers) are counted and shown ("Read 50 turns in full
  and 114 through summaries; 0 left out."; in a first round, "Read 50 turns in full; 1,334 older left to the
  book."). They are not read by a later round.
- A round for a character with no new turns, covered only because a summary of hers was rewritten, has no
  `<witnessed>` and no read range, and leaves her read point where it is.
- A rule line joins the system message when `<earlier>` holds a revised summary (draft wording): "A summary marked
  Revised replaces what {name} was told before about those turns. Reconsider what rests on it."
- **The round's `<story_state>` is about people, not about a scene.** It has no scene header (no location,
  present, remote or situation line). It holds her own facts, the state as she knows it of the people it covers,
  her book relations with them, the open threads she can see that touch them, and the facts about anything named
  in `<witnessed>` and `<earlier>`. The people it covers are the cast members who speak in or witnessed the turns
  sent in full, plus the people her current Relationship entries are about. `StorySlice` builds its relations from
  the scene's participants today (`StorySlice.mjs:717-789`), so it needs a way to be given people in place of a
  scene; that change is part of this design.
- The saved thoughts are not read.
- An empty `<author_intent>`, `<lorebook>`, `<identity>` or `<earlier>` is left out with its tag; the rule lines
  that name a missing block are left out or shortened with it.

### Empty card

When the character's card core is entirely empty (all 21 text fields blank, no speech examples) and no earlier
request of hers has finished a draft, her request also asks for one. The rule line about name, appearance and way
of speaking is then replaced by "Never propose a change to name or appearance.", and these lines join the rules:

```
{name}'s card is empty. Also draft it from <story_state>, <earlier> and <witnessed>:
<field name="personalitySummary|traits|habits|behavior|likes|dislikes|sexualityOrientation|sexualityKinks|sexualityLikes|sexualityDislikes|speakingStyle|speakingQuirks|scenario">text</field>
```

- A draft is asked for once per character. If the operator drops it, the card stays empty until they write it.
- Appearance fields are not drafted (requests read appearance from the book, and a card appearance value is filed
  into the book as a decided fact). The character note and the speech examples are not drafted.
- A drafted field is a proposal like any other: it fills the card field only when the operator accepts it and the
  field is still blank. It has no length cap of its own (the card has none today); the whole answer is capped by
  the reply reserve.
- A main character with an empty card who has never witnessed a turn is not covered; there is nothing to draft
  from.

### Reading the answer

Every tag is read on its own with `TagReader`; a tag that fails its checks is dropped, the rest are kept. The
number of dropped tags is stored on her row and shown ("2 suggestions could not be used.").

- `<add>`: the kind is one of the eleven a round may write (never `direction`); the text passes the entry checks;
  a relationship needs `about`, other kinds ignore it. An add that repeats a current entry of the same kind (same
  text, ignoring case and outer spaces) is dropped. An added relationship for a person who already has a current
  one, or an added status when one is current, becomes a change of that entry. Of two adds for the same empty
  slot (two statuses, two relationships with one person) the first is kept.
- `<replace id>`: the id is one of this request's; the new text passes the checks and differs from the current
  text.
- `<retire id>`: the id is one of this request's.
- One proposal per target entry. `TagReader` gives no order across different tags, so precedence decides: a retire
  wins over a replace, which wins over an add that became a change; among several of the same tag the first wins.
- `<field name>`: read only in an empty-card request; the name is in the list; one per field, the first wins.
- No kept proposal and no `<none/>`: the character fails with "{name}'s round returned nothing usable." and her
  read point stays.
- `<none/>` with no kept proposal: done, no proposals, read point moves.
- A truncated answer (`truncated` from `client.complete`): what was read is kept, the row is done and marked
  truncated ("The answer was cut off."), and the read point moves.

### Proposals and review

A proposal is one of: a new entry, a change of an entry (the new text next to the current one), retiring an
entry, or a card field (empty-card draft). It stays `pending` until the operator decides.

- **Accept** applies it in one transaction: a new entry becomes current, written by "Brain"; a change makes the
  target `replaced` and the new version current; a retire closes the target; a field fills the card field. The
  operator may edit the text first (single line for an entry); the kind, the person and the target cannot be
  changed.
- **Drop** marks it dropped. Nothing else changes.
- **Accept all** sits on one character's group and applies the proposals the page names: her rows that are on
  screen and still fit, in the order they were made (`created_at`, then id). One that no longer fits, or was
  decided meanwhile, is skipped; the answer reports how many were accepted and how many skipped. There is no
  accept all across characters (operator, 2026-12-02): a wrong click then costs one character's proposals and
  not the whole cast's. Naming the rows came out of the builder check and was approved by the operator
  (2026-12-02): the server used to apply every pending proposal of hers, also ones not on screen (a second page,
  or rows that arrived while a change was held back), which is the wrong-row accept the hold exists to prevent.
- **A proposal that no longer fits** (its target was edited or removed since, its slot was taken, the card field
  was filled) is refused with 409 and stays pending for the operator to drop. The list itself says so (operator,
  2026-12-02): every row of the pending list carries the refusal it would get, worked out when the list is read
  by the same check Accept uses, so the two cannot disagree. Such a row shows the message and offers Drop only.
  The messages:
  - the target was edited, retired or removed: "This entry changed since the round ran.";
  - an add whose slot is taken: "{name} already has a status entry." or "{name} already has a relationship entry
    for {person}." (the entry routes' text without its "Edit that one.");
  - a card field filled since: "This field has been filled in since the round ran."

  A row fits again when what blocked it is undone (the entry in its slot is removed, a retired target is
  restored, the field is emptied); the next read of the list no longer carries the message.
- A proposal already decided (a double click, a second browser tab) is refused with 409, "This proposal has
  already been decided."
- Review changes follow the entry routes: refused with 409 while a turn is running, so a turn never runs on a
  lorebook that changes under it. The refusal reads "Something else is running for this campaign. Try again when
  it has finished." (operator, 2026-12-02). It is the one text of every route that needs an idle campaign and
  replaces the earlier text, which named the campaign's id.
- Accepted and dropped proposals are kept as the round's record and are no longer listed. Neither can be undone
  (see "Known limits").

Routes: `GET /api/campaigns/:id/brain` (the counts: covered characters, pending proposals, needs-review entries;
whether a round is running; whether the model slot is set; one summary of the last round: when, how many
characters, proposals, and its cost when OpenRouter reported one); `GET .../brain/characters?limit=&after=` (the
main characters in play, each with her new-turn count, whether this would be her first round, how many summaries
she has stored ahead of her read point and how many of hers are out of date, whether her card will be drafted,
why she is not covered when she is not, and her line from the last or the running round: state, message, proposals, turns read, summarised and left out, tags dropped, truncated); `GET
.../brain/characters/:cid/summaries?limit=&after=` (her stored summaries, newest first); `GET
.../brain/proposals?limit=&after=` (pending, with what each row shows, its refusal included); `POST
.../brain/proposals/:pid/accept` `{text?}`; `POST .../brain/proposals/:pid/drop`; `POST
.../brain/proposals/accept-all` `{proposalIds}` (a non-empty list of distinct ids, 400 otherwise; an id that is
unknown or no longer pending counts as skipped); `GET
.../brain/review?limit=&after=` (entries marked needs-review, current and retired). No route loads turn texts to
count turns; a count that would need them (how many of the newest N fit, where a stretch is split) is shown before
a round as an estimate from turn counts alone and replaced by the real number as the round reports it.

### Changed turns

Edit, delete and regenerate already withdraw the changed turn from the Scribe's book
(`TurnEngine.mjs:272,312,385`). In the same transaction each now also reports to the store every turn it changes
or removes (an edit: that turn; a delete: both turns of the pair; a regenerate: the reply), each with the
witnesses it had before the change. The report is its own step and does not sit inside `#withdrawFromSavedBook`,
which returns early when there is no book. Below, "she witnessed it" means she is among those witnesses, and `S`
is the lowest reported turn.

- **A round that is still open:** every character of it who is queued or running, has a reported turn inside her
  window (`from_seq`, `to_seq`] or inside any stored summary of hers, and witnessed it, fails: "A turn changed
  while {name}'s round was running. Run it again." (the summary case: operator, 2026-12-01). Nothing more of hers
  is stored from that round; a summary or an answer that arrives afterwards is discarded, and a paid request that
  was in flight still counts in the round cost. Her read point stays.
- **An edit that leaves the text unchanged reports nothing** (operator, 2026-12-01).
- **Finished requests:** every finished request whose read range contains a reported turn she witnessed is marked.
  Entries it made current, and entries it retired, get `needs_review`. Pending proposals from it show "Based on a
  turn that has since changed."
- **Delete and regenerate also remove the turn**, and its number is used again by the next turn. So in addition:
  the read point of every character above `S - 1` moves back to `S - 1`, and every read range that reaches `S` is
  cut to end at `S - 1`. The next round reads the new turn, and a later edit of the new turn does not mark the old
  requests again.
- **An edit does not move read points.** The edited turn is not read again; the operator decides about the marked
  entries. (An edit can hit any old turn; re-reading everything after it would cost a full request per character.)
- **Summaries** (decision 16): only turns sent in full count for the marking above; a change to a turn that
  reached a round through a summary marks no entry. Instead, her stored summary that covers a reported turn she
  witnessed is marked out of date, whether it lies ahead of or behind her read point, and her next round writes
  it again and is given the revised text (see "How much a round reads"). When the turn was removed, a summary
  that reaches `S` is also cut to end at `S - 1`, and one that starts at `S` or later is deleted, so a turn
  number used again never falls inside an old summary.
- Accepting a proposal that shows the note does not mark the new entry: the operator has just decided it.
- Nothing is removed. A marked entry stays as it is, a current one in use in her replies and for the Director,
  until the operator decides: Keep or Remove for a current entry, Keep or Restore for one the round retired.
- A card field filled from a draft is the operator's from then on and is never marked. Corrections to the book
  (Tell Scribe, a ruling on a finding) mark nothing.
- A change to a turn newer than every request's window, the usual case, touches nothing.

### Storage

Also in `schema.sql`, all new tables:

- `brain_rounds`: `id`, `campaign_id` (CASCADE), `state` (`running`, `done`, `interrupted`), `model`, `to_seq`,
  `started_at`, `finished_at`.
- `brain_round_characters`: `id`, `round_id` (CASCADE), `character_id` (CASCADE), `state` (`queued`, `running`,
  `done`, `failed`, `interrupted`), `from_seq`, `to_seq`, `read_from_seq`, `read_to_seq`, `read_turns`,
  `summarised_turns`, `skipped_turns`, `dropped_tags`, `truncated` (0/1), `stale` (0/1), `draft` (0/1), `message`,
  `spend_id` (spend_log, SET NULL), `started_at`, `finished_at`.
- `brain_proposals`: `id`, `campaign_id` (CASCADE), `round_character_id` (CASCADE), `character_id` (CASCADE),
  `action` (`add`, `replace`, `retire`, `field`), `entry_id` (card_entries, CASCADE; the target of a change or a
  retire), `kind`, `about_name`, `field`, `text`, `state` (`pending`, `accepted`, `dropped`), `created_at`,
  `decided_at`.
- `brain_reads`: `character_id` (primary key, CASCADE), `campaign_id`, `read_seq`.
- `brain_summaries`: `id`, `campaign_id` (CASCADE), `character_id` (CASCADE), `from_seq`, `to_seq` (the first and
  last turn of the stretch), `turn_count`, `text` (the kept lines), `stale` (0/1, out of date), `round_character_id`
  (the round request that last wrote it, SET NULL), `spend_id` (spend_log, SET NULL), `created_at`, `updated_at`.
  Unique on (`character_id`, `from_seq`).

A round is `done` when its loop finished, also when some characters failed; their rows carry the failures.

The summaries are kept in these tables and not in the Scribe's book: the book's log decides who knows what and a
round does not write to it. They are the per-character extension of the campaign's record that decision 15 asks
for, and the operator reads them in the Brain tab.

**Spend:** a round request is recorded under the existing stage `mind`, whose label is already "Brain"; a summary
request under the existing stage `scribe`. A new stage value would mean rebuilding `spend_log` in the operator's
live database (the stage column has a CHECK). The cost of a round is the sum of the spend rows its round requests
point to and of the summaries written during it; a summary written by a stopped round counts for that round. A
character who fails after a paid request that stored nothing (an unusable round answer or summary answer) keeps
that request's spend on her row, so it counts too (operator, 2026-11-30).

### Settings

- **A sixth model slot,** `brainRound`, label "Brain round model". It has to be added in every place the slot list
  is written out: `SqliteStore.getSettings` and `updateSettings` (`allowedModelSlots`, and the JSDoc shapes),
  `Router.#ModelSlots`, `ModelAvailabilityService.#Slots`, `ModelCatalog.#DefaultSlots` together with
  `src/openrouter/recommended-models.json` (the catalog refuses to load when a default slot has no value there),
  `WorldsServer.seedDefaultModelsIfEmpty`, and in the drawer `#ModelSlots`, the first draft object
  (`InspectorDrawer.mjs:204`) and `setSettings` (`:487-494`). Default in the recommended file: the same model as
  the Director's default.
- **Availability:** the round route checks the Brain round slot, and the Scribe slot when it will write
  summaries; it checks no other slot. The other model routes (turn, regenerate, Scribe update, Tell, Muse) do not
  check the Brain round slot, so a Brain round model that no provider serves stops rounds and never stops play.
- **An existing database** gets a blank slot: turns work as before, and a round refuses to start until the
  operator saves a model. Settings shows the recommended default prefilled, as it does for any blank slot; it
  counts only once saved. There is no fallback to another slot. A character's own model override stays for her
  replies only.
- **A new number,** `brainRoundTurns`, label "Turns a brain round reads in full" (see "How much a round reads"):
  a whole number of at least 10, default 50, no upper limit of its own (the model's size bounds it). Basis for 10:
  a five-line summary of fewer turns is no shorter than the turns. It is also the most turns one summary covers.
  It goes where the other numbers go: the `getSettings` defaults, the `updateSettings` allowed keys and checks,
  the settings route's allowed keys (`Router.mjs:344-358`), and the drawer's draft, `setSettings` and Settings
  form.

### Brain tab

A drawer tab, "Brain", between Findings and Settings, on ensemble campaigns (a solo campaign has no Brain tab and
the brain routes refuse it). The tab shows a count pill (pending plus needs-review) when it is above zero, as the
Findings tab does.

```
Brain

Round
  Lize      3 proposals waiting
  Collette  164 new turns: about 50 in full,
            about 114 older in 3 summaries             [Run]
  Viola       8 new turns, card will be drafted        [Run]
  Showing 3 of 3
                                              [Run all (2)]
  Last round: 28 Nov 21:14, 1 character, 3 proposals, $0.01

Waiting for your approval (3)
  Lize                                         [Accept all]
    New: Like
      Learned to love green pepper.
                                    [Edit] [Drop] [Accept]
    Change: Relationship with Frost
      was: In love, thrilled by the secret.
      now: In love; the secrecy is starting to wear on her.
      This entry changed since the round ran.
                                                    [Drop]
    Retire: Want
      Tell her mother herself before Viola does.
                                           [Drop] [Accept]
  Showing 3 of 3

Needs review (1)
  Viola, Belief: Lize is hiding something from her.
    Based on a turn that has since changed.
                                          [Remove] [Keep]
  Showing 1 of 1
```

While a round runs the Round block shows one line per character ("waiting", "summarising, 2 written",
"thinking...", "done, 4 proposals", "failed: ...") and a Stop button in place of the Run buttons. Stop reads
"Stopping..." until the stream has ended; Run returns only then. A failed character can be run again once the
round has ended.

While Brain is the drawer's selected tab (the drawer open or closed), the tab reloads its counts and character list
after every turn played, edited, deleted or regenerated. When Stop turns into "Stopping..." or goes away at the end
of a round, keyboard focus moves to the drawer's Brain tab button. Such a reload, or the one when the tab is opened,
keeps an open "Summaries (N)" list open and reloads its first page (operator, 2026-12-01). The two review lists
follow their own rule, under "The two review lists" below.

- A blank model slot shows "Brain round model is not configured. Set it in Settings." and disables Run.
- A character who is not covered shows why ("nothing new", "3 proposals waiting") and has no Run button; Run all
  counts only the covered ones.
- The new-turn count is exact. "In full" and the number of summaries are estimates before a round (they depend on
  how long the turns are) and say "about"; the finished line gives the real numbers.
- A character who has not had a round yet shows what her first round will do ("1,384 new turns: about 50 in full,
  older ones left to the book").
- A character whose summaries are already stored past her read point (a round failed or was stopped after writing
  them) counts them in and names them: "164 new turns: about 50 in full, about 114 older in 3 summaries, 2 already
  written" (operator, 2026-12-01).
- A character covered because a summary of hers is out of date shows it ("1 summary to rewrite").
- A character with stored summaries has a "Summaries (3)" toggle on her line that lists them, newest first, each
  with its turn range and an "Out of date" pill when it is.
- A needs-review row offers Keep and Remove for a current entry, Keep and Restore for an entry the round retired.
- Accept is the rightmost action, Drop left of it; every action shows a busy state at once; the row leaves the
  list and the counts change where the operator is looking.
- Every load shows a loading state at once: the tab's first load, each list, each Load more.
- Every list shows 25 with "Showing X of Y" and Load more: the characters, a character's summaries, the
  proposals, the entries to review.
- The drawer redraws itself whole, so text being edited is kept in the tab's state and redraws go through
  `#renderKeepingFocus`; every control has a stable id.
- A round keeps running when the operator changes tab, closes the drawer or switches campaign. The page keeps
  the round's progress from its events whichever campaign is on screen, shows it only for the campaign it belongs
  to, and shows it again when the operator comes back; once the round has ended the tab reads the server's rows.
  As in the Cast and Memory tabs, a list answer for a campaign the operator has left is dropped.

#### The two review lists (operator, 2026-12-02)

"Waiting for your approval" and "Needs review" are shown in every state of the tab: while a round runs, while the
Round block loads and when it shows an error.

What a row offers:

- A proposal row: Edit (not on a retire), Drop, Accept, in that order. Edit opens the text in place (a single-line
  input for an entry, a textarea for a card field; the text is required and marked so) and then reads Cancel,
  which closes the box and puts the round's text back. Accept sends the text in the box. Several boxes may be
  open at once. Typed text is kept per proposal across redraws, refreshes, Show and a change of drawer tab; a
  campaign switch or a page reload loses it.
- A row that no longer fits (see "Proposals and review") shows its message and Drop alone.
- Accept all sits on each character's group, when the group has a row that fits, and there is none above the
  groups. It sends her rows that are on screen and fit, and nothing else. It applies the round's stored texts, so
  while an edit box is open in her group it is disabled and a line beside it says "Finish or cancel the open edit
  first."; while one of her rows is busy it is disabled without a line. Its answer shows under the list's heading
  as "N accepted, M could not be applied." until the operator's next action there, and the whole tab is read
  again at once.
- A needs-review row: Remove then Keep for a current entry, Restore then Keep for a retired one.
- A list with nothing in it keeps its heading with a zero and one line: "Nothing waits for your approval.",
  "Nothing needs review."
- "Showing X of Y" counts the rows on screen against the live count of the heading.

After a click:

- The button shows its busy state at once. When its request has succeeded the row leaves the list and the
  heading's count, the tab pill and the notice drop by one, with no reload of the list. A refusal shows its
  message on the row and keeps the row and any typed text. An answer that arrives after the operator has left
  the campaign changes nothing on screen.
- Accepting a change or a retire whose target is a row of the needs-review list takes that row off too, and that
  count drops by one as well: the accept has settled it.
- When the last row on screen leaves and the list has more, the next page is read at once, with its loading
  line. The empty line shows only when nothing is left.
- Focus moves to the main button of the next row (Accept, Keep, or Drop on a row that no longer fits), to the
  previous row's when the row was the last one, and to the list's heading when no row is left on screen. A row
  whose main button is disabled is passed over. Focus moves only if it is still on the row that left, or
  nowhere: an operator who has started typing in another box keeps typing there.

How the lists stay current:

- The heading counts are the campaign's live counts (pending, needs-review), the numbers the pill and the notice
  show. They are kept apart from the Round block's state, so they stay on screen while a round runs and while
  that block loads. A campaign switch clears them, and the notice, until the new campaign's counts arrive.
- Opening the Brain tab reads the counts, the character list and the first page of both lists, and shows them.
- Everything else that can change the lists asks for one refresh, and requests within 500 ms of each other become
  one: a turn played, edited, deleted or regenerated; a round's `character_done`, its `done` and its end; the
  operator's own Accept, Drop, Keep, Remove and Restore; an entry change in the card window; a character saved or
  deleted; the campaign saved (a save of either kind can change who the player is, which drops what waits for
  her). While Brain is the drawer's selected tab the refresh reads the counts, the character list and as many
  rows of each list as are on screen (at least one page when the whole list is on screen), in requests of at most
  50. While another tab is selected it reads the counts alone.
- A refresh never empties a list. While it runs, the list's heading shows "Refreshing...", which goes when the
  refresh has been applied, has failed or has been overtaken by a newer one.
- The same holds for the Round block on a refresh: its character lines are replaced where they stand, the refresh
  reads as many of them as are on screen, and an open "Summaries (N)" list keeps its rows while its first page is
  read again. At the end of a round the block still shows its loading line until the server's rows arrive, as
  built.
- A refresh that was asked for before one of the operator's own actions succeeded is thrown away, and the action
  asks for a new one. So a refresh never brings back a row the operator has just decided.
- What the refresh brings for a row that is on screen replaces that row where it stands (a refusal message, the
  changed-turn note, a text). Nothing moves.
- If the refreshed list does not have the same rows in the same order as the screen, it is held back. In place of
  the "Showing X of Y" line the list shows "List changed" with a Show button. Show puts the refreshed list on
  screen and moves focus to the list's heading.
- A held change ends by itself when the screen comes to match it (a later refresh that equals the screen, or the
  operator deciding the one row that differed). A row the operator decides leaves the held list too.
- A held change is also shown when the tab is opened again and after Accept all. Load more adds its page to the
  list on screen, drops a held change and asks for a refresh.
- Until a held change is shown, a row decided elsewhere stays on screen. A click on such a proposal gets the
  already-decided refusal on the row. A needs-review row has no such refusal: Keep on an entry already kept does
  nothing more, and Remove or Restore acts on the entry as the card window would, or is refused when the entry is
  no longer in that state.
- A failed refresh shows the tab's error line when Brain is the selected tab, and a warning in the global banner
  otherwise. The tab's error line stays until the operator's next click in the tab or a campaign switch; a load
  or refresh that succeeds does not clear it.
- No timer and no pointer position decides any of this. Reading a proposal is not interacting, a list that moved
  under a click could accept or drop the wrong row, and neither can be undone here.

### The notice

A new banner row in `index.html`, beside the two existing banner rows above the workspace. For the tab pictured
above:

```
[ Brain: 4 entries wait for your approval                 Review ]
```

- The count is pending proposals plus needs-review entries of the active campaign. Shown above zero, hidden at
  zero; `role="status"`, `aria-live="polite"`.
- Review opens the drawer on the Brain tab and moves keyboard focus to the Brain tab button.
- Recounted on campaign load, on a round's `character_done` and `done`, after any entry or proposal action in the
  Brain tab or the card window, after a character is saved or deleted or the campaign is saved (operator,
  2026-12-02: making a character the player drops what waits for her), and after every edit, delete and
  regenerate of a turn. Apart from the campaign load, these are the refresh described under "The two review
  lists".
- On a solo campaign the notice is hidden and no request is sent (operator, 2026-12-02).
- It is its own region: the global status banner holds text only and any later message overwrites it, and the
  chat container redraws itself, so the notice cannot live in either.
- The count on the top bar's Inspector button stays the findings count.

## Part 3: the Director

The Director's request gains two blocks, after `OPEN THREADS:` and the glossary block, and before `RECENT TURNS:`:

```
CHARACTER WANTS:
- lize: Tell her mother herself before Viola does.
- collette: Wants Frost to notice her the way he notices Lize.

INTIMATE PREFERENCES:
- collette: Kinks: ... | Likes: ... | Dislikes: ... | {her Sexual preference entries, joined by "; "}
```

- **Who:** non-archived, non-player characters that the scene before this turn lists as present or remote
  (`preState.presentIds`, `preState.remoteIds`), main or recurring.
- **CHARACTER WANTS:** one line per current Want entry.
- **INTIMATE PREFERENCES:** only when the style in force before this turn is explicit (`preState.pinnedStyle`,
  else `preState.style`). One line per character from the card's sexuality kinks, likes and dislikes (blank ones
  left out) and her current Sexual preference entries. On the turn a scene first turns explicit the Director does
  not have them yet; from the next turn it does.
- **Budget:** the roster, premise and open threads are mandatory today; these two blocks are not. After the
  mandatory text and the glossary (fitted first, within its own share, as before), want lines are added whole
  while they fit (present before remote, then roster order, a character's wants newest first), then preference
  lines the same way, then the recent turns as today. The first line that does not fit ends both blocks, so a
  later, shorter line never takes an earlier one's place. So under a tight budget the oldest recent turns give way
  first, and a want or preference line is either sent whole or not at all. A block with no lines is left out.
- **Rules** added after rule 10, all three whenever either block is sent (the third refers to the first two); the
  player-agency rule and the rules after it move down:
  - "CHARACTER WANTS lists what characters in the scene privately want. When it fits the moment, move the scene
    with one of them: direct its owner to act on it, or direct another character in the scene to notice it and
    bring it up or call it out. Do not use one every turn, and not the same one turn after turn."
  - "A want is private. Put it into a <direction> as something a character does, shows or notices. Never state it
    as a fact everyone knows, and never copy a want or a preference into <situation> or <narrator>."
  - "INTIMATE PREFERENCES are for explicit scenes. Use them the same way."
- The operator's example then runs like this: the Director sees Collette's line and emits `<direction to="lize"
  reacting="collette" length="short">Notice how Collette keeps watching Frost; tease her about what she is hoping
  for.</direction>`. Lize's own request gets that beat goal; the app never gives her Collette's lorebook.
- The two rule lines about privacy are instructions to the model, not a guard: the app does not check what the
  Director writes into `<situation>` or `<narrator>`.
- Output tags, parsing, invariants and miss handling do not change. `TurnEngine` loads the entries the two blocks
  need with the campaign snapshot and hands them to `Director.planTurn`.

## Known limits

- **Both PCs need this build.** The database version does not change, so an older build still opens a synced file,
  but a Settings save there blanks the Brain round model, and a turn it deletes or regenerates is not reported to
  the brain tables (a turn played afterwards in its place is then never read by a round).
- **Two browser tabs:** a card window opened before a drafted field was accepted elsewhere writes its old blank
  value back on Save. The card window saves all its fields today; this design does not change that.
- **The Pedant** checks replies against the book only. A reply that voices a wrong belief may be raised as a
  contradiction finding, which the operator can dismiss. Tuning the Pedant is Major Task #2.
- **What the Director does with a want** is steered by its rules only (see Part 3).
- **Review is the guard against a round echoing the author's intent** into an entry or a drafted field; the rule
  forbids it, the app does not detect it.
- **A Brain round model too small for N of her turns** reads fewer in full and summarises the rest; when even the
  summaries crowd the request, some turns are left out and the tab says how many. A smaller N or a larger model
  ends that.
- **A summary can be wrong.** It is a model's short account; the operator can read every one in the Brain tab,
  and nothing a round proposes from it takes effect without review.
- **Accept and Drop cannot be undone.** An accepted entry can be edited or removed by hand, an entry an accept
  retired can be restored, a filled card field can be edited; a dropped proposal is gone unless a later round
  makes it again.
- **A proposal decided in another browser tab or on the other PC** stays on screen until a refresh is shown; a
  click on it is refused as already decided. A needs-review entry decided elsewhere stays too, and a click on it
  acts on the entry as it now is.

## Security and code laws

- Every new route validates its input (allowed keys, enum values, lengths, control characters, ids that belong to
  the campaign and the character) and sits behind the existing host, origin, CSRF and rate checks. The round route
  is in the `Llm` bucket.
- A model's answer is untrusted: only the listed tags are read, kinds and ids are checked against what the request
  offered, entry texts and summary lines are capped, and nothing is applied without the operator's accept.
- Text reaches the page only through `textContent`; the static audit (no `innerHTML`, no inline styles, no raw
  colours, no prose comments, one export per file, the pinned file list of `public/`) applies to every new file
  and has to be updated for it.
- One declaration per file; enums for kinds, authors, states and actions with `label()`; frozen constants for
  every tag name, label and message; tag-only docblocks with `@throws`; no single-letter names; no magic strings,
  in tests too. The round's classes must not reuse the name `CharacterBrain`, which is the reply module.
- Tests use `:memory:` stores or temporary files they remove, and scripted model clients. No agent opens the
  operator's database; the new tables appear when the operator starts the app.

## Tests

New, each trying to break its part.

- **Entries (store, http):** every kind; the text and person checks at their edges (0, 1, 500, 501; 60, 61;
  control characters and line breaks; a person on a non-relationship); the slot rule for status and for
  relationships (same name, linked id, a name entry followed by a linked one for the same person); edit makes a
  version and keeps the chain; unchanged edit is a no-op; retire, restore into a taken slot; history order and
  paging; add, edit and restore refused for the player while read, retire and keep work; a character made the
  player through the character route and through the campaign route drops her pending proposals and marks;
  another character's entry id is unknown; a change refused while a turn runs; cascade on character and campaign
  delete; the change sequence moves on every write.
- **Reply request (engine):** the `<lorebook>` lines and their order; its place with and without `<identity>`;
  the text of a Direction, replaced, retired or pending entry never appears (the test looks for the entry text,
  not for a tag name); no entries means no section; the section is counted as mandatory; a card that cannot fit
  drops her box with a warning and the turn completes; another character's entries never appear in a request; the
  Narrator's request has none.
- **Summaries (engine, store):** older turns are everything before the turns read in full; stretches cover only
  turns no stored summary covers, oldest first, at most N, never across a stored one; a stretch that does not fit
  the Scribe model is split and a single turn that does not fit fails her with its number; a summary is built only
  from the boxes she witnessed and never holds another character's; more than five lines and an over-long line
  (both kept since the 2026-12-19 amendment), a one-paragraph answer split into sentences, an empty answer, a
  missing tag; after a stopped round nothing stored is written again, also when more turns were
  played, N was changed or the Scribe model was changed in between; no turn is ever covered by two of her
  summaries; a failed summary fails her alone and keeps the stored ones; a first round writes none however many
  turns she has, and her second round summarises only turns after her read point; an out-of-date summary is
  written again with its boundaries kept, deleted when no turn of hers is left in it, and given to that round as
  revised when it lies behind her read point; a character with no new turns and an out-of-date summary is covered
  and keeps her read point; `<earlier>` holds only her own summaries, oldest first, and is absent without them; a
  character deleted while her summaries are being written.
- **Round (engine, store):** who is covered (archived, recurring, player, nothing new, proposals waiting, empty
  card never witnessed); `from_seq`, `to_seq` and the read range; the turn limit and the model's size both bound
  the turns read in full, and an unknown context length is still bounded by the limit; the assembly order under a
  small budget; the request holds the author's intent and the short ids and never a database id; only what she
  knows and witnessed is sent; the round's `<story_state>` has no scene header and covers the people of the turns
  sent and of her relationship entries; each tag read alone; an unknown kind, a `direction` kind, a foreign or
  made-up id, an over-long text, a line break, a duplicate, retire against replace for one target, two adds for
  one slot, single-quoted attributes, an unclosed tag; add becoming change for a taken slot; `<none/>`; nothing
  usable; a truncated answer; the dropped count; a failing character does not stop the next; the read point moves
  only on success; an abort marks the round, the character in flight and the queued ones interrupted and keeps
  finished work and stored summaries; a character deleted, archived, made recurring or made the player while the
  round is open; rows left running are marked interrupted at start, after the pull; empty-card fields only in an
  empty-card request, the speaking rule swapped, a draft asked once.
- **Review (store, http):** accept of each action; edited accept; drop; accept all in order with one that no
  longer fits in the middle; each 409, the already-decided one included; a field accept on a card that was filled
  since; refused while a turn runs, with the new text; nothing reaches a reply request before accept. Added
  2026-12-02: the pending list carries each row's refusal (every cause, by name, linked id and alias for a
  relationship slot; a row that fits again; the list's text equals the 409 of accepting that row; reading the
  list writes nothing); accept all applies the named ids only and leaves her other pending rows, counts an
  unknown and a decided id as skipped, and answers 400 to no ids, a repeated id and a non-string; the entry
  routes' taken-slot texts are unchanged.
- **Changed turns (engine):** edit, delete and regenerate of a turn inside, before and after a read range; a
  character who did not witness the turn is untouched; a character who arrived in the reply of a deleted pair is
  marked through the reply; an edit marks and moves no read point; a delete moves read points back and cuts read
  ranges; a turn number reused after a delete is read by the next round and its edit does not mark the old
  request; an edit, a delete and a regenerate while a round is open fail the queued and running characters who
  witnessed the turn, discard what arrives for them afterwards and leave finished characters to the marking rule;
  entries made current and entries retired are marked, operator versions and card fields are not; a retired marked
  entry can be kept or restored; a campaign with no book still reports; a change to a summarised turn marks no
  entry and marks her summary out of date only when she witnessed the turn, ahead of and behind her read point
  alike; a removed turn cuts a summary that reaches it and deletes one that starts at or after it.
- **Round route (http):** every refusal with its status; the event order; a turn runs to the end while a round is
  held open; the campaign cannot be deleted during a round; a second round is refused; a disconnect aborts; an
  unserved Brain round model refuses a round and not a turn; a blank or unserved Scribe model refuses a round only
  when a character it will run needs summaries; an unserved other slot does not refuse a round.
- **Director (engine):** the two blocks, who is in them, the explicit condition from the pin and from the style,
  under a small budget the oldest recent turns go first and a want line is whole or absent, no block when empty,
  the player and absent characters never listed, Direction, beliefs and summaries never sent.
- **Settings:** the sixth slot is read, saved, checked and seeded in every listed place; a blank slot blocks a
  round and not a turn; the turn number at its edges (9, 10, a non-number) in every listed place.
- **Browser (ui):** the Lorebook section (load, failure and retry, add with the person field only for a
  relationship, single-line text, edit, remove, restore, history, paging, hidden for the player, the
  unsaved-character line, the window's Cancel leaves saved entries alone, the refusal while a turn runs); the
  Brain tab (loading states, the character list and its paging, a character with proposals waiting has no Run and
  is not counted by Run all, the estimates marked "about" and replaced by the real numbers, the first-round line,
  the "summary to rewrite" line, the summaries toggle with its paging and its "Out of date" pill, run one, run
  all, progress with the summarising step, failure and retry after the round, stop, the unconfigured line); the
  two review lists (each kind of row with its buttons in order; a row that no longer fits has Drop alone; edit,
  cancel and edited accept; a refusal kept on the row with the typed text; a double click sends one request;
  accept all per character sending only her rows on screen that fit, disabled with its line while an edit is open
  in the group, its report line, no button above the groups; needs-review with keep, remove and restore; an
  accepted change taking its target's needs-review row with it; where focus goes after a row leaves, from a
  middle row, the last row and the only row, past a busy row, and not at all when the operator has moved to
  another box; the next page loading by itself when the last row on screen leaves; both lists and their counts
  present while a round runs and while the Round block loads; a burst of refresh requests becomes one; a refresh
  asked for before an action succeeded is thrown away; a refresh that changes a row in place, one that would add
  rows, one that would remove a row, with the held line and Show; a hold that ends by itself; an answer landing
  after a campaign switch changing nothing; the Round block's lines and an open summaries list kept through a
  refresh; typed text and focus kept through a refresh and through Show; a held change shown on reopening the
  tab; counts, pill, heading and "Showing X of Y" equal after every action); the
  notice (the count equals pending plus needs-review, Review opens the tab, gone at zero, singular at one, hidden
  with no request on a solo campaign, recounted after a card-window action, a character save and delete, and a
  turn change); and for every new request the campaign-switch and late-answer cases the Cast and Memory tabs are
  tested for.

## Approaches

1. **Where a character's entry lives.** On the card, or as private lines on her page in the book. The book would
   give rewind and who-knows for free, but it is a list of facts, a character would get only the lines that fit
   her budget, and the card would stay a second place to keep. The operator chose the card: "each card becomes the
   entry. The book is the trace of the adventure log."
2. **Where entries are stored.** Inside `card_json`, or as their own rows. Own rows: history, paging and review
   state are rows instead of a growing blob, `CharacterCard` (which rejects unknown keys) is untouched, and a card
   save can never overwrite an entry. Approved by the operator.
3. **How a round runs.** A command-line script like the seeder; a job that lives on in the server after its
   request; or a request that stays open and streams progress. The script cannot respect the campaign locks, which
   live in the server's memory. A detached job would be the first of its kind in Worlds and needs its own
   lifetime, lock and shutdown handling. The open request reuses what the turn route already has (stream, abort on
   disconnect, shutdown), and with the shared lock the operator still plays while it runs. Chosen: the open
   request.
4. **When a round's changes take effect.** At once with undo, or after review. The operator chose review first.
5. **How a round's cost is recorded.** New spend stages, or the existing "Brain" and "Scribe" stages with each
   request pointing at its spend row. The second needs no rebuild of the spend table. Chosen: the existing stages.
6. **Whose eyes a summary is written from.** One shared log of everything every N turns (one request for the whole
   campaign, but every character's round would read what she never saw), or one summary per character from what
   she witnessed, written only when her round needs it. The operator chose the second: "option 1, definitely".

## Build order

1. Card lorebook: storage, routes, the card window section, entries in the reply request. After this the operator
   can write entries by hand and play with them.
2. Brain round: storage, summaries, the request and its reading, the route, the settings, the Brain tab, review,
   the notice, changed turns.
3. Director: the two blocks and the rules.

Then the README (what the lorebook and the brain round are, how to run one) and the status of Major Task #1 in
`docs/MAJOR-TASKS-LEDGER.md`.

## Later (not this design)

- A timer that starts rounds (the route is ready for it).
- The saved thoughts as extra input for a character's own round.
- A running record per character: a short summary of every stretch she lived through, also of the turns a round
  read in full, given to later rounds and to her replies as long-term memory.
- A second draft of an empty card on request.
- Mood or trust meters, an off-screen life for absent characters, rumour spreading (items 1C and 1D of the Major
  Tasks ledger).
- Keyword-triggered entries and the world lorebook editor (Major Task #2).
- The Zeta plot importer, the plot builder drafting cards and directions, promoting walk-ons (Major Task #3).
- A campaign-wide direction.
- Rounds for recurring characters.

## Calls I made (operator to check)

Changed from what I said in the brainstorm:

- **A round can also propose to retire an entry** (a want that was met, a belief that proved wrong). I said a
  round "never removes an entry"; without this a fulfilled want stays in every reply for good. A retire waits for
  approval like every proposal and the entry stays in the history.
- **A round stops if its page is closed or reloaded.** I said the operator keeps playing while it runs; that
  holds. What finished is kept, summaries included.
- **No size cap on a lorebook.** I said "under a size cap". All current entries are sent. A very long lorebook
  leaves less room for chat history and book facts in her replies, as a very long card does today; if it cannot
  fit at all, her box is dropped with a warning and the turn goes on.
- **An edited turn marks entries but is not read again.** I said a changed turn marks the entries of a round that
  read it; that holds, narrowed to characters who witnessed the turn and to turns the round was sent in full.
  Only a deleted or regenerated turn is read again by the next round.
- **No "Skip older turns" tick.** I offered one for the import. A first round now writes no summaries at all
  (decision 16), so the tick has no use left.

How I read decision 16:

- "It should be everything": the 50 turns count the operator's messages and the replies alike, 25 of each, and
  both are sent to the round. The number itself stays 50.
- "The book already has info": a character's first round reads the newest N turns in full and leaves everything
  older to the book, with no summaries. This is not tied to the importer: it also holds for a character whose
  first round comes late in a campaign played in Worlds.
- "Editing should modify the summary": a changed turn marks her summary out of date; her next round writes it
  again and is given the revised text, also for a stretch she has already been through. A character with nothing
  new but an out-of-date summary is covered for that reason alone.

Added while Task 1 was reviewed (2026-11-28):

- Entry text and a person's name may not hold `<` or `>`, a line or paragraph separator, or only invisible
  characters; a person must hold a name.
- An edited entry keeps its place in the list (entries have a stored place).
- Editing, removing or restoring a marked entry clears its "needs review" mark; restoring an entry a round
  retired forgets that retirement.
- While a round runs for a campaign that is not on screen, the page keeps its progress from the events.

Added while Task 2 was reviewed (2026-11-28):

- When a turn ends with no box at all, its error names why: "Turn produced zero non-empty boxes." is followed by
  the reason of the Narrator and of every dropped character, in turn order, separated by " | ". Before, a
  character whose request could not fit failed the turn with her reason; dropping only her box must not hide it
  when she was the only one answering. The same now holds for a failed or empty Narrator and for a character whose
  call failed or came back empty, which lost their reasons before this work.

Added in the re-brainstorm of the review lists (2026-12-02). The operator ruled: the list carries each row's
refusal and such a row offers Drop only; the taken-slot text; the refresh rule with the held "Show" line; Accept
all disabled while an edit is open; no accept all across characters; the reworded in-flight refusal; the focus
rule; the notice hidden on a solo campaign. What follows is mine, for the operator to check:

- A row leaves when its own request has succeeded, not before. The operator asked for removals that do not wait
  for a reload of the list; removing a row before the server has answered would bring it back on a refusal, which
  moves rows under the next click.
- When a refresh is held back, what it brings for rows already on screen is still applied in place.
- A refresh reads as many rows of a list as are on screen, and a whole page when the whole list is on screen, 50
  rows a request. That is enough to see a change without reading a long list again.
- A campaign save is a refresh trigger beside a character save: both routes can change who the player is.
- The held line reads "List changed" whatever the change, and takes the place of the "Showing X of Y" line; Show
  moves focus to the list's heading. The ruling's example was "4 new", but how many rows are new cannot be told
  from a list that is only partly on screen.
- A held change ends by itself when the screen comes to match it, and a refresh asked for before one of the
  operator's own actions succeeded is thrown away.
- When the last row on screen leaves and the list has more, the next page loads by itself.
- Accepting a change or a retire also takes its target's row off the needs-review list.
- Accept all names its rows (see "Proposals and review"). Put to the operator as a fork and approved, 2026-12-02.
- No confirmation on Drop or on Accept all. Drop loses a suggestion of the round, not something the operator
  wrote, and an empty card's first round brings thirteen field rows; a dialog on each would be the main cost of
  reviewing. Put to the operator with the approval of 2026-12-02 and left as it is.
- Review moves keyboard focus to the Brain tab button.
- Typed edit text lives in the page: kept across redraws, refreshes, Show and drawer tabs, lost on a campaign
  switch or reload. Several edit boxes may be open. Edit reads Cancel while its box is open.
- The line beside a disabled Accept all reads "Finish or cancel the open edit first."
- An empty list keeps its heading and says "Nothing waits for your approval." or "Nothing needs review.", so
  focus has a place to go after the last row.
- A background refresh shows "Refreshing..." on the list's heading and does not blank the list.
- The 500 ms pause applies to refreshes the app asks for. What the operator asks for (opening the tab, Retry,
  Load more, Show) is read at once.
- On a refresh the Round block's character lines and an open summaries list are replaced where they stand too,
  because refreshes are now frequent; at the end of a round the block loads as built. The hold rule covers the
  two review lists only.
- The turn route's own refusal of a second turn ("A turn operation is already in flight for campaign {id}.",
  `TurnEngine.mjs:481`) is a different text and is left as it is.
- The kind labels and card-field labels the review rows show come from the lists the card window already holds;
  they are shared, not copied a third time.

Added while Tasks 13b2, 13c and 14 were built (2026-12-04). The operator ruled: the glossary block keeps its place
and is fitted before the two new Director blocks; the three new rule lines go in together whenever either block is
sent. What follows is mine, for the operator to check:

- The Brain tab's error line is not cleared by the next refresh that succeeds: the refresh that follows a round's
  end would wipe the round's own error half a second after it appears. It goes at the operator's next click in the
  tab or a campaign switch.
- A failed counts-only read while another tab is selected shows a warning in the global banner; the notice keeps
  its last count.
- "The campaign saved" is a Save in the Campaign window; pinning a scene style does not recount.
- Want and preference lines are fitted in one order, wants first; the first line that does not fit ends both
  blocks.
- A character's wants and her sexual preference entries go newest first: the entry added last comes first, and an
  edited entry keeps its place.
- Solo campaigns get neither block: the solo Director writes no `<direction>`, and the brain is off there.
- A line break inside a card field (the card window's fields are multi-line) becomes a space in the Director's
  line, as the roster already does for the personality summary; otherwise it would split a line or the block.

The rest:

- One entry is one line of at most 500 characters.
- One current Relationship entry per person and one current Status entry.
- Operator edits keep the old version; Remove retires, Restore brings back; no permanent delete.
- Entry actions in the card window save at once, apart from the window's Save and Cancel.
- No lorebook on the player's card; making a character the player drops what waits for her.
- Recurring characters can have hand-written entries; only main characters get rounds.
- A character with undecided proposals is not read again until they are decided.
- An empty card is drafted once, as proposals for thirteen fields; appearance, the character note and speech
  examples are not drafted.
- The round reads the story as it stood when it started.
- Summaries: written by the Scribe model at the start of a character's round, at most five one-sentence lines per
  stretch of at most N turns (asked for in the prompt; not enforced by the reader since the 2026-12-19 amendment); only for turns a round would not read in full, so ordinary play pays nothing for
  them; a stored summary is rewritten only when one of its turns changes; a finished round's summaries are kept
  as a record and, unless revised, are not given to later rounds; they live in the brain's own records and are
  read in the Brain tab.
- If a turn the round has not finished with is edited, deleted or regenerated while the round runs, the
  characters still waiting or running who witnessed it stop with a message and are run again by the operator.
- The round does not read the saved thoughts.
- A failed character does not stop the round; her read point moves only on success; a cut-off answer counts as
  success.
- A proposal that no longer fits is refused and stays pending for the operator to drop.
- Accepted text the operator edited is still shown as written by "Brain".
- Entry and review changes are refused while a turn is running.
- A marked entry stays in use until the operator keeps or removes it.
- A wrong belief voiced in a reply may come up as a Pedant finding.
- A separate Brain round model slot, default the Director's default model, no fallback; it never blocks play.
- Spend recorded under the existing "Brain" and "Scribe" stages.
- Both PCs need this build (see "Known limits"); the database version is not raised to force it.
- The Director gets wants of present and remote characters of any tier, and explicit-scene preferences from the
  style in force before the turn; both blocks give way after the oldest recent turns.
- The notice is its own banner row; the Brain tab sits between Findings and Settings.
- Direction goes only into the brain round, under the tag `<author_intent>`.

## Builder checks (2026-11-28)

A fresh reader checked this design against the code twice, as a builder would
(`sdd-snapshots/character-brain/design-check-report.md`, `design-check2-report.md`).

- **First check, folded in:** coverage (proposals waiting, the empty-card branch removed, a draft asked once); the
  bound on what a round reads; the round's `<story_state>`; precedence between tags; truncated answers; the idle
  rule for review; queued rows on abort; the whole-turn failure of an oversized card, now her box only; the full
  list of model-slot places and the availability scope; `truncated` instead of `finish_reason`; the draft's clash
  with the speaking rule; the notice count; retry after the round; the Director's budget order; the dropped-tag
  count; turn changes (witnesses only, read ranges, reused turn numbers, retired entries); characters changing
  mid-round; the same-person rule; the restart step after the sync pull; Stop then Run; the `<author_intent>` tag
  and the rule against restating it; paging and loading states in the Brain tab; the recount triggers; the limits
  listed under "Known limits". Its one question for the operator became decision 15.
- **Second check, on the rewrite and the summary step, folded in:** stored summaries with fixed boundaries and
  stretches cut only over uncovered turns; turns that do not fit the Brain round model are summarised like other
  older turns; estimates before a round and real numbers after; a single turn too long for the Scribe model; a
  round's cost including its summaries; a turn changed while a round is open (the unfinished characters who
  witnessed it fail and are run again, which also replaces the earlier read-point exception); every changed turn
  reported with its own witnesses; the check before every store for a character who changed; Keep and Restore for
  a retired marked entry; the round's `<story_state>` without a scene header; both routes that set the player
  flag; the turn number's key, lower bound and places; the Brain tab mockup
  following the coverage rule; the spend wording; the player refusals worded once. It found no path by which a
  summary reaches anyone but its own character's round and the operator.
- **Third check (2026-12-02), on the amendment of the review lists and the notice, folded in**
  (`task13-amend-check-report.md`, 21 findings, each checked against the code): a held refresh bringing back a
  row just decided, and a hold that never ended; the stored counts lowered for the wrong campaign after a switch;
  Accept all applying rows that are not on screen; a list empty on screen while the server has more; "Showing X
  of Y" and the heading disagreeing; the Round block and an open summaries list blanking on every refresh; the
  Round block left stale after Accept all; busy and refreshing marks left on by a dropped answer; heading counts
  lost with the Round block's state; focus stolen from a box the operator had moved to; the held line's text;
  the notice across a campaign switch; an error line that stayed; the needs-review row of an accepted change;
  the already-decided claim, which holds for proposals only; where the card-field labels live; focus after
  Review. Its question on confirming Drop is under "Calls I made".
- **After the checks (decision 16), not checked by the reviewer:** a first round writes no summaries; the "Skip
  older turns" option is gone; a changed turn marks its summary out of date and the next round rewrites it and
  reads the revised text, which also makes a character covered. These go through the plan's review and each
  task's review.

## Left to the builder

The names of the new store methods and service classes; whether the Brain tab and the Lorebook section are their
own component files or parts of the drawer and the window (the pinned file list of `public/` changes either way);
how the routes count turns without loading turn texts; how the round shares the budgeted assembly that
`TurnEngine.#assembleBudgetedContext` holds today without duplicating it; the shape of the `StorySlice` change
that takes people in place of a scene; how the availability check is scoped per route; the helper that decides two
relationship entries are about the same person; the ordering and cursor of the entries list (kind rank, then
age); the exact wording of the new rule lines, of the round's system message and of the summary request; event
payload details beyond the names above. Two facts for the plan: `HistoryWindow.build` returns only the text, the
token count and the turn count, so a read range comes from the turn numbers `WitnessFilter` returns; and the
Scribe's model resolution is private to `ScribeService`, so the round reads `settings.models.scribe` itself.
