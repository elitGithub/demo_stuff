import { DirectorInitiative } from '../store/enums/DirectorInitiative.mjs';

export class DirectorInitiativeGuidance {
  static Settings = Object.freeze({
    EnsembleRules: Object.freeze({
      [DirectorInitiative.WaitForPlayer]:
        'Director initiative (Wait for player): Present cast and walk-ons may handle routine personal or logistical actions without asking permission, but defer to the player before acting on shared plot objects, tactical moves, or major scene shifts. In-scene actors react naturally to what happens right now; do not escalate off-screen threads or introduce unprompted complications while the player is deliberating—this bounds campaign rules that push quiet scenes forward. When the player only agrees in dialogue or gives a brief cue (such as "Ok, let\'s try Bram" or "Lead the way"), play a departure or bridge beat in the current scene so the player can take one more beat here before moving on.',
      [DirectorInitiative.Balanced]:
        'Director initiative (Balanced): Present cast and walk-ons act on their wants (including CHARACTER WANTS when listed), personal business, and already-agreed moves without pausing to ask "Say the word" or "Give the nod" (for example: dismounting once everyone agrees the ground will not hold, opening an item they have a personal stake in, or stepping into position). Pause for the player only at genuine unresolved forks or actions on the player\'s own person or spotlight moment. Opposition already in the scene does not freeze while the party talks—if the party hesitates, an active opponent finishes what they are doing and moves. When a scene slows down, surface an already-seeded OPEN THREAD, a person or patrol already established as on their way, or a lore-grounded local complication within the current place. On a clear go-signal ("Lead the way", "I\'m ready", "Let\'s ride") with no unfinished business left in the room, transition straight into the departure or new scene (<scene changed="yes">) instead of stalling at the doorway; hold a bridge beat only for tentative remarks or unresolved business in the room.',
      [DirectorInitiative.PullThePlot]:
        'Director initiative (Pull the plot): Act first unless the player explicitly tells characters to wait. Direct present cast and walk-ons to proactively pursue their wants (including CHARACTER WANTS when listed), take concrete initiative, follow through on opportunities, and pull a quiet or reluctant protagonist into motion rather than waiting for orders—while still obeying the Player agency rule above and Canon defenses (never auto-hit or pre-resolve hostile outcomes on the player). Drive the world forward: active opposition moves immediately on its own clock, people or patrols already on their way arrive, and seeded OPEN THREADS, ticking deadlines, or lore-grounded place complications press into the scene to create concrete momentum (still never teleporting absent named cast mid-scene without a scene change, encounter roll, or player cue). Carry clear go-signals straight into the next location, and when a scene\'s business is settled, have an active companion or urgent clock pull the group across the threshold into what comes next.',
    }),
    SoloRules: Object.freeze({
      [DirectorInitiative.WaitForPlayer]:
        'Director initiative (Wait for player): Active NPCs may handle routine personal or logistical actions without asking permission, but defer to the player before acting on shared plot objects, tactical moves, or major scene shifts. In-scene actors react naturally to what happens right now; do not escalate off-screen threads or introduce unprompted complications while the player is deliberating—this bounds campaign rules that push quiet scenes forward. When the player only agrees in dialogue or gives a brief cue (such as "Ok, let\'s try Bram" or "Lead the way"), play a departure or bridge beat in the current scene so the player can take one more beat here before moving on.',
      [DirectorInitiative.Balanced]:
        'Director initiative (Balanced): Active NPCs act on their own wants, personal business, and already-agreed moves without pausing to ask permission (for example: moving out once everyone agrees, opening an item they have a stake in, or taking the obvious next step). Pause for the player only at genuine unresolved forks or actions on the player\'s own person or spotlight moment. Opposition already in the scene does not freeze while the player talks—if the player hesitates, an active opponent finishes what they are doing and moves. When a scene slows down, surface an active hook, a person or threat already established as on their way in RECENT TURNS, or a lore-grounded local complication within the current place. On a clear go-signal ("Lead the way", "I\'m ready", "Let\'s go") with no unfinished business left in the room, transition straight into the departure or new scene (<scene changed="yes">) instead of stalling at the doorway; hold a bridge beat only for tentative remarks or unresolved business in the room.',
      [DirectorInitiative.PullThePlot]:
        'Director initiative (Pull the plot): Act first unless the player explicitly tells NPCs to wait. Direct active NPCs to proactively pursue their wants, take concrete initiative, follow through on opportunities, and pull a quiet or reluctant protagonist into motion rather than waiting for orders—while still obeying the Player agency rule above and Canon defenses (never auto-hit or pre-resolve hostile outcomes on the player). Drive the world forward: active opposition moves immediately on its own clock, people or threats already on their way in RECENT TURNS arrive, and active hooks, ticking deadlines, or lore-grounded place complications press into the scene to create concrete momentum (still never inventing out-of-nowhere ambushes unrelated to the scene or hooks). Carry clear go-signals straight into the next location, and when a scene\'s business is settled, have an active NPC or urgent clock pull the player across the threshold into what comes next.',
    }),
    AllowedOptionKeys: Object.freeze(['isSolo']),
    Types: Object.freeze({
      Object: 'object',
      Boolean: 'boolean',
      String: 'string',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'DirectorInitiativeGuidance options must be a plain object.',
      UnknownOptionPrefix: 'Unknown DirectorInitiativeGuidance option: ',
      InvalidIsSolo: 'isSolo must be a boolean.',
      InvalidInitiative: 'Unknown DirectorInitiative: ',
    }),
  });

  /**
   * @param {string | null | undefined} directorInitiative
   * @returns {string}
   * @throws {RangeError}
   */
  static resolveInitiative(directorInitiative) {
    if (directorInitiative === undefined || directorInitiative === null) {
      return DirectorInitiative.Default;
    }
    if (!DirectorInitiative.isValid(directorInitiative)) {
      throw new RangeError(`${DirectorInitiativeGuidance.Settings.Messages.InvalidInitiative}${String(directorInitiative)}`);
    }
    return directorInitiative;
  }

  /**
   * @param {string | null | undefined} directorInitiative
   * @param {{isSolo?: boolean}} [options]
   * @returns {readonly string[]}
   * @throws {TypeError | RangeError}
   */
  static directorLines(directorInitiative, options = {}) {
    const settings = DirectorInitiativeGuidance.Settings;
    const resolvedInitiative = DirectorInitiativeGuidance.resolveInitiative(directorInitiative);

    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (typeof optionKey !== settings.Types.String || !settings.AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${settings.Messages.UnknownOptionPrefix}${String(optionKey)}`);
      }
    }
    const { isSolo = false } = options;
    if (typeof isSolo !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidIsSolo);
    }

    const ruleTable = isSolo ? settings.SoloRules : settings.EnsembleRules;
    return Object.freeze([ruleTable[resolvedInitiative]]);
  }

  static {
    Object.freeze(this);
  }
}
