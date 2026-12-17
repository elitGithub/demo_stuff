export const ImageAspectRatio = Object.freeze({
  Wide16x9: '16:9',
  Landscape4x3: '4:3',
  Square1x1: '1:1',
  Portrait3x4: '3:4',
  Tall9x16: '9:16',
  AllValues: Object.freeze(['16:9', '4:3', '1:1', '3:4', '9:16']),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown ImageAspectRatio: ',
    Labels: Object.freeze({
      Wide16x9: '16:9 Widescreen',
      Landscape4x3: '4:3 Classic',
      Square1x1: '1:1 Square',
      Portrait3x4: '3:4 Portrait',
      Tall9x16: '9:16 Vertical',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = ImageAspectRatio.Settings.Labels;
    switch (value) {
      case ImageAspectRatio.Wide16x9: {
        return labels.Wide16x9;
      }
      case ImageAspectRatio.Landscape4x3: {
        return labels.Landscape4x3;
      }
      case ImageAspectRatio.Square1x1: {
        return labels.Square1x1;
      }
      case ImageAspectRatio.Portrait3x4: {
        return labels.Portrait3x4;
      }
      case ImageAspectRatio.Tall9x16: {
        return labels.Tall9x16;
      }
      default: {
        throw new RangeError(`${ImageAspectRatio.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
