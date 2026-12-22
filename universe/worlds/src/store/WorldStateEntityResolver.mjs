import { ScribeText } from '../scribe/ScribeText.mjs';
import { EncounterConfig } from './EncounterConfig.mjs';
import { EntityRefKind } from './enums/EntityRefKind.mjs';
import { ItemHolderKind } from './enums/ItemHolderKind.mjs';

export const WorldStateEntityResolver = Object.freeze({
  Settings: Object.freeze({
    PlacePrefix: 'place:',
    StoragePrefix: 'storage:',
    Separator: ':',
    AtPrefix: '@',
    Hyphen: '-',
    EmptyText: '',
    FallbackSlug: 'unknown',
    PlaceSubjectKind: 'place',
    OpenContainer: ' (',
    CloseContainer: ')',
    StringType: 'string',
    ObjectType: 'object',
    Zero: 0,
    One: 1,
    NormalForm: 'NFC',
    SlugBaseCharPattern: /[\p{L}\p{N}]/u,
    SlugStripPattern: /[^\p{L}\p{M}\p{N}]+/gu,
    SlugTrimPattern: /^-+|-+$/g,
    AllowedContextKeys: Object.freeze(['characters', 'encounterNpcs', 'subjects']),
    Messages: Object.freeze({
      RawTextType: 'rawText must be a string.',
      RawTextEmpty: 'rawText must be a non-empty string.',
      ContextType: 'WorldStateEntityResolver context must be a plain object.',
      ContextSymbols: 'WorldStateEntityResolver context must not have symbol keys.',
      UnknownContextKeyPrefix: 'Unsupported WorldStateEntityResolver context key: ',
      ContextListTypePrefix: 'WorldStateEntityResolver context.',
      ContextListTypeSuffix: ' must be an array.',
      PlaceNameEmpty: 'Place holder must include a non-empty place name.',
      StorageFormatInvalid: 'Storage holder must follow storage:<Owner>:<Container> format.',
      RefType: 'ref must be a string.',
      RefEmpty: 'ref must be a non-empty string.',
    }),
  }),

  /**
   * @param {string} rawText
   * @returns {string}
   * @throws {TypeError}
   */
  normalizeSlug(rawText) {
    const settings = WorldStateEntityResolver.Settings;
    if (typeof rawText !== settings.StringType) {
      throw new TypeError(settings.Messages.RawTextType);
    }
    const slug = rawText
      .normalize(settings.NormalForm)
      .trim()
      .toLowerCase()
      .replace(settings.SlugStripPattern, settings.Hyphen)
      .replace(settings.SlugTrimPattern, settings.EmptyText);
    return settings.SlugBaseCharPattern.test(slug) ? slug : settings.EmptyText;
  },

  /**
   * @param {unknown} context
   * @returns {Readonly<{characters: ReadonlyArray<object>, encounterNpcs: ReadonlyArray<object>, subjects: ReadonlyArray<object>}>}
   * @throws {TypeError}
   */
  normalizeContext(context) {
    const settings = WorldStateEntityResolver.Settings;
    const messages = settings.Messages;
    if (context === undefined) {
      return Object.freeze({
        characters: Object.freeze([]),
        encounterNpcs: Object.freeze([]),
        subjects: Object.freeze([]),
      });
    }
    if (!EncounterConfig.isPlainObject(context)) {
      throw new TypeError(messages.ContextType);
    }
    if (Object.getOwnPropertySymbols(context).length > settings.Zero) {
      throw new TypeError(messages.ContextSymbols);
    }
    const allowedSet = new Set(settings.AllowedContextKeys);
    for (const contextKey of Object.keys(context)) {
      if (!allowedSet.has(contextKey)) {
        throw new TypeError(`${messages.UnknownContextKeyPrefix}${contextKey}`);
      }
    }
    const normalized = {};
    for (const listKey of settings.AllowedContextKeys) {
      const rawList = context[listKey];
      if (rawList === undefined) {
        normalized[listKey] = Object.freeze([]);
      } else if (!Array.isArray(rawList)) {
        throw new TypeError(`${messages.ContextListTypePrefix}${listKey}${messages.ContextListTypeSuffix}`);
      } else {
        normalized[listKey] = rawList;
      }
    }
    return Object.freeze(normalized);
  },

  /**
   * @param {string} kind
   * @param {string} ref
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  ownerPrefixForEntity(kind, ref) {
    const settings = WorldStateEntityResolver.Settings;
    EntityRefKind.label(kind);
    if (typeof ref !== settings.StringType) {
      throw new TypeError(settings.Messages.RefType);
    }
    const trimmedRef = ref.trim();
    if (trimmedRef.length === settings.Zero) {
      throw new RangeError(settings.Messages.RefEmpty);
    }
    return `${kind}${settings.Separator}${trimmedRef}${settings.Separator}`;
  },

  /**
   * @param {string} rawText
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>}} [context]
   * @returns {Readonly<{kind: string, ref: string, label: string}>}
   * @throws {TypeError | RangeError}
   */
  resolveEntity(rawText, context = {}) {
    const settings = WorldStateEntityResolver.Settings;
    if (typeof rawText !== settings.StringType) {
      throw new TypeError(settings.Messages.RawTextType);
    }
    const trimmed = rawText.trim();
    if (trimmed.length === settings.Zero) {
      throw new RangeError(settings.Messages.RawTextEmpty);
    }
    const validatedContext = WorldStateEntityResolver.normalizeContext(context);
    const strippedAt = trimmed.startsWith(settings.AtPrefix)
      ? trimmed.slice(settings.One).trim()
      : trimmed;
    const lowered = trimmed.toLowerCase();
    const loweredStripped = strippedAt.toLowerCase();
    const normalizedName = ScribeText.normaliseName(strippedAt);

    for (const character of validatedContext.characters) {
      if (character === null || typeof character !== settings.ObjectType) {
        continue;
      }
      const charId = typeof character.id === settings.StringType ? character.id.trim() : settings.EmptyText;
      const charName = typeof character.name === settings.StringType ? character.name.trim() : settings.EmptyText;
      const charSlug = typeof character.slug === settings.StringType ? character.slug.trim() : settings.EmptyText;
      if (charId.length === settings.Zero || charName.length === settings.Zero) {
        continue;
      }
      const aliases = Array.isArray(character.aliases) ? character.aliases : [];
      const matchesDirect =
        charId === trimmed ||
        charName.toLowerCase() === lowered ||
        charName.toLowerCase() === loweredStripped ||
        (normalizedName.length > settings.Zero && ScribeText.normaliseName(charName) === normalizedName) ||
        (charSlug.length > settings.Zero &&
          (charSlug.toLowerCase() === lowered || charSlug.toLowerCase() === loweredStripped));
      const matchesAlias = aliases.some((alias) => {
        if (typeof alias !== settings.StringType) {
          return false;
        }
        const trimmedAlias = alias.trim();
        if (trimmedAlias.length === settings.Zero) {
          return false;
        }
        return (
          trimmedAlias.toLowerCase() === lowered ||
          trimmedAlias.toLowerCase() === loweredStripped ||
          (normalizedName.length > settings.Zero && ScribeText.normaliseName(trimmedAlias) === normalizedName)
        );
      });
      if (matchesDirect || matchesAlias) {
        return Object.freeze({
          kind: EntityRefKind.Character,
          ref: charId,
          label: charName,
        });
      }
    }

    for (const npc of validatedContext.encounterNpcs) {
      if (npc === null || typeof npc !== settings.ObjectType) {
        continue;
      }
      const npcHandle = typeof npc.handle === settings.StringType ? npc.handle.trim() : settings.EmptyText;
      const npcName = typeof npc.name === settings.StringType ? npc.name.trim() : settings.EmptyText;
      if (npcHandle.length === settings.Zero) {
        continue;
      }
      const matchesNpc =
        npcHandle.toLowerCase() === lowered ||
        npcHandle.toLowerCase() === loweredStripped ||
        (npcName.length > settings.Zero &&
          (npcName.toLowerCase() === lowered ||
            npcName.toLowerCase() === loweredStripped ||
            (normalizedName.length > settings.Zero && ScribeText.normaliseName(npcName) === normalizedName)));
      if (matchesNpc) {
        return Object.freeze({
          kind: EntityRefKind.Npc,
          ref: npcHandle,
          label: npcName.length > settings.Zero ? npcName : npcHandle,
        });
      }
    }

    const subjectsById = new Map();
    for (const subject of validatedContext.subjects) {
      if (subject !== null && typeof subject === settings.ObjectType && typeof subject.id === settings.StringType) {
        subjectsById.set(subject.id.trim(), subject);
      }
    }
    for (const subject of validatedContext.subjects) {
      if (subject === null || typeof subject !== settings.ObjectType) {
        continue;
      }
      const subjectId = typeof subject.id === settings.StringType ? subject.id.trim() : settings.EmptyText;
      const subjectLabel = typeof subject.label === settings.StringType ? subject.label.trim() : settings.EmptyText;
      const subjectName = typeof subject.name === settings.StringType ? subject.name.trim() : settings.EmptyText;
      if (subjectId.length === settings.Zero || subjectLabel.length === settings.Zero) {
        continue;
      }
      const akaList = Array.isArray(subject.aka) ? subject.aka : [];
      const matchesSubject =
        subjectId === trimmed ||
        subjectLabel.toLowerCase() === lowered ||
        subjectLabel.toLowerCase() === loweredStripped ||
        (normalizedName.length > settings.Zero && ScribeText.normaliseName(subjectLabel) === normalizedName) ||
        (subjectName.length > settings.Zero &&
          (subjectName.toLowerCase() === lowered ||
            subjectName.toLowerCase() === loweredStripped ||
            (normalizedName.length > settings.Zero && ScribeText.normaliseName(subjectName) === normalizedName))) ||
        akaList.some((akaEntry) => {
          if (typeof akaEntry !== settings.StringType) {
            return false;
          }
          const trimmedAka = akaEntry.trim();
          if (trimmedAka.length === settings.Zero) {
            return false;
          }
          return (
            trimmedAka.toLowerCase() === lowered ||
            trimmedAka.toLowerCase() === loweredStripped ||
            (normalizedName.length > settings.Zero && ScribeText.normaliseName(trimmedAka) === normalizedName)
          );
        });
      if (matchesSubject) {
        let survivor = subject;
        const visited = new Set([subjectId]);
        while (
          typeof survivor.mergedInto === settings.StringType &&
          survivor.mergedInto.trim().length > settings.Zero &&
          !visited.has(survivor.mergedInto.trim())
        ) {
          const nextId = survivor.mergedInto.trim();
          visited.add(nextId);
          const nextSubject = subjectsById.get(nextId);
          if (nextSubject === undefined) {
            break;
          }
          survivor = nextSubject;
        }
        return Object.freeze({
          kind: EntityRefKind.Subject,
          ref: survivor.id.trim(),
          label: survivor.label.trim(),
        });
      }
    }

    const fallbackSlug = WorldStateEntityResolver.normalizeSlug(trimmed);
    return Object.freeze({
      kind: EntityRefKind.Subject,
      ref: fallbackSlug.length > settings.Zero ? fallbackSlug : settings.FallbackSlug,
      label: trimmed,
    });
  },

  /**
   * @param {string} rawText
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>, subjects?: ReadonlyArray<object>}} [context]
   * @returns {Readonly<{holderKind: string, holderRef: string, holderLabel: string}>}
   * @throws {TypeError | RangeError}
   */
  resolveHolder(rawText, context = {}) {
    const settings = WorldStateEntityResolver.Settings;
    if (typeof rawText !== settings.StringType) {
      throw new TypeError(settings.Messages.RawTextType);
    }
    const trimmed = rawText.trim();
    if (trimmed.length === settings.Zero) {
      throw new RangeError(settings.Messages.RawTextEmpty);
    }
    const validatedContext = WorldStateEntityResolver.normalizeContext(context);
    const lowered = trimmed.toLowerCase();

    if (lowered.startsWith(settings.PlacePrefix)) {
      const placeName = trimmed.slice(settings.PlacePrefix.length).trim();
      if (placeName.length === settings.Zero) {
        throw new RangeError(settings.Messages.PlaceNameEmpty);
      }
      const placeSlug = WorldStateEntityResolver.normalizeSlug(placeName);
      return Object.freeze({
        holderKind: ItemHolderKind.Place,
        holderRef: placeSlug.length > settings.Zero ? placeSlug : settings.FallbackSlug,
        holderLabel: placeName,
      });
    }

    if (lowered.startsWith(settings.StoragePrefix)) {
      const remainder = trimmed.slice(settings.StoragePrefix.length).trim();
      const separatorIndex = remainder.indexOf(settings.Separator);
      if (separatorIndex <= settings.Zero) {
        throw new RangeError(settings.Messages.StorageFormatInvalid);
      }
      const rawOwner = remainder.slice(settings.Zero, separatorIndex).trim();
      const containerName = remainder.slice(separatorIndex + settings.One).trim();
      if (rawOwner.length === settings.Zero || containerName.length === settings.Zero) {
        throw new RangeError(settings.Messages.StorageFormatInvalid);
      }
      const resolvedOwner = WorldStateEntityResolver.resolveEntity(rawOwner, validatedContext);
      const containerSlug = WorldStateEntityResolver.normalizeSlug(containerName);
      const safeContainerSlug = containerSlug.length > settings.Zero ? containerSlug : settings.FallbackSlug;
      return Object.freeze({
        holderKind: ItemHolderKind.Storage,
        holderRef: `${WorldStateEntityResolver.ownerPrefixForEntity(resolvedOwner.kind, resolvedOwner.ref)}${safeContainerSlug}`,
        holderLabel: `${resolvedOwner.label}${settings.OpenContainer}${containerName}${settings.CloseContainer}`,
      });
    }

    const resolvedEntity = WorldStateEntityResolver.resolveEntity(trimmed, validatedContext);
    if (resolvedEntity.kind === EntityRefKind.Character) {
      return Object.freeze({
        holderKind: ItemHolderKind.Character,
        holderRef: resolvedEntity.ref,
        holderLabel: resolvedEntity.label,
      });
    }
    if (resolvedEntity.kind === EntityRefKind.Npc) {
      return Object.freeze({
        holderKind: ItemHolderKind.Npc,
        holderRef: resolvedEntity.ref,
        holderLabel: resolvedEntity.label,
      });
    }
    const matchedSubject = validatedContext.subjects.find((subject) => {
      return (
        subject !== null &&
        typeof subject === settings.ObjectType &&
        typeof subject.id === settings.StringType &&
        subject.id.trim() === resolvedEntity.ref
      );
    });
    if (
      matchedSubject !== undefined &&
      typeof matchedSubject.kind === settings.StringType &&
      matchedSubject.kind.trim().toLowerCase() === settings.PlaceSubjectKind
    ) {
      return Object.freeze({
        holderKind: ItemHolderKind.Place,
        holderRef: resolvedEntity.ref,
        holderLabel: resolvedEntity.label,
      });
    }
    return Object.freeze({
      holderKind: ItemHolderKind.Npc,
      holderRef: resolvedEntity.ref,
      holderLabel: resolvedEntity.label,
    });
  },
});
