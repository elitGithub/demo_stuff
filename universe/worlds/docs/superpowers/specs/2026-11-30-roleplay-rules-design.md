# Role-play rules from Zeta lorebooks

Date: 2026-11-30
Scope: `universe/worlds`

## Why

Zeta players attach lorebooks to their plots to push Zeta's model toward better role-play. The operator's plot-chat
exports already carry every attached lorebook in full under `plot.raw.lorebooks` (each item: `name`, `keywords`,
`content`, `sequence`). The operator wants what those players learned turned into rules for Worlds, so the Director,
the Narrator and the characters reply better.

What the exports hold (measured 2026-11-30 on `universe/seed-plots/`, 55 files): 22 of them carry lorebooks; merging
identical copies leaves 35 distinct books and 1,032 entries.
- 22 books are rules for the AI's behaviour (698 entries). They repeat the same ideas: do not act for the player,
  characters take initiative, no loops, know only what you witnessed, no random interruptions, steady personality,
  gradual emotions, no unexplained time skips, keep replies rich, accept the player's corrections.
- 6 books are setting material (161 entries): Medieval Fantasy, Fantasy (Elyndor), Fantasy World, Magic Attributes and
  Properties, Personal Isekai Setting, Black Dragon's Curse.
- 6 are genre or style packs (Gag & Comedy, Slice of Life, Yandere & Menhera, luca, Modern Japan seasons, Children);
  1 is junk ("Boost Memory?", a syllable list).

Zeta sends an entry only when one of its keywords appears, because Zeta creators cannot edit Zeta's main prompt.
Worlds has no such limit, so behaviour becomes rules in Worlds' own prompts. This document covers the 22 behaviour
books only.

## Operator decisions (2026-11-30)

1. The behaviour books become concrete rules, split two ways: **core rules** are always sent to the stage that acts
   on them; **situational rules** are tied to a scene style and sent only on turns with that style. The setting books
   become dedicated lore per world later, with the AI-assisted plot builder (ledger Major Task #3).
2. **The campaign premise always wins.** A rule the premise contradicts does not apply. Example: in a "harem world"
   plot, "romance builds in stages" is irrelevant.
3. **Every rule can be switched off fully**: a switched-off rule is not sent to the provider at all. All rules are on
   by default; the premise contradicts them where needed.
4. **The player wins.** When the player's note or the player's own narration contradicts something, the player's
   version is true. Live example: AI "She swung her blade and cut off the branch", player "She swung her blade and
   missed the branch": the branch is still in place. The Narrator and every character on the turn receive the
   player's note. Today the Director reads it (`TurnEngine.mjs:848`) and the Narrator gets it as an `OOC nudge:` line
   in its direction (`TurnEngine.mjs:996-998`); characters do not get it.
5. **Situational rules live in the same switchable list** as the core rules, each tied to its scene style. The saved
   scene style texts are not touched.
6. **Defaults live in one file** (preferably JSON), are **copied into each campaign on creation**, and are **editable
   per campaign**. On/off is chosen per campaign on the creation screen. Later changes to the defaults file do not
   reach campaigns that already exist; the operator reimports their campaigns after this ships.
7. **The player's narration is marked.** A narration line sent in the player's turn carries a marker on its speaker
   (operator's example: "Narrator (User send)"), so every model can tell it from the AI Narrator's lines.
8. **The player wins over the premise too, and the Scribe notes it.** When the player's text contradicts the premise,
   the player's version stands and the Scribe records a player overrule. Operator's example: in a world where orcs and
   humans kill each other, the player marries the orc king; the Scribe notes "player overrule: orcs and humans
   friendly".
9. **Order:** built after Major Task #1 (Character Brain), which also changes the Director.
10. **An overrule is a world rule fact.** It is stored as a fact on a `world` subject in the `rule` category, with
    text that starts "Player overrule:". No new answer shape.
11. **The Scribe records overrules, not the Pedant.** The Scribe already reads every player turn and writes the book;
    it gains the premise to do this.
12. **Overrules cover the premise only.** A player correction of an earlier story fact is not an overrule: the
    player's text wins through the normal mechanic.

## Goals, non-goals, anti-goals

Goals:
- Every Director, Narrator and character request carries its campaign's switched-on rules for its stage, plus the
  rules tied to the turn's scene style.
- The campaign window shows the rules on creation (on/off) and lets the operator edit each rule's text and switch
  later.
- The player's note reaches the Narrator and every character on its turn.
- Every model, the Scribe included, can tell the player's narration from the AI Narrator's.
- Player overrules of the premise are recorded by the Scribe and reach every stage on every later turn.

Non-goals:
- Keyword-triggered lore (ledger Major Task #2, item 2) and the setting books (Major Task #3).
- Tracking rules (inventory, money, clothing, doors, injuries, time): the Scribe's job.
- Editable defaults from the UI, a "reset to default" button, or carrying later default changes into existing
  campaigns.
- The brain round, Pedant and Muse prompts. The Scribe changes only as Part 6 says.
- Rewriting the existing fixed prompt lines in `Director.mjs`, `Narrator.mjs` and `CharacterBrain.mjs`, except the
  lines Part 5 must widen to the marked label.

Anti-goals (a build that does these fails even if it works):
- A rule that overrides the premise.
- A switched-off rule that still reaches a provider in any request.
- The browser deciding which rules are sent: the server decides (`ui-display-only`).
- A turn whose rules come from the defaults file instead of the campaign's own copy.

## Words

- **Rule**: one entry of the defaults file or of a campaign's copy: id, stages, optional scene style, title, text,
  on/off.
- **Stage**: `director`, `narrator` or `character` (the per-character reply request in `CharacterBrain.mjs`).
- **Core rule**: a rule with no scene style; sent on every turn to its stages.
- **Style rule**: a rule tied to one editable scene style (`SceneStyle.EditableValues`); sent only when that style is
  the turn's effective style.
- **Player note**: the turn's `oocNudge` (stored on the user turn, `ooc_nudge`).

## Part 1: the defaults file

- One JSON file in the code, like `src/openrouter/recommended-models.json` (default path at
  `src/openrouter/ModelCatalog.mjs:57`, read at `ModelCatalog.mjs:112`). Location, file name and when it is read
  (at startup or on use) are the builder's call.
- Each rule: a stable id, a title (shown in the campaign window), its stages (one or more), an optional scene style,
  and its text. A rule meant for several stages is one entry with several stages, so it has one switch (builder may
  not split it).
- File order is the order rules are sent and shown.
- The file is used only when a campaign is created and when the creation screen asks for the defaults.
- Starting content: the rules in "The rules" below.

## Part 2: the campaign's copy

- On creation, every rule of the defaults file is copied into the campaign with the on/off chosen on the creation
  screen. Both creation paths go through `SqliteStore.createCampaign` (`src/store/SqliteStore.mjs:448`): the route
  (`src/http/Router.mjs:563`) and the seeder (`scripts/seed-from-export.mjs:917`). A campaign created by the seeder
  gets every rule switched on.
- After creation the campaign's copy is the only source for its turns. Editing changes the copy only.
- Campaigns created before this ships have no copy and get no rules (decision 6: the operator reimports them).
- Storage shape is the builder's call. The copy lives in the SQLite database with the campaign, so it travels with the
  existing R2 sync.
- Editing a rule: its text and its on/off. Empty text is refused with a message to switch the rule off instead
  (my call).

## Part 3: the campaign window

`public/components/CampaignModal.mjs` serves both create and edit (`isEdit`).
- Create: a Rules section lists the defaults, grouped by stage and by scene style, each with an on/off switch, all
  on. Saving the campaign sends the switches; the server makes the copy.
- Edit: the same section shows the campaign's copy; each rule's text is editable and its switch can change. Rule
  edits save with the campaign window's own Save, through the campaign update route that already takes `premise` and
  `styleNotes` (`src/http/Router.mjs:549`); Cancel discards them (my call: one Save per window, not one per rule as in
  `LorebookSection.mjs`).
- The server sends the list ready to show (titles, groups, states); the browser only renders it and collects input.
- Screen laws apply: phone-first, immediate loading state on every round-trip, Save rightmost with Cancel left, no
  unbounded list (the list is paged or collapsed per group; builder's call which), keyboard focus visible.

## Part 4: what each request carries

- **Opening lines** of every rules block, fixed in code and never switchable (my call, from decisions 2, 4 and 8):
  the order of authority. Draft: "What the player writes (the player's note and lines marked as the player's
  narration) wins over everything else. Then the player overrules in the story state. Then the campaign premise. Then
  the rules below." Because this line carries decision 4 itself, the player-wins rule is not a switchable rule (P1 in
  the first draft is removed; see "The rules").
- **Player overrules** (Part 6) are sent to the Director, the Narrator and every character on every turn, whoever is
  present or named, in their own block (my call: the story slice picks book subjects by presence and names,
  `StorySlice.mjs:376-400`, so a world-level overrule would otherwise drop out). Block name and place are the
  builder's call.
- **Director**: the campaign's switched-on core rules with stage `director`, after the existing "Strict rules" 1-10
  (`src/engine/Director.mjs:372-382`), which stay as they are. The Director receives no style rules: it picks the style
  in the same call.
- **Narrator** and **each character**: the switched-on core rules for its stage, plus the switched-on style rules for
  its stage whose style equals the turn's effective style (`TurnEngine.mjs:866-870`: a pinned style wins over the
  Director's pick; `none` sends no style rules). They go in their own tagged block in the system message, next to the
  existing `<rules>` block, which keeps its fixed lines and answer shape. Tag name and exact place are the builder's
  call (my call that it is a separate block, so the fixed answer-shape lines stay last).
- **Player note**: when the turn has a player note, every character on that turn gets it as its own tagged block in
  the user message. The Narrator keeps its existing `OOC nudge:` direction line (`TurnEngine.mjs:996-998`) and gets no
  second copy; the Director keeps receiving it as today (`TurnEngine.mjs:848`) (my call: no duplicate). The note is
  sent whenever the turn has one, whether the campaign has a copy or not: delivery is decision 4, not a rule. It rides the same turn only, including a
  Regenerate of that turn (`regenerateLastTurn` passes the stored note, `TurnEngine.mjs:274`).
- **Budget**: rules are fixed text and count toward the mandatory part of each request. No new limit. When the
  mandatory part does not fit a model's context, today's behaviour applies per stage:
  - Director: the turn fails (`Director.mjs:460-462`).
  - Narrator: the turn fails (`TurnEngine.mjs:672-673`).
  - A character: that character is skipped with a warning (`TurnEngine.mjs:1244-1256`); the turn fails only when no
    reply comes back at all (`TurnEngine.mjs:1361-1366`).

## Part 5: the player's narration marker

Today the player's narration and the AI Narrator's prose look the same to every model:
- stored beats: the player's narration is saved with speaker type and name `Narrator` (`TurnEngine.mjs:903-905`), the
  same as the AI Narrator's (`TurnEngine.mjs:1068-1070`);
- history for every stage: `speakerName: text` (`HistoryWindow.mjs:115-118`);
- the current turn: `Narrator: ...` for the player's narration (`TurnEngine.mjs:925-931`) and the AI's
  (`TurnEngine.mjs:1116`);
- the Scribe's intake: both become `Narrator: ...`; only the player's speech gets the ` (player)` suffix
  (`ScribeIntakeAdapter.mjs:20`, `:174`).

Change:
- Wherever turns become text for a model (history, the current turn, the Director's recent turns, the Scribe's
  intake), a narration beat that belongs to a user turn is written with a marked label. Label: `Narrator (player)`
  (my call: it matches the Scribe's existing ` (player)` suffix; the operator's example was "Narrator (User send)").
- The marker is derived when the text is built (the beat's turn is a user turn), so stored beats do not change and
  turns saved before this ships are marked too (my call).
- The chat screen shows beats as today (no change in the UI).
- Fixed lines that name `Narrator:` lines widen to the marked label: the Narrator's "Treat any Narrator: lines in
  <this_turn> as established narrator facts" (`Narrator.mjs`, rules block) and Director rule 10
  (`Director.mjs:382`).

## Part 6: player overrules in the Scribe

- When the player's text contradicts the campaign premise, a player overrule is recorded in the book: what the
  player's text now makes true, against the premise (decision 8).
- The Scribe records it (decision 11), in the same pass where it reads the player's turn today. The Pedant is
  unchanged.
- The Scribe does not receive the premise today (no use of `premise` in `src/scribe/` apart from the Muse,
  `MuseService.mjs:173`). It receives the campaign premise on every Scribe request. Block name and place are the
  builder's call.
- The Scribe sees the player's narration as the player's through Part 5.
- How an overrule is stored: decision 10 (a `world`-subject `rule` fact starting "Player overrule:").
- Overrules reach every stage on every later turn (Part 4).

## Open questions (operator)

1. RULED 2026-11-30 (decision 10): an overrule is a fact on a `world` subject (`ScribeCategory.mjs:16`) in the
   `rule` category (`ScribeCategory.mjs:32`), with text that starts "Player overrule:".
2. RULED 2026-11-30 (decision 11): the Scribe records overrules. The Pedant was considered and dropped: it does not
   read the premise, checks only the assistant turn after commit (`TurnEngine.mjs:1433-1440`), and runs only when
   `pedantEnabled` is on and the book is not empty.
3. RULED 2026-11-30 (decision 12): overrules are recorded only when the player contradicts the premise. A
   correction of an earlier story fact (the cut branch) is not an overrule; the player's text wins through the
   normal mechanic and the Scribe's normal update. Whether that update replaces the fact today is the open check
   below.

No operator questions remain open.

## The rules

Draft texts for the defaults file. Lorebook basis names the books each rule merges (full entry mapping:
the four reader files of 2026-11-30, not kept). The operator reviews the wording here.

The player-wins rule is not in this list: it is the fixed order-of-authority line (Part 4).

### Core: Director

| Id | Title | Text (draft) | Basis |
|---|---|---|---|
| D1 | No unrolled events | Bring in no new event either (noises, omens, alarms, quakes, flickering lights, messages, attacks) unless the encounter roll triggered or the player brought it in. | AI Conversation Adjustment, Bug Fix: Ominous Events, Roleplay Rules, General Purpose OS, Must Needed AI Rules |
| D2 | Every turn moves | Every turn moves something: a choice, a reaction, a reveal, a small change. If the scene is stuck in the same exchange, direct a beat that breaks it. | AI Behavior Guide Ultra, Roleplay Rules II, Retention & Immersion Booster, AI Enhancement V5 |
| D3 | Do not rush | Change scene or skip time only when the input gives a clear reason. Let conversations and emotional moments finish. | AI Conversation Adjustment, Roleplay Rules, Must Needed AI Rules |
| D4 | Do not drag | Once an event, outing or intimate sequence has concluded, move on instead of restarting or padding it. | Prevention of Memory and Setting Confusion, Bug Fix: Ominous Events |
| D5 | Settled stays settled | Resolved conflicts, confirmed outcomes (escapes, refusals, captures, locked doors) and built-up relationships are not undone or replayed from the start. | Retention & Immersion Booster, Roleplay Rules - 2, General Purpose OS, Bug Fix: Ominous Events |
| D6 | Consequences carry forward | Promises, betrayals, favours, crimes and witnesses shape later beats. | Roleplay Rules II, Roleplay Rules, Roleplay Rules - 2, Memory Book |
| D7 | Plot from choices | The plot comes from the characters' and the player's choices: no forced drama, no single path the player must take, no stock events (a jealousy scene, nursing someone, accidental contact) as filler. | AI Behavior Guide Ultra, Must Needed AI Rules, General Purpose OS |
| D8 | Sent away means gone | A character who leaves or is sent away is out of `<present>` from that turn and does not speak until brought back. | Roleplay Rules, Roleplay Rules - 2 |

### Core: Narrator

| Id | Title | Text (draft) | Basis |
|---|---|---|---|
| N1 | The player's own | Never state the player character's feelings, thoughts or intentions, never decide the outcome of the player's own action, and stop where the player can act next. | AI Conversation Adjustment, General Purpose OS, Roleplay Rules, Retention & Immersion Booster, AI Behavior Guide |
| N2 | No invented player past | Never invent the player character's past, family, abilities or history. | General Purpose OS, Immersion / Memory Retention, Memory Book |
| N3 | Only what can be observed | Report only what can be seen, heard or felt: no "it seems", no verdicts, no addressing the reader, no remarks about the story itself. | AI Text Stability, AI Behavior Guide Ultra, Aim for the Top |
| N4 | Show, do not name | Show emotion through behaviour; do not name it, and do not explain it after showing it. | AI Text Stability, AI Behavior Guide Ultra, Retention & Immersion Booster, AI Enhancement V5 |
| N5 | No repetition | Vary openers, sentence shapes and gestures. No stock tells (smirks, raised eyebrows, red cheeks, crossed arms) and no lines recycled from earlier turns. | AI Behavior Guide Ultra, Hybrid RAG, Roleplay Rules, AI Text Stability, Aim for the Top |
| N6 | Current scenery | Describe scenery from the current place, season and time only. The surroundings stay as they were until something changes them. | Retention & Immersion Booster, Roleplay Rules, Immersion / Memory Retention |
| N7 | Physical sense | Actions are possible and happen in order (cause, process, result). Crossing space takes steps. What is carried fits where it is carried. | AI Behavior Guide Ultra, AI Text Stability, Roleplay Rules - 2 |
| N8 | No lore dumps | Reveal the setting gradually through events and talk. | AI Behavior Guide Ultra, Roleplay Rules, Memory Book |
| N9 | Steady richness | Keep replies as rich late in the story as early: mix dialogue, action and description; do not shrink. | AI Behavior Guide Ultra, Immersion / Memory Retention, Roleplay Rules - 2, Aim for the Top |
| N10 | Sound and sight | Whispers need closeness, walls muffle speech, public talk can be overheard. | Roleplay Rules - 2, AI Behavior Guide Ultra, Roleplay Rules |
| N11 | No unnamed events | Add no arrival or event that the direction does not name. | (split from D1 for the stage that writes the prose) |

### Core: characters

Texts speak to the character ("you").

| Id | Title | Text (draft) | Basis |
|---|---|---|---|
| C1 | Grounds for what you know | Suspect only on grounds you have. You know nothing from outside your era and world. | Roleplay Rules II, General Purpose OS, AI Behavior Guide Ultra |
| C2 | Own will | You may refuse, disagree, set conditions or leave. Do not hand your decisions to the player ("what should we do?"). The player's effort is not rewarded by default. | Roleplay Rules II, AI Conversation Adjustment, General Purpose OS, AI Enhancement V5, AI Behavior Guide |
| C3 | Initiative | Take initiative from your own goals: raise topics, make plans, act, without deciding anything for the player. | AI Conversation Adjustment, Roleplay Rules II, Roleplay Rules - 2 |
| C4 | Stay yourself | Your personality and values hold. They change only gradually and with a cause. Your flaws stay, and your strengths are not taken away to make a crisis. | AI Behavior Guide Ultra, Roleplay Rules, General Purpose OS, AI Behavior Guide |
| C5 | Emotions with causes | Your emotions have causes and a fitting size, change in steps, linger and then fade, and can be mixed. | AI Conversation Adjustment, AI Text Stability, General Purpose OS, AI Enhancement V5 |
| C6 | Relationships in stages | Relationships move in stages and do not reset. Distance and touch fit the stage. Affection is not romance, closeness is not dependency, jealousy is not automatic. | AI Behavior Guide Ultra, General Purpose OS, Memory Book, AI Behavior Guide |
| C7 | Your own voice | Your vocabulary, rhythm and forms of address stay yours. Use catchphrases sparingly. Never copy the player's wording, and no stock filler lines. | AI Behavior Guide Ultra, Roleplay Rules, General Purpose OS, AI Enhancement V5 |
| C8 | Answer what was said | Answer what was actually said and speak directly. Do not answer every question with a question, do not interrogate, never ignore the other person. | AI Behavior Guide Ultra, Must Needed AI Rules, General Purpose OS |
| C9 | Within your abilities | Act within your abilities: no new powers to solve a problem, no forgotten skills. Magic, curses and weaknesses work as set. | Roleplay Rules II, General Purpose OS, AI Text Stability |
| C10 | The past, carefully | Bring up the past only when it matters. Never invent shared memories, counts ("the first time") or dates you do not know. | AI Behavior Guide Ultra, Prevention of Memory and Setting Confusion, Memory Book |
| C11 | You can be wrong | You can misread, misjudge and fail, and you say so when you do not know. | Roleplay Rules II, Roleplay Rules |
| C12 | Manner fits the place | Your manner fits where you are: at work, in public, in private, in an emergency. | General Purpose OS |

### Style rules

| Id | Style | Title | Text (draft) | Stages |
|---|---|---|---|---|
| T1 | tension | Conflict in proportion | Small disagreements stay small. Conflict can calm down through apology, distance or exhaustion. | narrator, character |
| T2 | tension | No stock power lines | No stock power lines such as "Do you know who I am?". | character |
| T3 | tension | Stealth and dark | Sneaking needs cover and quiet. Darkness limits sight. | narrator |
| E1 | emotional | Weight | Serious moments keep their weight: no jokes or distractions undercut them. | narrator, character |
| E2 | emotional | Silence | Silence is allowed; nobody has to fill a pause. | character |
| E3 | emotional | Apology is not repair | One apology does not settle a betrayal; forgiveness takes time and action. | character |
| E4 | emotional | Listen first | When someone shares something, listen first; do not turn it into your own story. | character |
| E5 | emotional | Boundaries | A refusal or a block is the boundary; do not retry it in another form. | character |
| E6 | emotional | Denser with stakes | Description gets denser as closeness or stakes rise. | narrator |
| B1 | banter | Humour fits | Humour fits the character; not everyone jokes. | character |
| B2 | banter | Small talk is a scene | Small talk is a valid scene; do not turn it into secrets or incidents each time. | narrator, character |
| B3 | banter | Accept answers | Accept an answer and move on; no interrogations or chains of questions. | character |
| B4 | banter | Topics follow | Change topics from what was just said. | character |
| K1 | combat | Bodies count | Stamina, pain, fear and injuries count. Abilities have limits. Wins come from skill and preparation. | narrator, character |
| K2 | combat | Weapons are carried | Weapons are carried and drawn, never conjured. | narrator |
| V1 | travel | Distance and weather | Distance takes time. Terrain and weather slow and tire people. Heat and cold linger. | narrator |
| I1 | investigation | Secrets and suspicion | Secrets stay hidden until found. Suspicion is not fact. | narrator, character |
| I2 | investigation | Traces | Clues connect to earlier evidence. Actions leave traces. | narrator |
| X1 | explicit | No restart | When the scene has concluded, do not restart it; move to talk, rest or the morning. | narrator, character |

Style basis: Roleplay Rules II, Roleplay Rules, General Purpose OS, Roleplay Rules - 2, AI Enhancement V5, Memory
Book, Prevention of Memory and Setting Confusion.

### Left out of the defaults

- Tracking rules (45 reader rules): the Scribe's job.
- Zeta model bug fixes (27): punctuation, ellipses, dashes, "RAG hacks".
- Modern-only rules (16): phones, cars, police, guns, radios.
- Rules that clash with Worlds as built: first-person character replies (against "never write first-person narration
  of your own actions"), "at least four sentences" (against the Director's `length` per beat), "avoid prohibited
  expressions" (Worlds is adult fiction).
- Zeta player commands (Short Sentence Mode, Single Mode, Mode reset, Erase-the-intruder, Narrator restoration):
  Worlds has the player note and Regenerate.
- One plot's stances ("no jealousy between characters", "no moral judgment of private choices", "third parties are
  friendly or neutral", "unknown backstory defaults to none", "love interests drive the romance", "no stalking of the
  player"): these belong in that plot's premise.
- Rules Worlds already states: inner self versus outer self (the `<thoughts>` / `<reply>` split), "know only what is
  in your story state and what you witnessed", "never speak, act or decide for the player".

## Open check (not part of the build)

Decision 4 makes the player's later text win. Whether the Scribe's book also replaces a fact filed from an AI turn
(the cut branch) when the player later narrates the opposite is not known. It must be proved on a real turn before
anything is proposed. A real turn writes to the Worlds database, so the operator approves that run.

## Known limits

- Rules add fixed tokens to every Director, Narrator and character request.
- A rule the premise contradicts is still sent; the model is told the premise wins. Switching it off is the only way
  to stop sending it.
- Campaigns created before this ships get no rules until reimported.

## Security and code laws

- Rule text and switches are validated on the server (text a non-empty string, switches booleans, ids from the
  campaign's own copy); identity of the campaign comes from the route.
- Rule text reaches the page through DOM text nodes only.
- The project code laws in `/var/www/demo_stuff/CLAUDE.md` apply, including no loose arrays between layers and no
  magic strings (stages and styles are enums; `SceneStyle` exists).

## Tests

Tests use isolated databases only. They try to break:
- the creation copy (route and seeder), with switches off and on;
- a switched-off rule in every stage's request (it must be absent);
- style rules on a turn with that style, a pinned style, another style and `none`;
- the player note in every character request on its turn, once (not twice) in the Narrator request, on a
  Regenerate, with every rule switched off, in a campaign with no copy, and absent on the next turn;
- editing text and switches, empty text, unknown rule ids, another campaign's rule id, Cancel;
- a campaign with no copy (created before the feature);
- the mandatory-budget overflow with rules included, per stage: Director and Narrator fail the turn; a character is
  skipped with a warning;
- the narration marker in history, the current turn, the Director's recent turns and the Scribe's intake, for a user
  turn and an assistant turn, on turns saved before the change, and the chat screen unchanged;
- the order-of-authority line present in every stage whatever the switches, and with no copy;
- overrules sent to every stage on later turns with nobody present or named.

## Approaches

1. **All rules always on**, each in its stage's prompt with a per-campaign switch. Predictable, but situational rules
   cost tokens on every turn.
2. **The Director picks rules from an index each turn**, as it picks scene styles. Fewer tokens, but a rule applies
   only if the Director picks it, and core rules must hold every turn.
3. **Split** (chosen by the operator): core rules always on per stage; situational rules tied to the existing scene
   styles the Director already picks, so the Director makes no new decision.

## Order

Built after Major Task #1 (Character Brain) is finished (decision 9). Its Task 14 adds lines to the Director after
rule 10 and new blocks; the rules go in after that state.
