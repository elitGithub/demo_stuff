# Scene sheets: the seven scene-type texts, rewritten in one shape

Status: Draft 3 (2026-12-25). **Approved by the operator 2026-12-25 with an eighth text for plain conversation, sent when the Director picks none of the seven: "Yes, let's do it like that. So the guide is less of a "describe this list of things" and more "speak in this manner". And 'none' is a valid value. none is plain conversation. So if I open a chat with you and say "hi", you'd respond "hello". Same for the roleplayer".** Plan: `docs/superpowers/plans/2026-12-25-scene-sheets.md`. What follows in this paragraph is the history of Draft 2, after a builder check against the code. Second piece of scene styles in `RP #42`, after the turn brief. The operator said "yes" on 2026-12-25 to this design being written with all seven sheets drafted for their correction. The check showed that each scene type already has rule lines sent directly after its sheet (19 in all, section 6.8), which Draft 1 did not know: four sheets (banter, emotional, tension, combat) were trimmed so that a sheet neither repeats nor contradicts a rule; sections 2 and 9 were corrected. Not approved. No plan, no code.

## 1. The ask

Operator, 2026-12-23: "we review the lorebooks, review how commercial AI RP platforms push their models to not sound like the slop machines we had in 24, and correct prose and speech patterns. ... And when it comes to specific scene types (e.g. banter, erotic, explicit, fighting) the director and narrator and characters get to have a proper style sheet." And: "let's start to discuss the abstract fixes first then delve into each scecne type."

The abstract fixes built so far are the turn brief (how much a turn holds; the player's turn is not retold). This piece is "each scene type".

Operator, 2026-12-25: "I want to have as much done today I want this playtest to reflect a better experience".

## 2. What happens today (read from the code, 2026-12-25)

- There are seven scene types and "none": explicit, combat, tension, emotional, banter, travel, investigation (`src/store/enums/SceneStyle.mjs`).
- Each type has one text, a single paragraph of 214 to 419 characters (`SceneStyle.Defaults`). Section 6 quotes all seven.
- Each turn the Director picks one type with `<style>`. To choose, it is shown one line per type (`Director.Settings.StyleDescriptions`, for example "banter: lively wit, teasing, expressive personality, buoyant back-and-forth").
- A style pinned by the player overrides the Director's pick for that turn.
- The text of the chosen type is sent to the Narrator (Ensemble and Solo, and on flashback turns) and to each cast member's own model, in the stage note, as one line "Scene style: ...". The stage note stands near the end of the request; the player's turn follows it. Before the sheet stand two fixed lines and the "Campaign tone" line (`src/engine/ToneBlock.mjs`): the campaign's premise and tone govern how the style plays out; and "Scene style and campaign tone steer mood, diction, and emotional texture only—never override how much this stage note asks for." The Scribe, the Pedant, the brain rounds, the image prompt and the builder do not get a sheet.
- Directly after the sheet, in the same note, come the rules tagged to that scene type (`src/store/roleplay-rules.json`): 19 rules over the seven types, each for the Narrator, the cast members' models or both, each switched on or off per campaign. Section 6.8 lists them. The sheet and these rules together are what a writer is told about a scene type.
- The texts are stored per campaign (`campaign_scene_styles`: one row per type with its text and an "edited" mark). A row that was never edited is not read from its stored text: it resolves to the current default each time it is read (`SqliteStore#getCampaignSceneStyles`, the only reader). So a new default reaches every campaign that never edited that sheet as soon as the server starts, with no database step. An edited row keeps its own text.
- The app's Settings hold the seven texts too, stored only where they differ from the default; a new campaign copies from there. The campaign window and the Settings drawer show the texts for editing ("Scene styles"). Campaign templates, builder drafts, seed files and imports hold no copy.
- There is no limit on a text's length or characters anywhere; the editing boxes are three rows high and scroll.
- `SceneStyle.LegacyDefaults` holds earlier default texts. Its only user today is an old database upgrade (schema step 17), which marks a stored text equal to any default, old or current, as not edited. The live "edited" mark compares with the current default only.

## 3. What is wrong with the seven texts

Each reads as a list of things to describe: "bodies, touch, movement, sound, breath, and reactions"; "footing, distance, weapons, injuries, shifts in momentum"; "subtext, small sounds, glances, shifting weight, and what hangs unsaid"; "landscape, weather, smells, sounds, distance". A writer model takes such a list as a quota and fills it every turn. Banter asks for "expressive physical cues and vivid timing" and for the exchange to be "buoyant and full-bodied", which asks for more words, not for banter.

What the three batches of 2026-12-25 show that a sheet can speak to (all on the engine from before the turn brief):
- The same marks on every beat of a person: "unhurried" six times in five turns, "dry" four, the rag again; "field officer", a "clipped" cadence, fingers to the torn crest, "first grey light" in four replies.
- The same beat shape each turn: business with a prop, a long speech, two or three named leads, a closing disclaimer.
- People hand the player the plot: leads volunteered before anyone asked.
- Recurring phrases in the everyday campaign ("I'm having so much fun", "frank appreciation", sunglasses pushed up into hair).

None of the seven texts says how people talk in that kind of scene, what the scene turns on, or what to write at the point where a model usually slides into the stock version.

## 4. Goals, and what this is not

Goals:
1. Each scene type says, in a few plain sentences, the rhythm of the prose, what the scene turns on, how people talk in it, and what to write at the usual slips.
2. Every sentence says what to write. Vendor guidance and the Antislop paper agree that telling a model what to avoid works badly and can backfire (recorded 2026-12-23 in `docs/RP-TUNING-LEDGER.md`).
4. **Inherited, not reopened: Wave 3 F9 (operator, 2026-12-07).** A scene style steers "mood and texture only — never brevity or stalling". It was ruled after "tension" and "banter" texts that asked for short replies and for holding back made every reply clipped; `tests/rule-defaults.test.mjs` still guards it (no "slow the pace", "hold back", "guard their words", "keep replies short", "keep descriptions brief"). The drafts shown to the operator on 2026-12-25 had "short lines", "slow", "tight; short sentences", "guarded", "say less than they mean", "sparse", "holds something back" and "keep the rest until they are asked"; all were reworded or removed before the plan, and the guard is to cover all eight texts.
3. Every safeguard in today's texts stays: the outcome of the player's own action is never decided for them (combat); characters reason only from what they know, and conclusions are left to the player (investigation); things are left for the player to notice and choose from (travel); the campaign's premise, tone and boundaries bound everything (explicit, tension, emotional).

Not in this piece:
- How much a turn holds. The turn's size line owns that, and a sheet may not speak about amount (the fixed line of section 2 says so). The banter example shown to the operator on 2026-12-25 had "A line or two, then the turn is back with the player"; that sentence is gone from the draft below for this reason.
- Faults that are the same in every kind of scene (every reply ending on a line that asks the player to act; the narrator explaining the premise; "you" against third person). They belong to the rules all prose gets, and batch 4, the first on the turn brief, has not been played.
- The style sample that leaks its props (`GF-51`): left until batch 4 shows whether it still leaks.
- Per-campaign scene style notes (the lore split approved 2026-12-24, third in its list).
- New scene types, or a change to who receives a sheet. (Draft 3: the existing type "none" gets a fixed text, section 6.0; no type is added.)

## 5. The shape

One paragraph per type, as today, built of four labelled sentences in a fixed order:

1. **Rhythm:** how the prose moves: the length of sentences and lines, how fast things happen. It may say "short lines"; it never says how much the turn holds.
2. **Carried by:** the one thing the scene turns on.
3. **Talk:** how people speak in this kind of scene.
4. **When it drifts:** what to write at the usual slips, each stated as the thing to do.

The paragraph stays one line of text, so it is stored, edited and sent exactly as today.

For each type the draft also gives one wrong line and one right line. They are in this document for the operator to judge the sheet by. They are not sent to any model (call 1 in section 9).

## 6. The seven sheets

For each: today's text, the new text, and the pair to judge it by.

**The final wording of every text is in the plan** (`docs/superpowers/plans/2026-12-25-scene-sheets.md`, S1 to S8 and L1 to L8), which wins. After the plan's review several lines below were reworded there (S3, S4, S5, S6, S7, S8 and the Director's line for tension), each for a reason the plan lists under "Corrections after the adversarial plan review"; the "New" texts below are Draft 3's and show the shape.

### 6.1 Banter

Today:
> Bring lively wit, teasing, and sharp personality to the foreground. Let characters riff off each other's words with expressive physical cues and vivid timing, keeping the exchange buoyant and full-bodied.

New:
> Rhythm: quick back-and-forth, each line landing before the next. Carried by: the last thing said; each line answers that line, not the topic. Talk: each person in their own words and at their own speed. When it drifts: let the next line show how a remark landed; let a gesture do work: it answers, interrupts or ends something; when the joke is spent, someone goes back to what they were doing.

Trimmed against the rules: "or decline to play" repeated B1 ("not everyone jokes"); "miss it" pulled against B3 ("Build playfully on answers"); the change of subject is B4's.

Wrong: She smirked, eyes sparkling with mischief, as her words danced playfully between them.
Right: "You call that a knot?" She was already retying it.

### 6.2 Emotional

Today:
> Focus on feelings and the connection between people: vulnerability, warmth, regret, or comfort, scaled to the campaign premise and tone. Show emotion through small gestures, silences, and tone of voice rather than naming it, letting moments breathe.

New:
> Rhythm: takes its time, in plain words. Carried by: what one person needs from the other right now, and whether they get it. Talk: people circle what they mean, start and stop, or speak of something nearby instead; when the true thing is said, it is said simply. When it drifts: put the feeling into what the person does next or cannot say; keep it scaled to the campaign premise and tone; leave the moment open for the player.

Trimmed against the rules: "room between lines" repeated E1 and E2 (breathing room; silence is allowed); "sidestep it, or get it wrong" pulled against E4 ("respond to what they shared first"). "Scaled to the campaign premise and tone" is today's own wording, kept.

Wrong: A wave of vulnerability washed over her; her eyes glistened, her breath hitched, and her fingers trembled against the cup.
Right: She turned the cup a quarter turn. "He'd have liked you," she said, and then asked about the road.

### 6.3 Tension

Today:
> Sharpen the stakes and atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid, proportional to the campaign premise and tone. Keep exchanges moving forward without inventing drama that contradicts the setting.

New:
> Rhythm: taut; something is different after each line. Carried by: what each side wants and what it would cost them. Talk: pointed and careful at once; people mean more than they say, and every line moves something. When it drifts: make the threat something concrete that has changed (who moved, what went unanswered, what is no longer on offer); keep it proportional to the campaign premise and tone, and keep the exchange moving forward.

Trimmed against the rules: how a conflict eases is T1's ("Conflict can calm down through apology, distance or exhaustion"). "Proportional to the campaign premise and tone" is today's own wording, kept.

Wrong: The air grew thick with unspoken tension as shadows seemed to lengthen and every small sound echoed in the charged silence.
Right: He did not sit. "Your man at the gate let me in without asking my name," he said. "I thought you should know."

### 6.4 Combat

Today:
> Write a fluent, exciting fight, blow by blow: footing, distance, weapons, injuries, shifts in momentum. Build every move on what you know about the character: skills, gear, wounds, build. Follow what the player declared, and never decide the outcome of the player's own action. Use short, punchy sentences at the peaks.

New:
> Rhythm: fast; blow by blow, cause and then effect, short, punchy sentences at the peaks. Carried by: position and consequence: where everyone stands, who is hurt or tiring, what just changed. Talk: what people get out in a fight: a warning, an order, a curse. When it drifts: build each move on what this fighter has (skill, gear, wounds, build); follow what the player declared and never decide the outcome of the player's own action; show the opening the last exchange left.

Trimmed against the rules: what a hit costs is K1's ("Stamina, pain, fear and injuries count").

Wrong: Steel sang as the two warriors danced a deadly dance, blades flashing in a whirlwind of fury and skill.
Right: The parry cost him the shield strap. He let the shield go and stepped inside her reach, where the long blade was no use to her.

### 6.5 Travel

Today:
> Bring the place to life: landscape, weather, smells, sounds, distance, and the people and creatures met on the way. Leave things for the player to notice and choose from. Keep the group's mood and fatigue present.

New:
> Rhythm: steady; the journey moves, then something is worth slowing for. Carried by: distance covered and what changes on the way: the ground, the weather, the light, the state of the travellers. Talk: the talk of people on the move: practical, picked up and dropped as the road allows. When it drifts: give the things a traveller would notice here; leave things for the player to notice and choose from; show the group's mood and tiredness in what they do; let the people and creatures met on the way have business of their own.

Wrong: The breathtaking landscape unfolded before them: rolling hills, whispering pines, the scent of rain, and birdsong on the gentle breeze.
Right: By the second ford the mule would not be led, only followed. Past it the road forked, and only one branch had fresh ruts.

### 6.6 Investigation

Today:
> Focus on detail and clues: what can be seen, read, overheard or worked out. Characters reason aloud only from what they actually know and never reveal more than the scene supports. Leave the conclusions for the player to draw.

New:
> Rhythm: patient and exact. Carried by: what can be seen, read, overheard or worked out here, stated plainly enough to be used. Talk: people answer what they were asked, from what they know; they may be wrong, vague or unwilling, each in their own way. When it drifts: give the detail and leave its meaning to the player; characters reason aloud only from what they actually know and never reveal more than the scene supports; leave the conclusions for the player to draw.

Wrong: "Clearly the killer came through the window," she said, "which means it must have been someone who knew the house."
Right: The latch was whole. The mud on the sill had dried in the shape of a heel, pointing in.

### 6.7 Explicit

Today:
> Describe sexual activity in vivid, explicit physical detail—bodies, touch, movement, sound, breath, and reactions—filtered strictly through the campaign premise, tone, and boundaries. Let the mood match the world and characters: matter-of-fact and woven into daily life in a casual setting, tender or charged in a dramatic one, with pacing and initiative shaped by who is present rather than artificial drama.

New:
> Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; stay with what the player began; everything strictly within the campaign's premise, tone and boundaries.

Wrong and right are not written out here. The test is the same as for the others: a run of sensations that could belong to anyone is wrong; one detail and one line of talk that could only be these two people, here, is right.

### 6.0 Plain conversation (the type "none")

Added in Draft 3. Counted from the stored plans of the two playtest campaigns (2026-12-25): *Everyday Ecstasy* ran explicit on 48 of 54 turns, banter 3, emotional 2, none 1; *Echoes of Eldoria* ran emotional 9, tension 6, none 5, investigation 4, travel 2, combat 2 of 28. Talk at an inn was filed under emotional and tension because no type stands for plain conversation, and the faults logged for the innkeeper (a full answer to what was not asked, leads handed over, the same closing line) are faults of conversation.

Operator, 2026-12-25: "'none' is a valid value. none is plain conversation. So if I open a chat with you and say "hi", you'd respond "hello". Same for the roleplayer".

Today: nothing is sent when the type is none.

New, sent as the scene style whenever the type is none:
> Rhythm: plain, ordinary sentences. Carried by: what was actually said or asked, and what each person is in the middle of. Talk: people answer in kind: a greeting gets a greeting, a question gets its answer; they speak from their own day and have something to get back to. When it drifts: let a person not know, not care, or be busy; a lead, a name or a warning comes when someone asks for it or has a reason of their own to give it.

Wrong: Asked the way to the mill, the innkeeper gives the way, the miller's debts, two rumours and a warning about the north road.
Right: "Past the ford, left at the split oak." He went back to the barrel he was tapping.

In this piece the text is fixed: it has no box in the campaign window and no row in the database. If play bears it out it becomes an eighth editable type.

### 6.8 The rule lines that follow each sheet (as they are; not changed by this piece)

| Type | Rule | For | Text |
|---|---|---|---|
| banter | B1 | cast | Humour fits the character; not everyone jokes. |
| banter | B2 | both | Treat banter and small talk as a rewarding scene in its own right. |
| banter | B3 | cast | Build playfully on answers to keep conversation flowing smoothly. |
| banter | B4 | cast | Change topics from what was just said. |
| emotional | E1 | both | Give serious moments full emotional weight and breathing room. |
| emotional | E2 | cast | Silence is allowed; nobody has to fill a pause. |
| emotional | E3 | cast | One apology does not settle a betrayal; forgiveness takes time and action. |
| emotional | E4 | cast | When someone opens up, respond to what they shared first before shifting to your own angle. |
| emotional | E5 | cast | Respect a clear refusal or boundary and pivot the scene onto a new beat. |
| emotional | E6 | Narrator | Description gets denser as closeness or stakes rise. |
| tension | T1 | both | Small disagreements stay small. Conflict can calm down through apology, distance or exhaustion. |
| tension | T2 | cast | Use grounded, character-specific pressure instead of stock intimidation clichés. |
| tension | T3 | Narrator | Sneaking needs cover and quiet. Darkness limits sight. |
| combat | K1 | both | Stamina, pain, fear and injuries count. Abilities have limits. Wins come from skill and preparation. |
| combat | K2 | Narrator | Weapons are carried and drawn, never conjured. |
| travel | V1 | Narrator | Distance takes time. Terrain and weather slow and tire people. Heat and cold linger. |
| investigation | I1 | both | Secrets stay hidden until found. Suspicion is not fact. |
| investigation | I2 | Narrator | Clues connect to earlier evidence. Actions leave traces. |
| explicit | X1 | both | Once an intimate beat reaches its natural finish, transition smoothly into whatever fits the campaign premise and moment—conversation, daily routine, rest, or the next scene. |

Two rules still lean the other way from their sheet, and are left as they are (call 8): E1 ("full emotional weight") and E6 ("Description gets denser as closeness or stakes rise") against the emotional sheet's plain words and one telling action. Both can be switched off per campaign. If emotional scenes run purple in the next batch, E6 is the first thing to look at.

## 7. The Director's one line per type

The Director chooses a type from one line each. Today's lines describe the prose ("lively wit, teasing, expressive personality, buoyant back-and-forth"). Proposed: each line says when to pick the type.

| Type | Today | Proposed |
|---|---|---|
| explicit | sexual activity in vivid physical detail, filtered through the campaign premise and tone | sex is happening in the scene now |
| combat | blow-by-blow fighting, footing, weapons, injuries, momentum | people are fighting |
| tension | charged atmosphere, subtext, unspoken stakes, forward dramatic edge | something is at stake between people and nobody has moved yet |
| emotional | feelings, vulnerability, warmth, regret, small gestures | what matters this turn is how these people feel about each other |
| banter | lively wit, teasing, expressive personality, buoyant back-and-forth | people are trading lines for the fun of it |
| travel | places, weather, sensory journey, group mood and fatigue | the group is on the move between places |
| investigation | clues, details, cautious reasoning from known facts | someone is looking for answers: searching, questioning, working something out |
| none | no extra style guidance; campaign style notes alone | plain conversation or everyday business; none of the others fits |

## 8. Approaches considered

- **A. Rewrite the seven default texts in place (proposed).** No new storage, no new screen, no database step. Every campaign that never edited a sheet has the new one at the next start.
- **B. Three versions per type (Director, Narrator, character), as Fork 3 first put it.** Needs two more texts per type per campaign and a campaign window with 21 boxes. Nothing in the three batches shows a cast member's model needing other words than the Narrator for the same scene type, and the Director already has its own line per type (section 7). Left until a batch shows the need.
- **C. Send a wrong and a right line with each sheet.** Not proposed: `GF-51` shows a sample's props turning up in the scene (the railing, "hun") even when it is marked as not part of the scene. A sheet that carried "knot" would put knots into banter.

## 9. Producer, consumer, persistence, screens, verification

| Seam | Today | After |
|---|---|---|
| Producer | `SceneStyle.Defaults` (seven texts); `Director.Settings.StyleDescriptions` (eight lines, used only in the Director's two prompts) | the texts of section 6; the lines of section 7. Today's seven texts are appended, last in each list, to `SceneStyle.LegacyDefaults` (new lists for combat, travel and investigation), so the old upgrade of step 17 still knows every text that was ever a default |
| Consumer | the Narrator (Ensemble, Solo, flashback turns) and each cast member's model: the chosen type's text as "Scene style: ..." in the stage note, followed by that type's rule lines; the Director: the list of lines | unchanged; only the words differ. The 19 rule lines are not changed |
| Persistence / migration | `campaign_scene_styles` and the app setting: an unedited text resolves to the current default when read | no schema step. Unedited texts take the new wording at the next start. Edited ones keep theirs |
| Templates, importers, screens | the campaign window's and the Settings drawer's "Scene styles" boxes; no template, draft, seed or import holds a copy | the boxes show the new text for unedited sheets. One way an old text can stick: a browser tab that was open before the restart still holds the old texts in its Settings drawer, and saving Settings from it stores all seven as the user's own. Reloading the page after the restart avoids it; the plan says whether the save is made to recognise an old default |
| Verification | tests that hold copies of the words: `tests/rule-defaults.test.mjs` (four sheets and its patterns of phrases that must not appear, which the new texts pass), `tests/store.test.mjs` (all seven), `tests/engine.test.mjs` and `tests/solo-engine.test.mjs` (the Director's lines); `http`, `builder-ui`, `library-ui`, `flashback-ui`, `beat-regenerate-ui` follow `SceneStyle.Defaults` by themselves | those tests on the new texts; one test that each of today's seven texts is still known as stock; one that an unedited campaign reads the new text and an edited one keeps its own. The proof is play: batch 4 or 5 against batches 1 to 3 (recurring marks, the same beat shape, leads handed over unasked) |

Not checked: whether *Echoes of Eldoria* or *Everyday Ecstasy* has an edited sheet, or whether the app's Settings hold an edited one. The campaign window and the Settings drawer show the texts; an edited sheet keeps its text until it is reset there.

## 10. Calls made in this draft, for the operator to strike

1. The wrong and right lines stay in this document and are not sent to any model.
2. One sheet per type for the Narrator and the cast members' models, as today; no separate versions.
3. Four parts, not five: the pair is not part of the sent text (call 1), and "tempo" became "Rhythm" and never names an amount.
4. The Director's lines change from describing the prose to saying when to pick the type.
5. Every safeguard sentence of today's texts is kept, in the same sense, inside "When it drifts".
6. The sheets say nothing about faults common to all scenes, and the style sample is not touched.
7. A campaign's edited sheet is left alone.
8. The 19 rules tagged to scene types are not changed. Each sheet was written so that it does not say again what one of its rules says and does not contradict one. E1 and E6 still lean toward weight and density where the emotional sheet asks for plain words; they are left, and watched in play.
9. The text for "none" is fixed in this piece (not editable, not stored), and the type keeps its name "None" on the screens.
