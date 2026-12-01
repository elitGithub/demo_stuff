# Worlds: `@` lines in the player's message

Approved by the operator 2026-12-01. Runs before Character Brain Task 13. The operator expects to revise it later.

## Intent

The player wants one message to carry several beats, in the order written:
- narration;
- the player character's own words;
- lines for cast members, present or away;
- lines for walk-ons.

Today there are three ways to add narration, and each has a problem:
- the `Narrator:` prefix turns the whole message into narration and cannot be left;
- `<narration>` tags exist, but nothing on screen mentions them;
- the narration facts box has no close button, and its hidden text is still sent.

The operator wants Zeta's model: each line starting with `@` names who it belongs to. That gives the player control
over each beat, and the chat can show the beats as they are stored.

## Goals

- One message, many beats, kept in the order written, each with its speaker.
- Narration, the player character, any cast member, and walk-ons, all from the message box.
- A line for a cast member who is away leaves her away, and only she knows it.
- While typing, the composer shows the beats the server would store, so a typo in a name shows before sending.

## Non-goals

- Changing who a stored beat belongs to by editing it. Edits change a beat's text only, as today.
- Creating cast records for walk-ons.

## Anti-goals

- The browser deciding what is stored. Operator rule: the server owns every decision about saved data.
- A line written for someone away leaking to characters who were not there.
- Anything typed that is hidden from the player and still sent.

## The syntax (operator, 2026-12-01)

- A line starts a beat when, after optional leading spaces or tabs, it begins with `@` and has a `:` on the same
  line. This is the same rule as Zeta (`zeta-dm-memory/scribe/core/ScribeText.js`).
- The text between `@` and the first `:` is the speaker name, trimmed. The text after that `:` is the start of the
  beat, trimmed.
- A line with `@` but no `:` is ordinary text.
- `@:` and `@Narrator:` (any case) start a narration beat. "Narrator" is already a reserved cast name
  (`CharacterModal.mjs`).
- `@Name:` starts a beat for that speaker:
  - a name matching the player character, by name or alias, is the player's beat;
  - a name matching a cast member is hers;
  - any other name is a walk-on with that name, stored as written (trimmed).
- A line without a marker continues the beat above it.
- Text before the first marker belongs to the player character.
- Example, five beats:

  ```
  @: *They fought for hours, with no one gaining the upper hand*
  @Frost: Damn, I thought you'd give up by now, bro... *panting*
  @Bad Guy With Big Sword: Heh, you wish, you dolt! *swinging*
  @Narrator: *The sun is setting slowly*
  @Viola: *she wiped the sweat from her brow, looking at the horizon* Where are you, Frost...?
  ```

  The beats are:
  1. narration;
  2. Frost (the player);
  3. a walk-on, "Bad Guy With Big Sword";
  4. narration;
  5. Viola, who is away (see below).

## Names (operator, 2026-12-01)

- **Identical names are refused** when a character is created: "A character named {name} already exists in
  {campaign title}." Identical means the same text after trimming.
- **Solo campaigns use the same mechanism.** `@Name:` also matches the campaign's active encounter characters by
  name. The name is taken as written (`@Ms Williams:` speaks as Ms Williams), and a name that matches nobody is a
  walk-on.

## Who the beats belong to and who knows them (operator, 2026-12-01)

- **A cast member given a line still gets her own AI reply** after it when the Director picks her (as Zeta does).
  Her written line is canon and is part of her history as her own words.
- **A line for a cast member who is not in the scene does not bring her in.** "Not in the scene" means not in
  `presentIds` or `remoteIds`.
  - She stays absent, and only she witnesses her line.
  - Nobody in the scene learns it. Their replies, their Brain rounds and the Scribe's view for them never see it.
  - The Director does not pick her to reply; it only directs characters in the scene.
- **Narration beats are recorded as story information** and witnessed by the people in the scene, as narration is
  today. Something only an absent character should know is written as her own line.
- **Every other beat** (player, present or remote cast member, walk-on) is witnessed by the people in the scene,
  under today's user-turn rule (`TurnEngine.mjs` `userWitnessIds`, about line 1056).

## Approach (operator chose A, 2026-12-01)

- **A. The server reads the `@` lines, and the composer previews by asking the server (chosen).**
  - There is one reader, in the server, which has everything name matching needs (cast, aliases, presence).
  - The preview cannot disagree with what is stored.
- **B. One reader module in `public/`, imported by the server too.**
  - It needs no preview requests.
  - But it is a new pattern: no server file imports from `public/` today.
  - The browser may lack aliases and presence, so the preview could disagree.
- **C. The browser splits the message and sends beats.** Rejected: the browser would decide what is stored.

## How it fits the code today (facts the builder can rely on)

- **The store already takes a user turn as a main beat plus `userExtraBeats`.** Each beat has:
  - `speakerType`: `narrator`, `character` or `player`;
  - `characterId`, which may be null;
  - `speakerName`;
  - `text`;
  - its own `witnessIds`.

  Validation is in `SqliteStore.mjs` `#validateTurnBeat`, and table `beats` has `witness_ids_json`. Beats need no
  schema change. A walk-on beat is `character` with `characterId` null.
- **Per-beat witnesses are already honoured by the readers:**
  - `WitnessFilter.selectWitnessedBeats`, used by the reply history (via `HistoryWindow`) and by Brain rounds (via
    `BrainRoundService`);
  - the Scribe intake: `ScribeIntakeAdapter.mjs` blocks take the beat's `witnessIds`, falling back to the turn's.
- **The turn engine today builds at most one user beat plus one narration beat** (`TurnEngine.mjs` about 838-858
  and 1038-1074).
- **The `Narrator:` prefix is checked in three places:**
  - `TurnEngine.mjs` about 842;
  - `Router.mjs` about 1305;
  - the composer, `ComposerBar.mjs` `#NarratorPrefixPattern`.
- **`<narration>` tags and the facts field go through `NarrationParts.split`.**
- **Every API route shares one limit** of 120 requests per minute per client (`RateLimiter.mjs`, bucket `api`).
  Turns use the separate `llm` bucket.

## Design

### Reader (server)

- **One reader turns the raw message into ordered beats:** `{kind, speakerName, characterId, text}`, where `kind` is
  `player`, `narration`, `character`, `walkOn` or `absent`.
- **Matching runs against the campaign's non-archived cast**, plus the active encounter characters in solo
  campaigns. The order is:
  1. exact name;
  2. the name ignoring case;
  3. aliases.

  The message is refused, naming every match, only when more than one character is still left. That can happen
  through aliases, or through duplicates stored before this change. Archived cast members are not matched; their
  name becomes a walk-on.
- **No player character in the campaign:** text before the first marker is narration, as unprefixed text is today.
  An `@Name:` line is matched like any other.
- **An explicit `@Name:` beat is never turned into narration.** Today's override (no player character, or the
  Director cutting away from the player) applies only to unmarked text.
- **Absence is judged on the scene before the turn.** A line for someone absent stays hers alone, even if the
  Director moves her in during the same turn.
- **Empty beats:** a beat whose text is empty after trimming is dropped. A message with no beats left is refused as
  empty, as today.
- **No cap on beats per message.** None was measured and none was given.

### Turn engine

- **Beats and witnesses:**
  - Every beat is stored in order with its own witnesses, as set out in "Who the beats belong to".
  - The other beats follow today's user-turn witness rule, including the next participant set when the scene
    changes.
  - The turn's own witness list is the union of its beats' witnesses, so the Brain counts the turn as new for an
    absent character who had a line.
- **Stored fields:**
  - The stored `rawText` is the message as typed, `@` lines included; the beats hold the split.
  - `mode`:
    - the Encounter button keeps `encounter` whatever the beats are, with today's fallback text when the message
      is empty;
    - otherwise, a message that is all narration is `narrator` (today's `TurnMode.Narrator` path and the Director's
      narrator input kind);
    - anything else is `normal`.
  - OOC Nudge is unchanged.
- **The Director's input** becomes one ordered block of `Speaker: text` lines, replacing `userText` plus
  `narrationText`:
  - narration reads `Narrator: text`;
  - a line for an absent cast member reads `{name} (away, not in the scene): {text}`.

  Reply selection is unchanged: the Director may pick anyone in the scene, including a cast member who has a
  written line.
- **Narration beats keep rendering as `Narrator: text`.** That holds in `<this_turn>`, which `Narrator.mjs` reads as
  facts, and in the Scribe intake.
- **Regenerate** keeps using the stored user beats (today's `existingUserTurn` path).
- **The Muse suggestion** the composer receives (`MuseService.mjs` about 234, `Narrator: ${body}`) becomes
  `@: ${body}`.

### Preview route

- **`POST /api/campaigns/{campaignId}/turns/preview` with `{ text }`.** It uses the same reader as a real turn.
  - Success: `200` with `{ mode, beats: [{ kind, speakerName, characterId, text }] }`.
  - A message a real turn would refuse: `400` with the same message.
- **It has no side effects.** Nothing is written, no model is called, and the campaign does not need to be idle.
- **CSRF and rate limiting** work as on the other POST routes (bucket `api`).

### Preview timing (operator, 2026-12-01)

- **The composer asks for a preview once typing has paused for 500 ms.** Each keystroke restarts the wait.
  - The 500 ms value is the operator's, held as a named constant.
  - This keeps the preview inside the shared `api` limit, so lists and saves never answer 429 because of typing.
- **An answer that arrives after a newer request was sent is dropped.**
- **Sending a turn does not wait for the preview.** The server reads the message again on send.

### Composer and chat

- **The composer lists the previewed beats in order, each with its speaker's label:**
  - "Narration";
  - the player's name;
  - a cast member's name;
  - "Walk-on: {name}";
  - "{name} (away)".

  The list shows a loading state at once while a preview is pending.
- **The placeholder explains the syntax:** start a line with `@:` for narration or `@Name:` for a character.
- **Removed:** the "Narrator mode" badge, the "Add narration facts" toggle and box, and the `narration` request
  field. A request still carrying `narration` answers `400` naming the `@:` syntax.
- **Kept:** OOC Nudge and Encounter.
- **The chat shows each stored beat of a player turn with its speaker**, as it does for assistant turns.

### Character create and rename

- **Creating or renaming a character to a name that already exists in the campaign is refused** with the operator's
  message. Identical means the same text after trimming, and archived characters count as existing.

### What goes away

- **The `Narrator:` prefix.** A message starting with plain `Narrator:` is now the player's text.
- **`<narration>` tags.**
- **The narration facts field.**

Turns already stored stay as they were stored.

### Edits and deletes

- **Editing a player turn's beat changes its text only** (today's `editTurn` with `beatId`).
- **Delete keeps deleting the last pair.**

## Orchestrator's calls (open to the operator)

- The identical-name refusal also applies to a rename, and archived characters count as existing.
- Matching order and the refusal for more than one match (Reader).
- Archived cast members are not matched.
- Absence is judged on the scene before the turn.
- Explicit `@Name:` beats are never turned into narration.
- Stored `rawText`, `mode` and the Encounter button (Turn engine).
- The Director's input and its away label.
- The turn's witness list is the union of its beats' witnesses.
- The Muse suggestion starts with `@:`.
- The marker rule: leading spaces allowed, `:` required, the first `:` ends the name.
- A request still carrying `narration` answers `400`.
- No cap on beats per message.
- The preview skips the idle-campaign check.

## Tests that prove it (real flow only, no mutants)

- **HTTP, with the real router, store and turn engine**, and model replies faked at the OpenRouter client:
  - the five-line example stores five beats in order, with the right speakers, kinds and witnesses;
  - only Viola witnesses her beat;
  - Frost's next reply history and Lize's Brain round read do not contain it;
  - Viola's Brain coverage counts the turn;
  - the preview route answers the same beats for the same text;
  - creating or renaming to an identical name is refused with the operator's message.
- **UI, through the real composer:**
  - typing shows the preview beats after the pause;
  - sending sends `{ text }` only;
  - the chat shows the stored beats;
  - the facts box and the badge are gone.
- **Before hand-off:** with the operator's go, the app is run from a scratch copy in Chrome, the example is typed
  and sent, and the chat and the Brain tab are checked.

## Open questions

- **Solo campaigns:** does the solo Narrator need anything for player-written encounter-character lines? This
  belongs to the solo-campaign work and is left to that session.
