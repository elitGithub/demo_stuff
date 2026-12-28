export class WorldDefaultSet {
  /**
   * @param {{key: string, label: string, headings: ReadonlyArray<import('./WorldDefaultHeading.mjs').WorldDefaultHeading>, pools: ReadonlyArray<import('./WorldDefaultPool.mjs').WorldDefaultPool>, explicitHeadings?: ReadonlyArray<import('./WorldDefaultHeading.mjs').WorldDefaultHeading>, explicitPools?: ReadonlyArray<import('./WorldDefaultPool.mjs').WorldDefaultPool>}} fields
   */
  constructor({ key, label, headings, pools, explicitHeadings = [], explicitPools = [] }) {
    this.key = key;
    this.label = label;
    this.headings = Object.freeze([...headings]);
    this.pools = Object.freeze([...pools]);
    this.explicitHeadings = Object.freeze([...explicitHeadings]);
    this.explicitPools = Object.freeze([...explicitPools]);
    Object.freeze(this);
  }

  /**
   * @param {boolean} [useExplicit]
   * @returns {ReadonlyArray<import('./WorldDefaultHeading.mjs').WorldDefaultHeading>}
   */
  headingsFor(useExplicit = false) {
    if (!useExplicit) {
      return this.headings;
    }
    const overridesByKey = new Map(this.explicitHeadings.map((heading) => [heading.key, heading]));
    const baseKeys = new Set(this.headings.map((heading) => heading.key));
    const merged = this.headings.map((heading) => overridesByKey.get(heading.key) ?? heading);
    for (const explicitHeading of this.explicitHeadings) {
      if (!baseKeys.has(explicitHeading.key)) {
        merged.push(explicitHeading);
      }
    }
    return Object.freeze(merged);
  }

  /**
   * @param {string} headingKey
   * @param {boolean} [useExplicit]
   * @returns {import('./WorldDefaultHeading.mjs').WorldDefaultHeading | null}
   */
  headingByKey(headingKey, useExplicit = false) {
    return this.headingsFor(useExplicit).find((heading) => heading.key === headingKey) ?? null;
  }

  /**
   * @param {boolean} [useExplicit]
   * @returns {ReadonlyArray<import('./WorldDefaultPool.mjs').WorldDefaultPool>}
   */
  poolsFor(useExplicit = false) {
    return useExplicit ? this.explicitPools : this.pools;
  }
}
