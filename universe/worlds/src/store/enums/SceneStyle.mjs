export const SceneStyle = Object.freeze({
  Explicit: 'explicit',
  Combat: 'combat',
  Tension: 'tension',
  Emotional: 'emotional',
  Banter: 'banter',
  Travel: 'travel',
  Investigation: 'investigation',
  None: 'none',
  EditableValues: Object.freeze([
    'explicit',
    'combat',
    'tension',
    'emotional',
    'banter',
    'travel',
    'investigation',
  ]),
  AllValues: Object.freeze([
    'explicit',
    'combat',
    'tension',
    'emotional',
    'banter',
    'travel',
    'investigation',
    'none',
  ]),
  Defaults: Object.freeze({
    explicit:
      'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, and acts in concrete sensory detail without euphemism. Keep characters in their own voices and let the mood follow the world: casual where it is everyday, charged or tender where it is not.',
    combat:
      'Crisp, kinetic blow-by-blow prose grounded in distance, footing, weight, pain, and shifting openings. Let every heavy clash cost stamina, balance, or position.',
    tension:
      'Taut and spare. Let subtext, timing, and what is at stake carry the pressure through concrete shifts in the room rather than melodrama.',
    emotional:
      'Plain, unhurried prose that lets moments breathe. Show feeling through behavior, hesitation, and what goes unsaid rather than naming it.',
    banter:
      "Quick, light-footed exchanges built directly off the last line spoken, letting each character's own cadence and small gestures carry the timing.",
    travel:
      'Steady rhythm anchored in distance, weather, light, and fatigue, surfacing concrete roadside details and people with business of their own.',
    investigation:
      'Patient, exact observation. Present what can be seen, overheard, or found plainly, one concrete detail at a time, leaving conclusions to the player.',
  }),
  PlainText:
    'Plain, natural prose grounded in what was just said and what each person is in the middle of. Match the scale of the moment—ordinary greetings get ordinary replies.',
  LegacyDefaults: Object.freeze({
    explicit: Object.freeze([
      'Match the tone and pace of the scene. Describe sexual activity in vivid, explicit detail: bodies, touch, taste, sound, breath, reactions. Build a hot scene loaded with sexual tension; let each beat escalate or linger instead of rushing to the end. Desire, hesitation and dominance follow who the character is.',
      'Describe sexual activity in vivid, explicit physical detail—bodies, touch, movement, sound, breath, and reactions—filtered strictly through the campaign premise, tone, and boundaries. Let the mood match the world and characters: matter-of-fact and woven into daily life in a casual setting, tender or charged in a dramatic one, with pacing and initiative shaped by who is present rather than artificial drama.',
      "Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; stay with what the player began; everything strictly within the campaign's premise, tone and boundaries.",
      "Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; follow the campaign's premise, tone, and content ceiling—when the ceiling is world-driven, let active characters and NPCs initiate or escalate naturally rather than waiting on the player.",
      "Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; follow the campaign's premise, tone, and content ceiling—when the ceiling is world-driven or Explicit / NSFW, let active characters and NPCs initiate or escalate naturally rather than waiting on the player, and write physical intimacy directly and concretely rather than softening it into vague euphemisms.",
    ]),
    combat: Object.freeze([
      "Write a fluent, exciting fight, blow by blow: footing, distance, weapons, injuries, shifts in momentum. Build every move on what you know about the character: skills, gear, wounds, build. Follow what the player declared, and never decide the outcome of the player's own action. Use short, punchy sentences at the peaks.",
      "Rhythm: fast; blow by blow, cause and then effect, short, punchy sentences at the peaks. Carried by: position and consequence: where everyone stands, who is hurt or tiring, what just changed. Talk: what people get out in a fight: a warning, an order, a curse. When it drifts: build each move on what this fighter has (skill, gear, wounds, build); follow what the player declared and never decide the outcome of the player's own action; show the opening the last exchange left.",
    ]),
    tension: Object.freeze([
      'Focus on a tense atmosphere: what is left unsaid, small sounds, glances, held breath, the sense that something is about to break. Slow the pace and hold back resolution. Characters guard their words and watch each other.',
      'Build taut, charged atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid. Give every exchange full dramatic weight and forward edge—let characters press, probe, or test each other rather than stalling.',
      'Sharpen the stakes and atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid, proportional to the campaign premise and tone. Keep exchanges moving forward without inventing drama that contradicts the setting.',
      'Rhythm: taut. Carried by: what each side wants and what it would cost them. Talk: pointed and careful at once; people mean more than they say. When it drifts: make the threat something concrete that has changed (who moved, what went unanswered, what is no longer on offer); keep it proportional to the campaign premise and tone, and keep the exchange moving forward.',
    ]),
    emotional: Object.freeze([
      'Focus on feelings and the space between people: vulnerability, warmth, regret, comfort. Show emotion through small gestures, silences and tone of voice rather than naming it. Let moments breathe; no jokes that break the mood unless that is who the character is.',
      'Focus on feelings and the connection between people: vulnerability, warmth, regret, or comfort, scaled to the campaign premise and tone. Show emotion through small gestures, silences, and tone of voice rather than naming it, letting moments breathe.',
      'Rhythm: plain words; moments are allowed to breathe. Carried by: what one person needs from the other right now, and whether they get it. Talk: people circle what they mean, start and stop, or speak of something nearby instead; when the true thing is said, it is said simply. When it drifts: put the feeling into what the person does next or cannot say; keep it scaled to the campaign premise and tone; leave the moment open for the player.',
    ]),
    banter: Object.freeze([
      'Light, quick, playful exchanges. Wit, teasing and personality over plot. Keep replies short and reactive, let characters bounce off each other, and keep descriptions brief.',
      "Bring lively wit, teasing, and sharp personality to the foreground. Let characters riff off each other's words with expressive physical cues and vivid timing, keeping the exchange buoyant and full-bodied.",
      'Rhythm: quick and light on its feet. Carried by: the last thing said; a line answers that line, not the topic. Talk: each person in their own words and at their own speed. When it drifts: let the reply itself show how a remark landed; let a gesture do work: it answers, interrupts or ends something.',
    ]),
    travel: Object.freeze([
      "Bring the place to life: landscape, weather, smells, sounds, distance, and the people and creatures met on the way. Leave things for the player to notice and choose from. Keep the group's mood and fatigue present.",
      "Rhythm: steady; the journey moves, and now and then something on the way earns a closer look. Carried by: distance covered and what changes on the way: the ground, the weather, the light, the state of the travellers. Talk: the talk of people on the move: practical, picked up and dropped as the road allows. When it drifts: give the things a traveller would notice here; leave things for the player to notice and choose from; show the group's mood and tiredness in what they do; the people and creatures met on the way have business of their own.",
    ]),
    investigation: Object.freeze([
      'Focus on detail and clues: what can be seen, read, overheard or worked out. Characters reason aloud only from what they actually know and never reveal more than the scene supports. Leave the conclusions for the player to draw.',
      'Rhythm: patient and exact. Carried by: what can be seen, read, overheard or worked out here, stated plainly enough to be used. Talk: people answer what they were asked, from what they know; they may be wrong, vague or unwilling, each in their own way. When it drifts: give the detail itself; characters reason aloud only from what they actually know and never reveal more than the scene supports; leave the conclusions for the player to draw.',
    ]),
  }),

  /**
   * @param {string} style
   * @param {string} text
   * @returns {boolean}
   */
  isStockDefaultText(style, text) {
    if (typeof style !== 'string' || typeof text !== 'string') {
      return false;
    }
    if (!Object.hasOwn(SceneStyle.Defaults, style)) {
      return false;
    }
    if (SceneStyle.Defaults[style] === text) {
      return true;
    }
    return SceneStyle.LegacyDefaults[style].includes(text);
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    switch (value) {
      case 'explicit': {
        return 'Explicit';
      }
      case 'combat': {
        return 'Combat';
      }
      case 'tension': {
        return 'Tension';
      }
      case 'emotional': {
        return 'Emotional';
      }
      case 'banter': {
        return 'Banter';
      }
      case 'travel': {
        return 'Travel';
      }
      case 'investigation': {
        return 'Investigation';
      }
      case 'none': {
        return 'None';
      }
      default: {
        throw new RangeError(`Unknown SceneStyle: ${String(value)}`);
      }
    }
  },
});
