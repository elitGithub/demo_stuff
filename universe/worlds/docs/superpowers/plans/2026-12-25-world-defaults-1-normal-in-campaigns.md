# World Defaults, Step 1: Normal in Campaigns - Implementation Plan

**Date:** 2026-12-25
**Goal:** A campaign that names a world default set (Modern day, Fantasy or Science fiction) holds that set's headings as its own always-on lore, shown to the models first, and the operator can copy, edit and reset them.
**Architecture:** The three sets live in one data file read by a loader held by the store and the router. The store copies headings into `glossary_entries` in one place (at creation and by a campaign button), each entry remembering its heading; `GlossaryMatcher` shows heading entries first under one line, and the screens read the sets from one route.
**Spec:** `docs/superpowers/specs/2026-12-24-world-defaults-design.md` (Draft 2), section 9 step 1 only. Steps 2 to 5 (templates, place type, pools and street life, existing campaigns) are not in this plan, and none of their fields are added.

All paths below are relative to `/var/www/demo_stuff/universe/worlds/`. Line numbers are for the tree at `1be2a8e`; the builder confirms each before editing. Where an earlier task has already moved a line, find the named symbol.

## New files

| File | Task | For |
|---|---|---|
| `src/store/world-defaults.json` | 1 | The three sets and the words that open a copied entry's name |
| `src/store/WorldDefaults.mjs` | 1 | Loader: reads and checks the file, looks up sets and headings |
| `src/store/WorldDefaultSet.mjs` | 1 | Readonly DTO: one set |
| `src/store/WorldDefaultHeading.mjs` | 1 | Readonly DTO: one heading, and the text for a chosen version |
| `src/store/WorldDefaultVariant.mjs` | 1 | Readonly DTO: one version of a heading |
| `tests/world-defaults.test.mjs` | 1 | Loader, store and matcher tests for this step |
| `public/components/WorldDefaultChoices.mjs` | 5 | Select options and the skipped-heading notice, shared by the screens |

## Global constraints (bind every task)

- No database access: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. Debugging goes through isolated test files. Carry this line verbatim into every brief.
- Git is read-only for agents. No dependency is added or changed. No file is deleted. Every file change goes through Edit or Write.
- Code first, then tests that try to break it. The builder runs no test file and says so in its report.
- Tests use isolated databases only (`:memory:`, or temp files the test removes).
- One declaration per file.
- Tag-only docblocks with `@param`, `@return` and `@throws` on every touched method and function; `[optional]` brackets for defaulted parameters; no prose comments.
- Braces always. No single-letter or `_` names.
- No magic strings or numbers outside frozen `Settings` / suite fixture objects, in tests too (routes, verbs, status codes, selectors, ids, event names included).
- No private method with one caller, no single-use wrappers, no default on a parameter every caller passes, no unused symbol.
- A separator between pieces is a setting, never a literal in a template.
- No verbatim repeat inside a class or across classes: extract a helper.
- Unknown option keys and unknown keys in the defaults file are rejected with an explicit `TypeError`. `PlainObjectCheck` and `#assertPlainObject` (`SqliteStore.mjs:11568`) throw `RangeError` on unknown keys, so new option objects check keys themselves (follow `CampaignKnowledgeDomains.collect`).
- No inline `style` attributes, no `.style`, no raw colours. Phone-first. Every round-trip shows a loading state. Save is rightmost. Confirmation only for destructive actions. A click shows its result where the user is looking.
- No emojis.
- Before reporting back the builder runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits) and reads its own `git diff` line by line.
- The orchestrator keeps the ledgers and this plan in sync after each task.

Orchestrator test command, one file at a time:
`NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`

## Review focus (real inputs most likely to break this step)

1. A wizard payload whose own lore already marks an entry `worldDefaultHeading: 'money'` (the seed "Coinage & Wage Baseline"): Money must not be copied a second time, so the copy must run after the lore loop.
2. A campaign lore entry named `world default: money` (other case) that stands for no heading: creation succeeds, Money is skipped and reported, the other headings are copied.
3. A campaign-window save after the operator deleted a heading entry, with the set unchanged: nothing comes back.
4. A version 27 database with campaigns and lore opened by the new code: both columns added, every value null, no row lost.
5. Editing a copied entry in the Lore tab and pressing Save: the entry keeps its heading.

## Corrections after the adversarial plan review (2026-12-25)

An Opus reviewer attacked this plan before any task was dispatched (`universe/worlds/AGENTS.md`). It found Task 1 sound and the JSON equal to Revision 3. The orchestrator checked its findings and made the corrections below. Where a task's text further down differs from this list, this list wins; each task's brief is written from both.

1. **Task 3 is built as two tasks.** 3a, the copy when a campaign is made: `requireVariants`, `#glossaryTermExists`, the copy helper (two callers: `createCampaign`, the wizard), `createCampaign`, the wizard, `CampaignCreateKeys`, and the first two tests. 3b, the button and the reset: `copyWorldDefaults`, `resetWorldDefaultEntry`, the two routes, the two client methods, and the remaining tests.
2. **A plain create reports no skipped headings.** It writes no lore, and a set's labels are unique (Task 1), so no name can clash there. `createCampaign` returns the campaign as today. Only the wizard result and the copy result carry `skippedWorldDefaultHeadings`. Task 6 shows no notice after a plain create.
3. **The copy and the reset read the heading from the campaign's own set** (`WorldDefaultSet#headingByKey`), never from `WorldDefaults#headingByKey`, which returns the first set's. Task 3b's reset test also resets Money in a Fantasy campaign and expects the Fantasy line ("Coins of copper, silver and gold, with haggling, and credit between neighbours.").
4. **Task 2's "copies nothing" test** is on a campaign made with no set and then patched to one, so it still holds after Task 3a (fixed in the task below).
5. **Task 4, Ensemble.** The `Director.planTurn` call must be given `glossaryEntries: store.listAllGlossaryEntries(campaign.id)`; the helper it is modelled on passes none. Add one Ensemble turn through `TurnEngine`, in the suite that already drives Ensemble turns with lore (`tests/stage5-hooks-lorebook-engine.test.mjs`; the orchestrator confirms its harness when writing the brief), asserting the line once in the Director's, the Narrator's and one cast member's prompt, and again after a regenerate.
6. **Task 5, when the sets are loaded.** Not on `setCampaign`: every app test harness would then see a new request and fail its "no unexpected request" check (`tests/ui.test.mjs:1531`, 118 assertions). The tab loads the sets the first time it needs them: when an add or edit form opens, or when a loaded entry carries a heading. A `sets` value that is not an array counts as none. The shared harness in `tests/ui.test.mjs` (`:83`, `:1524`) is taught to answer the sets route with the real sets. A failed sets request has its own stored error and its own alert; the tab's general error is cleared by paging and loading (`GlossaryTab.mjs:1433`, `:1449`).
7. **Task 5, Reset.** After the confirmation and the server's answer, the edit form closes and the list refreshes, as after a Save. The confirmation says unsaved changes in the form are discarded. Nothing is updated in place, so an entry reached through "Load more" needs no special case. The pill test selects the pill element; it does not search the card's text.
8. **Tasks 5 and 6, harnesses and runs.** Any harness whose tests open the lore form or the campaign window must answer the sets route; the builder finds them by searching the tests for those openings. The orchestrator also runs `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs` and `tests/library-ui.test.mjs`.
9. **Task 7, the sets request.** A failed request is remembered and not retried on the next render (the pattern it follows is safe only because its caller checks a stored error, `BuilderWorldSection.mjs:518`), and `close()` resets the loading flag.
10. **Known gap until step 2.** Saving a campaign as a template rebuilds each entry from a fixed list (`LibraryStore.mjs:613-625`) and drops the heading. A template saved from a campaign with defaults then holds plain entries named "World default: ...", and a campaign made from it with the same set skips every heading on a name clash. Step 2 carries the heading through templates. Until then the operator is told not to save such a campaign as a template.

---

## Task 1 - Defaults data, loader and sets route

**Status:** built 2026-12-25 and handed to the operator as commit-ready. One fix round after the adversarial review, code-law cleanup with no behaviour change; scoped re-review clean. Runs: `tests/world-defaults.test.mjs` 2 pass, `tests/rule-defaults.test.mjs` 50 pass, `tests/http.test.mjs` 159 pass. What the fix round changed that later tasks should know: the loader checks strings with `ArgumentCheck.requireNonEmptyString` (`src/engine/ArgumentCheck.mjs`); `PlainObjectCheck.hasExactKeys(value, expectedKeys)` exists and both loaders use it; `Router.#Protocol` holds `SegmentCount`, `SegmentIndex`, `ResourceIndex`. Also: `WorldDefaultHeading#textFor` takes `null`, never `undefined`, for "the default".

**Files**
- Create: `src/store/world-defaults.json`, `src/store/WorldDefaults.mjs`, `src/store/WorldDefaultSet.mjs`, `src/store/WorldDefaultHeading.mjs`, `src/store/WorldDefaultVariant.mjs`
- Modify: `src/http/Router.mjs:378-381` (`#Protocol`), `:1194` (field), `:1884-1899` (route); `public/api.mjs` (`static Protocol`, and a method after `getProtocolDefaults` at `:619-625`)
- Test: `tests/world-defaults.test.mjs` (new), `tests/http.test.mjs`

**Interfaces**
- Consumes: `RuleDefaults` (`src/store/RuleDefaults.mjs:168-245`) as the pattern.
- Produces:
  - `new WorldDefaultVariant({ key, label, text })`, `new WorldDefaultHeading({ key, label, text, variants })`, `new WorldDefaultSet({ key, label, headings })`: public fields of those names, instances and arrays frozen. A heading with versions has `text === null`; a heading without has `variants` as a frozen empty array.
  - `WorldDefaultHeading#textFor(variantKey)`: `string`. `null` means `text`, or the first version's text. An unknown key, or any key on a heading without versions, throws `RangeError`.
  - `WorldDefaultSet#headingByKey(headingKey): WorldDefaultHeading | null`: the heading of THIS set. Later tasks use it wherever a campaign's set is known (the copy, the reset), because the same key holds different text in each set.
  - `new WorldDefaults([{ filePath }])`; `list(): ReadonlyArray<WorldDefaultSet>`; `setByKey(setKey): WorldDefaultSet | null`; `headingByKey(headingKey): WorldDefaultHeading | null` (first match across sets); `entryTerm(heading): string` (`entryNamePrefix` + `heading.label`).
  - `GET /api/protocol/world-defaults` -> `200 {"sets": [WorldDefaultSet, ...]}`; other methods 405.
  - `WorldsApi#getWorldDefaultSets({ signal = null } = {}): Promise<{sets: Array<object>}>`.

**Steps**
- [ ] Create `src/store/world-defaults.json` with exactly this content (copy it, do not retype from the ledger):

```json
{
  "entryNamePrefix": "World default: ",
  "sets": [
    {
      "key": "modern_day",
      "label": "Modern day",
      "headings": [
        { "key": "world", "label": "World", "text": "The present: electricity, running water, cars, public transit, the internet; nearly everyone carries a phone." },
        { "key": "money", "label": "Money", "text": "Card or phone at a posted price; cash is rare." },
        { "key": "day", "label": "The day", "text": "Work and school set the hours; shops close in the evening; streets empty late at night." },
        { "key": "order", "label": "Order", "text": "Police, ambulance and fire crews come when called and are not standing on the street. Breaking the law means arrest, court and a record." },
        { "key": "word", "label": "Word", "text": "Anything public is found in seconds; news spreads in minutes; cameras are common." },
        { "key": "mending", "label": "Mending", "text": "A cut or sprain takes days, a broken bone weeks, serious illness months and money. A broken thing is replaced, not repaired. A reputation recovers slowly." },
        { "key": "strangers", "label": "Strangers", "text": "Leave each other alone; a nod is normal, a long talk is unusual." },
        { "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: people talking, eating, a quiet argument, a couple kissing. Draws eyes: shouting, running, nudity, a visible weapon, someone hurt. Brings a call for help: a fight, a weapon drawn, a collapse." }
      ]
    },
    {
      "key": "fantasy",
      "label": "Fantasy",
      "headings": [
        { "key": "world", "label": "World", "text": "Before engines and gunpowder. Work is done by hand, animal, wind and water; light is fire; travel is on foot, by horse, cart or boat and takes days." },
        { "key": "money", "label": "Money", "text": "Coins of copper, silver and gold, with haggling, and credit between neighbours." },
        { "key": "day", "label": "The day", "text": "First light to dusk; bells mark the hours; gates shut at night; the season decides the work." },
        { "key": "order", "label": "Order", "text": "A lord's bailiff, a town watch, a temple. Justice is local, public and harsh, and rank bends it." },
        { "key": "word", "label": "Word", "text": "News moves at the speed of a rider, arrives weeks old and changes in the telling. Few can read." },
        { "key": "mending", "label": "Mending", "text": "A wound takes weeks and may fester; a broken bone may never set right; fever kills. Tools and clothes are mended for years." },
        { "key": "strangers", "label": "Strangers", "text": "In a village everyone knows everyone; a stranger is noticed, judged by clothes and rank, owed hospitality and watched with suspicion." },
        { "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: a knife at the belt, beggars, animals in the street. Draws eyes: a drawn sword in town, fine clothes among the poor, a stranger asking questions. Brings the watch: bloodshed, theft, a brawl, an insult to a noble or a priest." },
        {
          "key": "magic",
          "label": "Magic",
          "variants": [
            { "key": "with", "label": "With", "text": "Real, rare and a trade: learned over years, tiring, watched by lords, temples or guilds; open magic draws eyes; a healer shortens mending for those who can pay, rarely instant and usually not for the dead." },
            { "key": "without", "label": "Without", "text": "There is none." }
          ]
        }
      ]
    },
    {
      "key": "science_fiction",
      "label": "Science fiction",
      "headings": [
        { "key": "world", "label": "World", "text": "Starships, stations and settled worlds. Faster-than-light travel is routine and takes days or weeks. Artificial gravity, recycled air, machines that answer to voice." },
        { "key": "money", "label": "Money", "text": "Credits, paid by device; on the frontier, barter and favours." },
        { "key": "day", "label": "The day", "text": "Shifts, not sun; arrivals and departures set a station's hours." },
        { "key": "order", "label": "Order", "text": "A captain aboard, a port authority and security on a station, a government on a world, and a fleet, an empire or the companies over them. Weapons are checked at the dock." },
        { "key": "word", "label": "Word", "text": "Instant inside a system; days old between stars; what is not on record is rumour." },
        { "key": "mending", "label": "Mending", "text": "With a medical bay, flesh mends in hours. Not without one, not on the frontier, not for free; not a mind, not late radiation sickness, not the dead. A damaged ship needs a dock, parts and days." },
        { "key": "strangers", "label": "Strangers", "text": "Civil and brief; uniforms and insignia signal who someone answers to." },
        { "key": "eyes", "label": "What draws eyes", "text": "Unremarkable: aliens, robots, uniforms, a sidearm on security. Draws eyes: a drawn weapon, someone without papers, an unknown ship. Brings security: a shot fired, a hull alarm, a quarantine breach." },
        { "key": "machines", "label": "Robots, AIs and aliens", "text": "Machines run from simple tools to persons, and the campaign says where the line is. Aliens are people with their own customs." }
      ]
    }
  ]
}
```

- [ ] Create the three DTO classes (signatures above), one per file, each constructor ending in `Object.freeze(this)`. The loader is the only producer and validates before constructing.
- [ ] Create `WorldDefaults`, following `RuleDefaults`' constructor (`:172-238`): frozen `static Settings` (default file name `world-defaults.json`, encoding, every key list and message), options must be a plain object with no key but `filePath` (`TypeError`), path must be a non-empty string (`TypeError` / `RangeError`), `fs.readFileSync` + `JSON.parse`, no swallowed errors. Rules:
  - root keys exactly `entryNamePrefix`, `sets`; set keys exactly `key`, `label`, `headings`; heading keys exactly `key`, `label`, `text` or exactly `key`, `label`, `variants`; version keys exactly `key`, `label`, `text`. A missing or unknown key: `TypeError`.
  - every `key`, `label`, `text` and `entryNamePrefix` is a non-empty string; `sets`, `headings`, `variants` are non-empty arrays; every entry is a plain object. Wrong type: `TypeError`; empty: `RangeError`.
  - a repeated set key, heading key within a set, heading label within a set (compared without case; two would clash as entry names), or version key within a heading: `RangeError` naming it.
  - The exact-keys check is one helper used for all four levels (reuse law).
- [ ] `Router.mjs`: add `WorldDefaults: 'world-defaults'` to `#Protocol`; add `#worldDefaults = new WorldDefaults();` beside `#ruleDefaults` (`:1194`); add the route directly after the rule-defaults block (`:1884-1899`), same shape, using `#sendMethodNotAllowed` and `Router.#Solo.Status.Ok`.
- [ ] `public/api.mjs`: add `WorldDefaults: 'world-defaults'` to `static Protocol` and `getWorldDefaultSets`, following `getProtocolDefaults` (`:619-625`).

**Tests** (`tests/world-defaults.test.mjs`; frozen suite object; temp dir removed in `after`, as `tests/rule-defaults.test.mjs`)
- [ ] `loads the three sets with their heading keys in order`
```js
assert.deepEqual(defaults.list().map((set) => set.key), ['modern_day', 'fantasy', 'science_fiction']);
assert.deepEqual(defaults.setByKey('modern_day').headings.map((heading) => heading.key),
  ['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes']);
assert.deepEqual(defaults.setByKey('fantasy').headings.at(-1).variants.map((variant) => variant.key), ['with', 'without']);
assert.equal(defaults.setByKey('science_fiction').headings.at(-1).key, 'machines');
assert.equal(defaults.entryTerm(defaults.headingByKey('money')), 'World default: Money');
assert.equal(defaults.setByKey('fantasy').headings.at(-1).textFor('without'), 'There is none.');
assert.ok(defaults.setByKey('fantasy').headings.at(-1).textFor(null).startsWith('Real, rare and a trade: '));
assert.throws(() => defaults.headingByKey('magic').textFor('maybe'), RangeError);
assert.throws(() => defaults.headingByKey('money').textFor('with'), RangeError);
assert.equal(defaults.setByKey('western'), null);
assert.equal(Object.isFrozen(defaults.list()[0].headings), true);
assert.ok(defaults.setByKey('fantasy').headingByKey('money').text.startsWith('Coins of copper'));
assert.ok(defaults.setByKey('modern_day').headingByKey('money').text.startsWith('Card or phone'));
assert.equal(defaults.setByKey('modern_day').headingByKey('magic'), null);
```
- [ ] `refuses a changed copy of the real file` (read the shipped JSON, mutate one thing, write to temp): an extra `pools` key on a set -> `TypeError`; a heading with both `text` and `variants` -> `TypeError`; a heading with neither -> `TypeError`; a second `money` in one set -> `RangeError`; a second heading labelled `money` (other case) under a new key in one set -> `RangeError`; `text: ''` -> `RangeError`; `new WorldDefaults({ path: 'x' })` -> `TypeError`.
- [ ] `tests/http.test.mjs`, using `startSoloHttpServer` (`:8308`), `requestSoloJson` and `createSoloApiClient` (`:8398`): `GET /api/protocol/world-defaults returns the three sets`
```js
assert.equal(response.status, SoloHttp.Status.Ok);
assert.deepEqual(response.json.sets.map((set) => set.key), ['modern_day', 'fantasy', 'science_fiction']);
assert.equal(response.json.sets[1].headings.at(-1).text, null);
assert.deepEqual((await api.getWorldDefaultSets()).sets, response.json.sets);
assert.equal(postResponse.status, SoloHttp.Status.MethodNotAllowed);
```

**Orchestrator runs:** `tests/world-defaults.test.mjs`, `tests/http.test.mjs`, `tests/rule-defaults.test.mjs`.

**Reviewer attack list**
- Compare every `text` in the JSON with the ledger's Revision 3 lines character by character (apostrophes, semicolons).
- Feed the loader a file that is an array, `null`, or has `sets: {}`.
- Mutate a returned set or its `headings` and check the next request is unchanged.
- `GET /api/protocol/world-defaults/extra` and `POST` on the route.

---

## Task 2 - The two stored fields (no copying yet)

**Status:** built 2026-12-25 and handed to the operator as commit-ready. Adversarial review: no functional finding. One law fix after it: the two mappers read `row.world_default` and `row.world_default_heading` with no `?? null` (the step below that dictates `?? null` was this plan's error: the columns always exist and hold a string or null). Runs, all passing: the sixteen files listed under "Orchestrator runs". What later tasks should know: `WorldDefaults#requireSetKey` and `#requireHeadingKey` exist; `SqliteStore.Settings.WorldDefaultKey` is `'worldDefault'`; the store holds `#worldDefaults`; `tests/world-defaults.test.mjs` has `makeTempDir()` and a second `describe` for store tests; schema is at 28.

**Files**
- Modify:
  - `src/store/schema.sql:13-43` (`campaigns`), `glossary_entries` (starts near `:312`)
  - `src/store/SchemaUpgrades.mjs:23` (`Latest`), its `Settings`, steps (new step after version 27, `:1835`)
  - `src/store/WorldDefaults.mjs`
  - `src/store/SqliteStore.mjs`: `:216` (`GlossaryAllowedKeys`), `:260` (`WizardAllowedKeys`), `:376` (`WizardCampaignFields`), `:861` (`InsertCampaignSql`), `:896` (`UpdateCampaignSql`), `:1102-1115` (field), `:1601-1748` (`createCampaign`), `:1869-2075` (`updateCampaign`), `:7702` (`createGlossaryEntry`), `:7804` (`updateGlossaryEntry`), `:10300` (`#mapCampaign`), `:11776` (`#mapGlossaryEntries`)
  - `src/http/Router.mjs:290` (`CampaignCreateKeys`)
  - `public/api.mjs:583`, `:1598` (docblock types only)
- Test: `tests/world-defaults.test.mjs`, `tests/http.test.mjs`, and every suite that pins schema 27 (listed below)

**Interfaces**
- Consumes: `WorldDefaults` (Task 1). Glossary and patch routes need no change: they pass the body through `GlossaryAllowedKeys` (`Router.mjs:4777-4815`) and `updateCampaign`.
- Produces:
  - Columns `campaigns.world_default TEXT` and `glossary_entries.world_default_heading TEXT`, both nullable, no index, no CHECK.
  - `WorldDefaults#requireSetKey(value): string | null` and `#requireHeadingKey(value): string | null`: `null` passes; a non-string throws `TypeError`; a key not in the file throws `RangeError`. Messages in `WorldDefaults.Settings`.
  - Campaign as returned: `worldDefault: string | null`. Lore entry as returned: `worldDefaultHeading: string | null`.
  - `worldDefault` accepted by `createCampaign`, the wizard and the patch (stored only; `null` clears). `worldDefaultHeading` accepted by create and update of a lore entry and by wizard lore items (`null` clears).

**Steps**
- [ ] `schema.sql`: add `world_default TEXT,` after `relationships_restructured_at`, and `world_default_heading TEXT,` before `created_at` in `glossary_entries` (above the table `CHECK`).
- [ ] `SchemaUpgrades`: `Latest = 28`; settings for both column names and both `ALTER TABLE ... ADD COLUMN` statements; step `version: 28` that adds each column when the table exists and the column does not (`hasTable` / `hasColumn`, pattern at step 25, `:1793-1812`). No row is updated.
- [ ] `requireSetKey`, `requireHeadingKey` on `WorldDefaults`.
- [ ] `SqliteStore`: `#worldDefaults = new WorldDefaults();` beside `#ruleDefaults`. Do not pass it to `LibraryStore` yet (nothing there reads it until step 2).
- [ ] `createCampaign`: `const worldDefault = this.#worldDefaults.requireSetKey(dto.worldDefault ?? null);` before the transaction; extend `InsertCampaignSql` (column, placeholder) and the `run` arguments.
- [ ] `updateCampaign`: add `'worldDefault'` to `allowedKeys` (`:1877`) as a `Settings` value; keep `existing.worldDefault` unless `patch.worldDefault !== undefined`; extend `UpdateCampaignSql`. Copies nothing.
- [ ] `#mapCampaign`: `worldDefault: row.world_default ?? null` (as `worldStateMigratedAt`).
- [ ] Wizard: add `'worldDefault'` to `WizardAllowedKeys` and `WizardCampaignFields`.
- [ ] Lore: add `'worldDefaultHeading'` to `GlossaryAllowedKeys`; validate with `requireHeadingKey` in `createGlossaryEntry` (absent means `null`) and `updateGlossaryEntry` (absent keeps the stored value); extend the INSERT (`:7768`) and UPDATE (`:7896`); map `worldDefaultHeading: row.world_default_heading ?? null` in `#mapGlossaryEntries`. Any number of entries may hold the same key.
- [ ] `Router.mjs`: add `'worldDefault'` to `CampaignCreateKeys`.
- [ ] Update the pins of schema 27 to 28: `tests/relational-knowledge.test.mjs:64`, `solo-store.test.mjs:26`, `library-store.test.mjs:36`, `builder-drafts-store.test.mjs:24`, `stage5-hooks-lorebook-core.test.mjs:25`, `flashback-store.test.mjs:38`, `world-state-store.test.mjs:41`, `story-drive-stage4-core.test.mjs:26`, `scene-images-store.test.mjs:74`, `store.test.mjs:2043-2044` (add step 28), `:9351`, `:9474`, `:9927`, `:11212`, `:11549`, `:12999`, `:13309`, `:13650`, `:14094-14096` (newer version becomes 29, pattern `29 ... (28)`), `:14399` (title). In `relationship-tree-store.test.mjs` keep `SchemaV27` for the step lookup at `:864` and add a latest-version constant for the `user_version` assertion at `:796`.
- [ ] Search the tests for `deepEqual` on a whole campaign or lore entry and add the new field where the shape is literal.

**Tests** (`tests/world-defaults.test.mjs` unless named)
- [ ] `stores, patches and clears a campaign's world default without copying anything`
```js
assert.equal(store.createCampaign({ title: Suite.Title, worldDefault: 'fantasy' }).worldDefault, 'fantasy');
const campaign = store.createCampaign({ title: Suite.Title });
assert.equal(store.updateCampaign(campaign.id, { worldDefault: 'fantasy' }).worldDefault, 'fantasy');
assert.equal(store.listAllGlossaryEntries(campaign.id).length, 0);
assert.equal(store.updateCampaign(campaign.id, { title: Suite.Renamed }).worldDefault, 'fantasy');
assert.equal(store.updateCampaign(campaign.id, { worldDefault: null }).worldDefault, null);
assert.throws(() => store.updateCampaign(campaign.id, { worldDefault: 'western' }), RangeError);
assert.throws(() => store.createCampaign({ title: Suite.Title, worldDefault: 3 }), TypeError);
assert.equal(store.createCampaign({ title: Suite.Title }).worldDefault, null);
```
- [ ] `keeps the heading on a seed lore entry through create, update, list and get` - payload from `src/store/world-template-seeds.json`, entry `gmf-coinage-wages` (its `term`, `aliases`, `category`, `definition`, `alwaysActive`)
```js
const entry = store.createGlossaryEntry(campaign.id, { ...coinage, worldDefaultHeading: 'money' });
assert.equal(entry.worldDefaultHeading, 'money');
assert.equal(store.updateGlossaryEntry(campaign.id, entry.id, { definition: Suite.Edited }).worldDefaultHeading, 'money');
assert.equal(store.getGlossaryEntry(campaign.id, entry.id).worldDefaultHeading, 'money');
assert.equal(store.listGlossaryEntries(campaign.id).items[0].worldDefaultHeading, 'money');
assert.equal(store.updateGlossaryEntry(campaign.id, entry.id, { worldDefaultHeading: null }).worldDefaultHeading, null);
assert.throws(() => store.updateGlossaryEntry(campaign.id, entry.id, { worldDefaultHeading: '' }), RangeError);
assert.throws(() => store.createGlossaryEntry(campaign.id, { term: Suite.Other, definition: Suite.Edited, worldDefaultHeading: 'weather' }), RangeError);
```
- [ ] `upgrades a version 27 database and keeps its rows` - temp file: create with the store (one campaign, one lore entry), close, open raw with `DatabaseSync`, `ALTER TABLE ... DROP COLUMN` both columns and `PRAGMA user_version = 27`, reopen.
```js
assert.equal(userVersion, 28);
assert.equal(store.getCampaign(campaignId).worldDefault, null);
assert.equal(store.listAllGlossaryEntries(campaignId)[0].worldDefaultHeading, null);
assert.equal(store.listAllGlossaryEntries(campaignId)[0].term, Suite.Term);
```
- [ ] `tests/http.test.mjs`: `POST /api/campaigns, the wizard, the patch and the lore routes carry the world default fields` - wizard payload shaped as at `:8560`
```js
assert.equal(created.json.worldDefault, 'modern_day');
assert.equal(wizard.json.campaign.worldDefault, 'fantasy');
assert.equal(patched.json.worldDefault, 'science_fiction');
assert.equal(entryCreated.json.worldDefaultHeading, 'money');
assert.equal(entryPatched.json.worldDefaultHeading, 'order');
assert.equal(badSet.status, SoloHttp.Status.BadRequest);
assert.equal(badHeading.status, SoloHttp.Status.BadRequest);
```

**Orchestrator runs:** `tests/world-defaults.test.mjs`, then each suite edited above, then `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- Open a v27 database, and one old enough to pass through the glossary table rebuild steps: does `world_default_heading` exist afterwards?
- Count columns, placeholders and `run` arguments in both campaign statements.
- A patch of `{title}` only: does the set survive?
- Wizard lore item with `worldDefaultHeading` and `knownBy` (the two branches of the lore loop).

---

## Task 3 - Copy and reset

**Status of 3a (the copy when a campaign is made):** built 2026-12-25 and handed to the operator as commit-ready. Adversarial review: no functional finding; two leftovers removed afterwards. Runs, all passing: `world-defaults` 8, `http` 160, `store` 198, `solo-store` 16, `library-store` 14, `builder-ui` 20, `builder-drafts-http` 4, `zeta-plot-import` 24, `seed` 40, `book-pass` 19, `stage5-hooks-lorebook-engine` 7, `ui` 609, `solo-engine` 82. What 3b should know: `#copyWorldDefaultHeadings(campaignId, setKey, variants)` runs inside its caller's transaction, needs a non-null set, and returns `{ skippedWorldDefaultHeadings }` only; 3b adds the `copied` count to that return, because 3b's `copyWorldDefaults` is its first reader (returning it unread in 3a was an unused-symbol hit). Pass `requireVariants(setKey, undefined)` for "first version". `createCampaign(dto, { copyWorldDefaults })` exists; `SqliteStore.Settings.WorldDefaultVariantsKey` is `'worldDefaultVariants'`; `tests/world-defaults.test.mjs` has `seedCoinagePayload()` and `wizardPayload({ campaignType, title, glossary })`.

**Status of 3b:** built and accepted 2026-12-25 (adversarial review: no finding, no code-law hit); uncommitted, stacked on 3a at the operator's instruction to finish the remaining tasks without waiting for commits. Runs, all passing: `world-defaults` 10, `http` 161, `store` 198, `solo-store` 16, `library-store` 14, `builder-ui` 20, `book-pass` 19, `stage5-hooks-lorebook-engine` 7, `ui` 609. What the screen tasks should know: `POST /api/campaigns/:campaignId/world-defaults` (body `{}`) answers `{ copied, skippedWorldDefaultHeadings }`, 400 when the campaign has no set; `POST /api/campaigns/:campaignId/glossary/:entryId/reset-default` (body `{}` or `{ variantKey }`) answers the entry; client methods `copyWorldDefaults(campaignId, { signal })` and `resetWorldDefaultEntry(campaignId, entryId, { variantKey, signal })`. The glossary routes take no campaign lock and send no extra notice, and neither do these.

**Files**
- Modify: `src/store/WorldDefaults.mjs`; `src/store/SqliteStore.mjs` (`createCampaign`, `createCampaignFromWizard` `:8552`, lore loop `:8920-8931` and its return near `:9108`, `WizardAllowedKeys`, `#assertGlossaryTermUnique` `:11676`, two new public methods); `src/http/Router.mjs` (`CampaignCreateKeys`, two routes: one beside the glossary routes `:4743`, one beside `:4796-4830`); `public/api.mjs`
- Test: `tests/world-defaults.test.mjs`, `tests/http.test.mjs`

**Interfaces**
- Consumes: Tasks 1 and 2.
- Produces:
  - `WorldDefaults#requireVariants(setKey, variants): Readonly<Record<string, string>>` (heading key -> version key). `setKey === null` with a defined `variants`: `RangeError`. `variants` not a plain object, or holding a key that is not a heading with versions in that set: `TypeError`. A version key the heading lacks: `RangeError`. Undefined `variants`: empty frozen object.
  - `SqliteStore#createCampaign(dto, [{ copyWorldDefaults = true }])`: `dto.worldDefaultVariants` accepted. Unknown option key: `TypeError`. The returned campaign is the campaign as today, with no skipped list (correction 2).
  - Wizard result: always `skippedWorldDefaultHeadings: string[]` (heading labels).
  - `SqliteStore#copyWorldDefaults(campaignId): {copied: number, skippedWorldDefaultHeadings: string[]} | null` - `null` for an unknown campaign; `RangeError` when the campaign has no set. Versions: the first.
  - `SqliteStore#resetWorldDefaultEntry(campaignId, entryId, [{ variantKey = null }]): entry | null`.
  - `POST /api/campaigns/:campaignId/world-defaults` body `{}` -> `200 {copied, skippedWorldDefaultHeadings}`.
  - `POST /api/campaigns/:campaignId/glossary/:entryId/reset-default` body `{}` or `{variantKey}` -> `200` entry, `404`, `400`.
  - `WorldsApi#copyWorldDefaults(campaignId, { signal = null } = {})`, `WorldsApi#resetWorldDefaultEntry(campaignId, entryId, { variantKey = null, signal = null } = {})` (sends `{}` when `variantKey` is `null`).

**Steps**
- [ ] `requireVariants` on `WorldDefaults`.
- [ ] Extract `#glossaryTermExists(campaignId, term, excludeEntryId): boolean` from `#assertGlossaryTermUnique` (same folded comparison); the assert calls it. The copy calls it too, so a clash is a check, never a caught error.
- [ ] Private `#copyWorldDefaultHeadings(campaignId, setKey, variants): {copied, skippedWorldDefaultHeadings}` (three callers; runs inside the caller's transaction). For each heading of the set, in file order: skip silently when any entry of the campaign already has `world_default_heading` equal to its key (read once with `SELECT DISTINCT`); skip and record `heading.label` when `#glossaryTermExists(campaignId, entryTerm(heading), null)`; otherwise `createGlossaryEntry` with `{ term, definition: heading.textFor(variants[heading.key] ?? null), category: LoreCategory.Lore, alwaysActive: true, worldDefaultHeading: heading.key }`.
- [ ] `createCampaign`: validate variants before the transaction; inside it, after `insertStyles`, run the copy when `copyWorldDefaults` and `worldDefault !== null`.
- [ ] Wizard: add `'worldDefaultVariants'` to `WizardAllowedKeys` (not to `WizardCampaignFields`); validate `requireSetKey` and `requireVariants` with the other payload checks; call `createCampaign(campaignDto, { copyWorldDefaults: false })`; run the copy AFTER the lore loop (`:8920-8931`); add `skippedWorldDefaultHeadings` to the returned object (empty with no set) and to the method's `@return`. `glossaryCount` stays the payload's lore count.
- [ ] `copyWorldDefaults`: transaction; read the campaign's set; run the helper with an empty variants object. It never overwrites.
- [ ] `resetWorldDefaultEntry`: options as above (`TypeError` on unknown key). `null` when the entry is not in the campaign. `RangeError`, each with its own `Settings` message: the entry stands for no heading; the campaign's set is none or lacks the heading; the heading has versions and `variantKey` is `null`. `textFor` refuses a wrong or unneeded key. Write the text with `updateGlossaryEntry(campaignId, entryId, { definition })` so nothing else changes.
- [ ] `Router.mjs`: add `'worldDefaultVariants'` to `CampaignCreateKeys`. Add both routes in the existing shape (`#requireCampaign`, `Security.readJsonBody`, `#assertAllowedKeys` with frozen key lists - none for copy, `['variantKey']` for reset - `#requireFound` for the reset, `#sendMethodNotAllowed`). New segment names and labels go in `#Solo`. The store's `TypeError`/`RangeError` already map to 400. CSRF is global for mutations; confirm the two new routes are under it.
- [ ] `public/api.mjs`: the two methods, following `createGlossaryEntry` (`:1598`) and `#glossaryPath`; segment names in frozen statics.

**Tests**
- [ ] `copies every heading at plain creation in the chosen version`
```js
const campaign = store.createCampaign({ title: Suite.Title, worldDefault: 'fantasy', worldDefaultVariants: { magic: 'without' } });
const entries = store.listAllGlossaryEntries(campaign.id);
assert.deepEqual(entries.map((entry) => entry.worldDefaultHeading),
  ['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes', 'magic']);
assert.ok(entries.every((entry) => entry.alwaysActive && entry.category === LoreCategory.Lore && entry.term.startsWith('World default: ')));
assert.equal(entries.at(-1).definition, 'There is none.');
assert.equal(Object.hasOwn(campaign, 'skippedWorldDefaultHeadings'), false);
assert.throws(() => store.createCampaign({ title: Suite.Title, worldDefault: 'modern_day', worldDefaultVariants: { magic: 'with' } }), TypeError);
assert.throws(() => store.createCampaign({ title: Suite.Title, worldDefaultVariants: {} }), RangeError);
assert.throws(() => store.createCampaign({ title: Suite.Title, worldDefault: 'fantasy', worldDefaultVariants: { magic: 'maybe' } }), RangeError);
assert.throws(() => store.createCampaign({ title: Suite.Title }, { copyDefaults: false }), TypeError);
```
- [ ] `a wizard campaign keeps its own heading entry and reports a name clash` - payload built by `BuilderDraftState.toWizardPayload` from a ready draft (as `tests/builder-ui.test.mjs:1215-1244`), then given `worldDefault: 'fantasy'` and `glossary`: seed `gmf-coinage-wages` with `worldDefaultHeading: 'money'`, and `{ term: 'world default: order', definition: Suite.OwnOrder }`
```js
assert.deepEqual(result.skippedWorldDefaultHeadings, ['Order']);
assert.equal(entries.filter((entry) => entry.worldDefaultHeading === 'money').length, 1);
assert.equal(entries.filter((entry) => entry.worldDefaultHeading === 'order').length, 0);
assert.equal(entries.length, 9);
assert.equal(result.glossaryCount, 2);
assert.ok(entries.find((entry) => entry.worldDefaultHeading === 'magic').definition.startsWith('Real, rare and a trade: '));
assert.equal(noSetResult.skippedWorldDefaultHeadings.length, 0);
```
- [ ] `copy brings back only a deleted heading and never overwrites`
```js
store.updateGlossaryEntry(campaign.id, money.id, { definition: Suite.Edited });
store.deleteGlossaryEntry(campaign.id, order.id);
store.updateCampaign(campaign.id, { title: Suite.Renamed, worldDefault: 'fantasy' });
assert.equal(store.listAllGlossaryEntries(campaign.id).length, 8);
assert.deepEqual(store.copyWorldDefaults(campaign.id), { copied: 1, skippedWorldDefaultHeadings: [] });
assert.equal(store.getGlossaryEntry(campaign.id, money.id).definition, Suite.Edited);
assert.deepEqual(store.copyWorldDefaults(campaign.id), { copied: 0, skippedWorldDefaultHeadings: [] });
assert.throws(() => store.copyWorldDefaults(noSet.id), RangeError);
assert.equal(store.copyWorldDefaults(Suite.MissingId), null);
```
- [ ] `reset replaces Content only and swaps Magic` - first edit term, aliases, secretNotes, definition of the magic entry
```js
const reset = store.resetWorldDefaultEntry(campaign.id, magic.id, { variantKey: 'without' });
assert.equal(reset.definition, 'There is none.');
assert.equal(reset.term, Suite.OwnTerm);
assert.equal(reset.secretNotes, Suite.OwnSecret);
assert.equal(reset.worldDefaultHeading, 'magic');
assert.throws(() => store.resetWorldDefaultEntry(campaign.id, magic.id), RangeError);
assert.throws(() => store.resetWorldDefaultEntry(campaign.id, money.id, { variantKey: 'with' }), RangeError);
assert.throws(() => store.resetWorldDefaultEntry(campaign.id, plain.id), RangeError);
assert.throws(() => store.resetWorldDefaultEntry(campaign.id, magic.id, { variant: 'with' }), TypeError);
assert.equal(store.resetWorldDefaultEntry(campaign.id, Suite.MissingId), null);
store.updateCampaign(campaign.id, { worldDefault: 'modern_day' });
assert.throws(() => store.resetWorldDefaultEntry(campaign.id, magic.id, { variantKey: 'with' }), RangeError);
```
- [ ] `tests/http.test.mjs`: `copy and reset routes` through `createSoloApiClient`: copy 200 with `copied` 8 on a campaign created with no set and then patched to `modern_day`; reset 200 with the default definition; unknown campaign 404; unknown entry 404; `{ extra: 1 }` 400; `GET` on both 405; without the CSRF header 403.

**Orchestrator runs:** `tests/world-defaults.test.mjs`, `tests/http.test.mjs`, `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/library-store.test.mjs`, `tests/builder-ui.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- A wizard payload that fails late (bad opening turn) with a set: no campaign and no entries remain.
- A wizard lore item literally named `World default: Money` carrying `worldDefaultHeading: 'money'`.
- `POST .../world-defaults` twice in a row, and with an entry of another campaign in the reset URL.
- A Solo and an Ensemble wizard campaign: both copy.
- Count `createCampaign` callers: does any now copy when it should not?

---

## Task 4 - Heading entries shown first

**Status:** built and accepted 2026-12-25 (adversarial review: no finding, no code-law hit); uncommitted. Runs, all passing: `world-defaults` 11, `solo-engine` 83, `stage5-hooks-lorebook-engine` 8, `engine` 539, `relational-knowledge` 6 and 1 skipped, `stage5-hooks-lorebook-core` 11, `book-pass` 19, `http` 161, `ui` 609. Two limits the review described: on a very small remaining budget the defaults are accepted before the campaign's own always-active entries; and the line names entries titled "World default" even when every heading entry is the campaign's own.

**Files**
- Modify: `src/engine/GlossaryMatcher.mjs:5-39` (Settings), `:167-303` (normalise), `:317` and `:357-365` (always-on loop)
- Test: `tests/world-defaults.test.mjs`, `tests/solo-engine.test.mjs`

**Interfaces**
- Consumes: `entry.worldDefaultHeading` from `listAllGlossaryEntries`. No call site changes: `TurnEngine.mjs:1095` and `:5600` load whole entries and pass them to the matcher (also via `Director.mjs:1208`, `:1453`). Confirm with a search for code that rebuilds entries in between.
- Produces: `GlossaryMatcher.Settings.WorldDefaultsLine = 'World defaults (the entries titled "World default"): the general normal of this kind of world. Where this campaign\'s other lore says something different, the other lore wins.'` (exact string) and `Settings.EntryHeadingTypeError`. The line names the default entries by their title because nothing marks where the group ends: the campaign's other always-on entries follow it in the same block. The words "World default" are the file's `entryNamePrefix` without its colon and space; a test below holds the two together.

**Steps**
- [ ] In normalising, `entry.worldDefaultHeading` may be absent, `null` or a string; anything else throws `TypeError`. Keep a boolean per entry.
- [ ] Always-on order: heading entries (position order) then the rest (position order). Before the first accepted heading entry, the line is accepted as its own block: the budget test for that entry includes the line, and if they do not fit together neither is added. With no accepted heading entry there is no line. The line adds no id to `alwaysIds`. On-mention entries that stand for a heading are unchanged: only always-on ones are grouped. All three selections share `#select`, so all get it.

**Tests**
- [ ] `tests/world-defaults.test.mjs`: `heading entries lead under their line for all three selections` - entries from a real store: create a campaign with no set; add seed `gmf-world-standard` (always on, `worldStandard`) and seed `gmf-adventurer-merchant-guilds` (on mention) so both sit at earlier positions; patch `worldDefault: 'fantasy'`; `copyWorldDefaults`; pass `listAllGlossaryEntries` to each selection with a `RequestBudget` with no context limit. `withoutHeadings` is the same selection over the entries without a heading.
```js
for (const selection of [director, narrator, character]) {
  assert.equal(selection.text.split(GlossaryMatcher.Settings.WorldDefaultsLine).length, 2);
  assert.ok(selection.text.indexOf(GlossaryMatcher.Settings.WorldDefaultsLine) < selection.text.indexOf('World default: World'));
  assert.ok(selection.text.indexOf('World default: Magic') < selection.text.indexOf(worldStandard.term));
}
assert.equal(withoutHeadings.text.includes(GlossaryMatcher.Settings.WorldDefaultsLine), false);
assert.ok(GlossaryMatcher.Settings.WorldDefaultsLine.includes(`"${Suite.EntryTitleWords}"`));
assert.ok(defaults.entryTerm(defaults.headingByKey('money')).startsWith(`${Suite.EntryTitleWords}: `));
assert.equal(tinyBudget.text, '');
assert.deepEqual(tinyBudget.alwaysIds, []);
assert.throws(() => GlossaryMatcher.selectForNarrator({ entries: [{ ...entry, worldDefaultHeading: 4 }], budget }), TypeError);
```
- [ ] `tests/solo-engine.test.mjs`: `the Director and Narrator are handed the world defaults in Solo and Ensemble` - `createSoloWorld` (`:607`) and `createEnsembleWorld` (`:671`), patch `worldDefault: 'modern_day'`, `copyWorldDefaults`; Solo runs `runTurn` then `regenerateLastTurn` with the scripted client (as `:5337`, `:6539`); Ensemble calls `Director.planTurn` as `runSoloClockDirector` (`:5313`) does.
```js
assert.ok(directorPrompt.includes(GlossaryMatcher.Settings.WorldDefaultsLine));
assert.ok(narratorPrompt.includes(GlossaryMatcher.Settings.WorldDefaultsLine));
assert.ok(regeneratedNarratorPrompt.includes(GlossaryMatcher.Settings.WorldDefaultsLine));
assert.ok(ensembleDirectorPrompt.includes(GlossaryMatcher.Settings.WorldDefaultsLine));
assert.ok(directorPrompt.indexOf('World default: Money') > directorPrompt.indexOf(GlossaryMatcher.Settings.WorldDefaultsLine));
```

**Orchestrator runs:** `tests/world-defaults.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`.

**Reviewer attack list**
- A budget that fits the line but not the first heading entry: a lone line must not appear, and on-mention matching still works.
- A heading entry with only `deepNotes` in a character selection without access (it is skipped): no lone line.
- A campaign with no heading entries: prompt text identical to before.
- A character brain turn and a beat regenerate in Ensemble.

---

## Task 5 - Lore tab: select, pill, reset

**Status:** built and accepted 2026-12-25 (adversarial review: no functional finding; one cleanup round after it); uncommitted. Runs, all passing: `ui` 614, `builder-ui` 20, `flashback-ui` 13, `beat-regenerate-ui` 4, `library-ui` 15, `http` 161. As built, where it differs from the text below: the sets are loaded in the tab's render when a form is open or a listed entry carries a heading; a failed load is tried again when Add or Edit is pressed; Reset closes the form through `InspectorDrawer.closeGlossaryEditForm` and refreshes the list; a reset error shows in the confirm modal; `WorldDefaultChoices` holds `headingOptions`, `headingLabel`, `setHeading`, `variantOptions`. Not seen in a browser: the version select beside Reset borrows the classes `field-control scene-participant-select`.

**Files**
- Create: `public/components/WorldDefaultChoices.mjs`
- Modify: `public/components/GlossaryTab.mjs` (`#Ids` `:90`, `#Callback` `:214`, `#Text` `:227`, `#emptyDraft` `:660`, `setCampaign` `:1340`, list card and Edit click `:2361-2475`, `#buildEntryPayload` `:2600`, `#populateEntryCardContent` `:2667`, `#buildEntryForm` `:2741`, `#validateDraft` `:2955`, the two `#buildEntryForm` calls); `public/components/InspectorDrawer.mjs:1732`; `public/app.mjs` (glossary callbacks near `:2257-2345`)
- Test: `tests/ui.test.mjs` (also add the new file to the `public/` manifest near `:1689` in alphabetical order, and to `staticAssets` near `:2985`)

**Interfaces**
- Consumes: `getWorldDefaultSets`, `resetWorldDefaultEntry` (`public/api.mjs`), `ConfirmModal#open`, `#refreshAfterGlossaryChange` (`app.mjs:3277`).
- Produces:
  - `WorldDefaultChoices.variantOptions(heading): Array<{value: string, label: string}>`.
  - `GlossaryTab#setCampaign(campaignId, { campaignTitle, inFlashback, [worldDefault = null] })`.
  - Callbacks `onLoadWorldDefaults(): Promise<{sets}>` and `onRequestResetWorldDefault(entry, variantKey, onReset)`, where `onReset(updatedEntry)` is called after the server succeeds.
  - Ids: `glossary-add-heading`, `glossary-edit-heading-<entryId>`, `glossary-reset-variant-<entryId>`, `glossary-reset-default-<entryId>`. Texts: `Stands for world default heading`, `None`, `Reset to default`.

**Steps**
- [ ] Sets: load once through `onLoadWorldDefaults` when a campaign is set and the callback is a function; cache them; re-render; a failure shows through the tab's existing error alert. Without the callback the tab renders as today. `InspectorDrawer`'s `Object.create(this.#callbacks)` (`:1369`) already carries new callbacks.
- [ ] `setCampaign` stores `worldDefault` BEFORE the same-campaign early return (`:1349`), so a saved set reaches the open tab. `InspectorDrawer` passes `campaign?.worldDefault ?? null`.
- [ ] Draft gains `worldDefaultHeading: ''`. Set it in the Edit click (`:2444-2458`). `#validateDraft` and `#buildEntryPayload` send `worldDefaultHeading: <string> | null` (`''` -> `null`), so an edit can clear it and a Save never drops it, even before the sets arrive.
- [ ] Form: after the category field, a select (via `#buildSelect` and `#buildField`): None, then every heading of every set, one per key (file labels). Rendered when the sets are loaded.
- [ ] Card: when `entry.worldDefaultHeading` is found in the sets, a `tag-pill` with the heading label in the head row (`:2683`).
- [ ] Edit form only: when the STORED `entry.worldDefaultHeading` is a heading of the campaign's set, the actions row holds, left of Cancel, a `Reset to default` button (secondary; Save stays rightmost), and for a heading with versions a version select (first selected). The click calls `onRequestResetWorldDefault(entry, variantKey | null, onReset)`; it is disabled while the form is saving. `onReset` sets only `editDraft.definition` to the returned definition and re-renders, keeping other unsaved edits, and only if the same campaign and entry are still open. `#buildEntryForm` takes these as one optional `reset` object (the add form passes none).
- [ ] `app.mjs`: `onLoadWorldDefaults` -> `this.#api.getWorldDefaultSets()`; `onRequestResetWorldDefault` follows `onRequestDeleteGlossaryEntry` (`:2327-2345`): title `Reset to default?`, message `Replace the Content of "<term>" with the world default line?`, `confirmLabel: 'Reset'`, `busyLabel: 'Resetting...'`; `onConfirm` calls the API, then `onReset(updated)`, then `#refreshAfterGlossaryChange`. Text in frozen constants.
- [ ] Update the literal payload assertions in `tests/ui.test.mjs` (for example `:28040-28050`) with `worldDefaultHeading: null`.

**Tests** (`tests/ui.test.mjs`, `createFakeDomEnvironment` as `:18607`; a frozen suite; sets taken from `new WorldDefaults().list()` through `JSON.parse(JSON.stringify(...))`, the real payload shape)
- [ ] `Lore tab shows the pill, keeps the heading on Save and clears it with None`
```js
assert.ok(cardElement.textContent.includes('Money'));
assert.equal(editSelect.value, 'money');
assert.equal(updates[0].patch.worldDefaultHeading, 'money');
assert.equal(updates[1].patch.worldDefaultHeading, null);
assert.equal(updatesWithoutSetsLoaded[0].patch.worldDefaultHeading, 'money');
assert.equal(addForm.querySelectorAll('option').filter((option) => option.value === 'world').length, 1);
```
- [ ] `Reset to default is offered only for a heading of the campaign's set and asks first`
```js
assert.equal(resetButtonWithNoSet, null);
assert.equal(resetButtonForMagicInModernDay, null);
assert.notEqual(resetButton, null);
assert.equal(versionSelect.value, 'with');
assert.deepEqual(resetCalls[0].variantKey, 'without');
assert.equal(definitionArea.value, 'There is none.');
assert.equal(termInput.value, suite.UnsavedTerm);
assert.equal(updates.length, 0);
```
- [ ] `WorldsApp reset confirms before calling the API` (app harness used by the glossary delete test): no `POST .../reset-default` before the confirm button; exactly one after, with body `{}` for Money.

**Orchestrator runs:** `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/http.test.mjs`. Then a browser check against a scratch database copy (AGENTS.md), phone width first.

**Reviewer attack list**
- Save the campaign window with a new set while the Lore tab is open: does Reset follow?
- Open Edit, change Content, press Reset, cancel the confirm: typed text survives.
- Switch campaign while a reset or the sets request is in flight.
- Entry whose heading key is not in the file: no crash, Save keeps it.
- Generated-lore preview "Add" and "Add all" still work.

---

## Task 6 - Campaign window

**Status:** built and accepted 2026-12-25 (adversarial review: no functional finding; one cleanup round after it). Committed in `c9a5df2` as it stood before that round; the round (`#createHintLine`, docblocks, clearing the result line when the select changes) is uncommitted. Runs: `ui` 618, `builder-ui` 20, `flashback-ui` 13, `beat-regenerate-ui` 4, `library-ui` 15, `http` 161 pass; `ui` failed once in an unrelated reply-tuning test and passed twice on re-run. As built: `WorldDefaultChoices.setOptions`, `variantHeadings`, `skippedNotice`; the copy result shows under the button and is cleared when the select changes; a plain create shows no notice.

**Files**
- Modify: `public/components/WorldDefaultChoices.mjs`; `public/components/CampaignModal.mjs` (`#Ids` `:171`, `#Text` `:248`, constructor `:393`, `open` `:438-610`, `#isBusy` `:647`, body after the style notes field, submit `:1483-1526`); `public/app.mjs` (modal construction `:786-840`, both `open` calls `:2642`, `:2663`)
- Test: `tests/ui.test.mjs`

**Interfaces**
- Consumes: `getWorldDefaultSets`, `copyWorldDefaults`, `createCampaign`'s `skippedWorldDefaultHeadings`, `WorldDefaultChoices.variantOptions`.
- Produces:
  - `WorldDefaultChoices.setOptions(sets)` (`{value: '', label: 'None'}` first), `.variantHeadings(sets, setKey): Array<object>` (empty for `''`), `.skippedNotice(labels): string` (empty for no labels; otherwise `Not copied, the name is already used: ` + labels joined with `, `). Public frozen `Settings`.
  - `new CampaignModal({ ..., [onCopyWorldDefaults = null] })`: `(campaignId) => Promise<{copied, skippedWorldDefaultHeadings}>`.
  - `open({ ..., [loadWorldDefaults = null] })`: `() => Promise<{sets}>`. Both reject a non-function non-null value with `TypeError`.
  - Ids `campaign-world-default-select`, `campaign-world-variant-<headingKey>`, `campaign-copy-defaults-btn`.

**Steps**
- [ ] Without `loadWorldDefaults` nothing new renders and the payload is unchanged. With it, load as `loadProtocol` does (`:572-609`): `Loading world defaults...` until done; `World defaults could not be loaded: ` + error on failure (the modal still saves).
- [ ] State: `values.worldDefault` (`campaign.worldDefault` or `''`), `values.worldDefaultVariants` `{}`. Field `World default` via `#createSelect`/`#createField`. Changing it empties the versions and re-renders keeping focus.
- [ ] New campaign: one version select per `variantHeadings` entry, labelled with the heading label.
- [ ] Payload: on create, `worldDefault` only when not `''`, `worldDefaultVariants` only when non-empty. On edit, `worldDefault` (`null` for None) only when it differs from the stored value; never versions.
- [ ] Existing campaign: button `Copy defaults into this campaign`, enabled only when the stored set is not none and the select equals it; otherwise the field hint `Save a world default first to copy it.`. While copying: `is-loading`, and the copy counts in `#isBusy`. Result shown under the button: `Copied headings: <copied>.` plus `skippedNotice` (separator a setting); an error shows in the existing danger alert style. The modal stays open. No confirmation (it never overwrites).
- [ ] `app.mjs`: pass `loadWorldDefaults` in both `open` calls; `onCopyWorldDefaults` calls the API, then `#refreshAfterGlossaryChange`, and returns the result. In `onSave` for a new campaign, after `selectCampaign`, show `skippedNotice(created.skippedWorldDefaultHeadings ?? [])` with `#setGlobalBanner` at warning level when non-empty.

**Tests** (`tests/ui.test.mjs`, `CampaignModal` as `:25095`)
- [ ] `new campaign window sends the set and its version, and nothing when None`
```js
assert.equal(setSelect.value, '');
assert.equal(Object.hasOwn(savedPayloads[0], 'worldDefault'), false);
assert.equal(savedPayloads[1].worldDefault, 'fantasy');
assert.deepEqual(savedPayloads[1].worldDefaultVariants, { magic: 'without' });
assert.equal(Object.hasOwn(savedPayloads[2], 'worldDefaultVariants'), false);
```
(the third: choose Fantasy, pick Without, switch to Modern day, save)
- [ ] `existing campaign stores the set on Save and copies only by the button`
```js
assert.equal(copyButtonWithNoStoredSet.disabled, true);
assert.equal(savedPayloads[0].worldDefault, 'modern_day');
assert.equal(copyCalls.length, 0);
assert.equal(Object.hasOwn(unchangedSavePayload, 'worldDefault'), false);
assert.equal(clearedPayload.worldDefault, null);
assert.equal(loadingButton.disabled, true);
assert.ok(modalRoot.textContent.includes('Not copied, the name is already used: Money, Order'));
assert.equal(modalWithoutLoader.querySelector('#campaign-world-default-select'), null);
```

**Orchestrator runs:** `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/http.test.mjs`. Browser check against a scratch database copy.

**Reviewer attack list**
- Select a different set without saving, then try to copy.
- Close the window, or open another campaign, while the copy is in flight.
- Sets request slower than the user's Save.
- Solo and Ensemble, create and edit; footer order on a phone width.

---

## Task 7 - Builder

**Status:** built and accepted 2026-12-25; uncommitted. Adversarial review: one Medium, fixed (a failed sets request was remembered for the whole page; now each opening of the Builder asks again, and a draft's stored set always shows as selected), and one repeated guard folded into `#isStaleWorldSetsAnswer`. Runs, all passing: `builder-ui` 24, `builder-drafts-store` 15, `builder-drafts-http` 4, `ui` 618, `http` 161, `library-ui` 15.

**This plan is complete (2026-12-25):** all eight tasks built, tested and reviewed. Not done: a browser check of the Lore tab, the campaign window and the Builder's scenario section; it is left to the operator's playtest.

**Files**
- Modify: `src/store/BuilderDraft.mjs:24-42`, `:68-84`; `public/components/BuilderDraftState.mjs:680-745`, `:830` (`normalizeDraft`, beside `:1017`), `:1040-1095` (`fromLegacyDraft` passes both keys), `:1892` (`toWizardPayload`); `public/components/BuilderScenarioSection.mjs` (`Settings` `:63` and texts, `close` `:223`, `render` `:246`, core card near `:299`); `public/app.mjs:764-779` (`onCampaignCreated`)
- Test: `tests/builder-ui.test.mjs`, `tests/builder-drafts-store.test.mjs`

**Interfaces**
- Consumes: `api.getWorldDefaultSets`, `WorldDefaultChoices` (Tasks 5 and 6), the wizard's `skippedWorldDefaultHeadings`.
- Produces: draft keys `worldDefault: string` (`''` none) and `worldDefaultVariants: Record<string, string>`; ids `builder-world-default`, `builder-world-variant-<headingKey>`.

**Steps**
- [ ] `BuilderDraft`: both keys in `AllowedDraftKeys`; `worldDefault` in `StringDraftKeys`; `worldDefaultVariants` in `PlainObjectDraftKeys`; both in `emptyDraft()`. A draft saved before this step (neither key) still loads.
- [ ] `BuilderDraftState`: both in `createEmptyDraft`; `normalizeDraft` keeps a string set and only string values of a plain-object map; `fromLegacyDraft` passes both through; `toWizardPayload` adds `worldDefault` only when non-empty, and `worldDefaultVariants` (a copy) only when the set is chosen and the map has keys.
- [ ] `BuilderScenarioSection`: after the core top grid, the same `World default` select and version select(s) via `#createSelect`/`#createField`; changing the set empties the versions, calls `#onDraftMutated` and `#onRerender(id)`. Load the sets once, following `BuilderWorldSection.#ensureProtocolDefaultsLoaded` (`:2320-2362`): function check on `api.getWorldDefaultSets`, abort on `close()`, generation check, `Loading world defaults...` while pending, failure through `#onAlert`. With no such api method, render nothing new.
- [ ] `app.mjs` `onCampaignCreated`: join `created.warnings` and `skippedNotice(created.skippedWorldDefaultHeadings)` into the ONE warning banner (a second `#setGlobalBanner` would replace the first).
- [ ] A template setting the draft's world default, and headings on draft lore entries, are step 2: not here.

**Tests**
- [ ] `tests/builder-ui.test.mjs`: `a draft's world default reaches the wizard and the campaign holds the headings` (as `:1215-1262`)
```js
readyDraft.worldDefault = 'fantasy';
readyDraft.worldDefaultVariants = { magic: 'without' };
const payload = BuilderDraftState.toWizardPayload(readyDraft, { draftId: savedDraft.id });
assert.equal(payload.worldDefault, 'fantasy');
assert.deepEqual(payload.worldDefaultVariants, { magic: 'without' });
const created = store.createCampaignFromWizard(payload);
assert.equal(created.campaign.worldDefault, 'fantasy');
assert.equal(store.listAllGlossaryEntries(created.campaign.id).find((entry) => entry.worldDefaultHeading === 'magic').definition, 'There is none.');
assert.equal(Object.hasOwn(BuilderDraftState.toWizardPayload(BuilderDraftState.createEmptyDraft()), 'worldDefault'), false);
assert.equal(BuilderDraftState.fromLegacyDraft({ worldDefault: 'fantasy' }).draft.worldDefault, 'fantasy');
assert.equal(BuilderDraftState.normalizeDraft({ worldDefault: 5 }).worldDefault, '');
```
- [ ] `tests/builder-ui.test.mjs`: `the scenario section shows the select, a version select for Fantasy, and clears versions on change` with a fake api returning the real sets:
```js
assert.equal(setSelect.value, '');
assert.equal(versionSelect.value, 'with');
assert.deepEqual(draft.worldDefaultVariants, {});
assert.equal(container.querySelector('#builder-world-variant-magic'), null);
assert.equal(containerWithoutApiMethod.querySelector('#builder-world-default'), null);
```
- [ ] `tests/builder-drafts-store.test.mjs`: `a draft keeps its world default and refuses wrong types`
```js
assert.equal(store.getBuilderDraft(saved.id).draft.worldDefault, 'fantasy');
assert.deepEqual(store.getBuilderDraft(saved.id).draft.worldDefaultVariants, { magic: 'without' });
assert.throws(() => BuilderDraft.validateInput({ draft: { worldDefault: 1 } }, { partial: true }), TypeError);
assert.throws(() => BuilderDraft.validateInput({ draft: { worldDefaultVariants: [] } }, { partial: true }), TypeError);
```

**Orchestrator runs:** `tests/builder-ui.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/ui.test.mjs`, `tests/http.test.mjs`. Browser check: autosave, reload the draft, launch.

**Reviewer attack list**
- A draft saved before this step, loaded and launched.
- Autosave then reload after choosing a set and version.
- Leave the Builder while the sets request is pending.
- A campaign with a clash and a model warning: both appear in the banner.
- A draft holding a set key that is not in the file: the launch is refused with a readable error.

---

## Self-review

| Design step 1 sentence | Task |
|---|---|
| 5.1 data file beside `roleplay-rules.json`, loader as `RuleDefaults`, held by the store | 1, 2 |
| 5.1 "handed to the library store the same way" | Not placed (see below) |
| 5.1 file holds the sets and the opening words; no stroke count yet | 1 |
| 5.1 set and heading parts; heading keys; Magic versions, first is the start | 1 |
| 5.1 keys are data checked against the file; unknown key in the file rejected | 1, 2 |
| 5.1 readonly DTOs, one per file; options from the sets route; second select wherever `variants` | 1, 5, 6, 7 |
| 5.2 `campaigns.world_default`, `glossary_entries.world_default_heading`, guarded steps, `schema.sql`, version +1, no row migrated | 2 |
| 5.2 a copied entry: always on, `lore`, line as Content, opening words + label | 3 |
| 5.3 `worldDefault` on wizard, plain create, patch; returned on the campaign | 2 |
| 5.3 `worldDefaultVariants` on wizard and plain create | 3 |
| 5.3 skipped headings on create, wizard, copy; shown as a notice | 3, 6, 7 |
| 5.3 `worldDefaultHeading` in and out | 2 |
| 5.3 sets route, copy route, reset route | 1, 3 |
| 6.1.1 select in Builder and new-campaign window, version select | 6, 7 |
| 6.1.2 store keeps the key | 2 |
| 6.1.3 copy after the campaign's own lore; `createCampaign` leaves it to the wizard | 3 |
| 6.1.4 chosen version else first | 3 |
| 6.1.5 name clash skips and reports; creation never fails | 3 |
| 6.1 importer and seeder pass no set | 2 (no change to them) |
| 6.2 window select and button; save stores only; button copies missing headings, never overwrites; changing sets changes nothing held | 2, 3, 6 |
| 6.3 heading select on the lore form, any heading; pill; reset replaces Content only, asks first, asks which version, only when the set has the heading | 3, 5 |
| 6.4 heading entries together, first, under one line | 4 |

**Not placed, or placed differently**
- 5.1 handing the loader to `LibraryStore`: nothing in step 1 reads it there; it moves to step 2.
- The patch rejects `worldDefaultVariants`: saving only stores the set, and versions are never stored (the design's 5.3 now says so).
- 6.4 "every reader of lore gets them this way" holds for readers that go through `GlossaryMatcher`. The Scribe, the book pass and the lore generator read entries directly and are unchanged.
- The one line has no closing mark, so the campaign's other always-on entries follow it in the same block. The orchestrator therefore reworded it to name the default entries by their title (Task 4), and the design's 6.4 was brought in line.

**Test literals.** The assertions in this plan show values inline so they can be read. In the test files every such value (keys, labels, texts, routes, verbs, status codes, ids) sits in the frozen suite object, per the Global constraints.
