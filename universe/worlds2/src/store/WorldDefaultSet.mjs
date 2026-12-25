export class WorldDefaultSet {
  /**
   * @param {{key: string, label: string, headings: ReadonlyArray<import('./WorldDefaultHeading.mjs').WorldDefaultHeading>}} fields
   */
  constructor({ key, label, headings }) {
    this.key = key;
    this.label = label;
    this.headings = Object.freeze([...headings]);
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
