export const VocabularyRegister = Object.freeze({
  Unset: 'unset',
  Plain: 'plain',
  Conversational: 'conversational',
  Hardboiled: 'hardboiled',
  Literary: 'literary',
  Ornate: 'ornate',
  Default: 'unset',
  AllValues: Object.freeze(['unset', 'plain', 'conversational', 'hardboiled', 'literary', 'ornate']),
  Settings: Object.freeze({
    StringType: 'string',
    UnknownMessage: 'Unknown VocabularyRegister: ',
    Labels: Object.freeze({
      Unset: 'Default (unset)',
      Plain: 'Plain (modern everyday)',
      Conversational: 'Conversational',
      Hardboiled: 'Hardboiled (punchy)',
      Literary: 'Literary',
      Ornate: 'Ornate (high fantasy)',
    }),
  }),

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  isValid(value) {
    return (
      typeof value === VocabularyRegister.Settings.StringType &&
      VocabularyRegister.AllValues.includes(value)
    );
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = VocabularyRegister.Settings.Labels;
    switch (value) {
      case VocabularyRegister.Unset: {
        return labels.Unset;
      }
      case VocabularyRegister.Plain: {
        return labels.Plain;
      }
      case VocabularyRegister.Conversational: {
        return labels.Conversational;
      }
      case VocabularyRegister.Hardboiled: {
        return labels.Hardboiled;
      }
      case VocabularyRegister.Literary: {
        return labels.Literary;
      }
      case VocabularyRegister.Ornate: {
        return labels.Ornate;
      }
      default: {
        throw new RangeError(`${VocabularyRegister.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
