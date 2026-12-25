Here is a clean Markdown specification file you can use as a blueprint to tighten your Director → Narrator pipeline, along with how OpenRouter handles sampling parameters like temperature and min\_p.

# **Roleplay Engine Architecture & LLM Control Spec**

## **1\. Core Design Principles**

> 1. **Single Responsibility per Call:**  
   * **Director** \= State machine & beat router (outputs structured tags/JSON only; zero prose).  
   * **Narrator** \= Scene renderer (outputs grounded prose only; zero state management).  
> 2. **Positive Framing Over Negative Lists:**  
   * Replace long NEVER ... rules and WRONG / RIGHT examples with positive camera/POV rules. Mentioning forbidden actions primes the model to generate them.  
> 3. **Immutable Prefix, Volatile Suffix:**  
   * Keep static system prompts, campaign premise, and core rules identical across turns to maximize KV/prefix cache hits. Place per-turn state and beat instructions near the bottom of the prompt where attention is strongest.  
> 4. **History Hygiene:**  
   * Never feed malformed XML/HTML tags, mid-thought glitches, or agency-violating lines back into history or this\_turn. LLMs treat prior assistant turns as binding style examples.

## **2\. Stage 1: Director Specification**

* **Goal:** Compute state transitions and issue concise beat instructions.  
* **Recommended Sampling:** Deterministic / low-entropy (temperature: 0.2–0.4, top\_p: 0.9). You want reliable schema adherence, not creative prose.  
* **System Prompt Scope:**  
  * Role definition \+ strict tag schema.  
  * State transition rules only (when scene changes, who is present vs. remote, NPC lifecycle tags, encounter acceptance).  
* **User Prompt Layout (Top to Bottom):**  
  1. CAMPAIGN PREMISE & STYLE NOTES (static)  
  2. CURRENT SCENE STATE (JSON: location, day, time, active cast/NPCs)  
  3. GLOSSARY (matched canon entries only)  
  4. RECENT TURNS (short sliding window, e.g., 4–6 turns)  
  5. ENCOUNTER ROLL & CURRENT TURN INPUT (bottom anchor)  
* **Output Contract:**  
  * Only valid XML-like tags (\<scene\>, \<situation\>, \<present\>, \<remote\>, \<encounter\>, \<pacing\>, \<narrator\>, \<direction\>, \<style\>).  
  * \<narrator\> and \<direction\> must be **1–2 sentence action briefs**, never sample dialogue or prose.

## **3\. Stage 2: Narrator Specification**

* **Goal:** Render the Director's beat into immediate, grounded third-person prose.  
* **Recommended Sampling:** Controlled creativity (temperature: 0.65–0.8, min\_p: 0.05–0.08, mild repetition\_penalty: 1.05–1.1 or light frequency\_penalty: 0.1–0.2).  
* **System Prompt Scope:**  
  * Role definition \+ positive camera contract:  
    * *"Write third-person narrative prose depicting the environment, sensory details, and non-player character actions and dialogue."*  
    * *"The player character is controlled exclusively by the player; depict only external events and stop at the moment the player must respond."*  
  * Output wrapper rule (\<narration\>...\</narration\>).  
* **User Prompt Layout (Top to Bottom):**  
  1. \<player\> (external appearance/reference only)  
  2. \<scene\_state\> (location, time, active NPCs with locked traits)  
  3. \<glossary\> (matched canon terms)  
  4. \<history\> (clean prior turns)  
  5. \<this\_turn\> (player's completed action—treated as already happened)  
  6. \<style\> & \<direction\> (bottom anchor right before generation)  
* **Post-Processing / Stream Guardrails:**  
  * Strip any stray \<narration\> / \</narration\> tags before saving to turn history.  
  * If a turn exhibits severe repetition or garbled syntax, sanitize or regenerate before committing it to history.

## **4\. Phase 2 Roadmap: Local Memory & RAG**

Implement only after Stage 1 and Stage 2 produce clean, consistent turns:

> 1. **Deterministic Working Memory (Code/DB):** Location, time, present/absent cast, NPC locked attributes, and active props stay in structured state—never vector search.  
> 2. **Rolling Scene Summaries:** Compress turns older than HistoryMaxTurns into 2–3 sentence factual event logs.  
> 3. **Hybrid Retrieval (Keyword \+ Vector RAG):** Query past scene summaries and world lore using active entity names, location tags, and semantic similarity, strictly capped by token budget.

## **How OpenRouter Handles Sampling Parameters (Like temperature)**

When you don't pass sampling parameters in your OpenRouter API request body, OpenRouter either uses the **provider's default** (often temperature: 1.0) or whatever default is configured for that model route—which is frequently too high for 24B fine-tunes like Cydonia-24B-v4.1 and causes the bizarre word salads ("rainbow-hot palms", "ah. Proper social partners") you saw.  
OpenRouter accepts standard OpenAI-compatible sampling fields right alongside model and messages in your request payload:

### **Key Parameters to Pass in Your OpenRouter Request**

* **temperature (Default is often 1.0):** Controls randomness.  
  * **For Director:** Set 0.2 to 0.35. Keeps XML tags and state logic strict and predictable.  
  * **For Narrator:** Set 0.65 to 0.8. Lowering it from 1.0 to 0.7 immediately cuts out surreal word combinations while keeping dialogue natural.  
* **min\_p (Supported by OpenRouter on most open-weights providers):** Sets a minimum probability threshold relative to the top token (e.g., 0.05 means any token less than 5% as likely as the best token is discarded).  
  * **Why it matters:** This is the single most effective setting for stopping random foreign words ("cuerpos") or broken grammar mid-sentence without making the prose robotic. Set min\_p: 0.05 or 0.07 for Narrator.  
* **top\_p:** Nucleus sampling (0.9 to 0.95). If you use min\_p, keep top\_p: 1.0 so they don't fight each other.  
* **frequency\_penalty / repetition\_penalty:**  
  * Keep this **very gentle** (frequency\_penalty: 0.1 or repetition\_penalty: 1.05). High repetition penalties force the model to avoid normal words and invent bizarre synonyms (like "muffled pop-metal" instead of "plastic cap").  
* **stop:** Pass \["\</narration\>"\] on Narrator (if your stream splitter doesn't need the closing tag) or stop tokens so the model halts cleanly instead of rambling past the end of its turn.

### **Two Quick Rules of Thumb for LLM Calls**

> 1. **Separate "Logic" calls from "Creative" calls:** Never run a structured state/tag planner (Director) at the same temperature as a prose writer (Narrator).  
> 2. **Garbage in, garbage out compounds exponentially:** In multi-turn chat, the LLM reads its own previous outputs as proof of how it is *supposed* to write. One glitchy turn left unedited in history will infect the next 5 turns.