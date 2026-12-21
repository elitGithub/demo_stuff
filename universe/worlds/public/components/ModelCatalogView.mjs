export class ModelCatalogView {
  static LoadingText = 'Loading OpenRouter catalog...';
  static UnavailableText = 'OpenRouter models: 0 (unavailable)';
  static SelectPlaceholder = 'Select an OpenRouter model...';
  static RefreshLabel = 'Refresh OpenRouter models';
  static RefreshBusyLabel = 'Loading catalog...';
  static #ModeratedLabel = 'moderated';
  static #RefsBadge = '[Refs]';
  static #RefsCountPrefix = '[Refs ';
  static #CloseBracket = ']';
  static #TextOnlyBadge = '[Text-only]';
  static #GroupTitle = 'OpenRouter Catalog';
  static #EmptyText = '';
  static #Space = ' ';
  static #CommaSpace = ', ';
  static #OptionTag = 'option';
  static #OptgroupTag = 'optgroup';
  static #Zero = 0;
  static #One = 1;
  static #Thousand = 1000;
  static #StringType = 'string';
  static #NumberType = 'number';

  /**
   * @param {unknown} filterQuery
   * @returns {string}
   */
  static #normalizeFilter(filterQuery) {
    return typeof filterQuery === 'string' ? filterQuery.trim().toLowerCase() : '';
  }

  /**
   * @param {{openrouter: Array<object>} | null} catalog
   * @param {unknown} filterQuery
   * @param {{excludeImageOnly?: boolean, imageCapableOnly?: boolean, preferImageInput?: boolean}} [options]
   * @returns {Array<{id: string, name?: string, contextLength?: number, promptCostPerMillion?: number, completionCostPerMillion?: number, isModerated?: boolean, supportsImageOutput?: boolean, supportsImageInput?: boolean, isImageOnly?: boolean, maxReferenceImages?: number | null}>}
   */
  static matchingModels(
    catalog,
    filterQuery,
    { excludeImageOnly = true, imageCapableOnly = false, preferImageInput = false } = {},
  ) {
    const normalizedFilter = ModelCatalogView.#normalizeFilter(filterQuery);
    const rawModels = catalog === null ? [] : catalog.openrouter;
    const eligibleModels = rawModels.filter((model) => {
      if (imageCapableOnly) {
        return Boolean(model.supportsImageOutput);
      }
      if (excludeImageOnly) {
        return !Boolean(model.isImageOnly);
      }
      return true;
    });
    const filteredModels = normalizedFilter.length === ModelCatalogView.#Zero
      ? eligibleModels
      : eligibleModels.filter((model) => {
          return [model.id, model.name].some((field) => {
            return typeof field === ModelCatalogView.#StringType && field.toLowerCase().includes(normalizedFilter);
          });
        });
    if (preferImageInput) {
      return [...filteredModels].sort((leftModel, rightModel) => {
        const leftRank = leftModel.supportsImageInput === true ? ModelCatalogView.#Zero : ModelCatalogView.#One;
        const rightRank = rightModel.supportsImageInput === true ? ModelCatalogView.#Zero : ModelCatalogView.#One;
        return leftRank - rightRank;
      });
    }
    return filteredModels;
  }

  /**
   * @param {{id: string, contextLength?: number, promptCostPerMillion?: number, completionCostPerMillion?: number, isModerated?: boolean, supportsImageInput?: boolean, maxReferenceImages?: number | null}} model
   * @param {{includeInputRefBadge?: boolean}} [options]
   * @returns {string}
   */
  static optionLabel(model, { includeInputRefBadge = false } = {}) {
    const parts = [];
    if (Number.isInteger(model.contextLength)) {
      parts.push(`${Math.round(model.contextLength / ModelCatalogView.#Thousand)}k`);
    }
    if (
      typeof model.promptCostPerMillion === ModelCatalogView.#NumberType &&
      typeof model.completionCostPerMillion === ModelCatalogView.#NumberType
    ) {
      parts.push(`$${model.promptCostPerMillion}/$${model.completionCostPerMillion}`);
    }
    if (model.isModerated === true) {
      parts.push(ModelCatalogView.#ModeratedLabel);
    }
    const baseLabel = parts.length > ModelCatalogView.#Zero
      ? `${model.id} (${parts.join(ModelCatalogView.#CommaSpace)})`
      : model.id;
    if (!includeInputRefBadge) {
      return baseLabel;
    }
    let refBadge;
    if (Number.isInteger(model.maxReferenceImages)) {
      refBadge = model.maxReferenceImages > ModelCatalogView.#Zero
        ? `${ModelCatalogView.#RefsCountPrefix}${model.maxReferenceImages}${ModelCatalogView.#CloseBracket}`
        : ModelCatalogView.#TextOnlyBadge;
    } else {
      refBadge = model.supportsImageInput === true
        ? ModelCatalogView.#RefsBadge
        : ModelCatalogView.#TextOnlyBadge;
    }
    return `${baseLabel}${ModelCatalogView.#Space}${refBadge}`;
  }

  /**
   * @param {{openrouter: Array<object>, fetchedAt?: string | null, stale?: boolean} | null} catalog
   * @param {boolean} isLoading
   * @returns {string}
   */
  static statusText(catalog, isLoading) {
    if (isLoading) {
      return ModelCatalogView.LoadingText;
    }
    if (catalog === null) {
      return '';
    }
    if (typeof catalog.fetchedAt !== 'string' || catalog.fetchedAt.length === 0) {
      return ModelCatalogView.UnavailableText;
    }
    return catalog.stale
      ? `OpenRouter models: ${catalog.openrouter.length} (stale cache · ${catalog.fetchedAt})`
      : `OpenRouter models: ${catalog.openrouter.length} · Cached ${catalog.fetchedAt}`;
  }

  /**
   * @param {{documentRef: Document, selectElement: HTMLSelectElement, catalog: {openrouter: Array<object>} | null, currentValue: string, filterQuery: unknown, emptyOptionText: string, hiddenOptionText: string, excludeImageOnly?: boolean, imageCapableOnly?: boolean, preferImageInput?: boolean, includeInputRefBadge?: boolean}} options
   * @returns {void}
   */
  static populateSelect({
    documentRef,
    selectElement,
    catalog,
    currentValue,
    filterQuery,
    emptyOptionText,
    hiddenOptionText,
    excludeImageOnly = true,
    imageCapableOnly = false,
    preferImageInput = false,
    includeInputRefBadge = false,
  }) {
    const isFiltered = ModelCatalogView.#normalizeFilter(filterQuery).length > ModelCatalogView.#Zero;
    const matching = ModelCatalogView.matchingModels(catalog, filterQuery, {
      excludeImageOnly,
      imageCapableOnly,
      preferImageInput,
    });
    const totalCount = catalog === null
      ? ModelCatalogView.#Zero
      : ModelCatalogView.matchingModels(catalog, ModelCatalogView.#EmptyText, {
          excludeImageOnly,
          imageCapableOnly,
        }).length;
    const hasExactOption = matching.some((model) => model.id === currentValue);
    const isSavedValueHidden = isFiltered && currentValue.length > ModelCatalogView.#Zero && !hasExactOption;

    const emptyOption = documentRef.createElement(ModelCatalogView.#OptionTag);
    emptyOption.value = ModelCatalogView.#EmptyText;
    emptyOption.textContent = isSavedValueHidden ? hiddenOptionText : emptyOptionText;
    selectElement.replaceChildren(emptyOption);

    if (catalog !== null) {
      const group = documentRef.createElement(ModelCatalogView.#OptgroupTag);
      group.label = isFiltered
        ? `${ModelCatalogView.#GroupTitle} (${matching.length} of ${totalCount})`
        : `${ModelCatalogView.#GroupTitle} (${totalCount})`;
      for (const model of matching) {
        const option = documentRef.createElement(ModelCatalogView.#OptionTag);
        option.value = model.id;
        option.textContent = ModelCatalogView.optionLabel(model, { includeInputRefBadge });
        group.append(option);
      }
      selectElement.append(group);
    }

    selectElement.value = hasExactOption ? currentValue : ModelCatalogView.#EmptyText;
  }
}
