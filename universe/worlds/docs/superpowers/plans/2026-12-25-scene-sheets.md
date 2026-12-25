# Scene Sheets - Implementation Plan

**Date:** 2026-12-25
**Goal:** The seven scene-type texts say how to write a kind of scene (rhythm, what carries it, how people talk, what to write when it drifts) in place of lists of things to describe; the Director's line per type says when to pick it; the type "none" stands for plain conversation and sends a text of its own.
**Spec:** `docs/superpowers/specs/2026-12-25-scene-sheets-design.md` (Draft 3, approved by the operator 2026-12-25). Where this plan differs from the design, the plan wins.
**Status:** written by the assistant 2026-12-25. **Approved by the operator 2026-12-25 ("Go.").** Adversarial plan review (Opus) the same hour: no blocker in the design; two mediums and a list of wordings, folded in ("Corrections after the adversarial plan review"). **Built, reviewed and handed off as commit-ready 2026-12-25.**

All paths are relative to `/var/www/demo_stuff/universe/worlds/`. Line numbers are for the working tree at commit `70bb8c8` plus the uncommitted Task 4 of the written-lines plan; the builder finds places by name.

## Rulings this plan inherits

- **Wave 3 F9 (operator, 2026-12-07):** a scene style steers "mood and texture only — never brevity or stalling". No text below asks for short replies, for slowing, or for holding back. `tests/rule-defaults.test.mjs` guards it with `ForbiddenStylePatterns`; that guard is widened to all eight texts (Task 1).
- **The stage note's own line** (`ToneBlock.Settings.LengthHierarchyLine`): scene style never overrides how much the turn asks for. No text below names an amount.
- **Operator, 2026-12-25:** "the guide is less of a "describe this list of things" and more "speak in this manner". And 'none' is a valid value. none is plain conversation. So if I open a chat with you and say "hi", you'd respond "hello". Same for the roleplayer".
- **Not changed:** the 19 rules tagged to scene types (`src/store/roleplay-rules.json`), who receives a sheet, how a sheet is stored and edited, the screens.

## Names fixed by this plan

- `SceneStyle.Defaults`: same seven keys, new texts S1 to S7.
- `SceneStyle.PlainText`: new frozen string, S8. Not a key of `Defaults`, not in `EditableValues`, not stored, not editable.
- `SceneStyle.LegacyDefaults`: today's seven texts appended LAST in each type's list; new lists for `combat`, `travel`, `investigation` (tests index the existing entries from the front).
- `Director.Settings.StyleDescriptions`: same eight keys, new lines L1 to L8.

## The texts (exact; one line each)

**S1 explicit**
> Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; stay with what the player began; everything strictly within the campaign's premise, tone and boundaries.

**S2 combat**
> Rhythm: fast; blow by blow, cause and then effect, short, punchy sentences at the peaks. Carried by: position and consequence: where everyone stands, who is hurt or tiring, what just changed. Talk: what people get out in a fight: a warning, an order, a curse. When it drifts: build each move on what this fighter has (skill, gear, wounds, build); follow what the player declared and never decide the outcome of the player's own action; show the opening the last exchange left.

**S3 tension**
> Rhythm: taut. Carried by: what each side wants and what it would cost them. Talk: pointed and careful at once; people mean more than they say. When it drifts: make the threat something concrete that has changed (who moved, what went unanswered, what is no longer on offer); keep it proportional to the campaign premise and tone, and keep the exchange moving forward.

**S4 emotional**
> Rhythm: plain words; moments are allowed to breathe. Carried by: what one person needs from the other right now, and whether they get it. Talk: people circle what they mean, start and stop, or speak of something nearby instead; when the true thing is said, it is said simply. When it drifts: put the feeling into what the person does next or cannot say; keep it scaled to the campaign premise and tone; leave the moment open for the player.

**S5 banter**
> Rhythm: quick and light on its feet. Carried by: the last thing said; a line answers that line, not the topic. Talk: each person in their own words and at their own speed. When it drifts: let the reply itself show how a remark landed; let a gesture do work: it answers, interrupts or ends something.

**S6 travel**
> Rhythm: steady; the journey moves, and now and then something on the way earns a closer look. Carried by: distance covered and what changes on the way: the ground, the weather, the light, the state of the travellers. Talk: the talk of people on the move: practical, picked up and dropped as the road allows. When it drifts: give the things a traveller would notice here; leave things for the player to notice and choose from; show the group's mood and tiredness in what they do; the people and creatures met on the way have business of their own.

**S7 investigation**
> Rhythm: patient and exact. Carried by: what can be seen, read, overheard or worked out here, stated plainly enough to be used. Talk: people answer what they were asked, from what they know; they may be wrong, vague or unwilling, each in their own way. When it drifts: give the detail itself; characters reason aloud only from what they actually know and never reveal more than the scene supports; leave the conclusions for the player to draw.

**S8 plain conversation (the type "none")**
> Rhythm: plain, ordinary sentences. Carried by: what was actually said or asked, and what each person is in the middle of. Talk: whoever speaks, speaks in kind: a greeting gets a greeting, a plain question a plain reply; people talk from their own day and their own business. When it drifts: come back to what was said last and to what this person would say to this person, here.

**The Director's lines**

| Key | Line |
|---|---|
| L1 explicit | sex is happening in the scene now |
| L2 combat | people are fighting |
| L3 tension | something is at stake and could go wrong: a standoff, an argument, sneaking, a threat |
| L4 emotional | what matters this turn is how these people feel about each other |
| L5 banter | people are trading lines for the fun of it |
| L6 travel | the group is on the move between places |
| L7 investigation | someone is looking for answers: searching, questioning, working something out |
| L8 none | plain conversation or everyday business; none of the others fits |

## Corrections after the adversarial plan review (2026-12-25)

Each is already in the texts and steps of this plan; the list is the record.

1. **Wordings.** S8: "a lead, a name or a warning comes when someone asks for it" said again what the design had struck (holding back, F9) and, with "let a person not know, not care, or be busy", pulled against the standing rules C3 (take initiative), C8 (concrete answers) and N14 (people act on their wants); both are gone, and "a question gets its answer" became "whoever speaks, speaks in kind" so that it does not read to the Ensemble Narrator as leave to answer for the cast. S5: the rhythm no longer describes both sides of an exchange (one character's model writes one side), and the line about going back to what one was doing is gone (it pulled against B3). S6: "let the people and creatures ... have" became a statement (it is not one character's to write), and "worth slowing for" is gone. S4: "takes its time" (near the guarded "slow the pace") became today's own "moments are allowed to breathe". S3: the two per-line demands are gone (they pulled against T1). S7: one of two "leave it to the player" clauses is gone. L3 names a standoff, an argument, sneaking and a threat, since the rules for sneaking and for easing a conflict are sent only under tension.
2. **A missing or unknown `<style>` tag reads as `none`** (`Director.mjs`: the parse starts from `none` and leaves it there), and a lost Director reuses the stored style. So on such a turn the writers now get S8 where they got nothing. Accepted as it is: in the stored logs of the two playtest campaigns every Director answer carries a valid tag (39 of 39, read 2026-12-25), and "none is plain conversation" is the operator's own wording for the base case.
3. **Tests the first draft did not name** (all in `tests/engine.test.mjs`): they are named under Task 1 now.
4. **Tests whose context sizes were tuned to the old prompt size.** The builder changes none of those numbers. The orchestrator's run shows which fail; each is measured in an isolated run and its number set to a measured passing value, as was done for `SmallDirectorFallbackContext` on 2026-12-25.
5. `README.md` says the type `none` has no text; that sentence is put right.
6. A single-beat regenerate on a `none` turn gets its own test.
7. Accepted as it is: the scene-style pin's route accepts `none` (the writers then get S8); the menu cannot set it.

## Behaviour fixed by this plan

1. A campaign (and the app's Settings) that never edited a sheet reads S1 to S7 from the next start on; no database step. An edited sheet keeps its text.
2. When the turn's scene type is `none`, every writer that gets a scene style today gets S8 in the same place and the same form ("Scene style: ..." in the stage note, after the two fixed lines and the campaign tone): the Narrator in Ensemble and in Solo, on flashback turns, each cast member's model, and the single-beat regenerate. Before this plan nothing was sent for `none`.
3. For `none` the lines of rules tagged to a scene type stay as they are: no rule is tagged `none`.
4. The Director's two prompts list L1 to L8 in place of today's eight lines; nothing else in those prompts changes.
5. Each of today's seven texts is still known as a stock default (`SceneStyle.isStockDefaultText`), so the old upgrade of schema step 17 treats a stored copy of one as not edited.
6. Not built, stated to the operator as a fact: a browser tab that was open before the restart still holds the old seven texts in its Settings drawer; saving Settings from it stores them as the user's own. Reloading the page after the restart avoids it.
7. Not changed: `MuseService`'s own tone line (it reads no scene style text today).

## Task 1 - The eight texts, the Director's lines, and "none"

**Status (2026-12-25):** built (Sonnet), uncommitted on `e47816d`. The texts match the plan in the source. Audit 0 hits. All 69 test files run: one test failed and was put right in fix round 1 (it built its own expected cast-member request without a scene style; the option was added, no number changed); `engine` 566 of 566; none of the tests with tuned context sizes failed, so correction 4 needed no measuring. Adversarial review (Opus): nothing of Medium or higher, no text difference; one code-law hit (a check in `isStockDefaultText` that can no longer be false) and one test title, put right in fix round 2. Suites passing afterwards (the tuning ledger lists them). **Task 1 complete; the plan is complete; handed off to the operator as commit-ready 2026-12-25.**

**Files**
- Modify: `src/store/enums/SceneStyle.mjs`, `src/engine/Director.mjs`, `src/engine/TurnEngine.mjs`, `README.md` (the one sentence that says `none` has no text)
- Test: `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, and any other test the search in the last step finds

**Facts the steps rest on**
- `SceneStyle.Defaults` is read by reference in `SqliteStore` (the settings default, `getCampaignSceneStyles`, the "edited" mark), `CampaignProtocolCopy` and `SchemaUpgrades`; none holds a copy of the words.
- The one place a turn's scene style text is chosen is `TurnEngine` where `styleText` is set from `effectiveStyle` (today: empty text for `SceneStyle.None`, else `campaign.sceneStyles[effectiveStyle]`). The Narrator's and the cast members' requests, the Solo path, flashback turns and the single-beat regenerate all take `styleText` from there.
- `ToneBlock.lines` sends no tone block at all when both the campaign tone and the style text are empty; with S8 the block is sent on every `none` turn.
- `Director.Settings.StyleDescriptions` is used only for the list "Scene styles for <style>:" in the Director's two prompts.
- Tests that hold copies of the words: `tests/rule-defaults.test.mjs` (`ExpectedStyleDefaults`: four sheets; `ForbiddenStylePatterns`; `ForbiddenExplicitPhrases`; the legacy lookups by index), `tests/store.test.mjs` (`EXPECTED_SPEC_DEFAULTS`: seven sheets; legacy lookups by index from the front), `tests/engine.test.mjs` (`ExpectedExplicitDesc`, `ExpectedTensionDesc`, `ExpectedBanterDesc`), `tests/solo-engine.test.mjs` (`DirectorExplicitStyleDesc`). `tests/engine.test.mjs` also has "an empty campaign style text sends no Scene style line and the turn completes".

**Steps**
- [ ] `SceneStyle.Defaults`: the seven texts become S1 to S7, character for character.
- [ ] `SceneStyle.LegacyDefaults`: append today's text of each type last in its list; add lists for `combat`, `travel`, `investigation` holding today's text.
- [ ] `SceneStyle.PlainText`: S8.
- [ ] `Director.Settings.StyleDescriptions`: the eight lines become L1 to L8.
- [ ] `TurnEngine`: where `styleText` is set, `SceneStyle.None` yields `SceneStyle.PlainText` in place of the empty text. The engine setting used only for that empty text is removed if nothing else uses it.
- [ ] Search `src/` and `public/` for any other place that takes "no scene style text" to mean the type is `none`, and for any test that pins a writer's request on a `none` turn (a whole stage note, a line count, a budget that only just fits); list each in the report and put right those that this change makes untrue.

**Tests**
(a) Change:
- `tests/rule-defaults.test.mjs`: `ExpectedStyleDefaults` holds all seven of S1 to S7; "ships premise-steered SceneStyle.Defaults without brevity, stalling, or forced-tension cues" runs `ForbiddenStylePatterns` over S1 to S7 and over `SceneStyle.PlainText`; the legacy lookups keep their indexes.
- `tests/store.test.mjs`: `EXPECTED_SPEC_DEFAULTS` holds S1 to S7.
- `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`: the Director line constants become L1, L3, L5 and L1.
- `tests/engine.test.mjs` "an empty campaign style text sends no Scene style line and the turn completes": it uses Tension with an emptied sheet and stays as it is.
- `tests/engine.test.mjs`, four tests that pin a `none` turn (found by the plan review; the builder finds them by title):
  - "applies scene styles ... none omission ...": the `none` turn now carries `Scene style: ` followed by S8; the title follows.
  - "style none sends the tone line and notes only": the note now holds the tone line and then the scene style line with S8, before the scene anchor; the title follows.
  - "empty notes and style none send no block": a block IS sent now (the two fixed lines and S8); the test asserts that, and its title follows.
  - the isolation test that compares a whole Narrator request built with an empty `styleText`: its expected request is built with `SceneStyle.PlainText`.
- Tests with a context size tuned to the old prompt (the isolation test's tight half; the tight cast-model case; the small fallback contexts in `tests/engine.test.mjs` and `tests/solo-engine.test.mjs`): the builder leaves their numbers alone and lists them in the report (correction 4).
(b) New:
- `tests/rule-defaults.test.mjs`: "still knows each of today's seven texts as stock": for each type, `SceneStyle.isStockDefaultText(type, <the text this plan replaces>)` is true, and the text is the last entry of that type's legacy list.
- `tests/store.test.mjs`, beside the existing scene-style settings tests and reusing their set-up: "an unedited campaign reads the new sheet and an edited one keeps its own".
- `tests/engine.test.mjs`, modelled on the existing test that reads the "Scene style" line of a writer's stage note and reusing its helpers: "sends the plain conversation sheet when the scene type is none": on an Ensemble turn whose Director answer has `<style>none</style>`, the Narrator's request and a directed cast member's request each hold `Scene style: ` followed by S8; the line stands where another type's text stands.
- `tests/solo-engine.test.mjs`, the same for the Solo narrator.
- `tests/beat-regenerate.test.mjs`, reusing its fixture: "a beat written again on a none turn gets the plain conversation sheet".

**Orchestrator runs:** `rule-defaults`, `store`, `engine`, `solo-engine`, `http`, `ui`, `builder-ui`, `library-ui`, `flashback-ui`, `flashback-engine`, `beat-regenerate`, `beat-regenerate-ui`, `rp22-hygiene`, `scribe`, `muse`; then every test file once.

**Reviewer attack list**
- Each of S1 to S8 and L1 to L8 against the source, character for character.
- A `none` turn on every writer path: Ensemble Narrator, Solo narrator, a cast member, a flashback turn, a single-beat regenerate, a turn with a pinned style, a turn on which the Director was lost. Any path that still sends nothing, or sends S8 twice.
- A writer request that only just fitted its model's context and now does not on a `none` turn (the tone block is new there).
- A campaign with an edited sheet; a campaign with an edited EMPTY sheet; the app's Settings with one edited sheet.
- A database from before schema step 17 holding one of today's texts: marked as not edited after the upgrade.
- Anything that read an empty style text as "the type is none".

## Self-review

| Design section | Where |
|---|---|
| 5, 6.0 to 6.7 (the eight texts, one line, four labelled sentences) | S1 to S8; Task 1 steps 1 and 3 |
| 6.8 (the rules stay) | "Not changed"; behaviour 3 |
| 7 (the Director's lines) | L1 to L8; Task 1 step 4 |
| 9 Producer | Task 1 steps 1 to 4 |
| 9 Consumer | behaviour 2; Task 1 step 5; the two new engine tests |
| 9 Persistence | behaviour 1; the new store test |
| 9 Screens | behaviour 6 (not built) |
| 9 Verification | Task 1 tests; the orchestrator runs |
| Goal 4 (Wave 3 F9) | "Rulings this plan inherits"; the widened guard |

Where the texts here differ from Draft 3 of the design as first shown to the operator: the design was brought to these words before the plan (no count words such as "the one detail"; "takes its time" and "patient" in place of "unhurried", a word the logs show returning as prose).
