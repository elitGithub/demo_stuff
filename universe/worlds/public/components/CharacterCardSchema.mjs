export class CharacterCardSchema {
  static #Defaults = Object.freeze({
    Empty: '',
    Zero: 0,
    One: 1,
    Two: 2,
    DefaultInitials: 'CH',
    WhitespacePattern: /\s+/,
    StringType: 'string',
    ObjectType: 'object',
    UnknownFieldErrorPrefix: 'Unknown character card field: ',
    EmptyCardOptionsError: 'emptyCard options must be a plain object.',
    UnknownOptionErrorPrefix: 'Unknown emptyCard option: ',
    IncludeHiddenKey: 'includeHidden',
  });

  static AvatarTokens = Object.freeze([
    Object.freeze({ value: 'sage', label: 'Sage' }),
    Object.freeze({ value: 'rose', label: 'Rose' }),
    Object.freeze({ value: 'amber', label: 'Amber' }),
    Object.freeze({ value: 'slate', label: 'Slate' }),
    Object.freeze({ value: 'plum', label: 'Plum' }),
    Object.freeze({ value: 'teal', label: 'Teal' }),
    Object.freeze({ value: 'indigo', label: 'Indigo' }),
    Object.freeze({ value: 'coral', label: 'Coral' }),
  ]);

  static ValidAvatarTokenSet = Object.freeze(
    new Set(CharacterCardSchema.AvatarTokens.map((entry) => entry.value)),
  );

  static Tier = Object.freeze({
    Main: 'main',
    Recurring: 'recurring',
  });

  static Role = Object.freeze({
    Player: 'player',
    Cast: 'cast',
  });

  static Presence = Object.freeze({
    Present: 'present',
    Remote: 'remote',
    Absent: 'absent',
  });

  static PresenceOptions = Object.freeze([
    Object.freeze({ value: CharacterCardSchema.Presence.Present, label: 'Present' }),
    Object.freeze({ value: CharacterCardSchema.Presence.Remote, label: 'Remote' }),
    Object.freeze({ value: CharacterCardSchema.Presence.Absent, label: 'Absent' }),
  ]);

  static PresenceLabels = Object.freeze({
    [CharacterCardSchema.Presence.Present]: 'Present',
    [CharacterCardSchema.Presence.Remote]: 'Remote',
    [CharacterCardSchema.Presence.Absent]: 'Absent',
  });

  static LorebookKinds = Object.freeze([
    Object.freeze({ value: 'status', label: 'Status' }),
    Object.freeze({ value: 'knowledge', label: 'Knowledge' }),
    Object.freeze({ value: 'want', label: 'Want' }),
    Object.freeze({ value: 'belief', label: 'Belief' }),
    Object.freeze({ value: 'like', label: 'Like' }),
    Object.freeze({ value: 'dislike', label: 'Dislike' }),
    Object.freeze({ value: 'sexual_preference', label: 'Sexual preference' }),
    Object.freeze({ value: 'trait', label: 'Trait' }),
    Object.freeze({ value: 'habit', label: 'Habit' }),
    Object.freeze({ value: 'ability', label: 'Ability' }),
    Object.freeze({ value: 'other', label: 'Other' }),
  ]);

  static ValidLorebookKindSet = Object.freeze(
    new Set(CharacterCardSchema.LorebookKinds.map((entry) => entry.value)),
  );

  static LorebookKindLabels = Object.freeze({
    direction: 'Direction',
    status: 'Status',
    knowledge: 'Knowledge',
    want: 'Want',
    belief: 'Belief',
    like: 'Like',
    dislike: 'Dislike',
    sexual_preference: 'Sexual preference',
    trait: 'Trait',
    habit: 'Habit',
    ability: 'Ability',
    other: 'Other',
  });

  static Sections = Object.freeze([
    Object.freeze({
      key: 'appearance',
      title: 'Appearance',
      hasSpeechExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'age', label: 'Age', single: true, book: 'age', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'hair', label: 'Hair', single: true, book: 'hair', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'eyes', label: 'Eyes', single: true, book: 'eyes', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'height', label: 'Height', single: true, book: null, supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'body', label: 'Body', single: false, book: 'build', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'face', label: 'Face', single: false, book: 'face', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'features', label: 'Distinguishing features', single: false, book: 'features', supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'hiddenFeatures', label: 'Hidden features', single: false, book: 'hiddenFeatures', supportsRegen: false, templateVisible: false, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'personality',
      title: 'Personality',
      hasSpeechExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'personalitySummary', label: 'Personality summary', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'traits', label: 'Traits', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'habits', label: 'Habits', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'behavior', label: 'Behavior', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'likes', label: 'Likes', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'dislikes', label: 'Dislikes', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'voice',
      title: 'Voice',
      hasSpeechExamples: true,
      fields: Object.freeze([
        Object.freeze({ name: 'speakingStyle', label: 'Speaking style', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'speakingQuirks', label: 'Speech quirks', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
      ]),
    }),
    Object.freeze({
      key: 'role',
      title: 'Role & Knowledge',
      hasSpeechExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'scenario', label: 'Scenario', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: true }),
        Object.freeze({ name: 'characterNote', label: 'Character note', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: true }),
      ]),
    }),
    Object.freeze({
      key: 'intimacy',
      title: 'Intimacy',
      hasSpeechExamples: false,
      fields: Object.freeze([
        Object.freeze({ name: 'sexualityOrientation', label: 'Orientation', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'sexualityKinks', label: 'Kinks', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'sexualityLikes', label: 'Sexual likes', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
        Object.freeze({ name: 'sexualityDislikes', label: 'Sexual dislikes', single: false, book: null, supportsRegen: true, templateVisible: true, inPlayer: false }),
      ]),
    }),
  ]);

  static #FieldLabelMap = Object.freeze(
    Object.fromEntries(
      CharacterCardSchema.Sections.flatMap((section) => section.fields.map((field) => [field.name, field.label])),
    ),
  );

  static TextFieldNames = Object.freeze(
    CharacterCardSchema.Sections.flatMap((section) => section.fields.map((field) => field.name)),
  );

  static TemplateTextFieldNames = Object.freeze(
    CharacterCardSchema.Sections.flatMap((section) =>
      section.fields.filter((field) => field.templateVisible).map((field) => field.name),
    ),
  );

  static Limits = Object.freeze({
    MaxAliases: 20,
    MaxAliasLength: 60,
    MaxInitialsLength: 4,
    MaxLorebookEntries: 40,
    MaxLorebookAboutLength: 60,
    MaxLorebookTextLength: 500,
    MaxNameLength: 60,
    MaxSlugLength: 48,
    MaxLabelLength: 120,
  });

  static LorebookSingleLinePattern = /[\p{Cc}\p{Zl}\p{Zp}<>]/u;
  static VisibleCharPattern = /[\p{L}\p{N}\p{P}\p{S}]/u;
  static AboutNameCharPattern = /[\p{L}\p{N}]/u;

  /**
   * @param {string} name
   * @returns {string}
   * @throws {RangeError}
   */
  static fieldLabel(name) {
    const defaults = CharacterCardSchema.#Defaults;
    if (
      typeof name !== defaults.StringType ||
      !Object.prototype.hasOwnProperty.call(CharacterCardSchema.#FieldLabelMap, name)
    ) {
      throw new RangeError(`${defaults.UnknownFieldErrorPrefix}${String(name)}`);
    }
    return CharacterCardSchema.#FieldLabelMap[name];
  }

  /**
   * @param {{includeHidden?: boolean}} [options]
   * @returns {Record<string, string>}
   * @throws {TypeError}
   */
  static emptyCard(options = {}) {
    const defaults = CharacterCardSchema.#Defaults;
    if (options === null || typeof options !== defaults.ObjectType || Array.isArray(options)) {
      throw new TypeError(defaults.EmptyCardOptionsError);
    }
    for (const key of Reflect.ownKeys(options)) {
      if (key !== defaults.IncludeHiddenKey) {
        throw new TypeError(`${defaults.UnknownOptionErrorPrefix}${String(key)}`);
      }
    }
    const { includeHidden = true } = options;
    const fieldNames = includeHidden
      ? CharacterCardSchema.TextFieldNames
      : CharacterCardSchema.TemplateTextFieldNames;
    return Object.fromEntries(fieldNames.map((fieldName) => [fieldName, defaults.Empty]));
  }

  /**
   * @param {string} name
   * @returns {string}
   */
  static deriveInitials(name) {
    const defaults = CharacterCardSchema.#Defaults;
    const rawName = typeof name === defaults.StringType ? name.trim() : defaults.Empty;
    const parts = rawName.split(defaults.WhitespacePattern).filter((part) => part.length > defaults.Zero);
    if (parts.length >= defaults.Two) {
      const firstChar = Array.from(parts[defaults.Zero])[defaults.Zero] ?? defaults.Empty;
      const secondChar = Array.from(parts[defaults.One])[defaults.Zero] ?? defaults.Empty;
      const combined = `${firstChar}${secondChar}`.toUpperCase();
      return combined.length > defaults.Zero ? combined : defaults.DefaultInitials;
    }
    const singlePart = parts[defaults.Zero] ?? defaults.Empty;
    const derived = Array.from(singlePart)
      .slice(defaults.Zero, defaults.Two)
      .join(defaults.Empty)
      .toUpperCase();
    return derived.length > defaults.Zero ? derived : defaults.DefaultInitials;
  }
}
