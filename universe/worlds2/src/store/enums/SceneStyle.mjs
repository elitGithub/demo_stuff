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
      'Describe sexual activity in vivid, explicit physical detail—bodies, touch, movement, sound, breath, and reactions—filtered strictly through the campaign premise, tone, and boundaries. Let the mood match the world and characters: matter-of-fact and woven into daily life in a casual setting, tender or charged in a dramatic one, with pacing and initiative shaped by who is present rather than artificial drama.',
    combat:
      "Write a fluent, exciting fight, blow by blow: footing, distance, weapons, injuries, shifts in momentum. Build every move on what you know about the character: skills, gear, wounds, build. Follow what the player declared, and never decide the outcome of the player's own action. Use short, punchy sentences at the peaks.",
    tension:
      'Sharpen the stakes and atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid, proportional to the campaign premise and tone. Keep exchanges moving forward without inventing drama that contradicts the setting.',
    emotional:
      'Focus on feelings and the connection between people: vulnerability, warmth, regret, or comfort, scaled to the campaign premise and tone. Show emotion through small gestures, silences, and tone of voice rather than naming it, letting moments breathe.',
    banter:
      "Bring lively wit, teasing, and sharp personality to the foreground. Let characters riff off each other's words with expressive physical cues and vivid timing, keeping the exchange buoyant and full-bodied.",
    travel:
      "Bring the place to life: landscape, weather, smells, sounds, distance, and the people and creatures met on the way. Leave things for the player to notice and choose from. Keep the group's mood and fatigue present.",
    investigation:
      'Focus on detail and clues: what can be seen, read, overheard or worked out. Characters reason aloud only from what they actually know and never reveal more than the scene supports. Leave the conclusions for the player to draw.',
  }),
  LegacyDefaults: Object.freeze({
    explicit: Object.freeze([
      'Match the tone and pace of the scene. Describe sexual activity in vivid, explicit detail: bodies, touch, taste, sound, breath, reactions. Build a hot scene loaded with sexual tension; let each beat escalate or linger instead of rushing to the end. Desire, hesitation and dominance follow who the character is.',
    ]),
    tension: Object.freeze([
      'Focus on a tense atmosphere: what is left unsaid, small sounds, glances, held breath, the sense that something is about to break. Slow the pace and hold back resolution. Characters guard their words and watch each other.',
      'Build taut, charged atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid. Give every exchange full dramatic weight and forward edge—let characters press, probe, or test each other rather than stalling.',
    ]),
    emotional: Object.freeze([
      'Focus on feelings and the space between people: vulnerability, warmth, regret, comfort. Show emotion through small gestures, silences and tone of voice rather than naming it. Let moments breathe; no jokes that break the mood unless that is who the character is.',
    ]),
    banter: Object.freeze([
      'Light, quick, playful exchanges. Wit, teasing and personality over plot. Keep replies short and reactive, let characters bounce off each other, and keep descriptions brief.',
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
    if (!Object.hasOwn(SceneStyle.LegacyDefaults, style)) {
      return false;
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
