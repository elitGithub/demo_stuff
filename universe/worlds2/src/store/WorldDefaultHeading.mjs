export class WorldDefaultHeading {
  static Settings = Object.freeze({
    NoVariants: 0,
    FirstVariantIndex: 0,
    UnknownVariantMessage: 'World default heading has no version: ',
  });

  /**
   * @param {{key: string, label: string, text: ?string, variants: ReadonlyArray<import('./WorldDefaultVariant.mjs').WorldDefaultVariant>}} fields
   */
  constructor({ key, label, text, variants }) {
    this.key = key;
    this.label = label;
    this.text = text;
    this.variants = Object.freeze([...variants]);
    Object.freeze(this);
  }

  /**
   * @param {?string} variantKey
   * @returns {string}
   * @throws {RangeError}
   */
  textFor(variantKey) {
    if (variantKey === null) {
      if (this.variants.length === WorldDefaultHeading.Settings.NoVariants) {
        return this.text;
      }
      return this.variants[WorldDefaultHeading.Settings.FirstVariantIndex].text;
    }
    const variant = this.variants.find((candidate) => candidate.key === variantKey);
    if (variant === undefined) {
      throw new RangeError(`${WorldDefaultHeading.Settings.UnknownVariantMessage}${String(variantKey)}`);
    }
    return variant.text;
  }
}
