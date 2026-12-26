export class WorldDefaultSet {
  /**
   * @param {{key: string, label: string, headings: ReadonlyArray<import('./WorldDefaultHeading.mjs').WorldDefaultHeading>, pools: ReadonlyArray<import('./WorldDefaultPool.mjs').WorldDefaultPool>}} fields
   */
  constructor({ key, label, headings, pools }) {
    this.key = key;
    this.label = label;
    this.headings = Object.freeze([...headings]);
    this.pools = Object.freeze([...pools]);
    Object.freeze(this);
  }

  /**
   * @param {string} headingKey
   * @returns {import('./WorldDefaultHeading.mjs').WorldDefaultHeading | null}
   */
  headingByKey(headingKey) {
    return this.headings.find((heading) => heading.key === headingKey) ?? null;
  }
}
