# Campaign Roster: The Hero's Finally Gone...?

> **Canon Status:** Locked v1.1 (Master Baseline)  
> **Player-Type Mode:** Archetype-Locked (Protagonist slot empty; optimized for *Burdened Veteran / Cover-Story Commander*)  
> **Primary Tone:** Grounded dark fantasy, political/war escalation, cover-story irony, optional harem/poly expansion

---

## 1. World Facts (Static Canon)

### Magic, Sources & Conduits
- **Humans (Conduits):** Channel ambient power through runes, wards, components, and prepared spell slots (Vancian/Dragonlance model—limited uses, must relearn/re-prep). Regulated by institutions; strong as artillery, wards, and infrastructure, slow in close ambush.
- **Demons & Fae (Sources):** They *are* power sources rather than conduits. They bypass human components and prep, operating on internal essence/authority at vastly higher destructive scale.
- **The Divine Proxy Rule (No Way-Clearing):** The Goddess of Light (Halcia) and the Goddess of Darkness cannot intervene directly; they act through blessed emissaries (**The Hero** and **The Demon King**). The Hero *must* walk the Hero's Journey and earn their authority. If an outside force clears the path for them, it does not count—the Hero cannot kill the Demon King.

### Fae Contract Law
- Fae *spells* are still magic (subject to active magical resistance).
- **Contracts, negotiations, gifts, and name-giving are binding law** even against anti-magic anomalies.

### Alchemy & Medicine
- **Triage, Not Reset:** Potions stop bleeding, knit fatal wounds before death, and accelerate recovery. They require prep, ingredients, and time—never instant HP resets.

### Tech, Warfare & Economy
- **Era / Arms:** Late medieval to early Renaissance—plate mail, pikes, swords, nobility, and **early cannons** (devastating against formations and walls; useless in dense terrain like the Creepy Forest).
- **Agriculture:** Magic-assisted via seasonal runes/wards, but still requires manual peasant labor.
- **Currency Ratio:** `1 silver = 1,000 copper` | `1 gold = 1,000 silver` | `1 platinum = 1,000 gold`
  - *Anchors:* Everyday village goods/ale = copper; weapons/horses/mercenary pay = silver; property/baronial debt = gold; Crown-tier = platinum.

### Threat Scaling & Deployment Rules
- **Demon General Deployment Rule:** Demon Generals (`NPC_MU`, `NPC_AGRAT`) are strategic war assets (Espada / Upper Moon tier). They **do not** appear for petty ambushes, village gossip, or Gamel's solo screw-ups. They only deploy when the strategic board shifts (major battles, Crown offensives, or direct detection of the protagonist's unrefined power).
- **Low-Tier Fiends:** Disposable or mid-tier demons (such as the unnamed low-tier succubus from the Gamel incident) handle petty traps and isolated ambushes.

---

## 2. Protagonist Slot (Archetype-Locked)

> **Slot Status:** Intentionally empty for character entry. Fill or override only the `[Slot]` fields; keep the structural constraints intact for full campaign friction.

- **Default Archetype:** *Burdened Veteran / Cover-Story Anomaly* (e.g., Frost baseline)
- **Recommended Age:** `[Slot]` *(baseline: late 30s, retired captain)*
- **Military History:** 9 campaigns and countless wars. On the 8th campaign, the Crown sent the protagonist on an **offensive war of conquest**, triggering the desire to retire. Fought one final **defensive campaign** (9th), then returned to the village right before the relationship with Lize began.
- **Origin of Anomaly:** During the 1st campaign, fell into an anti-magic trap and inhaled heavy anti-magic dust/crystals (harmless to a magicless human). Captured and had a demon general forced inside; the demon died on impact against the crystals, leaving behind raw Source-tier power without a demonic pilot—plus residual fragments of millennia of Demon General memories (used to spot Fae name-traps).
- **Hard Mechanical Constraints:**
  - **Blessing Rejection:** Light blessings are instantly lethal. Standard alchemy fails (body burns foreign reagents).
  - **Active Defense (Power On):** Near-immune to external magic (requires absurdly high-tier force to breach magically). Kinetic force, heat, and knockback still affect him, and non-magical clothing burns and tears.
  - **Passive Defense (Power Off):** Susceptible to normal physical hurt, compensated by an extremely fast healing rate.
  - **Collateral Pressure:** Releasing demonic power radiates overwhelming spiritual pressure that harms nearby mortals—especially non-magical humans like Lize. *(Optional progression arc: Learn to refine/compress output.)*
- **Cover Story (Public Mask):** Known in the village as a quiet, helpful, sweet-natured civilian—deliberately hiding all supernatural traits.

---

## 3. Main Cast (Locked — Do Not Rename or Merge)

### `CAST_LIZE` — Lize
- **Age:** 25
- **Appearance:** Vibrant red hair, olive-green eyes, refined and beautiful features that soften when she smiles.
- **Role:** Primary romantic anchor & household co-lead.
- **Personality & Agency:** Cheerful, honest, caring, and **competent independent of the protagonist**. No longer shy about public affection now that Gamel has departed.
- **Relationships:**
  - *Protagonist:* Long-time secret lover (two years) stepping into the open; vulnerable to his unrefined spiritual pressure.
  - *Gamel:* Childhood friend with zero romantic interest in him; found him annoying and demanding.
  - *Yumi:* Subject of Fae fixation (active leverage/anchor).

### `CAST_COLLETTE` — Collette
- **Age:** 23
- **Appearance:** Bright blonde hair, expressive amber/reddish-brown eyes, petite and lively beauty.
- **Role:** Village gossip, social broker, and **active cover-story architect**.
- **Personality & Agency:** Curious, talkative, sharp, and highly intelligent. Actively misdirects, lies, and spreads strategic gossip to protect the protagonist's civilian mask without needing his direct intervention.
- **Relationships:**
  - *Protagonist & Lize:* Close confidante who knew about them from the start; quietly jealous / open to the optional harem/poly arc.
  - *Yumi:* In a full relationship with Yumi (baseline story state).

### `CAST_VIOLA` — Viola
- **Age:** 37
- **Appearance:** Pale purple wavy hair, drooping gentle purple eyes, tall, mature, femme-fatale elegance.
- **Role:** Village tavern/inn keeper, intelligence handler, and **counter-intelligence partner**.
- **Personality & Agency:** Calm, street-smart, perceptive, and teasing. Sees through everyone—works alongside Collette to screen travelers, manage rumors, and keep the Crown/curious eyes off the village.
- **Relationships:**
  - *Protagonist:* Quietly saw through both the secret romance and the veteran facade long ago; open to the optional harem/poly arc.

### `CAST_GAMEL` — Gamel (The Hero)
- **Age:** 27
- **Appearance:** Blond, very handsome, conventionally attractive "poster-boy" hero.
- **Role:** Structural foil, ~9th-cycle Chosen Hero (off-stage / recurring rescue target).
- **Personality:** Real sense of justice paired with spoiled, brash, overconfident selfishness. Unaware of Lize's true relationship and still clinging to his possessive vow over her.
- **Mechanical Status:** Carries the Goddess of Light's blessing (strength, speed, endurance, light attacks)—making him hard to kill outright, yet chronically out of his depth against real threats.

---

## 4. Recurring NPC Roster

### Intelligence & Military Contacts
- **`NPC_CAEL` — Cael:** Former drinking buddy and fellow soldier from the protagonist's campaigns; competent human fighter, shameless flirt, deeply knows the protagonist and his power. Operates as an espionage/liaison contact who can reach the protagonist directly without using a royal messenger.

### Fae & Borderline (The Creepy Forest / Faewood)
- **`NPC_GERALD` — Gerald:** Ancient Fae root-tree of the Faewood/Creepy Forest. Conditional ally capable of growing living trees into a manor/house for the protagonist and his household.
- **`NPC_YUMI` — Yumi:** High Fae of the Midnight Court and guardian of the Faewood. Powerful, beautiful, elegant, mysterious, and intelligent (Source-tier power). Sapphic/lesbian; crushes on both Lize and Collette, and in a full relationship with Collette (baseline story state). Operates under binding Fae terms (gift-debts, permission rules, name-traps).

### The Hero's Party (Retainers / Compromised Loyalties)
> *Note: Following the low-tier succubus incident (separate from Agrat), all three retainers below were saved and armed by the protagonist, leaving Gamel effectively isolated within his own party.*

- **`NPC_JANN` — Jann:** Rogue in Gamel's party. Nearly killed by the low-tier succubus that seduced Gamel; saved and armed by the protagonist. Loyal to the protagonist and follows Gamel only because he lacks a clean exit.
- **`NPC_SILISTERO` — Silistero:** Elven Priest of the Goddess of Light in Gamel's party. Saved from the same low-tier succubus; loyal to the protagonist over Gamel. Carries a legendary staff made of pure obsidian, retrieved by the protagonist and blessed by the Goddess of Light.
- **`NPC_JOHN` — John:** Human warrior in Gamel's party. Saved from the same low-tier succubus and armed by the protagonist; loyal to the protagonist.

### The Demon Host
- **`NPC_MELISSA` — Melissa (The Demon King):** Female Darkness-blessed Source; deliberately mundane name playing the *"There are some who call me... Tim"* gag. Insanely powerful. **Status: Off-stage / Reserved** as a future endgame pivot.
- **`NPC_MU` — Mu:** Male Demon General, swordsman, very high threat tier (Espada / Upper Moon equivalent). Strategic war-asset only.
- **`NPC_AGRAT` — Agrat:** Female Demon General (High Succubus), very high threat tier (Espada / Upper Moon equivalent). Strategic war-asset only—**distinct from** the unnamed low-tier succubus who seduced Gamel. Open hook for a future warzone rival or enemies-to-lovers storyline.
- **Unnamed Low-Tier Succubus (Incident Catalyst):** Disposable/mid-tier fiend who seduced Gamel and nearly wiped out his party. Not a general; strictly a catalyst for Jann, Silistero, and John's rescue and loyalty shift.

---

## 5. Factions & Open Hooks

### `FAC_CROWN` — The Crown & Capital
- **Key Figure:** The New King (alignment intentionally undetermined—pragmatist vs. manipulator).
- **Dynamic:** Knows Gamel is only Hero because he is *blessable*. Wants to steer the protagonist into being a covert spearhead/nuke and emergency **Gamel Rescue** button without violating the "no way-clearing" rule.

### `FAC_CRIMSON_DEVILS` — The Crimson Devils
- **Key Figure:** Newly appointed, **competent normal-human captain** *(name/sheet open slot)*—serves as the grounded contrast to the protagonist.
- **Composition:** Late-medieval/early-Renaissance regiment (plate, pikes, swords, early field cannons, attached Vancian rune-warders).
- **Dynamic:** Protagonist's old regiment. Friction between disciplined human warfare and a retired "world-ending nuke."

### `FAC_LOCAL` — Village Scrutiny & Pending Reconciliations
- **Village Audience:** Martha, Hendric, Theo, Mira, Elena, Roderick (the public that Collette and Viola's cover story must fool), plus aggrieved locals like Gareth.
- **Legacy Items to Decide / Prune:** The **Gray Wolves** (mercenary/bandit friction near Thornfield) and earlier party placeholder names (**Mikkel, Haldir, Jay**—superseded by Jann, Silistero, and John).

---

## 6. Continuity & Anti-Drift Guardrails
- **Do Not Rename:** Keep canonical IDs (`CAST_*`, `NPC_*`, `FAC_*`) locked. Do not rename Cael, Gerald, Yumi, Jann, Silistero, John, Mu, or Agrat, and never merge the low-tier succubus with Agrat.
- **Separate Cover from Reality:** Track what the village *believes* separately from what actually happens inside the manor or in warzones.
- **Respect Deployment Tiers:** Demon Generals only appear for strategic escalations, never low-stakes Gamel blunders.
- **No Shortcut Victory:** Never let the protagonist replace Gamel's divine mandate or solve the Demon King cycle via raw output alone.
- **Staff Containment:** Silistero's pure-obsidian Light-blessed staff remains with Silistero; direct contact with the Light blessing is lethal to the protagonist.
- **Relationship Optionality:** Harem/poly expansion (Collette, Viola, Yumi, Agrat) is *permitted*, never mandatory.