import { ImageProviderOptionKey } from '../store/enums/ImageProviderOptionKey.mjs';

export class ImageProviderOptions {
  static Settings = Object.freeze({
    Zero: 0,
    ObjectType: 'object',
    StringType: 'string',
    AllowedKeys: Object.freeze(['settings', 'catalogEntry']),
    OptionsTypeError: 'ImageProviderOptions.resolve options must be a plain object.',
    UnknownKeyPrefix: 'Unsupported ImageProviderOptions.resolve option: ',
  });

  static #Empty = Object.freeze({});
  static #AllowedKeySet = new Set(ImageProviderOptions.Settings.AllowedKeys);

  /**
   * @param {{settings?: {imageModeration?: string | null, imageSafetyTolerance?: number | null} | null, catalogEntry?: {imageProviderOptions?: ReadonlyArray<{providerSlug: string, optionKeys: ReadonlyArray<string>}>} | null}} [options]
   * @returns {Readonly<Record<string, Readonly<Record<string, string | number>>>>}
   * @throws {TypeError}
   */
  static resolve(options = {}) {
    const resolverSettings = ImageProviderOptions.Settings;
    if (
      options === null ||
      typeof options !== resolverSettings.ObjectType ||
      Array.isArray(options) ||
      (
        Object.getPrototypeOf(options) !== Object.prototype &&
        Object.getPrototypeOf(options) !== null
      )
    ) {
      throw new TypeError(resolverSettings.OptionsTypeError);
    }
    for (const optionKey of Reflect.ownKeys(options)) {
      if (
        typeof optionKey !== resolverSettings.StringType ||
        !ImageProviderOptions.#AllowedKeySet.has(optionKey)
      ) {
        throw new TypeError(`${resolverSettings.UnknownKeyPrefix}${String(optionKey)}`);
      }
    }

    const { settings = null, catalogEntry = null } = options;
    if (
      catalogEntry === null ||
      catalogEntry === undefined ||
      typeof catalogEntry !== resolverSettings.ObjectType ||
      !Array.isArray(catalogEntry.imageProviderOptions) ||
      settings === null ||
      settings === undefined ||
      typeof settings !== resolverSettings.ObjectType
    ) {
      return ImageProviderOptions.#Empty;
    }

    const bucketsBySlug = new Map();
    for (const providerEntry of catalogEntry.imageProviderOptions) {
      if (
        providerEntry === null ||
        typeof providerEntry !== resolverSettings.ObjectType ||
        typeof providerEntry.providerSlug !== resolverSettings.StringType ||
        !Array.isArray(providerEntry.optionKeys)
      ) {
        continue;
      }
      const trimmedSlug = providerEntry.providerSlug.trim();
      if (trimmedSlug.length === resolverSettings.Zero) {
        continue;
      }
      const existingBucket = bucketsBySlug.get(trimmedSlug) ?? new Map();
      for (const optionKey of providerEntry.optionKeys) {
        let optionValue = null;
        if (optionKey === ImageProviderOptionKey.Moderation) {
          optionValue = settings.imageModeration ?? null;
        } else if (optionKey === ImageProviderOptionKey.SafetyTolerance) {
          optionValue = settings.imageSafetyTolerance ?? null;
        }
        if (optionValue !== null && optionValue !== undefined) {
          existingBucket.set(optionKey, optionValue);
        }
      }
      if (existingBucket.size > resolverSettings.Zero) {
        bucketsBySlug.set(trimmedSlug, existingBucket);
      }
    }

    if (bucketsBySlug.size === resolverSettings.Zero) {
      return ImageProviderOptions.#Empty;
    }

    const frozenEntries = [];
    for (const [providerSlug, optionMap] of bucketsBySlug) {
      frozenEntries.push([providerSlug, Object.freeze(Object.fromEntries(optionMap))]);
    }
    return Object.freeze(Object.fromEntries(frozenEntries));
  }
}
