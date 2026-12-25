export const VisualStylePreset = Object.freeze({
  PainterlyFantasy: 'painterly_fantasy',
  CinematicPortrait: 'cinematic_portrait',
  AnimeCel: 'anime_cel',
  DarkOil: 'dark_oil',
  Photorealistic: 'photorealistic',
  Custom: 'custom',
  AllValues: Object.freeze([
    'painterly_fantasy',
    'cinematic_portrait',
    'anime_cel',
    'dark_oil',
    'photorealistic',
    'custom',
  ]),
  Settings: Object.freeze({
    UnknownMessage: 'Unknown VisualStylePreset: ',
    Labels: Object.freeze({
      PainterlyFantasy: 'Painterly Fantasy',
      CinematicPortrait: 'Cinematic',
      AnimeCel: 'Anime / Cel',
      DarkOil: 'Dark Oil Painting',
      Photorealistic: 'Photorealistic',
      Custom: 'Custom',
    }),
    PortraitSuffixes: Object.freeze({
      PainterlyFantasy: 'Painterly fantasy portrait, rich brushwork, warm rim lighting, detailed face',
      CinematicPortrait: 'Cinematic portrait, dramatic film lighting, shallow depth of field, 85mm lens',
      AnimeCel: 'Anime cel-shaded portrait, crisp linework, luminous shading, expressive eyes',
      DarkOil: 'Dark oil painting portrait, chiaroscuro lighting, textured canvas, moody palette',
      Photorealistic: 'Photorealistic studio portrait, natural skin texture, soft directional lighting, sharp focus',
      Custom: '',
    }),
    SceneSuffixes: Object.freeze({
      PainterlyFantasy: 'Painterly fantasy illustration, rich brushwork, atmospheric rim lighting, expressive composition',
      CinematicPortrait: 'Cinematic film still, dramatic lighting, shallow depth of field, 35mm cinema lens',
      AnimeCel: 'Anime cel-shaded key visual, crisp linework, luminous shading, detailed background art',
      DarkOil: 'Dark oil painting illustration, chiaroscuro lighting, textured canvas, moody rich palette',
      Photorealistic: 'Photorealistic cinematic still, natural textures, directional lighting, sharp depth of field',
      Custom: '',
    }),
  }),

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  label(value) {
    const labels = VisualStylePreset.Settings.Labels;
    switch (value) {
      case VisualStylePreset.PainterlyFantasy: {
        return labels.PainterlyFantasy;
      }
      case VisualStylePreset.CinematicPortrait: {
        return labels.CinematicPortrait;
      }
      case VisualStylePreset.AnimeCel: {
        return labels.AnimeCel;
      }
      case VisualStylePreset.DarkOil: {
        return labels.DarkOil;
      }
      case VisualStylePreset.Photorealistic: {
        return labels.Photorealistic;
      }
      case VisualStylePreset.Custom: {
        return labels.Custom;
      }
      default: {
        throw new RangeError(`${VisualStylePreset.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  portraitSuffix(value) {
    const suffixes = VisualStylePreset.Settings.PortraitSuffixes;
    switch (value) {
      case VisualStylePreset.PainterlyFantasy: {
        return suffixes.PainterlyFantasy;
      }
      case VisualStylePreset.CinematicPortrait: {
        return suffixes.CinematicPortrait;
      }
      case VisualStylePreset.AnimeCel: {
        return suffixes.AnimeCel;
      }
      case VisualStylePreset.DarkOil: {
        return suffixes.DarkOil;
      }
      case VisualStylePreset.Photorealistic: {
        return suffixes.Photorealistic;
      }
      case VisualStylePreset.Custom: {
        return suffixes.Custom;
      }
      default: {
        throw new RangeError(`${VisualStylePreset.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },

  /**
   * @param {string} value
   * @returns {string}
   * @throws {RangeError}
   */
  sceneSuffix(value) {
    const suffixes = VisualStylePreset.Settings.SceneSuffixes;
    switch (value) {
      case VisualStylePreset.PainterlyFantasy: {
        return suffixes.PainterlyFantasy;
      }
      case VisualStylePreset.CinematicPortrait: {
        return suffixes.CinematicPortrait;
      }
      case VisualStylePreset.AnimeCel: {
        return suffixes.AnimeCel;
      }
      case VisualStylePreset.DarkOil: {
        return suffixes.DarkOil;
      }
      case VisualStylePreset.Photorealistic: {
        return suffixes.Photorealistic;
      }
      case VisualStylePreset.Custom: {
        return suffixes.Custom;
      }
      default: {
        throw new RangeError(`${VisualStylePreset.Settings.UnknownMessage}${String(value)}`);
      }
    }
  },
});
