import { ProseDialOptions } from './ProseDialOptions.mjs';
import { SceneStyleOptions } from './SceneStyleOptions.mjs';

export class SceneStyleProfileEditor {
  static Settings = Object.freeze({
    Zero: 0,
    TextRows: 3,
    SampleRows: 2,
    TabPrefix: 'tab-',
    DensitySuffix: '-density',
    ShowTellSuffix: '-show-tell',
    SampleSuffix: '-sample',
    StringType: 'string',
    FunctionType: 'function',
    Tag: Object.freeze({
      Div: 'div',
      Button: 'button',
      Span: 'span',
      Label: 'label',
      Textarea: 'textarea',
      Select: 'select',
      Option: 'option',
    }),
    InputType: Object.freeze({
      Button: 'button',
    }),
    Event: Object.freeze({
      Click: 'click',
      Input: 'input',
      Change: 'change',
    }),
    Attr: Object.freeze({
      Role: 'role',
      Tablist: 'tablist',
      Tab: 'tab',
      Tabpanel: 'tabpanel',
      AriaLabel: 'aria-label',
      AriaSelected: 'aria-selected',
      AriaLabelledBy: 'aria-labelledby',
      AriaHidden: 'aria-hidden',
      For: 'for',
      True: 'true',
      False: 'false',
    }),
    Css: Object.freeze({
      Root: 'scene-style-profile-editor',
      PillBar: 'style-pill-bar',
      PillBase: 'style-pill',
      PillTokenPrefix: 'style-pill--',
      PillActive: 'is-active',
      PillLabel: 'style-pill-label',
      PillDot: 'style-pill-dot',
      CardBase: 'style-profile-card',
      CardTokenPrefix: 'style-profile-card--',
      CardHeader: 'style-profile-card-header',
      CardBadge: 'style-profile-badge',
      CardStatus: 'style-profile-status',
      FieldGroup: 'field-group',
      FieldLabel: 'field-label',
      FieldControl: 'field-control',
      OverrideGrid: 'prose-dials-grid',
    }),
    Text: Object.freeze({
      TablistAriaLabel: 'Scene styles',
      CustomizedStatus: 'Customized',
      DefaultStatus: 'Stock default',
      TextLabelSuffix: ' prose & pacing',
      DensityOverrideLabel: 'Density override',
      ShowTellOverrideLabel: 'Show / tell override',
      ProseSampleLabel: 'Prose sample override (optional)',
      ProseSamplePlaceholder: 'Optional per-scene prose sample overriding campaign sample (max 2,000 chars)',
    }),
  });

  /**
   * @param {string} idPrefix
   * @param {string} styleKey
   * @param {string} field
   * @returns {string}
   */
  static fieldIdFor(idPrefix, styleKey, field) {
    const cfg = SceneStyleProfileEditor.Settings;
    if (field === ProseDialOptions.ProfileField.ProseDensity) {
      return `${idPrefix}${styleKey}${cfg.DensitySuffix}`;
    }
    if (field === ProseDialOptions.ProfileField.ShowTell) {
      return `${idPrefix}${styleKey}${cfg.ShowTellSuffix}`;
    }
    if (field === ProseDialOptions.ProfileField.ProseSample) {
      return `${idPrefix}${styleKey}${cfg.SampleSuffix}`;
    }
    return `${idPrefix}${styleKey}`;
  }

  /**
   * @param {{documentRef: Document, idPrefix: string, profiles: Record<string, {text: string, proseDensity: string, showTell: string, proseSample: string}>, activeStyle?: string, disabled?: boolean, textareaClass?: string, onSelectStyle?: ((styleKey: string, tabId: string) => void) | null, onChangeProfile?: ((styleKey: string, field: string, value: string, elementId: string) => void) | null}} options
   * @returns {HTMLDivElement}
   */
  static build({
    documentRef,
    idPrefix,
    profiles,
    activeStyle = SceneStyleOptions[SceneStyleProfileEditor.Settings.Zero].value,
    disabled = false,
    textareaClass = SceneStyleProfileEditor.Settings.Css.FieldControl,
    onSelectStyle = null,
    onChangeProfile = null,
  }) {
    const cfg = SceneStyleProfileEditor.Settings;
    const activeOption = SceneStyleOptions.find((option) => option.value === activeStyle)
      ?? SceneStyleOptions[cfg.Zero];
    const resolvedTextareaClass = typeof textareaClass === cfg.StringType && textareaClass.length > cfg.Zero
      ? textareaClass
      : cfg.Css.FieldControl;

    const root = documentRef.createElement(cfg.Tag.Div);
    root.className = cfg.Css.Root;

    const pillBar = documentRef.createElement(cfg.Tag.Div);
    pillBar.className = cfg.Css.PillBar;
    pillBar.setAttribute(cfg.Attr.Role, cfg.Attr.Tablist);
    pillBar.setAttribute(cfg.Attr.AriaLabel, cfg.Text.TablistAriaLabel);

    let activeTabButton = null;
    let activeLabelSpan = null;
    for (const styleOption of SceneStyleOptions) {
      const styleProfile = profiles[styleOption.value];
      const isSelected = styleOption.value === activeOption.value;
      const isCustomized = ProseDialOptions.isProfileCustomized(styleOption, styleProfile);
      const tabId = `${idPrefix}${cfg.TabPrefix}${styleOption.value}`;

      const pillBtn = documentRef.createElement(cfg.Tag.Button);
      pillBtn.id = tabId;
      pillBtn.type = cfg.InputType.Button;
      pillBtn.setAttribute(cfg.Attr.Role, cfg.Attr.Tab);
      pillBtn.setAttribute(cfg.Attr.AriaSelected, isSelected ? cfg.Attr.True : cfg.Attr.False);
      pillBtn.className = isSelected
        ? `${cfg.Css.PillBase} ${cfg.Css.PillTokenPrefix}${styleOption.token} ${cfg.Css.PillActive}`
        : `${cfg.Css.PillBase} ${cfg.Css.PillTokenPrefix}${styleOption.token}`;
      pillBtn.disabled = disabled;

      const labelSpan = documentRef.createElement(cfg.Tag.Span);
      labelSpan.className = cfg.Css.PillLabel;
      labelSpan.textContent = styleOption.label;
      pillBtn.append(labelSpan);

      if (isCustomized) {
        pillBtn.append(SceneStyleProfileEditor.#createDot(documentRef));
      }

      if (isSelected) {
        activeTabButton = pillBtn;
        activeLabelSpan = labelSpan;
      }

      pillBtn.addEventListener(cfg.Event.Click, () => {
        if (disabled || isSelected) {
          return;
        }
        if (typeof onSelectStyle === cfg.FunctionType) {
          onSelectStyle(styleOption.value, tabId);
        }
      });
      pillBar.append(pillBtn);
    }
    root.append(pillBar);

    const activeProfile = profiles[activeOption.value];
    const activeTabId = `${idPrefix}${cfg.TabPrefix}${activeOption.value}`;
    const card = documentRef.createElement(cfg.Tag.Div);
    card.className = `${cfg.Css.CardBase} ${cfg.Css.CardTokenPrefix}${activeOption.token}`;
    card.setAttribute(cfg.Attr.Role, cfg.Attr.Tabpanel);
    card.setAttribute(cfg.Attr.AriaLabelledBy, activeTabId);

    const headerRow = documentRef.createElement(cfg.Tag.Div);
    headerRow.className = cfg.Css.CardHeader;

    const badge = documentRef.createElement(cfg.Tag.Span);
    badge.className = `${cfg.Css.CardBadge} ${cfg.Css.PillTokenPrefix}${activeOption.token}`;
    badge.textContent = activeOption.label;

    const statusSpan = documentRef.createElement(cfg.Tag.Span);
    statusSpan.className = cfg.Css.CardStatus;
    statusSpan.textContent = ProseDialOptions.isProfileCustomized(activeOption, activeProfile)
      ? cfg.Text.CustomizedStatus
      : cfg.Text.DefaultStatus;
    headerRow.append(badge, statusSpan);
    card.append(headerRow);

    /**
     * @returns {void}
     */
    const syncCustomizedState = () => {
      const customizedNow = ProseDialOptions.isProfileCustomized(activeOption, activeProfile);
      statusSpan.textContent = customizedNow ? cfg.Text.CustomizedStatus : cfg.Text.DefaultStatus;
      if (activeTabButton === null || activeLabelSpan === null) {
        return;
      }
      if (customizedNow) {
        activeTabButton.replaceChildren(activeLabelSpan, SceneStyleProfileEditor.#createDot(documentRef));
      } else {
        activeTabButton.replaceChildren(activeLabelSpan);
      }
    };

    const textId = SceneStyleProfileEditor.fieldIdFor(idPrefix, activeOption.value, ProseDialOptions.ProfileField.Text);
    const textArea = documentRef.createElement(cfg.Tag.Textarea);
    textArea.id = textId;
    textArea.className = resolvedTextareaClass;
    textArea.rows = cfg.TextRows;
    textArea.maxLength = ProseDialOptions.Limits.MaxSceneStyleTextLength;
    textArea.value = activeProfile.text;
    textArea.disabled = disabled;
    textArea.addEventListener(cfg.Event.Input, () => {
      activeProfile.text = textArea.value;
      syncCustomizedState();
      if (typeof onChangeProfile === cfg.FunctionType) {
        onChangeProfile(activeOption.value, ProseDialOptions.ProfileField.Text, textArea.value, textId);
      }
    });
    card.append(
      SceneStyleProfileEditor.#createField(
        documentRef,
        `${activeOption.label}${cfg.Text.TextLabelSuffix}`,
        textArea,
      ),
    );

    const overrideGrid = documentRef.createElement(cfg.Tag.Div);
    overrideGrid.className = cfg.Css.OverrideGrid;

    const densityId = SceneStyleProfileEditor.fieldIdFor(
      idPrefix,
      activeOption.value,
      ProseDialOptions.ProfileField.ProseDensity,
    );
    const densitySelect = SceneStyleProfileEditor.#createSelect({
      documentRef,
      id: densityId,
      options: ProseDialOptions.DensityOverrideOptions,
      value: activeProfile.proseDensity,
      disabled,
      /**
       * @param {string} nextValue
       * @returns {void}
       */
      onChange: (nextValue) => {
        activeProfile.proseDensity = nextValue;
        syncCustomizedState();
        if (typeof onChangeProfile === cfg.FunctionType) {
          onChangeProfile(activeOption.value, ProseDialOptions.ProfileField.ProseDensity, nextValue, densityId);
        }
      },
    });

    const showTellId = SceneStyleProfileEditor.fieldIdFor(
      idPrefix,
      activeOption.value,
      ProseDialOptions.ProfileField.ShowTell,
    );
    const showTellSelect = SceneStyleProfileEditor.#createSelect({
      documentRef,
      id: showTellId,
      options: ProseDialOptions.ShowTellOverrideOptions,
      value: activeProfile.showTell,
      disabled,
      /**
       * @param {string} nextValue
       * @returns {void}
       */
      onChange: (nextValue) => {
        activeProfile.showTell = nextValue;
        syncCustomizedState();
        if (typeof onChangeProfile === cfg.FunctionType) {
          onChangeProfile(activeOption.value, ProseDialOptions.ProfileField.ShowTell, nextValue, showTellId);
        }
      },
    });

    overrideGrid.append(
      SceneStyleProfileEditor.#createField(documentRef, cfg.Text.DensityOverrideLabel, densitySelect),
      SceneStyleProfileEditor.#createField(documentRef, cfg.Text.ShowTellOverrideLabel, showTellSelect),
    );
    card.append(overrideGrid);

    const sampleId = SceneStyleProfileEditor.fieldIdFor(
      idPrefix,
      activeOption.value,
      ProseDialOptions.ProfileField.ProseSample,
    );
    const sampleArea = documentRef.createElement(cfg.Tag.Textarea);
    sampleArea.id = sampleId;
    sampleArea.className = cfg.Css.FieldControl;
    sampleArea.rows = cfg.SampleRows;
    sampleArea.maxLength = ProseDialOptions.Limits.MaxSceneStyleSampleLength;
    sampleArea.placeholder = cfg.Text.ProseSamplePlaceholder;
    sampleArea.value = activeProfile.proseSample;
    sampleArea.disabled = disabled;
    sampleArea.addEventListener(cfg.Event.Input, () => {
      activeProfile.proseSample = sampleArea.value;
      syncCustomizedState();
      if (typeof onChangeProfile === cfg.FunctionType) {
        onChangeProfile(activeOption.value, ProseDialOptions.ProfileField.ProseSample, sampleArea.value, sampleId);
      }
    });
    card.append(SceneStyleProfileEditor.#createField(documentRef, cfg.Text.ProseSampleLabel, sampleArea));

    root.append(card);
    return root;
  }

  /**
   * @param {Document} documentRef
   * @returns {HTMLSpanElement}
   */
  static #createDot(documentRef) {
    const cfg = SceneStyleProfileEditor.Settings;
    const dot = documentRef.createElement(cfg.Tag.Span);
    dot.className = cfg.Css.PillDot;
    dot.setAttribute(cfg.Attr.AriaHidden, cfg.Attr.True);
    return dot;
  }

  /**
   * @param {Document} documentRef
   * @param {string} labelText
   * @param {HTMLElement} controlElement
   * @returns {HTMLDivElement}
   */
  static #createField(documentRef, labelText, controlElement) {
    const cfg = SceneStyleProfileEditor.Settings;
    const group = documentRef.createElement(cfg.Tag.Div);
    group.className = cfg.Css.FieldGroup;
    const label = documentRef.createElement(cfg.Tag.Label);
    label.className = cfg.Css.FieldLabel;
    label.setAttribute(cfg.Attr.For, controlElement.id);
    label.textContent = labelText;
    group.append(label, controlElement);
    return group;
  }

  /**
   * @param {{documentRef: Document, id: string, options: ReadonlyArray<{value: string, label: string}>, value: string, disabled: boolean, onChange: (value: string) => void}} config
   * @returns {HTMLSelectElement}
   */
  static #createSelect({ documentRef, id, options, value, disabled, onChange }) {
    const cfg = SceneStyleProfileEditor.Settings;
    const select = documentRef.createElement(cfg.Tag.Select);
    select.id = id;
    select.className = cfg.Css.FieldControl;
    select.disabled = disabled;
    for (const optionDef of options) {
      const optionEl = documentRef.createElement(cfg.Tag.Option);
      optionEl.value = optionDef.value;
      optionEl.textContent = optionDef.label;
      select.append(optionEl);
    }
    select.value = value;
    select.addEventListener(cfg.Event.Change, () => {
      onChange(select.value);
    });
    return select;
  }

  static {
    Object.freeze(this);
  }
}
