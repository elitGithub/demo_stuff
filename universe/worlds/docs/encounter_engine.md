You cannot rely on an LLM to do statistical math or honor percentages like "90% women, 10% men" on its own. Language models predict probable word sequences—they do not run a probability distribution over a crowd of 42 background people. If you write "mostly women", the model sees "men" and "women" as equally valid tokens to generate whenever it needs a random passerby.  
To enforce exact demographic ratios or specific background counts (like 40 women and 2 men), **move the probability roll out of the prompt and into your deterministic JavaScript engine.**

### **1\. Roll Ratios in Code, Inject Concrete Entities**

Instead of asking the LLM to maintain a 90/10 ratio across turns:

* **Compute the demographic roll in JS** whenever an encounter or walk-on triggers (e.g., Math.random() \< 0.90 ? 'female' : 'male').  
* **Give the LLM a concrete, pre-rolled manifest** instead of a statistical rule. You already have encounterRoll.slots in Director.mjs—extend that exact mechanism to background ambiance and walk-ons.  
* **Translate ratios into explicit visual anchors:** If the scene has 40 women and 2 men, put that exact spatial breakdown into \<scene\_state\> and \<direction\>:  
  * *Bad:* "Crowd is 90% women, 10% men."  
  * *Good:* "Sparse crowd (\~40 female shoppers scattered across the atrium; only 2 men visible near the far escalator). Any new interaction or walk-on must be female unless explicitly rolled."

### **2\. Separate "Background Scenery" from "Interactable Agents"**

When you tell an LLM "there are 42 people in the mall", it treats all 42 as potential speaking NPCs.

* **Lock background crowds as non-speaking scenery:** Tell Narrator that un-slotted background figures are silent visual texture only (e.g., *"distant shoppers browsing racks"*), never speaking or approaching the player.  
* **Gate every speaking/approaching NPC through Director:** Only an NPC explicitly instantiated by Director (using your 90/10 JS roll) is allowed to speak, make eye contact, or enter the immediate scene.

### **3\. Why This Works (And the Trade-Off)**

* **Why it works:** LLMs are terrible at following abstract statistical constraints ("90% X"), but they are very good at rendering concrete stage directions ("Three women chat by the fountain; a lone man checks his phone by the exit"). By doing the math in code and handing the LLM a pre-rolled cast sheet, the model never has to guess who is in the room.  
* **The trade-off:** You have to track a lightweight crowdProfile or ambientSlots object in your scene state when the player enters a new location so the numbers stay consistent from turn to turn (e.g., so those 2 men don't multiply into 10 men three turns later).