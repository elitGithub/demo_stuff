export class CollapsibleSection {
  static Settings = Object.freeze({
    DetailsTag: 'details',
    SummaryTag: 'summary',
    BodyTag: 'div',
    ToggleEvent: 'toggle',
    SectionClass: 'card-section',
    TitleClass: 'card-section-title',
    BodyClass: 'card-section-body',
    SummaryIdSuffix: '-summary',
  });

  /**
   * @param {{documentRef: Document, id: string, key: string, title: string, openKeys: Set<string>}} options
   * @returns {{details: HTMLElement, content: HTMLElement}}
   */
  static build({ documentRef, id, key, title, openKeys }) {
    const details = documentRef.createElement(CollapsibleSection.Settings.DetailsTag);
    details.id = id;
    details.className = CollapsibleSection.Settings.SectionClass;
    details.open = openKeys.has(key);
    details.addEventListener(CollapsibleSection.Settings.ToggleEvent, () => {
      if (!details.isConnected) {
        return;
      }
      if (details.open) {
        openKeys.add(key);
      } else {
        openKeys.delete(key);
      }
    });
    const summary = documentRef.createElement(CollapsibleSection.Settings.SummaryTag);
    summary.id = `${id}${CollapsibleSection.Settings.SummaryIdSuffix}`;
    summary.className = CollapsibleSection.Settings.TitleClass;
    summary.textContent = title;
    const content = documentRef.createElement(CollapsibleSection.Settings.BodyTag);
    content.className = CollapsibleSection.Settings.BodyClass;
    details.append(summary, content);
    return { details, content };
  }
}
