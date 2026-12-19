# UI & Workspace Overhaul — Phase 2C, Stage 1: Campaigns Page & the Builder as the Campaign Editor

Date: 2026-12-20
Scope: `universe/worlds`
Status: Approved by the operator 2026-12-20. Plan written 2026-12-20 (`docs/superpowers/plans/2026-12-20-campaigns-page-builder-editing.md`), awaiting operator approval; section 12 lists what planning changed in this document's wording.

## 1. Intent

Operator, 2026-12-19: the top-bar `New` button and the New Campaign modal "need to go. They duplicate the builder screen." Edit Campaign "also needs to have a screen. I'd say it is just the build campaign, but filled." "I agree the duplicate must go. But we should stage it." "Duplicate is duplicate the campaign, not the play."

Why: every campaign setting exists in two or three forms today, the long Edit modal hides Delete at its very bottom, campaigns cannot be duplicated at all, and unfinished drafts hide behind a button inside the Builder. After this stage there is one place to see every campaign and draft, and one screen that creates and edits a campaign.

This is stage 1 of three. Stage 2 gives the character editor one home that the Builder, the Inspector and the Library call. Stage 3 does the same for world and lore. Each later stage gets its own design.

## 2. Rulings this design is built on

| # | Ruling | Source |
|---|---|---|
| 1 | The top-bar `New` button and the New Campaign modal go. The Builder is the only way to create a campaign. | Operator 2026-12-19 |
| 2 | Edit Campaign becomes a screen: the Builder, filled with the running campaign. | Operator 2026-12-19 |
| 3 | The duplicated editors go, in stages: campaign settings, then the character editor (its own home, a full screen, Back returns to the caller), then world and lore. | Operator 2026-12-19 |
| 4 | One Campaigns page, a full page like the Library, replaces the top-bar `Builder` button. One card per running campaign and one per unfinished draft, with search. A running campaign's card has Play, Edit, Duplicate, Delete. A draft's card has Continue, Duplicate, Delete. "New campaign" starts a fresh draft. Edit and Continue open the Builder. Delete asks first. The top bar keeps the campaign switcher. | Operator 2026-12-19 |
| 5 | Duplicate on a running campaign makes a new draft from its setup and carries none of the story. Copying a played story is not part of this work. | Operator 2026-12-19 |
| 6 | Built as "one screen, two sources": for a running campaign the server hands the Builder that campaign in the Builder's shape, nothing is stored until Save, Save applies everything changed together or not at all, and story hooks wait for Save like everything else. | Operator 2026-12-20 |
| 7 | Inherited: delete is not missing, it is hidden; a campaign management view surfaces delete, edit and duplicate. | Operator 2026-12-14 |
| 8 | Inherited: large modals go unless they do one small focused task (`ConfirmModal`, `AvatarEditorModal`). | Operator 2026-12-15 |
| 9 | Duplicate carries the cast's and the player's portraits ("Carry them."). | Operator 2026-12-20 |
| 10 | `public/components/CampaignModal.mjs` may be deleted once nothing calls it ("approved to delete, too"). The approval covers that file only. | Operator 2026-12-20 |

The stage 1 playback was accepted "for now" (operator 2026-12-20). The calls it carried are marked **(call)** below and can each be struck.

## 3. Goals, non-goals, anti-goals

**Goals**
- A Campaigns page that lists running campaigns and drafts and holds Play, Edit, Continue, Duplicate, Delete and New campaign.
- The Builder opens a running campaign filled and saves changes to it.
- Every setting the Edit modal can change today can still be changed after the modal is gone.
- Duplicate turns a running campaign's setup into a draft.
- `New`, `Edit` and the modal behind them are removed.

**Non-goals (this stage)**
- One character editor (stage 2) and one world and lore editor (stage 3).
- Editing the Book by hand, the play-screen nits, the toggle-placement sweep and the UI duplication sweep. Each is its own piece of Phase 2C.
- Moving models and sampling out of Inspector -> Settings.
- Fixing the phone top bar. Removing two buttons shortens it; the wrap at 390px is a separate fix.

**Anti-goals**
- A fourth editor for anything.
- A running campaign that changes without Save being pressed.
- A Save that applies part of what was changed.
- A setting the operator can edit today and cannot edit afterwards.

## 4. What exists today (read from the code)

- **Top bar** (`public/index.html`): campaign switcher (`#campaign-select`, pages of 25 with `#load-more-campaigns-btn`), `New`, `Builder`, `Library`, `Edit`.
- **`CampaignModal.mjs`** serves both `New` and `Edit` (`app.mjs:2406-2436`). Create calls `POST /api/campaigns`; edit calls `PATCH /api/campaigns/:id`. Story hooks inside it save the moment their own buttons are pressed, apart from Save. Delete closes the modal and opens a confirmation (`app.mjs:812-850`).
- **The Builder** (`BuilderView.mjs` and its section files) works on drafts only. Drafts auto-save 800 ms after an edit (`BuilderView.mjs:16`). Launch calls `createCampaignFromWizard`. The Builder has its own "Saved Drafts" panel (search, Load more, Resume, Duplicate, Delete) and "+ New Draft". Nothing in the Builder can update an existing campaign.
- **The campaign list** (`SqliteStore.listCampaigns`) returns whole campaign rows, newest change first, 25 per page with a cursor and a total. It has no search. The draft list returns title, type, active section, cast, lore and hook counts, and dates.
- **Nothing duplicates a campaign.** Drafts, world templates and character templates each have a duplicate; campaigns do not.
- **Inspector**: a running campaign's cast is edited in `CharacterModal`, its lore in `GlossaryTab`, its encounter settings (forced relation, pools, odds table, clock) in `EncountersTab`, and its models and sampling under Settings.

### 4.1 Edit modal against the Builder

| Setting | Edit modal | Builder (draft) | Gap |
|---|---|---|---|
| Title, premise, secret premise, style notes | yes | yes | Builder limits the title to 120 characters and forbids `<` `>`; the modal only requires it |
| Reply length, POV, tense, content ceiling, refusal policy | yes | yes | none |
| Prose sample | yes | yes | Builder forbids `<` `>`; the modal allows them |
| Visual style preset, aspect ratio, custom notes | yes | yes | none |
| Public and private encounter odds | yes, required | yes, may be blank | blank falls back to settings on launch |
| Scribe interval | yes; hidden for Solo, stored value kept | yes; forced to 0 for Solo | differs for Solo |
| Clock | checkbox `autoAdvanceClock` | number "Time roll odds (0 = manual)" | the same stored value: the checkbox writes the default odds or 0 (`SqliteStore.#resolveTimeRollOdds`). The Builder field already covers it |
| Forced encounter relation | yes | yes, in the encounter panel | none; the Inspector's Encounters tab edits it too |
| Scene-break Brain Rounds | yes (not Solo) | no | **missing in the Builder.** The wizard already accepts `brainAutoApply` |
| Player character | pick from the campaign's cast (edit only) | a Player step that creates a character | different jobs |
| Rules | on/off and rule text per rule, Reset to defaults (edit only) | Inherit / Force on / Force off, no text | **rule text missing in the Builder** and in the wizard payload |
| Scene styles | seven texts, Reset to defaults (edit only) | no | **missing in the Builder** and in the wizard payload |
| Story hooks | records with text, status (Unused / Active / Resolved) and consequence, saved at once | plain text lines, up to 50 | Builder hooks carry text only |
| Campaign type | locked on edit | select | stays locked on a running campaign |
| Model slots | no | eleven selects | a running campaign's models are edited in Inspector -> Settings |

## 5. Design

### 5.1 Top bar and views

- `New` and `Edit` are removed. `Builder` is replaced by `Campaigns`.
- The app gains a fourth full-page view, Campaigns, beside Play, Builder and Library. The Builder is no longer reached from the top bar; it is opened from the Campaigns page.
- The top-bar button reads `Campaigns` in Play and `Back to Play` on the Campaigns page and in the Builder, as the `Builder` button does today. The Builder's own second "Back to Play" button becomes "Back to Campaigns". **(call)**
- The switcher, `Load more` and the Inspector toggle stay usable in Play only, as today.

### 5.2 Campaigns page

```
Campaigns                               [Search...]   [+ New campaign]

Running campaigns (7)
+ Finally Unsealed ............ Ensemble +   + Echoes of Eldoria ......... Ensemble +
| Day 3, Noon, Wooded Ridge Road         |   | ...                                  |
| Changed 2026-12-19                     |   |                                      |
| [Play] [Edit] [Duplicate]     [Delete] |   | [Play] [Edit] [Duplicate]   [Delete] |
+----------------------------------------+   +--------------------------------------+
[Load more]

Drafts (1)
+ My Girlfriend is the most powerful hero .. Draft +
| Ensemble, 0 cast, 0 lore, 0 hooks                |
| [Continue] [Duplicate]                  [Delete] |
+--------------------------------------------------+
```

- Two sections on one page, running campaigns and drafts, each with its own count and its own "Load more". Neither list is rendered unbounded, and each count comes from its list's total. **(call: two sections instead of one mixed list, so each keeps its own paging.)**
- One search box filters both sections by title. The campaign list gains a title search that matches the way the draft list's search does today; the draft list has one. With a search active, each section's count is its number of matches. The top-bar switcher stays unfiltered.
- A campaign card shows the campaign emblem, title, type, the current scene line (day, time, location from the campaign's scene state) and the date of the last change. A draft card shows title, type and the cast, lore and hook counts the draft list already returns. **(call)** The campaign list does not return a turn count, so the card shows none.
- **Play** selects that campaign and switches to Play. **Edit** opens the Builder on it. **Continue** opens the Builder on the draft. **New campaign** opens the Builder on an empty draft.
- **Duplicate** on a draft works as today. On a running campaign it follows 5.6 and then opens the Builder on the new draft.
- **Delete** asks for confirmation, for campaigns and for drafts, with the dialogs used today. After the active campaign is deleted the app selects the first remaining one, or clears the play state when none remain, as it does today.
- The `Campaigns` button is disabled while a turn is running in this tab, as the `Builder` and `Library` buttons are today, so the page cannot be opened mid-turn. The campaign list does not say whether a campaign has a turn running in another tab; when the server refuses a request for that reason, the page shows the server's message.
- The page is one column on a phone and follows the Library page's card styling.

### 5.3 The Builder with a draft

Unchanged, except:
- The "Saved Drafts" panel and "+ New Draft" leave the Builder; the Campaigns page does both. **(call: otherwise drafts are listed in two places.)**
- The cadence card gains **Scene-break Brain Rounds** (Inherit global setting / Auto-apply at scene breaks / Queue proposals for review), hidden for Solo.
- Each rule keeps Inherit / Force on / Force off and gains an optional custom text.
- A **Scene styles** panel is added beside the rules: seven optional texts, empty meaning the default.

Launch sends these three additions with the rest, so a new campaign can start with them and a duplicated one keeps them.

### 5.4 The Builder with a running campaign

Opening: the server returns the campaign in the Builder's shape. The Builder shows the campaign title with a "Running campaign" marker and a **Cancel** and **Save** bar, Save rightmost. There is no auto-save and no "Saved" badge.

| Step | For a running campaign |
|---|---|
| 1. Scenario & Hooks | Editable: title, premises, style notes, visual style, prose controls and policy, story hooks, scribe interval (hidden for Solo, stored value untouched), time roll odds, public and private encounter odds (required, as in the modal), Scene-break Brain Rounds (hidden for Solo). Campaign type is shown locked. Model slots are replaced by a link to Inspector -> Settings. "Generate Scenario & Hooks" is hidden, because it overwrites the title, premise and hooks. **(call)** |
| 2. Player | The "Player character" pick from the campaign's cast, as in the modal. The player's card is shown read-only with a link to today's character sheet. |
| 3. Cast | The cast listed read-only, each with a link to today's character sheet. |
| 4. World & Encounters | Editable: rules (on/off and text per rule, "Reset rules to defaults", empty rule text refused with the modal's message) and scene styles (seven texts, "Reset scene styles to defaults"). Lore entries and encounter settings are listed read-only with a link to today's Inspector tab. World template actions are hidden. |
| 5. Opening & Launch | Hidden. |

- Steps 2 to 4 show-and-link because stage 1 must not add a fourth editor; they become editable in stages 2 and 3. **(call)**
- One working state serves both sources. The Builder's state object is extended so that, for a running campaign, it also holds what a draft has no place for: the hook records (id, text, status, consequence), each rule's on/off and text, the scene-style texts and the player character pick. A draft's hooks stay plain text. The Builder keeps the copy it loaded, and Save sends the difference. A running campaign never goes through the draft auto-save. **(call: one extended state, not a second state object beside it.)**
- Story hooks show text, status and consequence per hook, as the modal's hook list does. Adding, editing, resetting and deleting a hook changes the screen only, until Save.
- The read-only lists use the existing paged lists for cast and lore.

### 5.5 Saving a running campaign

- Save sends one request with only what was changed: campaign fields, changed rules, changed scene styles, hook additions, edits and deletions, and the player character.
- The server applies it in one transaction. If any part is refused, nothing is applied. Whether the request is today's campaign update extended with hook changes, or a new route that composes the existing store operations, is the plan's choice; the requirement is one request and one transaction.
- The Builder's field rules are checked before sending and mark their fields. A refusal from the server is shown as one message in the Builder's alert area, the way a failed launch is shown today. No new error format is introduced. **(call)**
- Save is refused while a turn of that campaign is running. Today's campaign update applies that check (`Router.#requireIdleCampaign`) only when the scene, the player character, the encounter settings or NPC presence are in the request (`Router.mjs:2100-2107`), so a title or rule change is accepted mid-turn today. The Builder's Save applies the same check to the whole request. This is wider than today. **(call)**
- The Builder's field rules apply to a running campaign as they do to a draft. A stored value that breaks one (for example a prose sample holding `<`) is marked like any other invalid field when Save is pressed. **(call)**
- After a successful Save the Builder stays open and confirms it. The app refreshes what it refreshes after a modal save today: the campaign in the list and switcher, the Inspector's copy of the campaign, its live hooks, and the pending brain refresh.
- Cancel, the top-bar button and "Back to Campaigns" leave the Builder. With unsaved edits they ask first, since leaving discards them.
- There is no check for the campaign having changed elsewhere between opening and Save, as there is none in the modal today. Sending only what changed keeps an untouched field from overwriting a newer value.

### 5.6 Duplicating a running campaign

The server builds a draft from the campaign and stores it; the Builder then opens it.

- **Carried:** title (marked as a copy the way draft duplication marks one), premises, style notes, prose controls and policy, visual style, scribe interval, time roll odds, encounter odds, Scene-break Brain Rounds, model slots, the full encounter settings, rules (on/off and custom text), scene styles, story hooks as text, the player and the cast with their cards, aliases, tiers and the card entries written by the operator, and the lore entries.
- **Not carried:** turns, the Book, findings, items, relationships and pacts, brain summaries and the card entries written by brain rounds (`card_entries.author = 'round'`), encounter NPCs, scene images, hook status and consequence, sampling values, and the opening. The draft's Opening step starts empty.
- The rule behind the two lists: a value is carried when the draft shape has a field for it. That covers the cast's cards, aliases, tiers and lorebook entries, the lore entries, the full encounter settings, the model slots and the three additions of 5.3. The draft shape is not extended for Duplicate beyond 5.3; whatever has no field in a draft is not carried. The plan lists every field as carried or not carried, for the operator to check at plan approval.
- **Portraits are carried (ruling 9).** A draft can only point at a Library portrait today, so Duplicate records, for the player and each cast member, which campaign character it came from. The Builder shows that character's portrait on the draft. At launch the portrait is copied into the new campaign inside the launch transaction, the way a Library portrait is copied today. The source character's current portrait is the one copied, also when that character first came from a Library card. If the source campaign or character no longer exists at launch, the new character starts without a portrait and the launch still succeeds. Duplicating such a draft keeps the record.

### 5.7 Removed

- The `New` and `Edit` buttons and their handlers.
- `CampaignModal.mjs` and its wiring in `app.mjs`. The file is deleted (ruling 10).
- The client's `createCampaign` call, whose only caller is the modal. The `POST /api/campaigns` route stays; removing it is not part of this stage.
- The Builder's "Saved Drafts" panel, "+ New Draft" and second "Back to Play".

### 5.8 Behaviour of the removed modal and where it lands

| Modal behaviour | After stage 1 |
|---|---|
| Title required | Builder title rule |
| Limits on prose sample, visual notes, forced relation | Builder limits (same values; prose sample also forbids `<` `>`) |
| Odds and scribe interval must be non-negative whole numbers | Builder rule; required for a running campaign |
| Solo hides scribe interval and Brain Rounds and leaves the stored interval alone | same in 5.4 |
| Rule text may not be empty ("Switch the rule off instead.") | rules panel |
| Reset rules / scene styles change the form only until Save | same |
| Rules and scene styles that failed to load are silently left out of Save | the panel shows the load error and Save leaves them untouched |
| Everything disabled while saving | same |
| Delete asks for confirmation | Campaigns card |
| Hook delete had no confirmation and applied at once | waits for Save; Cancel undoes it |
| New campaign defaults (odds, scribe interval) come from settings | the Builder already falls back to settings |
| "Open Builder" shortcut | not needed |

## 6. Contracts touched

| Contract | Producer | Consumer | Persistence / migration | Templates, importers, other UI | Verification |
|---|---|---|---|---|---|
| Draft shape gains Brain Rounds, rule text, scene styles | `BuilderDraftState` | Builder sections, draft store | Drafts are stored as JSON; a draft saved before this change loads with the new values at their defaults. No schema change expected | legacy browser-draft import and draft duplication keep working on old drafts | load an old draft, save it, launch it |
| Wizard payload gains rule text and scene styles, and now sends Brain Rounds | `BuilderDraftState.toWizardPayload` | wizard route, `SqliteStore.createCampaignFromWizard` | written to the tables the campaign update already writes rule text and scene styles to | `ZetaPlotImporter` and `scripts/import-zeta-plot.mjs` build wizard payloads and must keep working without the new keys; world templates keep carrying on/off toggles only | launch with and without the new values; run the importer suite |
| A draft character can name the campaign character it was duplicated from, and launch copies that portrait | Duplicate (server), `BuilderDraftState.toWizardPayload` | Builder character sections (show the portrait), wizard route, `SqliteStore.createCampaignFromWizard` (copy on launch) | stored inside the draft JSON; the copy writes `character_avatars` for the new character in the launch transaction. No schema change expected | Library portraits keep their own path (`sourceTemplateId`); importers send no such record | launch a duplicated draft and see the portraits; launch after the source campaign is deleted and see none, with the launch succeeding |
| Campaign update accepts hook changes | Builder (running campaign) | campaign update route and store | one transaction with the campaign fields, rules and scene styles | the Inspector's own hook editor keeps its immediate saves until stage 3 | a Save with one refused part changes nothing |
| New: campaign in the Builder's shape | server | Builder (Edit), Duplicate | read only | none | field-by-field against the campaign |
| New: duplicate a campaign into a draft | server | Campaigns page | new draft row | the draft opens and launches like any draft | 5.6 carried and not-carried lists |
| Campaign list gains title search | Campaigns page | campaign list route and store | none | the top-bar switcher keeps its unfiltered pages | search, paging and counts agree |

If planning finds that any of these needs a schema change, that comes back to the operator before the plan is written.

## 7. Approaches considered

- **A. One screen, two sources (chosen, operator 2026-12-20).** The Builder works on a draft as today, or on a running campaign handed over in the Builder's shape; Save applies all changes together. Smallest and most predictable. Unsaved edits are lost on reload, as with the modal.
- **B. Edit through a saved draft tied to the campaign.** Edits would survive a reload and travel between PCs, but the campaign keeps changing while that draft sits, so the draft goes stale and applying it needs rules for who wins. Rejected.
- **C. Move the modal's form onto a page.** Cheapest, and keeps a second copy of every field. Rejected by ruling 1.

## 8. Left to the plan

- The routes, method names and payload keys for the reader, the save, the duplicate and the search.
- How the Builder sections switch between draft and running-campaign behaviour.
- The field-by-field carried / not-carried table for Duplicate.
- Which existing tests move, and the tests that try to break Save (partial failure, mid-turn, Solo) and Duplicate (nothing of the story carried).

## 9. Questions put to the operator, and the answers

1. **Deleting `public/components/CampaignModal.mjs`.** Answered 2026-12-20: approved (ruling 10).
2. **Portraits on Duplicate.** Answered 2026-12-20: carry them (ruling 9, flow in 5.6).

No question is open.

## 10. Builder check (2026-12-20)

A reviewer read this document as the person who would plan the build and raised six questions. All six are settled above as calls: one extended working state (5.4); the mid-turn check applied to the whole Save, which corrects an earlier statement that today's guard already covered it (5.5); one request and one transaction with the route left to the plan (5.5); server refusals shown as one message (5.5); the carried rule for Duplicate (5.6); search matching and counts (5.2). The per-card "unavailable while a turn is running" rule was dropped because the campaign list carries no such flag (5.2). The two questions in section 9 were open before the check; the operator answered both on 2026-12-20.

## 11. How it is proven

- Tests on isolated databases for the reader, the save, the duplicate, the search and the extended wizard payload.
- In the real app, on a real campaign: change a title, a rule text, a scene style and a hook in one Save and see all four; force one to fail and see none applied; duplicate Finally Unsealed, check the draft holds its setup and none of its story, launch it and see the portraits on the new cast; create a campaign from a draft; delete a draft and a throwaway campaign from their cards.

## 12. Plan-time amendments (2026-12-20, for the operator to accept or strike with the plan)

Reading the code for the plan changed how five things are built. What the operator sees is as designed, except where noted.

1. **Who turns a campaign into the Builder's shape (5.4, 5.6, section 6).** The server returns the campaign's setup in its own terms and the Builder converts it. The draft's shape is defined in the browser (`BuilderDraftState`); a second copy of that shape on the server would have to be kept in step with it. Duplicate therefore reads the setup, builds the draft in the browser and stores it through the existing draft create, in two requests. If the second fails, nothing was created.
2. **Where the running-campaign state lives (5.4).** It is kept beside the draft and handed to the sections with it. This replaces the call "one extended state": the draft store refuses unknown draft keys, so the running state cannot ride inside a draft.
3. **Edit selects the campaign (5.2).** Edit on a card first makes that campaign the active one, as Play does, then opens the Builder. The links to today's editors act on the active campaign.
4. **The links (5.4).** "Open character sheet" leaves the Builder for Play and opens the sheet there; lore, encounter settings and models open the matching Inspector tab. With unsaved edits each asks first.
5. **Duplicate does not carry a card's hidden features or who knows them, nor a character's own model override (5.6).** The Builder's card form has no field for them, and the rule is that only what a draft can hold is carried. This is visible: a duplicated cast member arrives without hidden features. The plan lists every carried and not-carried value.
