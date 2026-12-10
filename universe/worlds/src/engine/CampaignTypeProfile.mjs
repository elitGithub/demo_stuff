import { CampaignType } from '../store/enums/CampaignType.mjs';

export class CampaignTypeProfile {
  static #ModelSlot = Object.freeze({
    Director: 'director',
    Composer: 'composer',
    Main: 'main',
    Recurring: 'recurring',
    Scribe: 'scribe',
  });

  static #Profiles = Object.freeze({
    [CampaignType.Ensemble]: Object.freeze({
      type: CampaignType.Ensemble,
      alwaysRunNarrator: false,
      usesCharacterBrains: true,
      runsScribe: true,
      runsPedant: true,
      crossSceneNarratorHistory: false,
      usesEncounterNpcs: true,
      usesSoloEncounterSlots: false,
      enforcePlayerCompliance: false,
      requiredModelSlots: Object.freeze([
        CampaignTypeProfile.#ModelSlot.Director,
        CampaignTypeProfile.#ModelSlot.Composer,
        CampaignTypeProfile.#ModelSlot.Main,
        CampaignTypeProfile.#ModelSlot.Recurring,
        CampaignTypeProfile.#ModelSlot.Scribe,
      ]),
    }),
    [CampaignType.Solo]: Object.freeze({
      type: CampaignType.Solo,
      alwaysRunNarrator: true,
      usesCharacterBrains: false,
      runsScribe: false,
      runsPedant: false,
      crossSceneNarratorHistory: true,
      usesEncounterNpcs: true,
      usesSoloEncounterSlots: true,
      enforcePlayerCompliance: true,
      requiredModelSlots: Object.freeze([
        CampaignTypeProfile.#ModelSlot.Director,
        CampaignTypeProfile.#ModelSlot.Composer,
      ]),
    }),
  });

  /**
   * @param {string} campaignType
   * @returns {Readonly<{type: string, alwaysRunNarrator: boolean, usesCharacterBrains: boolean, runsScribe: boolean, runsPedant: boolean, crossSceneNarratorHistory: boolean, usesEncounterNpcs: boolean, usesSoloEncounterSlots: boolean, enforcePlayerCompliance: boolean, requiredModelSlots: ReadonlyArray<string>}>}
   * @throws {RangeError}
   */
  static for(campaignType) {
    CampaignType.label(campaignType);
    return CampaignTypeProfile.#Profiles[campaignType];
  }

  static {
    Object.freeze(this);
  }
}
