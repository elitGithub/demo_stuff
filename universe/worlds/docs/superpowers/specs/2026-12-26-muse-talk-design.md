# Muse: talk it over (design)

Date: 2026-12-26. Draft 3 (updated after operator review of Draft 2: less strict co-writer `<say>` prompt, optional `<current_draft>` composer context, explicit `Dismiss` instead of accidental wipe on re-clicking `Talk it over`; section 11 records changes). Ledger row: `docs/RP-TUNING-LEDGER.md`, "Muse as a creative writer: an option to discuss the next beat".

## 1. Intent

The operator, while playtesting: "The muse is supposed to be a kind of "creative writer" so we need to expand it slightly - it should have an option to discuss - "your next beat is..."".

Confirmed flow (operator 2026-12-26): "I would have two options - either instant suggest or a "have a chat about this". The model would receive the last 10-20 messages (or up to scene start), and the user's question, or a generic "what's the better way to move this along"? This can evolve into a short conversation with a suggestion on the player's next beat or reply along with a short explanation why."

Where the talk lives (operator 2026-12-26): "Panel only. This is an immediate call and send, not a saved log."

## 2. What exists today (read in code 2026-12-26)

- `src/scribe/MuseService.mjs` has two actions, each one model call that takes no words from the player and keeps nothing between calls.
  - `suggestDevelopment` (`POST /api/campaigns/:id/memory/muse`, button `Suggest event`): the code picks one open hook or story thread; the model writes one narrator event of at most 40 words as an `@:` line. It is sent the secret premise. Refused inside a flashback.
  - `suggestPlayerReplies` (`POST /api/campaigns/:id/muse/replies`, button `Suggest my reply`): three candidate player messages of 1 to 4 sentences, from the player's card, the observable scene and the 16 most recent present-day turns, of which only the beats the player's character witnessed are sent. No secrets.
- Both buttons and their trays live in `public/components/ComposerBar.mjs`; the trays exclude each other and are cleared on Send, `Go on...`, a campaign switch and the start of a reply.
- Every stored turn carries `sceneNumber` (`turns.scene_number`, `NOT NULL`); a player turn is given the scene number of the reply that answers it (`userTurnUpdate.sceneNumber`).
- The routes put no length limit on the player's text beyond the request body limit (`Security.MaxBodyBytes`).
- The reply logs of the two playtest campaigns hold no Muse call.

## 3. Goals, non-goals, anti-goals

Goals:
- A third composer action, `Talk it over`, where the player asks the Muse about the scene out of character and gets concise co-writer advice (including a concrete next beat and why when moving the scene along) plus an optional draft message.
- One click with no typing (`Move this along`) sends the operator's generic question.
- The player can answer back; each call carries the talk so far and, when non-empty, what the player has started typing in the composer.
- The talk is panel state only.

Non-goals:
- No change to what `Suggest event` or `Suggest my reply` send or return.
- No narrator-event drafting in the talk; `Suggest event` keeps that job.
- No stored history, no table, no schema change.
- No steering box on the two existing buttons (the ledgered nit stays open).

Anti-goals:
- The talk, or any line of it, reaching the story turns, the Director, the Narrator, the cast writers, the Scribe or the book.
- The Muse in the talk being sent the secret premise, hidden facts, lore secret notes or cast thoughts.
- A draft being sent without the player pressing Send.

## 4. Inherited rulings

- `RP #18` Q4 (2026-12-11): a Muse draft is never sent without the player clicking Send; the player-side Muse knows only what the player knows.
- 2026-12-14 Fork 2: the Muse's controls live in the composer, not in the Inspector; user-facing copy does not say "Muse" in errors.
- `RP #18` section 3: the `muse` model slot, its sampling and its availability check (`slots: ['muse'], includeOverrides: false`); a dead Muse model never blocks turns.

## 5. Approaches

1. **Panel only (picked by the operator).** The browser holds the talk; each request carries the earlier exchanges; nothing is stored.
2. Stored per campaign in a new table; survives a reload. Not picked: "not a saved log".
3. The talk runs through the story's own turns as out-of-character turns. Dropped by the assistant: it would enter the story log and the book.

## 6. Design

### 6.1 Request and answer

`POST /api/campaigns/:id/muse/discuss`

Body keys (any other key is refused):
- `question`: string, optional. Missing or blank means the generic question.
- `exchanges`: array, optional, default empty. The talk so far, oldest first. Each item is a plain object with exactly `question` (string, may be blank), `say` (non-empty string), `draft` (string or `null`).
- `currentDraft`: string or `null`, optional, default `null`. What the player currently has in the composer message box, trimmed; omitted from the prompt when blank or `null`.
- `flashbackDraft`: as on `/muse/replies`.

Answer: `{ "say": string, "draft": string | null }`.

The route is a copy of `/muse/replies` in every guard: CSRF, the `Llm` rate bucket, `#requireCampaign`, the flashback guard (player's character not in the flashback gives `409`), the Muse model availability check, the non-exclusive campaign lock, the wait for bookkeeping on Ensemble, the abort controller. Wrong method gives `405`. A wrong type in the body gives `400`.

### 6.2 What the Muse is sent

The same player-side context `suggestPlayerReplies` builds, block for block: `<campaign>` without the secret premise, the flashback frame when there is one, `<player>`, the observable `<scene>`, and `<recent_messages>` holding only beats the player's character witnessed. After them, up to three new blocks in order:

- `<current_draft>`: present only when `currentDraft` is a non-blank string. Holds the trimmed text the player currently has in the composer box so the Muse can critique, sharpen, or build on it.
- `<talk>`: present only when `exchanges` is not empty. For each exchange, in order: `Player: <question>`, `Muse: <say>`, and `Muse draft: <draft>` when `draft` is a non-blank string after trim (each field trimmed). A blank question is written as the generic question.
- `<question>`: the player's question, or the generic question when blank.

The generic question, in the operator's words: `What's the better way to move this along?`

The messages window, from the operator's numbers:
- Present day: the turns of the current scene (the unbroken run of latest turns that share the latest turn's `sceneNumber`), never fewer than 10 stored turns and never more than 20. A scene 4 turns old takes the last 10 turns; a scene 26 turns old takes its last 20. The count is of stored turns: beats the player's character did not witness are then left out, and the budget fitting may drop the oldest, as for `suggestPlayerReplies`.
- Inside a flashback: the flashback's own turns, the last 20.
- With a flashback draft not yet started: no turns, as `suggestPlayerReplies` does.

A turn is one player message or one reply. Flashback turns are skipped in the present-day window, as today.

When the request does not fit the model's window, the oldest recent messages are dropped first (the existing fitting). The current draft, the talk and the question are never dropped; if they alone do not fit, the call fails with the existing budget error.

### 6.3 The Muse's instructions

System prompt, `MuseService.DiscussPrompt`:

```
You are the player's writing partner in an ongoing adult fiction roleplay. You talk with the player out of character about the scene and where to take it. You do not continue the scene yourself.
You receive <campaign>, optional <player> character details, the observable <scene>, <recent_messages> containing ONLY what the player character knows, an optional <current_draft> with what the player has started typing in the composer, an optional <talk> with what you and the player have said so far, and the player's <question>.
Answer <question> directly like a sharp co-writer across the table, grounded in what just happened in <recent_messages>. When the player asks how to move the scene along or what the next beat should be, suggest a concrete next beat and briefly say why it works. When the player asks an open question, compares angles, or asks about <current_draft>, answer that directly. Keep it concise and focused. When <talk> shows the player pushed back on an earlier idea, offer a different angle instead of repeating it.
When a concrete player message fits your advice, include one in <draft> FROM THE PLAYER'S PERSPECTIVE: match the player card voice and quirks (when provided) and the campaign tone, use "spoken dialogue" and *actions* naturally, and keep it concise (1 to 4 sentences). If the player asked a general question or no message fits yet, leave <draft> out.
NEVER invent hidden secrets the player does not know, NEVER write replies for other characters, and NEVER decide how other characters react.
Output strictly these tags with no text before or after them:
<say>Your concise response to the player</say>
<draft>Optional candidate player message</draft>
```

followed by `ContentGuidance.logicLines()`, as the two existing prompts are.

Answer parsing: the first non-empty `<say>` is the talk line; the first non-empty `<draft>` is the draft, else `null`. A reply with no usable `<say>` that is neither truncated nor empty gets one `FormatRepair` pass; if that also misses, the call fails with `Could not get an answer.`

Model, sampling, refusal routing and the output cap are those of `suggestPlayerReplies` (`RepliesMaxTokensCap`). Spend is logged under `SpendStage.Muse`. Reply-log actions: `muse_discuss` and `muse_discuss_repair`.

### 6.4 Service shape

`MuseService.discussNextBeat({campaignId, question, exchanges, currentDraft, flashbackDraft, signal})` returns `Readonly<{say: string, draft: string | null}>`.

`suggestPlayerReplies` and `discussNextBeat` share everything after their own option checks. That shared body moves, unchanged in order and effect, into one private method both call, parameterised at the points where they differ: system prompt, the blocks added after `<recent_messages>`, the turn limit, the scene floor (none for replies, 10 for the talk), the two reply-log actions, the repair lines and the parser. `suggestDevelopment` is not touched. The request `suggestPlayerReplies` sends must stay byte for byte what it sends today.

Option checks follow the file's rule: plain object, no symbol keys, unknown key gives `TypeError`. A wrong type for `question`, `exchanges`, `currentDraft` or any exchange field gives `TypeError`.

### 6.5 The panel

```
[Go on...] [Suggest my reply] [Suggest event] [Talk it over]

Talk it over                                        [Dismiss]
You   I want Dorn to admit he took the ledger.
Muse  Your next beat: lay the torn page on the table and say
      nothing. Why: he has dodged every direct question.
      +---------------------------------------------+
      | *Frost sets the page between them.* "..."   |
      |                                       [Use] |
      +---------------------------------------------+
[ Ask about the scene, or leave empty ] [Move this along] [Ask]
```

- `Talk it over` opens the panel (dropping both suggestion trays) and puts the cursor in the question box. It makes no call by itself. Clicking `Talk it over` while the panel is already open simply focuses the question box without clearing the talk.
- `Move this along` sends a blank question with the talk so far and the current composer text (if non-empty). `Ask` sends what is typed (also with the talk so far and current composer text) and is disabled while the box is empty. Enter in the box is `Ask`.
- While a call runs, the pressed button reads `Thinking...` and both buttons and the box are disabled.
- The answer is added under the talk, the box is emptied and keeps the cursor, and the talk scrolls to its end. A blank question is shown as `Move this along`.
- `Use` puts the draft in the message box and moves the cursor there. The panel stays open; the player still presses Send.
- `Dismiss` drops the talk and closes the panel.
- The talk is dropped wherever the reply tray is dropped today for a change of state: Send, `Go on...`, Encounter, the start of a reply, a campaign switch, opening or closing the flashback controls, entering or leaving a flashback, `clearDraft`, `destroy`. It is also dropped when a turn is deleted or edited, because its exchanges are sent back to the Muse and would speak of a story that has changed.
- One panel at a time: opening the talk drops both suggestion trays; asking for a reply or event suggestion drops the talk.
- `Talk it over` is disabled where `Suggest my reply` is: no campaign, a reply streaming, a flashback starting, a flashback the player's character is not in.
- A result that comes back after the campaign, the flashback state or the flashback draft changed is ignored, as the reply tray ignores it.
- Phone first: the buttons wrap; the talk scrolls inside the panel; no inline styles; colours and spacing from the stylesheet tokens.

## 7. Contract matrix

| Seam | Producer | Consumer | Persistence / migration | Templates / importers / UI | Verification |
| --- | --- | --- | --- | --- | --- |
| `POST /muse/discuss` body `question`, `exchanges`, `currentDraft`, `flashbackDraft` | `public/api.mjs` `museDiscuss`, fed by `ComposerBar` | `Router` then `MuseService.discussNextBeat` | none | `ComposerBar` panel | `tests/http.test.mjs`, `tests/muse.test.mjs`, `tests/ui.test.mjs` |
| Answer `{say, draft}` | `MuseService.discussNextBeat` | `ComposerBar` panel | none (panel state) | panel list, `Use` | `tests/muse.test.mjs`, `tests/ui.test.mjs` |
| Prompt tags `<current_draft>`, `<talk>`, `<question>`, `<say>`, `<draft>` | `MuseService` | the Muse model; `MuseService.parseDiscussion` | none | none | `tests/muse.test.mjs` |
| Reply-log actions `muse_discuss`, `muse_discuss_repair` | `MuseService` through `OpenRouterClient` | `ReplyLogAction.AllValues` and `label`, the reply-log reader | reply-log files only; no schema | none | `tests/muse.test.mjs`, `tests/reply-log.test.mjs` |
| `suggestPlayerReplies` request (must not change) | `MuseService` | the Muse model | none | `Suggest my reply` tray | the eleven existing `tests/muse.test.mjs` tests unchanged; a new test pinning its 16-turn window across a scene change; reviewer's byte comparison |
| Route guards: method, CSRF, the `Llm` rate bucket (`isLlmRoute`), Muse model availability | `Router` | the browser | none | alert in the composer | `tests/http.test.mjs` |
| Composer callback `onDiscuss` | `public/app.mjs` (campaign and load-sequence checks, `#refreshHealth`) | `ComposerBar` | none | panel | `tests/ui.test.mjs` |
| `turns.scene_number` as the window's input | `TurnEngine` at commit (`userTurnUpdate.sceneNumber`), `SqliteStore.commitTurnPair` | `MuseService` window rule | existing column, read only | none | `tests/muse.test.mjs` (scene change, flashback ended, last pair deleted) |
| Count of reply-log actions | `ReplyLogAction.AllValues` | `tests/reply-log.test.mjs` `ExpectedActionCount` | none | none | 45 becomes 47 |

No schema, settings, template, importer or export change.

## 8. Verification in play

Not proven until the operator uses it: whether the beat reads as advice about this scene and not as general writing tips; whether the draft sounds like the player's character; whether a pushback changes the beat. The reply log's `muse_discuss` entries are read after the first session.

## 9. The assistant's calls (for the operator to correct)

- The two existing buttons stay as they are.
- The window is the current scene, at least 10 and at most 20 turns.
- The Muse's answer is asked to be short, with no sentence count for the talk line; the draft keeps the existing 1 to 4 sentences.
- `Use` keeps the panel open.
- The talk has no cap on exchanges; it scrolls inside the panel and ends on Send.
- The call waits for the last reply's bookkeeping on Ensemble, as `Suggest my reply` does.
- Button label `Talk it over`; one-click label `Move this along`.
- A deleted or edited turn drops the talk (the reply tray is left as it is there).
- In a flashback the player's character is not in, the route answers with the existing message of `/muse/replies` ("... cannot suggest replies"); the panel's button is disabled there, so the player does not meet it.
- The browser check of the panel is the operator's first use of it; no agent starts a second copy of the app.

## 10. Left to the builder

Class names for the new panel rows, the private methods' names and parameter order, and the test fixture names.

## 11. What the review of Draft 1 settled (2026-12-26)

One fresh read-only reviewer (Sonnet) read Draft 1 as a builder and attacked the plan. It found three blocking items, all in the plan, and confirmed the design's main claims: `suggestPlayerReplies` can move into a shared method with its request, errors and order unchanged; every turn carries `sceneNumber` and the player's turn takes its reply's number; the end-run rule gives the current scene in present-day play and after a flashback; the talk and the question sit in the part of the prompt that is never dropped; a `TypeError` in the route reaches the browser as `400`; CSRF covers the new route without a change and `isLlmRoute` is the only list that needs it.

Changed in Draft 2: the wording of the replies window (section 2) and of "never fewer than 10" (section 6.2), which count stored turns before the witness filter; the talk is dropped on a deleted or edited turn (section 6.5); four rows added to the contract matrix (section 7); three calls added to section 9.

## 12. What changed in Draft 3 (operator ruling 2026-12-26)

Operator ruled to make the Muse less strict ("Yes. Let's make it less strict", Option A):
- Relaxed `<say>` in `MuseService.DiscussPrompt` from the fixed `Your next beat: ... Why: ...` template to concise, natural co-writer prose (suggesting a concrete beat + why when asked to move along, or directly answering open questions, angle comparisons, and draft feedback) with `<draft>` genuinely optional.
- Added optional `currentDraft` (`<current_draft>`) passed from the composer message box when non-empty, validated with `TypeError` and included in the non-droppable tail sections.
- Clicking `Talk it over` while the panel is already open now focuses the question box instead of wiping the conversation; `Dismiss` is the explicit close-and-clear action.

## 13. What the Gemini Carbon (High) review of Draft 3 settled (2026-12-26)

Mandatory adversarial `Gemini Carbon (High)` review verified the core architecture, epistemic isolation, `suggestPlayerReplies` byte-for-byte preservation, 10–20 scene window math across scene changes/flashbacks/rollbacks, and `<current_draft>` contract, and surfaced four Medium plan/test gaps (plus five Lows), all folded into the plan and spec:
- Unknown/symbol option-key `TypeError` validation on `ComposerBar`'s constructor.
- Runtime click-handler guards against synthetic clicks on disabled `Talk it over`, `Ask`, `Use`, and `Dismiss` buttons, plus `#updateControls()` syncing rendered `Use` button `disabled` state.
- Explicit HTTP tests for `isLlmRoute` (`Llm` rate bucket `429`), invalid/NPC-only `flashbackDraft` (`400`/`409`) on `POST /muse/discuss`, and the scripted entries needed for the post-dead-Muse `/turns` check.
- Trimmed `<talk>` formatting (omitting blank `draft`), `.trim().length > 0` preservation before `FormatRepair`, `activeCampaignId` guard on post-edit/delete clear, and zero single-caller private helpers in `ComposerBar`.

## 14. Post-playtest UI polish amendment (operator ruling 2026-12-26)

From the operator's first live session with `Talk it over` (screenshot + feedback 2026-12-26):
- Both the main composer textarea (`#composer-text-input`) and the Muse question input (`#composer-discuss-input`, upgraded from `<input>` to `<textarea>` with `Enter` = Ask and `Shift+Enter` = newline) use `AutoGrowTextarea` (CSS-grid `data-replicated-value`, zero inline styles) with capped auto-grow (`76px` to `clamp(180px, 32vh, 320px)` for the main input; `44px` to `clamp(120px, 22vh, 200px)` for the Muse input) and auto-shrink via `AutoGrowTextarea.sync(wrapper, textarea)` whenever cleared, sent, or filled programmatically (`Use`, `@` chip, `clearDraft`, `clearDiscussion`, successful Muse reply).
- `.composer-discuss-list` max-height raised from `260px` to `clamp(260px, 50vh, 540px)` so a full Muse reply and its draft card fit without clipping.
- `BeatTextFormatter` gains `tokenizeRich` / `renderRichInto` (keeping `Kind`, `tokenize`, and `renderInto` untouched) to render `**bold**` (`<strong>`) and `*italic*` (`<span class="beat-action">`) safely via DOM nodes (zero `innerHTML`) for Muse `<say>` replies and `<draft>` cards.
