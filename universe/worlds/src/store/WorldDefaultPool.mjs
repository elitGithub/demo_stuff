export class WorldDefaultPool {
  /**
   * @param {{label: string, setting: string, lines: ReadonlyArray<string>}} fields
   */
  constructor({ label, setting, lines }) {
    this.label = label;
    this.setting = setting;
    this.lines = Object.freeze([...lines]);
    Object.freeze(this);
  }
}
