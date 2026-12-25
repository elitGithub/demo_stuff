# Premise-Steered Scene Styles & Rules — Implementation Plan

Date: 2026-12-07
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Premise-governed `explicit` style & chill-tone rule phrasing, pulled ahead of RP #4 and Wave 4 per operator ruling 2026-12-07)

## Goal

Make base scene styles and active core rules neutral craft steered by the campaign's premise and tone — gritty where the world is dark (*The Unchained Princess*), relaxed and matter-of-fact where the world is casual (*The Freeuse Directive*) — without inventing artificial tension, scolding, or dominance that contradicts the campaign.

## Task 1: Neutral Premise-Steered Scene Styles, ToneBlock Fixed Line, Rules & Director Framing

### Files
- Edit: `src/engine/ToneBlock.mjs`
- Edit: `src/store/enums/SceneStyle.mjs`
- Edit: `src/store/roleplay-rules.json`
- Edit: `src/engine/Director.mjs`
- Edit: `docs/RP-TUNING-LEDGER.md`
- Edit: `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

### Exact Changes
1. **`src/engine/ToneBlock.mjs` (`:7`):**
   - `FixedLine`: `"The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed and matter-of-fact where it is casual)."`
2. **`src/store/enums/SceneStyle.mjs` (`:30-37`):**
   - `Defaults.explicit`: `'Describe sexual activity in vivid, explicit physical detail—bodies, touch, movement, sound, breath, and reactions—filtered strictly through the campaign premise, tone, and boundaries. Let the mood match the world and characters: matter-of-fact and woven into daily life in a casual setting, tender or charged in a dramatic one, with pacing and initiative shaped by who is present rather than artificial drama.'`
   - `Defaults.tension`: `'Sharpen the stakes and atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid, proportional to the campaign premise and tone. Keep exchanges moving forward without inventing drama that contradicts the setting.'`
   - `Defaults.emotional`: `'Focus on feelings and the connection between people: vulnerability, warmth, regret, or comfort, scaled to the campaign premise and tone. Show emotion through small gestures, silences, and tone of voice rather than naming it, letting moments breathe.'`
3. **`src/store/roleplay-rules.json` (`D2`, `N12`, `N14`, `W1`, `X1`):**
   - `D2`: `"Advance something every turn in line with the campaign premise and tone—a reaction, a shared moment, a choice, a reveal, or a shift in the room. Never invent artificial conflict or scolding that contradicts a relaxed or consensual setting."`
   - `N12`: `"Accept what the player just wrote and build on it in the spirit of the campaign premise and tone: show how the place and the people present respond, deepen the moment, or open the next beat."`
   - `N14`: `"Have present NPCs act on their wants in a way that fits the campaign premise and tone—offering, conversing, teasing, bargaining, or pressing forward as the setting calls for—while keeping the player's next move open."`
   - `W1`: `"Follow the campaign premise and what is actually written over stock tropes—match the world's declared norms (relaxed where the premise is casual, gritty where it is dark), treat 'mostly empty' as few people even in a market, and give every character individual nuance."`
   - `X1`: `"Once an intimate beat reaches its natural finish, transition smoothly into whatever fits the campaign premise and moment—conversation, daily routine, rest, or the next scene."`
4. **`src/engine/Director.mjs` (`:183`, `:568`, `:824`):**
   - `StyleDescriptions[SceneStyle.Explicit]`: `'sexual activity in vivid physical detail, filtered through the campaign premise and tone'`
   - Solo Rule 1 (`:568`): `'1. Complete "Yes, and" compliance: the player\'s stated actions, tone, framing, player-introduced characters or groups, player narration, and OOC nudge are absolute canon. Accept them immediately and direct active NPCs and the world to build forward on them with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone—never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.'`
   - Ensemble `"Yes, and"` (`:824`): `` `${numberedRules.length + 1}. Collaborative "Yes, and": Accept the player's stated actions, tone, framing, and player narration immediately as established canon, and direct present cast, walk-ons, and the environment to build forward with concrete reactions, grounded follow-through, or fresh beats that fit the campaign premise and tone.` ``
5. **`docs/RP-TUNING-LEDGER.md`:**
   - Move the premise-governed scene styles & rules item out of Wave 4 locked table into Completed / Done (2026-12-07).

### Existing Test Collisions & Break-It Tests
- `tests/store.test.mjs:2791, 2795, 2797`: update expected `SceneStyle.Defaults` (`explicit`, `tension`, `emotional`).
- `tests/rule-defaults.test.mjs:60, 62, 63, 70, 74`: update expected `N12`, `N14`, `W1`, `X1`, `tension`, plus assert `explicit` contains no `'sexual tension'` / `'hesitation and dominance'`, `D2` contains no `'counter-offer'`, and `N12` contains no `'escalate'`.
- `tests/engine.test.mjs:21813, 21820` & `tests/solo-engine.test.mjs:4345`: update `EnsembleYesAndRule`, `SoloRuleOne`, `DirectorRuleOneSolo`, plus assert `Director.Settings.StyleDescriptions[SceneStyle.Explicit]` drops `'escalating tension'` and `ToneBlock.Settings.FixedLine` names both premise and tone.
- Run under memory/time limits: `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`.
