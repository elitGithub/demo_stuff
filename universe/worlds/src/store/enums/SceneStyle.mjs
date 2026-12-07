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
      'Match the tone and pace of the scene. Describe sexual activity in vivid, explicit detail: bodies, touch, taste, sound, breath, reactions. Build a hot scene loaded with sexual tension; let each beat escalate or linger instead of rushing to the end. Desire, hesitation and dominance follow who the character is.',
    combat:
      "Write a fluent, exciting fight, blow by blow: footing, distance, weapons, injuries, shifts in momentum. Build every move on what you know about the character: skills, gear, wounds, build. Follow what the player declared, and never decide the outcome of the player's own action. Use short, punchy sentences at the peaks.",
    tension:
      'Build taut, charged atmosphere through subtext, small sounds, glances, shifting weight, and what hangs unsaid. Give every exchange full dramatic weight and forward edge—let characters press, probe, or test each other rather than stalling.',
    emotional:
      'Focus on feelings and the space between people: vulnerability, warmth, regret, comfort. Show emotion through small gestures, silences and tone of voice rather than naming it. Let moments breathe; no jokes that break the mood unless that is who the character is.',
    banter:
      "Bring lively wit, teasing, and sharp personality to the foreground. Let characters riff off each other's words with expressive physical cues and vivid timing, keeping the exchange buoyant and full-bodied.",
    travel:
      "Bring the place to life: landscape, weather, smells, sounds, distance, and the people and creatures met on the way. Leave things for the player to notice and choose from. Keep the group's mood and fatigue present.",
    investigation:
      'Focus on detail and clues: what can be seen, read, overheard or worked out. Characters reason aloud only from what they actually know and never reveal more than the scene supports. Leave the conclusions for the player to draw.',
  }),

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
