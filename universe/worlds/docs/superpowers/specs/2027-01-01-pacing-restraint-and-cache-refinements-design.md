# Director Pacing Restraint, Cache Boundary Hardening & Telemetry (`RP #45`)

**Date:** 2027-01-01
**Ledger:** `RP #45` (`docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`), `GF-42` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`)
**Status:** Draft 2 — approved by operator 2027-01-01; **Task 1 Done** (`751b63a`), **Task 2 Commit-ready** (`docs/superpowers/plans/2027-01-01-pacing-restraint-and-cache-refinements.md`).

---

## 1. Problem & Measured Evidence

Code review and read-only SQLite audit of *Echoes of Eldoria* (`4782dac5`, Turns `#200`–`#228`, 2026-12-31) plus prior *Finally Unsealed* (`6cc6fbfa`, `GF-42`) measurements identified five remaining engine/cache issues after `RP #43` and `RP #44`:

1. **Ensemble `<pacing>` monoculture & blind speaker rotation (`GF-42`):**
   - [Director.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Director.mjs#L276) lists the five `<pacing>` modes neutrally with no default restraint and no signal showing how long each present cast member has been quiet.
   - *Echoes of Eldoria* picked `<pacing>group_banter</pacing>` on **15/15 consecutive turns** (`#200`–`#228`) across `combat`, `tension`, `emotional`, `investigation`, `banter`, and `travel`, firing 3–4 cast beats (~500–750 words) even on 83–104 char player turns (`#217`, `#219`). *Finally Unsealed* (`GF-42`, 129 turns) picked `group_banter` 74 times vs `focused_one` only 10 times while Sylphira still went silent up to 9 turns in a row.
   - [TurnEngine.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/TurnEngine.mjs#L4448-L4480) passes all in-scene cast into a single undifferentiated `castNames` / `stageCastNames` list for `Narrator`, coupling responding and non-responding cast together.
2. **Zone 1 prompt-cache busts in `Narrator` and `CharacterBrain`:**
   - [Narrator.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs#L391-L424) embeds `hasCastResponders`-dependent `ensembleRuleParagraphTarget` and `CastHandoffBoundaryRule` inside Zone 1 `<rules>`, busting Zone 1 whenever turns alternate between narrator-only and narrator+cast.
   - [CharacterBrain.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs#L492-L497) places `<active_encounters>` and `<remote_encounters>` inside Zone 1, so any NPC status/want update busts Zone 1 across turns.
3. **Missing OpenRouter `session_id` sticky routing:**
   - [OpenRouterClient.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/OpenRouterClient.mjs#L1884-L1922) omits `session_id`. Without `session_id`, OpenRouter only enables sticky provider routing *after* detecting a cache hit, causing initial turns on Gemini and DeepSeek to hop endpoints before warming.
4. **Invisible cache telemetry in `ReplyLogReader`:**
   - `OpenRouterClient` extracts and `ReplyLog` persists `usage.cachedTokens` and `usage.cacheWriteTokens`, but [ReplyLogReader.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/ReplyLogReader.mjs#L1641-L1654) and `listCampaigns()` / `formatCampaignList()` ignore both fields, forcing raw JSONL inspection to verify cache hits.
5. **Dead `proseSample` pass-through in `Narrator`:**
   - [Narrator.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs#L290-L295) still passes `proseSample: campaign.proseSample` to `ProseGuidance.resolve(...)` even though `prose.trimmedProseSample` is unused there (`ProseDials.resolveEffective` handles campaign and per-scene prose samples).

---

## 2. Locked Operator Rulings (2027-01-01)

**Inherited rulings (unchanged):**
- `RP #31` Fork 2: code-enforced `<pacing>` ceilings in `SceneRoster.Settings.PacingCaps` (`focused_one: 1`, `intimate_deep: 2`, `group_banter: 3`, `full_group: Infinity`, `narrator_only: 0`); player-addressed cast are never clipped.
- `RP #31` Fork 3 & `RP #43`: `ProseGuidance` owns reply length scaled by `speakerCount`; active `proseSample` stays in `[Stage note]`.
- `RP #23` & `GF-24`: Strict Narrator cast boundary stays enforced for all named cast in Ensemble under Option A1.
- `RP #44` Fork 3: Static-first prefix layout, `cache_control: { type: 'ephemeral' }`, and `ReplyLog` JSONL telemetry with no `spend_log` SQLite schema migration.

**Newly ruled (`RP #45`, 2027-01-01):**
- **Fork 1 — Option A1 (with A2-ready split):** Tighten `Director` `EnsemblePacingRule` to default to `focused_one` / `intimate_deep` on routine, tactical, or 1-on-1 turns and reserve `group_banter` for genuine multi-party exchanges; add compact `quiet` / `spoke last turn` speaker-recency tags to non-player cast lines in `<scene_roster>` (`GF-42`). Keep `SceneRoster` caps unchanged and keep Narrator strictly off all named cast, while splitting responding vs silent cast cleanly between `TurnEngine` and `Narrator` so enabling Option A2 (Narrator brief physical staging of silent cast) later is a localized switch.
- **Fork 2 — Option A (1 breakpoint):**
  - Move `hasCastResponders`-dependent paragraph ceiling and `CastHandoffBoundaryRule` to the top of Zone 2 in `Narrator.mjs`.
  - Move `<active_encounters>` and `<remote_encounters>` to the start of Zone 2 (ahead of per-character role anchor) in `CharacterBrain.mjs`, keeping a single explicit `cacheBreakpoint` after `<rules>` so cross-turn cache survives NPC updates while Gemini/DeepSeek implicit caching still catches shared within-turn encounters.
  - Leave `PedantService` `LEDGER` uncached (avoiding Anthropic write surcharges on shifting ledgers).
- **Fork 3 — Option A:** Send top-level `session_id: "${campaignId}:${stage}"` on OpenRouter `complete()` / `stream()` requests whenever `campaignId` is non-null (omitted when `campaignId` is `null`), with an optional validated `sessionId` override.
- **Fork 4 — Option A:** Display inline `cached=<N> (<P>%)` / `write=<M>` on per-call `tokensCell` in `ReplyLogReader` AND aggregate cache telemetry totals (plus a `Cache` summary column) in `listCampaigns()` / `formatCampaignList()`.
- **Upgrade 5 (folded in):** Remove the unused `proseSample: campaign.proseSample` argument from `ProseGuidance.resolve(...)` in `Narrator.mjs`.

**Non-goals:**
- No Solo pacing changes (Solo always runs `narrator_only`).
- No `spend_log` SQLite schema changes or DB migrations.
- No multi-breakpoint `cacheBreakpoints[]` array in `OpenRouterClient`.
- No Narrator staging of silent cast yet (Option A2 stays disabled; only the clean cast-list split is plumbed).

---

## 3. Detailed Architecture & Exact Changes

### Part A — Director Pacing Restraint, `<scene_roster>` Quiet-Streak & A2-Ready Cast Split (Fork 1)

#### A1. Quiet-Streak Computation & `<scene_roster>` Formatting (`src/engine/SceneRoster.mjs`, `src/engine/Director.mjs`)
1. Add static helper `SceneRoster.computeCastQuietTurns({ preRoster, recentTurns = [] })` (strict plain-object option validation via `Reflect.ownKeys` rejecting unknown string/symbol keys with `TypeError`; validate `preRoster instanceof SceneRoster` using `Errors.PreRosterInstance` and `Array.isArray(recentTurns)`):
   - Collect all prior `assistant` turns in `recentTurns` by traversing in reverse array order (from `recentTurns.length - 1` down to `0`, matching `HistoryWindow` / `listTurns()`), tolerating synthetic turn entries without `role` or `beats`: keep entries where `turn !== null && typeof turn === 'object' && turn.role === TurnRole.Assistant`.
   - If there are `0` prior assistant turns (e.g., Turn 1), return an empty `Map` (no noisy suffixes on Turn 1).
   - For each non-player Cast entry (`entry.kind === SceneRoster.Kind.Cast && !entry.isPlayer`) across `preRoster.presentEntries` and `preRoster.remoteEntries`:
     - Walk assistant turns newest-to-oldest with `quietCount = 0` and `spokeOnNewestTurn = false`:
       - Determine if `entry.id` spoke on `turn`: `Array.isArray(turn.beats) && turn.beats.some((beat) => beat !== null && typeof beat === 'object' && beat.speakerType === SpeakerType.Character && beat.characterId === entry.id)`.
       - If the character spoke on this turn:
         - If this is the newest assistant turn (`turnIndex === 0`), set `spokeOnNewestTurn = true`.
         - Stop walking.
       - Else check whether the character was present/remote on `turn`:
         - If `SceneRoster.#isPlainObject(turn.sceneStateAfter)` and (`Array.isArray(turn.sceneStateAfter.presentIds)` || `Array.isArray(turn.sceneStateAfter.remoteIds)`): if `entry.id` is in neither array, stop walking (do not count absent turns as quiet).
         - Else if `Array.isArray(turn.witnessIds)` && `turn.witnessIds.length > 0`: if `entry.id` is not in `turn.witnessIds`, stop walking.
         - Else (minimal synthetic turn fixture without presence metadata): treat as present.
       - Increment `quietCount += 1`.
     - **Record rule (fixes newly arrived / previously absent cast):**
       - If `spokeOnNewestTurn === true`: store `entry.id -> 0` (`(spoke last turn)`).
       - Else if `quietCount > 0`: store `entry.id -> quietCount` (`(quiet: N turn[s])`).
       - Else (`quietCount === 0` because the character was absent on the newest assistant turn and did not speak): **omit** `entry.id` from the returned `Map` so newly arrived cast get no misleading suffix.
   - Return the `Map<string, number>`.
2. Extend `SceneRoster.formatForDirector(options)` (`src/engine/SceneRoster.mjs:831`):
   - Validate allowed option keys (`['budget', 'usedTokens', 'isSolo', 'castQuietTurnsById']`) via `Reflect.ownKeys` rejecting unknown string/symbol keys with `TypeError`.
   - Add optional validated option `castQuietTurnsById = null`: must be `null` or a `Map` where every key is a non-empty string and every value is a non-negative safe integer (`TypeError` / `RangeError` otherwise).
   - When `!isSolo && entry.kind === SceneRoster.Kind.Cast && !entry.isPlayer && castQuietTurnsById !== null && castQuietTurnsById.has(entry.id)`:
     - `0` -> append ` (spoke last turn)`
     - `1` -> append ` (quiet: 1 turn)`
     - `N >= 2` -> append ` (quiet: ${N} turns)`
   - Example rendered lines:
     - `- [cast | key: seraphina] Seraphina Valecrest (spoke last turn)`
     - `- [cast | key: faye] Faye Summerspire (quiet: 3 turns)`
   - Keep `isSolo === true`, `entry.isPlayer === true`, and `castQuietTurnsById === null` output byte-identical to today.
3. Update `Director.#packSceneRosterBlocks` (`src/engine/Director.mjs:703`) to accept optional `castQuietTurnsById = null` and forward it to `preRoster.formatForDirector(...)`; compute `ensembleCastQuietTurns = SceneRoster.computeCastQuietTurns({ preRoster, recentTurns })` in Ensemble `Director.planTurn` and pass it into `#packSceneRosterBlocks` (Solo passes `null`).

#### A2. `Director.Settings.EnsemblePacingRule` Tightening (`src/engine/Director.mjs:276`)
Replace `EnsemblePacingRule` with restrained, positive guidance that leverages the `<scene_roster>` recency tags:
> `Pacing & responder routing: Match <pacing> to the actual scope of the beat rather than defaulting to group_banter. Default to focused_one (1 cast responder) for direct 1-on-1 exchanges, brief player moves, or single-character actions, and intimate_deep (1–2 cast responders) for close personal, emotional, or paired tactical beats; use group_banter (2–3 cast responders) only when multiple characters genuinely have distinct stakes or conflicting impulses in this beat, narrator_only (0 cast responders) for pure world/walk-on beats, and full_group only for whole-party shocks, reveals, or group-wide actions. Check each cast member's (spoke last turn) / (quiet: N turns) tag in <scene_roster> so you rotate who steps in instead of repeating the same speakers every turn while leaving quiet present characters forgotten. Player-addressed rule: Every present or remote cast member the player directly names or addresses MUST receive a <direction> tag.`

#### A3. A2-Ready Responding vs. Silent Cast Split (`src/engine/TurnEngine.mjs`, `src/engine/Narrator.mjs`)
1. In `TurnEngine.#prepareNarratorRunnerContext` (`src/engine/TurnEngine.mjs:4448-4480`) and its two callers (`#executePipeline` at line 7061 and `regenerateBeat` at line 1474):
   - Accept optional `responderCharacterIds = []` (default empty for Solo).
   - In `#executePipeline`: pass `finalRosterResult.responders.map((entry) => entry.characterId)`.
   - In `regenerateBeat`: pass `assistantTurn.beats.slice(firstCastIndex).filter((beat) => beat.speakerType === SpeakerType.Character && typeof beat.characterId === engineSettings.StringType && beat.characterId.trim().length > engineSettings.Zero).map((beat) => beat.characterId)`.
   - Partition `inSceneCastChars` by `responderCharacterIdSet` into responding vs. silent cast, deriving deduplicated `respondingStageCastNames` and `silentStageCastNames` (while keeping `ensembleCastNames` covering all in-scene cast + merged labels for `NarratorBeatSplitter` blocked-speaker enforcement).
   - Pass `stageCastNames: respondingStageCastNames` and `silentCastNames: silentStageCastNames` in **both** the Ensemble budget probe (`Narrator.buildMessages` at `:4562`) AND the returned `buildEnsemblePayload` object (`:4617`, spread into `Narrator.narrate` at `:4751`).
2. In `Narrator.buildMessages` and `Narrator.narrate` (`src/engine/Narrator.mjs:592, 643`):
   - Add optional validated `silentCastNames = settings.EmptyCastNames` (`Array<string>`, normalized/deduplicated via `#normalizeNameList`) and forward it from `Narrator.narrate` to `Narrator.buildMessages`.
   - Under Option A1, combine `blockedStageCastNames = Narrator.#normalizeNameList([...normalizedStageCastNames, ...normalizedSilentCastNames], settings.StageCastNamesTypeError, true)` for the `[Stage note]` `In-scene cast` handoff line so strict cast boundaries continue protecting **all** in-scene cast (zero `RP #23`/`GF-24` regression risk, zero unused parameter). Enabling Option A2 later only requires switching how `Narrator` formats `normalizedSilentCastNames` and adding a Director cue.

---

### Part B — Prompt-Cache Structural Boundaries & Dead-Argument Cleanup (Fork 2 + Upgrade 5)

#### B1. `Narrator.mjs` Zone 1 Invariance & Cleanup (`src/engine/Narrator.mjs`)
1. Remove the unused `proseSample: campaign.proseSample` key from `ProseGuidance.resolve(...)` (`Narrator.mjs:290-295`). (`ProseDials.resolveEffective` -> `SceneStyleProfile.validateMultilineText` continues validating `campaign.proseSample`.)
2. In Ensemble `Narrator.buildMessages`:
   - In Zone 1 `<rules>` Rule 5 (`Narrator.mjs:391`), remove BOTH the literal leading space and `${ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Part, ensembleRuleParagraphTarget)}` so the line ends cleanly with `...walk-on beats).${secondPersonHint}` (since `SecondPersonAgencySentence` at `Narrator.mjs:73` already starts with a space — avoids trailing space in ThirdPerson and double space in SecondPerson).
   - Remove `...(hasCastResponders ? [settings.CastHandoffBoundaryRule] : [])` from Zone 1 `<rules>` (`Narrator.mjs:424`).
   - Push the per-turn Ensemble turn-shape block as the **first** item of `zone2Sections` (immediately after `cacheBreakpoint`):
     - `[ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Part, ensembleRuleParagraphTarget), ...(hasCastResponders ? [settings.CastHandoffBoundaryRule] : [])].join(settings.LineSeparator)`.
   - Result: Ensemble `Narrator` Zone 1 is 100% byte-identical whether `hasCastResponders` is `true` or `false`, and Ensemble always emits `cacheBreakpoint: zone1Text.length` ahead of Zone 2.
   - Solo `Narrator` is unchanged (no `hasCastResponders` branch).

#### B2. `CharacterBrain.mjs` Cross-Turn Zone 1 Invariance (`src/engine/CharacterBrain.mjs`)
1. Move `<active_encounters>` and `<remote_encounters>` (`CharacterBrain.mjs:492-497`) out of `zone1Sections` to the **start of `zone2Sections`**, immediately *before* the per-character role anchor (`You are playing ${characterName}.` + paragraph ceiling).
2. Keep the single explicit `cacheBreakpoint: zone1Text.length` at the end of Zone 1 (`RoleFramingLine`, `<campaign>`, optional `flashbackFrameBlock`, `<campaign_rules>`, `<player_overrules>`, `<rules>`).
3. **Why this exact ordering matters:**
   - Explicit Zone 1 (`cache_control: { type: 'ephemeral' }`) stays byte-identical across turns even when encounter NPCs update/arrive/depart.
   - Within a turn, `<active_encounters>` and `<remote_encounters>` sit immediately after `cacheBreakpoint` and ahead of per-character `You are playing ${characterName}.`, so cast calls 2..N on Gemini and DeepSeek still get implicit prefix-cache hits across encounters as well.

#### B3. `PedantService.mjs`
- Keep `messages[0]` (`system`, `cacheable: true`) and `FormatRepair.run` (`systemCacheable: true`) unchanged; do **not** add an explicit `cache_control` breakpoint on `LEDGER` / `DOES NOT KNOW`.

---

### Part C — OpenRouter `session_id` Sticky Routing (Fork 3)

#### C1. `OpenRouterClient.mjs` (`src/openrouter/OpenRouterClient.mjs`)
1. Add constants to `OpenRouterClient.Settings` (reusing existing `ControlCharPattern` at `OpenRouterClient.mjs:56`, no duplicate regex):
   - `MaxSessionIdLength: 256`
   - `SessionIdSeparator: ':'`
   - `SessionIdTypeError: 'sessionId must be null or a string.'`
   - `SessionIdRangeError: 'sessionId must be a non-empty single-line string of at most 256 characters.'`
2. Accept optional `sessionId` (`string | null | undefined`) on `complete()`, `#completeInternal()`, `stream()`, and `#prepareRequest()` (updating `@param` JSDoc on all four methods):
   - Resolve `candidateSessionId`:
     - If `sessionId !== undefined`:
       - If `sessionId === null`: explicitly disable `session_id` (`resolvedSessionId = null`).
       - Else if `typeof sessionId !== clientSettings.StringType`: throw `TypeError(clientSettings.SessionIdTypeError)`.
       - Else `candidateSessionId = sessionId.trim()`.
     - Else (`sessionId === undefined`):
       - `candidateSessionId = normalizedCampaignId !== null ? `${normalizedCampaignId}${clientSettings.SessionIdSeparator}${stage}` : null`.
   - When `candidateSessionId !== null`, validate **both** explicit and auto-derived values through the same check:
     - If `candidateSessionId.length === 0 || candidateSessionId.length > clientSettings.MaxSessionIdLength || clientSettings.ControlCharPattern.test(candidateSessionId)`: throw `RangeError(clientSettings.SessionIdRangeError)`.
     - Set `payload.session_id = candidateSessionId`.
3. `complete()` and `stream()` internal retry paths already spread `{ ...requestOptions }`, preserving `sessionId` / `campaignId` / `stage` automatically.
4. `generateImage()` (`/api/v1/images`) is unchanged.

---

### Part D — `ReplyLogReader` Cache Telemetry (Fork 4)

#### D1. Per-Call `tokensCell` (`src/openrouter/ReplyLogReader.mjs:1619-1655`)
1. Add frozen constants to `ReplyLogReader.Settings`:
   - `CachedTokensPrefix: ' cached='`, `CacheWriteTokensPrefix: ' write='`, `CachePercentOpen: ' ('`, `CachePercentClose: '%)'`, `PercentMultiplier: 100`
   - `Columns.Cache: 'Cache'`
   - `CacheWriteSummaryPrefix: ' w='`
2. In `ReplyLogReader.#formatCallCells` (inside the `call.usage !== null && typeof call.usage === 'object'` block, placed immediately after `prompt/completion tok` and before `think=` / `via <provider>`):
   - Extract finite numeric `promptTokens`: `typeof call.usage.promptTokens === 'number' && Number.isFinite(call.usage.promptTokens) && call.usage.promptTokens > 0 ? call.usage.promptTokens : 0`.
   - If `typeof call.usage.cachedTokens === 'number' && Number.isFinite(call.usage.cachedTokens) && call.usage.cachedTokens >= 0`:
     - If `promptTokens > 0`: append ` cached=${cachedTokens} (${Math.round((cachedTokens / promptTokens) * 100)}%)`.
     - Else: append ` cached=${cachedTokens}`.
   - If `typeof call.usage.cacheWriteTokens === 'number' && Number.isFinite(call.usage.cacheWriteTokens) && call.usage.cacheWriteTokens >= 0`:
     - Append ` write=${cacheWriteTokens}`.
   - When both are `null` / absent (legacy logs), append nothing so legacy formatting stays byte-identical.

#### D2. Campaign Summary Totals (`src/openrouter/ReplyLogReader.mjs:570-625`, `1279-1375`)
1. In `#indexCampaigns`:
   - Track per campaign: `totalPromptTokens = 0`, `measuredPromptTokens = 0`, `totalCachedTokens = 0`, `totalCacheWriteTokens = 0`, `hasCacheTelemetry = false`.
   - On each `call` record with a plain-object `usage`:
     - Compute `validPrompt = typeof usage.promptTokens === 'number' && Number.isFinite(usage.promptTokens) && usage.promptTokens >= 0 ? usage.promptTokens : 0`; add to `totalPromptTokens`.
     - If `typeof usage.cachedTokens === 'number' && Number.isFinite(usage.cachedTokens) && usage.cachedTokens >= 0`:
       - Add `usage.cachedTokens` to `totalCachedTokens`, add `validPrompt` to `measuredPromptTokens`, and set `hasCacheTelemetry = true`.
     - If `typeof usage.cacheWriteTokens === 'number' && Number.isFinite(usage.cacheWriteTokens) && usage.cacheWriteTokens >= 0`:
       - Add `usage.cacheWriteTokens` to `totalCacheWriteTokens` and set `hasCacheTelemetry = true`.
   - Using `measuredPromptTokens` (prompt tokens on calls that reported `cachedTokens`) as the hit-rate denominator prevents legacy pre-`RP #44` calls in existing campaign JSONLs (such as *Echoes of Eldoria* `#1`–`#228`) from diluting new cache hit percentages.
   - Expose `totalPromptTokens`, `measuredPromptTokens`, `totalCachedTokens`, `totalCacheWriteTokens`, and `hasCacheTelemetry` on each frozen campaign object returned by `listCampaigns()`.
2. In `formatCampaignList`:
   - Add `Cache` column between `Cost` and `Size`, defensively guarding nullish/non-finite fields on hand-built campaign arrays:
     - If `campaign.hasCacheTelemetry !== true`: render `'-'`.
     - Else compute `safeCached`, `safeMeasured`, `safeWrite` (defaulting non-finite/negative to `0`):
       - Base text: `safeMeasured > 0 ? `${safeCached}/${safeMeasured} (${Math.round((safeCached / safeMeasured) * 100)}%)` : `${safeCached}``.
       - Append ` w=${safeWrite}` when `safeWrite > 0`.

---

## 4. Shared-Contract Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `<scene_roster>` quiet-streak & restrained `EnsemblePacingRule` | `SceneRoster.computeCastQuietTurns` + `SceneRoster.formatForDirector({ castQuietTurnsById })` + `Director.Settings.EnsemblePacingRule` | `Director.planTurn` (Ensemble only; Solo unchanged) | None | None | `tests/scene-roster.test.mjs` (spoke-last-turn, multi-turn quiet, absent-turn stop, newly-arrived cast omitted instead of mislabeled, non-cast NPC skipped, synthetic turns without `role`/`beats`, Turn 1 omission, Solo/player omission, strict option validation); `tests/engine.test.mjs` (Ensemble Director prompt includes restrained pacing rule and quiet tags) |
| A2-ready responding vs. silent cast split | `TurnEngine.#prepareNarratorRunnerContext` (`responderCharacterIds` from `#executePipeline` and `regenerateBeat` filtered to valid cast beats) | `Narrator.buildMessages` & `Narrator.narrate` (`silentCastNames` forwarded & folded into strict A1 blocked list) | None | None | `tests/engine.test.mjs` & `tests/beat-regenerate.test.mjs` (strict A1 cast boundary blocks both responding and silent cast; invalid `silentCastNames` throws `TypeError`) |
| `Narrator` & `CharacterBrain` Zone 1 cache stability + dead `proseSample` cleanup | `Narrator.buildMessages` (Zone 2 Ensemble ceiling + `CastHandoffBoundaryRule`, clean Rule 5 spacing, removed unused `proseSample` in `ProseGuidance.resolve`), `CharacterBrain.buildMessages` (encounters at top of Zone 2 before role anchor) | `OpenRouterClient.#prepareRequest` (`cacheBreakpoint: zone1Text.length`) | None | None | `tests/engine.test.mjs`: add Zone 1 invariance tests for `Narrator` (`hasCastResponders` flip) and `CharacterBrain` (mutating encounters + encounters ahead of role anchor); update 3 affected contract assertions (`NARRATOR_DIALOGUE_SUITE` `:20302/:20618`, `WAVE_4_PROSE_ENGINE_SUITE` `:25184`, `RP44_TASK3_CACHE_SUITE` `:39994–39995`) |
| OpenRouter `session_id` sticky routing | `OpenRouterClient.#prepareRequest` (`sessionId` override or auto `${campaignId}:${stage}`, shared `ControlCharPattern` + `<= 256` validation) | OpenRouter `/chat/completions` (`complete` + `stream`) | None | None | `tests/openrouter.test.mjs` (auto `session_id` when `campaignId` set, omitted when `null`, explicit override & `null` opt-out, validation errors for `>256` chars / control chars on both explicit `sessionId` and `campaignId` / non-string, preserved across retries, omitted on `generateImage`) |
| `ReplyLogReader` cache telemetry | `ReplyLogReader.#formatCallCells`, `#indexCampaigns`, `formatCampaignList` | CLI `scripts/read-replies.mjs` and callers of `ReplyLogReader` | None (reads existing `usage.cachedTokens` / `usage.cacheWriteTokens` from JSONL) | None | `tests/reply-log-reader.test.mjs` & `tests/reply-log.test.mjs` (per-call `cached=` / `write=` before `think=`/`via`, legacy null omission, mixed legacy + new campaign `measuredPromptTokens` hit-rate accuracy, hand-built raw array guards, plain + markdown `Cache` column) |

---

## 5. Failure Conditions

- Any Solo prompt (`Director` or `Narrator`) changes behavior or adds quiet-turn suffixes.
- Turn 1 (0 prior assistant turns) or a newly arrived cast member who was absent on the previous assistant turn gets labeled `(spoke last turn)` or `(quiet: 0 turns)`.
- An absent cast member who just arrived in the scene has prior absent turns counted as "quiet" turns, or a walk-on NPC receives a quiet-turn suffix.
- Under Option A1, a silent in-scene cast member is omitted from Narrator's `[Stage note]` `In-scene cast` boundary guard.
- Flipping `hasCastResponders` between `true` and `false` in Ensemble `Narrator` alters any byte before `cacheBreakpoint`, or Rule 5 emits a trailing/double space.
- Mutating `<active_encounters>` or `<remote_encounters>` alters any byte before `cacheBreakpoint` in `CharacterBrain`, OR places per-character `You are playing <Name>.` ahead of `<active_encounters>`.
- `OpenRouterClient` sends `session_id` when `campaignId` is `null` and `sessionId` is omitted, or accepts multiline/control-char/`>256`-char `session_id` (whether explicit or derived from `campaignId`) without throwing.
- `ReplyLogReader` prints `cached=null` or `NaN%` on legacy JSONL records, divides by zero when `promptTokens === 0`, or dilutes campaign cache hit % with legacy unmeasured calls.
