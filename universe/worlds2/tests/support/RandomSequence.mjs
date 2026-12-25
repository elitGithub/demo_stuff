export class RandomSequence {
  static Settings = Object.freeze({
    FirstIndex: 0,
    Step: 1,
    ExhaustedPrefix: 'Random sequence exhausted at index ',
    ExhaustedSuffix: '.',
  });

  /**
   * @param {ReadonlyArray<number>} sequence
   * @returns {() => number}
   * @throws {Error}
   */
  static of(sequence) {
    const settings = RandomSequence.Settings;
    let cursor = settings.FirstIndex;
    return () => {
      if (cursor >= sequence.length) {
        throw new Error(`${settings.ExhaustedPrefix}${cursor}${settings.ExhaustedSuffix}`);
      }
      const nextValue = sequence[cursor];
      cursor += settings.Step;
      return nextValue;
    };
  }

  static {
    Object.freeze(this);
  }
}
