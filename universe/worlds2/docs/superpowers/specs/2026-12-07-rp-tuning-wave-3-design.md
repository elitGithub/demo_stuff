# RP Tuning Wave 3 Design Spec — Enterprise Prose Engine Core

Date: 2026-12-07 (Revised after Enterprise Prose Brainstorm)
Scope: `universe/worlds`
Follows: `docs/superpowers/specs/2026-12-06-rp-tuning-wave-2-design.md`
Ledger: `docs/RP-TUNING-LEDGER.md` (Items #5, #6, and #15; Brainstorm Decisions F1–F10; Wave 4 UI/Controls/Sampling queued under #16)

## Goals

Wave 1 fixed sampling, Narrator history bleed, and place-native walk-ons; Wave 2 delivered Solo book prose, Ensemble cast isolation, `@Name:`/`@:` walk-on splitting, separate Ensemble beat cards, and per-campaign model/sampling isolation. Auditing `local/model-replies.log` against how enterprise AI RP engines achieve lively, spacious prose exposed five structural drags in the core engine:

1. **Micro-choreographing Director & `length="short"` clamp (Ledger #15, F7):**
   - Director (`Director.mjs:864`) assigns `length="short|medium|long"` per responder and routinely picks `length="short"`, capping `CharacterBrain` replies to ~100–130 words (`local/model-replies.log:2127,3840`).
   - Director scripts microscopic physical gestures (`"brush handle creaks faintly"`, `"thumb stays wedged in wax tablet"`) and leaked quoted dialogue/prose on `4730f19c`, boxing prose models into literal 2-sentence execution with zero wiggle room.
2. **Defensive rules, `SceneStyle` brevity clamps & agency scare-wording (Ledger #5 + #15, F2/F4/F9):**
   - `roleplay-rules.json` ships 37 core rules all enabled by default, many framed as negative blockers (`C2` "not rewarded by default", `N1`–`N11`, `C6`–`C10`), and `N1` duplicates hardcoded `playerOwnershipRule`.
   - Hardcoded `playerOwnershipRule` (`Narrator.mjs:125`) uses a 60-word grammatical-subject ban that pushed DeepSeek into avoiding the player character's name (*"the tall figure"*).
   - `SceneStyle.Defaults` (`SceneStyle.mjs:34-39`) explicitly instructs `tension` to *"Slow the pace and hold back resolution. Characters guard their words"* and `banter` to *"Keep replies short and reactive... keep descriptions brief."*
3. **XML-form completion & state-sandwiched final user turns (Ledger #15, F8/F10):**
   - `Narrator` has only one output channel yet wraps every prior assistant turn and every new reply in `<narration>...</narration>` (`HistoryWindow.mjs:270`, `Narrator.mjs:208`).
   - `Narrator.mjs:221-263` sandwiches `<this_turn>` between hundreds of tokens of `<scene_state>`, `<active_encounters>`, `<glossary>`, `<story_state>`, `<tone_and_style>`, and `<direction>` inside the final `user` message, pushing models into XML-report mode rather than novel continuation.
   - POV and tense are unlocked, causing Narrator to slip between second-person present (`her eyes find you`) and third-person.
4. **`CharacterBrain` flat `<history>` XML blob, heavy `<thoughts>`, and flat voice examples (Ledger #6 + #15, F5/F6):**
   - `CharacterBrain` still sends a 2-message (`system` + monolithic `<history>` XML blob) request instead of native alternating `user`/`assistant` chat history.
   - `CharacterBrain` still forces `*asterisk*` stage-direction blocks, allows bloated `<thoughts>` that flatten spoken dialogue, and dumps `card.speechExamples` as flat text in `system` instead of native few-shot voice priming.
5. **Existing campaigns need opt-in upgrades (F3):**
   - Existing campaigns copy `campaign_rules` and `campaign_scene_styles` at creation time, so Edit Campaign needs manual reset buttons for both rules and scene styles without running an automatic DB migration.

**Explicitly deferred to Wave 4 (Ledger #16):** Per-campaign UI/schema controls (`Reply Length` preset, `POV`, `Tense`, optional `Prose Sample`) and per-slot OpenRouter sampling extensions (`reasoning` effort suppression, `frequencyPenalty`, `presencePenalty`). Wave 3 bakes in the chosen defaults (**Third-person Past**, **Detailed** pacing) cleanly at the engine layer so Wave 4 can parameterize them without reworking prompt architecture.

---

## Locked Brainstorm Decisions (2026-12-07)

- **F1 (Scope & Packaging):** Split Wave 3 (Engine Core: #5 + #6 + #15, zero new DB columns) + Wave 4 (Controls/UI & Sampling: #16).
- **F2 (Default `<campaign_rules>` weight & framing):** Keep ~4–6 sharp, positively framed "yes, and" core rules enabled by default per stage; keep remaining guardrails switchable in `roleplay-rules.json` with `enabled: false` by default; rewrite negative rules into positive phrasing.
- **F3 (Existing campaigns):** Add manual **Reset rules to defaults** and **Reset scene styles to defaults** buttons in Edit Campaign (`CampaignModal`) that load defaults from `GET /api/protocol/defaults` into the modal draft before Save. No automatic DB schema migration.
- **F4 (Agency boundary & "Yes, and"):** Replace the 60-word grammatical-subject ban in `Narrator.mjs` and `Director.mjs` with a crisp 2-sentence plain-language agency boundary + an explicit **"Yes, and"** lead rule in `Director`, `Narrator`, and `CharacterBrain`.
- **F5 (`CharacterBrain` native multi-turn history & light `<thoughts>`):** Cap `<thoughts>` to 1–2 punchy sentences of raw private intent. In `CharacterBrain`'s `assistant` history, emit full `<thoughts>...</thoughts>\n<reply>...</reply>\n<next>...</next>` ONLY on the character's **most recent** own beat (when `mindPacket` exists) to anchor output shape, and emit clean `<reply>...</reply>` on all earlier own beats so stale internal monologue never bleeds into or flattens dialogue. All other witnessed speakers go in `role: 'user'`.
- **F6 (`CharacterBrain` book prose & few-shot voice priming):** Default `CharacterBrain` to continuous third-person past book prose (matching `Narrator`), keep `BeatTextFormatter` `*asterisk*` rendering with opt-in rule `C13` (`enabled: false`), and wire `card.speechExamples` as a native few-shot voice-calibration `user`/`assistant` message pair before live history (removing `<voice_examples>` from `system`).
- **F7 (State & Intent Director):** Director owns scene, clock, presence, encounters, routing, and an optional 1-line macro **intent/hook** — never micro-gestures/choreography, never quoted dialogue/prose (`WRONG`/`RIGHT` examples included). Remove `length="short|medium|long"` from Director prompts, responder DTOs, `TurnEngine`, and `CharacterBrain`.
- **F8 (Tagless `Narrator`):** Drop `<narration>...</narration>` from `Narrator` history and output contract; `ReplyStream.run` supports pass-through streaming (`splitterOptions: null`); `Narrator.narrate` defensively strips stray `<narration>` tags on finalize if a model emits them anyway. Preserve `@Name:`/`@:` walk-on splitting in Ensemble.
- **F9 (Unclamped `SceneStyle.Defaults` + Detailed Third-Person Past Default):** Rewrite `SceneStyle.Defaults` (`tension`, `banter`, etc.) to steer mood and texture only — never brevity or stalling. Bake generous `Detailed` pacing/expansion guidance (3–5 full paragraphs in Solo, 2–3 per Ensemble beat; explicit permission to advance 1–2 beats with grounded props, movement, and NPC follow-through) and Third-Person Past default into `Narrator` and `CharacterBrain`.
- **F10 (Clean Story Stream):** Move reference state blocks (`<scene_state>`, `<active_encounters>`, `<glossary>`, `<story_state>`, `<portrayal>`) out of the final `user` turn into `system`. Send `thisTurn` as clean un-wrapped `user` lines directly at the end of the final `user` message, preceded by a compact `[Stage note]` block (tone, clock change if any, Director macro intent, length + "Yes, and" cue) so the player's actual words sit directly before generation while remaining 100% compatible with strict alternating-role OpenRouter providers.

---

## Component Design

### 1. Switchable Default Rules & Unclamped `SceneStyle.Defaults`

#### `src/store/RuleDefaults.mjs`
- Add `'enabled'` to `RuleDefaults.Settings.EntryKeys` (`Object.freeze(['id', 'title', 'stages', 'style', 'text', 'enabled'])`) and pass `enabled: entry.enabled` into `new CampaignRule({ ... })` (throws `RangeError` when `'enabled'` is missing and `TypeError` when non-boolean).
- `SqliteStore.createCampaign` (`SqliteStore.mjs:748`) already computes `enabled: ruleSwitches[rule.ruleId] ?? rule.enabled`, so new campaigns and `GET /api/protocol/defaults` automatically pick up each rule's default `enabled` state with zero changes to `CampaignRule` or `CampaignProtocolCopy`.
- Keep all existing rule IDs (`D1`–`D10`, `N1`–`N14`, `C1`–`C12`, `W1`, `T1`–`T3`, `E1`–`E6`, `B1`–`B4`, `K1`–`K2`, `V1`, `I1`–`I2`, `X1`) and add `C13` (`Asterisk actions`, `stages: ['character']`, `style: null`, `enabled: false`).

#### `src/store/roleplay-rules.json` — Active Core vs Opt-In Split & Positive Phrasing

**Active core rules by stage (default `enabled: true`):**
- **Director (5 active in Ensemble; 6 in Solo with `D10`):**
  - `D2` (*Every turn moves*, `enabled: true`): `"Advance something every turn—a choice, a reaction, a reveal, a counter-offer, or a shift in the room. When a beat circles, introduce a concrete move from someone present."`
  - `D5` (*Settled stays settled*, `enabled: true`): `"Treat resolved outcomes (escapes, bargains, refusals, captures, locked doors) and earned relationship shifts as lasting facts and build the next beat forward from them."`
  - `D6` (*Consequences carry forward*, `enabled: true`): `"Carry promises, favours, debts, betrayals, and witnesses forward so earlier choices visibly shape later beats."`
  - `D7` (*Plot from choices*, `enabled: true`): `"Grow the story out of the player's choices, the people present, rolled encounters, and active campaign hooks, keeping multiple paths open."`
  - `D9` (*Push when quiet*, `enabled: true`): `"When a scene slows down or pauses, have a present NPC act on their wants or surface an active hook as a fresh move, leaving the player room to answer."`
  - `D10` (*Name the NPCs' goals*, `enabled: true`, Solo-only via `RuleLines.Settings.SoloOnlyIds`): `"In <narrator>, name what active NPCs want or press toward this turn as macro intent—leave their gestures, phrasing, and pacing to the Narrator."`
- **Narrator (4 active in Ensemble; 5 in Solo with `N14`):**
  - `N6` (*Current scenery*, `enabled: true`): `"Anchor descriptions in the current place, season, and time of day, keeping established surroundings consistent until the scene changes them."`
  - `N7` (*Physical sense*, `enabled: true`): `"Ground physical actions in clear cause, movement, and space—crossing a room takes steps, and carried gear stays where it belongs."`
  - `N12` (*Build on the player's line*, `enabled: true`): `"Accept what the player just wrote and build on it: show how the place and the people present react, escalate, or open a new hook."`
  - `N13` (*Texture*, `enabled: true`): `"Weave concrete sensory details of the current place and lived details of the world (customs, prices, objects, bystanders) naturally into the flow of the beat."`
  - `N14` (*NPCs act*, `enabled: true`, Solo-only via `RuleLines.Settings.SoloOnlyIds`): `"Have present NPCs act on their wants with energy—offering, bargaining, teasing, challenging, or pressing forward—while keeping the player's next move open."`
- **Character (5 active):**
  - `C2` (*Own will with momentum*, `enabled: true`): `"Act from your own desires, pride, and stakes. When you resist, push back, or set conditions, pair it with a concrete counter-offer, challenge, reveal, or move that keeps the scene alive."`
  - `C3` (*Initiative*, `enabled: true`): `"Take initiative from your own goals—raise topics, test boundaries, propose plans, or make the next move so the player always has something vivid to play off."`
  - `C4` (*Stay yourself*, `enabled: true`): `"Keep your core personality, flaws, and strengths steady, evolving gradually through what actually happens between you and others."`
  - `C7` (*Your own voice*, `enabled: true`): `"Speak in your own vocabulary, rhythm, and forms of address with fresh phrasing that fits the moment."`
  - `C8` (*Answer what was said*, `enabled: true`): `"Respond directly to what was just said and build the exchange forward with concrete answers, reactions, or turns of the conversation."`
- **World (1 active, all stages):**
  - `W1` (*Words are not stereotypes*, `enabled: true`): `"Follow what is actually written over stock tropes—treat 'mostly empty' as few people even in a market, and give every character individual nuance."`

**Opt-in core guardrails (default `enabled: false`, rewritten positively where negative):**
- **Director opt-in (`enabled: false`):**
  - `D1` (*Place-native and rolled events*): `"Keep external surprises (alarms, ambushes, storms, surprise messages) tied to triggered encounter rolls or player input, while freely placing people who naturally belong to the current location (shopkeepers, barkeeps, slavers, guards)."`
  - `D3` (*Let scenes breathe*): `"Let conversations and emotional beats play out fully, shifting scenes or skipping time when the input gives a clear cue."`
  - `D4` (*Move past finished beats*): `"Once an event, outing, or intimate sequence concludes, transition cleanly into what comes next."`
  - `D8` (*Departures stick*): `"When a character leaves or is sent away, move them out of <present> until the story brings them back."`
- **Narrator opt-in (`enabled: false`):**
  - `N1` (*Leave player actions open*): `"Keep the focus on the world and NPCs, leaving the player character's feelings, intentions, and outcomes for the player to write."`
  - `N2` (*Preserve player backstory*): `"Leave the player character's unstated past, family, and abilities open for the player to define."`
  - `N3` (*Observable sensory prose*): `"Ground narration in what can be seen, heard, and felt in-scene, staying inside the fictional world."`
  - `N4` (*Show through behaviour*): `"Convey emotion through posture, voice, and physical behaviour so the action speaks for itself."`
  - `N5` (*Fresh phrasing*): `"Vary sentence openings, rhythms, and gestures across turns using specific, scene-earned details."`
  - `N8` (*Reveal lore naturally*): `"Weave setting lore gradually through dialogue, objects, and unfolding events."`
  - `N9` (*Steady richness*): `"Maintain vivid dialogue, action, and environmental detail throughout long scenes."`
  - `N10` (*Sound and sight*): `"Match perception to distance and space—whispers carry close, walls muffle talk, and public speech can be overheard."`
  - `N11` (*Aligned major arrivals*): `"Keep major arrivals and plot turns aligned with the stage note while freely improvising grounded props, gestures, and room details."`
- **Character opt-in (`enabled: false`):**
  - `C1` (*In-world knowledge*): `"Reason from what you have witnessed and learned inside your era and world."`
  - `C5` (*Earned emotions*): `"Let feelings respond to real causes in fitting proportion, shifting in natural steps and allowing mixed emotions."`
  - `C6` (*Relationships in stages*): `"Build trust, tension, warmth, or closeness organically across scenes so distance and touch match where the relationship stands."`
  - `C9` (*Within your abilities*): `"Work creatively within your established skills, magic, and limits."`
  - `C10` (*Grounded memories*): `"Draw on shared past events that actually happened in the story or your card, leaving unestablished history open."`
  - `C11` (*Human fallibility*): `"Allow yourself to misread, misjudge, or admit uncertainty when it fits the moment."`
  - `C12` (*Manner fits the place*): `"Adjust your bearing and tone to the setting—at work, in public, in private, or under pressure."`
  - `C13` (*Asterisk actions*): `"Format your spoken dialogue in \"double quotes\" and wrap your third-person actions and expressions in *asterisks* (for example, *She set the brush down.* \"Nine.\")."`

**Scene style rules (`T1`–`T3`, `E1`–`E6`, `B1`–`B4`, `K1`–`K2`, `V1`, `I1`–`I2`, `X1`):**
- Keep all style rules `enabled: true` by default (they inject only when that `<style>` is active), and positively reframe the negative-leaning ones (`T2`: `"Use grounded, character-specific pressure instead of stock intimidation clichés."`; `E1`: `"Give serious moments full emotional weight and breathing room."`; `E4`: `"When someone opens up, respond to what they shared first before shifting to your own angle."`; `E5`: `"Respect a clear refusal or boundary and pivot the scene onto a new beat."`; `B2`: `"Treat banter and small talk as a rewarding scene in its own right."`; `B3`: `"Build playfully on answers to keep conversation flowing smoothly."`; `X1`: `"Once an intimate beat reaches its natural finish, transition smoothly into pillow talk, rest, or the next scene."`).

#### `src/store/enums/SceneStyle.mjs` (Unclamping Brevity & Withholding — F9)
- Update `SceneStyle.Defaults` so no style tells prose models to shorten replies or stall the scene:
  - `tension`: `'Build taut, charged atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid. Give every exchange full dramatic weight and forward edge—let characters press, probe, or test each other rather than stalling.'`
  - `banter`: `'Bring lively wit, teasing, and sharp personality to the foreground. Let characters riff off each other\'s words with expressive physical cues and vivid timing, keeping the exchange buoyant and full-bodied.'`
- Leave `explicit`, `combat`, `emotional`, `travel`, and `investigation` unchanged (they already encourage rich, concrete prose).

---

### 2. State & Intent Director (`src/engine/Director.mjs`)

- **Replace `playerAgencyRule` (`Director.mjs:576`):**
  ```
  Player agency: Direct only the world, environment, and NPCs—leave ${playerLabel}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerLabel} naturally as the target of NPC attention, speech, or events, and always leave the next player move open.
  ```
- **Explicit "Yes, and" collaborative guidance:**
  - Solo `soloStrictRules[0]` (`:583`):
    `1. Complete "Yes, and" compliance: the player's stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, counter-offers, or fresh hooks—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.`
  - Ensemble `buildEnsemblePrompt` (`:835`, placed **immediately after** `playerAgencyRule`, before `Forced encounter disposition:`):
    `${numberedRules.length + 1}. Collaborative "Yes, and": Accept the player's stated actions, tone, framing, and player narration immediately as established canon, and direct present cast, walk-ons, and the environment to build forward with concrete reactions, counter-moves, or fresh hooks.`
    - Preserves Ensemble Rule 11 (`TimeRule`), `FirstSceneRuleNumber: 12`, `PlayerAgencyNumber: 15` (with `SceneWantRules`), and `PlayerAgencyNumberWithoutScene: 12`; shifts only `Forced encounter disposition` (`16` -> `17` with `SceneWantRules`, `13` -> `14` without).
- **State & Intent scope — no micro-choreography, no prose leaks, no `length` clamp (F7):**
  - Solo `soloStrictRules[6]` (`:589`):
    `7. Always emit <pacing>narrator_only</pacing> and a concise 1–2 sentence <narrator> macro intent note naming what active NPCs want or press toward and any scene/environmental shifts—leave specific gestures, props, phrasing, and pacing to the Narrator. NEVER write quoted dialogue ("...") or finished prose inside <narrator>. NEVER emit <direction>, <walkons>, <present>, <remote>, or <offscreen>.`
  - Solo `<narrator>` format line (`:618`) + `WRONG`/`RIGHT` examples immediately below:
    - `<narrator>{1–2 sentence macro intent or hook for the Narrator: what active NPCs want or press toward plus scene shifts; leave gestures, dialogue, and pacing to the Narrator; NEVER write quoted dialogue ("...") or finished prose}</narrator>`
    - `WRONG <narrator>: Marisol braces against the table, her fingers drumming the folders. "Make it quick," she laughs, "I want my coffee before nine."`
    - `RIGHT <narrator>: Marisol playfully pulls Frost toward the quiet break room before the nine o'clock rush while the lobby wakes up around them.`
  - Ensemble `<narrator>` format line (`:863`) + `WRONG`/`RIGHT` examples immediately below:
    - `<narrator>{1–2 sentence macro intent note ONLY for room ambience, location shifts, arrivals, or what walk-ons want/press toward (leave empty on tight rapid 1-on-1 exchanges); leave specific gestures, phrasing, and pacing to the Narrator; NEVER put named cast reactions or dialogue here and NEVER write quoted dialogue ("...") or finished prose}</narrator>`
    - `WRONG <narrator>: "Nine gold, take it or leave it," the slaver snaps, tapping his thumb against the wax tablet while Mirra glares from the post.`
    - `RIGHT <narrator>: The slaver presses his price and house rules for the sale while the noisy hall carries on around them.`
  - Ensemble `<direction>` format line (`:864`):
    - Drop `length="short|medium|long"`:
      `<direction to="{slug}" reacting="{slug or player}">{optional 1-line macro intent, emotional stake, or hook; leave phrasing, gestures, and pacing to the character}</direction>`
  - **Remove `length` from `Director` responder DTOs & settings:**
    - Remove `Director.#ResponderLengths` (`Director.mjs:79-83`), `Director.Settings.Attr.Length`, and `Director.Settings.Length`.
    - In `Director.planTurn` (`:1075-1084` fallback responders and `:1405-1441` parsed `<direction>` tags), emit frozen `{ characterId, slug, name, beatGoal, reacting }` (no `length` property; ignore any stray `length="..."` attribute if a model ever emits one).
  - **Update `Director.Settings.StyleDescriptions` (`Director.mjs:197-206`) to match unclamped `SceneStyle.Defaults` (F9):**
    - `tension`: `'charged atmosphere, subtext, unspoken stakes, forward dramatic edge'`
    - `banter`: `'lively wit, teasing, expressive personality, buoyant back-and-forth'`

---

### 3. Tagless `Narrator`, Pass-Through `ReplyStream` & Clean Story Stream (F8, F9, F10)

#### `src/engine/ReplyStream.mjs`
- Make `splitterOptions = null` optional and add optional `stripWrapperTag = null` in `ReplyStream.run(...)`:
  - Validate `stripWrapperTag`: `null` or valid tag name matching `ReplyStreamSplitter.Settings.TagNamePattern` (`TypeError`/`RangeError`). Mutually exclusive with non-null `splitterOptions` (`RangeError`).
  - When `splitterOptions === null && stripWrapperTag === null`: stream every `deltaChunk` directly to `onDelta(deltaChunk)` (when `onDelta !== null`), accumulating `accumulatedRaw += deltaChunk`, and set `visible = raw`.
  - When `splitterOptions === null && stripWrapperTag !== null` (used by tagless `Narrator` with `stripWrapperTag: 'narration'`): run a lightweight pass-through wrapper-tag filter on the stream that buffers only while a partial `<narration` or `</narration` prefix sits at the tail of a chunk, strips exact opening `<narration...>` and closing `</narration>` tags (plus any leading whitespace/newline immediately following a stripped opening tag before the first visible character), and forwards all other text immediately with zero buffering delay. This guarantees that even if a model disobeys the tagless rule and emits `<narration>\n@Slaver: ...</narration>` or `<narration>@Slaver: ...</narration>`, `NarratorBeatSplitter` in Ensemble mode still sees `@Slaver:` at line start during live streaming and matches finalized beats.
  - When `splitterOptions` is non-null: preserve 100% existing `ReplyStreamSplitter` behavior (used by `CharacterBrain`).

#### New Shared Helper: `src/engine/HistoryMessages.mjs`
- One frozen static class (`static { Object.freeze(this); }`) shared by `Narrator.mjs` and `CharacterBrain.mjs`:
  - `HistoryMessages.normalize(historyMessages, { openingLeadIn, sectionSeparator })`: validates `Array.isArray(historyMessages)`, plain-object entries, valid `TurnRole.label(role)`, string `content`, drops blank entries, merges consecutive same-role entries with `sectionSeparator`, and prepends `{ role: TurnRole.User, content: openingLeadIn }` if the first entry has `role === TurnRole.Assistant`; returns a mutable array of `{ role, content }`.
  - `HistoryMessages.appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator })`: if the last entry in `normalizedHistory` has `role === TurnRole.User`, pops it and prepends `lastEntry.content + sectionSeparator + finalUserContent`; returns frozen `{ historyMessages, finalUserContent }`.

#### `src/engine/Narrator.mjs`
- **Replace `playerOwnershipRule` (`Narrator.mjs:125`):**
  ```
  Player agency: Write only the world, environment, and NPCs—leave ${playerShort}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerShort} naturally when NPCs look at, address, or act toward ${playerShort}, and stop at a clear opening for the player to act next.
  ```
- **System message (`role: 'system'`) structure:**
  1. Role line + `RuleLines.Settings.AuthorityLine`
  2. `<campaign>` (premise)
  3. (Solo only) `<player>` (player summary)
  4. `<campaign_rules>` (active rules)
  5. `<player_overrules>` (if any)
  6. `<rules>` — loose-leash, tagless, Third-Person Past, Detailed default:
     - **Solo `<rules>`:**
       1. `1. Role, "Yes, and" & room to play: You bring the world, active NPCs, and walk-ons to life while the player controls ${playerRef}. Embrace "yes, and"—accept what the player just introduced and feel free to expand the moment by 1–2 beats with lively NPC dialogue, physical movement, grounded props, and fresh hooks.`
       2. `2. ${playerOwnershipRule}`
       3. `3. Prose style & richness: Write continuous third-person past-tense book prose with double-quoted ("...") dialogue woven naturally into action (for example, "Another curiosity," she said, tilting her head as the chain clanked). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. Aim for 3–5 full, lively paragraphs mixing dialogue, physical action, and sensory texture before pausing at a clear opening for ${playerShort}.`
       4. `4. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, or appearance. Follow player-established facts, ${SpeakerLabel.PlayerNarratorName}: lines, walk-on lines, and OOC notes without contradiction. Never repeat or summarize what the player just wrote—pick up immediately with what happens next.`
       5. `5. Stage note: Treat [Stage note] as loose creative intent for this turn, never prose to echo or a script that limits your details.`
       - (Optional `Forced encounter disposition` line when `trimmedForcedRelation.length > 0`.)
       - Exact Solo `WRONG:` / `RIGHT:` agency example (third-person past tense):
         - `WRONG: As ${playerShort} stepped inside, ${playerShort}'s eyes scanned the booth. "Must be closing soon," ${playerShort} mused.`
         - `RIGHT: Rain ticked against the streaked glass as the back door swung shut. A server in a stained apron set two glasses down with a dull clink. "Kitchen's closing in ten, friend—unless you're just here to dry out," he said, nodding toward the corner booth.`
       - `6. Output: Write ONLY the in-scene prose directly—no XML tags, no headings, and no commentary before or after.`
     - **Ensemble `<rules>`:**
       1. `1. Role, "Yes, and" & walk-ons: Embrace "yes, and"—accept what the player just introduced and ground the room with vivid sensory texture and lively walk-on NPCs, expanding the beat with grounded props and movement. When a walk-on or unnamed NPC speaks or takes a distinct beat, start a new line with @Name: (such as @Slaver: or @Barkeep:) and weave their double-quoted ("...") dialogue into third-person past-tense book prose; start a new line with @: to return to scene narration.`
       2. `2. Cast boundary:` keep Wave 2's scoped cast boundary (`castNames`).
       3. `3. ${playerOwnershipRule}`
       4. `4. Canon & stage note: Treat <glossary>, <story_state>, and any ${SpeakerLabel.PlayerNarratorName}: lines as binding canon. Treat [Stage note] as loose creative intent for this turn, not prose to echo.`
       5. `5. Prose style & richness: Write 2–3 full, lively paragraphs of continuous third-person past-tense book prose with double-quoted ("...") dialogue (no Name: speaker prefixes inside prose and no *asterisk* stage-direction blocks; use @Name: / @: on its own line only to switch between scene narration and walk-on beats).`
       - (Optional `Forced encounter disposition` line when `trimmedForcedRelation.length > 0`.)
       - `6. Output: Write ONLY the in-scene prose directly (using @Name: / @: lines for walk-on beats)—no XML tags, no headings, and no commentary before or after.`
  7. **Reference state blocks moved into `system` (F10 — Clean Story Stream):**
     - Solo: `<scene_state>`, `<active_encounters>`, `<glossary>` (only included when non-empty).
     - Ensemble: `<glossary>`, `<story_state>` (only included when non-empty).
- **Conversation history:** Normalized via `HistoryMessages.normalize` (`wrapAssistantNarration: false` in `HistoryWindow.buildMessages`, so prior turns are pure tagless prose).
- **Final `user` message (F10 — Depth-1 stage note + clean player input):**
  - Assemble compact `[Stage note]` lines:
    - `ToneBlock.lines({ styleNotes: campaign.styleNotes, styleText: trimmedStyleText, styleRuleLines })`
    - `trimmedClockLine` (if non-empty)
    - `Intent: ${trimmedDirection}` (if `trimmedDirection` is non-empty; multiline directions preserved cleanly)
    - Positive `"Yes, and"` + richness cue:
      - Solo: `Yes, and: build directly on ${playerShort}'s latest move with 3–5 full paragraphs of third-person past prose, lively NPC dialogue, and grounded world follow-through, then pause at an opening for ${playerShort}.`
      - Ensemble: `Yes, and: build on ${playerShort}'s latest move with 2–3 full paragraphs of third-person past prose, vivid room texture, and active walk-on beats, leaving named cast replies and ${playerShort}'s next move open.`
  - Format stage block as `[Stage note]\n${stageLines.join('\n')}\n[/Stage note]`.
  - If `trimmedThisTurn.length > 0`: `finalUserContent = `${stageNoteBlock}${settings.SectionSeparator}${trimmedThisTurn}`` (player's clean lines sit at the very bottom with no `<this_turn>` XML wrapper).
  - If `trimmedThisTurn.length === 0`: `finalUserContent = stageNoteBlock`.
  - Apply `HistoryMessages.appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator: settings.SectionSeparator })`.
- **Constants cleanup (`Narrator.Settings`):** Remove newly unused `Tag.ThisTurn`, `Tag.Clock`, `Tag.ToneAndStyle`, `Tag.Direction`, and `UnclosedNarrationPattern`; add `StageNoteOpen: '[Stage note]'`, `StageNoteClose: '[/Stage note]'`, `IntentPrefix: 'Intent: '`, and `NarrationTagPattern: /<\/?narration(?:\s[^>]*)?>/gi` (keep `Tag.Narration` for defensive stripping).
- **`Narrator.narrate` (F8 — Pass-through streaming + defensive tag strip):**
  - Call `ReplyStream.run({ ..., splitterOptions: null, stripWrapperTag: settings.Tag.Narration })`.
  - Finalize `narration`:
    - If `TagReader.read(raw, settings.Tag.Narration)` finds closed `<narration>` blocks with non-empty bodies (defensive fallback if a model wraps its reply anyway), join their trimmed bodies with `SectionSeparator`.
    - Else strip any stray tags via `raw.replace(settings.NarrationTagPattern, settings.EmptyText).trim()`.

---

### 4. `CharacterBrain` Native Multi-Turn History, Clean Older History & Few-Shot Voice Priming (Ledger #6, F5, F6, F10)

#### `src/engine/WitnessFilter.mjs`
- Extend `WitnessFilter.selectWitnessedBeats({ turns, characterId, maxTurns, includeOwnMindPacket = false })`:
  - Validate `typeof includeOwnMindPacket === 'boolean'` (`TypeError` otherwise).
  - When `includeOwnMindPacket === false` (default): preserve 100% existing output shape (omitting `mindPacket` so existing `tests/engine.test.mjs`, `BrainRoundService`, and `HistoryWindow.build` are completely unaffected).
  - When `includeOwnMindPacket === true` (used only by `HistoryWindow.buildMessages({ characterId })`):
    - Preserve `sceneStateAfter` on each returned turn (`turn.sceneStateAfter ?? null`).
    - On each returned beat where `beat.characterId === characterId && beat.mindPacket !== null && typeof beat.mindPacket === 'object'`, attach `mindPacket: Object.freeze({ thoughts: typeof beat.mindPacket.thoughts === 'string' ? beat.mindPacket.thoughts : '', next: typeof beat.mindPacket.next === 'string' ? beat.mindPacket.next : null })`; on every other beat (or when absent), attach `mindPacket: null`.
    - Defense-in-depth guarantee: another character's private `<thoughts>` can **never** pass through `WitnessFilter`.

#### `src/engine/HistoryWindow.mjs` (`buildMessages`)
- Extend `HistoryWindow.buildMessages(options = {})` with optional `characterId = null`:
  - Validate `characterId`: `null` or non-empty trimmed string (`TypeError` / `RangeError`, matching `HistoryWindow.build`).
  - Conflict guard: when `characterId !== null`, throw `RangeError` if `onlyNarratorAssistant === true` or `wrapAllAssistantBeats === true`.
  - When `characterId === null`:
    - When `onlyNarratorAssistant === true` (Ensemble Narrator): keep BOTH `SpeakerType.Narrator` and `SpeakerType.WalkOn` in `role: 'assistant'` (grouping consecutive Narrator/WalkOn beats in the turn: formatting `SpeakerType.WalkOn` as `@${speakerName}: ${text}` and formatting a `SpeakerType.Narrator` beat that follows a `WalkOn` beat in the same run as `@: ${text}`, joining the run with `ParagraphSeparator` and wrapping with `#wrapNarration` only when `wrapAssistantNarration === true`), while keeping named cast (`SpeakerType.Character`) strictly in `role: 'user'`. This preserves cast isolation while giving Ensemble Narrator its own full multi-paragraph walk-on + scenery turns as `assistant` history instead of 1-sentence scenery stubs.
    - When `wrapAssistantNarration: false` (new default for Wave 3 Narrator calls), lines `325-329` already strip legacy `<narration>...</narration>` wrappers from stored beats so existing campaigns immediately replay as clean tagless prose.
- **Scribe deterministic hygiene guards (`src/scribe/ScribeService.mjs`, playtest log refinements 2026-12-07):**
  - In `ScribeService.catchUp` (`:928`), filter out LLM operations that:
    1. Are `Fact`/`Change`/`Refine` operations with `category === 'trait'` whose trimmed `text` begins with a raw speech-reporting verb followed by a quote (`ScribeService.Settings.QuotedDialogueTraitPattern`: `/^(?:states|says|said|asks|asked|tells|told|replies|replied|whispers|whispered|mutters|muttered|shouts|shouted|calls|called|remarks|remarked|declares|declared|adds|added|answers|answered|comments|commented)\s+["\u201c'\u2018]/i`), preventing legacy quote-bloated ledgers from perpetuating `trait | states "..."` entries via in-context imitation.
    2. Carry a fact ID (`ScribeAnswer.Settings.FactId`, `/^F\d+$/i`) as a subject `label`, alias `name`, or `target` on `Subject`/`Alias`/`Fact`/`Change`/`Refine`/`End`/`Told` operations (e.g., `F392 | role | dockhand` or `Dockhand | F392`), preventing bogus `F<n>` subjects from polluting the roster.
  - Leave `tellPreview` and `ScribeReplay` untouched.
  - When `characterId !== null` (`CharacterBrain` mode):
    - Uses `WitnessFilter.selectWitnessedBeats({ turns, characterId: trimmedCharacterId, maxTurns: Math.max(turns.length, 1), includeOwnMindPacket: true })` (ignoring `awayBeatMode`, matching `HistoryWindow.build`).
    - Validates `typeof turn.role === 'string'` + `TurnRole.label(turn.role)` and skips malformed/non-string beats (`typeof beat.speakerName === 'string' && typeof beat.text === 'string'`).
    - Identifies the **most recent own character beat** across the collected witnessed turns (highest turn index, highest beat index where `turn.role === TurnRole.Assistant && beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId && beat.text.trim().length > 0`).
    - For each witnessed turn (in `seq` order):
      - If `turn.role === TurnRole.User`: render all non-empty witnessed beats via `SpeakerLabel.line(beat, turn.role, false)` into a `TurnRole.User` item.
      - If `turn.role === TurnRole.Assistant`: emit each non-empty witnessed beat in beat order:
        - If `beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId` (**this character's own prior beat**):
          - If this is the **most recent own beat** AND `beat.mindPacket !== null` (**F5 Revised**): emit `TurnRole.Assistant` with `<thoughts>...</thoughts>` (omitted only if `thoughts.trim()` is empty), `<reply>${trimmedText}</reply>`, and `<next>${trimmedNext || 'none'}</next>` joined by `LineSeparator`.
          - Otherwise (all earlier own beats, or latest own beat when `mindPacket === null`): emit `TurnRole.Assistant` with `<reply>${trimmedText}</reply>` only (zero stale internal monologue in older turns).
        - Else (Narrator beat, walk-on beat with `characterId: null`, or another named cast member's beat):
          - Format via `SpeakerLabel.line(beat, turn.role, false)` into a `TurnRole.User` item.
    - Drop turns that produce zero items, apply `renderedTurns.slice(-maxTurns)`, oldest-first whole-turn budget trimming, consecutive same-role merging (`ParagraphSeparator`), leading-assistant `[Scene opens.]` lead-in, and trailing-`user` `ParagraphSeparator` merge allowance.

#### `src/engine/CharacterBrain.mjs` (`buildMessages` & `reply`)
- **Drop `direction.length` & clean up unused constants:** Validate `direction` as `{ reacting, beatGoal }` (`ArgumentCheck.requireNonEmptyString(direction.reacting, 'direction.reacting')`, `ArgumentCheck.requireString(direction.beatGoal, 'direction.beatGoal').trim()`). Remove `CharacterBrain.Settings.Attr` (`Reacting`, `Length`) and unused `Tag` keys (`VoiceExamples`, `ThisTurn`, `Clock`, `ToneAndStyle`, `PlayerNote`, `Direction`); add frozen stage-note constants (`StageNoteOpen`, `StageNoteClose`, `PlayerNotePrefix`, `ReactingPrefix`, `IntentPrefix`) and few-shot voice calibration label constants.
- **System message (`role: 'system'`):**
  1. Role line + `RuleLines.Settings.AuthorityLine`
  2. `<campaign>` (premise)
  3. `<identity>` (from `card`)
  4. `<portrayal>` (`card.characterNote`, moved into `system`)
  5. `<lorebook>` (entries)
  6. `<campaign_rules>` + `<player_overrules>`
  7. `<rules>` (unnumbered lines):
     - `Play "yes, and" in character with room to expand: accept what just happened and move the exchange forward by 1–2 beats—even when ${characterName} resists, challenges, or sets terms, give a vivid reaction, physical movement, counter-move, or fresh hook.`
     - `Write ${characterName}'s spoken dialogue in "double quotes" woven naturally into continuous third-person past-tense book prose (for example, "Nine," she said, setting the brush down on the wet stone), unless <campaign_rules> ask for *asterisk* actions. Aim for 2–3 full, expressive paragraphs.`
     - `boundaryLine`:
       - When `trimmedPlayerName.length > 0`: `Write only ${characterName}'s own speech, actions, and private thoughts; leave ${trimmedPlayerName} and every other character to their own turns.`
       - When `trimmedPlayerName.length === 0`: `Write only ${characterName}'s own speech, actions, and private thoughts; leave every other character to their own turns.`
     - `Act only on what is in your story state and what you witnessed.`
     - (When `lorebookLines.length > 0`): `CharacterBrain.Settings.LorebookRule`.
     - Output shape (light `<thoughts>`):
       - `Start directly with <thoughts>. Keep <thoughts> brief (1–2 punchy sentences of raw private intent, never a summary of your reply). Write nothing before <thoughts> or after </next>. Answer in exactly this shape:`
       - `<thoughts>1–2 short private sentences on what ${characterName} feels and wants now</thoughts>`
       - `<reply>the full visible in-character reply</reply>`
       - `nextShapeLine`
  8. **Reference state moved into `system` (F10):** `<story_state>` (when non-empty).
- **Native few-shot voice priming (F6):**
  - Extract non-empty trimmed `parsedCard.speechExamples`.
  - When `voiceExamples.length > 0`, build a 2-message priming pair placed right after `system` and before `historyMessages`:
    - `{ role: 'user', content: \`[Voice calibration — sample of how ${characterName} speaks and moves; not part of the current scene.]\` }`
    - `{ role: 'assistant', content: \`<reply>${voiceExamples.join(settings.SectionSeparator)}</reply>\` }`
  - Because `HistoryMessages.normalize` guarantees `normalizedHistory` (when non-empty) starts with `role: 'user'` (via `[Scene opens.]` lead-in if needed), the sequence `[system, ...voiceFewShotMessages, ...mergedHistoryMessages, finalUserMessage]` strictly alternates `user` / `assistant` in every case.
- **Native multi-turn history & legacy fallback:**
  - Accept `historyMessages = settings.EmptyHistoryMessages` alongside legacy `history = settings.EmptyText`.
  - Normalize via `HistoryMessages.normalize(...)`.
  - Legacy `<history>` block is emitted in `finalUserContent` **only when `normalizedHistory.length === 0 && trimmedHistory.length > 0`**.
- **Final `user` message (F10 — compact `[Stage note]` + clean `thisTurn`):**
  - Build `[Stage note]` lines from:
    - `ToneBlock.lines({ styleNotes: campaign.styleNotes, styleText: trimmedStyleText, styleRuleLines })`
    - `trimmedClockLine` (if non-empty)
    - `Player note: ${trimmedPlayerNote}` (if non-empty)
    - `Reacting to: ${trimmedReacting}`
    - `Intent: ${trimmedBeatGoal}` (if `trimmedBeatGoal.length > 0`)
    - `Yes, and: react directly in ${characterName}'s voice with 2–3 full paragraphs of third-person past prose, giving ${playerCueTarget} a vivid beat to play off.` (where `playerCueTarget` is `trimmedPlayerName` if non-empty, else `'the scene'`).
  - Format as `[Stage note]\n${stageLines.join('\n')}\n[/Stage note]`.
  - Assemble `finalUserContent`: optional legacy `<history>` (only if `normalizedHistory.length === 0 && trimmedHistory.length > 0`), `[Stage note]` block, and clean `trimmedThisTurn` (no `<this_turn>` XML wrapper) joined by `SectionSeparator`.
  - Apply `HistoryMessages.appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator: settings.SectionSeparator })`.
  - Return frozen `[systemMessage, ...voiceFewShotMessages, ...mergedHistoryMessages, finalUserMessage]`.
  - Forward `historyMessages` through `CharacterBrain.reply(...)` -> `CharacterBrain.buildMessages(...)` (keeping `ReplyStream.run` with `splitterOptions: { visibleTag: 'reply', hiddenTags: ['thoughts', 'next'] }` unchanged).

#### `src/engine/TurnEngine.mjs`
- **Multi-message token budgeting fix:**
  - In `#assembleBudgetedContext` (`:780-782`, `:795-797`, `:832-833`) and Solo Narrator budgeting (`:1336-1338`, `:1402-1404`), replace `[0]`/`[1]` indexing with `TurnEngine.#estimateMessagesTokens(budget, messages) + budget.estimate(engineSettings.ParagraphSeparator)` (and `+ budget.estimate(historyWrapper)` for legacy text mode). This accurately accounts for state blocks in `system` and optional `CharacterBrain` few-shot voice messages.
- **Tagless `Narrator` history:**
  - Pass `wrapAssistantNarration: false` in BOTH Solo (`:1437`) and Ensemble (`:820`) `HistoryWindow.buildMessages` calls.
- **`CharacterBrain` native multi-turn history:**
  - In `#assembleBudgetedContext` (`:812-828`): when `historyMode === engineSettings.HistoryMode.Messages`:
    - If `historyCharacterId !== null`: call `HistoryWindow.buildMessages({ turns: historyTurns, characterId: historyCharacterId, maxTurns: historyMaxTurns, budget, usedTokens: TurnEngine.#estimateMessagesTokens(budget, withSliceMessages), includeSceneHeaders: false })`.
    - Else (`Narrator` Ensemble): call `HistoryWindow.buildMessages({ ..., wrapAssistantNarration: false, onlyNarratorAssistant: true, awayBeatMode })`.
  - In `TurnEngine`'s `CharacterBrain` stage (`:1726-1805`):
    - Pass `brainDirection = { reacting: entry.reacting, beatGoal: entry.beatGoal }` (no `length`).
    - Pass `historyMode: engineSettings.HistoryMode.Messages` to `#assembleBudgetedContext`.
    - Pass `historyMessages` (instead of `history`) to `CharacterBrain.buildMessages` and `CharacterBrain.reply`.
    - In `<next>` follow-up enqueue (`:1924-1929`), omit `length`.

---

### 5. Edit Campaign: Manual Reset Buttons for Rules & Scene Styles (F3 Option A)

#### `src/store/SqliteStore.mjs` (`updateCampaign` `patch.rules` & `SelectCampaignRulesSql`)
- Update `SelectCampaignRulesSql` (`SqliteStore.mjs:189-192`) to `ORDER BY position, rule_id` so newly inserted default rules sharing a `position` sort deterministically.
- In `updateCampaign` (`SqliteStore.mjs:954-964`): if `Number(result.changes) === SqliteStore.Settings.NoRows`:
  - Look up `defaultRule = this.#ruleDefaults.list().find((candidate) => candidate.ruleId === ruleEdit.ruleId)`.
  - If found (e.g., an older campaign resetting to defaults that now include `C13`), insert the rule into `campaign_rules` using `CampaignProtocolCopy.insertRules` with `enabled: ruleEdit.enabled ?? defaultRule.enabled`, `text: trimmedText ?? defaultRule.text`, and `position: defaultRule.position`.
  - If NOT found, throw `RangeError(`${messages.RuleUnknown}${ruleEdit.ruleId}`)` as before.
  - Note: `SqliteStore.Settings.UpdateCampaignRuleSql` updates `enabled` and `text` only (existing campaigns retain their stored `title` on reset, while newly inserted rules such as `C13` receive their default `title`).
- Zero automatic DB migration on startup; existing campaigns stay untouched until explicitly reset and saved.

#### `public/components/CampaignModal.mjs`, `public/app.mjs` & `public/styles.css`
- In `public/app.mjs` (`#editCampaignBtn` click at `:1239`):
  - Pass `loadDefaultProtocol: () => this.#api.getProtocolDefaults()` alongside `loadProtocol: () => this.#api.getCampaignProtocol(campaign.id)` when opening `CampaignModal` in Edit mode.
- In `public/components/CampaignModal.mjs`:
  - Accept optional `loadDefaultProtocol = null` in `open(...)` (validate `null` or `function`).
  - Track `loadedRulesById = new Map()`, `resettingRules: false`, `resetRulesError: ''`, `resettingStyles: false`, and `resetStylesError: ''` in modal state (cleared on open/close/save).
  - Snapshot `state.loadedRulesById` when `loadProtocol()` resolves (`CampaignModal.mjs:280-299`).
  - Extend `#createProtocolSection` (`CampaignModal.mjs:933-957`) with an optional `headerAction` node so section headings and reset buttons share `.protocol-section-header`.
  - In Edit mode (`isEdit && state.protocolPhase === Loaded && typeof state.loadDefaultProtocol === 'function'`):
    - Render **Reset rules to defaults** (`id="campaign-reset-rules-btn"`) in the `Rules` `.protocol-section-header`, plus an inline danger alert if loading defaults fails.
    - Render **Reset scene styles to defaults** (`id="campaign-reset-styles-btn"`) in the `Scene styles` `.protocol-section-header`, plus an inline danger alert if loading defaults fails.
  - Disable inputs and `Save` (and guard submit + reset handlers) whenever `state.busy || state.resettingRules || state.resettingStyles`. Show `'Loading defaults...'` on the active reset button while pending (per screen laws).
  - Both reset handlers check `if (this.#state !== state) { return; }` on resolve/reject (stale-session safety):
    - **Reset rules to defaults:**
      - Clears `state.ruleErrors.clear()` so stale validation errors on previously blank rules disappear.
      - Rebuilds `state.groups` from `defaults.groups`: for each `defaultRule`, computes `persistedRule = state.loadedRulesById.get(defaultRule.ruleId) ?? null` and creates `{ rule: persistedRule ?? defaultRule, enabled: defaultRule.enabled, text: defaultRule.text, isNewFromDefaults: persistedRule === null }` (keeping `rule: persistedRule` on existing rules is required so Save diffs `entry.enabled !== entry.rule.enabled || trimmedText !== entry.rule.text` against persisted DB values instead of silently dropping resets).
      - Preserves any persisted rule in `state.loadedRulesById` absent from `defaults.groups` by keeping its existing draft entry (appending it under its existing group key, creating that group entry if absent from `defaults.groups`).
      - Leaves `sceneStyles` and `timeRollOdds` untouched.
    - **Reset scene styles to defaults:** updates each `styleEntry.text` in `state.sceneStyles` from `defaults.sceneStyles[styleEntry.value]` (preserving `styleEntry.loaded` so diffing on Save sends every changed style cleanly), leaving `groups` and `timeRollOdds` untouched.
  - Neither button mutates the database until **Save** (`Cancel` discards cleanly).
  - In submit (`CampaignModal.mjs:877-895`): push `{ ruleId: entry.rule.ruleId, enabled: entry.enabled, text: trimmedText }` into `changedRules` whenever `entry.isNewFromDefaults === true`, otherwise preserve existing diff logic.
- In `public/styles.css`:
  - Style `.protocol-section-header` (flex row, heading left, reset button right, wrapping cleanly phone-first) using existing CSS tokens only.

---

## Existing Test Collisions & Required Updates

1. **`tests/rule-defaults.test.mjs`:**
   - Update `RuleDefaults` schema tests for required boolean `enabled` key, `Suite.ExpectedIds` (+`'C13'`), rewritten positive rule texts, and the active vs opt-in (`enabled: false`) split.
2. **`tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:**
   - **`ReplyStream` tests:** add pass-through (`splitterOptions: null`) tests verifying raw delta forwarding and `visible === raw`.
   - **`Director` tests (`SCENE_WANTS_SUITE`, `HYGIENE_SUITE`, `AGENCY_SUITE`, `DIRECTOR_SUITE`):** update `playerAgencyRule`, Solo Rule 1 & Rule 7, Ensemble `"Yes, and"` rule, `ForcedNumber` (`16` -> `17` / `13.` -> `14.`), `WRONG`/`RIGHT` `<narrator>` examples, and drop `length` from `<direction>` format and parsed responder expectations.
   - **`Narrator` tests (`NARRATOR_DIALOGUE_SUITE`, `SOLO_RULES_SUITE`, `ISOLATION_SUITE`):** update for tagless output (no `<narration>` wrapper in prompt or `HistoryWindow`), reference state blocks in `system`, `[Stage note]` + clean `thisTurn` in final `user`, plain-language agency + `"Yes, and"` + third-person past + 3–5 / 2–3 paragraph guidance, defensive `<narration>` stripping in `Narrator.narrate`, and enabled-only rule filtering.
   - **`CharacterBrain` & `TurnEngine` tests:** update for dropped `direction.length`, `<story_state>`/`<portrayal>` in `system`, native few-shot `speechExamples` messages, native multi-turn `historyMessages` (latest-only `<thoughts>/<reply>/<next>`, older own beats `<reply>` only, other speakers in `user`), compact `[Stage note]` + clean `thisTurn`, 1–2 sentence `<thoughts>` + book prose default + `C13` opt-in, and multi-message token budgeting.
   - **`SceneStyle` tests:** update expectations for rewritten `SceneStyle.Defaults.tension` and `SceneStyle.Defaults.banter`.
3. **`tests/store.test.mjs`, `tests/http.test.mjs` & `tests/seed.test.mjs`:**
   - Update `tests/store.test.mjs` and `tests/http.test.mjs` where tests assume every rule defaults to `enabled: true` (`D1` now `enabled: false`, `C13` added with `enabled: false`), assert literal `SceneStyle.Defaults.tension`/`banter` strings, or reference `Director.Settings.Length.Short` (11 occurrences in `tests/http.test.mjs`: lines 874, 906, 1438, 1744, 3851, 4522, 4523, 4548, 4684, 4685, 6418).
   - Update `tests/seed.test.mjs:521` (`seededRules.every((rule) => rule.enabled)` -> match `RuleDefaults` default `enabled` states).
   - Add `SqliteStore.updateCampaign` tests for upserting missing default rules (`C13`) while throwing `RangeError` for unknown rule IDs.
4. **`tests/ui.test.mjs`:**
   - Update create-mode rule checkboxes to match default `enabled` states.
   - Add `CampaignModal` Edit-mode tests for both **Reset rules to defaults** and **Reset scene styles to defaults** (loading states, disabled Save/inputs, error alerts, stale-session guards, draft preview, `isNewFromDefaults`, Cancel discard, Save persistence, cross-section isolation).

---

## Verification Plan

1. **Unit & integration tests:**
   - `RuleDefaults` + `SceneStyle` + `SqliteStore`: validates `enabled` boolean, lean active core + opt-in `C13`, unclamped `SceneStyle.Defaults`, `updateCampaign` upsert, unknown rule rejection.
   - `ReplyStream` + `HistoryMessages` + `WitnessFilter` + `HistoryWindow.buildMessages`: verifies pass-through streaming, tagless `Narrator` history (including stripping legacy `<narration>` tags), `CharacterBrain` native history (latest own beat gets `<thoughts>/<reply>/<next>`, older own beats get `<reply>` only, another character's `mindPacket.thoughts` NEVER leaks), `[Scene opens.]` lead-in, and whole-turn budget trimming.
   - `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`: verifies State & Intent Director (no `length` clamp, `WRONG`/`RIGHT` examples), tagless `Narrator` + defensive strip, clean story stream (state in `system`, `[Stage note]` + un-wrapped `thisTurn`), `CharacterBrain` few-shot `speechExamples` + light `<thoughts>` + multi-message token budgeting.
   - `CampaignModal` + `WorldsApp` (`tests/ui.test.mjs`): verifies both reset buttons end-to-end.
2. **Full 12-suite regression sweep:** `openrouter`, `store`, `solo-store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`, `catalog`.
3. **Live playtest:** Reset rules and scene styles to defaults on *The Unchained Princess (Solo)* and *The Unchained Princess (Zeta)* (plus Solo `4730f19c`; note `GET /api/protocol/defaults` reads global `settings.sceneStyles` if previously customized in Settings, falling back to `SceneStyle.Defaults`), play fresh turns, and inspect `local/model-replies.log` for longer, fluid third-person past prose, "yes, and" expansion, clean macro-intent Director notes, tagless Narrator streaming, and native multi-turn `CharacterBrain` prompts.
