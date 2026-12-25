export class WorldDefaultVariant {
  /**
   * @param {{key: string, label: string, text: string}} fields
   */
  constructor({ key, label, text }) {
    this.key = key;
    this.label = label;
    this.text = text;
    Object.freeze(this);
  }
}
