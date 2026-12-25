import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AvatarPromptBuilder } from '../public/components/AvatarPromptBuilder.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';

const PromptBuilderSuite = Object.freeze({
  ExpectedPresetIds: Object.freeze([
    'painterly_fantasy',
    'cinematic_portrait',
    'anime_cel',
    'dark_oil',
    'photorealistic',
    'custom',
  ]),
  ExpectedPresetCount: 6,
  MaxPromptChars: 2000,
  Zero: 0,
  LongRepeatCount: 900,
  Preset: Object.freeze({
    Painterly: 'painterly_fantasy',
    Cinematic: 'cinematic_portrait',
    Anime: 'anime_cel',
    DarkOil: 'dark_oil',
    Photorealistic: 'photorealistic',
    Custom: 'custom',
  }),
  Sample: Object.freeze({
    Name: 'Elara Vance',
    Age: '26',
    Height: '5 ft 7 in',
    Body: 'lean, wiry build',
    Hair: 'shoulder-length silver-white braid',
    Eyes: 'pale amber eyes',
    Face: 'sharp cheekbones and faint scar across brow',
    Features: 'silver crescent earring',
    Personality: 'Guarded curiosity beneath a dry, quiet poise.',
    Premise: 'Gaslamp intrigue in a flooded clockwork port city.',
    EmptyText: '',
    UnknownMark: '?',
    BlankSpaces: '   ',
    ManualPrefix: 'Storm-lit cloak collar, ',
    CustomOnlyPrompt: 'Charcoal sketch portrait with ink wash shadows and fierce gaze',
    RepeatWord: 'obsidian ',
    AgePrefix: 'age ',
    HairPrefix: 'hair:',
    BuildPrefix: 'build:',
    HeadAndShoulders: 'Head-and-shoulders character portrait',
    EllipsisBase: 'Moody ranger in the mist...',
    Space: ' ',
    CustomStyleNotes: 'ink-and-gold watercolor washes',
    CustomStyleWord: 'gilded ',
  }),
});

describe('AvatarPromptBuilder', () => {
  it('exposes six frozen style presets in order with custom having an empty suffix', () => {
    assert.equal(Object.isFrozen(AvatarPromptBuilder.StylePresets), true);
    assert.equal(AvatarPromptBuilder.StylePresets.length, PromptBuilderSuite.ExpectedPresetCount);
    assert.deepEqual(
      AvatarPromptBuilder.StylePresets.map((preset) => preset.id),
      PromptBuilderSuite.ExpectedPresetIds,
    );
    for (const preset of AvatarPromptBuilder.StylePresets) {
      assert.equal(Object.isFrozen(preset), true);
      if (preset.id === PromptBuilderSuite.Preset.Custom) {
        assert.equal(preset.promptSuffix, PromptBuilderSuite.Sample.EmptyText);
      } else {
        assert.ok(preset.promptSuffix.length > PromptBuilderSuite.Zero);
      }
    }
  });

  it('composes a portrait prompt from CharacterCard fields and campaign premise while omitting empty or unknown values', () => {
    const card = CharacterCard.fromObject({
      age: PromptBuilderSuite.Sample.Age,
      height: PromptBuilderSuite.Sample.Height,
      body: PromptBuilderSuite.Sample.Body,
      hair: PromptBuilderSuite.Sample.Hair,
      eyes: PromptBuilderSuite.Sample.Eyes,
      face: PromptBuilderSuite.Sample.Face,
      features: PromptBuilderSuite.Sample.Features,
      personalitySummary: PromptBuilderSuite.Sample.Personality,
    });
    const prompt = AvatarPromptBuilder.build({
      character: { name: PromptBuilderSuite.Sample.Name, card: card.toObject() },
      campaign: { premise: PromptBuilderSuite.Sample.Premise },
      stylePresetId: PromptBuilderSuite.Preset.Painterly,
    });

    assert.ok(prompt.includes(PromptBuilderSuite.Sample.HeadAndShoulders));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Name));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Age));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Height));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Body));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Hair));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Eyes));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Face));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Features));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Personality));
    assert.ok(prompt.includes(PromptBuilderSuite.Sample.Premise));
    assert.ok(prompt.endsWith(AvatarPromptBuilder.StylePresets[PromptBuilderSuite.Zero].promptSuffix));
    assert.ok(prompt.length <= PromptBuilderSuite.MaxPromptChars);

    const sparseCard = CharacterCard.fromObject({
      age: PromptBuilderSuite.Sample.UnknownMark,
      hair: PromptBuilderSuite.Sample.BlankSpaces,
      eyes: PromptBuilderSuite.Sample.Eyes,
    });
    const sparsePrompt = AvatarPromptBuilder.build({
      character: { name: PromptBuilderSuite.Sample.Name, card: sparseCard.toObject() },
      campaign: null,
      stylePresetId: PromptBuilderSuite.Preset.Custom,
    });
    assert.equal(sparsePrompt.includes(PromptBuilderSuite.Sample.AgePrefix), false);
    assert.equal(sparsePrompt.includes(PromptBuilderSuite.Sample.HairPrefix), false);
    assert.equal(sparsePrompt.includes(PromptBuilderSuite.Sample.BuildPrefix), false);
    assert.ok(sparsePrompt.includes(PromptBuilderSuite.Sample.Eyes));
  });

  it('clamps oversized prompts at or below 2000 chars while preserving style suffixes', () => {
    const hugeText = PromptBuilderSuite.Sample.RepeatWord.repeat(PromptBuilderSuite.LongRepeatCount);
    const hugeCard = CharacterCard.fromObject({
      hair: hugeText,
      face: hugeText,
      features: hugeText,
      personalitySummary: hugeText,
    });
    const built = AvatarPromptBuilder.build({
      character: { name: PromptBuilderSuite.Sample.Name, card: hugeCard.toObject() },
      campaign: { premise: hugeText },
      stylePresetId: PromptBuilderSuite.Preset.DarkOil,
    });
    const darkOilPreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.DarkOil,
    );
    assert.ok(built.length <= AvatarPromptBuilder.MaxPromptChars);
    assert.ok(built.endsWith(darkOilPreset.promptSuffix));

    const emptyBuilt = AvatarPromptBuilder.build({ character: null, campaign: null });
    assert.ok(emptyBuilt.startsWith(PromptBuilderSuite.Sample.HeadAndShoulders));
    assert.ok(emptyBuilt.length <= AvatarPromptBuilder.MaxPromptChars);
  });

  it('swaps trailing style suffixes cleanly across all presets without clobbering manual edits', () => {
    const basePrompt = AvatarPromptBuilder.build({
      character: {
        name: PromptBuilderSuite.Sample.Name,
        card: CharacterCard.fromObject({ hair: PromptBuilderSuite.Sample.Hair }).toObject(),
      },
      stylePresetId: PromptBuilderSuite.Preset.Painterly,
    });

    const manualEdited = `${PromptBuilderSuite.Sample.ManualPrefix}${basePrompt}`;
    const presetOrder = [
      PromptBuilderSuite.Preset.Painterly,
      PromptBuilderSuite.Preset.Cinematic,
      PromptBuilderSuite.Preset.Anime,
      PromptBuilderSuite.Preset.DarkOil,
      PromptBuilderSuite.Preset.Photorealistic,
      PromptBuilderSuite.Preset.Custom,
      PromptBuilderSuite.Preset.Painterly,
    ];

    let currentPrompt = manualEdited;
    for (let stepIndex = PromptBuilderSuite.Zero; stepIndex < presetOrder.length - 1; stepIndex += 1) {
      const prevId = presetOrder[stepIndex];
      const nextId = presetOrder[stepIndex + 1];
      currentPrompt = AvatarPromptBuilder.swapStyleSuffix(currentPrompt, prevId, nextId);
      assert.ok(currentPrompt.includes(PromptBuilderSuite.Sample.ManualPrefix));
      assert.ok(currentPrompt.includes(PromptBuilderSuite.Sample.Hair));
      assert.ok(currentPrompt.length <= AvatarPromptBuilder.MaxPromptChars);
      const nextPreset = AvatarPromptBuilder.StylePresets.find((preset) => preset.id === nextId);
      if (nextPreset.promptSuffix.length > PromptBuilderSuite.Zero) {
        assert.ok(currentPrompt.endsWith(nextPreset.promptSuffix));
      } else {
        assert.equal(
          AvatarPromptBuilder.StylePresets.some(
            (preset) => preset.promptSuffix.length > PromptBuilderSuite.Zero && currentPrompt.endsWith(preset.promptSuffix),
          ),
          false,
        );
      }
    }

    const preservedCustom = AvatarPromptBuilder.swapStyleSuffix(
      PromptBuilderSuite.Sample.CustomOnlyPrompt,
      PromptBuilderSuite.Preset.Painterly,
      PromptBuilderSuite.Preset.Anime,
    );
    const animePreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.Anime,
    );
    assert.ok(preservedCustom.startsWith(PromptBuilderSuite.Sample.CustomOnlyPrompt));
    assert.ok(preservedCustom.endsWith(animePreset.promptSuffix));

    const longCustom = PromptBuilderSuite.Sample.RepeatWord.repeat(PromptBuilderSuite.LongRepeatCount);
    const clampedSwap = AvatarPromptBuilder.swapStyleSuffix(
      longCustom,
      PromptBuilderSuite.Preset.Custom,
      PromptBuilderSuite.Preset.Photorealistic,
    );
    assert.ok(clampedSwap.length <= AvatarPromptBuilder.MaxPromptChars);
  });

  it('detects style presets accurately and preserves trailing ellipsis in swapStyleSuffix', () => {
    const darkOilPreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.DarkOil,
    );
    const animePreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.Anime,
    );
    const painterlyPreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.Painterly,
    );

    assert.equal(
      AvatarPromptBuilder.detectStylePreset(`${PromptBuilderSuite.Sample.CustomOnlyPrompt}. ${darkOilPreset.promptSuffix}`),
      PromptBuilderSuite.Preset.DarkOil,
    );
    assert.equal(
      AvatarPromptBuilder.detectStylePreset(`${PromptBuilderSuite.Sample.CustomOnlyPrompt}. ${animePreset.promptSuffix}`),
      PromptBuilderSuite.Preset.Anime,
    );
    assert.equal(
      AvatarPromptBuilder.detectStylePreset(PromptBuilderSuite.Sample.CustomOnlyPrompt),
      PromptBuilderSuite.Preset.Custom,
    );
    assert.equal(
      AvatarPromptBuilder.detectStylePreset(PromptBuilderSuite.Sample.BlankSpaces),
      PromptBuilderSuite.Preset.Custom,
    );

    const ellipsisPrompt = `${PromptBuilderSuite.Sample.EllipsisBase}${PromptBuilderSuite.Sample.Space}${painterlyPreset.promptSuffix}`;
    const strippedToCustom = AvatarPromptBuilder.swapStyleSuffix(
      ellipsisPrompt,
      PromptBuilderSuite.Preset.Painterly,
      PromptBuilderSuite.Preset.Custom,
    );
    assert.equal(strippedToCustom, PromptBuilderSuite.Sample.EllipsisBase);

    const swappedToAnime = AvatarPromptBuilder.swapStyleSuffix(
      ellipsisPrompt,
      PromptBuilderSuite.Preset.Painterly,
      PromptBuilderSuite.Preset.Anime,
    );
    assert.equal(
      swappedToAnime,
      `${PromptBuilderSuite.Sample.EllipsisBase}${PromptBuilderSuite.Sample.Space}${animePreset.promptSuffix}`,
    );
  });

  it('appends optional customStyle cleanly while preserving style preset detection and 2000-char clamp', () => {
    const darkOilPreset = AvatarPromptBuilder.StylePresets.find(
      (preset) => preset.id === PromptBuilderSuite.Preset.DarkOil,
    );
    const withCustom = AvatarPromptBuilder.build({
      character: {
        name: PromptBuilderSuite.Sample.Name,
        card: CharacterCard.fromObject({ hair: PromptBuilderSuite.Sample.Hair }).toObject(),
      },
      stylePresetId: PromptBuilderSuite.Preset.DarkOil,
      customStyle: PromptBuilderSuite.Sample.CustomStyleNotes,
    });
    assert.ok(withCustom.includes(PromptBuilderSuite.Sample.CustomStyleNotes));
    assert.ok(withCustom.endsWith(darkOilPreset.promptSuffix));
    assert.equal(AvatarPromptBuilder.detectStylePreset(withCustom), PromptBuilderSuite.Preset.DarkOil);
    assert.ok(withCustom.length <= PromptBuilderSuite.MaxPromptChars);

    const customPresetOnly = AvatarPromptBuilder.build({
      character: { name: PromptBuilderSuite.Sample.Name },
      stylePresetId: PromptBuilderSuite.Preset.Custom,
      customStyle: PromptBuilderSuite.Sample.CustomStyleNotes,
    });
    assert.ok(customPresetOnly.endsWith(PromptBuilderSuite.Sample.CustomStyleNotes));
    assert.ok(customPresetOnly.length <= PromptBuilderSuite.MaxPromptChars);

    const oversizedCustom = PromptBuilderSuite.Sample.CustomStyleWord.repeat(PromptBuilderSuite.LongRepeatCount);
    const clampedOversized = AvatarPromptBuilder.build({
      character: {
        name: PromptBuilderSuite.Sample.Name,
        card: CharacterCard.fromObject({
          features: PromptBuilderSuite.Sample.RepeatWord.repeat(PromptBuilderSuite.LongRepeatCount),
        }).toObject(),
      },
      stylePresetId: PromptBuilderSuite.Preset.DarkOil,
      customStyle: oversizedCustom,
    });
    assert.ok(clampedOversized.length <= PromptBuilderSuite.MaxPromptChars);
    assert.ok(clampedOversized.endsWith(darkOilPreset.promptSuffix));
  });
});
