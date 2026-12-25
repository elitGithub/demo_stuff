# Worlds POC

Local-first multi-character interactive story engine with sequential witness-isolated character brains, an optional Narrator pass, measured prompt budgeting, structured Scribe memory, and optional Cloudflare R2 snapshot sync.

## Requirements

- Node.js 24 (uses built-in `node:sqlite`, `node:http`, `node:crypto`, `node:test`, and native `fetch`).
- Minimal dependencies: `dotenv` for `.env` parsing.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

3. Set `OPENROUTER_API_KEY` in `.env` (or configure it later in the Settings UI, which writes `local/secrets.json` with mode `0600` and overrides `.env`).

4. Optional Cloudflare R2 sync for switching between two PCs:
   - Create a dedicated R2 bucket exclusively for Worlds.
   - Never share Universe's SillyTavern R2 bucket. Startup sync refuses any bucket containing objects outside `_worlds/`.
   - Fill all four variables (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`) or leave all four blank for local-only mode.

## Run

```bash
node src/server.mjs
```

The server binds strictly to `127.0.0.1` on `WORLDS_PORT` (default `8768`) and stores local data under `local/worlds.sqlite` (gitignored).

### Schema Upgrades

Versioned schema upgrades are tracked via `PRAGMA user_version` (`src/store/SchemaUpgrades.mjs`, latest version `3`). Fresh databases start at the latest schema version. For an existing pre-upgrade database, starting the server upgrades `local/worlds.sqlite` once inside a transaction, applying each step above the stored version in order:

- Version 1 adds `characters.card_json`, populated from existing `persona` and `voice_notes`, and adds `spend_log.prompt_chars`.
- Version 2 adds `campaigns.campaign_type` (existing campaigns become `ensemble`), `campaigns.encounter_config_json` (default `{}`) and `turns.encounter_npcs_before_json`.
- Version 3 gives every existing campaign its own copy of the rules and scene styles (see [Campaign Rules and Scene Styles](#campaign-rules-and-scene-styles)). A campaign with no rule rows gets every default rule from `src/store/roleplay-rules.json`, all switched on. Every campaign gets a text for each of the seven scene styles, taken from the scene styles saved in Settings, with the built-in text for any style Settings has no saved text for. A style text a campaign already has is kept.

Subsequent starts skip already applied steps.

Model replies and turn summaries are written as structured JSONL records under `local/reply-logs/` (gitignored): one file per campaign at `local/reply-logs/<slug>-<shortId>.jsonl` and campaign-less calls at `local/reply-logs/general.jsonl`, each rotating independently at 10 MB with 2 backups (`.jsonl.1`, `.jsonl.2`). Every `call` record includes model, sampling parameters, token/cost usage, timing, attempt count, optional `requestMessages`, and, for Pedant and book audit calls, the hidden thinking text, the thinking token count and the provider; every `turn` record summarizes player input, scene state, Director plan, rendered beats, and Scribe/Pedant outcomes. Set `WORLDS_LOG_REPLIES=0` in `.env` to turn the log off, or `WORLDS_LOG_REQUESTS=0` to keep replies and turn summaries while dropping `requestMessages` (requests are logged only while replies are logged). Inspect logs with `node scripts/read-replies.mjs` (list campaigns), `node scripts/read-replies.mjs -c <query> --last 5` (turn digest), or add `--errors`, `--stage director,mind`, `--raw`, `--prompts`, `--thinking`, `--md`, `--json`, `--all-backups`, or `--dir <path>`.

## Turn Pipeline and Request Budgeting

Each player turn runs sequentially: `Director -> optional Narrator -> sequential CharacterBrains`.

1. **Encounter roll & Director (`src/engine/Director.mjs`):**
   - Evaluates encounter odds (`EncounterRoller`), then sends the Director request with the campaign premise, scene state, cast roster summaries (220-char `personalitySummary`), open threads, recent turns (`HistoryWindow`, up to 8 turns), and the player's input/OOC nudge.
   - The system prompt opens with the order-of-authority line (`RuleLines.Settings.AuthorityLine`): what the player writes (the player's note and lines marked as the player's narration) wins over everything else, then the player overrules in the story state, then the campaign premise, then the rules. The strict rules are followed by a `Campaign rules:` section with the campaign's switched-on rules for the Director stage that belong to no scene style (left out when there are none).
   - In an ensemble campaign the user message carries a `PLAYER OVERRULES:` section directly after `CAMPAIGN PREMISE:`, one line per overrule in force (left out when there are none). A Solo campaign has no book, so its Director request never carries it.
   - Lines of the player's narration are marked `Narrator (player):` in the current turn input and in the recent turns. The campaign's scene style texts and style rules do not go to the Director; it sees a fixed short description of each style and picks one with `<style>`.
   - Outputs XML-style tags (`<scene>`, `<situation>`, `<input>`, `<present>`, `<remote>`, `<offscreen>`, `<walkons>`, `<encounter>`, `<pacing>`, `<narrator>`, `<direction>`, `<style>`). Each tag is parsed independently (`TagReader`); broken tags are ignored, and a full miss keeps the previous scene state and falls back to present non-player main and recurring characters replying in roster order.
   - Emits live SSE phases `directing` (`Directing...`) and `director_done` (`Scene planned...`).
2. **Optional Narrator (`src/engine/Narrator.mjs`):**
   - Runs before any character box when the Director outputs a `<narrator>` directive, when any non-player character arrives in the scene, or when pacing is `narrator_only`.
   - Receives non-hidden in-force facts (`StorySlice`, `omniscient: true`), current-scene history (`HistoryWindow`, up to 50 turns), the tone and scene style, and the Narrator direction (covering arrivals, walk-ons, encounter brief, and OOC nudge).
   - System message, in order: the role line with the order-of-authority line, `<campaign>` (the premise), `<player>` (Solo only), `<campaign_rules>` (switched-on Narrator rules that belong to no scene style), `<player_overrules>`, and `<rules>`. Each block except `<rules>` is left out when it has no lines.
   - Final user message, in order: `<glossary>` and `<story_state>` (ensemble) or `<scene_state>`, `<active_encounters>` and `<glossary>` (Solo), then `<this_turn>`, `<tone_and_style>` and `<direction>`. `<tone_and_style>` holds a fixed line, `Campaign tone:` (the campaign's style notes), `Scene style:` (the campaign's text for the style in force) and the Narrator's switched-on rules for that style; it is left out when all three are empty. A style in force of `none` stands for plain conversation and sends a fixed text.
   - Lines of the player's narration are marked `Narrator (player):` in `<this_turn>` and in the history.
   - A Solo campaign's requests never carry `<player_overrules>`: it has no book, so there are no overrules.
   - Streams `<narration>` into its own beat box under SSE phase `narrating` (`Narrating...`).
3. **Sequential Character Brains (`src/engine/CharacterBrain.mjs`):**
   - Runs each queued character one after another under SSE phase `replying` (`{name} is replying...`). Later speakers witness earlier boxes emitted in the same turn; arriving characters start `<this_turn>` at the Narrator box and do not see the player's preceding line.
   - System message carries, in order, the role line with the order-of-authority line, `<campaign>` (the premise), `<identity>`, `<lorebook>`, `<voice_examples>`, `<campaign_rules>` (switched-on Character rules that belong to no scene style), `<player_overrules>`, and `<rules>`. Each block except `<rules>` is left out when it has no lines.
   - User message carries, in order, `<story_state>` (witness-isolated `ScribeKnowledge.knows` facts), `<history>` (up to 50 witnessed turns for `main`, 24 for `recurring`), `<this_turn>`, `<portrayal>` (`characterNote`), `<tone_and_style>`, `<player_note>`, and `<direction>`. `<tone_and_style>` is built as for the Narrator, with the Character rules for the style in force, and is left out when empty. `<player_note>` holds the player's OOC nudge for this turn and is left out when there is none; every character in the turn receives it.
   - Lines of the player's narration are marked `Narrator (player):` in `<history>` and `<this_turn>`.
   - Brain responses use `<thoughts>`, `<reply>`, and `<next>`:
     - `<reply>` streams live into the box via `ReplyStreamSplitter`. If `<reply>` is missing, text outside `<thoughts>`/`<next>` is used.
     - `<thoughts>` are stored privately on the beat (`mind_packet_json`), never sent to any other character or the Narrator, and shown in the transcript behind a collapsed **Thoughts** toggle on committed character boxes.
     - `<next>` appends an eligible present/remote non-player character to the turn queue if not already queued and under the per-character cap (`maxRepliesPerCharacter`).
   - A failed Narrator or brain call drops only that box and emits a warning while the chain continues; a turn commits as long as at least one box is produced.

### Measured Request Budgets

For each call, `RequestBudget` computes `inputBudget = ModelCatalog.contextLength(model) - replyReserve` (using OpenRouter's cached `context_length`, and passing `max_tokens = replyReserve` to OpenRouter). When a model has no cached context length, requests are still sent bounded by the history window limits without token trimming.

Token counts are estimated as `ceil(chars / charsPerToken)`, where `charsPerToken` is measured from `spend_log.prompt_chars` over `prompt_tokens` (using the lowest observed ratio for that model, falling back to the lowest ratio across all models, then the starting default of `3`).

`StorySlice` fills `<story_state>` in priority order (scene/situation line, viewer facts, present and remote character states, relations, visible open threads, and facts about subjects named in recent text; rulings and operator facts first, then newest) up to the budget. `HistoryWindow` packs whole witnessed turns newest-first and drops the oldest turns first if needed so mandatory parts are never truncated.

## Character Cards, Book Filing, and Player Narration

- **23-field Character Card (`src/store/CharacterCard.mjs`):** Supports Tavern Scenario Builder fields across Basics, Appearance (`age`, `hair`, `eyes`, `height`, `body`, `face`, `features`), Personality (`personalitySummary`, `traits`, `habits`, `behavior`, `likes`, `dislikes`), Intimacy (`sexualityOrientation`, `sexualityKinks`, `sexualityLikes`, `sexualityDislikes`), Voice (`speakingStyle`, `speakingQuirks`, `speechExamples[]`), and Role and portrayal (`scenario`, `characterNote`).
- **Unknown values (`?` -> `unknown`):** Non-empty card text containing no letters or digits (such as `?`, `-`, `...`) normalizes to `?` on save/load and renders as `unknown` inside model requests (`CharacterCard.requestValue`, `StorySlice`); speech examples stay verbatim.
- **Book appearance filing (`src/scribe/CardFiling.mjs`):** Card appearance fields act as starting values filed into the Scribe book only when changed (`age`, `hair`, `eyes`, `height` + `body` combined as `build`, `face` as `appearance`, and `features` as `feature`). Fixed slots are filed as decided operator facts so later edits supersede earlier values; list fields track their filed fact IDs (`filedFactIds`) so only card-owned entries are replaced. Model requests read current appearance from the book, and the character modal shows `In the book now: ...` under any field where the book differs.
- **Player narration facts:** The composer's **Add narration facts** toggle (as well as inline `<narration>...</narration>` tags or `Narrator:` messages) attaches narration to the player's turn. Facts extracted from player turns update fixed and moving book slots directly as player decisions, whereas conflicting model-written fixed values are filed as `Reported` and flagged by the Pedant.
- **Player narration labels:** A narration beat of the player's turn is written as `Narrator (player): <text>` wherever the Director, Narrator, characters and Scribe read it (`SpeakerLabel`). The Scribe also marks the player character's own lines as `<name> (player)` and reads `Narrator (player)` lines as the player's own narration, while the model's narration stays `Narrator:`.
- **Player overrules:** The Scribe receives the campaign premise in Update memory (`ScribeAnalyzer.input`) and in Tell (`ScribeAnalyzer.notesInput`), as a `CAMPAIGN PREMISE:` section left out when the premise is blank. When the player's text (or a Tell note) makes something true that contradicts the premise, the Scribe is told to file a `rule` fact on the `world` subject whose statement starts `Player overrule:`; a player correction of an earlier story fact is not an overrule. `PlayerOverrules.lines` picks every in-force, not hidden `rule` fact on the world subject that starts with that prefix (case ignored), in book position order, and `TurnEngine` sends them to the Director, Narrator and every character on each later turn (see Turn Pipeline). A Solo campaign has no book and so no overrules.

## Character Lorebook and Brain Rounds

### The lorebook

- A lorebook entry is one line on a main or recurring character's card: a kind, for a relationship the person it is about, a text, and who wrote it (**You** or **Brain**). The player's character has no lorebook.
- The kinds are Direction, Status, Relationship, Want, Belief, Like, Dislike, Sexual preference, Trait, Habit, Ability and Other. A character has at most one current Status entry and one current Relationship entry per person.
- Text is a single line of 1 to 500 characters and may not contain `<` or `>`.
- Open a character from the **Cast** tab (**Edit**) and use the **Lorebook** section of the **Edit Character** window. A new character must be saved first. **Add entry** opens a form with **Kind**, **Person** (relationships only) and **Text**; **Save** sits on the right and **Cancel** on the left.
- **Edit** writes a new current version and keeps the old one, which **History** lists. **Remove** retires an entry; the **Retired (N)** list holds retired entries and **Restore** brings one back when its slot is free. Entry actions save at once and are not undone by the window's own **Cancel**.
- A character's current entries, all kinds except Direction, go into her own reply request as a `<lorebook>` section and into her own brain round; her Want and Sexual preference entries also reach the two Director blocks described below. No other request carries them. In her reply request they are never cut to fit; a long lorebook leaves less room for history. If her request cannot fit at all, her box is dropped with the usual warning and the turn goes on.
- Direction entries (where you want the character to head, and what must never happen) go only into her brain round, never into any reply or Director request.

### Brain rounds

- A brain round is one model request per character, started by hand. It reads what she witnessed and proposes changes to her lorebook. It runs on the **Brain round model** and never changes anything by itself.
- Open the **Inspector**, then the **Brain** tab (ensemble campaigns only). The **Round** block lists each main character with her number of new turns. **Run** runs one character; **Run all (N)** runs every character that is covered. A character is covered when she is a non-archived main character who is not the player, has no proposals waiting, and either witnessed turns since her last round or has a summary that is out of date because one of its turns changed. A round keeps running while you play; **Stop** ends it, and a closed page or a stopped app ends it too, keeping what was finished.
- A round reads the newest turns she witnessed in full, up to **Turns a brain round reads in full** (fewer when they do not fit the model). From her second round on, older turns reach it as short summaries written per character from what she witnessed (**Summaries (N)** on her line lists them). On her first round nothing older is read; the book already holds it. A model too small for all of it reads fewer turns and the line says how many were left out.
- It proposes new entries (**New**), changes to an entry (**Change**), retiring an entry (**Retire**), and, for a card that is entirely empty, a first draft of its fields (**Card**). It never changes a filled card field or a Direction entry.
- Nothing takes effect until you accept it. **Waiting for your approval** lists the proposals: **Edit** (the text only), **Drop** and **Accept**, and **Accept all** per character for the rows on screen that still fit. A proposal whose target changed since the round shows why and offers only **Drop**. **Needs review** lists entries that came from a turn that has since changed (edited, deleted or regenerated): **Keep**, or **Remove** (**Restore** for an entry a round retired).
- The notice above the workspace reads "Brain: N entries wait for your approval" with a **Review** button that opens the Brain tab. The tab carries the same count. Accept and Drop cannot be undone.

### The Director's wants and preferences

- The Director's request gains a **CHARACTER WANTS** block: one line per current Want entry of every non-archived, non-player character the scene lists as present, then those listed as remote, in roster order, each character's newest want first.
- It gains an **INTIMATE PREFERENCES** block only when the style in force before the turn is explicit (a pinned style, else the scene's style). Each line holds the character's card fields **Kinks**, **Sexual likes** and **Sexual dislikes** from the Intimacy section (blanks left out, line breaks turned into spaces) and her Sexual preference entries. On the turn a scene first turns explicit the Director does not have them yet; from the next turn it does.
- Under a tight budget the oldest recent turns give way first: want lines, then preference lines, are added whole while they fit, and the first line that does not fit ends both blocks. A block with no lines is left out.
- When either block is sent, three rules follow rule 10 of the Director's system prompt: use a want to move the scene now and then, keep it private (put it into a direction as something a character does, shows or notices), and use preferences the same way. These are instructions to the model; the app does not check what the Director writes into the situation or narrator text.

### Limits

- Both PCs need this build. An older build still opens a synced file, but a Settings save there blanks the Brain round model, and a turn it deletes or regenerates is not reported to the brain tables.
- A character window opened before a drafted field was accepted in another browser tab writes its old blank value back on **Save**.
- The Pedant checks replies against the book only. A reply that voices a wrong belief may be raised as a contradiction finding, which you can dismiss.
- What the Director does with a want is steered by its rules only.
- Review is the guard against a round echoing your intent into an entry or a drafted field; the rule forbids it, the app does not detect it.
- A Brain round model too small for the chosen number of turns reads fewer in full and summarises the rest; when even the summaries crowd the request, some turns are left out and the tab says how many. A smaller number or a larger model ends that.
- A summary can be wrong. It is a model's short account; you can read every one in the Brain tab, and nothing a round proposes from it takes effect without review.
- Accept and Drop cannot be undone. An accepted entry can be edited or removed by hand, an entry an accept retired can be restored, a filled card field can be edited; a dropped proposal is gone unless a later round makes it again.
- A proposal decided in another browser tab or on the other PC stays on screen until a refresh is shown; a click on it is refused as already decided. A needs-review entry decided elsewhere stays too, and a click on it acts on the entry as it now is.

## Settings, Scene Styles, and Models

On first startup with blank model slots, the server seeds non-frontier unrestricted defaults (`src/openrouter/recommended-models.json`):

- `director`: `nousresearch/hermes-4-405b`
- `composer` (**Narrator model**): `thedrummer/cydonia-24b-v4.1`
- `main`: `thedrummer/cydonia-24b-v4.1`
- `recurring`: `thedrummer/unslopnemo-12b`
- `scribe`: `cognitivecomputations/dolphin-mistral-24b-venice-edition`
- `brainRound` (**Brain round model**): `nousresearch/hermes-4-405b`

These model IDs are the only model list kept in the repository, and they are used only to seed a new database, to prefill blank slots and for the **Apply suggested defaults** button. Every model picker lists the live OpenRouter catalog and nothing else.

Additional configurable settings in the **Settings** tab:

- **Narrator model** (stored under slot key `composer`), **Director model**, **Main character model**, **Recurring character model**, **Scribe / Pedant / Muse model**, and **Brain round model** (stored under slot key `brainRound`; blank on an existing database until saved, and a round refuses to start while it is blank).
- **Per-slot sampling** (`sampling`): each of the six model slots has **Temperature** (`0` to `2`) and **Min P** (`0` to `1`) fields. Defaults are `director` (`0.3`, blank), `composer` (`0.7`, `0.06`), `main` (`0.7`, `0.06`), `recurring` (`0.7`, `0.06`), `scribe` (`0.2`, blank), and `brainRound` (`0.3`, blank). Leaving either field blank stores `null` and omits `temperature` or `min_p` from OpenRouter requests.
- **Turns a brain round reads in full** (`brainRoundTurns`, a whole number of at least `10`, default `50`).
- **Replies per character per turn** (`maxRepliesPerCharacter`, integer `1` to `5`, default `1`).
- **Reply length cap (tokens)** (`replyReserve`, integer `>= 1`, default `3000`).
- **Default Scribe interval** (`scribeInterval`, default `1` so player-stated changes enter the book after each turn).
- **Scene styles** (`sceneStyles`): editable guidance texts for `Explicit`, `Combat`, `Tension`, `Emotional`, `Banter`, `Travel`, and `Investigation`. These are the texts copied into each new campaign (and, by schema version 3, into campaigns that existed before). Turns read the campaign's own copy, not these; see [Campaign Rules and Scene Styles](#campaign-rules-and-scene-styles).

In the **Scene** tab of the Inspector:

- Displays the current **Active style** in force (including `(pinned)` when pinned).
- **Scene style** selector lets you choose `Automatic` (the Director picks `<style>` each turn) or pin one of the 7 styles via `PATCH /api/campaigns/:id`. Any active pin overrides the Director and clears automatically when the scene changes.

The catalog is loaded in the background when the page opens, so a slow or offline OpenRouter never delays campaigns or chat. It is cached in memory and in `local/openrouter-models-cache.json` (gitignored, not synced) for 4 hours. A server start or page load within those 4 hours reuses the cache and sends nothing to OpenRouter. When a refresh fails the cached catalog is shown with a stale warning.

On every refresh the server checks each listed model against `GET https://openrouter.ai/api/v1/models/<id>/endpoints` and keeps only models that at least one provider serves. The pickers in the **Settings** tab and the character edit modal show all of them, without a cap. A model ID typed into a slot or a character override is checked when you save it, only when the value changed from the stored one, and an ID that is not a well-formed OpenRouter model ID is refused:

- a model no provider serves is refused and nothing in that save is stored;
- a check that cannot run (OpenRouter unreachable) lets the save through with a warning, shown in the Settings tab or in the character window, which then stays open until you close it.

The **Refresh OpenRouter models** button rechecks the whole catalog at any time (`POST /api/models/refresh`). When a saved slot or character override is found unserved, turns and the Update memory, Tell and Muse actions are refused with a message naming the slot or character and the model until you change it.

## Campaign Rules and Scene Styles

Each campaign has its own copy of the rules and of the scene style texts (tables `campaign_rules` and `campaign_scene_styles`). Turns read that copy.

- **Default rules:** `src/store/roleplay-rules.json`, loaded by `RuleDefaults`. Each entry has exactly `id`, `title`, `stages`, `style` and `text`; a file with other keys, a repeated id or no rules is refused. Every default rule starts switched on.
- **Stages:** `stages` lists one or more of `director`, `narrator` and `character`. A rule is sent only to the requests of its stages.
- **Core and style rules:** A rule whose `style` is `null` is a core rule and goes into every request of its stages (`RuleLines.core`). A rule with a scene style goes only into Narrator and character requests, and only when that is the style in force for the turn (`RuleLines.style`). Only switched-on rules are sent, one `- <text>` line each.
- **Groups:** `RuleGroups` groups rules for the screens: a style rule by its scene style, any other rule by its stage list (stage names joined by `, `). A group is `{key, label, rules}`.
- **A new campaign:** `POST /api/campaigns` copies every default rule into the campaign and copies the scene style texts saved in Settings at that moment. In the **New Campaign** window (`CampaignModal`) the **Rules** section lists one switch per rule, grouped, with no text fields and no scene styles. **Save** sends the switches as `ruleSwitches`. If the rules could not load, the section says so and the campaign is created with every default rule on. A campaign made by the **Builder** (`POST /api/campaigns/from-wizard`) takes no switches: all default rules on and the Settings style texts.
- **Editing later:** Select the campaign and press **Edit** in the top bar (disabled while a turn runs, or with no campaign selected). The **Edit Campaign** window shows each rule with its switch and a **Rule text** field, and a **Scene styles** section with one field per style. **Save** sends only what changed. A rule text that is empty or blank is refused, in the window and by the server ("Rule text cannot be empty. Switch the rule off instead."). A scene style text may be empty; the turn then has no `Scene style:` line for it. Rule text is stored trimmed, a scene style text as typed.
- **When an edit takes effect:** A turn reads the campaign's rules and scene styles when it starts. A saved edit applies from the next turn; a turn already running keeps what it read. Changing the scene styles in **Settings** later does not change campaigns that already exist. The Director's own short description of each style is fixed in code and is not edited here.
- **Routes:**
  - `GET /api/protocol/defaults` returns `{ groups, sceneStyles }`: the default rules grouped by `RuleGroups` (each rule `{ruleId, title, stages, style, text, enabled, position}`) and the Settings scene style texts, keyed `explicit`, `combat`, `tension`, `emotional`, `banter`, `travel`, `investigation`.
  - `GET /api/campaigns/:id/protocol` returns the same shape from the campaign's own copy; an unknown campaign is a 404.
  - `POST /api/campaigns` accepts `ruleSwitches`, an object of `{ "<ruleId>": true|false }`. An id that is not a default rule, or a value that is not a boolean, is refused. A rule not named keeps its default (on).
  - `PATCH /api/campaigns/:id` accepts `rules`, an array of `{ruleId, enabled?, text?}` (at least one of `enabled` and `text`; an id not in the campaign is refused), and `sceneStyles`, an object of style name to string (only the seven editable styles; a name outside them is refused).

## Seeding from a Zeta Export

The seeder reads exactly one input: the file written by the Zeta Scribe export (`ScribeStore.exportText()`). It replays the export's `book.log` against `campaign.messages` with Worlds' own `ScribeReplay`, then creates a campaign, its cast and an initial Scribe book of `Origin: 'Operator'` entries at `position: 0` with `cite: null`:

- Cast: every live character subject except the Narrator, keeping Zeta's subject IDs, labels, every alias record and which kinds were only guessed (cut to 60 characters), with empty 23-field `CharacterCard` entries (historical attributes live in the seeded book).
- Facts: every live fact plus every `Reported` claim, each keeping its hidden flag, who knows it (the audience Zeta works out from its scenes, told and widened lists), and its attribution and speaker. A hidden fact Zeta widened to everyone is seeded with a widen ruling that applies to that fact only, never to other facts with the same wording. Ended, replaced, expired and removed facts are not seeded.
- Threads: every open thread.
- Opening scene: day, place, time and reach of the last scene (narrowed scenes open as private), with the characters still present at its end.
- Tiers: the player, every `--main` character and the three characters with the most facts are `main`; the rest are `recurring`.

Zeta's fact status is copied, not re-judged: a fact that was `Reported` in Zeta is seeded as `Reported`, and every other seeded fact is in force. An unfinished book (`book.adopted` false) is accepted. The seeder works out how many leading chat messages the Scribe read (`readThrough`), returns it with `chatMessages` in the summary, and prints `Scribe book read through message <n> of <total>.` to stderr when the book stops short of the chat. The campaign has story memory only through that message. The seeder stops with an error naming the fact when a live or `Reported` fact is pinned or disputed, carries a form or dimension, or is a relation with no target subject. It also stops with an error naming both subjects when the replayed book holds an unresolved look-alike pair.

The export is refused unless it is complete: `book.log.read` present, `campaign.completeHistory` true, no `needsHistory`, neither `book` nor `campaign` listed as damaged, and every Story entry's messages present in `campaign.messages`.

1. Place your export file anywhere inside `/var/www` (paths resolving outside `/var/www` via symlinks are rejected).
2. Preview without writing SQLite:

   ```bash
   node scripts/seed-from-export.mjs /var/www/demo_stuff/zeta-dm-memory/scribe/private/hero_gone_latest_updated.json --dry-run --player frost
   ```

3. Seed into `local/worlds.sqlite`:

   ```bash
   node scripts/seed-from-export.mjs /var/www/demo_stuff/zeta-dm-memory/scribe/private/hero_gone_latest_updated.json --player frost
   ```

Optional flags (each may be given once; a value may start with a dash unless it is itself one of these flags):

- `--player <slugNameAliasOrSubjectId>`: the player character, matched by slug, then name, then alias, then Scribe subject ID. The export names no player, so without this flag the campaign has none.
- `--main <slugNameAliasOrSubjectId,...>`: comma-separated characters to promote to `main`, matched like `--player`. A reference that matches nothing, or matches several characters, is an error.
- `--title <name>`: campaign title (default `Seeded Campaign`).
- `--db <sqlitePath>`: target a custom SQLite path instead of `local/worlds.sqlite`.
- `--force`: replace an existing campaign with the same title inside one transaction.
- `--dry-run`: print the summary (`characters`, `subjects`, `facts`, `relations`, `claims`, `threads`, `player`) without opening SQLite.
- Omitting `[exportPath]` defaults to `/var/www/demo_stuff/zeta-dm-memory/scribe/private/hero_gone_latest_updated.json`.

Then start `node src/server.mjs` and open `http://127.0.0.1:8768`.

## Importing a Zeta Plot Export

The plot importer converts a raw `zeta-scribe-plot` v1 JSON export (which has no Scribe book) into a new Worlds campaign via the Campaign Builder (`createCampaignFromWizard`):

```bash
node scripts/import-zeta-plot.mjs <exportPath> [options]
```

- **Containment & preflight:** `<exportPath>` is required and must resolve inside `/var/www` via `fs.realpathSync`. Duplicate titles without `--force` and missing OpenRouter API keys fail before any LLM request or SQLite write.
- **Default LLM structuring:** Unless `--no-parse` is passed, the importer structures `premise`, `styleNotes`, opening `sceneState`, `glossary`, 23-field character cards, and initial cast lorebook entries (or `openingEncounterNpcs` in `--solo` mode), returning any unmapped details or dropped items in `warnings`.
- **Plot-only vs `--with-history`:** Without `--with-history`, `plot.opening[]` is imported as Turn 1 (`narrator` mode). With `--with-history`, all text entries in `chat.messages[]` are imported as `normal` turns with all non-archived characters listed as witnesses (a witness-isolation warning is added).
- **Ensemble vs `--solo`:** Defaults to `ensemble` (with Scribe book subject sync and appearance filing); `--solo` creates a `solo` campaign with `openingEncounterNpcs` and no Scribe book.

Flags (each may be given once):

- `--with-history`: import `chat.messages[]` instead of `plot.opening[]`.
- `--no-parse`: skip LLM structuring and use deterministic baseline mapping offline.
- `--model <id>`: OpenRouter model ID for structuring (overrides stored Director model and `recommended-models.json` default).
- `--solo`: create a `solo` campaign instead of `ensemble`.
- `--title <name>`: override campaign title (default `plot.name`, clamped to 120 characters).
- `--player-name <name>`: override or supply the player character's name (also substitutes `{{user}}` / `{user}` placeholders).
- `--db <sqlitePath>`: target a custom SQLite path instead of `local/worlds.sqlite`.
- `--force`: replace an existing campaign with the same title inside one transaction.
- `--dry-run`: print the mapped summary, `builderPayload`, and `warnings` as JSON without creating or modifying SQLite.
- `--help`, `-h`: print usage and exit `0`.

## Fonts

The story text uses Literata, licensed under the SIL Open Font License 1.1 (the text is in `public/fonts/OFL.txt`), copyright 2017 The Literata Project Authors (https://github.com/googlefonts/literata). The files come from Fontsource `@fontsource-variable/literata` 5.3.0 via jsDelivr: weight-axis variable fonts, latin and latin-ext subsets, normal and italic. The interface uses the system font.

## Tests

Run test files one at a time under memory and time limits:

```bash
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs
```

Tests run against isolated in-memory or temporary SQLite databases removed after execution and never touch `local/worlds.sqlite` or external APIs.

## POC Scope and Honest Limits

- Local single-user tool only (loopback HTTP with CSRF and origin checks; no multi-user auth or public hosting).
- Manual campaign and cast setup plus a local CLI seeder for existing Zeta Scribe exports.
- Deferred to Phase 2: AI Plot Generator wizard, AI Character Generator and walk-on promotion wizard, image generation, full-chat Zeta history import, and remote hosting.
- OpenRouter API keys live only in `.env` or `local/secrets.json` and are never stored in SQLite or synced to R2.
- Whether a player text contradicts the campaign premise is judged by the Scribe model; the app does not detect it. The app only sends on the in-force `rule` facts on the `world` subject whose statement starts `Player overrule:`, so a contradiction the Scribe does not file that way is not carried forward.
