# World GM: events that move off-screen, and secrets kept from the writer

Status: Draft 7 (2026-12-23). Model, data shape and hook points. Forks 16, 17, 18, 19, 24, 25, 26 and 28 are ruled and the draft is written for them. Open forks are listed in section 9. Not through the builder check. Not approved. No code is to be written from this draft.

Tracked as `RP #42` Forks 12 to 27 in `docs/RP-TUNING-LEDGER.md` and `GF-48` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`. Line numbers are for the working tree at `c6a2859`.

## 1. Problem

1. Nothing moves unless the Director moves it in the middle of a scene. *Finally Unsealed* at turn 393, day 5, scene 39 has ten hooks: three active since turns 13, 27 and 182, none resolved, seven never started, every hook's text unchanged since the campaign was made (`GF-48`).
2. A hook is one sentence and a status (`schema.sql:383`). It has no sheet, no stage and no outcome. Only the Director changes one, with `<hook_start>` and `<hook_resolve>`, by its own judgement (`Director.mjs:206`).
3. What an event needs to be staged is scattered. For `H6` of *Finally Unsealed* (turn 288 Director prompt): who Stannard is sits on his character card, why the eastern border matters sits in Lysandra's background, who is affected sits in a lore secret note and in the secret premise, and what he is waiting for sits in the hook sentence. Where the event stands and what happens if nobody stops it are written nowhere.
4. The secret premise is sent to the Narrator on every turn (`Narrator.mjs:312`). In *Finally Unsealed* it is 4,594 characters at turn 288 and the reply used none of it.
5. Expected, not measured: a model asked after every scene what the world does next will make something happen every time.

## 2. Operator rulings this design inherits

From `RP #42`, all 2026-12-23.

| Ruling | Source |
|---|---|
| The Narrator gets only what it narrates: the scene, what each person does, looks and voice. No wants, needs or secrets. | Fork 12 |
| The secret premise is taken out of the Narrator. | Fork 13 |
| A world GM holds the secrets and what moves off-screen, outside the Director. The Director is the scene manager. | Fork 14 |
| What moves is written as a ladder of steps. The engine decides whether a step is taken, by the calendar or by a roll with odds the operator sets. No step is skipped. | Fork 15, guards 1 and 2 |
| Nothing waits for the operator: "yes, don't wait for the player." This replaces Fork 15 guard 3. A stage waits only if the operator has marked it. | Fork 26 |
| **The player always wins.** "the *player* narration is the law ... *player* always has the last say." What the player narrates goes into the book, and it outranks an event's plan, the lore and anything the world GM wrote. Narrating "Romaro married a goblin wife an now lives happily ever after" "removes the event without having to edit it". | Fork 26 |
| Only narration the player triggers is law: a line the player marks `@:` or `@Narrator:`, or a turn the player sends in narrator mode. What a character says is conversation, the player's own character included ("That's *not a veto*. That's conversation with context."). What the AI narrates is not hooked into the world GM. | Fork 28 |
| Time floor: the check is gated on in-game time, not on every scene. Day-gated steps are compared, never rolled. | Guardrails 1 and 2 |
| Anything that can be seen or heard carries a travel delay and a window, in line with the genre's `Word` baseline (Fork 9). | Guardrail 3 |
| The Director gets only surface facts and "do not contradict" lines, not the secret text. | Guardrail 4 |
| **A with a check.** The engine walks the ladder; nothing from it goes live until a model has checked it against the record. | Fork 16 |
| **One event, one sheet.** "An event exists on its own because the world moves without the players. Ambience (soldiers on the road) and a hook (Pike asking for a rider) are just how that same event touches the scene. If the players ignore it, it still runs its course and changes the world's lore." | Fork 17 |
| A lasting result is a lore change. The Director no longer closes an ignored event. The Director and the Muse are shown a staged event's cleared hooks, not its sentence. | Fork 17 |
| The check runs when the clock crosses into morning and into evening. The times are stored per campaign. | Fork 18 |
| **An event does not get stuck.** What lasts is what the actor wants; the plan is only the current way to it. When a step can no longer happen, the world GM plays the actor's next decision: one new step in its place, toward the same ending, and the event keeps moving. "The world gm doesn't "invent" a step. It roleplays a scene, with the code, to make characters decide." | Fork 19 |
| A change of what the actor wants, giving up, or death "is literally "resolved"": the event is resolved with a consequence, as a hook is resolved today. Nothing waits for it. | Fork 19 |
| A thing is checked once, before it goes live. | Fork 24 |
| Ambience is not delivered until the street-life dealer of Forks 10 and 11 is built. The ambience kind stays in the schema. | Fork 25 |

No odds, counts, delays or time values are set anywhere in this document. They are the operator's.

## 3. The model

There is one kind of thing: an event. Today's hook is an event with nothing but its sentence.

The world GM plays the characters who are not in the scene. The code decides when one of them gets a turn (the time of day, the dice) and whether what they do can still happen (the check). The world GM decides what they do, in character.

| Part of an event | What it holds | Who reads it |
|---|---|---|
| The sentence | The event in one line, as a hook has today | The operator; the world GM. The Director only while the event has no course (as today). |
| The sheet | Who is acting and what they want. Why it matters. Who else is affected. | The world GM only |
| The course | The actor's current plan: stages in order, from where the event stands to what the world looks like if nobody stops it. Each stage has a gate (a day, or odds). | The world GM only |
| What a stage gives | How the event touches the scene at that stage, each with a place or person, a delay and a window: **ambience** (seen or heard, asks nothing of the player) or a **hook** (a tie to the players, a thing that could happen). And the **lore changes** the stage makes. | Hooks reach the scene. Lore changes are read by every model, as lore is today. Ambience is stored and waits for the dealer. |
| The party's side | Whether the party has taken up a hook, and how that ended | The Director, as today |

What can happen to an event:
- **The party takes it up.** The Director starts one of its hooks when it fits; the player is free to ignore it.
- **It is ignored and runs its course.** Stage by stage it reaches its ending, which is written into the lore. It may touch the party or not.
- **A step can no longer happen.** The actor still wants what they want. The world GM plays their next decision and the event goes on by another way.
- **It is resolved.** The ending is reached, or the actor gives up, wants something else, or is dead. The event closes with a consequence line.

Example, from the campaign's own text:

| | *Finally Unsealed* `H6` |
|---|---|
| Sentence | General Henrik Stannard masses Aldermere regiments along the eastern border |
| Who acts, what they want | Stannard, Aldermere's royal marshal; to annex Bellford and the Free City-States; he is looking for a monster-crisis pretext to march |
| Why it matters | House Mirelen held thirty leagues of that border for four centuries |
| Who else is affected | Bellford; the Free City-States; Lysandra Mirelen; Bastian Hale's brokerage in Bellford |
| A stage | He masses regiments. Ambience: soldiers on the east road. Hook: Pike wants a rider sent east. |
| A step that can no longer happen | The party prevents the monster attack he was waiting for. He still wants to march; he finds another pretext. |
| If nobody stops it | In the operator's words: "there was a war, Stannard controls the eastern passes and half the country" |

## 4. How it runs

1. At the commit of a turn whose clock crossed into morning or into evening, the engine compares days and rolls dice for each running event's next stage. A met gate marks the stage ready. No model is called.
2. In the after-turn job, after the Scribe has filed the scene, the world GM model is asked one question for every ready stage and for every hook and lore change of a taken stage that has come due: given what is on record about the people and places this names, can it still happen as written. What the player narrated ranks above the plan, the lore and anything the world GM wrote (Fork 26). It answers holds or does not hold, with one line of reason.
3. A stage that holds is taken. A hook that holds is cleared for the scene. A lore change that holds is written into its lore entry.
4. A stage that does not hold is replaced. The world GM plays the actor and writes one new stage in its place, with what that stage gives, toward the same ending. The new stage keeps the old one's gate and waits for it again from the next check time. The old stage is kept, marked dropped with the reason. The operator is shown the change (old stage, reason, new stage) and can edit the new one or put the old one back. The event does not wait.
5. If, when a stage cannot happen, the actor would give up, wants something else, or is dead, the world GM resolves the event instead, with a consequence line.
6. A hook or lore change that does not hold when it comes due is dropped with the reason.
7. If a call errors, is refused or cannot be read, nothing is taken, cleared, written or replaced, everything stays as it was for the next run, and the warning is recorded. Nothing goes live unchecked.
8. A thing is checked once (Fork 24). After a hook has been cleared, the only filter left is the Director, which reports a hook the scene contradicts; the hook is then dropped with the Director's reason. An event with no course is not checked at all, as today.
9. The player's narration takes effect the same turn (Fork 28). When a narration line the player marked, or a narrator-mode turn of the player's, names a person or place a running event is about, the after-turn job of that turn has the world GM look at that event again: it continues, replaces the next stage, or resolves the event in the player's words and drops its open hooks. Nothing else triggers this look: not a name in a character's line, and not the Narrator model's prose.
10. Every world GM call is told that the player's narration and what the book has filed are true, and that what a character says is only what that character said.

Who closes what: the Director closes a hook, the tie it started in a scene, when the party has dealt with it; the consequence goes on record and the next stage's check reads it. The world GM resolves an event. For an event with no course the Director resolves it as today.

The limits on the world GM's part in step 4: it acts only after a stage has failed its check; it writes one stage for one stage; the gate, and so the odds the operator set, stays; the ending stays; no stage is skipped; every change is shown.

Approaches weighed for Fork 16, kept for the record: plain A, with no check (refused by the operator: "That's not a weakness that's a glaring hole"); B, a model words each taken stage at the time; C, a model decides each run (ruled out by Fork 15).

## 5. Data shape (proposed)

One system: the event is today's hook row, grown. `campaign_hooks` keeps its name; renaming it is churn with no gain in play. Nothing is migrated: every existing hook is already an event with an empty sheet and no course, and behaves as it does today until it has a sheet and a course.

Schema version 27 becomes 28 (`SchemaUpgrades.mjs:23`). New tables come from `schema.sql` on start; new columns on existing tables need a guarded step, as `brain_auto_apply` has (`SchemaUpgrades.mjs:195`, applied at 1398).

### 5.1 `campaign_hooks` (the event): existing columns kept, new columns added

| Column | Type | Meaning |
|---|---|---|
| `code`, `text`, `position` | as today | The sentence |
| `status`, `consequence`, `started_turn_seq`, `resolved_turn_seq` | as today | For an event with no course: the party's side, as today. For any event: `resolved` with its `consequence` means the event is over, however it ended. |
| `actor` | TEXT | Who is acting and what they want. Hidden. |
| `stakes` | TEXT | Why it matters. Hidden. |
| `affected` | TEXT | Who else is affected. Hidden. |
| `course_status` | TEXT | `none` (no course: today's hook), `draft` (written, not yet walked; see Fork 27), `running`, `stopped` (switched off by the operator) |

### 5.2 `campaign_event_stages` (the course)

| Column | Type | Meaning |
|---|---|---|
| `id`, `hook_id` (cascade), `position` | | `position` 1 is the first stage; unique per event among stages that are not dropped |
| `text` | TEXT | Hidden. What happens out of sight. |
| `gate` | TEXT | `day` or `roll` |
| `gate_day` | INTEGER NULL | For `day`: the campaign day number (scene state `day`). The engine has no months or dates. |
| `gate_odds` | INTEGER NULL | For `roll`: one in N, checked with `EncounterRoller.rollsOneIn` (`EncounterRoller.mjs:111`). No default. |
| `waits_for_operator` | INTEGER 0/1 | A stage the engine never takes by itself. Off unless the operator sets it (Fork 26). |
| `ready_day`, `ready_time`, `ready_turn_seq` | NULL until the gate is met | |
| `taken_day`, `taken_time`, `taken_turn_seq` | NULL until taken | Set when the check has passed |
| `replaces_stage_id` | TEXT NULL | The dropped stage this one was written in place of |
| `dropped_turn_seq`, `dropped_reason` | INTEGER NULL, TEXT NULL | Set when the stage failed its check and was replaced. A dropped stage is kept, with what it gave, so it can be put back. |

Stages are taken in order. A stage that is ready and not yet taken holds every later stage.

### 5.3 `campaign_event_effects` (what a stage gives)

| Column | Type | Meaning |
|---|---|---|
| `id`, `stage_id` (cascade), `position` | | |
| `kind` | TEXT | `ambience`, `hook` or `lore`. Ambience is stored and edited but not checked or delivered until the street-life dealer exists (Fork 25). |
| `term`, `aliases_json`, `everywhere` | TEXT, TEXT, INTEGER 0/1 | For `ambience` and `hook`: the place or person it is tied to, matched against the scene as a lore entry is (`GlossaryMatcher.matchesEntry`, `GlossaryMatcher.mjs:89`), or everywhere. |
| `glossary_entry_id`, `lore_field`, `lore_before` | TEXT NULL | For `lore`: the entry it changes, which part (definition, deep notes or secret notes), and the entry's text before the change, kept so the change can be undone. A lore change is how a lasting result is recorded, and it is the "do not contradict" line of guardrail 4: the Director reads it as it reads all lore. |
| `text` | TEXT | Surface wording for `ambience` and `hook`. For `lore`, the entry's new text. |
| `delay_days` | INTEGER | Days after the stage is taken before it comes due |
| `lasts_days` | INTEGER NULL | For `ambience` and `hook`: how long it can be met. NULL does not expire. |
| `cleared_turn_seq` | INTEGER NULL | The turn whose check passed it. For `lore`, the turn it was written into the entry. |
| `used_turn_seq` | INTEGER NULL | For `hook`: the turn the Director started it |
| `closed_turn_seq`, `consequence` | INTEGER NULL, TEXT NULL | For `hook`: the turn the Director closed it and how it ended |
| `dropped_turn_seq`, `dropped_reason` | INTEGER NULL, TEXT NULL | Set when it failed its check, or the Director reported it contradicted |

### 5.4 Columns on other tables

| Table | Column | Meaning |
|---|---|---|
| `campaigns` | `world_gm_enabled` INTEGER 0/1, 0 for existing campaigns | When 1: courses are walked and the Director no longer receives the secret premise. When 0: the campaign runs as today, except for the Narrator change in 6.4. Fork 22. |
| `campaigns` | `world_gm_check_times_json` | The times of day at which the check runs, as `TimeOfDay` values (`src/store/enums/TimeOfDay.mjs`). Morning and evening unless the campaign says otherwise; that default sits in the rules file beside `timeRollOdds` (`roleplay-rules.json`, read by `RuleDefaults.mjs:280`). |
| `campaigns.models_json` | slot `worldGm` | The model that plays the off-screen actors: checks what comes due, writes the replacing stage, resolves, and writes a sheet and a course. New entry in `CampaignModelSettings.#SlotNames` (`CampaignModelSettings.mjs:22`). |
| `turns` | `hooks_before_json` (existing) | Extended to carry progress: `status`, `consequence`, `course_status`, which stages exist and are live, each stage's `ready_*`, `taken_*` and `dropped_*`, each effect's `cleared_turn_seq`, `used_turn_seq`, `closed_turn_seq` and `dropped_*`. Sheets, stage wording, gates and odds written by the operator are not in it, so a hand edit is never rolled back. |

### 5.5 Enums and helpers

- New enums, one file each under `src/store/enums/`: `EventCourseStatus`, `EventStageGate`, `EventEffectKind`.
- `CampaignHookRoster.mjs` grows the pure parts: which check times the clock crossed between two clocks; the gate pass (takes events, the two clocks and `random`; marks stages ready; returns a record of each comparison and roll); what has come due for a clock; and the one function that says what of each event a party-facing model may see.
- A world GM service wired as the brain round service is (`TurnEngine.mjs:330`, `server.mjs:372`). The check: one call per run covers everything ready or due; for each item it is given the event's sentence and sheet, the item's text, and what is on record about the people and places the item names (the Scribe's facts picked with `StorySlice.build` and the world state picked with `#selectWorldStateForScene`, both of which take `namedText`, read as an all-seeing viewer, plus the turns the Scribe has not filed yet). The replacement: for a stage that did not hold, a second call is given the same record, the sheet, the course and the reason, and returns either one new stage with what it gives, or a resolution with a consequence line.
- The engine already has a piece of "the player always wins": when the player's text contradicts the campaign premise, the Scribe files a rule fact that starts "Player overrule:" (`PlayerOverrules.mjs:13`, `ScribeAnalyzer.mjs:266`), and those lines are handed to the Director, the Narrator and the cast (`TurnEngine.mjs:3432`). The world GM's calls are given the same lines.
- The waiting list is only the stages the operator has marked to wait (Fork 26). It is not a table: a stage with `ready_*` set and `taken_*` empty is waiting.
- The record of each gate pass, check, replacement and resolution goes into the turn's reply-log entry (`#logTurnSummary`, `TurnEngine.mjs:3034`).

## 6. Hook points

### 6.1 `src/engine/TurnEngine.mjs`

Events are hooks, so they already travel the whole path as `preHooks` and `nextHooks` (lines 641, 804 to 809, 1033, 5216, 5880 to 5886, 6665 to 6724, 6736 to 6776, 1591). `listCampaignHooks` returns each event with its stages and effects.

| # | Line | Today | Change |
|---|---|---|---|
| 1 | 5713 | Director options: `campaignHooks`, empty in a flashback | Unchanged call. What the Director is shown of each event comes from the roster's party-facing view (6.3). |
| 2 | 3264 to 3275 | `CampaignHookRoster.applyPlan` applies starts and resolves to the hook row | For an event with a course, a start or a close applies to the hook effect it names, not to the event |
| 3 | 5880 to 5886 | The adopted Director attempt yields `nextHooks` | Here, once per turn and never per attempt: if the turn's clock crossed a check time, run the gate pass with `this.#random` (line 448). Drop a hook the plan reports as contradicted. Nothing is taken or cleared here. |
| 4 | 4848 to 4870, after 5094 | `willRunSceneBrainRound` and its block in `#schedulePostTurnBookkeeping` | A `willRunWorldGm` flag, true when a stage is ready or an effect has come due, and a block placed after the Scribe and the world-state extract (lines 4918 and 4961). The block calls the check; takes, clears and writes lore; and for a stage that did not hold calls the replacement and stores the new stage or the resolution. The next turn already waits for this job (line 631), a delete is refused while it runs (line 1601), and a regenerate aborts it (line 690). Not run on a beat regenerate (`skipSceneBreakPasses`, line 1537) or in a flashback. |
| 5 | 330 to 447 | Constructor takes `brainRoundService` | Takes a world GM service, checked the same way |
| 7 | 5349 to 5406, 6744 | `PlayerMessageReader.read` turns the player's message into beats; a line marked `@:` or `@Narrator:` is a narration beat (`PlayerMessageReader.mjs:12`, 176 to 183) and a message of narration only resolves to `TurnMode.Narrator` (line 319) | The player's marked narration beats are passed to `#schedulePostTurnBookkeeping`. If one names a person or place a running event is about, `willRunWorldGm` is true for that event (Fork 28). An unmarked line never counts: with no player character the reader files unmarked lines as narration too (`PlayerMessageReader.mjs:280`, `GF-43`), so only explicitly marked beats and narrator-mode turns trigger. |
| 6 | 3034 | `#logTurnSummary` | Adds the gate, check, replacement and resolution record |

A flashback marks nothing ready (`inFlashback`). On a long time skip one stage per event at most becomes ready in a turn as drafted; Fork 23.

### 6.2 `src/store/SqliteStore.mjs`

| Line | Today | Change |
|---|---|---|
| 7951 to 8192 | Hook list, create, update, delete | Return and accept the sheet and `course_status`; sibling methods for stages and effects. Each write calls `#bumpChangeSeq` (sync has no table list and no triggers). |
| 11929 | `#replaceCampaignHooksInTx` restores a snapshot by deleting every hook row and inserting the snapshot's | **Trap:** a delete now cascades to the stages and effects. Restore must update rows in place and restore progress only. The same holds for the public `replaceCampaignHooks` (8192). |
| 6295 to 6315, 6378 to 6399 | The two delete methods restore hooks from `hooks_before_json` | Restore through the in-place path: undo a replacement (remove the stage the run wrote, bring the dropped one back), undo a resolution, and put back each changed lore entry from `lore_before` |
| 4981, 5219, 5396, 5485 | The four commit methods write `hooks_before_json` and apply `nextHooks` | The snapshot carries progress (5.4) |
| 7770, 7898 | Lore entry writes | Lore changes go through these |

Sync copies the whole database (`WorldSync.mjs:582`, `vacuumInto` at `SqliteStore.mjs:1279`). `deleteCampaign` relies on cascade (2197). There is no campaign export or clone to extend.

### 6.3 `src/engine/CampaignHookRoster.mjs`, `Director.mjs`, `MuseService.mjs`

| File and line | Today | Change |
|---|---|---|
| `CampaignHookRoster.mjs:46` | `formatDirectorBlocks` lists every unresolved hook by its sentence | An event with no course is listed by its sentence, as today. An event with a course is listed by its cleared hooks that match the scene and are within their window: not yet started under unused, started and not closed under active. Its sentence is not shown, since it can hold hidden intent (`H6`: "looking for a monster-crisis pretext"). |
| `Director.mjs:206` (used at 1102, 1349) | `CampaignHooksRule` lets the Director close an ignored hook with a consequence | An ignored event is not the Director's to close; it runs its course. The Director closes a hook only when the party has dealt with it in play. |
| `Director.mjs:192`, 53, 123, 145, 2045 to 2063, 2248 | Hook tags, format lines and parsing | One more tag: a hook the scene contradicts, with a line of reason |
| `Director.mjs:951`, 1139, 1381 | The secret premise is added to both prompts | Not added when `world_gm_enabled` is 1 |
| `Director.mjs:182` | The `<fact>` rule names `<secret_premise>` | Reworded for the case where the block is absent |
| `MuseService.mjs:353` | `selectCandidate` picks the player's suggested next move from the sentences of active and unused hooks | Reads the same party-facing view, so it never suggests from an event the party has not met or from a hidden sentence |

Ambience has no path into a scene in this build (Fork 25).

### 6.4 `src/engine/Narrator.mjs` (all campaigns, both types)

| Line | Today | Change |
|---|---|---|
| 242 to 246, 312 | Reads `campaign.secretPremise` and adds `<secret_premise>` | Removed |
| 82, 83 (used at 370, 382) | `SoloSecretRule`, `EnsembleSecretRule` name `<secret_premise>` | Reworded; the Solo rule keeps its line on private `<player>` details |

Lore secret notes still reach the Narrator today (`GlossaryMatcher.mjs:436`, `TurnEngine.mjs:4045`). Fork 20.

## 7. Seam matrix

| Seam | Producer | Consumer | Persistence, migration | Templates, importers, screens | Verification |
|---|---|---|---|---|---|
| The event and its sheet | The operator by hand; the world GM (slot `worldGm`); the Campaign Builder (`CampaignGeneratorService.mjs:255`) and the Zeta importer (`ZetaPlotStructurer.mjs:1068`) keep producing one-sentence events | The gate pass; the check; the party-facing view | 5.1 to 5.3; version 28; no row is migrated | The Story Hooks section becomes the events list (`GlossaryTab.mjs:812`, `InspectorDrawer.mjs:2827`, `CampaignModal.mjs:528`); the hook routes grow (`Router.mjs:4830`); `public/api.mjs:1650` | Roster tests with an injected `random`; store tests |
| The check, the replacement, the resolution | Ready stages and due effects; the record (Scribe facts, world state, unfiled turns) | The world GM service in the after-turn job | `taken_*`, `cleared_turn_seq`, `dropped_*`, `replaces_stage_id`, `status` `resolved` with `consequence` | The events screen shows each change: the dropped stage, the reason, the new stage, with edit and put-back | Service tests with a stubbed client: pass takes; fail replaces one stage for one, same gate; a resolution closes the event; an errored call changes nothing. Real play: a stage naming a person the record says is dead must not go live. |
| Hooks to the scene | Cleared hooks | The Director block; the Muse | `used_turn_seq`, `closed_turn_seq`, `consequence` | None | Prompt tests: a staged event shows its cleared hooks and not its sentence; nothing in a flashback |
| Lore changes | Taken stages | Every reader of lore, through `GlossaryMatcher` | `glossary_entries`; `lore_before` on the effect | The lore screens show the change as any edit | Store tests: written when due, restored on delete |
| Progress and undo | The gate pass; the check; the replacement; the operator's edit and put-back | Commit, delete and regenerate | `turns.hooks_before_json`, restored in place | `#applyTurnState` in `public/app.mjs:4274` | Delete and regenerate restore progress, undo a replacement, and leave wording alone |
| Secret premise | `campaigns.secret_premise` (unchanged field) | Director only when `world_gm_enabled` is 0; never the Narrator; Scribe and Muse as today (`ScribeAnalyzer.mjs:433`, `MuseService.mjs:696`) | None | `CampaignModal.mjs:793` unchanged | Prompt tests on both campaign types |
| Switch and check times | Campaign settings | `#executePipeline` | 5.4 | `CampaignModal.mjs`, the toggle at the top of its section | Store and HTTP tests |

Every test uses an isolated database. The proof on real play is the operator's: `H6` of *Finally Unsealed* given its sheet and course, played across a check time, read back from the reply log.

## 8. Not in this design

- The Campaign Builder, the Zeta importer and the world templates writing sheets and courses. They keep producing one-sentence events.
- The Scribe and the book pass. They keep reading hook rows and the secret premise as today.
- Moving secrets that belong to one character out of the secret premise and onto that character's card.
- Ambience reaching a scene (Fork 25).
- Any odds, counts, delays or time values.

## 9. Open forks (the operator's)

| Fork | Question | Recommendation |
|---|---|---|
| 16 | Approach | **Ruled: A with a check** |
| 17 | What becomes of today's hooks | **Ruled: one event, one sheet** |
| 18 | When the check runs | **Ruled: morning and evening, stored per campaign** |
| 19 | What happens when a step can no longer happen | **Ruled: the world GM plays the actor's next decision, one stage for one stage, and the event keeps moving; giving up, a new want or death resolves the event** |
| 24 | Things that stay live for days, and one-sentence events with no course | **Ruled: check once before going live** |
| 25 | Ambience before the street-life dealer exists | **Ruled: parked; the ambience kind stays in the schema** |
| 26 | Fork 15 guard 3, reopened by the operator: "So, what last steps wait for me?" | **Ruled: nothing waits; the player always wins.** The mark stays (`waits_for_operator`), off unless set. |
| 28 | When the player's narration takes effect on an event. As drafted, an event is looked at only when its next stage comes ready, which can be days away; until then its cleared hooks stay on offer and can contradict what the player just narrated. First proposal (any turn where the player's text names someone an event is about) refused by the operator: "Player sasy "Oh, Ramaro? yeah I remember him." or "Ramaro? Maybe he's happiliy married". That's *not a veto*. That's conversation with context." Corrected proposal, not ruled: only the player's narration is law. The engine already tells it apart: a line starting `@:` or `@Narrator:` is a narration beat, an unmarked line is the player character's beat (`PlayerMessageReader.mjs:12`, 176 to 183, 271), and a narrator-mode turn is narration throughout (`TurnMode.Narrator`). In the after-turn job of a turn where a narration beat of the player's names a person or place an event is about, the world GM looks at that event again and continues, replaces the next stage, or resolves it and drops its open hooks. The ordinary check is told the same: narration and what the book filed are true; what a character says is only what that character said. | **Ruled: only when the player triggers narration.** "If the AI narrates stuff, we don't hook it into the world GM. I'd just have to remember to call '@:" |
| 27 | How an event is born during play, and when its plan starts moving. The operator's example: in *That Wasn't the Plan* they cast Romaro out into the swamps; the world GM should play him surviving and growing into a villain. Nobody planned that event. Who writes its sentence (the operator, or the world GM when the record leaves an actor with unfinished business), and does its sheet and course need the operator's yes before it starts moving, as Fork 15 guard 1 said of a ladder. The operator, 2026-12-23: "the book writes it and the world GM can draw on it as "conflict material"", and "don't wait for the player", which points to the world GM starting events from the book by itself, with the player's narration as the veto afterwards. Options: A, only the operator starts an event (by hand, as a hook is added today) and the world GM writes its sheet and plan and plays it; B, the world GM also starts events itself: at a check time a roll with odds the operator sets per campaign, as the encounter odds are, decides whether it may look in the book for conflict material and start one event. In both, a new event's sheet and plan start moving without waiting, and the one-sentence events a campaign already has get their sheet and plan the same way when the world GM is switched on. Cost of B: the ending of an event the AI started has not been read by the operator before it moves; the controls left are the odds, the gates, the check and the player's narration. | B |
| 20 | Lore secret notes: do they also leave the Narrator, and does the Director keep them | Narrator loses them; the Director keeps them, since they describe the place it is staging. Cost: a secret note that states an event's secret still reaches the Director that way (Bellford's note: "targeted for annexation by Aldermere's General Henrik Stannard") until the operator moves it onto the event's sheet. |
| 21 | Solo campaigns: do they get courses. Solo campaigns run no Scribe (`CampaignTypeProfile.mjs:34`), so the check would have no filed record to read, only the transcript. | Not in the first build |
| 22 | With the switch on, the Director loses the whole secret premise. Anything in it that is not an event has to be written into the lore or onto a card first. Is the switch per campaign, as drafted, or for all campaigns at once | Per campaign |
| 23 | A long time skip. One stage per event per turn, as drafted; or as many stages as the crossed check times allow, each checked in turn inside the same job. | As many as the crossed check times allow: the operator sets odds per check, so dropping checks during a skip under-moves the world. |
