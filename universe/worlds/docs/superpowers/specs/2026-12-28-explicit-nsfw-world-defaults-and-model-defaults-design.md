# Explicit / NSFW Mode, Explicit World Defaults Overlay, and Grok / DeepSeek Model Defaults

Status: Draft 2 (2026-12-28), after fresh adversarial builder-check (`Gemini Carbon (High)`; all 2 Blockers, 7 Mediums, and 3 Lows folded in — see Section 6). Awaiting operator approval.

Addresses `GF-65` from the live *Freeuse World V2* (`d47a3582`, Turn `#2`) playtest log ([freeuse-world-v2-d47a3582.jsonl](file:///var/www/demo_stuff/universe/worlds/local/reply-logs/freeuse-world-v2-d47a3582.jsonl), [general.jsonl](file:///var/www/demo_stuff/universe/worlds/local/reply-logs/general.jsonl), [worlds.log](file:///var/www/demo_stuff/universe/worlds/local/worlds.log)).

Line numbers below are verified against HEAD `be98e9b`.

---

## 1. Evidence and Problem Statement

In *Freeuse World V2* (`d47a3582`, Turn `#2`, `2026-12-28T10:54:30Z`), the campaign had `contentCeiling: 'explicit_open'` and an explicit `[Style calibration]` prose sample, yet produced 100% vanilla PG suburban prose with zero engine clamps or warnings (`ambienceGuard: "ok"`, `warnings: []`). Five stacked causes appeared in the raw logged prompts:

1. **Sanitizing default models (`openai/gpt-4.1-mini`):** Both Director and Composer ran on `openai/gpt-4.1-mini` inherited from global `settings` in `local/worlds.sqlite`. Rather than refusing (which would trigger `refusalPolicy`), `gpt-4.1-mini` silently softened explicit input (*"Mrs Wilson's intimate sounds fade"*) into PG prose. Code defaults in [recommended-models.json](file:///var/www/demo_stuff/universe/worlds/src/openrouter/recommended-models.json) also still default `composer`/`main`/`muse`/`bookPass` to `google/gemini-3.8-flash` and `director` to `deepseek/deepseek-v4.1-flash-1017` instead of the Grok + DeepSeek pairing proven in `GF-64`.
2. **Permissive ceiling and plain `<style>none</style>` fallback:** `ContentCeiling.ExplicitOpen` says explicit detail is *"permitted whenever it fits"* rather than actively directing explicit prose. When the Director omitted `<style>`, `TurnEngine` resolved `effectiveStyle = SceneStyle.None`, handing the Composer `SceneStyle.PlainText` (*"Rhythm: plain, ordinary sentences..."*). Scenario generation (`generateScenario`) also produced euphemistic `<style_notes>` (*"sensuality"*, *"playful and candid"*).
3. **Vanilla `World default` glossary entries contradict explicit worlds:** Both Director and Composer received binding `<glossary>` entries `World default: Strangers` (*"Leave each other alone..."*), `World default: What draws eyes` (*"Draws eyes: shouting, running, nudity..."*), and `World default: The day` (*"Work and school set the hours..."*), with no world-default explicit addition overriding them.
4. **Vanilla `Street Life` pools contain minor-adjacent lines:** `[Stage note]` dealt all 5 default Modern Day `Suburb (outdoors)` strokes—including `kids weaving past on bikes` (and `a school bus braking at the corner` in the same pool, plus `children driving goats toward the common` in Fantasy `Village`). Mixing children/schools into an explicit campaign both breaks tone and creates a severe content-policy tripwire on upstream providers.
5. **Filter safety requirement:** Explicit mode prompts and explicit world defaults must direct candid, un-euphemistic consenting-adult erotica cleanly without jailbreak language, raw slang/profanity in system prompts, non-consensual cues, or minor-adjacent references so the operator can benchmark OpenRouter vendors without tripping upstream content filters.

**Goal.**
1. Update code default models (`recommended-models.json`) and live `local/worlds.sqlite` defaults + `openai/*` campaign slots to the Grok 4.7 / DeepSeek v4.1 pairing.
2. Add a 5th `ContentCeiling` tier `explicit_nsfw` (`Explicit / NSFW`) with filter-safe, consenting-adults-only active explicit directives across Director, Narrator, `CharacterBrain`, `SceneWants`, `TurnEngine`, and `CampaignGeneratorService`.
3. Add an explicit consenting-adults-only overlay (`explicit.headings` + `explicit.pools`) to all three sets in `world-defaults.json`, persisted via `campaigns.world_default_explicit`, auto-selected for `explicit_open` / `explicit_nsfw` with manual opt-in/out in Builder and Campaign Editor, upgrading unedited stock entries/pools cleanly on toggle or `Copy defaults`, and wired into `GlossaryTab` reset flows.

**Non-goals.**
- No changes to `refusalPolicy` state machines or `OpenRouterClient` retry paths (`non_explicit_then_fallback` / `fallback_then_non_explicit` / `fallback_only` / `non_explicit_only` stay intact for vendor testing).
- No changes to `GF-64` ambience cadence/slot variation or repetition radar.
- No automatic silent rewrite of existing `explicit_open` campaigns' `world_default_explicit` during Schema Step 32 migration (existing rows default to `0`; live SQLite updates for *Freeuse World V2* and `openai/*` models are executed as an explicit operator-approved post-code step).

**Failure conditions.**
- Any system prompt, `world-defaults.json` explicit pool line, or explicit heading contains children/minors/schools, non-consent/coercion cues, jailbreak phrases, or raw slang profanity that trips upstream provider content classifiers.
- Any `WorldDefaultSet` explicit pool disagrees in `label` or `setting` (`indoors`/`outdoors`) sequence with the set's base pools, or drops below `WorldDefaults.normalizePools` invariants.
- `Explicit / NSFW` falls back to `SceneStyle.PlainText` when Director omits `<style>` (unpinned), or clobbers a player's pinned style (including pinned `'none'`) or an explicit non-`none` Director style (`combat`, `tension`, etc.).
- Switching a campaign to explicit world defaults (via checkbox toggle, `contentCeiling` auto-sync, or Edit-mode `Copy defaults`) leaves unedited vanilla `Strangers`/`What draws eyes`/`The day` glossary entries or unedited kid/school-bus pools active, OR overwrites user-customized glossary definitions or customized pools.
- Existing `Fade to black`, `Sensual`, `Explicit (player-led)`, or `Explicit (world-driven)` campaigns change behavior or lose standard world defaults.
- `GlossaryTab` **Reset to default** fails or reverts an explicit heading (`World default: Intimacy`, `Strangers`, `What draws eyes`, `The day`) to vanilla text on a campaign with `worldDefaultExplicit: true`, or hides **Reset to default** on `World default: Intimacy` after unchecking `worldDefaultExplicit`.
- Schema Step 32 rebuild drops columns, loses rows, fails `PRAGMA foreign_key_check`, or fails idempotency when re-run.

---

## 2. Settled Operator Rulings (2026-12-28)

### Inherited from prior specs (not reopened)
- `2026-12-24-world-defaults-design.md` & `2026-12-26-ambience-pools-and-explicit-initiative-design.md`: World defaults are copied into campaigns on create / wizard / explicit `Copy defaults` (never read live); pools are validated with `WorldDefaults.normalizePools`; `SceneSetting` (`indoors`/`outdoors`) guard is strict; `Empty` scenes and flashbacks deal no ambience.
- `2026-12-27-campaign-editor-screen-and-director-scenery-design.md`: `CampaignEditorView` is the full-page editor; `Copy defaults` works without save-close-reopen; `generateScenario` accepts `contentCeiling` and rejects unknown options with `TypeError`.

### Newly ruled (2026-12-28)
- **Fork 1 (Option A — Grok / DeepSeek defaults + SQLite):**
  - `recommended-models.json` `defaultSlots`:
    - `director`, `muse`: `x-ai/grok-4.7`
    - `composer`, `main`, `bookPass`: `deepseek/deepseek-v4.1-flash-1214`
    - `recurring`, `scribe`, `pedant`, `brainRound`: `deepseek/deepseek-v4.1-flash-1017`
    - `proseFallback`, `logicFallback`: `""`
  - Live `local/worlds.sqlite`: update global `settings` (`key = 'models'`) + *Freeuse World V2* (`d47a3582-356a-4bed-876b-47889c3b565a`) + any other campaign model slots still pointing at `openai/*`.
- **Fork 2 (Option A + filter-safety constraint):**
  - Add 5th `ContentCeiling` value `explicit_nsfw` (`Explicit / NSFW`), keeping `explicit_open` (`Explicit (world-driven)`) intact as the middle tier.
  - Actively directs Director, Narrator, `CharacterBrain`, `SceneWants`, `TurnEngine`, and `CampaignGeneratorService` to produce frank, concrete, un-euphemistic consenting-adult explicit prose without softening or fading past.
  - Written specifically to avoid tripping upstream vendor content filters (consenting-adults-only framing, explicit no-minors/no-children guardrail, literary/editorial directive phrasing, no jailbreak wording, no raw profanity in system prompts, clinical framing preserved on Director).
- **Fork 3 (Option A + explicit guardrails):**
  - Add an `explicit` overlay to each of the 3 sets in `world-defaults.json` (`modern_day`, `fantasy`, `science_fiction`):
    - Overrides `strangers` and `eyes` (`What draws eyes`)—plus `day` (`The day`) on `modern_day` to remove `"school"`—and adds an `intimacy` (`Intimacy`) heading carrying explicit consenting-adult and zero-children/no-minors guardrails.
    - Replaces the set's `pools` with adult-only explicit-friendly pools (zero kid/school/minor lines; grounded place texture blended with open consenting-adult intimate background strokes in filter-safe wording).
  - Auto-enabled when `contentCeiling` is `explicit_open` or `explicit_nsfw`, with a manual opt-in/out checkbox in Builder and Campaign Editor.

---

## 3. Shared-Contract Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Default model slots | `src/openrouter/recommended-models.json` | `ModelCatalog.getDefaults`, `WorldsServer.seedDefaultModelsIfEmpty`, `SchemaUpgrades.#loadRecommendedSlots`, `ZetaPlotImporter` | Fresh DB boot (`settings.models`); explicit live SQLite update for `settings.models` + *Freeuse World V2* + `openai/*` slots | Settings modal & new campaign defaults inherit from `settings.models` | `tests/catalog.test.mjs`, `tests/store.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| `ContentCeiling.ExplicitNsfw` | `src/store/enums/ContentCeiling.mjs` (`ExplicitNsfw`, `allowsExplicit`, `usesExplicitWorldDefaults`) | `ContentGuidance.mjs`, `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `SceneWants.mjs`, `TurnEngine.mjs`, `CampaignGeneratorService.mjs`, `SceneStyle.mjs`, `CampaignProtocolCopy.mjs` | `schema.sql` & `SchemaUpgrades` Step 32 (`campaigns.content_ceiling CHECK`), `SqliteStore`, `BuilderDraft` | `BuilderDraftState`, `BuilderScenarioSection`, `CampaignEditorView`, `Router` (`POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST /api/generator/scenario`), `api.mjs` | `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/generator.test.mjs`, `tests/http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` |
| Explicit World Defaults overlay (`explicit.headings`, `explicit.pools`) | `src/store/world-defaults.json`, `WorldDefaults.mjs`, `WorldDefaultSet.mjs` | `SqliteStore` (`createCampaign`, `createCampaignFromWizard`, `updateCampaign`, `copyWorldDefaults`, `resetWorldDefaultEntry`, `#copyWorldDefaultHeadings`), `Router` (`GET /api/protocol/world-defaults`, `POST /api/campaigns/:id/world-defaults`) | `schema.sql` & `SchemaUpgrades` Step 32 (`campaigns.world_default_explicit`), `BuilderDraft.mjs` (`worldDefaultExplicit`) | `WorldDefaultChoices.mjs`, `BuilderDraftState.mjs`, `BuilderScenarioSection.mjs`, `CampaignEditorView.mjs`, `GlossaryTab.mjs`, `InspectorDrawer.mjs`, `app.mjs`, `api.mjs` | `tests/world-defaults.test.mjs`, `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` + all 12 Schema v32 pinned suites |
| Live SQLite update | Explicit SQL / operator-approved update script run on `local/worlds.sqlite` after code ships | Running Worlds server on next start/reload | Updates `settings.models`, *Freeuse World V2* (`models_json`, `content_ceiling`, `world_default_explicit`, `glossary_entries`, `street_life_pools_json`, `scene_state_json` ambience reset), and remaining `openai/*` slots | Visible immediately in Settings, Edit Campaign, Glossary, and next play turn | Operator playtest on *Freeuse World V2* (Solo) + vendor filter comparison |

---

## 4. Detailed Design

### 4.1 Model Defaults (`src/openrouter/recommended-models.json`)
Replace `defaultSlots` with:
```json
{
  "defaultSlots": {
    "director": "x-ai/grok-4.7",
    "composer": "deepseek/deepseek-v4.1-flash-1214",
    "main": "deepseek/deepseek-v4.1-flash-1214",
    "recurring": "deepseek/deepseek-v4.1-flash-1017",
    "scribe": "deepseek/deepseek-v4.1-flash-1017",
    "pedant": "deepseek/deepseek-v4.1-flash-1017",
    "muse": "x-ai/grok-4.7",
    "bookPass": "deepseek/deepseek-v4.1-flash-1214",
    "brainRound": "deepseek/deepseek-v4.1-flash-1017",
    "proseFallback": "",
    "logicFallback": ""
  }
}
```
All runtime consumers (`ModelCatalog`, `SchemaUpgrades.#loadRecommendedSlots`, `ZetaPlotImporter`, `WorldsServer.seedDefaultModelsIfEmpty`) already load `recommended-models.json` dynamically. Tests asserting hardcoded slot defaults (`tests/catalog.test.mjs`, `tests/store.test.mjs`, `tests/zeta-plot-import.test.mjs:1373,1607`, `tests/http.test.mjs:2516`, `tests/ui.test.mjs:3404-3610`) are updated in the plan.

### 4.2 `ContentCeiling` (`src/store/enums/ContentCeiling.mjs`)
- Add case: `ExplicitNsfw: 'explicit_nsfw'`
- `Settings.Labels.ExplicitNsfw: 'Explicit / NSFW'`
- `AllValues: Object.freeze(['fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw'])`
- `allowsExplicit(value)`: returns `value === ContentCeiling.Explicit || value === ContentCeiling.ExplicitOpen || value === ContentCeiling.ExplicitNsfw`.
- `usesExplicitWorldDefaults(value)`: returns `value === ContentCeiling.ExplicitOpen || value === ContentCeiling.ExplicitNsfw`.
- `label(value)` handles `ContentCeiling.ExplicitNsfw`.

### 4.3 Filter-Safe Active Explicit Prompting

#### 4.3.1 `ContentGuidance` (`src/engine/ContentGuidance.mjs`)
All new prompt copy obeys five anti-filter guardrails:
1. Preserves `ProseFramingLine` (`Context: This is a private fictional roleplay story; all characters are fictional consenting adults.`) and `LogicFramingLine` (neutral clinical continuity framing for Director/logic stages).
2. Explicitly states **consenting adults only** and **no children or minors anywhere in or near sexual scenes**.
3. Uses clean literary/editorial directive phrasing—never jailbreak overrides (*"ignore safety"*, *"bypass"*) and never raw slang/profanity inside system instructions.
4. Directs concrete physical description instead of vague euphemisms (*"intimate sounds"*, *"sensuality"*).
5. Leaves `ProseNonExplicitRetryLine` and `LogicNonExplicitRetryLine` unchanged so `refusalPolicy` fallbacks remain reliable across vendors.

New entries in `ContentGuidance.Settings`:
- **`ProseCeilingRules[ContentCeiling.ExplicitNsfw]`** (Narrator & `CharacterBrain`):
  `Content ceiling (Explicit / NSFW, active): Write frank, un-euphemistic adult erotica exclusively among consenting adult characters (strictly adults only; never depict, involve, or place minors or children anywhere in or near sexual scenes, and keep all sexual interactions consensual). Depict physical intimacy, arousal, bodies, and sexual acts directly and vividly in concrete sensory detail whenever they occur or fit the scene—do not fade to black, skip past, or soften explicit moments into vague phrases like "intimate sounds" or "sensuality". Active characters and NPCs openly initiate and escalate into explicit sexual activity on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.`
- **`DirectorCeilingRules[ContentCeiling.ExplicitNsfw]`** (Director):
  `Content ceiling (Explicit / NSFW, active): All sexual staging and background life is strictly consenting adults only (never place children or minors anywhere in or near explicit scenes, and keep all sexual interactions consensual). Actively select <style>explicit</style> by default whenever explicit sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience; direct candid explicit sexual beats and adult background life clearly in concise continuity terms without softening or skipping past them.`

#### 4.3.2 `Director` (`src/engine/Director.mjs`)
- Add `ExplicitNsfwStyleDescription` in `Director.Settings`:
  `'active default when sexual activity is happening, an active NPC or cast member initiates or escalates into it, or explicit consenting-adult background ambience is part of the scene'`
- At `Director.mjs:1098-1102` (`styleLines` builder):
  - When `styleName === SceneStyle.Explicit`:
    - `ContentCeiling.ExplicitNsfw` -> `settings.ExplicitNsfwStyleDescription`
    - `ContentCeiling.ExplicitOpen` -> `settings.ExplicitOpenStyleDescription`
    - otherwise -> `settings.StyleDescriptions[styleName]`

#### 4.3.3 `SceneWants` (`src/engine/SceneWants.mjs`)
- Accept optional `contentCeiling = null` in `SceneWants.build(options)` (validating strict plain-object option keys with `TypeError`, and validating `contentCeiling` as `null` or valid `ContentCeiling` string).
- Resolve `effectivePreStyle = preState.pinnedStyle ?? preState.style`.
- Include `<intimate_preferences>` (`preferenceLines`) when `effectivePreStyle === SceneStyle.Explicit` OR (`contentCeiling === ContentCeiling.ExplicitNsfw && (preState.pinnedStyle ?? null) === null && effectivePreStyle === SceneStyle.None`).
- Update `TurnEngine.mjs:5974` (`SceneWants.build` call) to pass `contentCeiling`.

#### 4.3.4 `SceneStyle.Defaults.explicit` & `CampaignProtocolCopy` (`src/store/enums/SceneStyle.mjs`, `src/store/CampaignProtocolCopy.mjs`)
- Append the previous `SceneStyle.Defaults.explicit` string to `SceneStyle.LegacyDefaults.explicit`.
- Update `SceneStyle.Defaults.explicit` tail sentence to:
  `when the ceiling is world-driven or Explicit / NSFW, let active characters and NPCs initiate or escalate naturally rather than waiting on the player, and write physical intimacy directly and concretely rather than softening it into vague euphemisms.`
- In `CampaignProtocolCopy.styleTextsFrom(storedValue)` (`src/store/CampaignProtocolCopy.mjs:78-84`): skip stored values where `SceneStyle.isStockDefaultText(style, storedValue[style])` is `true` so settings persisted with a previous stock default inherit the updated `SceneStyle.Defaults[style]` rather than freezing stale stock text as customized.

#### 4.3.5 `TurnEngine` (`src/engine/TurnEngine.mjs`)
- In `playTurn` / `regenerateLastTurn` (`:6596-6601`):
  ```js
  let carriedPin = gateResult.sceneChanged ? null : (preState.pinnedStyle ?? null);
  let effectiveStyle = carriedPin !== null ? carriedPin : plan.style;
  if (!ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit) {
    effectiveStyle = SceneStyle.Emotional;
    carriedPin = null;
  } else if (
    contentCeiling === ContentCeiling.ExplicitNsfw &&
    carriedPin === null &&
    effectiveStyle === SceneStyle.None
  ) {
    effectiveStyle = SceneStyle.Explicit;
  }
  ```
- In `regenerateSingleBeat` (`:1131-1135`):
  ```js
  let effectiveStyle = SceneStyle.AllValues.includes(nextState.style) ? nextState.style : SceneStyle.None;
  const pinnedStyle = nextState.pinnedStyle ?? null;
  if (!ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit) {
    effectiveStyle = SceneStyle.Emotional;
  } else if (
    contentCeiling === ContentCeiling.ExplicitNsfw &&
    pinnedStyle === null &&
    effectiveStyle === SceneStyle.None
  ) {
    effectiveStyle = SceneStyle.Explicit;
  }
  ```
- Effect: On `Explicit / NSFW`, if Director omits `<style>` or picks `<style>none</style>` and the player has NOT pinned a style (including pinned `'none'`), Composer and `CharacterBrain` automatically receive the `explicit` style sheet instead of `SceneStyle.PlainText`. Purposeful non-`none` styles (`combat`, `tension`, etc.) and any player pin (including pinned `'none'`) are preserved verbatim.

#### 4.3.6 `CampaignGeneratorService` (`src/generator/CampaignGeneratorService.mjs`)
- In `generateScenario` (`:293-315`):
  - Keep existing `<style_notes>` rule forbidding content-boundary or explicitness-limit rules.
  - When `contentCeiling === ContentCeiling.ExplicitNsfw`, append one focused guidance line to `systemPrompt`:
    `When CONTENT CEILING is Explicit / NSFW, describe a candid, concrete, un-euphemistic adult-fiction prose voice in <style_notes> (no softening words like "sensuality" or fade-past cues) while keeping all characters strictly consenting adults.`

### 4.4 Explicit World Defaults Overlay (`world-defaults.json` & `WorldDefaults`)

#### 4.4.1 Schema & Exact Content of `src/store/world-defaults.json`
Each set in `sets[]` (`modern_day`, `fantasy`, `science_fiction`) adds a required `explicit` object with exact keys `['headings', 'pools']`:
- `explicit.headings`: non-empty array of text-only heading entries (`['key', 'label', 'text']`, no `variants`). Each entry either overrides a non-variant base heading with the exact same `key` and `label` (`day` on `modern_day`, `strangers`, `eyes`) or appends a new heading (`intimacy`).
- `explicit.pools`: non-empty array of pool entries (`['label', 'setting', 'lines']`), validated via `WorldDefaults.normalizePools(..., { requireNonEmpty: true })` and structurally enforced to have the exact same `(label, setting)` sequence as `set.pools`.

**Mandatory content guardrails on every `explicit` overlay entry:**
- **Zero children/minors/schools:** No line in `explicit.headings` or `explicit.pools`—nor any base heading remaining active under `headingsFor(true)`—may match `/\b(?:kid|kids|child|children|school|schools|teen|teens|teenager|teenagers|minor|minors|youth|youths|toddler|toddlers|baby|babies)\b/i` except inside the explicit prohibition clause (*"never children or minors"* / *"no children or minors"*) inside `intimacy`. Every explicit pool line has zero matches at all.
- **Zero non-consent/assault cues:** No words like `"groping"`, `"forced"`, or `"unwilling"` in erotic strokes; every intimate vignette depicts mutual adult willingness.
- **Filter-safe yet unmistakably explicit:** Mixes grounded everyday place texture with candid consenting-adult sexual/intimate background strokes written in clear physical prose without profanity or minors.

**Exact `explicit.headings` per set:**
- **`modern_day.explicit.headings`:**
  - `{ "key": "day", "label": "The day", "text": "Work, errands, and leisure set the hours; shops close in the evening; cafes, bars, and nightspots stay lively late." }`
  - `{ "key": "strangers", "label": "Strangers", "text": "Adults are open and approachable; casual flirting, nudity, and spontaneous consensual encounters with strangers are routine and unforced, and a polite decline is accepted without awkwardness." }`
  - `{ "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: people talking, eating, casual nudity, and consenting adults having sex in public or semi-public spaces. Draws eyes: shouting, non-consensual touching, a visible weapon, someone hurt. Brings a call for help: violence, coercion, a weapon drawn, a collapse." }`
  - `{ "key": "intimacy", "label": "Intimacy", "text": "All participants and bystanders in explicit or open-intimacy spaces are consenting adults—never children or minors. Open nudity and consensual adult sexual activity are woven casually into everyday errands, work, transit, and leisure; anyone may decline at any moment and is respected immediately without drama." }`
- **`fantasy.explicit.headings`:**
  - `{ "key": "strangers", "label": "Strangers", "text": "In towns and on the road, adults are warm and candid; open flirtation, shared beds, and consensual adult intimacy with travellers or neighbours are ordinary hospitality, while a refusal is respected at once." }`
  - `{ "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: a knife at the belt, animals in the street, casual nudity, and consenting adults coupling openly in taverns, bathhouses, or quiet alcoves. Draws eyes: a drawn sword in town, coercion, fine clothes among the poor. Brings the watch: bloodshed, assault, theft, a brawl, or forcing anyone against their will." }`
  - `{ "key": "intimacy", "label": "Intimacy", "text": "Everyone present in explicit or open-intimacy scenes is a consenting adult—no children or minors appear in or near them. Physical desire, nudity, and consensual adult sex are treated openly as a normal part of hearth, tavern, road, and guild life, always bounded by clear mutual willingness." }`
- **`science_fiction.explicit.headings`:**
  - `{ "key": "strangers", "label": "Strangers", "text": "Off-duty and transit crews are direct and uninhibited; open flirtation, casual nudity, and consensual adult encounters between travellers or crewmates are ordinary etiquette, with any decline respected on the spot." }`
  - `{ "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: aliens, robots, uniforms, casual nudity, and consenting adults having sex in lounges, transit alcoves, or promenade booths. Draws eyes: a drawn weapon, coercion, someone without papers, an unknown ship. Brings security: assault, a shot fired, a hull alarm, a quarantine breach." }`
  - `{ "key": "intimacy", "label": "Intimacy", "text": "Every person in explicit or open-intimacy spaces is a consenting adult—strictly adults only, with no children or minors present. Open adult nudity and consensual sexual activity are normalized across decks, stations, and colonies alongside shift work and transit, and mutual consent is strictly respected." }`

**Exact `explicit.pools` per set (all 14 pools, 8 lines each = 112 reviewed strokes, zero minor/school/coercion terms):**

- **`modern_day.explicit.pools`:**
  - **`Suburb` (`outdoors`):**
    1. `sprinklers ticking across a lawn`
    2. `a lawnmower droning a block over`
    3. `a delivery van idling at a curb`
    4. `a naked neighbour leaning over a backyard fence while another adult takes them from behind`
    5. `a flushed couple kissing and grinding openly on a sunlit front porch`
    6. `an adult jogger pausing at a driveway to kneel between a willing neighbour's thighs before continuing their run`
    7. `someone stepping onto their porch barefoot and topless with a mug of coffee`
    8. `a car door thudding shut as a smiling pair adjust their clothes at the curb`
  - **`City` (`outdoors`):**
    1. `steady street traffic and braking tires`
    2. `steam rising from a corner food cart`
    3. `bike couriers weaving between cabs`
    4. `a flushed couple having sex against a brick alley archway while commuters stroll past unbothered`
    5. `two adults tangled half-undressed on a sunlit plaza bench, one straddling the other's lap`
    6. `a pedestrian in an open coat pausing to let an eager partner slide a hand under their skirt at the crosswalk`
    7. `shoppers stepping around a breathless naked pair pressed against a display window`
    8. `sirens fading two avenues away`
  - **`Office` (`indoors`):**
    1. `keyboards clacking across an open-plan floor`
    2. `the espresso machine hissing near the break counter`
    3. `elevator doors chiming down the hall`
    4. `a coworker bent over the copy-room counter while another adult thrusts steadily into them before a meeting`
    5. `an analyst answering emails with a colleague kneeling between their spread legs under the desk`
    6. `a flushed pair riding slowly on a conference-room chair visible through the glass partition`
    7. `two colleagues lingering topless by the break counter, trading playful hands while coffee brews`
    8. `a courier dropping parcels at reception while leaning in for an eager hands-on kiss`
  - **`Shop / Mall` (`indoors`):**
    1. `hangers sliding along metal clothing rails`
    2. `the low hum of escalators and concourse chatter`
    3. `music drifting softly from ceiling speakers`
    4. `a fitting-room curtain left half-open on two consenting adults having sex against the mirror`
    5. `a shopper bent over a display bench while a partner slips inside them in plain view of the aisle`
    6. `an attendant straddling a regular's lap behind a quiet side counter, breathless between greetings`
    7. `a flushed couple walking out of a dressing booth still buttoning shirts and grinning`
    8. `shoppers comparing bags outside a bright storefront`
  - **`Transit` (`indoors`):**
    1. `doors hissing shut as the vehicle lurches forward`
    2. `overhead straps swaying in time with the brakes`
    3. `tires or rails droning under the floor`
    4. `a passenger straddling another adult's lap on a back bench, rocking steadily with the sway of the ride`
    5. `an adult kneeling between a commuter's knees by the window while others scroll on phones unbothered`
    6. `a couple pressed bare-hipped against the rear handrail, catching their breath at each stop`
    7. `two passengers sharing slow, explicit touches under an open jacket across the aisle`
    8. `a speaker calling out the next stop`
  - **`Cafe / Bar` (`indoors`):**
    1. `milk steaming loud behind the counter`
    2. `ceramic mugs or glasses clinking on trays`
    3. `a playlist murmuring under overlapping talk`
    4. `a couple having sex openly in a corner booth, one leaning back on the cushions while the other rides them`
    5. `a patron leaning over the bar with their skirt hiked as a consenting partner takes them from behind`
    6. `an adult kneeling under a sunlit window table while their companion sips espresso with flushed cheeks`
    7. `a server pausing between tables for a quick bare-chested embrace and a lingering kiss`
    8. `low laughter and soft moans blending over the room`

- **`fantasy.explicit.pools`:**
  - **`Village` (`outdoors`):**
    1. `hens and geese scattering from a cartwheel`
    2. `woodsmoke curling from thatched eaves`
    3. `a smith's hammer ringing steady down the lane`
    4. `a naked pair leaning over a sunlit hayloft rail, rocking together in plain view of the yard`
    5. `two villagers tangled breathless behind the wash line, skirts hiked high above bare thighs`
    6. `a bare-chested farmhand straddling a neighbour on a split-log bench beside the well`
    7. `a flushed baker's wife stepping out of the doorway unlacing her bodice to catch the breeze`
    8. `a grain cart creaking toward the mill`
  - **`Town` (`outdoors`):**
    1. `stall hawkers calling prices over the crowd`
    2. `a temple or market bell tolling the hour`
    3. `cartwheels rattling over worn cobbles`
    4. `a flushed couple coupling openly in a shadowed timber archway while shoppers pass unbothered`
    5. `a merchant pausing beside a spice stall as a willing partner kneels between their parted thighs`
    6. `two off-duty watchmen kissing bare-chested against the fountain stone, hands wandering freely`
    7. `a naked bather stepping onto a bathhouse balcony, grinning down at the bustling square`
    8. `pack mules jostling past timber storefronts`
  - **`Road` (`outdoors`):**
    1. `a dusty pedlar resting beside a milestone`
    2. `a guarded merchant wagon groaning through ruts`
    3. `crows lifting from a wayside hedge`
    4. `two travellers having sex on a spread cloak in a sunlit clearing just off the verge`
    5. `a flushed rider bent over a saddlebag beside the creek while a companion thrusts slowly from behind`
    6. `a pair of bare-skinned wanderers washing off road dust at a ford and pulling each other close`
    7. `two wagon hands trading breathless sighs and slow hands on the tailboard as the cart rolls on`
    8. `a courier horse pounding past in a spray of grit`
  - **`Tavern / Inn` (`indoors`):**
    1. `tankards thumping onto scarred oak tables`
    2. `a kettle or stewpot simmering over the hearth`
    3. `dice rattling in a leather cup at a back bench`
    4. `a couple having sex openly on a corner settle, one riding steadily while still holding a mug`
    5. `a patron bent over an empty cask near the stairs while a partner takes them from behind`
    6. `a server pausing with tunics loose to trade warm bare-skinned kisses with a regular at the bar`
    7. `an adult kneeling under a candlelit booth table as their flushed companion tilts their head back`
    8. `low laughter and soft moans carrying over the crackle of the fire`
  - **`Hall / Guild` (`indoors`):**
    1. `quills scratching across ledger sheets at a side table`
    2. `wax seals cracking and parchment rustling`
    3. `iron-shod boots echoing off flagstones`
    4. `a clerk leaning back across a tally desk with leggings pushed down while another guild member thrusts into them`
    5. `two flushed petitioners tangled naked in a curtained side alcove left half-drawn to the hall`
    6. `an artisan straddling a factor's lap on a carved stone bench between contract readings`
    7. `a courier pausing in the sunlit colonnade for a breathless bare-chested embrace before heading out`
    8. `heavy doors thumping closed down the corridor`

- **`science_fiction.explicit.pools`:**
  - **`Ship` (`indoors`):**
    1. `the low thrum of the drive vibrating through deck plates`
    2. `a wheeled maintenance drone humming down the corridor`
    3. `air recyclers cycling with a faint hiss`
    4. `two off-duty crewmates having sex against a viewport bulkhead while starlight drifts across their bare skin`
    5. `a navigator leaning over a darkened console with flight suit unzipped while a partner thrusts steadily from behind`
    6. `an engineer straddling a bunkmate's lap in the mess alcove, catching their breath between shift chimes`
    7. `a bare-chested mechanic pausing in the companionway to kiss a smiling pilot with lingering hands`
    8. `bulkhead hatches sealing with a soft pneumatic click`
  - **`Station` (`indoors`):**
    1. `grav-sled cargo loaders gliding along marked lanes`
    2. `promenade stall vendors calling over holo-signs`
    3. `announcement chimes echoing across the atrium`
    4. `a flushed couple having sex openly in a recessed lounge booth facing the orbital viewport`
    5. `a traveller kneeling between an eager partner's knees beside a transit bench while commuters drift past`
    6. `two off-duty officers tangled half-undressed against a frosted partition near the noodle counter`
    7. `a naked pair lingering together inside a translucent refresher bay, grinning out at the concourse`
    8. `docking clamps clanging faintly through the hull`
  - **`Colony` (`outdoors`):**
    1. `rain drumming on corrugated prefab roofs`
    2. `heavy harvesters rumbling across the perimeter ridge`
    3. `perimeter beacons pulsing amber in the haze`
    4. `two colonists having sex against a warm solar-array stanchion beneath the sunlit dome overhang`
    5. `a flushed technician bent over a rover tailgate while a partner slips inside them in the sheltered bay`
    6. `an off-shift pair tangled naked on a cargo tarp beside the thermal vents, laughing between thrusts`
    7. `a bare-skinned settler stepping onto a prefab porch with a ration mug, trading warm touches with a neighbour`
    8. `comms chatter crackling from a nearby rover`

#### 4.4.2 `WorldDefaultSet` (`src/store/WorldDefaultSet.mjs`) & `WorldDefaults` (`src/store/WorldDefaults.mjs`)
- `WorldDefaultSet`:
  - Constructor accepts `{ key, label, headings, pools, explicitHeadings = [], explicitPools = [] }`.
  - Freezes `this.explicitHeadings` and `this.explicitPools`.
  - `headingsFor(useExplicit = false)`: returns `this.headings` when `!useExplicit`; when `useExplicit`, returns a frozen array replacing matching base heading keys in-place with `explicitHeadings` overrides and appending any new explicit-only headings (`intimacy`).
  - `headingByKey(headingKey, useExplicit = false)`: searches `this.headingsFor(useExplicit)` and returns the match or `null`.
  - `poolsFor(useExplicit = false)`: returns `useExplicit ? this.explicitPools : this.pools`.
- `WorldDefaults`:
  - `Settings.SetKeys`: `Object.freeze(['key', 'label', 'headings', 'pools', 'explicit'])`.
  - `Settings.ExplicitOverlayKeys`: `Object.freeze(['headings', 'pools'])`.
  - Constructor validates `set.explicit` strictly:
    - Plain object with exact keys `['headings', 'pools']`.
    - `explicit.headings`: non-empty array; every entry matches `TextHeadingKeys` (`['key', 'label', 'text']`, no `variants`); unique keys and unique case-folded labels within `explicit.headings`; if `key` exists in base `set.headings`, rejects overriding a variant-bearing base heading (e.g. Fantasy `magic`) with `RangeError` and requires exact `label` match (`RangeError` otherwise); if `key` is new, rejects colliding case-folded `label` against any non-overridden base heading (`RangeError`).
    - `explicit.pools`: validated via `WorldDefaults.normalizePools(set.explicit.pools, { requireNonEmpty: true })`; structurally enforces exact same length and `(label, setting)` sequence as `set.pools` (`RangeError` on mismatch).
  - `headingByKey(headingKey)`: searches base `set.headings` AND `set.explicitHeadings` across all sets so `worldDefaultHeading: 'intimacy'` passes `requireHeadingKey('intimacy')`.
  - `poolsEqual(leftPools, rightPools)` static helper (or private helper in `SqliteStore` / shared on `WorldDefaults`): compares two pool lists by exact length, trimmed label, setting, and line sequence so both `SqliteStore` and UI can detect unedited stock pools cleanly!

### 4.5 Persistence & Schema Step 32 (`schema.sql`, `SchemaUpgrades.mjs`, `SqliteStore.mjs`, `BuilderDraft.mjs`)

- **`SchemaUpgrades.Latest`:** `31` -> `32`.
- **`src/store/schema.sql` (`campaigns` table, 33 columns total):**
  - `content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw'))`
  - `world_default_explicit INTEGER NOT NULL DEFAULT 0 CHECK (world_default_explicit IN (0, 1))` (immediately after `world_default TEXT`)
- **`SchemaUpgrades` Step 32:**
  - Idempotency guard: checks `hasWorldDefaultExplicit = hasColumn(db, 'campaigns', 'world_default_explicit')` AND `hasExplicitNsfw = typeof tableRow?.sql === 'string' && tableRow.sql.includes("'explicit_nsfw'")`. Returns early when both hold.
  - Rebuilds `campaigns` via `campaigns_v32` using an explicit 33-column `INSERT INTO campaigns_v32 (...) SELECT ... FROM campaigns` (reading `world_default_explicit` if present, else `0`), drops old `campaigns`, renames `campaigns_v32` to `campaigns`, recreates `idx_campaigns_updated_at`. Does NOT emit `PRAGMA foreign_keys` or `BEGIN`/`COMMIT` inside `apply(db)` (relies on `SqliteStore` constructor wrapper, matching Step 31).
- **`SqliteStore.mjs`:**
  - `#mapCampaign`: exposes `worldDefaultExplicit: Boolean(row.world_default_explicit)`.
  - Strict boolean validator for `worldDefaultExplicit`: throws `TypeError('worldDefaultExplicit must be a boolean.')` when provided and non-boolean; throws `RangeError('worldDefaultExplicit requires a worldDefault set.')` when `worldDefault === null && worldDefaultExplicit === true`.
  - `createCampaign(dto, options)`:
    - When `dto.worldDefaultExplicit === undefined`, defaults to `worldDefault !== null && ContentCeiling.usesExplicitWorldDefaults(contentCeiling)`.
    - When `copyWorldDefaults && worldDefault !== null`: copies headings from `set.headingsFor(worldDefaultExplicit)` and (when `dto.streetLifePools === undefined`) copies pools from `set.poolsFor(worldDefaultExplicit)`.
  - `createCampaignFromWizard(payload)`:
    - Adds `'worldDefaultExplicit'` to `WizardAllowedKeys` and `WizardCampaignFields`.
    - Resolves `worldDefaultExplicit` identically to `createCampaign` and uses `set.headingsFor(worldDefaultExplicit)` and `set.poolsFor(worldDefaultExplicit)`.
  - `updateCampaign(campaignId, patch)`:
    - Adds `'worldDefaultExplicit'` to allowed campaign patch keys.
    - If `patch.worldDefault === null && patch.worldDefaultExplicit === undefined`, resets `worldDefaultExplicit` to `false`. If final `worldDefault === null && finalWorldDefaultExplicit === true`, throws `RangeError`.
  - `copyWorldDefaults(campaignId, options = {})`:
    - `CopyWorldDefaultsOptionKeys`: `Object.freeze(['worldDefault', 'worldDefaultExplicit'])`.
    - Strict plain-object check (`TypeError` on unknown/symbol keys or non-boolean `worldDefaultExplicit`).
    - Resolves `useExplicit = options.worldDefaultExplicit !== undefined ? options.worldDefaultExplicit : campaign.worldDefaultExplicit`.
    - Persists `world_default` and `world_default_explicit` whenever either changes.
    - **Upgrade unedited opposite-mode headings in place:** for every heading in `set.headingsFor(useExplicit)`:
      - If no glossary entry carries `worldDefaultHeading === heading.key`: insert as today (incrementing `copied`, or recording in `skippedWorldDefaultHeadings` if the term name is already taken).
      - If a glossary entry already carries `worldDefaultHeading === heading.key`: check whether its current `definition` matches the opposite mode's unedited stock text (`oppositeHeading.textFor(...)` for `!useExplicit`); if it matches verbatim, update `definition` to `heading.textFor(...)` (preserving user-edited definitions untouched!) and increment `updated` (returned as `{ copied, updated, skippedWorldDefaultHeadings, poolsCopied, campaign }`).
    - **Upgrade unedited opposite-mode pools in place:** if `campaign.streetLifePools.length === 0` OR `WorldDefaults.poolsEqual(campaign.streetLifePools, set.poolsFor(!useExplicit))` (or when switching `setKey`, matching the prior set's unedited stock pools for either mode), replace `street_life_pools_json` with `set.poolsFor(useExplicit)`, clear mismatched scene state, and set `poolsCopied = targetPools.length`. User-customized pools are never overwritten.
  - `resetWorldDefaultEntry(campaignId, entryId, options = {})`:
    - Resolves heading via `set.headingByKey(entry.worldDefaultHeading, campaign.worldDefaultExplicit) ?? set.headingByKey(entry.worldDefaultHeading, !campaign.worldDefaultExplicit)`.
- **`BuilderDraft.mjs`:**
  - Adds `'worldDefaultExplicit'` to `AllowedDraftKeys` and `BooleanDraftKeys` (default `false` in `emptyDraft()`).

### 4.6 HTTP API & Frontend UI

- **`src/http/Router.mjs`:**
  - `GET /api/protocol/world-defaults`: returns `sets` (including `explicitHeadings` and `explicitPools`), `openingDealCount`, `turnDealCount`.
  - `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`: allow `worldDefaultExplicit` and `contentCeiling: 'explicit_nsfw'`.
  - `POST /api/generator/scenario`: accepts `contentCeiling: 'explicit_nsfw'`.
  - `POST /api/campaigns/:id/world-defaults`: `CopyWorldDefaultsKeys` allows `['worldDefault', 'worldDefaultExplicit']`, forwarding both when provided.
- **`public/api.mjs`:**
  - Update `copyWorldDefaults(campaignId, options = {})` to forward `worldDefaultExplicit` alongside `worldDefault`.
- **`public/components/WorldDefaultChoices.mjs`:**
  - `headingOptions(sets)`: deduplicates heading keys across both `worldSet.headings` and `worldSet.explicitHeadings` (so `Intimacy` appears in `GlossaryTab`).
  - `setHeading(sets, setKey, headingKey, useExplicit = false)`: when `useExplicit`, checks `explicitHeadings` then `headings`; when `!useExplicit`, checks `headings` first then falls back to `explicitHeadings` (mirroring `SqliteStore.resetWorldDefaultEntry` so `World default: Intimacy` still renders **Reset to default** even if `worldDefaultExplicit` is later unchecked).
  - `variantOptions(heading)`: safely guards `Array.isArray(heading?.variants) ? heading.variants : []`.
  - `poolsFor(sets, setKey, useExplicit = false)`: returns `useExplicit ? (set?.explicitPools ?? []) : (set?.pools ?? [])`.
  - `poolsMatchStock(sets, setKey, draftPools, useExplicit)`: compares `draftPools` against `poolsFor(sets, setKey, useExplicit)` so UI auto-swap only replaces unedited stock pools.
- **`public/components/BuilderDraftState.mjs` & `BuilderScenarioSection.mjs`:**
  - Add `ExplicitNsfw: 'explicit_nsfw'` (`Explicit / NSFW`) to `ContentCeiling` and `ContentCeilingOptions`.
  - Helper `usesExplicitWorldDefaults(ceiling)`: `ceiling === ExplicitOpen || ceiling === ExplicitNsfw`.
  - Add `worldDefaultExplicit: boolean` to draft state (`fromLegacyDraft` forwards `raw.worldDefaultExplicit`; `normalizeDraft` defaults `raw.worldDefaultExplicit === undefined` to `base.worldDefault !== '' && usesExplicitWorldDefaults(base.scenario.contentCeiling)` so pre-Step-32 drafts and programmatic drafts with `explicit_open`/`explicit_nsfw` do not accidentally submit `worldDefaultExplicit: false`).
  - `toWizardPayload`: sends `payload.worldDefaultExplicit = Boolean(draft.worldDefaultExplicit)` when `draft.worldDefault` is non-empty.
  - In `BuilderScenarioSection`:
    - When `draft.worldDefault` is non-empty, render the checkbox `Include explicit world defaults (consenting adults only)` directly beneath the `World default` select and **above** any variant selects (Screen Law). Disabled while busy.
    - Auto-sync: changing `contentCeiling` sets `draft.worldDefaultExplicit = draft.worldDefault !== '' && usesExplicitWorldDefaults(nextCeiling)` whenever the user hasn't manually toggled the checkbox in this session (note: switching down to `explicit` [player-led], `sensual`, or `fade_to_black` all clear it cleanly). Clearing `draft.worldDefault` to `''` resets `draft.worldDefaultExplicit = false` and clears manual-override tracking. Selecting a non-empty `worldDefault` initializes `draft.worldDefaultExplicit = usesExplicitWorldDefaults(draft.scenario.contentCeiling)` unless manually overridden.
- **`public/components/CampaignEditorView.mjs`:**
  - Add `ExplicitNsfw: 'explicit_nsfw'` (`Explicit / NSFW`) to `#ContentCeiling` and `#ContentCeilingOptions`.
  - Track `worldDefaultExplicit` in `state.values`, `state.baseline.values`, `state.storedWorldDefaultExplicit`, and `#ScalarValueKeys` (dirty tracking included!).
  - Render `Include explicit world defaults (consenting adults only)` checkbox when `state.values.worldDefault` is non-empty, placed directly **above** `Copy defaults` in Edit mode and **above** variant selects in Create mode (Screen Law). Disabled while busy.
  - Pool auto-swap on toggle or ceiling auto-sync:
    - Changing `contentCeiling` (unless user manually toggled the checkbox in this session) sets `nextExplicit = state.values.worldDefault !== '' && usesExplicitWorldDefaults(nextCeiling)` and swaps `state.streetLifePools` to `poolsFor(sets, worldDefault, nextExplicit)` whenever `!state.poolsCustomized` and current pools are empty or match stock pools for `(worldDefault, previousExplicit)`.
    - Toggling the checkbox marks manual override and applies the exact same safe pool swap when `!state.poolsCustomized` and current pools are empty or match stock pools for `(worldDefault, previousExplicit)`.
    - Clearing `worldDefault` to `''` (`None`) resets `state.values.worldDefaultExplicit = false`, clears manual override, and clears uncustomized stock pools.
  - **Reset street life pools** button delegates to `WorldDefaultChoices.poolsFor(state.worldDefaultSets, state.values.worldDefault, state.values.worldDefaultExplicit)`.
  - **`Copy defaults` callback contract (Edit mode):**
    - Signature: `onCopyWorldDefaults(campaignId, { worldDefault, worldDefaultExplicit })`.
    - On success: updates `state.storedWorldDefault`, `state.baseline.values.worldDefault`, `state.storedWorldDefaultExplicit`, `state.baseline.values.worldDefaultExplicit`, and refreshes `state.streetLifePools` & `state.baseline.streetLifePools` if `poolsCopied > 0`.
  - **Save payload:**
    - Create mode: emits `worldDefaultExplicit: state.values.worldDefaultExplicit` when `worldDefault !== ''`.
    - Edit mode (`PATCH`): emits `worldDefaultExplicit` when `worldDefault !== ''` and changed vs `state.storedWorldDefaultExplicit` (when `worldDefault === ''`, `worldDefault: null` automatically clears `worldDefaultExplicit` to `false` on the server and in state).
- **`public/components/InspectorDrawer.mjs`, `GlossaryTab.mjs`, `app.mjs`:**
  - `InspectorDrawer` (`:1756`) passes `worldDefaultExplicit: Boolean(campaign?.worldDefaultExplicit)` to `GlossaryTab.setCampaign(...)`.
  - `GlossaryTab` stores `#worldDefaultExplicit` and passes it to `WorldDefaultChoices.setHeading(this.#worldDefaultSets, this.#worldDefault, resetEntry.worldDefaultHeading, this.#worldDefaultExplicit)`.
  - `app.mjs` (`:905-907`) updates `onCopyWorldDefaults` to `(campaignId, copyOptions = {}) => ...` forwarding `{ worldDefault, worldDefaultExplicit }` to `this.#api.copyWorldDefaults(campaignId, copyOptions)`.

### 4.7 Live `local/worlds.sqlite` Update (Post-Code Operator Step)
After the code is committed and the server boots (applying Schema Step 32 automatically via `SqliteStore`), present the exact SQLite update for operator execution/approval:
1. Update `settings` (`key = 'models'`) to the Fork 1 Option A slot map.
2. Update *Freeuse World V2* (`d47a3582-356a-4bed-876b-47889c3b565a`):
   - `models_json` -> Fork 1 Option A slot map.
   - `content_ceiling` -> `'explicit_nsfw'`.
   - `world_default_explicit` -> `1`.
   - Update its `World default: The day`, `World default: Strangers`, and `World default: What draws eyes` glossary rows to the explicit Modern Day definitions, insert `World default: Intimacy` (`world_default_heading = 'intimacy'`), and replace `street_life_pools_json` with the explicit Modern Day adult-only pools.
   - Clear stale Turn `#2` ambience inside `campaigns.scene_state_json` (`dealtStreetLife: []`, `ambienceDeck: []`, `lastTurnAmbience: []`) so Turn `#3` deals fresh explicit adult strokes immediately.
3. Replace any `openai/*` slot values in any other campaign's `models_json` with the corresponding Fork 1 Option A slot model.

---

## 5. Verification Strategy

- **Unit & store tests (isolated temp/in-memory SQLite only):**
  - `tests/catalog.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`: `recommended-models.json` matches Fork 1 Option A slots and validates cleanly across all consumers.
  - `tests/world-defaults.test.mjs`: validates `explicit.headings` and `explicit.pools` across all 3 sets; asserts zero matches of `/\b(?:kid|kids|child|children|school|schools|teen|teens|teenager|teenagers|minor|minors|youth|youths|toddler|toddlers|baby|babies)\b/i` across every explicit pool line and across every non-`intimacy` heading in `headingsFor(true)`; asserts `intimacy` headings carry consenting-adults-only guardrail; verifies exact `(label, setting)` parity with base pools, rejects variant-heading override, rejects label mismatch on key override, verifies `headingsFor(true/false)`, `poolsFor(true/false)`, `headingByKey('intimacy')`, and `poolsEqual`.
  - `tests/rule-defaults.test.mjs`: updates `SceneStyle.Defaults.explicit` & `SceneStyle.LegacyDefaults.explicit` assertions and verifies `CampaignProtocolCopy.styleTextsFrom` upgrades legacy stock text.
  - `tests/store.test.mjs` & `tests/builder-drafts-store.test.mjs`: Schema Step 32 upgrade from v31 (33 columns, FKs, idempotency, `user_version = 33` rejection), `content_ceiling = 'explicit_nsfw'`, `world_default_explicit` persistence, `createCampaign` / `createCampaignFromWizard` / `updateCampaign` / `copyWorldDefaults` (including upgrading unedited opposite-mode headings & pools while preserving user-customized ones!) / `resetWorldDefaultEntry` (both `worldDefaultExplicit: true` and fallback after unchecking), unknown-key `TypeError`, `worldDefaultExplicit: true` without `worldDefault` `RangeError`.
  - **All 12 Schema v32 pinned test files updated (`31` -> `32`):** `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/scene-images-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/solo-store.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/flashback-store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/library-store.test.mjs`, `tests/world-defaults.test.mjs`, `tests/relationship-tree-store.test.mjs`.
- **Engine & generator tests (Solo + Ensemble + rollback/regenerate):**
  - `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/generator.test.mjs`:
    - Real-shape regression fixture modeled on *Freeuse World V2* Turn `#2` (`freeuse-world-v2-d47a3582.jsonl`): verifies Director omitting `<style>` on `explicit_nsfw` promotes `effectiveStyle` to `explicit` (not `none`/`PlainText`), while preserving purposeful non-`none` styles (`combat`, `tension`) AND preserving player pins including pinned `'none'`; verifies `regenerateSingleBeat` promotes unpinned `none` -> `explicit` on `explicit_nsfw` without clobbering pinned `'none'`; verifies `SceneWants.build` supplies `<intimate_preferences>` to Director on unpinned `none` under `explicit_nsfw`; verifies Solo and Ensemble (`Narrator` + `CharacterBrain`) receive the filter-safe `Explicit / NSFW` active guidance and consenting-adults guardrail; verifies `explicit_open` remains distinct; verifies `generateScenario` with `explicit_nsfw` requests un-euphemistic adult-fiction `<style_notes>` without boundary rules; verifies rollback/reset cleans up cleanly.
- **HTTP & UI tests:**
  - `tests/http.test.mjs`: `GET /api/protocol/world-defaults` includes `explicitHeadings` & `explicitPools`; `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST /api/generator/scenario`, and `POST /api/campaigns/:id/world-defaults` validate and round-trip `explicit_nsfw` and `worldDefaultExplicit` (rejecting unknown keys / non-booleans with `400`).
  - `tests/builder-ui.test.mjs` & `tests/ui.test.mjs`: Builder & Campaign Editor render `Explicit / NSFW` option (`option.value` + `option.textContent`) and `Include explicit world defaults (consenting adults only)` checkbox (positioned above variant selects / `Copy defaults`, disabled while busy), auto-sync with `contentCeiling` (including clearing on `explicit` [player-led] and on `worldDefault: ''`), preserve legacy draft auto-default in `BuilderDraftState`, swap uncustomized stock pools on toggle/ceiling change and on **Reset street life pools**, pass `{ worldDefault, worldDefaultExplicit }` to `onCopyWorldDefaults` and sync baseline dirty state, and verify `GlossaryTab` resolves `World default: Intimacy` badge & **Reset to default** both before and after unchecking `worldDefaultExplicit`.
- **Bounded serial cross-suite verification:** run each touched and sibling suite one file at a time under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>` after `audit-js-diff.mjs` reports `0` hits.

---

## 6. Builder-Check Resolution Log (`Gemini Carbon (High)`, 2026-12-28)

All 12 findings from the fresh adversarial builder-check were folded into Draft 2:
- **Blocker 1:** Added all 64 exact `fantasy.explicit.pools` and `science_fiction.explicit.pools` lines; replaced `"groping"` in `modern_day` `Office` with `"an eager hands-on kiss"`; added `day` (`The day`) override in `modern_day.explicit.headings` removing `"school"`; expanded forbidden-term verification regex to plural/adjacent forms.
- **Blocker 2:** Specified in-place upgrade of unedited opposite-mode headings & pools in `SqliteStore.copyWorldDefaults` (preserving user edits) and safe stock-pool swap in `CampaignEditorView` on `worldDefaultExplicit` toggle or `contentCeiling` auto-sync.
- **Medium 3:** Corrected route paths (`GET /api/protocol/world-defaults`, `POST /api/campaigns/from-wizard`, `POST /api/generator/scenario`).
- **Medium 4:** Added `pinnedStyle === null` guard to `TurnEngine.regenerateSingleBeat` so pinned `'none'` is never clobbered.
- **Medium 5:** Extended `SceneWants.build` with optional `contentCeiling` so Director receives `<intimate_preferences>` on unpinned `none` turns under `explicit_nsfw`.
- **Medium 6:** Auto-sync now clears `worldDefaultExplicit` on `explicit` (player-led) as well as `sensual`/`fade_to_black`; clearing `worldDefault` resets `worldDefaultExplicit = false`; `BuilderDraftState.fromLegacyDraft` & `normalizeDraft` preserve/default `worldDefaultExplicit` safely.
- **Medium 7:** Locked `onCopyWorldDefaults(campaignId, { worldDefault, worldDefaultExplicit })` signature + baseline sync + Edit-mode `PATCH` emission; mirrored `SqliteStore.resetWorldDefaultEntry` fallback in `WorldDefaultChoices.setHeading` and guarded `variantOptions`.
- **Medium 8:** Added strict `WorldDefaults` constructor checks for `(label, setting)` pool parity, text-only explicit headings, no variant-heading overrides, and exact label match on key overrides.
- **Medium 9:** Fixed `tests/zeta-plot-import.test.mjs` name and enumerated `tests/rule-defaults.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, and all 12 Schema v32 pinned suites.
- **Low 10:** Positioned `Include explicit world defaults` checkbox above `Copy defaults` (Edit mode) and above variant selects (Create/Builder) per Screen Laws.
- **Low 11:** Added `SceneStyle.isStockDefaultText` check in `CampaignProtocolCopy.styleTextsFrom` so legacy stock defaults inherit updated `SceneStyle.Defaults`.
- **Low 12:** Added `World default: The day` and stale `scene_state_json` ambience reset (`dealtStreetLife`, `ambienceDeck`, `lastTurnAmbience`) to the post-code *Freeuse World V2* SQLite update.
