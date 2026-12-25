# World GM: events that move off-screen, and secrets kept from the writer

Status: Draft 12 (2026-12-24), a clean rewrite after the brainstorm. Every fork has a ruling (section 2). Section 7 was rewritten the same day after the operator ruled the lore notes into three boxes. Also ruled that day: the Director keeps the secret premise (R21), each character carries its known secrets (R22), and this design arrives third, after world defaults and scene styles (R23). Still open and listed in section 10: the *Finally Unsealed* migration, one measurement, the screens, Solo, and the shape of the known secrets. Not through the builder check. Not approved. No code is to be written from this draft.

Tracked as `RP #42` Forks 12 to 30 in `docs/RP-TUNING-LEDGER.md`, where each ruling is quoted in full, and as `GF-48` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`. Line numbers are for the working tree at `c6a2859`.

## 1. Why

1. **Nothing moves unless the Director moves it in the middle of a scene.** *Finally Unsealed* at turn 393, day 5, scene 39 has ten hooks: three active since turns 13, 27 and 182, none resolved, seven never started, every hook's text unchanged since the campaign was made (`GF-48`).
2. **A hook is one sentence and a status** (`schema.sql:383`). It has no actor, no stage and no ending. Only the Director changes one, with `<hook_start>` and `<hook_resolve>`, by its own judgement (`Director.mjs:206`).
3. **What an event needs is scattered.** For `H6` of *Finally Unsealed* (turn 288 Director prompt): who Stannard is sits on his character card, why the eastern border matters sits in Lysandra's background, who is affected sits in a lore secret note and in the secret premise, and what he is waiting for sits in the hook sentence. Where the event stands and what happens if nobody stops it are written nowhere.
4. **The secret premise is sent to the Narrator on every turn** (`Narrator.mjs:312`). In *Finally Unsealed* it is 4,594 characters at turn 288 and the reply used none of it.
5. **The operator's own case.** In a Zeta playthrough of *That Wasn't the Plan* they cast Romaro out into the swamps and wanted him to survive and grow into a villain; the tool kept forgetting it.

**Goal:** the world moves without the player, by characters who want things, and the player never has to keep it consistent by hand.

**Not goals:** Solo campaigns; ambience reaching a scene; the Campaign Builder writing plans; prose style.

**Would make this a failure even if it works:** a world that ends on a whim or turns every small thing into a plot; a dead man giving orders; an event that freezes whenever the party touches it; the operator having to approve or tend events during play; the player being overruled by anything the AI wrote.

## 2. Operator rulings

All from `RP #42`, 2026-12-23 and 2026-12-24.

| # | Ruling | Fork |
|---|---|---|
| R1 | The Narrator gets only what it narrates: the scene, what each person does, looks and voice. No wants, needs or secrets. The secret premise leaves the Narrator. | 12, 13 |
| R2 | A world GM holds the secrets and what moves off-screen, outside the Director. The Director is the scene manager. | 14 |
| R3 | The world GM plays the characters who are not in the scene. "It roleplays a scene, with the code, to make characters decide." The code decides when and whether; the world GM decides what, in character. | 19 |
| R4 | What moves is a ladder of steps taken in order. The engine decides whether a step is taken: by a day, or by a roll. No step is skipped. | 15 |
| R5 | Nothing from an event goes live until a model has checked it against the record. "This solves the problem of "Pike is dead. Pike tells his men to hunt you down"." A thing is checked once, before it goes live. | 16, 24 |
| R6 | One event, one sheet. "An event exists on its own because the world moves without the players. Ambience (soldiers on the road) and a hook (Pike asking for a rider) are just how that same event touches the scene. If the players ignore it, it still runs its course and changes the world's lore." | 17 |
| R7 | A lasting result is a lore change. The Director no longer closes an ignored event. The Director and the Muse are shown an event's cleared hooks, not its sentence. | 17 |
| R8 | The check runs when the clock crosses into morning and into evening. The times are stored per campaign. A long time skip runs every check it crosses. | 18, 23 |
| R9 | An event does not get stuck. When a step can no longer happen, the world GM plays the actor's next decision: one new step in its place, toward the same ending, and the event keeps moving. | 19 |
| R10 | A change of what the actor wants, giving up, or death "is literally "resolved"": the event closes with a consequence. | 19 |
| R11 | Nothing waits for the operator. "yes, don't wait for the player." | 26 |
| R12 | **The player always wins.** "the *player* narration is the law ... *player* always has the last say." It outranks an event's plan, the lore and anything the world GM wrote. | 26 |
| R13 | Only narration the player triggers is law: a line marked `@:` or `@Narrator:`, or a turn sent in narrator mode. A name in a character's line "is *not a veto*. That's conversation with context." What the AI narrates is not hooked into the world GM. | 28 |
| R14 | The world GM also starts events itself, from what the player did, with the six guardrails of 4.3. "Not every wink becomes a fight." | 27, 29 |
| R15 | Odds are set per campaign and start at "a conservative 75% of NOT happening": one in 4 at each check, for a look and for each step of a plan the world GM writes. Such a plan uses dice only, never a fixed day. | 29, 30 |
| R16 | Ambience is stored but not delivered until the street-life dealer of Forks 10 and 11 is built. | 25 |
| R17 | The running notes kept in lore secret notes are to be separated from real lore secrets. "they aren't lore secrets at all." Shape ruled 2026-12-24: three boxes, secret lore (Director and world GM), running notes and scene style (Director, Narrator and cast), with plain facts going into Content (section 7). | 20 |
| R18 | Solo is not in this design. "Solo needs a discussion for unique campaign types." | 21 |
| R19 | No per-campaign switch. *Finally Unsealed* is "the only migration we actually need, the rest are not important", and it is done together with the operator. | 22 |
| R20 | Anything seen or heard carries a travel delay and a window, in line with the genre's `Word` baseline (Fork 9). The Director gets surface facts, not the secret text. | pasted guardrails 3, 4 |
| R21 | The Director keeps the secret premise. It is sorted, not moved: plots in motion leave it and become events; what is left is standing secrets (the player's, the cast's, the factions'), read by the Director and the world GM and not by the Narrator. "I suppose your structure is acceptable" | 31 |
| R22 | "each character should have their "known secrets" appended ot them as well. In this is a good build." Read by the assistant as: a secret sits on the character it belongs to, with a list of who knows it, and each character is handed the secrets it knows. Shape not designed (section 10, item 7). | 31 |
| R23 | Order of arrival: "the first thing the needs to arrive is the world defaults, then the scene stryles, then the secrets/events/world moving". This design is the third piece. | operator 2026-12-24 |

Values the operator has given: check times morning and evening; one in 4 for a look; one in 4 for a step. No other number is set in this document.

## 3. The model

There is one kind of thing: an event. Today's hook is an event with nothing but its sentence.

| Part of an event | What it holds | Who reads it |
|---|---|---|
| The sentence | The event in one line, as a hook has today | The operator; the world GM. The Director only while the event has no plan yet. |
| The sheet | Who is acting and what they want. Why it matters. Who else is affected. | The world GM only |
| The plan | The actor's current way to what they want: stages in order, ending in what the world looks like if nobody stops it. Each stage has a gate. | The world GM only |
| What a stage gives | How the event touches the scene at that stage, each with a place or person, a delay and a window: **ambience** (seen or heard, asks nothing of the player) or a **hook** (a tie to the players, a thing that could happen). And the **lore changes** the stage makes. | Hooks reach the Director. Lore changes are read by every model, as lore is. Ambience is stored and waits (R16). |

What can happen to an event:
- **The party takes it up.** The Director starts one of its hooks when it fits; the player is free to ignore it.
- **It is ignored and runs its course.** Stage by stage it reaches its ending, which is written into the lore. It may touch the party or not.
- **A step can no longer happen.** The actor still wants what they want. The world GM plays their next decision and the event goes on another way.
- **It is resolved.** The ending is reached, or the actor gives up, wants something else, or is dead.
- **The player narrates it away.** One marked line, and the event is resolved in the player's words.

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

### 4.1 Each turn

1. **At the turn's commit**, for each check time the clock crossed (morning, evening): the engine compares days and rolls dice for each running event's next stage, and rolls once for a look (4.3). A met gate marks the stage ready. No model is called.
2. **In the after-turn job, after the Scribe has filed the scene**, the world GM is asked one question for every ready stage and for every hook and lore change of a taken stage that has come due: given what is on record about the people and places this names, can it still happen as written. It answers holds or does not hold, with one line of reason.
3. **Holds:** the stage is taken; the hook is cleared for the Director; the lore change is written into its lore entry.
4. **A stage does not hold:** the world GM plays the actor and writes one new stage in its place, with what it gives, toward the same ending. The new stage keeps the old one's gate and waits for it again from the next check time. The old stage is kept, marked dropped with the reason. The event does not wait.
5. **Or the actor is done:** if the actor would give up, wants something else, or is dead, the world GM resolves the event with a consequence line instead.
6. **A hook or lore change does not hold when it comes due:** it is dropped with the reason.
7. **A call fails** (error, refusal, unreadable answer): nothing is taken, cleared, written or replaced; everything stays as it was for the next run; the warning is recorded as the brain round's are (`TurnEngine.mjs:5084`). Nothing goes live unchecked.
8. **A long time skip** runs every crossed check time in order: gates and look roll, check, take or replace, then the next crossed time. An event can so move several stages, even to its ending, inside one skip. The skip is whatever the clock gate already accepts from the player's text (`SceneGate.mjs`).

The limits on step 4: only after a failed check; one stage for one stage; the gate stays, and with it the odds; the ending stays; no stage is skipped; every change is recorded and shown.

After a hook has been cleared, the only filter left is the Director, which reports a hook the scene contradicts; that hook is dropped with the Director's reason.

Who closes what: the Director starts and closes a hook, the tie it brought into a scene. The world GM resolves an event.

### 4.2 The player's word

1. Every world GM call is told: the player's narration and what the book has filed are true; what a character says is only what that character said. It is also given the "Player overrule" lines the Scribe already files when the player's text contradicts the premise (`PlayerOverrules.mjs:13`, `ScribeAnalyzer.mjs:266`, handed out at `TurnEngine.mjs:3432`).
2. On a turn where the player's own marked narration, or a narrator-mode turn of the player's, names a person or place a running event is about, the after-turn job has the world GM look at that event again the same turn. It continues, replaces the next stage, or resolves the event in the player's words and drops its open hooks.
3. Nothing else triggers that look: not a name in a character's line, not the Narrator model's prose, and not an unmarked line. With no player character the reader files unmarked lines as narration (`PlayerMessageReader.mjs:280`, `GF-43`), so only explicitly marked lines and narrator-mode turns count.

### 4.3 How an event starts

An event is added by the operator as a hook is today, comes from the Campaign Builder or the importer as a one-sentence hook, or is started by the world GM under these six guardrails:

1. **Only from what the player did.** The player character's actions and the player's marked narration, as the book filed them. Never from talk, from the Narrator model's prose, or from what other characters did to each other.
2. **A roll decides whether it looks at all.** One roll per check time with the campaign's look odds. At zero it never looks.
3. **It must point to the deed in the book and name who was left with a lasting reason to act:** a real loss, a grudge worth acting on, a debt. If it cannot, it starts nothing. "Nothing" is the expected answer.
4. **Each deed gets one look.** On a hit it reads what the player did since its last look, starts at most one event, and marks all of it looked at. A deed passed over is never looked at again. Without this, repeated rolls would in time turn every small thing into an event.
5. **One event per person.** Someone who already has a running event gets no second one.
6. **An event starts with the actor's first move.** Later stages follow the gates.

When the world GM writes a plan, every stage is gated by a roll with the campaign's step odds and never by a fixed day. The operator can change a stage's odds, or give it a day, by hand afterwards.

An event that has only its sentence gets its sheet and plan written by the world GM in the after-turn job of the next check time, and starts moving at once (R11). Until then it behaves as a hook does today.

With morning and evening checks, one in 4 gives a look every two in-game days on average, about one per 160 turns at the pace of *Finally Unsealed*, and a step every two in-game days. A look is not an event: guardrail 3 can answer nothing.

### 4.4 Approaches weighed

For Fork 16: plain A, the engine walks the ladder with no check (refused: "That's not a weakness that's a glaring hole"); B, a model words each taken stage at the time (does not cure a stale stage); C, a model decides each run with nothing written down (ruled out by Fork 15). For Fork 17: keeping hooks and turning them into ladders one by one, and replacing hooks with ladders, both dropped when the operator ruled a hook and an event are one thing. For a failed stage: stop and wait for the operator (refused: ""Stuck" is very rare even n games").

## 5. Data shape

One system: the event is today's hook row, grown. `campaign_hooks` keeps its name; renaming it is churn with no gain in play. No row is migrated by the schema change: every existing hook is already an event with an empty sheet and no plan.

Schema version 27 becomes 28 (`SchemaUpgrades.mjs:23`). New tables come from `schema.sql` on start; new columns on existing tables need a guarded step, as `brain_auto_apply` has (`SchemaUpgrades.mjs:195`, applied at 1398).

### 5.1 `campaign_hooks` (the event): existing columns kept, new columns added

| Column | Type | Meaning |
|---|---|---|
| `code`, `text`, `position` | as today | The sentence |
| `status`, `consequence`, `started_turn_seq`, `resolved_turn_seq` | as today | For an event with no plan: the party's side, as today. For any event: `resolved` with its `consequence` means the event is over, however it ended. |
| `actor` | TEXT | Who is acting and what they want. Hidden. |
| `stakes` | TEXT | Why it matters. Hidden. |
| `affected` | TEXT | Who else is affected. Hidden. |
| `course_status` | TEXT | `none` (only its sentence), `running`, `stopped` (switched off by the operator) |
| `origin_turn_seq` | INTEGER NULL | For an event the world GM started: the turn of the deed it points to (guardrail 3) |

### 5.2 `campaign_event_stages` (the plan)

| Column | Type | Meaning |
|---|---|---|
| `id`, `hook_id` (cascade), `position` | | `position` 1 is the first stage; unique per event among stages that are not dropped |
| `text` | TEXT | Hidden. What happens out of sight. |
| `gate` | TEXT | `day` or `roll`. The world GM writes `roll` only. |
| `gate_day` | INTEGER NULL | For `day`: the campaign day number (scene state `day`). The engine has no months or dates. |
| `gate_odds` | INTEGER NULL | For `roll`: one in N, checked with `EncounterRoller.rollsOneIn` (`EncounterRoller.mjs:111`). Copied from the campaign's step odds when the world GM writes the stage. |
| `waits_for_operator` | INTEGER 0/1 | A stage the engine never takes by itself. Off unless the operator sets it. |
| `ready_day`, `ready_time`, `ready_turn_seq` | NULL until the gate is met | |
| `taken_day`, `taken_time`, `taken_turn_seq` | NULL until taken | Set when the check has passed |
| `replaces_stage_id` | TEXT NULL | The dropped stage this one was written in place of |
| `dropped_turn_seq`, `dropped_reason` | INTEGER NULL, TEXT NULL | Set when the stage failed its check and was replaced. A dropped stage is kept, with what it gave, so it can be put back. |

Stages are taken in order. A stage that is ready and not yet taken holds every later stage.

### 5.3 `campaign_event_effects` (what a stage gives)

| Column | Type | Meaning |
|---|---|---|
| `id`, `stage_id` (cascade), `position` | | |
| `kind` | TEXT | `ambience`, `hook` or `lore`. Ambience is stored and edited but not checked or delivered (R16). |
| `term`, `aliases_json`, `everywhere` | TEXT, TEXT, INTEGER 0/1 | For `ambience` and `hook`: the place or person it is tied to, matched against the scene as a lore entry is (`GlossaryMatcher.matchesEntry`, `GlossaryMatcher.mjs:89`), or everywhere. |
| `glossary_entry_id`, `lore_field`, `lore_before` | TEXT NULL | For `lore`: the entry it changes, which part, and the entry's text before the change, kept so the change can be undone. |
| `text` | TEXT | Surface wording for `ambience` and `hook`. For `lore`, the entry's new text. |
| `delay_days` | INTEGER | Days after the stage is taken before it comes due (R20) |
| `lasts_days` | INTEGER NULL | For `ambience` and `hook`: how long it can be met. NULL does not expire. |
| `cleared_turn_seq` | INTEGER NULL | The turn whose check passed it. For `lore`, the turn it was written into the entry. |
| `used_turn_seq` | INTEGER NULL | For `hook`: the turn the Director started it |
| `closed_turn_seq`, `consequence` | INTEGER NULL, TEXT NULL | For `hook`: the turn the Director closed it and how it ended |
| `dropped_turn_seq`, `dropped_reason` | INTEGER NULL, TEXT NULL | Set when it failed its check, or the Director reported it contradicted |

### 5.4 Other tables

| Table | Column | Meaning |
|---|---|---|
| `campaigns` | `world_gm_check_times_json` | The times of day at which the check runs, as `TimeOfDay` values (`src/store/enums/TimeOfDay.mjs`). Morning and evening unless the campaign says otherwise. |
| `campaigns` | `world_gm_event_odds` INTEGER | One in N at each check time that the world GM may look for a new event. 4 unless the campaign says otherwise; zero means never. |
| `campaigns` | `world_gm_step_odds` INTEGER | One in N at each check time for a stage of a plan the world GM writes. 4 unless the campaign says otherwise. |
| `campaigns` | `world_gm_looked_to_seq` INTEGER | The last turn the world GM has looked at for new events |
| `campaigns.models_json` | slot `worldGm` | The model that plays the off-screen actors. New entry in `CampaignModelSettings.#SlotNames` (`CampaignModelSettings.mjs:22`). |
| `turns` | `hooks_before_json` (existing) | Extended to carry progress: each event's `status`, `consequence` and `course_status`; which stages exist and are live; each stage's `ready_*`, `taken_*` and `dropped_*`; each effect's `cleared_turn_seq`, `used_turn_seq`, `closed_turn_seq` and `dropped_*`; and `world_gm_looked_to_seq`. Sheets, stage wording, gates and odds the operator wrote are not in it, so a hand edit is never rolled back. |

The three defaults sit in the rules file beside `timeRollOdds` (`roleplay-rules.json`, read by `RuleDefaults.mjs:280`). To quiet the world GM in one campaign, both odds are set to zero.

There is no switch. Whether a campaign has a world GM follows its type, as the brain round does: a new flag in `CampaignTypeProfile.mjs` (lines 16 and 34), on for ensemble, off for Solo (R18, R19).

### 5.5 Enums and helpers

- New enums, one file each under `src/store/enums/`: `EventCourseStatus`, `EventStageGate`, `EventEffectKind`.
- `CampaignHookRoster.mjs` grows the pure parts: which check times the clock crossed between two clocks; the gate pass (takes events, the two clocks, the odds and `random`; marks stages ready; rolls for a look; returns a record of each comparison and roll); what has come due for a clock; and the one function that says what of each event a party-facing model may see.
- A world GM service, wired as the brain round service is (`TurnEngine.mjs:330`, `server.mjs:372`). Its calls: the check; the replacement or resolution for a stage that did not hold; the look for a new event; the sheet and plan for an event that has only its sentence; the look again on the player's narration. For each it is given the event, what is on record about the people and places named (the Scribe's facts picked with `StorySlice.build` and the world state picked with `#selectWorldStateForScene`, both of which take `namedText`, read as an all-seeing viewer), the turns the Scribe has not filed yet, the campaign's premise and secret premise, and the player overrule lines. It answers in tags parsed as every other role's are.
- The record of each gate pass, roll, check, replacement, resolution and look goes into the turn's reply-log entry (`#logTurnSummary`, `TurnEngine.mjs:3034`).

## 6. Hook points

### 6.1 `src/engine/TurnEngine.mjs`

Events are hooks, so they already travel the whole path as `preHooks` and `nextHooks` (lines 641, 804 to 809, 1033, 5216, 5880 to 5886, 6665 to 6724, 6736 to 6776, 1591). `listCampaignHooks` returns each event with its stages and effects.

| # | Line | Today | Change |
|---|---|---|---|
| 1 | 5713 | Director options: `campaignHooks`, empty in a flashback | Unchanged call. What the Director is shown of each event comes from the roster's party-facing view (6.3). |
| 2 | 3264 to 3275 | `CampaignHookRoster.applyPlan` applies starts and resolves to the hook row | For an event with a plan, a start or a close applies to the hook effect it names, not to the event |
| 3 | 5880 to 5886 | The adopted Director attempt yields `nextHooks` | Here, once per turn and never per attempt: for each check time the clock crossed, run the gate pass with `this.#random` (line 448). Drop a hook the plan reports as contradicted. Nothing is taken or cleared here. |
| 4 | 5349 to 5406 | `PlayerMessageReader.read` turns the player's message into beats; a line marked `@:` or `@Narrator:` is a narration beat (`PlayerMessageReader.mjs:12`, 176 to 183) and a message of narration only resolves to `TurnMode.Narrator` (line 319) | The player's explicitly marked narration is kept for the after-turn job (4.2) |
| 5 | 6744, 4689 | `#schedulePostTurnBookkeeping` is called after the commit | Receives the gate record and the player's marked narration |
| 6 | 4848 to 4870, after 5094 | `willRunSceneBrainRound` and its block | A `willRunWorldGm` flag, true when a stage is ready, an effect has come due, the look roll hit, an event has only its sentence at a check time, or the player's marked narration names what a running event is about. Its block is placed after the Scribe and the world-state extract (lines 4918 and 4961). The next turn already waits for this job (line 631), a delete is refused while it runs (line 1601), and a regenerate aborts it (line 690). Not run on a beat regenerate (`skipSceneBreakPasses`, line 1537), in a flashback, or in a campaign whose type has no world GM. |
| 7 | 330 to 447 | Constructor takes `brainRoundService` | Takes a world GM service, checked the same way |
| 8 | 3034 | `#logTurnSummary` | Adds the record of 5.5 |

### 6.2 `src/store/SqliteStore.mjs`

| Line | Today | Change |
|---|---|---|
| 7951 to 8192 | Hook list, create, update, delete | Return and accept the sheet and `course_status`; sibling methods for stages and effects. Each write calls `#bumpChangeSeq` (sync has no table list and no triggers). |
| 11929 | `#replaceCampaignHooksInTx` restores a snapshot by deleting every hook row and inserting the snapshot's | **Trap:** a delete now cascades to the stages and effects. Restore must update rows in place and restore progress only. The same holds for the public `replaceCampaignHooks` (8192). |
| 6295 to 6315, 6378 to 6399 | The two delete methods restore hooks from `hooks_before_json` | Restore through the in-place path: undo a replacement (remove the stage the run wrote, bring the dropped one back), undo a resolution, remove an event the run started, and put back each changed lore entry from `lore_before` |
| 4981, 5219, 5396, 5485 | The four commit methods write `hooks_before_json` and apply `nextHooks` | The snapshot carries progress (5.4) |
| 7770, 7898 | Lore entry writes | Lore changes go through these |

Sync copies the whole database (`WorldSync.mjs:582`, `vacuumInto` at `SqliteStore.mjs:1279`). `deleteCampaign` relies on cascade (2197). There is no campaign export or clone to extend.

### 6.3 `CampaignHookRoster.mjs`, `Director.mjs`, `MuseService.mjs`

| File and line | Today | Change |
|---|---|---|
| `CampaignHookRoster.mjs:46` | `formatDirectorBlocks` lists every unresolved hook by its sentence | An event with no plan is listed by its sentence, as today. An event with a plan is listed by its cleared hooks that match the scene and are within their window: not yet started under unused, started and not closed under active. Its sentence is not shown, since it can hold hidden intent (`H6`: "looking for a monster-crisis pretext"). |
| `Director.mjs:206` (used at 1102, 1349) | `CampaignHooksRule` lets the Director close an ignored hook with a consequence | An ignored event is not the Director's to close; it runs its course. The Director closes a hook only when the party has dealt with it in play. |
| `Director.mjs:192`, 53, 123, 145, 2045 to 2063, 2248 | Hook tags, format lines and parsing | One more tag: a hook the scene contradicts, with a line of reason |
| `Director.mjs:951`, 1139, 1381 | The secret premise is added to both prompts | Unchanged (R21) |
| `Director.mjs:182` | The `<fact>` rule names `<secret_premise>` | Unchanged (R21) |
| `CampaignGeneratorService.mjs:283`, `ZetaPlotStructurer.mjs:144` | The generator and the importer are told to write hidden secrets, private motivations and "unrevealed plot truths" or "plot twists" into the secret premise | Reworded to standing secrets only; a plot in motion is written as an event (R21). Wording comes with the plan. |
| `MuseService.mjs:353` | `selectCandidate` picks the player's suggested next move from the sentences of active and unused hooks | Reads the same party-facing view, so it never suggests from an event the party has not met or from a hidden sentence |

### 6.4 `src/engine/Narrator.mjs`

| Line | Today | Change |
|---|---|---|
| 242 to 246, 312 | Reads `campaign.secretPremise` and adds `<secret_premise>` | Removed |
| 82, 83 (used at 370, 382) | `SoloSecretRule`, `EnsembleSecretRule` name `<secret_premise>` | Reworded; the Solo rule keeps its line on private `<player>` details |

## 7. Lore notes: three boxes (R17)

Ruled by the operator on 2026-12-24. Their shape: "1. Secret Lore (only Director and GM) - stuff that's absolute secret 2. Running notes (narrator, characters) - not secret, guidance on world 3. Scene Style notes - narrator only? to steer scenes". Approved with two changes the assistant put: scene style goes to the Director, the Narrator and the cast, and running notes hold instructions only, with plain facts going into Content. "Yes, approved."

What the field is today: a lore entry has three texts, Content (everyone), Deep notes (characters with the right knowledge, plus the Director and the Narrator) and Secret notes. The lore screen labels the third "Secret Notes (optional — Director & Narrator only)" (`GlossaryTab.mjs:269`), the models see it as a line that starts "Secret: " (`GlossaryMatcher.mjs:26`), and the lore generator is told to write "optional GM/Narrator-only hidden facts" into it (`CampaignGeneratorService.mjs:876`).

What is in it, read in full on 2026-12-24: in `world-template-seeds.json` there are 34 secret notes across six templates and none is a hidden fact. Most say how to run or write something ("Anchor every tavern tab, inn stay, bribe, and equipment repair to the one-day-wage-buys-one-night-lodging baseline"; "Emphasize stamina, weight of armor, weapon draw, rain-soaked bowstrings, and arrow counts during fights"; "Keep True Dragons mythic and terrifying; never treat them as routine mid-tier dungeon fodder"). Ten are plain facts of the world that its people would know ("Guild cards serve as practical travel papers at city gates"; "Mages are both respected and feared"), hidden from the cast only by the field they sit in. Each note is sorted in 7.3. A campaign's own secret note can be a real secret (Bellford's in *Finally Unsealed*: "targeted for annexation by Aldermere's General Henrik Stannard").

So one field labelled secret carries guidance, misfiled common facts and real secrets. Under R1 the Narrator loses secrets; without a split it would lose its guidance with them.

### 7.1 The boxes

| Box | Holds | Sent to |
|---|---|---|
| Content (exists) | What the thing is; plain facts its people know | Everyone |
| Deep notes (exists) | What only some know | Characters with the right knowledge; the Director; the Narrator; the world GM |
| Running notes (new) | How the world works and how its people act, worded as an instruction | The Director, the Narrator, the cast, the world GM |
| Scene style (new) | How a scene with this in it is written | The Director, the Narrator, the cast |
| Secret notes (exists) | What is true and hidden | The Director and the world GM |

The test between the two new boxes: "how people in this world act" is a running note; "how the scene is written" is scene style. The operator's *Everyday Ecstasy* line is half of each ("some being bored, some having fun, and some amused by it" is how people act; "mundane and every day" is how it is written).

Why the cast gets scene style: each main character writes its own narration (`CharacterBrain.mjs:441`, paragraph targets at 334 to 338), so a style the Narrator alone has is broken by the next paragraph.

Why two new boxes when their readers are nearly the same: the scene-type style sheets (`RP #42` Fork 3, not ruled) would choose style by the kind of scene, and one shared box would need splitting again then.

What a box on a lore entry cannot do: a note is sent when its entry is always-on or its word is mentioned (`GlossaryMatcher.mjs:317-318`), not because the scene is a fight. Choosing style by kind of scene stays with Fork 3.

Who reads lore today: the Director in both campaign types (`Director.mjs:1208`, 1453), the ensemble Narrator with secrets (`TurnEngine.mjs:4045`), the Solo Narrator with secrets (3862), a character without them (4544).

### 7.2 What changes

1. `glossary_entries` gains `running_notes` and `scene_style_notes`, text, empty by default. The table's rule that an entry must hold some text counts the two new boxes, so an entry can be a note alone (the *Everyday Ecstasy* note is an always-on entry with no Content). Changing that rule rebuilds the table, as the last change to it did (`SchemaUpgrades.mjs:202-230`). Which schema version each build step takes is the plan's to settle.
2. Template entries gain `runningNotes` and `sceneStyleNotes` (`WorldTemplate.mjs:76`). Templates keep their entries as JSON, so the library's table does not change.
3. `GlossaryMatcher.mjs`: the Director gets all five texts. The Narrator gets Content, Deep notes, running notes and scene style, and no secret notes (line 436). A character gets Content, Deep notes it has the knowledge for, running notes and scene style; an entry with no Content and no Deep notes for that character is skipped today (line 262) and is kept when it has a running or style note. The world GM gets Content, Deep notes, running notes and secret notes. The matcher's own check that an entry holds some text (lines 215 to 221) counts the new boxes. Running notes are shown as "Guidance: " and scene style as "Scene style: "; secret notes keep "Secret: ".
4. The seed file: the 34 notes are sorted as in 7.3. A note sorted to Content is added to the end of its entry's Content, unchanged.
5. Built-in templates already in a library are not changed by the seed file; they are seeded only when missing (`LibraryStore.mjs:227-232`). The Library's existing reset of the starter templates (`LibraryView.mjs:981`, `overwriteExisting: true`) brings them up to date and overwrites any hand edit to those six.
6. Campaigns: no mover is built. *Finally Unsealed* is the only campaign that matters (R19); its entries are sorted in the pass done with the operator, by hand on the lore screen or by SQL the operator runs. This replaces the exact-match mover of the earlier shape.
7. Screens: the three lore screens (`GlossaryTab.mjs:2144`, `BuilderWorldSection.mjs:1759`, `WorldTemplateEditor.mjs:2366`) get the two boxes, and the Secret box's label (`GlossaryTab.mjs:269`) names its new readers. `BuilderDraftState.mjs`, `public/api.mjs` and `public/app.mjs` carry the two fields.
8. The lore generator (`CampaignGeneratorService.mjs:876`) and the Zeta importer (`ZetaPlotStructurer.mjs`) are told what each of the three boxes is for, with two new optional tags, so guidance stops landing in the secret box. The wording comes with the plan, for the operator's approval.

### 7.3 The 34 template notes, sorted

Proposed by the assistant for the operator to correct: 16 to running notes, 8 to scene style, 10 to Content.

| # | Entry | Note begins | Box |
|---|---|---|---|
| 1 | `gmf-world-standard` | Keep scenes anchored in physical scarcity | Scene style |
| 2 | `gmf-coinage-wages` | Anchor every tavern tab | Running notes |
| 3 | `gmf-law-medicine-magic` | Injuries should linger unless treated | Running notes |
| 4 | `gmf-adventurer-merchant-guilds` | Low-rank adventurers barely out-earn day laborers | Content |
| 5 | `gmf-mercenary-thief-guilds` | Keep underworld contacts cautious and transactional | Running notes |
| 6 | `gmf-steel-bows-combat` | Emphasize stamina, weight of armor | Scene style |
| 7 | `gmf-incantation-magic` | Mages are both respected and feared | Content |
| 8 | `gmf-alchemy-healing` | Cheap frontier potions may have bitter side effects | Content |
| 9 | `gmf-settlements-lodging` | Match available goods and inn quality | Running notes |
| 10 | `gmf-races-social-friction` | Treat cultural norms, regional prices | Scene style |
| 11 | `gde-guild-ranks` | Requests scale from local herb gathering | Content |
| 12 | `gde-mana-barriers` | Track mana strain in prolonged fights | Running notes |
| 13 | `gde-coinage-gear` | Keep magical tools costly | Running notes |
| 14 | `gde-elemental-matchups` | Reward creative elemental interplay | Running notes |
| 15 | `gde-light-dark-sorcery` | Keep Light rare and prized | Running notes |
| 16 | `gde-familiars-summoning` | Familiars are living assets | Running notes |
| 17 | `gde-dungeons-cores-traps` | Differentiate specialist precision | Running notes |
| 18 | `gde-knights-mage-circles` | Salaried knights hold legal authority | Content |
| 19 | `gde-adventurers-inn-board` | Use the inn and bulletin board | Scene style |
| 20 | `gde-goblin-orc-undead` | Without a Shaman or Lord, goblins fight | Content |
| 21 | `gde-wyverns-dragons` | Keep True Dragons mythic and terrifying | Scene style |
| 22 | `gde-races-factions` | Elven kin-protection is fierce | Content |
| 23 | `mtm-mana-barriers` | Enforce mana depletion | Running notes |
| 24 | `mtm-elemental-matchups` | Let tactical matchups shape duels | Running notes |
| 25 | `mtm-light-dark-sorcery` | Highlight the rarity of Light and Dark mentors | Scene style |
| 26 | `mtm-familiars-summoning` | Track familiar mana draw | Running notes |
| 27 | `mmg-commissions-cards` | Guild cards serve as practical travel papers | Content |
| 28 | `mmg-grade-ladders` | Mercenary reliability is never assumed | Content |
| 29 | `mmg-noble-beastfolk` | Noble Guild parlors are prime venues | Content |
| 30 | `mbe-forest-woodland` | Scale threat strictly with depth | Running notes |
| 31 | `mbe-ocean-coastal` | Anchor maritime encounters in water depth | Scene style |
| 32 | `mbe-ruins-caves-labyrinths` | Differentiate friendly vs hostile rival delvers | Scene style |
| 33 | `mfm-marriage-contracts` | Treat betrothals, dowries, and household upkeep | Running notes |
| 34 | `mfm-polygyny-household-rank` | Reflect household rank subtly | Running notes |

Once out of the secret box, all 34 reach the cast. Two carry something half-hidden and are the operator's to check: note 27 ("unofficial Thief Guild members must maintain cover identities") and note 5 ("guards and thieves often share quiet arrangements in slum wards").

### 7.4 Not part of it

Rewording any note. Deciding which of *Finally Unsealed*'s real secrets belong on an event's sheet. Choosing style by the kind of scene (Fork 3).

It does not depend on the world GM and can be built on its own, except the world GM's own reading of lore, which comes with the world GM.

## 8. Seam matrix

| Seam | Producer | Consumer | Persistence, migration | Templates, importers, screens | Verification |
|---|---|---|---|---|---|
| The event, its sheet and plan | The operator by hand; the world GM (slot `worldGm`); the Campaign Builder (`CampaignGeneratorService.mjs:255`) and the Zeta importer (`ZetaPlotStructurer.mjs:1068`) keep producing one-sentence events | The gate pass; the check; the party-facing view | 5.1 to 5.3; version 28; no row is migrated | The Story Hooks section becomes the events list (`GlossaryTab.mjs:812`, `InspectorDrawer.mjs:2827`, `CampaignModal.mjs:528`); the hook routes grow (`Router.mjs:4830`); `public/api.mjs:1650` | Roster tests with an injected `random`; store tests |
| The check, the replacement, the resolution | Ready stages and due effects; the record (Scribe facts, world state, unfiled turns) | The world GM service in the after-turn job | `taken_*`, `cleared_turn_seq`, `dropped_*`, `replaces_stage_id`, `status` `resolved` with `consequence` | The events screen shows each change: the dropped stage, the reason, the new stage, with edit and put-back | Service tests with a stubbed client: pass takes; fail replaces one stage for one, same gate; a resolution closes the event; a failed call changes nothing. Real play: a stage naming a person the record says is dead must not go live. |
| The player's word | The player's marked narration; the Scribe's player overrule lines | The world GM service | Resolution and dropped hooks, as above | None | Engine tests: a marked line naming an event's actor triggers the look; the same name in an unmarked line does not; a narrator-mode turn does |
| Starting an event | The look roll; the player's deeds in the book | The world GM service | A new `campaign_hooks` row with `origin_turn_seq`; `world_gm_looked_to_seq` | The events screen marks an event the world GM started | Tests: no look on a miss; at most one event per hit; a deed is not looked at twice; no second event for the same person |
| Hooks to the scene | Cleared hooks | The Director block; the Muse | `used_turn_seq`, `closed_turn_seq`, `consequence` | None | Prompt tests: an event with a plan shows its cleared hooks and not its sentence; nothing in a flashback |
| Lore changes | Taken stages | Every reader of lore, through `GlossaryMatcher` | `glossary_entries`; `lore_before` on the effect | The lore screens show the change as any edit | Store tests: written when due, restored on delete |
| Progress and undo | The gate pass; the world GM's calls; the operator's edit and put-back | Commit, delete and regenerate | `turns.hooks_before_json`, restored in place | `#applyTurnState` in `public/app.mjs:4274` | Delete and regenerate restore progress, undo a replacement, remove an event the run started, and leave wording alone |
| Secret premise | `campaigns.secret_premise` (unchanged field) | The world GM; the Scribe and the Muse as today (`ScribeAnalyzer.mjs:433`, `MuseService.mjs:696`); the Director in both campaign types as today (R21); never the Narrator | None | `CampaignModal.mjs:793` unchanged | Prompt tests on both campaign types |
| Check times and odds | Campaign settings; the rules file defaults | The gate pass | 5.4 | `CampaignModal.mjs`, beside the encounter odds | Store and HTTP tests |
| Lore notes in three boxes | The operator on the lore screens; the seed file; the lore generator and the Zeta importer | `GlossaryMatcher`, for the Director, the Narrator, the cast and the world GM, each with the boxes of 7.1 | Two new columns on `glossary_entries` and a rebuilt text rule; two new keys on template entries; no mover in campaigns | The three lore screens; the Library's reset of starter templates; the generator's and importer's instructions | Matcher tests per reader (the Narrator gets no secret note; a character gets a note-only entry); a seed check that no template secret note is left and each of the 34 sits in its box of 7.3 |

Every test uses an isolated database. The proof on real play is the operator's.

## 9. Order of building (for the plan to settle)

The operator's order of arrival (R23): world defaults first, then scene styles, then this design. World defaults are the genre baselines and the street-life dealer (`RP #42` Forks 9 to 11) and need a design of their own. The assistant's placement, for the operator to correct: step 2 below, the lore notes in three boxes, belongs with scene styles, since the scene style box is the first part of them; the rest of this list is the third piece.

Each step ships both sides of its seams.

1. The Narrator loses the secret premise (6.4). Stands alone.
2. Lore notes in three boxes (section 7). Stands alone.
3. The event's data and screens: sheet, stages, effects, edited by hand; the party-facing view for the Director and the Muse; the in-place snapshot restore.
4. The gate pass and the check: stages taken, hooks cleared, lore written.
5. The replacement and the resolution.
6. The player's word.
7. The world GM starting events, and writing the sheet and plan for a one-sentence event.
8. *Finally Unsealed*.

## 10. Still open

| # | Item | State |
|---|---|---|
| 1 | The shape of the lore notes split (section 7) | Ruled 2026-12-24. The sort of the 34 template notes (7.3) is the assistant's and waits for the operator's corrections. |
| 2 | The *Finally Unsealed* migration | To be done together with the operator. Not designed. It needs a read of the campaign's secret premise, events, lore and cards. Already visible: its ten events need sheets and plans written from where the story stands at turn 393; its lore notes need the split of section 7; and its secret premise holds cast secrets the Director stages from today (Taryn's, House Mirelen's, Clara Veren's), which stay there under R21, while each plot in it is cut out as it becomes an event. A way to have the world GM write a campaign's sheets and plans on request, so the pass can be read before the campaign is played, is likely needed for it. |
| 3 | How much there is to read between two looks (guardrail 4) | Unknown, to measure on *Finally Unsealed* before the build |
| 4 | Where a new campaign's cast secrets live once the Director no longer gets the secret premise. The Campaign Builder writes them into the secret premise today. | Examined 2026-12-24 and put to the operator; not ruled. The secret premise is one box with three kinds of text, as the lore secret notes were: the player's own secrets (the generator asks for "hidden GM/player secrets", `CampaignGeneratorService.mjs:283`), standing secrets of cast and factions, and plots in motion. The Director is given each cast member's short summary only (`Director.mjs:1267-1274`), so the secret premise is where it learns a cast secret today. The assistant's proposal: plots become events (world GM only); standing secrets the Director must respect live in lore secret notes, which it reads when the person or place is in the scene (always-on for the player character's own); the secret premise stays as the world GM's background, read also by the Scribe and the Muse as today. That the Director loses the secret premise was the assistant's design in the drafts and has not been ruled in so many words; the operator's three boxes give lore secrets to "Director and GM". Asked "You sure that would be the correct shape?", the assistant withdrew that proposal the same day: a cast secret would sit in two places (the character's card and a lore entry); the Director's lore is matched only against the player's message, the location, the last situation line, walk-on details and recent turns' text (`Director.mjs:986-1040`), so a cast member present but not named lately would not bring their secret; and a lore secret note cannot say which characters know it. Proposed in its place, not ruled: the secret premise is sorted, not moved. Plots in motion leave it and become events; what is left is standing secrets, which the Director keeps reading every turn, with the world GM, and the Narrator does not. If ruled, 6.3's change at `Director.mjs:951` and 182 is dropped, the seam matrix's secret premise row names the Director in both campaign types, and this item closes. |
| 5 | The screens: the events list, an event's sheet and plan, the record of changes | Not designed; to be shown as mock-ups. They must let the operator read and correct a sheet and plan the world GM wrote ("We need to review them anyway", 2026-12-24). |
| 6 | Solo campaigns and the unique campaign types | A discussion of its own (R18) |
| 7 | Each character's known secrets (R22) | Ruled in 2026-12-24 as part of this build; shape not designed. Already in code and to build on: a character's hidden features carry a list of who knows them (`CharacterCard.mjs:12`, 17; table `character_hidden_feature_knowers`), and a lore entry's Deep notes carry `knownBy`. To settle: where a secret is written, how its knowers are listed, how it reaches the character's own mind, the knowers, the Director and the world GM, and what of the secret premise moves onto characters. |

Item 4 was closed by R21 on 2026-12-24: cast secrets stay in the secret premise, which the Director keeps; the text in that row is kept as the record of how it was reached.

## 11. Calls made in this rewrite, for the operator to check

Calls 1 to 5 were put to the operator on 2026-12-24 and all stand.

1. The Narrator loses the secret premise in Solo campaigns too, and the Solo Director keeps it. Operator: "yes".
2. An event that has only its sentence gets its sheet and plan at the next check time, without being asked. Operator: "Yes? We need to review them anyway". Read by the assistant as: it is written unasked and does not wait (R11), and the events screen must let the operator read and correct what was written (section 10, item 5).
3. `course_status` has no "draft" state, since nothing waits for approval. Operator: "yeah I guess".
4. To quiet the world GM in one campaign, both odds go to zero; there is no other off switch. Operator: "yes".
5. An event the world GM started records the turn of the deed it points to, so the operator can see why it exists. Operator: "ok."

Calls made in section 7 on 2026-12-24. Call 6 was told to the operator beside call 1 and follows from it; calls 7 to 9 were put the same day and not answered; call 10 was not put. All five are for the operator's read at approval.

6. The Narrator loses lore secret notes in Solo campaigns too; the Director runs in Solo and keeps them. This joins call 1.
7. No mover is built for campaigns; *Finally Unsealed*'s lore is sorted in the pass done with the operator.
8. Built-in templates already in the library are brought up to date by the Library's existing reset of starter templates, which overwrites hand edits to those six.
9. The lore generator and the Zeta importer are told about the three boxes; the wording comes with the plan.
10. The models see running notes as "Guidance: " and scene style as "Scene style: ". The world GM gets running notes and no scene style.
