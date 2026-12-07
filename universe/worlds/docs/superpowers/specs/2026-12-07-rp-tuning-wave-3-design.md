# RP Tuning Wave 3 Design Spec

Date: 2026-12-07
Scope: `universe/worlds`
Follows: `docs/superpowers/specs/2026-12-06-rp-tuning-wave-2-design.md`
Ledger: `docs/RP-TUNING-LEDGER.md` (Items #5 and #6; Brainstorm Decisions F1–F7)

## Goals

Wave 1 fixed sampling, Narrator history bleed, and place-native walk-ons; Wave 2 delivered Solo book prose, Ensemble cast isolation, `@Name:`/`@:` walk-on splitting, separate Ensemble beat cards, and per-campaign model/sampling isolation. Live playtesting (*The Unchained Princess* Solo & Ensemble plus Solo `4730f19c` in `local/model-replies.log`) exposed two remaining core RP-engine drags:

1. **Defensive, rule-heavy prompts fighting "yes, and" momentum (Ledger #5):**
   - `roleplay-rules.json` ships 37 core rules all enabled by default, many framed as negative blockers (`C2` "The player's effort is not rewarded by default", `N1`–`N11`, `C6`–`C10`), and `N1` duplicates hardcoded `playerOwnershipRule`.
   - Hardcoded `playerOwnershipRule` (`Narrator.mjs:125`) uses a 60-word grammatical-subject ban that scared DeepSeek into avoiding the player character's name entirely (*"the tall figure"* in `local/model-replies.log:15542,15564`).
   - Solo Director (`hermes-4-405b`) still emitted finished prose and quoted dialogue inside `<narrator>` (`local/model-replies.log:16256`) because `Director.mjs` lacks a concrete `WRONG`/`RIGHT` beat-brief example.
   - `CharacterBrain` still forces `*asterisk*` stage-direction blocks on every action, creating choppy fragments and a format mismatch against Narrator/walk-on book prose cards.
2. **`CharacterBrain` still sends a flat XML `<history>` blob instead of native multi-turn chat messages (Ledger #6):**
   - `Narrator` already uses alternating `user`/`assistant` messages via `HistoryWindow.buildMessages`, whereas `CharacterBrain` still sends a 2-message (`system` + monolithic `<history>` XML blob) request, weakening voice continuity and format adherence on smaller and frontier RP models alike.

## Locked Brainstorm Decisions (2026-12-07)

- **F1 (Scope):** Items **#5** ("Yes, and" prompt pass, negative rules & `playerOwnershipRule` / `playerAgencyRule`) + **#6** (`CharacterBrain` native multi-turn chat history) together in Wave 3.
- **F2 (Default `<campaign_rules>` weight & framing):** Keep ~4–6 sharp, positively framed "yes, and" core rules enabled by default per stage; keep remaining guardrails switchable in `roleplay-rules.json` with `enabled: false` by default; rewrite most negative rules (both default-on and opt-in) into positive phrasing.
- **F3 (Existing campaigns):** Add a manual **Reset rules to defaults** button in Edit Campaign (`CampaignModal`) that loads defaults from `GET /api/protocol/defaults` into the modal draft before Save. No automatic DB schema migration.
- **F4 (Agency boundary & "Yes, and"):** Replace the 60-word grammatical-subject ban in `Narrator.mjs` and `Director.mjs` with a crisp 2-sentence plain-language agency boundary + an explicit **"Yes, and"** lead rule in `Director`, `Narrator`, and `CharacterBrain` (may revisit softer sensory Option B after playtesting).
- **F5 (`CharacterBrain` native multi-turn `assistant` history format):** Character's own prior beats go in `role: 'assistant'` formatted as full `<thoughts>...</thoughts>\n<reply>...</reply>\n<next>...</next>` when `mindPacket` exists, else `<reply>...</reply>` (e.g., imported openings); all other witnessed speakers go in `role: 'user'` as observed scene lines.
- **F6 (`CharacterBrain` prose style):** Default `CharacterBrain` to continuous third-person book prose (matching Solo/Ensemble Narrator); preserve `BeatTextFormatter` `*asterisk*` rendering and ship an opt-in switchable `roleplay-rules.json` rule (`C13`, `enabled: false` by default) to test `*asterisk*` RP styling per campaign.
- **F7 (Director leak hardening & "Yes, and" steering placement):** Add a 2-line `WRONG`/`RIGHT` `<narrator>` beat-brief example + positive "Yes, and" rule in `Director.mjs`, and put a 1-sentence positive "Yes, and" steering cue in `<direction>` at the end of the final `user` message in `Narrator.mjs` and `CharacterBrain.mjs` (may revisit Depth-2 splicing later).

---

## Component Design

### 1. Switchable Default Rules & Positive Rewrite (`src/store/roleplay-rules.json`, `src/store/RuleDefaults.mjs`)

#### `src/store/RuleDefaults.mjs`
- Add `'enabled'` to `RuleDefaults.Settings.EntryKeys` (`Object.freeze(['id', 'title', 'stages', 'style', 'text', 'enabled'])`) and pass `enabled: entry.enabled` into `new CampaignRule({ ... })` (which throws `RangeError` when `'enabled'` is missing from `EntryKeys` and `TypeError` when `entry.enabled` is not a boolean).
- `SqliteStore.createCampaign` (`SqliteStore.mjs:748`) already computes `enabled: ruleSwitches[rule.ruleId] ?? rule.enabled`, so new campaigns and `GET /api/protocol/defaults` automatically pick up each rule's default `enabled` state with zero changes to `CampaignRule` or `CampaignProtocolCopy`.
- Keep all existing rule IDs (`D1`–`D10`, `N1`–`N14`, `C1`–`C12`, `W1`, `T1`–`T3`, `E1`–`E6`, `B1`–`B4`, `K1`–`K2`, `V1`, `I1`–`I2`, `X1`) and add `C13` (`Asterisk actions`, `stages: ['character']`, `style: null`, `enabled: false`) so existing rule IDs never break and campaigns can toggle `*asterisk*` RP formatting on demand.

#### `src/store/roleplay-rules.json` — Default-Enabled vs Opt-In Split & Positive Phrasing

**Active core rules by stage (default `enabled: true`):**
- **Director (5 active in Ensemble; 6 in Solo with `D10`):**
  - `D2` (*Every turn moves*, `enabled: true`): `"Advance something every turn—a choice, a reaction, a reveal, a counter-offer, or a shift in the room. When a beat circles, introduce a concrete move from someone present."`
  - `D5` (*Settled stays settled*, `enabled: true`): `"Treat resolved outcomes (escapes, bargains, refusals, captures, locked doors) and earned relationship shifts as lasting facts and build the next beat forward from them."`
  - `D6` (*Consequences carry forward*, `enabled: true`): `"Carry promises, favours, debts, betrayals, and witnesses forward so earlier choices visibly shape later beats."`
  - `D7` (*Plot from choices*, `enabled: true`): `"Grow the story out of the player's choices, the people present, rolled encounters, and active campaign hooks, keeping multiple paths open."`
  - `D9` (*Push when quiet*, `enabled: true`): `"When a scene slows down or pauses, have a present NPC act on their wants or surface an active hook as a fresh move, leaving the player room to answer."`
  - `D10` (*Name the NPCs' moves*, `enabled: true`, Solo-only via `RuleLines.Settings.SoloOnlyIds`): `"In <narrator>, state what active NPCs want this turn and the concrete move they make."`
- **Narrator (4 active in Ensemble; 5 in Solo with `N14`):**
  - `N6` (*Current scenery*, `enabled: true`): `"Anchor descriptions in the current place, season, and time of day, keeping established surroundings consistent until the scene changes them."`
  - `N7` (*Physical sense*, `enabled: true`): `"Ground physical actions in clear cause, movement, and space—crossing a room takes steps, and carried gear stays where it belongs."`
  - `N12` (*Build on the player's line*, `enabled: true`): `"Accept what the player just wrote and build on it: show how the place and the people present react, escalate, or open a new hook."`
  - `N13` (*Texture*, `enabled: true`): `"Weave a concrete sensory detail of the current place and a lived detail of the world (customs, prices, objects, bystanders) into the flow of the beat."`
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
  - `N1` (*Leave player actions open*): `"Keep the focus on the world and NPCs, leaving the player character's feelings, intentions, and outcomes for the player to write."` (Redundant with hardcoded boundary, opt-in reinforcement only.)
  - `N2` (*Preserve player backstory*): `"Leave the player character's unstated past, family, and abilities open for the player to define."`
  - `N3` (*Observable sensory prose*): `"Ground narration in what can be seen, heard, and felt in-scene, staying inside the fictional world."`
  - `N4` (*Show through behaviour*): `"Convey emotion through posture, voice, and physical behaviour so the action speaks for itself."`
  - `N5` (*Fresh phrasing*): `"Vary sentence openings, rhythms, and gestures across turns using specific, scene-earned details."`
  - `N8` (*Reveal lore naturally*): `"Weave setting lore gradually through dialogue, objects, and unfolding events."`
  - `N9` (*Steady richness*): `"Maintain vivid dialogue, action, and environmental detail throughout long scenes."`
  - `N10` (*Sound and sight*): `"Match perception to distance and space—whispers carry close, walls muffle talk, and public speech can be overheard."`
  - `N11` (*Follow directed events*): `"Keep major arrivals and plot events aligned with <direction>."`
- **Character opt-in (`enabled: false`):**
  - `C1` (*In-world knowledge*): `"Reason from what you have witnessed and learned inside your era and world."`
  - `C5` (*Earned emotions*): `"Let feelings respond to real causes in fitting proportion, shifting in natural steps and allowing mixed emotions."`
  - `C6` (*Relationships in stages*): `"Build trust, tension, warmth, or closeness organically across scenes so distance and touch match where the relationship stands."`
  - `C9` (*Within your abilities*): `"Work creatively within your established skills, magic, and limits."`
  - `C10` (*Grounded memories*): `"Draw on shared past events that actually happened in the story or your card, leaving unestablished history open."`
  - `C11` (*Human fallibility*): `"Allow yourself to misread, misjudge, or admit uncertainty when it fits the moment."`
  - `C12` (*Manner fits the place*): `"Adjust your bearing and tone to the setting—at work, in public, in private, or under pressure."`
  - `C13` (*Asterisk actions*): `"Format your spoken dialogue in \"double quotes\" and wrap your third-person actions and expressions in *asterisks* (for example, *She sets the brush down.* \"Nine.\")."`

**Scene style rules (`T1`–`T3`, `E1`–`E6`, `B1`–`B4`, `K1`–`K2`, `V1`, `I1`–`I2`, `X1`):**
- Keep all style rules `enabled: true` by default (they only inject when that specific `<style>` is active!), and positively reframe the negative-leaning ones (`T2`: `"Use grounded, character-specific pressure instead of stock intimidation clichés."`; `E1`: `"Give serious moments full emotional weight and breathing room."`; `E4`: `"When someone opens up, respond to what they shared first before shifting to your own angle."`; `E5`: `"Respect a clear refusal or boundary and pivot the scene onto a new beat."`; `B2`: `"Treat banter and small talk as a rewarding scene in its own right."`; `B3`: `"Build playfully on answers to keep conversation flowing smoothly."`; `X1`: `"Once an intimate beat reaches its natural finish, transition smoothly into pillow talk, rest, or the next scene."`).

---

### 2. Hardcoded Prompts: "Yes, And", Plain-Language Agency & Director Brief Examples

#### `src/engine/Director.mjs`
- **Replace `playerAgencyRule` (`Director.mjs:576`):**
  ```
  Player agency: Direct only the world, environment, and NPCs—leave ${playerLabel}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerLabel} naturally as the target of NPC attention, speech, or events, and always leave the next player move open.
  ```
- **Add explicit "Yes, and" collaborative improv guidance (exact text & numbering):**
  - Solo `soloStrictRules[0]` (`:583`, exact text):
    `1. Complete "Yes, and" compliance: the player's stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, counter-offers, or fresh hooks—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.`
  - Ensemble `buildEnsemblePrompt` (`:835`, placed **immediately after** `playerAgencyRule`, before `Forced encounter disposition:`):
    `${numberedRules.length + 1}. Collaborative "Yes, and": Accept the player's stated actions, tone, framing, and player narration immediately as established canon, and direct present cast, walk-ons, and the environment to build forward with concrete reactions, counter-moves, or fresh hooks.`
    - Preserves Ensemble Rule 11 (`TimeRule`), `FirstSceneRuleNumber: 12`, `PlayerAgencyNumber: 15` (with `SceneWantRules`), and `PlayerAgencyNumberWithoutScene: 12`; shifts only `Forced encounter disposition` (`16` -> `17` with `SceneWantRules`, `13` -> `14` without).
- **Add 2-line `WRONG`/`RIGHT` `<narrator>` brief example in BOTH Solo (`:618`) and Ensemble (`:863`) `systemPrompt` right below the `<narrator>` format line:**
  - Solo example:
    - `WRONG <narrator>: Marisol braces against the table as her skirt rides up. "Make it quick," she laughs, "I want my coffee before nine."`
    - `RIGHT <narrator>: Marisol leans into the moment with playful urgency, brushing folders aside and teasing Frost to hurry before the nine o'clock rush while the coffee machine chimes ignored.`
  - Ensemble example:
    - `WRONG <narrator>: "Nine gold, take it or leave it," the slaver snaps. Mirra glares silently from the post.`
    - `RIGHT <narrator>: The slaver weighs the coin purse, scratches the sale onto his wax tablet, and unlocks the floor post chain with a warning about the gate office stamp before second bell.`

#### `src/engine/Narrator.mjs`
- **Replace `playerOwnershipRule` (`Narrator.mjs:125`):**
  ```
  Player agency: Write only the world, environment, and NPCs—leave ${playerShort}'s dialogue, choices, actions, and inner thoughts to the player. You may refer to ${playerShort} naturally when NPCs look at, address, or act toward ${playerShort}, and stop at a clear opening for the player to act next.
  ```
- **Lead BOTH Solo and Ensemble `<rules>` with explicit "Yes, and" collaborative momentum:**
  - Solo Rule 1: `1. Role & "Yes, and": You bring the world, active NPCs, and walk-ons to life while the player controls ${playerRef}. Embrace "yes, and"—accept what the player just introduced, build directly on their momentum with lively NPC dialogue, reactions, or fresh hooks, and move the scene forward.`
  - Solo Rule 2: `2. ${playerOwnershipRule}`
  - Solo Rule 3 (`Narrator.mjs:186`): keep Wave 2's book-prose guidance verbatim (`3. Speaking & walk-ons: When active NPCs or walk-ons are present or enter the scene, weave their spoken dialogue in double quotes ("...") directly into continuous third-person book prose (for example, "Another curiosity," she says, tilting her head as the chain clanks). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. Give active NPCs a distinct spoken voice, attitude, and physical continuity; let walk-ons speak and react in grounded lines when present.`).
  - Solo `WRONG`/`RIGHT` example (`:206-207`): keep crisp and aligned with the plain-language agency rule.
  - Ensemble Rule 1: `1. Role & "Yes, and": Embrace "yes, and"—accept what the player just introduced and ground the scene with concrete sensory detail and lively walk-on NPCs. When a walk-on or unnamed NPC speaks or takes a distinct beat, start a new line with @Name: (such as @Slaver: or @Barkeep:) and weave their double-quoted ("...") dialogue into third-person book prose; start a new line with @: to return to scene narration.`
  - Ensemble Rule 2: Keep Wave 2's scoped cast boundary (`castNames`).
  - Ensemble Rule 3: `3. ${playerOwnershipRule}`
  - Ensemble Rule 5 (`Narrator.mjs:197`): keep Wave 2's book-prose + `@Name:`/`@:` rule verbatim.
- **Update `<direction>` final positive steering cue (`Narrator.mjs:244-246`, F7 Option A):**
  - Solo: `Yes, and: build directly on ${playerShort}'s latest move with active NPC dialogue, physical reactions, and world consequences, then stop at a crisp opening for ${playerShort}.`
  - Ensemble: `Yes, and: build directly on ${playerShort}'s latest move with vivid scene texture and active walk-on dialogue, leaving named cast replies and ${playerShort}'s next move open.`

#### `src/engine/CharacterBrain.mjs`
- **Update system role line & `<rules>` (`CharacterBrain.mjs:240-284`, F4 + F6 — keep `rulesLines` unnumbered, preserving `SHAPE_RULE_LINE`):**
  - `Play "yes, and" in character: accept what just happened and build the scene forward—even when ${characterName} resists, challenges, or sets terms, give a vivid reaction, counter-move, or hook that invites the next beat.`
  - `Write ${characterName}'s spoken dialogue in "double quotes" woven naturally into continuous third-person book prose (for example, "Nine," she says, setting the brush down on the wet stone), unless <campaign_rules> ask for *asterisk* actions. Keep actions in third person.`
  - `boundaryLine`:
    - When `trimmedPlayerName.length > 0`: `Write only ${characterName}'s own speech, actions, and private thoughts; leave ${trimmedPlayerName} and every other character to their own turns.`
    - When `trimmedPlayerName.length === 0`: `Write only ${characterName}'s own speech, actions, and private thoughts; leave every other character to their own turns.`
  - `Act only on what is in your story state and what you witnessed.`
  - (When `lorebookLines.length > 0`): keep `CharacterBrain.Settings.LorebookRule` (`'Your lorebook is what you have come to feel, believe and want. Let it colour what you say and do; do not recite it.'`).
  - Output shape (`Start directly with <thoughts>...`, `<thoughts>`, `<reply>`, `<next>` — unchanged!).
- **Update `<direction>` final positive steering cue (`CharacterBrain.mjs:300-302`, F7 Option A):**
  - Build `directionCue = \`Yes, and: react directly to what just happened in ${characterName}'s voice and give ${playerCueTarget} a vivid beat to play off.\`` (where `playerCueTarget` is `trimmedPlayerName` if non-empty, else `'the scene'`).
  - `directionBody = trimmedBeatGoal.length > 0 ? [trimmedBeatGoal, directionCue].join(settings.LineSeparator) : directionCue` (matching `Narrator.mjs:247-250`).

---

### 3. `CharacterBrain` Native Multi-Turn Chat History (Ledger #6, F5 Option A)

#### `src/engine/WitnessFilter.mjs`
- Extend `WitnessFilter.selectWitnessedBeats({ turns, characterId, maxTurns, includeOwnMindPacket = false })`:
  - Validate `typeof includeOwnMindPacket === 'boolean'` (`TypeError` otherwise).
  - When `includeOwnMindPacket === false` (default): preserve 100% existing output shape (omitting `mindPacket` so `tests/engine.test.mjs:689`, `BrainRoundService.#witnessedTurns`, and `HistoryWindow.build` are completely unaffected).
  - When `includeOwnMindPacket === true` (used only by `HistoryWindow.buildMessages({ characterId })`):
    - Preserve `sceneStateAfter` on each returned turn object (`turn.sceneStateAfter ?? null`).
    - On each returned beat where `beat.characterId === characterId && beat.mindPacket !== null && typeof beat.mindPacket === 'object'`, attach `mindPacket: Object.freeze({ thoughts: typeof beat.mindPacket.thoughts === 'string' ? beat.mindPacket.thoughts : '', next: typeof beat.mindPacket.next === 'string' ? beat.mindPacket.next : null })`; on every other beat (or when `beat.mindPacket` is absent), attach `mindPacket: null`.
    - Defense-in-depth guarantee: another character's private `<thoughts>` can **never** pass through `WitnessFilter`.

#### New Shared Helper: `src/engine/HistoryMessages.mjs`
- One frozen static class (`static { Object.freeze(this); }`) shared by BOTH `Narrator.mjs` and `CharacterBrain.mjs` (eliminating verbatim duplication across classes):
  - `HistoryMessages.normalize(historyMessages, { openingLeadIn, sectionSeparator })`: validates `Array.isArray(historyMessages)`, plain-object entries, valid `TurnRole.label(role)`, string `content`, drops blank entries, merges consecutive same-role entries with `sectionSeparator`, and prepends `{ role: TurnRole.User, content: openingLeadIn }` if the first entry has `role === TurnRole.Assistant`; returns a mutable array of `{ role, content }` ready for trailing-`user` merge.
  - `HistoryMessages.appendFinalUser(normalizedHistory, finalUserContent, { sectionSeparator })`: if the last entry in `normalizedHistory` has `role === TurnRole.User`, pops it and prepends `lastEntry.content + sectionSeparator + finalUserContent`; returns frozen `{ historyMessages, finalUserContent }`.

#### `src/engine/HistoryWindow.mjs` (`buildMessages`)
- Extend `HistoryWindow.buildMessages(options = {})` with optional `characterId = null`:
  - Validate `characterId`: `null` or non-empty trimmed string (`TypeError` / `RangeError`, matching `HistoryWindow.build`).
  - Conflict guard: when `characterId !== null`, throw `RangeError` if `onlyNarratorAssistant === true` or `wrapAllAssistantBeats === true` (Narrator-only flags are mutually exclusive with `characterId` mode).
  - When `characterId === null`: existing Solo & Ensemble Narrator behavior is 100% unchanged.
  - When `characterId !== null` (`CharacterBrain` mode):
    - Uses `WitnessFilter.selectWitnessedBeats({ turns, characterId: trimmedCharacterId, maxTurns: Math.max(turns.length, 1), includeOwnMindPacket: true })` (ignoring `awayBeatMode`, matching `HistoryWindow.build`, because `WitnessFilter` already isolates `@Mirra:` away beats to `[mirra.id]` via `TurnEngine.mjs:1176`).
    - Validates `typeof turn.role === 'string'` + `TurnRole.label(turn.role)` and skips malformed/non-string beats (`typeof beat.speakerName === 'string' && typeof beat.text === 'string'`), matching `#collectTurns`.
    - For each witnessed turn (in `seq` order):
      - If `turn.role === TurnRole.User`: render all non-empty witnessed beats via `SpeakerLabel.line(beat, turn.role, false)` into a `TurnRole.User` item.
      - If `turn.role === TurnRole.Assistant`: emit each non-empty witnessed beat in beat order:
        - If `beat.speakerType === SpeakerType.Character && beat.characterId === trimmedCharacterId` (**this character's own prior beat**):
          - Format as `TurnRole.Assistant` content (F5 Option A):
            - When `beat.mindPacket !== null`: build XML block with `<thoughts>...</thoughts>` (omitted only if `thoughts.trim()` is empty), `<reply>${trimmedText}</reply>`, and `<next>${trimmedNext || 'none'}</next>` joined by `LineSeparator`.
            - When `beat.mindPacket === null` (e.g., imported opening beat or edited legacy beat): wrap as `<reply>${trimmedText}</reply>`.
        - Else (Narrator beat, walk-on beat with `characterId: null`, or another named cast member's beat):
          - Format via `SpeakerLabel.line(beat, turn.role, false)` into a `TurnRole.User` item.
    - Drop turns that produce zero items, then apply `renderedTurns.slice(-maxTurns)`, oldest-first whole-turn budget trimming, consecutive same-role merging (`ParagraphSeparator`), leading-assistant `[Scene opens.]` lead-in, and trailing-`user` `ParagraphSeparator` merge allowance.

#### `src/engine/CharacterBrain.mjs` (`buildMessages` & `reply`)
- Accept `historyMessages = settings.EmptyHistoryMessages` (`readonly Readonly<{role: string, content: string}>[]`, default `Object.freeze([])`) alongside legacy `history = settings.EmptyText`.
- Normalize via `HistoryMessages.normalize(...)` and merge any trailing `user` entry into `finalUserContent` via `HistoryMessages.appendFinalUser(...)`.
- Wrap `<history>` in `userSections` **only when `normalizedHistory.length === 0 && trimmedHistory.length > 0`** (full backward compatibility for legacy callers while emitting clean native multi-turn messages whenever `historyMessages` is supplied).
- Return frozen `[systemMessage, ...mergedHistoryMessages, finalUserMessage]`.
- Forward `historyMessages` through `CharacterBrain.reply(...)` -> `CharacterBrain.buildMessages(...)`.

#### `src/engine/TurnEngine.mjs` (`#assembleBudgetedContext` & `CharacterBrain` call)
- In `#assembleBudgetedContext` (`TurnEngine.mjs:812-828`):
  - When `historyMode === engineSettings.HistoryMode.Messages`:
    - If `historyCharacterId !== null` (`CharacterBrain` call): call `HistoryWindow.buildMessages({ turns: historyTurns, characterId: historyCharacterId, maxTurns: historyMaxTurns, budget, usedTokens: TurnEngine.#estimateMessagesTokens(budget, withSliceMessages), includeSceneHeaders: false })`.
    - Else (`Narrator` Ensemble call): keep existing `onlyNarratorAssistant: true, wrapAssistantNarration: true, awayBeatMode`.
- In `TurnEngine`'s `CharacterBrain` stage (`TurnEngine.mjs:1742-1805`):
  - Pass `historyMode: engineSettings.HistoryMode.Messages` to `#assembleBudgetedContext`.
  - Pass `historyMessages` (instead of `history`) to `CharacterBrain.buildMessages` inside the budget callback and to `CharacterBrain.reply(...)`.

---

### 4. Edit Campaign: Manual "Reset Rules to Defaults" (F3 Option A)

#### `src/store/SqliteStore.mjs` (`updateCampaign` `patch.rules` & `SelectCampaignRulesSql`)
- Update `SelectCampaignRulesSql` (`SqliteStore.mjs:189-192`) to `ORDER BY position, rule_id` so newly inserted default rules sharing a `position` sort deterministically.
- In `updateCampaign` (`SqliteStore.mjs:954-964`): if `Number(result.changes) === SqliteStore.Settings.NoRows`:
  - Look up `defaultRule = this.#ruleDefaults.list().find((candidate) => candidate.ruleId === ruleEdit.ruleId)`.
  - If found (e.g., an older campaign resetting to defaults that now include `C13`), insert the rule into `campaign_rules` using `CampaignProtocolCopy.insertRules` with `enabled: ruleEdit.enabled ?? defaultRule.enabled`, `text: trimmedText ?? defaultRule.text`, and `position: defaultRule.position`.
  - If NOT found in `this.#ruleDefaults.list()`, throw `RangeError(`${messages.RuleUnknown}${ruleEdit.ruleId}`)` as before.
- Zero automatic DB migration on startup; existing campaigns stay untouched until explicitly reset and saved.

#### `public/components/CampaignModal.mjs` & `public/app.mjs` & `public/styles.css`
- In `public/app.mjs` (`#editCampaignBtn` click at `:1239`):
  - Pass `loadDefaultProtocol: () => this.#api.getProtocolDefaults()` alongside `loadProtocol: () => this.#api.getCampaignProtocol(campaign.id)` when opening `CampaignModal` in Edit mode.
- In `public/components/CampaignModal.mjs`:
  - Accept optional `loadDefaultProtocol = null` in `open(...)` (validate `null` or `function`).
  - Track `loadedRulesById = new Map()`, `resettingRules: false`, and `resetRulesError: ''` in modal state (cleared on open/close/save).
  - When `loadProtocol()` resolves (`CampaignModal.mjs:280-299`), snapshot `state.loadedRulesById` mapping each originally loaded `rule.ruleId` -> `rule` (immutable baseline so repeated Reset clicks and edit-then-revert comparisons always diff cleanly against the campaign's persisted snapshot).
  - Add an optional `headerAction` node to `#createProtocolSection` (`CampaignModal.mjs:933-957`) so the `Rules` heading and button sit together in `.protocol-section-header`.
  - In Edit mode (`isEdit && state.protocolPhase === Loaded && typeof state.loadDefaultProtocol === 'function'`), render a **Reset rules to defaults** secondary compact button (`id="campaign-reset-rules-btn"`, disabled while `state.busy || state.resettingRules`, showing `'Loading defaults...'` while pending per screen laws) in `.protocol-section-header`, plus an inline danger alert if loading defaults fails.
  - Disable rule checkboxes/textareas and `Save` (and guard `if (state.busy || state.resettingRules) { return; }` in the submit handler) while `state.resettingRules === true`.
  - Clicking **Reset rules to defaults**:
    - Guards `if (state.busy || state.resettingRules) { return; }`, sets `state.resettingRules = true`, clears `state.resetRulesError`, renders.
    - Awaits `state.loadDefaultProtocol()`; immediately checks `if (this.#state !== state) { return; }` on both resolve and reject (stale-session safety if modal was closed or reopened mid-flight).
    - Rebuilds `state.groups` from the returned default groups:
      - For each `defaultRule`, looks up `persistedRule = state.loadedRulesById.get(defaultRule.ruleId) ?? null`.
      - Creates `{ rule: persistedRule ?? defaultRule, enabled: defaultRule.enabled, text: defaultRule.text, isNewFromDefaults: persistedRule === null }`.
      - Preserves any persisted rule in `state.loadedRulesById` that was not present in the returned default groups (appended to its group unchanged).
    - Never mutates the database until the user clicks **Save** (`Cancel` discards cleanly).
    - Leaves `sceneStyles` and `timeRollOdds` untouched.
  - In submit (`CampaignModal.mjs:877-895`): for each entry in `state.groups`, compute `enabledChanged = entry.enabled !== entry.rule.enabled` and `textChanged = trimmedText !== entry.rule.text`. When `entry.isNewFromDefaults === true`, push `{ ruleId: entry.rule.ruleId, enabled: entry.enabled, text: trimmedText }` into `changedRules`; otherwise preserve existing diff logic.
- In `public/styles.css`:
  - Style `.protocol-section-header` (flex row with heading left, `Reset rules to defaults` button right, wrapping cleanly phone-first) using existing tokens only (no raw colors, no inline styles).

---

## Existing Test Collisions & Required Updates

1. **`tests/rule-defaults.test.mjs`:**
   - Update `RuleDefaults` schema tests for the required `enabled` boolean key on every entry in `roleplay-rules.json` (`validEntry` includes `enabled: true`, non-boolean `enabled` throws `TypeError`, missing `enabled` throws `RangeError`).
   - Update `Suite.ExpectedIds` to include `'C13'`, update `Suite.Texts` for the rewritten positive rule texts, and assert the exact default-enabled vs opt-in (`enabled: false`) split.
2. **`tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:**
   - `NARRATOR_DIALOGUE_SUITE` (`tests/engine.test.mjs:18964-19240`): update `BoundaryFrost`, `EnsembleRuleOne`, `SoloCueFrost`, `EnsembleCueFrost`, and replace strict grammatical-subject assertions (`InvoluntaryException`, `BodyPartWording`) with plain-language agency + `"Yes, and"` assertions.
   - `SCENE_WANTS_SUITE` (`tests/engine.test.mjs:6850-6855, 7473-7480, 7503, 10694`), `HYGIENE_SUITE` (`tests/engine.test.mjs:4497-4498, 4775-4799`), and `AGENCY_SUITE` (`tests/solo-engine.test.mjs:4326-4329, 4416-4502`): update `playerAgencyRule` prefix (`'Player agency:'`), Solo Rule 1, Ensemble `"Yes, and"` rule, `ForcedNumber` (`16` -> `17` / `RuleThirteenPrefix` `13.` -> `14.`), and `WRONG`/`RIGHT` `<narrator>` brief examples.
   - `CharacterBrain` tests (`tests/engine.test.mjs:3300-3301, 3360-3363, 8855, 8965, 8973, 12711, 12715`): update `TurnEngine` tests expecting `<history>` XML blob / `messages[1]` for native multi-turn `historyMessages`, update `boundaryLine` + prose rule + non-empty `<direction>` cue assertions (empty `beatGoal` now emits the `"Yes, and"` cue).
   - Campaign-rules prompt tests (`tests/engine.test.mjs:13478, 19485-19495` and `tests/solo-engine.test.mjs:3146`): filter expected rules by `rule.enabled`, and update `SOLO_RULES_SUITE` / `ISOLATION_SUITE` rule IDs where `D1`/`N1`/`N4` are now `enabled: false` by default (`D2`/`N6`/`N12` remain `enabled: true`).
3. **`tests/store.test.mjs` & `tests/http.test.mjs`:**
   - Update `tests/store.test.mjs:1874, 1922, 2126-2135` and `tests/http.test.mjs:9082-9093` where tests previously assumed every shipped rule defaulted to `enabled: true` (`D1` is now `enabled: false` by default, and `C13` is present with `enabled: false`).
   - Add tests for `SqliteStore.updateCampaign` upserting a missing default rule (`C13`) while still throwing `RangeError` for unknown rule IDs.
4. **`tests/ui.test.mjs`:**
   - Update `tests/ui.test.mjs:18788` (create-mode checkboxes match each rule's default `enabled` state instead of all `true`).
   - Add `CampaignModal` Edit-mode tests for **Reset rules to defaults** (loading state + disabled Save/inputs, error alert on failure, stale-session guard when modal closes mid-flight, updating draft `enabled`/`text` + inserting missing `C13` with `isNewFromDefaults: true`, repeated Reset clicks, Cancel discarding, Save persisting via `PATCH /api/campaigns/:id`, leaving `sceneStyles` and `timeRollOdds` untouched).

---

## Verification Plan

1. **Unit & integration tests:**
   - `RuleDefaults` + `SqliteStore`: validates `enabled` boolean in `roleplay-rules.json`, creates campaigns with the lean active core + opt-in `enabled: false` guardrails (including `C13`), upserts missing default rules on `updateCampaign`, rejects unknown rule IDs.
   - `HistoryMessages` + `WitnessFilter` + `HistoryWindow.buildMessages({ characterId })`: verifies own beats become `assistant` messages formatted as `<thoughts>/<reply>/<next>` (or `<reply>` when `mindPacket` is null), other cast / Narrator / walk-on / user beats become `user` messages, another character's private `mindPacket.thoughts` NEVER leaks, consecutive same-role messages merge, leading assistant gets `[Scene opens.]`, oldest-first whole-turn budget trimming works cleanly.
   - `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`: verifies plain-language agency boundary, "Yes, and" lead + `<direction>` cues, Director `WRONG`/`RIGHT` `<narrator>` brief examples, `CharacterBrain` book-prose default + `C13` opt-in compatibility, and full Ensemble `TurnEngine` multi-turn `CharacterBrain` message flow + budget accounting.
   - `CampaignModal` + `WorldsApp` (`tests/ui.test.mjs`): verifies **Reset rules to defaults** loading state, failure handling, draft preview, Cancel discard, and Save persistence.
2. **Full 12-suite regression sweep:** `openrouter`, `store`, `solo-store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`, `catalog`.
3. **Live playtest:** Reset rules to defaults on *The Unchained Princess (Solo)* and *The Unchained Princess (Zeta)* (plus Solo `4730f19c`), play fresh turns, and inspect `local/model-replies.log` for "yes, and" momentum, clean Director `<narrator>` briefs, no `"the tall figure"` avoidance, and native multi-turn `CharacterBrain` prompts.
