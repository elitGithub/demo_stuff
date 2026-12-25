# Story Continuity Ledger (*Finally Unsealed*)

Created: 2026-12-21
Scope: `universe/worlds`, campaign *Finally Unsealed* (`6cc6fbfa`)

Places where the story contradicts itself, its own lore, or the app's book, found by reading the whole story as it stood at `#343`; and "the story so far" as of that turn. Nothing here is ruled: which side of a contradiction stands is the operator's call. Model slips seen turn by turn stay in `docs/GAMEPLAY-FINDINGS-LEDGER.md`; where an entry here is the same matter, it names the `GF` id.

## How this was made (2026-12-21)

- **Snapshot.** A read-only export of `local/worlds.sqlite` (operator's approval for this run), taken at 12:25Z (14:25 local): 343 turns (167 player, 176 AI), 848 beats, 30 scenes, about 210,000 words, story day 1 to day 4. The book in the export is as of `#341`. The app was in use while it ran; `#345` was played at 12:43Z, so the story has moved on.
- **Three subagents.** One exported the transcript, the book, the world-state tables and the cards (Sonnet). One wrote "the story so far" from the transcript alone, with per-part notes (Sonnet). One read the whole transcript, the book, the world state and the cards, and reported 41 contradictions, each with the passages quoted, plus 45 leads it rejected and 20 loose ends (Opus).
- **Checked afterwards by the orchestrator.**
  - Every quoted passage in the 41 findings (209 fragments) was searched in the export: all found, none missing.
  - The story passages of every finding were read in context.
  - Every "the book still carries it" claim was compared with the book as the app itself printed it in the `#343` book-pass prompt (reply log on this PC, `finally-unsealed-6cc6fbfa.jsonl.1:138` as the files stand after the 14:43 local rotation of 2026-12-21), and with the world-state table rows in the export.
  - Result: 38 findings kept (one narrowed), 1 rejected, 2 not confirmed. See "Reported and not kept".
- **Limits.**
  - The export rebuilt the "live" book with a simplified replay of the book's operation log, and it over-counts: 834 live facts and 136 open threads in the export, against 433 fact lines (for the 19 subjects that prompt lists) and 107 open threads in the app's own `#343` prompt. A book claim is kept below only where the app's own prompt or a table row shows the record; where the prompt does not list the subject, the entry says "not confirmed live".
  - Card entries were read for the five main characters and spot-checked, not audited one by one (only those that carry a finding are cited). The raw model text behind 165 AI turns is not in the export, so book records whose citation the export could not resolve were not traced to their source text. Coin arithmetic beyond the cases listed was not recomputed (for example Taryn's "eighty sovereigns a season", Pike's valuation).
  - The checker searched the ended book records by keyword and did not read them end to end. It checked the 168 scene records only as a day-and-place summary, not line by line.
  - The fields marked "checker" below (why, later story, still live, confidence) are the checker's own words or a close cut of them. Its quotes were verified; its reasoning on the Low findings was read, not independently re-derived.
- **Working files.** The export (22 transcript parts, live and ended book, world state, cards, the export script and its SQL), the summarizer's 22 per-part notes, the checker's 22 tracker files and its full report (`inconsistencies.md`), and the orchestrator's check scripts are kept outside the repository, under `~/.claude/projects/-var-www-demo-stuff/sdd-snapshots/story-continuity-2026-12-21/` (80 files, 2.3 MB). Everything those files conclude is copied into this ledger; the per-part notes and trackers themselves are only there.
- **Turn numbers** are the database's (`turns.seq`). The reply log uses the same number for an AI turn, and its turn record holds the player's message of the turn before: the player's `#304` line sits in the log's `#305` record. `docs/GAMEPLAY-FINDINGS-LEDGER.md` cites a player line by the AI turn that answered it.

## Summary Table

Type: **A** story against story; **B** story against the campaign's lore; **C** book against story; **D** book against book; **E** the operator's own lines (player beats, cards, OOC rulings) disagree with each other. Severity is the checker's: **High** changes who holds, owes or knows something later scenes depend on, or a live book record is wrong; **Medium** a reader would notice; **Low** cosmetic or a one-turn slip.

| ID | Sev | Type | What conflicts | Turns | Carried by the book or world state now | Check |
|---|---|---|---|---|---|---|
| IC-01 | High | A | The roadside tinker Pell is a woman; Corvin's bribe-payer "Pell Ashgrove" is a "thin man"; cast and book treat them as one person | `#133`, `#136`, `#280` | Yes: subject `Pell (aka Old Pell, Pell Ashgrove)`, `R17`, `R18`, `T242`; the NPC row still says female | Confirmed. Known: `GF-13` |
| IC-02 | High | E | A second, "clean" Marillion Gorge writ appears in a player beat; the operator's OOC ruling says there is only one | `#281`, `#282`, `#283` | Yes: `I29` and `I31` both active, `T241` open | Confirmed. Known: `GF-14` |
| IC-03 | High | C | The Red Silt stamp was handed in at Pike's hall (OOC ruling and scene facts); the book still has it under Frost's vest | `#283` | Yes: `I30` active with Frost, `F1011` live | Confirmed. New; same defect as `GF-14` |
| IC-04 | Medium | A | Who owes whom the two ciders flips twice | `#303` to `#305`, `#338`, `#339`, `#341` | `P9` active (Frost owes); `T268` (she owes) open at `#343`, no longer listed at `#345` | Confirmed. Known: `GF-32` |
| IC-05 | Medium | A | Bellford is "a day and a half" and "thirty miles" from the camp, then reached the same morning | `#51`, `#85`, `#123`, `#129`, `#143` | Yes: `F316` | Confirmed |
| IC-06 | Medium | A | The father fell at the Red Silt Crossing eight years ago; Taryn puts the Crossing "half a decade" after a skim that began ten years seven months ago | `#97`, `#103`, `#156`, `#170`, `#172` | `F414` ("eight years") live; `F612` ("half a decade") not confirmed live; Lysandra's and Morwen's cards carry "half a decade" | Confirmed (story) |
| IC-07 | Medium | A | Morwen has kept the other three alive ten years; she has known Taryn three years | `#49`, `#97`, `#236`, `#319`, `#323` | Yes: `F926` | Likely |
| IC-08 | Medium | A | "First time in ten years I woke to somebody else's watch", though Frost kept her watch on night 1 | `#122`, `#123`, `#327` | Yes: `F1133` | Likely |
| IC-09 | Medium | A | The 300 replicated silver are split into purses, then lie whole on the wash-stand again | `#176`, `#208`, `#218` | No (items `I20` to `I22` follow the split) | Confirmed |
| IC-10 | Medium | E | The operator's Frost says the mana never thinned; the operator's premise says it did | `#243`, `#245`, premise | Yes: rules `F302` and `F934` both live, with `F912` | Confirmed; operator's call |
| IC-11 | Medium | A | Day 1 starts in the afternoon, then the rim fight and the trail are at noon | `#1`, `#13`, `#19` to `#47` | No | Confirmed |
| IC-12 | Medium | C | The brute gland pouch is still with Taryn in the world state after the pair was sold to Corve | `#119`, `#188` to `#192` | Yes: `I10` active with Taryn | Confirmed, with a note |
| IC-13 | Medium | C | Two threads and a pact the story already ended are still open | `#9`, `#79`, `#139`, `#274` | Yes: `T1`, `T229` open; `P6` active | Confirmed for the threads; Likely for `P6`. Narrowed |
| IC-14 | Medium | D | The book holds Frost's clerk disguise as real flesh-shaping and as an illusion at once | `#145`, `#146`, `#200` | Yes: `F545`, `F633`, `F555` | Confirmed |
| IC-15 | Medium | C | The book says 3,500 years "have passed since the War of Elune"; the player said he lived that long after it | `#64`, `#338` | Yes: `F346`, beside `F1177` | Confirmed |
| IC-17 | Low | C | Silt-crusher gland count: six or seven in the prose, four in the scene facts, three in the book | `#43` to `#50` | `F278`, `F297` not confirmed live | Confirmed (story) |
| IC-18 | Low | A | Sylphira's ribs are "Bruised. Not cracked.", then "cracked", then "No crack." | `#292`, `#317`, `#333` | Yes: `T266` ("ribs cracked") beside `F1143` ("no crack") | Confirmed |
| IC-19 | Low | C | The awakened thing lies "the direction we came from" (north); scene facts and a card say south | `#187`, `#189` to `#191` | Lysandra's card entry ("fourteen leagues south") | Likely |
| IC-20 | Low | D | The book has the awakened thing at eight leagues and at fourteen | `#184`, `#187` | Yes: `T151` and `F654` | Confirmed |
| IC-21 | Low | A | Morwen misquotes Nora's warning, and the book keeps both versions open | `#145`, `#158` | Yes: `T118` and `T131` | Confirmed |
| IC-22 | Low | E | The operator's three readings of the awakened thing's distance: fourteen, "still around 12", fourteen toward the east | `#187`, `#262`, `#328` | No record carries 12 | Likely |
| IC-23 | Low | E | War of Elune to the sealing: "three and a half thousand years" against "Four thousand years" | `#64`, `#338`, Frost's card | Yes: `F346`, `F1177` | Confirmed; may be rounding |
| IC-24 | Low | E | "Fa-Amoun" against "Fa-Anoum" | `#64`, `#237`, premise | Yes: `F345`, `T206` say "Fa-Amoun"; `T206` cites `#237`, which says "Fa-Anoum" | Confirmed |
| IC-25 | Low | B | Coins outside the glossary's four metals: sovereigns, groats, crowns | `#9`, `#154`, `#192`, `#194`, `#341` | Yes: `F416`, `F719`, `I24` | Confirmed. Known in part: `GF-35` |
| IC-27 | Low | A | Brute weight: the player's "two to three hundred pounds" against the Narrator's "eight-hundred-pound" | `#112`, `#113` | No | Confirmed |
| IC-28 | Low | A | Frost's outer ward: sixty feet (player) against sixty paces (Narrator) | `#94`, `#95`, `#105`, `#124` | No (`F494` says sixty-foot) | Confirmed |
| IC-29 | Low | A | Morwen puts the crossroads at four leagues, then five | `#61`, `#83` | No (`F339` says four) | Confirmed |
| IC-30 | Low | A | The copper satchel is "hundred-fold" and "twelve pounds", then holds "forty coppers" | `#135`, `#152` | No | Likely |
| IC-31 | Low | A | The Red Silt post shut two winters ago, then three | `#263`, `#269`, `#274`, `#278` | Sylphira's card ("three winters"); `F964` says two | Confirmed |
| IC-32 | Low | A | Taryn weighs the ridge-stalker at four hundred pounds, then "a hundred stone" | `#286`, `#294` | `F1061` ("hundred-stone") | Likely |
| IC-33 | Low | A | Taryn dates Frost's probe "two days back"; it was one day | `#187`, `#284` | No | Confirmed |
| IC-34 | Low | C | Scene facts pocket all five crossbows; the prose pockets four and Sylphira keeps one | `#28`, `#29` | No (closed scene) | Confirmed |
| IC-35 | Low | A | The wrapped buckler is at Frost's back and on the boards under Morwen's hand in one turn | `#341` | Yes: `I45` held by Frost | Confirmed. Known: `GF-34` |
| IC-36 | Low | A | The drainage chit is in Lysandra's satchel (player), then in Taryn's notebook | `#283`, `#341` | No (`I28` with Taryn) | Likely |
| IC-37 | Low | A | The attic has "three narrow rope-beds", then "a straw-ticked bed" | `#147`, `#208` | `F558` (three rope-beds) | Likely |
| IC-38 | Low | A | "The larger purse" goes to Morwen, who gets 100 of the 250 | `#176` | No | Confirmed |
| IC-39 | Low | A | Lysandra tells Pike "both beasts came off the Sunken Basin shelf"; neither was killed there | `#291`, `#298`, `#342`, `#343` | No | Unsure: may be a deliberate cover |
| IC-40 | Low | C | The book keeps the carter's hearsay toll as a rule; the sergeant charged two coppers a head | `#131`, `#137`, `#139` | Yes: `F511` | Confirmed |

Counts of the 38 kept: High 3, Medium 12, Low 23. By type: A 22, B 1, C 8, D 2, E 5.

## Detailed Log

### IC-01 — The roadside tinker Pell (a woman) is treated as Hale's buyer "Pell Ashgrove" (a man)
- **Story:** "A wiry woman in a scarred leather apron" (`#133`, Narrator, introducing the tinker Pell); "dear Miss Pell" (`#136`, player). Then "Pell Ashgrove — thin man, grey at the temples, wax-sealed satchel" (`#280`, Narrator relaying Corvin), and in the same turn Sylphira "Pell Ashgrove. The tinker. The one with the hand-cart and the grease-black thumbs" and "she was standing right there in the dust", Morwen "That's a tinker's name, Master Corvin, and I've paid one for road news".
- **Book:** the `#343` book-pass prompt lists one subject, "Pell (character; aka Old Pell, Pell Ashgrove)", and the open thread `T242` "Corvin walks out with the party through the side scullery and swears to Pell Ashgrove in his own voice". World state: `R17` and `R18` (Morwen and Sylphira to npc Pell); the walk-on NPC row `pell-tinker` reads "gender female | age middle-aged | role road tinker". `F1005` and `F1012` (the man's description under that subject) are in the export and not in the `#343` prompt, which does not list Pell's facts.
- **Later story follows:** the merged identity (scene facts from `#283`: "Corvin testified to Pell Ashgrove's bribe").
- **Same matter:** `GF-13` (in the fix set `RP #40`, item 5).

- **More from the export:** `F1005` "thin, grey at the temples" and `F1012` "... Corvin names him as Pell Ashgrove, a thin grey-templed man ..." sit under the same subject as the woman tinker's facts. `R17` and `R18` call the "grey-templed tinker" and the "hand-cart tinker" Hale's broker; Morwen's and Sylphira's card entries say the same.
- **Why they cannot both hold (checker):** the tinker the party met is a woman; the bribe-payer Corvin describes is a man; the story and the book treat them as one person with no disguise or explanation. Nobody in the story notices the mismatch.
- **Checker's confidence:** Certain.

### IC-02 — A second, "clean" Marillion Gorge writ, against the operator's ruling that there is only one
- **Story:** "I reach inside my wool vest and pull out the folded three-star Marillion Gorge writ—clean, unbroken, still bearing the Guildhall's ledger mark" (`#281`, player); "A second one. You've had a clean three-star sheet folded in your vest this whole time" (`#282`, Sylphira). Ruling: "Clarification for continuity: there is only ONE three-star Marillion Gorge writ—the weathered one Frost already slipped to Lysandra." (`#283`, OOC).
- **Book:** `I29` "altered Marillion Gorge writ" and `I31` "clean three-star Marillion Gorge writ", both active and held by Lysandra; `T241` open in the `#343` prompt ("Frost's plan: lay the clean three-star writ and the recovered stamp before Pike ..."). Sylphira's card carries it ("... second clean three-star Marillion Gorge writ folded in his vest the whole time"); the checker reports the same in Morwen's.
- **Later story follows:** one writ is cleared at Pike's counter ("Marillion Gorge, three-star, cleared", `#341`).
- **Same matter:** `GF-14` (fix set `RP #40`, item 4).

- **Why they cannot both hold (checker):** the player beat creates a second writ; the operator's OOC ruling one turn later says only the weathered one exists.
- **Still live (checker):** yes. `I29` and `I31` are both active; `T241` is open; the two card entries carry it.
- **Checker's confidence:** Certain.

### IC-03 — The Red Silt stamp is still under Frost's vest in the book after it was handed in at Pike's hall
- **Story:** "The group drops Corvin and the iron stamp off at Pike's hall via the scullery with zero complications." (`#283`, OOC); scene facts from `#283`: "Corvin and the Red Silt iron stamp were delivered smoothly via the Guildhall scullery".
- **Book:** `I30` "Red Silt toll stamp", active, held by Frost Stormcrown ("carried under Frost's vest"); `F1011` in the `#343` prompt: "location: wrapped in oilcloth in a cavity under a loose flag beneath the third crate in Corvin's cellar, now lifted and carried under Frost's vest (#282)". `T241` and `T229` (below) still speak of the stamp as not yet delivered.
- **Later story follows:** the stamp is not mentioned again.
- **Same defect as** `GF-14`: the same OOC ruling, a second thing it did not reach.

- **Why they cannot both hold (checker):** the operator ruled the stamp delivered to the Guildhall; the book still puts it on Frost.
- **Checker's confidence:** Certain.

### IC-04 — Who owes whom the two ciders flips twice
- **Story:** "that's *two* ciders, Frost — one for the snake, one for the jaw that nearly took my ears!" (`#303`, Sylphira: Frost owes her). "You owe me two ciders—and I'm collecting both." (`#304`, player); "Two ciders, and I'll pay both in a coin I haven't got yet — put it on my tab, it's got room." (`#305`, Sylphira); "Syph—don't think you're getting out of those two cold ciders when we get back." (`#338`, player). Then "Two ciders, cold, at the gate — I heard you say it in front of the whole basin, so it's sworn." (`#339`, Sylphira: Frost owes her); the gate vendor "took Frost's coin with a gap-toothed nod" and Sylphira says "Two ciders collected, that's a debt paid" (`#341`).
- **Book:** `P9` active: Frost promises Sylphira two ciders. `T268` "... when she owes him two ciders" was open in the `#343` prompt and is not listed in the `#345` one.
- **Same matter:** `GF-32`.

- **Why they cannot both hold (checker):** Sylphira accepted the debt as hers (`#305`, restated by the player at `#338`); then the debt is treated as Frost's and Frost pays it, with no event reversing it.
- **Later story follows (checker):** Frost pays (`#341`).
- **Checker's confidence:** Certain.

### IC-05 — Bellford is a day and a half from the camp, then reached the same morning
- **Story:** "a full day and a half of hard marching away" (`#51`, Narrator, from the cedar-hollow camp); "unreachable until another thirty miles of gravel and wagon ruts were ground down underfoot" (`#85`, Narrator); "we have thirty miles of gravel to swallow before dusk" (`#123`, Lysandra, day 2 dawn); earlier "You have twenty leagues of badlands between here and Bellford" (`#25`, Morwen). Then, the same morning: "Half a league ahead, the yellow sulfur haze of Bellford's smelting ditches and tannery kilns stained the horizon" (`#129`, Narrator), the ford and the outer ward (`#136` to `#141`), and at the inn "the breakfast rush had dwindled to a lone teamster" (`#143`).
- **Book:** `F316` "deeply rutted trade road twenty paces below the cedar hollow, a day and a half from Bellford". The glossary also gives the vault as 1.5 days out.
- **Note:** the player's "This goes on for a full hour." (`#128`) is the length of Taryn's questions on the road, not of the whole walk.

- **Why they cannot both hold (checker):** a day and a half, or thirty miles, of marching cannot be covered between dawn and the end of breakfast. The whole trip from the vault also runs well under the glossary's 1.5 days: the vault is left on day 1 in the afternoon and the inn is reached on day 2 in the morning.
- **Later story follows (checker):** the party is in Bellford on the morning of day 2.
- **Checker's confidence:** Certain.

### IC-06 — The Red Silt Crossing is eight years ago, then "half a decade" after a skim that began ten years seven months ago
- **Story:** "When my father fell at the Red Silt Crossing" with "Eight years of Aldermere magistrates sneering over polished cedar desks" (`#97`, Lysandra); "For eight years, time had been an executioner’s blade" (`#103`); "I have spent eight years smiling through Aldermere banquets" (`#156`). Against: "Ten years and seven months? ... That predates the Red Silt Crossing by half a decade." (`#172`, Taryn), and earlier "It starts fifty-eight months ago, right after your father secured the river ford" (`#170`, Taryn; the player corrects the span to ten years seven months at `#171`).
- **Why:** a Crossing eight years back is about two and a half years after the skim began, not five.
- **Book:** `F414` "spent eight years petitioning Aldermere's Ministry of Charters after the seizure" is in the `#343` prompt. `F612` ("... ten years and seven months back, half a decade before the Red Silt Crossing") is in the export and not in that prompt. The checker reports the same "half a decade" in Lysandra's and Morwen's card entries.

- **More passages (checker):** "I have not had that luxury since my father died" (`#103`, Lysandra). The `#170` line has the father alive fifty-eight months ago. Export: `F580` "spent eight years smiling through Aldermere banquets ..." keeps "eight years" beside `F612`.
- **Later story follows (checker):** the "half a decade" version is the one the book and the cards keep.
- **Checker's confidence:** Certain.

### IC-07 — Morwen has guarded the other three for ten years, but has known Taryn three
- **Story:** "It was the first time in three years she had seen Taryn cast without the sharp, flinching expectation of a slap" (`#49`, Morwen's beat); "For three years, Taryn had endured the sneers of capital mages" (`#49`, Lysandra's beat); "I hired three disgraced outcasts and chased an antique fairy tale" (`#97`, Lysandra). Against: "I have spent a decade keeping those three alive" (`#236`, Morwen); "Ten years I've kept those three breathing" (`#319`, Morwen); "Ten years of keeping the drop side herself" (`#323`, narration).
- **Book:** `F926` "has spent a decade keeping Lysandra, Taryn and Sylphira alive".
- **Likely, not certain:** the text never says when the crew formed. An operator ruling on that settles it.

- **Why they cannot both hold (checker):** a crew assembled after a fall eight years ago, with Taryn three years in it, cannot have been guarded by Morwen for a decade.
- **Later story follows (checker):** ten years ("First time in ten years", `#327`).
- **Checker's confidence:** Likely. Morwen could have known Lysandra before the fall, but not Taryn for ten years if Taryn's time with them is three.

### IC-08 — "First time in ten years I woke to somebody else's watch", though Frost kept her watch on the first night
- **Story:** "I do not wake Morwen to watch" and "Morwen shoots upright, clearly angry that I did not wake her" (`#122`, player); "You left me asleep" (`#123`, Morwen). Against: "First time in ten years I woke to somebody else's watch." (`#327`, Morwen).
- **Book:** `F1133` "slept through the night without waking or counting heads for the first time since House Mirelen fell, with Frost keeping the watch beside her".
- **Likely:** she may mean the first time by her own choice; the words say otherwise.

- **More from the export:** the book's own night record reads "position 122 | the party sleeps through the night in the cedar hollow; Frost stands the watch alone until dawn".
- **Why they cannot both hold (checker):** three nights earlier she woke at dawn after Frost had kept the whole watch.
- **Later story follows (checker):** the `#327` version.
- **Checker's confidence:** Likely.

### IC-09 — The 300 replicated silver are split into purses, then lie whole on the wash-stand again
- **Story:** Lysandra "sweeping fifty of the cold, replicated sovereigns into her own embroidered belt-pouch", "One hundred for Morwen", "The remaining hundred and fifty stays locked in your void, Frost" (`#176`). Against: "The three hundred silver coins still lay where they had been piled against the pitcher" (`#208`, Narrator); "the three hundred silver coins sitting dull against the pitcher" (`#218`, Narrator).
- **Book:** follows the split (`I20` 150 in Frost's void, `I21` 100 with Morwen, `I22` 50 with Lysandra).

- **More passages (checker):** Morwen had already taken twenty and Lysandra "a handful" before the split (`#156`). The book's record of the whole pile, `F575` ("three hundred ... piled on the attic wash-stand"), is retired.
- **Why they cannot both hold (checker):** the pile was divided and pocketed at `#176`, with no event restoring it.
- **Later story follows (checker):** neither is taken up again.
- **Checker's confidence:** Certain.

### IC-10 — The operator's Frost says the world's mana never thinned; the operator's premise says it did
- **Operator's lines:** "But... that mana didn't thin." (`#243`, player); "The world's mana is completely fine. It's literally sitting in this room right now, thick as it ever was before Yeralina put me in that box." (`#245`, player).
- **Operator's lore:** premise: "the Great Schism shattered the landmass into the Shattersea, thinned the world's mana, and erased ancient magical mastery"; a glossary secret note has Cabal rituals "pushing ambient mana back toward pre-Schism density".
- **Book against book:** `F302` "rule: ambient mana is thin and depleted, a shallow post-Schism baseline like drawn water in a dry well (#49)" beside `F934` "rule: Mana Depletion comes from a badly shaped intake funnel, not a dry world" and `F912` "holds that the world's mana never thinned, contrary to the Schism account". All three are in the `#343` prompt.
- **Later story follows:** the player's version (`T213`, `T225`; Lysandra at `#244`). Reported neutrally: it may be the story's intended reveal, in which case the premise line and `F302` are the stale side.

- **Why they cannot both hold (checker):** the premise states the thinning as a fact of the world; the player beats state it as false.
- **Checker's confidence:** Certain, reported neutrally: the operator decides which stands.

### IC-11 — Day 1 starts in the afternoon, then the rim fight and the trail are at noon
- **Story:** scene state at `#1` "timeLabel=Afternoon"; "a narrow vertical blade of brilliant afternoon sunlight knifed through the dark" (`#13`, Narrator). Then "His pupils were blown wide despite the vertical noon." (`#19`); "The sun sat like an iron skillet overhead" (`#21`); "the bleached brass of the noon sky" (`#25`); "The noon glare beat down mercilessly" (`#43`); "the midday heat pressed down" (`#45`); "The sun is past its peak." (`#47`, Morwen).

- **Why they cannot both hold (checker):** time runs backward from afternoon to noon with no event between.
- **Later story follows (checker):** dusk at the camp (`#50`); neither label is revisited.
- **Still live (checker):** no.
- **Checker's confidence:** Certain.

### IC-12 — The brute gland pouch is still with Taryn in the world state after the pair was sold to Corve
- **Story:** at `#119` Morwen cuts "a pair of glistening, amber-colored nodes" from the pinned brute, drops them "into an oiled canvas pouch" and throws it to Taryn: "Pack that in dry salt, Taryn." At `#188` Morwen walks into Corve's shop "her left hand already unhooking the oiled canvas pouch from her flank"; Corve: "Crag-brute. High scree, by the bile." and "Forty silver for the pair" (`#190`); sold for seventy-five (`#191`, `#192`).
- **World state:** `I10` "Morwen's oiled canvas pouch of amber sulfur nodes", active, held by Taryn Greymark, "To be packed in dry salt." The book itself ended the matter: ended fact `F661` "placed the oiled canvas pouch of brute glands on Corve's counter scales ... sold to Master Corve for seventy-five silver groats".
- **Note:** the story does not show the pouch going back from Taryn to Morwen between `#119` and `#188`, and Morwen's own pouch held the silt-crusher glands (`IC-17`), which are never sold.

- **Why they cannot both hold (checker):** the crag-brute glands were sold at `#192`; the item record still has them in Taryn's pack.
- **Later story follows (checker):** the sale.
- **Checker's confidence:** Certain.

### IC-13 — Two threads and a pact that the story already ended are still open
- **`T1`** "Lysandra's expedition still seeks the rumored crown to restore House Mirelen's name" (open in the `#343` prompt, opened `#1`) against "And more to the point: there is no crown." (`#9`, Lysandra) and "I don't know that it held any specific crowns" (`#56`, player).
- **`T229`** "Corvin the ex-toll clerk drinks at the Gilded Tunneler with the Red Silt stamp, and the party means to find him" (open in the `#343` prompt) against Corvin "waving them down off the steps with short, furious jerks" (`#274`), the stamp dug up (`#280`, `#281`) and the delivery (`#283`).
- **`P6`** (world state, active): "she is bound by her sworn oath to obey him until Bellford's south gate" against "Two falls. You have my obedience until Bellford’s south gate" (`#79`) and the arrival, "the party cleared the earthen ditch onto the broad gravel apron of Bellford's outer approach" (`#139`). Likely, not certain: the text never names the gate they entered by as the south gate.
- **Narrowed:** the checker also listed `T12`, `T19`, `T30`, `T31`, `T166` and `T255`. None of them is in the app's own list of 107 open threads at `#343`; they were open only in the export's replay.
- **What the checker wrote on those six, for the record:** `T12` "five hooded crossbowmen hold the canyon rim above the fissure exit, waiting in ambush" and `T19` "the sweep crew has not yet withdrawn" against "leaving the rim utterly abandoned" (`#27`, Narrator). `T30` "the silt-crusher is coiled on its haunches" and `T31` "the silt-crusher, wounded but unbroken, coils for another crushing charge" against the book's `F264` "dead, killed in the cedar-hollow wash". `T255` "the serpent's fan sweep may overload the vein" against `F1100` "dead, its skull cracked from beneath". `T166` "the drainage petition must reach Master Garrow before he finishes his cabbage soup" against "The stamp came down with a flat iron clack" (`#206`).
- **Why they cannot both hold (checker):** each record is still open or active although the story ended it.
- **Later story follows (checker):** the endings.
- **Checker's confidence:** Certain for the threads, Likely for `P6`.

### IC-14 — The book holds Frost's clerk disguise as real flesh-shaping and as an illusion at once
- **Book (all three in the `#343` prompt):** `F545` "chantless biological flesh-shaping — takes a plump, pale, round-eyed, flat-nosed clerk's body with greasy gray hair, no illusion veil (#144)"; `F633` "his flesh-knitted disguise carries no active weave for modern detectors to read (#179)"; `F555` "calls his disguise the Mirror of Mists, a chantless spatial-distortion illusion he rates basic (#146)".
- **Story:** "What? Its just a basic illusion." (`#146`, player); "The illusion - both the different appearance and the fact their brain forgets I'm there" (`#200`, player). The flesh-shaping reading is Taryn's: "No illusion veil, no refraction shimmer, which means it's actual biological displacement" (`#145`). The cast keep saying "flesh-knitting" (`#182`, Lysandra); Lysandra's and Morwen's cards carry it as fact.

- **Card entries (export):** Lysandra's "chantless flesh-shaping with no illusion veil"; Morwen's "His clerk's face is real flesh, not a veil".
- **Why they cannot both hold (checker):** the book states both mechanisms as fact; the operator's own lines call it an illusion.
- **Checker's confidence:** Certain.

### IC-15 — The book says 3,500 years have passed since the War of Elune
- **Story:** "I have lived for three and a half thousand years after the War of Elune." (`#64`, player: years lived before the sealing).
- **Book:** `F346` "claims three and a half thousand years have passed since the War of Elune (#64)", beside `F1177` "puts four thousand years between that war and his sealing under the obelisk (#338)" and `F1` "age: Over 12,000".
- **Why:** years lived after the war and before an 8,000-year sealing is not time elapsed since the war.

- **Later story follows (checker):** "Four thousand years between that war and the obelisk" (`#338`).
- **Checker's confidence:** Certain.

### Low findings: the passages

- **IC-17:** Morwen "levered the first amber-streaked sulfur node free" (`#43`); Frost's barrier "lifting the two intact sacs an inch above the steaming bone" (`#45`); "The four remaining sulfur glands lay nested" (`#49`); "Sylphira collects all four" (`#50`). Scene facts from `#50`: "Four amber sulfur glands sit bagged in oiled canvas at Morwen's hip". Export only: `F278` "an oiled canvas sack holding three sealed silt-crusher glands worth about eighty silver", `F297` "four amber sulfur glands still nested in the gristle of the lower mandibular hinge".
- **IC-18:** "Bruised. Not cracked." (`#292`, Sylphira); "Not on a shelf above a dead vein, with Syph's ribs cracked" (`#317`, Morwen); "No crack. Grinding none." (`#333`, Morwen). Book: `T266` "... with Sylphira's ribs cracked ..." beside `F1143` "... found no crack or grinding ...". Lysandra's card: "with cracked ribs".
- **IC-19:** "something very large, very angry, and very magical awakening about fourteen leagues to the direction we came from" (`#187`, player); the party came south to Bellford ("We move south, off the rim", `#25`). Scene facts `#189` to `#191`: "the dense magical thing waking fourteen leagues south". Taryn's "Fourteen leagues along the south road" (`#188`) names the road and may have seeded it.
- **IC-20:** `T151` "something has woken in the hills eight leagues out, where an ancient seal has come undone" (from Taryn's guess, `#184`) beside `F654` "senses a distant magical signature and pressure at fourteen leagues" (`#187`).
- **IC-21:** "Halloway's man came through two days back asking after Mirelen ledgers." (`#145`, Nora); "Nora says Halloway's bailiff was sniffing around the lower docks yesterday asking after border blood." (`#158`, Morwen). `T118` and `T131` hold one version each, both open.
- **IC-22:** "about fourteen leagues to the direction we came from" (`#187`); "Whatever monster crawled from the hills is still around 12 leagues away from the town, which means its not following anything." (`#262`); "measuring that familiar, dense weight fourteen leagues out" toward "the distant eastern horizon" (`#328`). All player beats.
- **IC-23:** "I have lived for three and a half thousand years after the War of Elune." (`#64`, player), Frost's card "sealed Year 3465 after War of Elune"; "Four thousand years between that war and the obelisk" (`#338`, player).
- **IC-24:** "God-King of Fa-Amoun" (`#64`, player; repeated by Morwen `#65` and Lysandra `#75`, `#117`, `#125`); premise "mythic Fa-Anoum"; "on my honour as God-King of Fa-Anoum" (`#237`, player).
- **IC-25:** glossary "Trade circulates strictly in four metal coins: 1 Platinum = 10 Gold = 100 Silver = 1,000 Copper."; "twenty thousand silver sovereigns" (`#9`, Lysandra); "three hundred bright sovereigns" (`#154`, Narrator); "Standard guild-weight groats" (`#192`, Corve); "fifty silver groats to any hand reporting" and "two gold crowns for the names" (`#194`, Brother Aldous); "set two silver groats on the oak" (`#341`, Lysandra). The operator's OOC at `#342` asks for "exact currency (Platinum/Gold/Silver/Copper)". Book: `F416` "twenty thousand silver sovereigns", `F719` "two silver groats", `I24` "75 silver groats".
- **IC-27:** "Basically a smart wolf weighing at least two to three hundred pounds, on two legs" (`#112`, player); "Its eight-hundred-pound bulk hitched mid-stride" (`#113`, Narrator; also `#111`, `#115`, `#117`).
- **IC-28:** "around sixty feet out of the rim" (`#94`, player); "a sixty-feed radius inivisible magical lattice" (`#124`, player); "pinging the outermost boundary sixty paces out" (`#95`, Narrator); "Sixty paces out through the choking black" (`#105`, Narrator).
- **IC-29:** "the crossroads four leagues south at midnight" (`#61`, Morwen); "carry the timber all five leagues to the crossroads" (`#83`, Morwen).
- **IC-30:** "bulging with the dull, stamped edges of hundred-fold copper" (`#135`, Narrator); "That bag weighs twelve pounds!" (`#135`, Taryn); "Morwen has forty coppers left in her satchel from the toll road." (`#152`, Lysandra), after ten paid at the ford (`#137`) and three to Pell (`#135`).
- **IC-31:** "Halloway's people cleared that post two winters back" (`#263`, Hobb); "Two winters back, Halloway's men cleared the Red Silt post" (`#274`, Morwen); "A man who keeps a stolen stamp three winters keeps his door barred" (`#269`, Morwen); "You've kept it three winters out of Halloway's strongbox" (`#278`, Sylphira).
- **IC-32:** "Four hundred pounds of muscle and it's aimed at the one man who won't lift a finger." (`#286`, Taryn's thought); "A hundred stone of hide and bone, gone in a blink" (`#294`, Taryn; about 1,400 pounds).
- **IC-33:** the probe is on day 2 at noon (`#187`); "You had a probe on the road two days back — fourteen leagues, you said" (`#284`, Taryn, day 3 noon).
- **IC-34:** scene facts `#28` to `#46` "Frost folded all five stirrup-bows into a purple pocket-dimension circle"; "taking the four heavy stirrup-bows with it" (`#29`, Narrator); Sylphira "shifted the captured mahogany stirrup-bow comfortably onto her hip" (`#29`).
- **IC-35:** "the canvas bundle slung quiet at Frost's back" (`#341`, Narrator); "Morwen had not moved from the bundle since it touched the boards, one gauntleted hand resting flat on the sacking" (`#341`, Morwen's beat). Later turns go with Morwen ("leaving the canvas bundle squarely under Morwen's gauntlet", `#342`, player). `I45` "pale gold shield" is still held by Frost.
- **IC-36:** "Both writs sit stamped and legal in Lysandra's satchel—our ditch-digging cover and the real three-star ticket" (`#283`, player); Taryn "sliding her notebook flat onto the oak with the stamped drainage chit fanned beside it" (`#341`). No hand-over is shown.
- **IC-37:** "three narrow rope-beds" (`#147`, Narrator); "a straw-ticked bed shoved under the dormer, a wash-stand with a stone pitcher and a chipped basin" (`#208`, Narrator, the same attic).
- **IC-38:** "tossed the larger purse straight into Morwen's gauntleted palm" against "One hundred for Morwen ... The remaining hundred and fifty stays locked in your void, Frost" (both `#176`).
- **IC-39:** the ridge-stalker died on the ridge road (scene state `#291`) and the serpent in the gorge (scene state `#298`); "plus a crawler we pulled off the gorge" (`#342`, player); "both beasts came off the Sunken Basin shelf under my seal" (`#343`, Lysandra to Pike). Nothing in the turn says she is lying on purpose.
- **IC-40:** `F511` "rule: south ford toll-wardens charge two coppers an axle and three a head for armed folk" (from the carter's talk, `#131`) against "Toll's two copper bits a skull for the gravel crossing" (`#137`, Sergeant Aldis Crewe) and "The sergeant swept the ten coppers off the pine" (`#139`) for five armed walkers.

### Low findings: why, what the later story follows, what is still live (checker)

"Not confirmed live" means the record is in the export and its subject is not listed in the app's `#343` book-pass prompt.

- **IC-17.** Why: six or seven glands in the prose, four in the scene state, three in the book's pouch record; `F297` keeps four glands in a carcass they were cut from, though the ended fact `F301` closed that same matter ("Sylphira cut all four amber sulfur glands free"). Later story: nothing; the silt-crusher glands are never sold. Still live: `F278`, `F297` (not confirmed live). Confidence: Certain.
- **IC-18.** Why: Morwen herself found no crack, before ("Nothing grinding", `#292`) and after. Later story: bruised (`#333`). Still live: `T266` beside `F1143`; Lysandra's card "offers to take point down the wet shelf with cracked ribs". Confidence: Certain.
- **IC-19.** Why: the vault road runs north from Bellford ("The road south toward Bellford lay wide and empty ahead", `#29`; Bellford's haze "To the far south", `#51`). Later story: no direction is used again. Still live: Lysandra's card "Something very large ... stirs roughly fourteen leagues south along the Glass-Fissure road"; `F654` and `T151` carry no direction. Confidence: Likely.
- **IC-20.** Why: one distance; Frost's reading (`#187`) replaced Taryn's guess ("If the needles logged an uncoiling harmonic from eight leagues out", `#184`). Later story: fourteen (`#328`). Still live: both. Confidence: Certain.
- **IC-21.** Why: Nora said it once; the day, the place and the subject differ. Later story: neither is taken up again. Still live: `T118` and `T131`. Confidence: Certain.
- **IC-22.** Why: "still" at `#262` says it has not moved, yet the figure changes; at `#328` it is fourteen leagues from a different place and toward the east (Marillion Gorge lies east of Bellford, `#332`). Later story: fourteen (`F654`). Still live: no record carries 12. Confidence: Likely, reported neutrally.
- **IC-23.** Why: 3,500 and 4,000 years for the same span. Later story: four thousand (`F1177`; Lysandra's and Taryn's card entries speak of "four thousand years of" fury and heat). Still live: both, `F346` (misworded, `IC-15`) and `F1177`. Confidence: Certain, reported neutrally; may be rounding.
- **IC-24.** Why: one kingdom, two spellings. Later story: "Fa-Anoum" in the scene facts and later beats. Still live: book subject `S26 | Fa-Amoun`, `F345`, `T206`. Confidence: Certain.
- **IC-25.** Why: the glossary allows only Platinum, Gold, Silver and Copper. Later story: the invented names keep appearing. Still live: `F416`, `F719`, `I24`; also `F688` "fifty silver groats" and `F689` "two gold crowns" (not confirmed live). Confidence: Certain.
- **IC-27.** Why: the same bull is given 200 to 300 pounds and 800 pounds as fact. Later story: eight hundred (`F458` "bulls run to eight hundred pounds", not confirmed live). Still live: no conflict. Confidence: Certain.
- **IC-28.** Also "a soundless, sixty-foot web of intent" (`#125`, Narrator). Why: sixty paces is about two and a half times sixty feet. Later story: sixty feet (`F494`). Still live: no. Confidence: Certain.
- **IC-29.** Why: same speaker, same place, no reason given. Later story: four (`F339`). Still live: no. Confidence: Certain.
- **IC-30.** Why: nine coins copied a hundredfold cannot drop to forty after thirteen are spent. Later story: neither; world state `I15` "satchel bulging with replicated copper coins". Still live: no. Confidence: Likely.
- **IC-31.** Why: one closing date; Morwen states both. Hobb's "grudge through three winters" (`#269`) was about Corvin's temper. Later story: two winters (`F964`). Still live: Sylphira's card "three winters out of Halloway's strongbox". Confidence: Certain.
- **IC-32.** Why: same speaker, same beast, no reason given. Later story: a hundred stone (`F1061`, world state `I32` "roughly a hundred stone", Morwen's and Taryn's cards). Still live: yes, as "a hundred stone". Confidence: Likely.
- **IC-33.** Why: one day had passed. Later story: not used again. Still live: no. Confidence: Certain.
- **IC-34.** Why: Sylphira keeps the fifth. Later story: four in the fold, one with Sylphira (world state `I6`). Still live: no (scene state of a closed scene). Confidence: Certain.
- **IC-35.** Also "Celestial iron in my satchel" (`#339`, Lysandra's thought). Why: in the same moment the bundle is on Frost's back and on the counter under Morwen's hand. Later story: Morwen holds it (`#342`, `#343`). Still live: `I45` held by Frost. Confidence: Certain.
- **IC-36.** Why: no hand-over is shown between `#283` and `#341`. Later story: Taryn holds it (world state `I28`). Still live: no conflict in the book. Confidence: Likely.
- **IC-37.** Why: same room, different furniture. Later story: neither is mentioned again. Still live: `F558` (three rope-beds). Confidence: Likely.
- **IC-38.** Why: 100 is the smaller of the two purses. Later story: Morwen 100 (world state `I21`). Still live: no. Confidence: Certain.
- **IC-39.** Why: neither beast was killed in the Sunken Basin. Later story: not taken up. Still live: no. Confidence: Unsure; she may be lying to Pike on purpose, and nothing in the turn says so.
- **IC-40.** Why: the toll actually charged was two a head; "three a head" was the carter's hearsay (`#131`). Later story: two a head. Still live: `F511`. Confidence: Certain.

## Reported and not kept

- **IC-16, rejected.** "Each main character has 12 to 20 live location facts at once." In the app's own `#343` prompt Frost has one location fact, `F1195` (the Guildhall); `F94`, `F146` and `F219` are not in it. The pile-up exists only in the export's replay. What the checker wrote: Frost `F94` "location | the Glass-Fissure Vault, lying among the shattered crystal of the obelisk" (from `#1`) beside `F1195` "location | the Adventurer's Guildhall in Bellford, at dusk" (from `#341`); live location facts counted in the export: Frost 20, Lysandra 17, Sylphira 17, Morwen 16, Taryn 12 (for Frost also `F146`, `F219`, `F539`, `F547`, `F706`, `F766`, `F782`, `F944`, `F975`, `F997`, `F1017`, `F1054`, `F1080`, `F1110`, `F1144`, `F1149`, `F1170`, `F1181`), while other location facts were properly ended (`F211`, `F310`, `F500`). Its own confidence was Unsure, for the reason that proved true: the export comes from a simplified replay.
- **IC-13, narrowed.** See the entry: six of the eight threads it named are not open in the app.
- **IC-26, not confirmed.** "Nine brutes attack; seven are accounted for." The count in the text is nine (`#106`), "the eight remaining shadows" after the first kill (`#113`), "Seven massive bulks" after one is annihilated (`#115`), then "Five flicked fingers, five puffs of pale gray flour" and one pinned survivor (`#117`). The checker left out the first kill; at most one brute is unaccounted for, and Lysandra's "carcass she had just gutted" (`#115`) may be it. The player's "The remaining ones are ash" (`#116`) covers the rest in words, though the Narrator counts five. The checker's own confidence was Likely.
- **IC-41, not confirmed.** World-state items with the wrong holder. `I39` (five stoneware cups, held by the place Marillion Gorge) against Taryn "packing the stoneware away" (`#327`): the operator's own note on that line calls the packing the slip (`GF-30`), so the record may be the right side. `I14` (a worn copper bit held by Pell) against "identical replicas of the nine I originally took" (`#134`, player): nothing shows the record is one of those nine coins. The checker's own confidence was Likely for `I39` and Certain for `I14`.

## Leads the checker looked at and rejected

Listed so they are not raised again. These are the checker's judgements and were not re-checked. Five of them (23, 33, 36, 37, 38) were candidates the checker itself dropped at its last quote check.

1. Frost's age figures ("twelve thousand years" `#14`, "over twelve thousand" `#67`, "almost ten thousand years ago" `#235`, a party "around a thousand years" `#128`, "four hundred years" with Yeralina `#165`): compatible spans; only `#64` against `#338` is kept (`IC-23`).
2. "The four thousand before it don't count" (`#76`): birth to sealing, fits about 12,000 born and 8,000 sealed.
3. Schism 7,140 years, Yeralina dead over 7,000 years, polarity reversed 700 years (`#9`, `#39`): consistent.
4. Halloway as "Commissioner" (`#11`), "Lord" (`#13`), "Royal Commissioner" (`#97`), "High Commissioner" (`#49`): variants of a title.
5. Taryn tested at fourteen, eighty years of examiners, card age 104 (`#41`): consistent.
6. Silt-crusher "forty stone" (Narrator `#37`, `#39`) against "a four-ton mud-dragon" (`#39`, Sylphira): exaggeration in speech.
7. Bolt "four-ounce" (`#23` Vess, `#25` Narrator) against "eight-ounce" (`#23`, Lysandra's beat): her perception.
8. Ward mass "four hundred thousand tons" (`#11`, Sylphira) against "forty thousand tons" (`#13`, Taryn): estimates.
9. Crossbows "thirty silver sovereigns apiece" (`#27`, Lysandra) against "five hundred silvers' worth" (`#27`, Vess): talk.
10. Gland prices eighty, twenty, forty, eighty-five, seventy-five (`#39`, `#119`, `#190`, `#191`): estimates and haggling.
11. Toll "three a head for armed folk" (`#131`, carter) against "two copper bits a skull" (`#137`): hearsay against the official; only the book rule is kept (`IC-40`).
12. "Four miles of open scrub" (`#45`) against "a league south" (`#47`): roughly equal.
13. "First watch is mine" (`#51`, Morwen), "take your first watch" (`#67`, Lysandra), Morwen giving Frost first watch (`#91`): orders changed in the scene.
14. Outrider post "four leagues" (`#61`, Morwen) against "three leagues" (`#67`, Sylphira): two speakers.
15. "Held the breath of nine people" (`#25`, Narrator) with ten present: Taryn was still in the chimney; ambiguous.
16. Morwen's "four Mage Tower inquisitors" (`#27`): a character's loose speech.
17. Morwen "buried twelve god-kings" (`#65`, `#240`): hyperbole she glosses at `#240`.
18. Morwen's sword "four feet of oiled gray steel" (`#21`) against "three feet of cold steel" (`#107`): blade against overall length.
19. Mace "eight pounds" (`#87`) against "a ten-pound iron mace" (`#89`): the second is a hypothetical.
20. Lysandra pays Nora "Three silver and four coppers" (`#145`) before the party has silver (`#152`): can be paid in copper.
21. "Before the second bell" (`#214`) and "before noon" (`#215`) after the midday bells (`#174`): loose speech.
22. Hearth & Crust "two turnings off the guild square" (`#139`) and "fifty paces past the cooperage" (`#141`): compatible.
23. Salt-Eye directions (`#214`, `#261`, `#274`): characters' directions only.
24. Two men named Master Garrow (Taryn's teacher `#164`, registry clerk `#199`): nothing says they are one.
25. Vess's lances mocking Lysandra at the Salt-Eye (`#228`, `#232`) a day after the rim: behaviour, not a stated contradiction.
26. "A young one, Pell's age" (`#232`): too vague to test.
27. "Hale's canyon watchers just rode in" (`#275`) against "We walked" (`#278`): both can hold.
28. Corvin's "Pell Ashgrove ... never once gave a name" (`#280`): ambiguous phrasing.
29. Calling Frost's Trek Gravehouse pose a "drover" (`#263` onward): the operator's own beats use the word (`#273`, `#277`, `#279`); the later ban (`#342`, OOC) is a style rule, not a fact. The slip itself is `GF-33`.
30. Morwen's "Two days if it crawls" against her thought "two days' hard march if it has wings" (`#188`): estimates.
31. Lysandra calling the ledgered writ "a stolen writ" (`#311`): irony.
32. Taryn's "Fourteen leagues along the south road" (`#188`): the road's name.
33. Sunken Basin geography (`#283` against `#332`): compatible if the basin lies beyond the gorge.
34. Brother Aldous posting seals "at the gate arch" (`#192`) and "at the Apothecary's Gate" (cards): the same arch.
35. Scene facts running a beat ahead of the prose about Vess's bolts (`#18`, `#20`).
36. Book `F318` "three years of Aldermere bailiffs" against `F414` "eight years": the cited text is not in the export.
37. Book `F238` "third-tier kinetic-hardening buff" against `#37` "a second-tier kinetic reinforcement": the cited text is not in the export.
38. Book `F588` "Fate-Threading, part of Boundary Law" against `#150` "Probability—Confluentia": the player's `#157` line says "That's part of Boundary Law"; ambiguous.
39. Sylphira's "ninety pounds" (`#67`) against her card build: no stated contradiction.
40. Lysandra's "twenty leagues of bandit country before breakfast" (`#67`): figure of speech.
41. Morwen's twenty and Lysandra's handful taken before the 300 were split (`#156`, `#176`): approximate, folded into `IC-09`.
42. Lysandra's card "Fourteen leagues buys two days" against Sylphira's card "two hours now": characters' beliefs.
43. The player's "fifty eight months ago ... ten years and seven months ago" (`#171`): corrected inside the line.
44. "Morwen's greatsword" (`#157`, player) against her card's longsword: figure of speech.
45. Who knows the black slit-blade, the God-King title and the Yeralina story: checked turn by turn; no character acts on knowledge they were not given.

## Loose ends

Things the story set up and has not taken up again as of `#343`. Not contradictions. The checker's list, not re-checked.

- Silt-crusher glands (six or seven in Morwen's pouch, "eighty silvers", `#47`, `#50`) are never sold; still "every gland in Morwen's pouch" at `#301`.
- The 300 silver last seen on the attic wash-stand (`#208`, `#218`) and the 150 meant for Frost's void (`#176`) are never collected or used.
- Four crossbows in Frost's fold (`#29`, `#31`) and Sylphira's captured stirrup-bow (last at `#176`) are never mentioned again.
- Morwen's frost-bells (`#81`, still pinned at `#121`; `F366` live) are never removed.
- The thirty-day charter clock (`#9`, `#97`, `#103`, `#151`) is never counted down.
- Nora's summons of "Scurcurry" to her taproom after the petition (`#202`) never happens.
- Sylphira's sawdust wager (`#141`, `#160`), eel skewers (`#139`), spiced skewer (`#293`) and the written certificates for Sylphira and Taryn (`#292` to `#294`) are never paid.
- Taryn's four-copper ink, the alarm-loop "nexus coupling" (`#95`) and the probability gradient (`#135`, `#156`) are never given.
- Lysandra's plan to pay "seventy silver groats" to certify Frost as hedge-scribe (`#197`) never happens.
- Garrow's tally-board "one writ short before the second bell" (`#208`) is never shown.
- The Scripture Order writeman's sealed registry chit (`#202`) and Osk Tandy's errand to Pike's door-runner go nowhere.
- Brother Aldous's summons of Glass-Fissure road travellers to the south chapter-house (`#182`) is never answered.
- Kett's "survey crew sniffing about the old toll posts" (`#265`) is never explained.
- Hale's canyon watchers ("Hale hears about everything!", `#280`) never follow up.
- The awakened thing in the hills (`#187`, `#262`, `#328`) is never identified; nothing reaches Bellford.
- The mountain eruption "some four hundred leagues away" (`#122`) is never mentioned again.
- "Same as your grandfather" (`#298`) is never explained.
- The six dead men in the Sunken Basin (`#337`) are not reported or buried.
- Inquisitor Clara Veren (hook `H5`, active since `#182`) never appears.
- Corvin's testimony against Pell Ashgrove (`#283`) has no shown consequence.

## What else the three subagents reported

### The export

- **The book at the moment of export:** revision 459, last turn `#341`, not dirty. The campaign had 341 turns when the export subagent first looked and 343 by its final run.
- **What the export holds:** 22 transcript parts (1,263,129 characters, 210,115 words); 326 thought lines and 38 OOC nudges; 15 characters, none archived; 387 current card entries (18 retired and 222 replaced entries were left out); 17 glossary entries; 57 campaign rules; 10 hooks; 19 walk-on NPCs; 42 items, 17 relationships, 13 pacts; 168 scene records and 5 night records.
- **The export's own count of the book** (over-counted, see Limits): 834 live facts; 298 ended, removed or retired (236 ended, 7 removed, 55 retired by the world-state migration); 136 open threads, 128 closed; 21 withdrawn book entries skipped.
- **Data oddities, not verified by the orchestrator:**
  - The book's operation log closes a thread `T28` that has no matching open among the entries that are not withdrawn.
  - SQLite's `json_type` raised a malformed-JSON error on `beats.mind_packet_json`. The export subagent's Python reader found no malformed row in this campaign, and it concluded the bad rows belong to other campaigns.
  - 165 of the 176 AI turns have a `turns.raw_text` that differs from their joined beat texts. Only the beats were exported.
  - Thoughts exist only on character beats (479 beats had a mind packet); narrator and player beats have none.
  - Facts with no turn citation show as operator-authored in the export.
- **SQL that was run** (read-only, `mode=ro`): `SELECT` on `campaigns`, `characters`, `turns`, `beats`, `scribe_books`, `campaign_items`, `campaign_item_knowers`, `character_relationships`, `character_relationship_knowers`, `character_pacts`, `character_pact_knowers`, `campaign_hooks`, `encounter_npcs`, `card_entries`, `glossary_entries`, `glossary_entry_knowers`, `campaign_rules`, and `PRAGMA table_info` on those tables. The exact statements are in `sql-statements.txt` in the snapshot folder.

### The summarizer

- **Its own check:** twelve citations checked against the transcript, none wrong (`#17`, `#64`, `#97`, `#100`, `#153`, `#176`, `#194`, `#237`, `#280`, `#319`, `#327`, `#343`). It corrected six wording or citation errors in its draft before that check.
- **Scenes it found**, by the app's scene numbers: day 1, scenes 1 to 5 (`#1` to `#121`); day 2, scenes 5 to 14 (`#122` to `#253`); day 3, scenes 14 to 23 (`#254` to `#323`); day 4, scenes 23 to 30 (`#324` to `#343`).
- **What it could not make out:** whether the two Garrows, the two Pells, and the fate of the Mirelen ledger skim are meant to connect; what became of the six dead men, the silt-crusher glands, the seventy-five silver from Corve after `#192`, and the thirty-day deadline, which no turn updates after day 1; who or what the awakened thing is.
- **OOC nudges that correct the story** (for example `#283`, the single writ) were recorded by it only as pointers to a conflict, not as story events.
- Its list of 28 places where the text says two different things is carried in full by the findings, the rejected leads and "Hard facts stated in the text" below.

### The checker

- 41 findings, 45 rejected leads, 20 loose ends; 5 candidates dropped at its last quote check. All of it is in the sections above.
- Its count before the orchestrator's check: High 3, Medium 13, Low 25; by type A 23, B 1, C 9, D 3, E 5.
- Two of the operator's own flagged slips were not counted by it as contradictions: the "drover" name (rejected lead 29) and the groats (inside `IC-25`).

## The story so far (as of `#343`)

The summarizer's text in full, written from the transcript alone (it did not see the book or the cards). Citations are turn numbers. `[private]` marks a character's private thought. The player's OOC nudges are not story events and are not reported. Where the text gives two values for one thing, both are listed and neither is judged; the judged list is above. Its own check of twelve citations against the transcript found none wrong. One line differs from the summarizer's file: under "Where things stand now", Lysandra "set two silver groats on the counter" replaces its "paid two silver groats at the counter for a bolted room and an honest scale", because the beat names no price for the room (`GF-35`).

### Premise

Frost Stormcrown is the player character. He wakes in the Glass-Fissure Vault, in the badlands "a day and a half" from the crossroads city of Bellford (#1). He has been sealed in a crystal obelisk for about 8,000 years (#1, #9). A crew of four elven adventurers frees him by accident: Sylphira Redbrook pulls a lever on the central dais against Taryn Greymark's warnings (#1). They came for a crown that, they were told, lay in the vault. There is no crown (#9).

The crew is led by Lady Lysandra Mirelen of House Mirelen. Her family's charter is forfeit in thirty days unless she produces twenty thousand silver sovereigns (#9). Her creditor is Royal Commissioner Lord Edric Halloway (#97). Frost speaks a Latin-like dead tongue (#2), then casts a chantless translation spell (#6). He asks after Yeralina, who sealed him (#8). Taryn tells him Yeralina "the Binder, the First Weaver" is a founder of the Mage Tower and has been dead for over seven thousand years (#9). His kingdom Fa-Anoum is drowned (#11).

Frost calls himself the God-King of Fa-Anoum (#64). He says he has lived "three and a half thousand years after the War of Elune" (#64) and had a thousand-year adventuring party (#128). His magic is at about a tenth of its old strength (#62). The world he walks into is Sarenth, in the Kingdom of Aldermere (#11, #13). The Mage Tower and the Scripture Order rule its magic and religion. Both teach that the mana "thinned" at the Schism, about 7,140 years ago (#9, #242). Frost says the mana never thinned (#245). Over four days he becomes the crew's strongest asset, its teacher, and (in flirtation) its possible lover. He hides what he is from the city of Bellford behind aliases.

### Cast

#### Main characters

**Frost Stormcrown.**
- Who he is: dark-blond, light blue-gray eyes (#3, #5). He is a "Destruction mage" (#159) with chantless, circle-less magic. He wears a living demonic hide he calls "Bob" (a former "Silver Skin" demon, #14). It forms clothing, hexagon shields (#24) and a wall (#68). He has a pocket dimension he calls "about the size of a continent" (#30). He can teleport (#34), replicate objects by "probability shift" (#134, #153), and transmute and cast Antimagic (a black slit sword, #300). He casts illusions and glamours (#144, #198) and conjures simulacra (#122) and constructs (#173).
- What he wants: to help Lysandra restore her house "not as some weird contract" (#98, #100) and to learn "the present". He grieves Yeralina (#165, #167).
- What he hides: his Antimagic (not explained to the elves, #301, #304). The "something large" waking about fourteen leagues away (#187), which he cannot identify. That he faked weakness on the ridge so the four could fight (#285, #289).
- How he stands now: on warm, flirtatious terms with all four. He has promised Lysandra a quiet tea hour (#330, #340). He has promised Sylphira a lesson (#340). He has told Morwen he will take the watch (#340).

**Lysandra Mirelen.**
- Who she is: a blond, teal-eyed elven noblewoman, 118 years old (#15). Head of House Mirelen. Her father fell at the Red Silt Crossing eight years ago (#97, #101). She keeps an emerald "Mirelen brooch" (#11) and carries a rapier. Her power is a bloodline buff Frost names "Heroic March" (#38).
- What she wants: twenty thousand silver sovereigns within thirty days to save the charter (#9, #97). Later she wants to prosecute Halloway for ten years of ledger fraud (#172, #174).
- What she fears: the auction of her house, and the Scripture Order's heresy pyre if Frost is exposed (#61, #160).
- How she stands now: she began as a bargainer ("If he will not be owned, he will be billed", #13). She opened up on the rim at night, "Fidem do" (#97 to #103). Frost now calls her by her first name, and she says "I keep waiting for the invoice" (#309 to #311). She owes him tea at the Hearth and Crust, "corner table by the window" (#329, #330, #343).

**Taryn Greymark.**
- Who she is: a bespectacled, brown-curled elven scholar and "D-rank" barrier mage (#11, #37). The Mage Tower stamped her "deadweight". She says she spent "eighty years" under examiners (#41, #45) and tested at fourteen (#41). She is a field surveyor paid five copper bits a day (#41).
- What she wants: the real geometry of barrier magic. Frost has confirmed that her boundary-sense is true Claustrum instinct (#217).
- What she fears: the Tower and the Inquisition finding her new circles (#248).
- How she stands now: devoted student. She says Frost "handed me eighty years of my life back in four sentences" (#45). In the last turns her ears redden at his closeness (#335, #341). She demands the field equation for everything.

**Morwen Halgrave.**
- Who she is: a black-haired, blue-eyed swordswoman in gray plate (#1, #27). She spent "a decade in the execution yards and cellar barracks of the border marches" (#5). She has kept the three others alive "ten years" (#319). She has an old wrist scar from a bottle-wielding oath-breaker (#323).
- What she wants: to keep the others safe. She fears Frost's careless displays will get Lysandra and Taryn hanged (#236).
- How she stands now: she lost a bare-handed bout to him (#79). She swore "obedience until Bellford's south gate" (#79). She slept through the night against his shoulder, "First time in ten years I woke to somebody else's watch" (#327). She now watches him with quiet trust and some unease about the black blade (#301 [private]).

**Sylphira Redbrook.**
- Who she is: a red-haired, green-eyed, freckled, goggled elven scout with a flanged mace (#1, #5). She has a berserker streak. She pulled the lever that freed Frost (#1).
- What she wants: drinks, fights and lessons. She wants the "fourfold rush" (#79), the hexagon counter (#93) and an unspecified one-on-one footwork lesson (#340).
- How she stands now: openly admires and flirts with Frost (#255, #317). She keeps a running tally of drinks he owes her (see debts).

#### Recurring or plot-relevant named people and factions

- **Yeralina the Binder / First Weaver** (#8, #9): Frost's lover and best friend of long standing. She sealed him in the summer-home vault, crying, because she believed he was cheating with Mareleona (#58, #165). She is worshipped as the Tower's founder. Taryn says her portrait hangs forty feet high in the Central Tower (#160). Frost calls himself nothing next to her (#159).
- **Mareleona, "the fiery queen of Dalgathor"** (#165): the woman Yeralina accused. Frost says he had stopped seeing her years earlier.
- **Tralliska the Gray** (#245, #246): one of "five founders" the Tower venerates. Frost rode livestock with her.
- **Sal'Antur** (#108): an old companion who "blasted a mountain by accident" (Frost's private memory). **Bridenport** (#181) and **Dar-Hanoum**, **Gal-Bator** (#108, #243) are old places he remembers.
- **Bastian Hale** (#3, #15): the broker who sold Lysandra the vault map. Scene facts say "Cabal watchers posted by Bastian Hale wait... expecting a freed Celestial" (#12). He keeps "a dozen mercenary lances" in the lower ward (#212). "Hale's canyon watchers" hunt a clerk with a stamp (#275).
- **Vess and Orrin** (#17): a sweep-crew captain (gray cloak, shaved scalp, brass tally-ring) and a young marksman. Vess says the crew is on "a five-percent recovery bond" and "Free Brokerage" orders (#17, #25). Frost disarms them (#26). Vess later "boasts loudest when he is drunk" at the Salt-Eye (#232). Lysandra's tavern names there: Vess, a scarred man called Dorn, and a young watcher.
- **Lord (Royal) Edric Halloway** (#13, #97): Lysandra's creditor, "Commissioner" (#11) and "High Commissioner" (#49). His "man" asked after Mirelen ledgers (#145). His "people cleared" the Red Silt toll post two winters ago (#263).
- **Nora Bramble** (#139, #143): keeper of the Hearth & Crust (stone-oven inn and bakery, lower ward). **Tam** (#143) is the pot-boy. She knew Lysandra, Morwen and Taryn by name (#143). She is suspicious of "Master Scurcurry" (#201).
- **Harlan Pike** (#154): Adventurer's Guildhall master, hazel eyes (#156). First on stage at #340. **Master Garrow** (#199): his half-deaf "third clerk" at the registry wicket. (Taryn's former teacher also has this name, #164; no link is stated.)
- **Master Corve** (#190): wax-skinned apothecary under the Apothecary's Gate. Frost blackmails him over a falsified salt-tax ledger (#191).
- **Brother Aldous** (#182): lay-brother posting Scripture Order inquiry notices (Third Scribe of the Cathedral of Saint Vaelen). **Father Coram** (#194): cathedral yard where testimony is delivered.
- **Corvin** (#263): slit-eyed half-dwarf, ex-clerk of the Red Silt south-bank toll-house. He walked off with the iron stamp (#265). **Pell Ashgrove** (#280): Hale's agent who bribed Corvin. **Marrow the carter** (#267): witness.
- **Minor figures**: Maud (fruit seller, #180); Rennick (registry runner, #180); Mab Fenwick (Guildhall door-runner, #197); Osk Tandy (chit-seller, #201); Ospen Tull (carter, #129); Pell the tinker (#133); Sergeant Aldis Crewe and Burl (#137, #139); Hobb, Kett and Brenn (docks, #263, #265, #267).

### The story, day by day

#### Day 1

**#1 to #11. Glass-Fissure Vault, central obelisk chamber, afternoon.**
- Taryn warns for "the fourth time" not to touch the dais. Sylphira pulls the lever. An eight-thousand-year-old seal shatters and Frost wakes (#1).
- Morwen holds her sword on him and demands his name. He answers in the old tongue (#2 to #5). He translates silently and demonstrates chantless casting (#6, #7).
- He asks about "the crown" and whether Yeralina still lives. Taryn says she died over seven thousand years ago in the Great Schism. Lysandra learns "there is no crown" and that her charter is forfeit in thirty days unless she produces 20,000 silver sovereigns (#9).
- The vault shudders. Frost casts a chantless sealing circle that stops the tremor (#10, #11). Taryn tells him Fa-Anoum is gone (#11).
- Lysandra offers an "accord" under her contract (#11). Sylphira drags him out toward the trap corridor ("Contract him outside!", #11).

**#12 to #15. Trap corridor and chimney.**
- Frost wakes his Silver Skin, which becomes a toga. He refuses to be "loot" or an "asset" (#12). Lysandra says he is an "unlicensed magical anomaly" and will be billed for provisions (#13).
- He disarms a needle-vent trap and says the vault was his "summer home" with Yeralina. He names the demon hide "Bob" (#14).
- Lysandra reveals she is 118 (#15). Five cloaked, heavy-crossbow men watch the exit from the rim (#15).

**#16 to #27. Fissure mouth and badlands rim.**
- Frost climbs out first into daylight and mocks the five men (#16, #18, #20).
- Vess fires a warning bolt, then a second at Frost's knee. It dies in the air three inches short (#19 to #23).
- Morwen and Sylphira charge. Lysandra publicly claims the delve and names Bastian Hale as the map's seller (#21, #23).
- Frost secretly sets "defender" hexagon shields around the four elves (#24). Vess orders his crew to stand down (#25).
- Frost teleports all five crossbows to his feet (#26), and the crew flees (#27). Morwen orders four left behind. Frost folds the bows into a pocket dimension anyway (#28, see Hard facts for the count).

**#28 to #49. Southern game trail and cedar wash.**
- Frost's Silver Skin changes to sweep-hand leather (#29). Frost says his pocket is "about the size of a continent... a few runes" (#30). He then snaps at Lysandra: "shut up about your god damn headband". The shields withdraw (#32).
- He teleports to an undercut bank where a sulfur-reeking beast waits (#34, #35). Taryn names it an "archaic silt-crusher" (#35).
- He punches it, and his teleport misfires. Only he notices that his magic is stiff after the seal (#36, #37).
- Taryn casts a buff badly. Lysandra casts her bloodline "Tene" (#37). Frost then buffs all four at roughly four times strength for about six hours (#38). He names Lysandra's power "Heroic March" and raises a siege-grade barrier (#38).
- Morwen cleaves the beast, Sylphira smashes its dorsal ridge, and Lysandra pierces its heart (#39).
- Taryn explodes that Tower circles have been "taught backwards for seven hundred years" (#39, #41). Frost refuses to be "wrung into" Lysandra's contract (#42).
- He teaches Taryn the cutter circle (#44), and she works it on her first try (#49).
- Morwen harvests sulfur glands worth "eighty silvers" (#39, #43). The whole set is bagged (#50).

**#50 to #121. Dry cedar hollow above the wagon ruts: dusk, evening and night.**
- Frost transmutes two biscuits into 32 loaves and jerky into 16 steaks (#52). He makes ten skins of sweet cider (#54).
- He says the vault was his "summer home" on an open plain and he knows of no crown (#56).
- He names Yeralina the Binder, "my girlfriend", who sealed him over a perceived betrayal (#58, #60). The four are scandalized (#59, #61).
- He admits his power is at a tenth and offers Lysandra a deal "in your language" (#62). She offers him a "court-sworn arcane counselor" seat in exchange for lodging and guidance. She still requires 20,000 silver (#63).
- Frost names himself "the God-King of Fa-Amoun", calls Morwen "child" and says he can copy a silver coin into twenty thousand (#64). Morwen replies, "I have buried twelve god-kings in the border marches" (#65).
- Morwen challenges him to a bare-knuckle bout: "Put me on my back twice, and I'll call you sovereign until we hit Bellford's gate" (#67). Frost strips to a loincloth, with the Silver Skin as a wall (#68). He catches her blows, dips her and counts "One" (#70 to #75). He rolls through her hip-toss and sets her down: "That's two" (#78).
- Morwen concedes: "You have my obedience until Bellford's south gate" (#79). He gives her a bouquet of silver frost-bells (#80). She tucks it under her breastplate strap (#81).
- He teaches Sylphira stance and she swings at him thrice (#85 to #92). His Silver Skin's hexagon stops the last swing (#92).
- He sets five invisible wards and a sixty-foot detection ring and takes the rim watch (#94). Lysandra joins him there at night.
- She tells her story: House Mirelen held thirty leagues of the eastern march for four centuries. Her father fell at the Red Silt Crossing. Halloway's clerks froze the treasury over an alleged defense-levy arrears (#97). She asks plainly for his help, "Yes... I want your help" (#99).
- Frost swears "Fidem do" and says "Tempus habeo" ("I have time", #100, #102). Lysandra offers her hand: "You give me your time to break Lord Edric's noose, and I will give you mine... Fidem do" (#103).
- Nine "Crag-Trolls" approach (#104 to #107). Frost's red trap circles hold the lead troll (#110, #113). Morwen kills it, Sylphira shatters its jaw (#113). Frost "annihilates" one (#114).
- He then "Humpty Dumpty"-chants five more into dust with a flick of his finger (#116, #117). The pinned bull's two glands are salvaged (#119).
- Frost takes the watch. Overnight he sends simulacra to put Taryn and Sylphira to sleep and tuck them in (#122). He turns a drifting-dust vent and, as he says, makes a distant mountain erupt "some four hundred leagues away" (#122).

#### Day 2

**#122 to #127. Cedar hollow, dawn and morning.**
- Morwen is angry he did not wake her (#123). He shows the black-burning halo and crimson eyes (#124) and replaces the traps with a sixty-foot lattice (#124, #125).
- Lysandra sets his cover: "a contracted retainer of House Mirelen—an eccentric, unarmed hedge-scholar" (#125). Frost packs everyone's gear and ties Taryn's pack with a silent diamond hitch (#126, #127).

**#128 to #135. Bellford wagon ruts, morning.**
- Frost says he has been a soldier in an adventuring party "around a thousand years" (#128). Carter Ospen Tull warns of three toll-ward lances at the south ford (#129). He says "two coppers an axle, three a head for armed folk" (#131).
- Frost needs a sample coin. Tinker Pell hands him about nine copper bits (#133, #134). He returns a satchel of copper (#134). Morwen pays Pell with an ox-hide cord and three bits (#135). Taryn is furious at the physics (#135).

**#136 to #141. South ford and outer ward.**
- Frost mind-wipes Pell: "You have paid a fair price for a fair item, dear Miss Pell" (#136). Sergeant Aldis Crewe takes ten copper bits for five skulls and lets them through as a "survey crew out of the upper scrub" (#137, #139).
- Lysandra names the Hearth & Crust, three silver a night (#139). Sylphira dubs Frost "Lord Scurcurry" (#141) and wagers ten rounds on Nora's sawdust: if he pins her shoulders for a three-count she may let him "scrub my back"; if he loses he buys her cider "until the keg runs dry" (#141).

**#142 to #145. Hearth & Crust, taproom.**
- Nora demands "a face and a name" for her hooded guest (#143). Frost shows a chubby, pale, gray-haired illusion and gives his name as "Master Scurcurry" (#144). Lysandra describes him as a lower-archives clerk with "cinder-cough" (#143).
- Nora takes "three silver and four coppers" for the attic suite (#145). She warns that "Halloway's man came through two days back asking after Mirelen ledgers" (#145).

**#146 to #178. Attic suite, morning.**
- Frost lets Taryn see his true face (#146) and redraws her containment circle into a spiral. He names the four pillars: Fractura (Destruction), Alteration, Confluentia (Probability), Claustrum (Boundary) (#150).
- He refuses to turn copper into silver ("Transmuting matter requires pulling the missing matter from ambient surroundings"), but takes a single silver coin and replicates it into a pile of roughly 300 silver coins (#153). He proposes earning cover income from quests and "dungeon delving permits" (#153). Lysandra names the D-rank "Sunken Basin" run and Guildmaster Harlan Pike (#154).
- Over breakfast he lets slip "Yeralina was my girlfriend" (#161) and "She thought I was cheating" (#163). Then he grieves, naming Mareleona, saying he never wanted anyone else for "four hundred years" (#165). He weeps for the first time "in eight thousand and three hundred years" (#167).
- While reviewing the Mirelen ledgers he finds them skimmed (#167). Taryn spots third-tier Aldermere treasury-annex shorthand (#168). The skimming runs "ten years and seven months" (#171) (Taryn guessed "fifty-eight months", #170).
- A glowing construct finds the baseline line "To the river-toll, Red Silt Marsh, forty-two copper" with a razor-scraped earlier entry (#173, #174). Taryn calculates "eighty sovereigns a season" skimmed (#174).
- Lysandra swears to take it to the high court (#174). Frost seals the ledgers into his inventory (#175).
- Lysandra splits the silver: fifty for her purse, one hundred for Morwen, the remaining hundred and fifty "stays locked in your void" (#176). Morwen and Sylphira will work the docks. Lysandra, Taryn and Frost will take the Guildhall (#176 to #178).

**#179 to #192. Lower Ward streets and Master Corve's Apothecary, noon.**
- Frost walks the streets disguised as a stooped copyist (#179). Brother Aldous posts a notice summoning witnesses of a "thaumaturgic spike of unknown order" logged at second bell on the Glass-Fissure road (#182).
- Frost whispers that a seal opening was recorded. He then senses something "very large, very angry, and very magical awakening about fourteen leagues" back along their road (#187). He later says it could arrive "in as little as two hours if it turns hostile" (#189).
- At the apothecary he haggles. Master Corve offers forty silver "for the pair" (#190) and the party finally takes seventy-five silver in worn guild coin (#191, #192). Frost exposes Corve's altered salt-tax weights (#191). He later tells Corve to forget their faces (#193).

**#193 to #209. Apothecary's Gate alley, registry scullery, attic.**
- Brother Aldous reads a bounty: fifty silver groats for reports of shattered crystal or blue-white fire, and "two gold crowns for the names of any unregistered circle-casters" (#194).
- Morwen and Sylphira leave for the river wharf (#195). Mab Fenwick offers a scullery bypass (#197). Frost uses a glamour that slides eyes off him (#198). He reappears as "Scurcurry" before Nora, who wants a word later (#200, #202).
- At Master Garrow's wicket, Taryn buys a Sunken Basin "silt-sifting" chit for three groats (#204 to #206). Frost, unseen, uses a probability nudge to lift a three-star "Marillion Gorge" writ off Garrow's blotter and into his sleeve (#205). Lysandra and Taryn notice.
- Back in the attic Frost shows the writ: reward "twenty gold coins" (#207). Lysandra explains that three stars is A-rank, acid-breathing wolves, and "a wager the Guild makes against your funeral" (#208). Frost insists on his own name indoors: "my name is Frost Stormcrown" (#209).

**#210 to #230. Attic, afternoon to dusk.**
- Lysandra proposes a cover story: salvagers found the writ in rubble (#210). Frost weathers the writ without a ripple (#213, #214). Lysandra takes it to the Salt-Eye tavern to bait Bastian Hale's lances (#214, #215).
- Alone with Taryn, Frost teaches Claustrum (#215 to #226). He rolls his sleeves back, and their knees nearly touch. She casts her first stable deflection shield (#217). He tests it with a stale crust (#219), a Fractura dart (#221) and a gust of air that ruffles her collar (#223). She builds a skim-and-offset lattice (#226). He says "I've been awake for barely a day" and tires slightly (#223, #227).
- Lysandra, Morwen and a dejected Sylphira return. The lances laughed at the writ (#228). The dockside teamsters clammed up about the ten-year-old Red Silt toll stamp (#228).
- Morwen wants to know what face Frost will wear tomorrow (#228, #230).

**#231 to #251. Attic, dusk and evening.**
- Frost lets slip two beasts, "Ga-Jousen" and "Nanturnen", that he says lived "almost ten thousand years ago" (#233, #235). Taryn notes the Tower dates the Schism at 7,140 years (#236).
- Frost swears on his honor as God-King of Fa-Anoum that no harm will come to them (#237). Morwen: "I will weigh this one... by what you do at first light" (#238).
- They eat broth in silence (#239, #240). Taryn presses him. He admits he does not know what the Schism is (#241). The elves tell him the Order's account, a war against a nameless godlike sorcerer sealed beneath the earth (#242).
- Frost describes Gal-Bator, six-legged Hun and docile Grabjoules (#243). He declares the mana "didn't thin" and that Mana Depletion comes from "a badly shaped funnel" (#245). Lysandra concludes the Tower and the Order are built on a lie (#244, #246).
- Lysandra sets rules: Taryn casts nothing in the street (#248). Frost chooses to go to the docks as himself, with the alias "Trek Gravehouse, a mercenary" (#250). Morwen accepts: "That is the fourth face" (#251).

**#252 to #253. Attic, night.** Frost beds down on three logs and Taryn's spare cloak (#252). Taryn adds a blanket (#253). Morwen takes the watch (#253).

#### Day 3

**#254 to #259. Attic, dawn.**
- Frost wakes first. The seal's drag has lifted and his body is "carved like marble" (#254). He is nearly naked under a Silver Skin wrap (#254). Sylphira and Taryn see him (#255).
- He forms a frayed mercenary jerkin (#256) and a stubble (#260). Lysandra sets the aim: "a name, what he said, and who heard him" before noon (#259).

**#260 to #267. Lower Docks and the Bilge-Hook Taproom.**
- Frost's lattice shows the awakened thing about twelve leagues away and not following them (#262).
- The drayman Hobb corrects Sylphira: the old Red Silt toll-house stood on the south bank. Its iron-stamp clerk was a half-dwarf named Corvin. Halloway's people "cleared that post two winters back" (#263).
- Corvin did not hand over the stamp. He walked out with it "the same night the post shut" (#265).
- Frost, as "Trek", plays dice with the caravan guards Kett and Brenn. He loses a copper (#266) and wins five sixes on his way out (#268).
- Hobb names the Gilded Tunneler on Cooper's Lane and a witness, "old Marrow the carter" (#267).

**#268 to #276. Cooper's Lane and the Gilded Tunneler cellar, dawn to morning.**
- Frost senses a single frightened half-dwarf inside the barred cellar (#270). Sylphira knocks with a "herring-hauler" cover (#272). Corvin pulls them in (#274).
- A runner warns that "Hale's canyon watchers" are sweeping the ward for a clerk with a stamp (#275, #276). Corvin cracks: "Hale's man paid me... coin enough to buy a house and a half" to walk the stamp out (#276).

**#277 to #282. Rear alley and cellar.**
- Frost steps out the back. Five of Hale's watchers attack. He breaks one man's elbow and knocks another out against the wall, barehanded. The other three flee (#277 to #280).
- Corvin names "Pell Ashgrove, thin man, grey at the temples, wax-sealed satchel... paid me in sovereigns" (#280). The party links the name to the tinker Pell on the south road (#280).
- They dig the oilcloth-wrapped iron stamp from under a flagstone (#280, #281). Frost produces a "clean" three-star writ bearing the Guildhall's ledger mark (#281). They plan to walk Corvin through the side scullery to testify (#282).

**#283 to #294. Wooded ridge road toward the Sunken Basin and Marillion Gorge, noon.**
- The scene facts say Corvin and the stamp were delivered through the scullery and Corvin testified to Pell Ashgrove's bribe. Both writs are stamped in Lysandra's satchel (#283).
- A moss-backed "ridge-stalker" charges Frost, who plays helpless (#285). Taryn shields, Sylphira, Morwen and Lysandra fight (#286 to #290). Morwen finishes it (#292).
- Frost stores the carcass in his spatial storage, "I'll keep the claws spotless for your auction purse" (#293). Morwen privately notes he "saw the scree before I paid for it in steel" (#294).

**#295 to #305. Upper rim and switchback into Marillion Gorge, afternoon.**
- Frost says the gorge "used to be a mountain, one of my old hunting grounds" (#296). Six armored acid-wolves flee. A thirty-five-foot black steel-scaled serpent kills the last and coils on the blue vein (#296). Frost: "Now that looks familiar" (#296).
- He drops ten paces onto the vein. He turns its strike barehanded and shears off a tooth against the crystal (#298). He vaults its sweeping tail (#300).
- He draws a "sword of nothing", a black slit that kills the mana in its neck vein. The serpent survives but is heavy (#300, #301). Taryn: "It just stopped it being magic. Where did the mana go?" (#301). Lysandra: "it does not go unsaid past Bellford's gate" (#301).
- Sylphira kills the serpent with a mace under the jaw (#303). Frost stores the carcass. "As for the light... let's just say that happens. Sometimes" (#304).

**#306 to #323. Dry shelf clearing above the gorge, dusk and midnight.**
- Frost tells Lysandra the hides are "all yours" and only stored (#306). He compliments her: "considerably harder to look away from" (#308). She admits "I keep waiting for the invoice" (#309). He answers "No invoice, Lysandra" and uses her first name (#310). She accepts a seat by the fire (#313).
- He makes a clay kettle and cups (#314), steeps tea, and gives Morwen a cup (#315). He will take the middle watch (#314, #315).
- At midnight Frost joins Morwen on the cliff edge (#318). She admits: "Ten years I've kept those three breathing" (#319). He offers her an hour off. She removes a gauntlet, explains the scar, and lets him hold the watch while she dozes (#321 to #323).

#### Day 4

**#324 to #331. Camp and blue crystal seams, dawn and morning.**
- Frost keeps watch all night. Morwen sleeps straight through (#324, #325). Taryn asks where the kettle's shape comes from. Frost: "My head holds the shape; the clay just stops arguing" (#326).
- At the seams Lysandra assigns Frost to sacks (#327). He says "I thought I'd earned chisel duty" (#328). Lysandra promises tea at the Hearth and Crust, her coin, his choice of table (#329). He chooses the corner table by the window (#330).
- He eases the vein under Taryn's hand (#330, #331). Sylphira cuts the first clean slab (#331).

**#332 to #337. Rim fork, ridge spine, Sunken Basin third shelf, afternoon.**
- They take the east fork toward the Sunken Basin (#332 to #334). The basin is a two-hundred-foot stepped sinkhole (#335). Lysandra "owns the slip" that she asked an eight-thousand-year-old which road led east (#335).
- On the third shelf Morwen finds six dead men in mail who killed each other (#337). A pale gold-white humming shield sits among them (#337). Each elf feels its pull, then chooses to sell it (#337).

**#338 to #339. Rim above the basin.**
- Frost names it "a Celestial's buckler", forged by "cruel, uncaring bastards who treated mortals like livestock until we broke their teeth in" (#338). He wraps it in canvas (#338).
- A Scripture Order waystone stands a mile along the trail (#339). Taryn is shaken that the Order's "benevolent Celestials" were called livestock-keepers (#339). Lysandra: "not one word of Celestials past that door" (#339).

**#340 to #343. Bellford Adventurer's Guildhall, dusk.**
- The gate-vendor takes Frost's coin for two cups of cider (#341). Pike clears both writs and weighs the crystal: "That's honest crystal" (#341). He asks about the canvas bundle. Lysandra, Taryn and Morwen deflect it as "salvage under dispute" (#341).
- Frost slips out to the alley and drops the serpent and a "crawler" on a mud-streaked timber cart he makes from dust (#342). Pike values the hide at "forty Silver the foot" and puts the haul at "two hundred Gold... nearer three" (#343). He orders a closed ledger entry under House Mirelen's seal (#343). He will walk to the Hearth & Crust himself (#343).
- Lysandra says the serpent and crawler "came off the Sunken Basin shelf under my seal" (#343). The transcript ends at the yard door.

### Where things stand now (as of #343)

- **Place, day and time.** Day 4, dusk, the yard and ledger room of the Bellford Adventurer's Guildhall, Lower Ward (#342, #343).
- **Present.** Frost, Lysandra, Taryn, Morwen, Sylphira and Harlan Pike (#342).
- **Frost.** Calm and warm. His body is restored but his magic is only partly back ("still scraping the bottom of the barrel", #285). He is carrying nothing visible. His inventory holds the Mirelen ledgers (#175) and, as far as the text says, 150 replicated silver (#176). Pike's cart now holds the two carcasses. He has promised Lysandra an hour at the Hearth & Crust, Sylphira a lesson and two ciders, Taryn a lattice demonstration behind a bolted door, and Morwen the watch tonight (#340).
- **Lysandra.** Brisk, with an undercurrent of embarrassment and warmth (#329, #331, #343). She holds both stamped writs (#283, #284). She took Corve's seventy-five silver into her overskirt (#192); later spending is not itemised. She has told Pike she will "sign the tally myself" (#343). She set two silver groats on the counter (#341).
- **Taryn.** Flustered and thinking about the seam, her notebook and the buckler's geometry (#339, #341). She holds the Sunken Basin drainage chit (#206, #341).
- **Morwen.** Keeps the canvas-wrapped Celestial buckler. She lifted it to her shoulder and will stand inside the ledger-room door (#341, #343). She has told Frost "After the second bell. Then you take it [the watch]" (#341).
- **Sylphira.** Bruised ribs, not cracked (#292). She is eager for the lesson "tonight", "after her ladyship's window hour" (#341).
- **Just done.** They cleared the Marillion Gorge writ and the Sunken Basin cover writ (#341), harvested blue crystal, delivered the serpent and ridge-stalker carcasses, and found and wrapped a Celestial buckler.
- **About to do.** Lysandra's corner-table tea with Frost, then Sylphira's lesson. Pike's ledger room and assay (#343). A buyer for the buckler (#337, #340).

### Open promises, debts, wagers and plans

Lysandra and Frost
- **Frost to Lysandra: help, "Fidem do".** Made at #100, mutual at #103. Frost: "I will do my best to assist you." Not discharged. Her need is still 20,000 silver sovereigns within thirty days (#9, #97); no later turn updates the count.
- **Lysandra to Frost: tea.** "Tea at the Hearth and Crust, my coin, and you may choose the table" (#329). Frost chose "corner table by the window" (#330). Restated #340 and #343 ("has waited long enough for its tea"). Not yet paid.
- **Frost to Lysandra: Pike's payout.** Pike's value for the hide is "two hundred Gold... nearer three" (#343). Lysandra's voucher is to be "in Gold and Silver" (#343). Not yet paid.
- **Frost to Lysandra: the claws and hides.** "I'll keep the claws spotless for your auction purse" (#293). "The serpent's hide, the ridge-stalker—all of it is yours" (#306). Delivered to Pike's cart (#342).
- **Lysandra's early claims.** The five crossbows as "your very first tax payment" (#27). Frost refused to be bound by her contract (#42, #64) and no terms were signed.

Sylphira and Frost
- **Sylphira's drinks.** Frost "owes me a drink" (#5). "A round of spiced cider at the first tavern inside the south gate" (#79). "Three mugs of cider at The Hearth & Crust" (#81). "Four tankards" (#117, #119). "Five tankards" (#123, #125, #127). "Two ciders" for the serpent kill (#303). Frost then says "You owe me two ciders" (#304) and Sylphira accepts "put it on my tab" (#305). Later "two cold ciders at the gate" are sworn (#339). At #341 a vendor sells Frost two cups at the western arch and Sylphira says "Two ciders collected, that's a debt paid".
- **Sylphira's lessons.** The fourfold rush (#79, #81); the hexagon counter (#93, #240); wrestling lessons (#120, #121); a one-on-one footwork lesson "tonight... after her ladyship's window hour" (#340, #341). Morwen set "after we clear Bellford's gate" (#240). The lesson is not given.
- **The sawdust wager.** Ten rounds in Nora's sawdust, shoulder pin for a three-count against his cider (#141, #160). Not played.
- **A certificate in ink.** Sylphira and Taryn asked for "a certificate" (#292, #294). Frost: "a spiced skewer at the next inn" (#293). Not delivered.
- **Skewers.** Sylphira said she would buy "five peppered eel skewers" with the minted copper and have Frost carry the grease paper (#139). Not shown.

Taryn and Frost
- **Lesson and equations.** Frost owes Taryn field equations and runes (#31, #45, #95, #143). He gave the cutter circle (#44), the spiral (#150) and the Claustrum curves (#215 to #226). Still owed: the alarm loop "nexus coupling" (#95, unmet) and the probability gradient (#143, unmet). New promise: "I'll show you how that lattice actually sits" behind a bolted door (#340).
- **Ink.** Taryn bills Frost "four coppers an ounce" (#178, #292, #294). Not paid.

Morwen and Frost
- **Oath of obedience.** Morwen swore "obedience until Bellford's south gate" (#79). They have left and re-entered Bellford. Not otherwise settled; no later turn restates it.
- **Watch.** Frost took the middle shift (#314 to #316) and kept Morwen's watch (#324). Tonight: "Tonight, once the gates close behind us, let me handle the watch" (#340). Morwen: "After the second bell. Then you take it" (#341).
- **First-light oath.** Frost swore on his honor as God-King not to let harm befall them (#237). Morwen will weigh it "by what you do at first light" (#238). Later events (#277, #285 to #303) are the evidence; Morwen has not said she judges it met.
- **Morwen's earlier terms.** "You mind my flank, you swallow your tongue when the watchmen ask for papers" (#63).

Plans still open
- **The Red Silt fraud.** Take the "scraper's mark" to the high court (#174). Morwen will find "who was collecting the Red Silt toll" (#174). Corvin has testified to Pell Ashgrove (#283 facts). No court step is shown.
- **The buckler.** Wrap it, sell it behind a bolted door to "a buyer who pays before he asks names" (#337, #340). Keep it "strictly unmentioned" in public (#340 facts).
- **Pike's closed ledger entry.** Written "in his own hand" with House Mirelen's seal; assay pending (#343).
- **Pike's "walk over to the Hearth & Crust himself"** (#343).
- **Nora's question.** "My taproom, after your petition's stamped, and bring your arithmetic... a question or two about a man who can smell ink" (#202). Not shown.
- **The weathered writ plan.** The Marillion Gorge writ was weathered (#213) and used to claim the Gorge run. The bait plan at the Salt-Eye failed (#228).
- **Garrow's tally-board.** Showed or would show "one writ short before the second bell" (#208). Not later resolved.
- **Registry fee.** Lysandra spoke of paying "Pike's registrar seventy silver groats to certify you" (#197). Not shown.

### Secrets and who knows them

- **Frost's identity.** In public he is "Master Scurcurry", an indentured lower-archives clerk (#143, #144). Known to Nora, Maud, the toll sergeant and Corve in that form. Frost's real face is known to the four elves (#146). Nora is suspicious (#145, #186, #201, #202). Corve thinks him a "magistrate's hound" (#192) and was told to forget the faces (#193).
- **Trek Gravehouse.** The docks alias (#250). Known to Hobb, Kett, Brenn, Corvin and the watchers as "Trek" or "a drover" (#263 to #280). The watchers saw him break two men (#277, #278).
- **God-King and Yeralina.** Told to the four elves at camp and in the attic (#58, #64, #161 to #167). Not told to anyone else. Heretical to the Scripture Order (#61, #160).
- **Mana never thinned.** Frost told the four (#245). Lysandra reads it as proof the Tower and the Order lie (#244, #246). Kept in the attic.
- **Taryn's new circles.** Hidden by Lysandra's order (#248). Taryn used them openly on the ridge (#286, #288) with no outsider present.
- **Antimagic.** Seen by the four on the gorge vein (#300). Frost has not explained it (#304). Lysandra demands an explanation before Bellford (#301). Pike was not told.
- **The pocket dimension.** The four know. Pike and the public believe a timber cart; Frost told Pike a "heavy cart" story (#342, #343).
- **The hexagon shield.** Known to the four after #25. Sylphira tested it (#92).
- **Frost faked weakness on the ridge.** (#285, #289 internal.) Morwen noticed his old-soldier stillness (#290, #294).
- **The mountain eruption.** Frost caused it (#122), apparently unknown to the elves. Nobody mentions it later.
- **The stolen writ.** Lysandra and Taryn saw Frost take it (#205 to #208). Morwen and Sylphira learned later (#228 to #230). Garrow does not know who took it (#206).
- **Cover for the badlands.** Lysandra told Aldous they walked only "four leagues of ruts, two insolent toll-reeves" (#195). The ledgers sit in Frost's inventory (#175).
- **The vault's true origin.** The summer home (#14, #56, #165). Only the party know.
- **Frost's mind-wipe of Pell the tinker** (#136) and Corve (#193).
- **What the buckler is.** Known to Frost and the four. Pike and others do not know (#341, #343).

### Threats, clocks and unanswered questions

- **The charter clock.** Thirty days at #9. Restated at #57, #97 and #103 ("thirty brutal days") and implicitly #174 ("before the month turns"). No turn updates the count after Day 1. By Day 4 an unstated number remain. Nora's warning: "that charter clock's ticking faster than you think" (#145).
- **Halloway.** Sending men after the Mirelen ledgers (#145). Behind a long fraud (#172 to #174). Morwen thinks "an entire ministry was in on the butchery" (#172).
- **Bastian Hale and the Cabal.** Scene facts name "cabal watchers" expecting a "freed Celestial" (#12). Hale's lances laughed at Lysandra (#228). Hale's watchers hunt Corvin; the three survivors said "Hale hears about everything" (#280). Pell Ashgrove is Hale's agent (#280).
- **Vess's crew.** The two men Frost broke are called "Vess's boys" (#278). Vess knows what Frost did on the rim (#27).
- **The Scripture Order inquiry.** The notice names the Glass-Fissure crags (#182). It offers fifty silver groats and two gold crowns for circle-caster names (#194). A "writeman" bought registry paper (#202). Corve warned the party out "before the second bell" (#192).
- **The Mage Tower annex** two alleys north of the Guildhall (#178). A "third-tier outrider patrol" (#61).
- **The thing waking about fourteen leagues away.** First sensed at #187 and never identified. Taryn's guess is "eight leagues" (#184). Later "twelve leagues" (#262) and "fourteen leagues" again (#328). Frost says it is "too far for me to recognize" (#187). He fears two hours (#189). Nothing visible has reached Bellford by #343.
- **The dim vein in Marillion Gorge.** Frost's blade removed mana from a mile of wall (#303). Taryn warns "the wall's still trying to refill a hole that has no bottom" (#303).
- **The acid-wolves.** Five survived and fled over the ridge (#297).
- **The mass of gold-white relic iron.** "Something this loud will bring half the Tower and every mercenary lance in the Shattersea down on whoever carries it" (#337).
- **Why Ga-Jousen, Nanturnen and Celestials?** Frost's slips (#233, #235, #338). Taryn is troubled by the chronology (#236, #240).
- **Who "lost the map"?** Frost: "Somebody just lost the map. Or hid it" (#245). Lysandra: "a leash... is the point" (#246).
- **Who made the wolves?** Taryn: "Mutations don't come from abundance. Something downstream is shaping it" (#295). Not answered.
- **"Same as your grandfather."** Frost's remark to the serpent (#298). Never explained.
- **The unrecovered six dead men** (#337). No one reports or buries them in the transcript.
- **The silt-crusher's glands.** Four or six glands sit in Morwen's pouch (#50, #112 facts) and were rated at eighty silvers. What was sold at Corve's was "Crag-brute" glands (#190). What happened to the silt-crusher's glands is not stated.

### Hard facts stated in the text

- **Opening.** Time asleep: "eight thousand years" (#1, #9), "eight thousand and three hundred years" (#167). Distance to Bellford from the vault: "a day and a half" (#1, #51).
- **Frost's age and history (conflicting).** "twelve thousand years / millennia" (#14); Sylphira "over twelve thousand years old" (#67); Frost "over twelve thousand years ago now" (#227). "three and a half thousand years after the War of Elune" (#64). "the four thousand before it" (#76). Ga-Jousen and Nanturnen "almost ten thousand years ago" (#235). "Four thousand years between that war and the obelisk" (#338). He has "been a soldier... around a thousand years" in a party (#128). "I never wanted to have anyone beside her for four hundred years" (#165).
- **Schism.** "seven thousand one hundred and forty" years ago (#9, #236, #242). Yeralina "dead for over seven thousand years" (#9). Tower orthodoxy has taught the barrier polarity "reversed for seven hundred years" (#39).
- **Realm, names and spellings.** Fa-Anoum (#10 and often); "Fa-Amoun" (#64, #75, #117, #125). Realm: Sarenth (#11); kingdom Aldermere (#12). Tiriath strait (#11), Shattersea (#9), Gray Sinks (#242).
- **Ages and ranks.** Lysandra is 118 (#15). Taryn is D-rank (#11). She says "eighty years" of examiners (#41, #45) and was tested at fourteen (#41). She was paid "five copper bits a day" (#41). Morwen "a decade" in the execution yards (#5). Pike: hazel eyes (#156).
- **Mirelen facts.** 30 leagues of eastern border march for four centuries (#97). Father fell at the Red Silt Crossing (#97). Charter forfeit in thirty days unless 20,000 silver sovereigns (#9, #97). Payable to "the Bellford guild registry" (#97). Eight years since (#97, #101).
- **Fraud.** Ten years and seven months (#171), "one hundred and twenty-seven months" (#174). Taryn first said "fifty-eight months" (#170). Eighty sovereigns a season (#174). Scraped line: "To the river-toll, Red Silt Marsh, forty-two copper" (#174).
- **Calendar.** 30-day months, 7-day weeks, 12 months (#171). Halloway title: "Commissioner" (#11), "Lord" (#13), "Royal Commissioner" (#97), "High Commissioner" (#49).
- **Magic pillars.** Fractura (Destruction), Alteration, Confluentia (Probability), Claustrum (Boundary Law) (#150). Frost's output "about a tenth" (#62). Buff: about four times, six hours (#38).
- **Creatures.** Silt-crusher "forty stone" (#35); Sylphira "four-ton" (#39). Crag-Trolls nine; lead bull "eight hundred pounds" (#111); Frost's estimate "two to three hundred pounds" (#112). Ridge-stalker: Taryn "Four hundred pounds" (#286) and "a hundred stone" (#294). Serpent: thirty-five feet (#296). Hun: house-sized, six legs; Grabjoule: cart-sized (#243).
- **Food.** 2 biscuits to 32 loaves; jerky to 16 steaks (#52). 10 skins of cider (#54).
- **Crossbows.** "five loaded stirrup-bows" teleported (#26, #27). Pocketed "all five" (#28 facts); narration and Frost say "four" (#29, #30, #31, #33). Sylphira still carries one (#29, #33, #133).
- **Value of bows.** Lysandra: "thirty silver sovereigns apiece" (#27). Vess: "five hundred silvers' worth" (#27).
- **Bolt.** "four-ounce squarehead" (#19); "eight-ounce squarehead" (#23).
- **Ward mass.** Sylphira: "four hundred thousand tons" (#11); Taryn: "forty thousand tons of shear" (#13).
- **Sulfur glands.** "eighty silvers" (#39, #43, #45, #47, #53, #117, #119, #188). Lysandra: "twenty pieces of silver" for the second bull's nodes (#119). Corve's offers: "Forty silver for the pair" (#190), Lysandra asks "Eighty", Frost counters "eighty-five" (#191), final "Seventy-five" (#191, #192).
- **Distances (Bellford).** "twenty leagues" (#25, #27, #67); "four miles of open scrub" to wagon ruts (#45); "a league south" (#47); "thirty miles" (#83, #85, #123, #125); "Half a league ahead" (#129); "four leagues of ruts" Lysandra's cover (#195). Crossroads patrol "four leagues south" (#61, #83) and "five leagues" (#83). Outrider post "three leagues" (#67).
- **Awakened thing.** Taryn "eight leagues" (#184, #186). Frost "fourteen leagues" (#187, #188, #328). "twelve leagues" (#262). Lysandra "less than twenty leagues" (#190). Arrival: "two days" (#188), "two hours" (#189).
- **Tolls and coin.** Carter: "Two coppers an axle, three a head for armed folk" (#131). Sergeant: "two copper bits a skull" (#137). Ten bits paid for five (#137). Nora: "Three silver and four coppers" (#145). Pell: "Two bits for good leather lace, or three" (#133). Mab: two coppers (#197). Garrow: "Two groats on top of the stamp" (#204); the party paid three groats (#206).
- **Silver pile.** "roughly three hundred" silver (#153, #154, #174, #208, #218). Distributed: Lysandra 50, Morwen 100, 150 in Frost's inventory (#176). Morwen took twenty (#156); Lysandra "a handful" (#156).
- **Corvin's bribe.** "a house and a half" in coin (#276), paid in "sovereigns" (#280).
- **Pike's valuation.** "hide at forty Silver the foot, glands by the ounce... two hundred Gold... nearer three" (#343).
- **Inquiry bounty.** "fifty silver groats" for reports; "two gold crowns" for circle-caster names (#194). "three hundred gold pieces in royal blood-bounties" for a heretic (#61).
- **Attic.** "three narrow rope-beds" (#147) vs "a straw-ticked bed" (#208). "three free rooms" (#146).
- **Hearth & Crust.** "two turnings off the guild square" (#139); "fifty paces past the cooperage" (#141).
- **Apothecary, Salt-Eye, Guildhall.** Apothecary's Gate "thirty paces from the Guildhall arch" (#176). Mage Tower annex "two alleys north" of the Guildhall (#178). Salt-Eye "two streets down" from the inn (#214).
- **Bellford landmarks.** Cathedral of Saint Vaelen (#182). Cathedral gong "fourth stroke toward noon" (#154); "fifth stroke of the midday bells" (#174).
- **The vault.** "twenty leagues of badlands" (#25).
- **Frost's inventory.** Contains ledgers (#175), a ridge-stalker (#293), a serpent (#304), formerly crossbows (#28); stated as "about the size of a continent" (#30).
- **Serpent hide** "forty Silver the foot" (#343).
- **Number of dead in the basin:** six (#337).
- **Sunken Basin:** two hundred feet deep (#335).
- **Morwen** has kept the three alive "ten years" (#319, #327).
- **Day-four trek.** Ridge spine "better part of an hour" (#335).
