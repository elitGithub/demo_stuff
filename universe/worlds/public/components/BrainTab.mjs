import { AlertBanner } from './AlertBanner.mjs';
import { CharacterModal } from './CharacterModal.mjs';
import { LorebookSection } from './LorebookSection.mjs';
import { RelationshipsSection } from './RelationshipsSection.mjs';

export class BrainTab {
  static #Count = Object.freeze({ None: 0, One: 1 });
  static #Empty = '';
  static #NumberFormat = new Intl.NumberFormat('en-US');
  static #Pad = Object.freeze({ Length: 2, Char: '0' });
  static #CostDigits = 2;
  static #Separator = ', ';
  static #AriaExpanded = 'aria-expanded';
  static #AriaTrue = 'true';
  static #AriaFalse = 'false';
  static #ClickEvent = 'click';
  static #ButtonType = 'button';
  static #ClassSeparator = ' ';
  static #Tag = Object.freeze({
    Div: 'div',
    Span: 'span',
    Label: 'label',
    Input: 'input',
    Textarea: 'textarea',
  });
  static #ValueType = Object.freeze({ Object: 'object', String: 'string' });
  static #InputEvent = 'input';
  static #TextType = 'text';
  static #ForAttribute = 'for';
  static #TabIndexAttribute = 'tabindex';
  static #TabIndexProgrammatic = '-1';
  static #AriaRequired = 'aria-required';
  static #AriaHidden = 'aria-hidden';
  static #EmptyPage = Object.freeze({ items: Object.freeze([]), total: 0, nextCursor: null });

  static #Months = Object.freeze([
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]);

  static #Ids = Object.freeze({
    Retry: 'brain-retry',
    RunAll: 'brain-run-all',
    Stop: 'brain-stop',
    CharactersMore: 'brain-characters-more',
    CharacterPrefix: 'brain-character-',
    RunPrefix: 'brain-run-',
    SummariesPrefix: 'brain-summaries-',
    SummariesMorePrefix: 'brain-summaries-more-',
    ProposalsHeading: 'brain-proposals-heading',
    ReviewHeading: 'brain-review-heading',
    ProposalsMore: 'brain-proposals-more',
    ReviewMore: 'brain-review-more',
    ProposalsShow: 'brain-proposals-show',
    ReviewShow: 'brain-review-show',
    ProposalPrefix: 'brain-proposal-',
    ReviewPrefix: 'brain-review-',
    AcceptAllPrefix: 'brain-accept-all-',
    EditPrefix: 'brain-edit-',
    EditTextPrefix: 'brain-edit-text-',
    EditBondPrefix: 'brain-edit-bond-',
    EditTemperaturePrefix: 'brain-edit-temperature-',
    DropPrefix: 'brain-drop-',
    AcceptPrefix: 'brain-accept-',
    RemovePrefix: 'brain-remove-',
    RestorePrefix: 'brain-restore-',
    KeepPrefix: 'brain-keep-',
  });

  static #Css = Object.freeze({
    Section: 'inspector-section',
    Title: 'section-title',
    Meta: 'item-meta',
    AlertDanger: 'inline-alert is-danger',
    AlertWarning: 'inline-alert is-warning',
    List: 'card-list',
    Card: 'item-card',
    CardRow: 'item-card-row',
    CardTitle: 'item-title',
    Actions: 'action-row-end',
    Pager: 'pager-footer',
    Summary: 'brain-summary',
    SummaryText: 'brain-summary-text',
    PillDefault: 'tag-pill',
    PillStatus: 'tag-pill is-dirty',
    PillWarning: 'tag-pill is-warning',
    ChipRow: 'world-state-badge-row brain-rel-chips',
    EditStack: 'brain-edit-stack',
    Button: 'btn',
    Compact: 'btn-compact',
    Loading: 'is-loading',
    ListBlock: 'brain-list',
    RowText: 'brain-proposal-text',
    ListLine: 'brain-list-line',
    ListRefreshing: 'brain-list-refreshing',
    EditBox: 'brain-edit-box',
    FieldLabel: 'field-label',
    FieldControl: 'field-control',
    RequiredMarker: 'required-marker',
  });

  static #Variant = Object.freeze({
    Primary: 'btn-primary',
    Secondary: 'btn-secondary',
  });

  static #Text = Object.freeze({
    Title: 'Round',
    Loading: 'Loading brain...',
    Retry: 'Retry',
    NotConfigured: 'Brain round model is not configured. Set it in Settings.',
    NothingForAny: 'Nothing new for any main character since the last round.',
    Run: 'Run',
    Stop: 'Stop',
    Stopping: 'Stopping...',
    Starting: 'Starting...',
    LoadMore: 'Load more',
    Working: 'Loading...',
    LoadingSummaries: 'Loading summaries...',
    OutOfDate: 'Out of date',
    NothingNew: 'nothing new',
    DraftNote: 'card will be drafted',
    Waiting: 'waiting',
    Thinking: 'thinking...',
    Interrupted: 'interrupted',
    Done: 'done',
    Summarised: 'summarised',
    LeftOut: 'left out',
    CutOff: 'answer cut off',
    WaitingTitle: 'Waiting for your approval',
    ReviewTitle: 'Needs review',
    ProposalsEmpty: 'Nothing waits for your approval.',
    ReviewEmpty: 'Nothing needs review.',
    ChangedTurn: 'Based on a turn that has since changed.',
    AcceptAll: 'Accept all',
    FinishEdit: 'Finish or cancel the open edit first.',
    Edit: 'Edit',
    Cancel: 'Cancel',
    Drop: 'Drop',
    Accept: 'Accept',
    Remove: 'Remove',
    Restore: 'Restore',
    Keep: 'Keep',
    Refreshing: 'Refreshing...',
    ListChanged: 'List changed',
    Show: 'Show',
    EditLabel: 'Text',
    BondLabel: 'Standing bond',
    TemperatureLabel: 'Current temperature',
    TemperaturePlaceholder: 'Optional current emotional temperature',
    TemperaturePrefix: 'Now: ',
    ClearTemperature: 'Temperature: (cleared)',
    TurnPrefix: 'Turn #',
    DayPrefix: 'Day ',
    ScenePrefix: 'Scene ',
    RequiredMarker: '*',
  });

  static #Action = Object.freeze({
    Add: 'add',
    Replace: 'replace',
    Retire: 'retire',
    Field: 'field',
    RelRoot: 'rel_root',
    RelFacetAdd: 'rel_facet_add',
    RelFacetUpdate: 'rel_facet_update',
    RelFacetFade: 'rel_facet_fade',
    RelMilestone: 'rel_milestone',
  });

  static #HeadPrefix = Object.freeze({
    [BrainTab.#Action.Add]: 'New: ',
    [BrainTab.#Action.Replace]: 'Change: ',
    [BrainTab.#Action.Retire]: 'Retire: ',
    [BrainTab.#Action.Field]: 'Card: ',
    [BrainTab.#Action.RelRoot]: 'Relationship: ',
    [BrainTab.#Action.RelFacetAdd]: 'New facet: ',
    [BrainTab.#Action.RelFacetUpdate]: 'Update facet: ',
    [BrainTab.#Action.RelFacetFade]: 'Fade facet: ',
    [BrainTab.#Action.RelMilestone]: 'Milestone: ',
  });

  static #RelActions = new Set([
    BrainTab.#Action.RelRoot,
    BrainTab.#Action.RelFacetAdd,
    BrainTab.#Action.RelFacetUpdate,
    BrainTab.#Action.RelFacetFade,
    BrainTab.#Action.RelMilestone,
  ]);

  static #EntryState = Object.freeze({ Current: 'current', Retired: 'retired' });

  static #ListKey = Object.freeze({ Proposals: 'proposals', Review: 'review' });

  static #Noun = Object.freeze({
    NewTurn: Object.freeze({ one: 'new turn', many: 'new turns' }),
    Summary: Object.freeze({ one: 'summary', many: 'summaries' }),
    SummaryToRewrite: Object.freeze({ one: 'summary to rewrite', many: 'summaries to rewrite' }),
    ProposalWaiting: Object.freeze({ one: 'proposal waiting', many: 'proposals waiting' }),
    Proposal: Object.freeze({ one: 'proposal', many: 'proposals' }),
    TurnInFull: Object.freeze({ one: 'turn in full', many: 'turns in full' }),
    Character: Object.freeze({ one: 'character', many: 'characters' }),
    TagDropped: Object.freeze({ one: 'tag dropped', many: 'tags dropped' }),
  });

  static #RowState = Object.freeze({
    Queued: 'queued',
    Running: 'running',
    Done: 'done',
    Failed: 'failed',
  });

  static #Reason = Object.freeze({ ProposalsWaiting: 'proposals_waiting' });

  static #RoundEvent = Object.freeze({
    RoundStarted: 'round_started',
    CharacterStarted: 'character_started',
    SummaryDone: 'summary_done',
    CharacterDone: 'character_done',
    CharacterFailed: 'character_failed',
  });

  static #Callback = Object.freeze({
    Load: 'onLoadBrain',
    LoadMoreCharacters: 'onLoadMoreBrainCharacters',
    Run: 'onRunBrainRound',
    Stop: 'onStopBrainRound',
    LoadSummaries: 'onLoadBrainSummaries',
    LoadMoreProposals: 'onLoadMoreBrainProposals',
    LoadMoreReview: 'onLoadMoreBrainReview',
    AcceptProposal: 'onAcceptBrainProposal',
    DropProposal: 'onDropBrainProposal',
    AcceptAllProposals: 'onAcceptAllBrainProposals',
    Keep: 'onKeepEntry',
    Remove: 'onRemoveEntry',
    Restore: 'onRestoreEntry',
  });

  static #Lists = Object.freeze({
    [BrainTab.#ListKey.Proposals]: Object.freeze({
      title: BrainTab.#Text.WaitingTitle,
      headingId: BrainTab.#Ids.ProposalsHeading,
      moreId: BrainTab.#Ids.ProposalsMore,
      showId: BrainTab.#Ids.ProposalsShow,
      rowPrefix: BrainTab.#Ids.ProposalPrefix,
      emptyText: BrainTab.#Text.ProposalsEmpty,
      loadMoreCallback: BrainTab.#Callback.LoadMoreProposals,
      /**
       * @param {{id: string, refusal: string | null}} item
       * @returns {string}
       */
      mainButtonId: (item) => {
        return item.refusal === null
          ? `${BrainTab.#Ids.AcceptPrefix}${item.id}`
          : `${BrainTab.#Ids.DropPrefix}${item.id}`;
      },
    }),
    [BrainTab.#ListKey.Review]: Object.freeze({
      title: BrainTab.#Text.ReviewTitle,
      headingId: BrainTab.#Ids.ReviewHeading,
      moreId: BrainTab.#Ids.ReviewMore,
      showId: BrainTab.#Ids.ReviewShow,
      rowPrefix: BrainTab.#Ids.ReviewPrefix,
      emptyText: BrainTab.#Text.ReviewEmpty,
      loadMoreCallback: BrainTab.#Callback.LoadMoreReview,
      /**
       * @param {{id: string}} item
       * @returns {string}
       */
      mainButtonId: (item) => `${BrainTab.#Ids.KeepPrefix}${item.id}`,
    }),
  });

  static #Errors = Object.freeze({
    Options: 'BrainTab options must be a plain object.',
    DocumentRef: 'documentRef must be an object or null.',
    Callbacks: 'callbacks must be an object.',
    RequestRender: 'requestRender must be a function.',
  });

  static #Format = Object.freeze({
    /**
     * @param {number} value
     * @returns {string}
     */
    number: (value) => BrainTab.#NumberFormat.format(value),
    /**
     * @param {number} value
     * @returns {string}
     */
    pad: (value) => String(value).padStart(BrainTab.#Pad.Length, BrainTab.#Pad.Char),
    /**
     * @param {number} value
     * @param {{one: string, many: string}} noun
     * @returns {string}
     */
    counted: (value, noun) => {
      const nounText = value === BrainTab.#Count.One ? noun.one : noun.many;
      return `${BrainTab.#Format.number(value)} ${nounText}`;
    },
    /**
     * @param {number} shown
     * @param {number} total
     * @returns {string}
     */
    showing: (shown, total) => `Showing ${BrainTab.#Format.number(shown)} of ${BrainTab.#Format.number(total)}`,
    /**
     * @param {number} covered
     * @returns {string}
     */
    runAll: (covered) => `Run all (${covered})`,
    /**
     * @param {number} count
     * @returns {string}
     */
    summariesToggle: (count) => `Summaries (${BrainTab.#Format.number(count)})`,
    /**
     * @param {number} fromSeq
     * @param {number} toSeq
     * @returns {string}
     */
    summaryTitle: (fromSeq, toSeq) => `Turns ${fromSeq} to ${toSeq}`,
    /**
     * @param {number} written
     * @returns {string}
     */
    summarising: (written) => `summarising, ${BrainTab.#Format.number(written)} written`,
    /**
     * @param {string} message
     * @returns {string}
     */
    failed: (message) => `failed: ${message}`,
    /**
     * @param {string} message
     * @returns {string}
     */
    interruptedWith: (message) => `interrupted: ${message}`,
    /**
     * @param {number} day
     * @param {string} month
     * @param {string} hours
     * @param {string} minutes
     * @returns {string}
     */
    dateTime: (day, month, hours, minutes) => `${day} ${month} ${hours}:${minutes}`,
    /**
     * @param {string} text
     * @returns {string}
     */
    lastRoundLine: (text) => `Last round: ${text}`,
    /**
     * @param {string} title
     * @param {number} count
     * @returns {string}
     */
    heading: (title, count) => `${title} (${BrainTab.#Format.number(count)})`,
    /**
     * @param {string} text
     * @returns {string}
     */
    was: (text) => `was: ${text}`,
    /**
     * @param {string} text
     * @returns {string}
     */
    now: (text) => `now: ${text}`,
    /**
     * @param {number} accepted
     * @param {number} skipped
     * @returns {string}
     */
    acceptAllReport: (accepted, skipped) => {
      return `${BrainTab.#Format.number(accepted)} accepted, ${BrainTab.#Format.number(skipped)} could not be applied.`;
    },
    /**
     * @param {string} characterName
     * @param {string} kindText
     * @param {string} text
     * @returns {string}
     */
    reviewLine: (characterName, kindText, text) => `${characterName}, ${kindText}: ${text}`,
    /**
     * @param {string} date
     * @param {string} characters
     * @param {string} proposals
     * @returns {string}
     */
    roundSummary: (date, characters, proposals) => `${date}, ${characters}, ${proposals}`,
    /**
     * @param {string} summary
     * @param {string} cost
     * @returns {string}
     */
    withCost: (summary, cost) => `${summary}, $${cost}`,
    /**
     * @param {string} newTurnsText
     * @param {number} turnsInFull
     * @returns {string}
     */
    firstRoundSplit: (newTurnsText, turnsInFull) => {
      return `${newTurnsText}: about ${BrainTab.#Format.number(turnsInFull)} in full, older ones left to the book`;
    },
    /**
     * @param {string} newTurnsText
     * @param {string} inFull
     * @param {string} older
     * @param {string} summariesText
     * @returns {string}
     */
    olderSplit: (newTurnsText, inFull, older, summariesText) => {
      return `${newTurnsText}: about ${inFull} in full, about ${older} older in ${summariesText}`;
    },
    /**
     * @param {string} splitText
     * @param {number} storedSummaries
     * @returns {string}
     */
    withAlreadyWritten: (splitText, storedSummaries) => {
      return `${splitText}, ${BrainTab.#Format.number(storedSummaries)} already written`;
    },
    /**
     * @param {{proposals: number, readTurns: number, summarisedTurns: number, skippedTurns: number, droppedTags: number, truncated: boolean}} fields
     * @returns {string}
     */
    done: (fields) => {
      const { Text, Noun, Count, Separator } = BrainTab.#Parts;
      const parts = [
        Text.Done,
        BrainTab.#Format.counted(fields.proposals, Noun.Proposal),
        BrainTab.#Format.counted(fields.readTurns, Noun.TurnInFull),
      ];
      if (fields.summarisedTurns > Count.None) {
        parts.push(`${BrainTab.#Format.number(fields.summarisedTurns)} ${Text.Summarised}`);
      }
      if (fields.skippedTurns > Count.None) {
        parts.push(`${BrainTab.#Format.number(fields.skippedTurns)} ${Text.LeftOut}`);
      }
      if (fields.droppedTags > Count.None) {
        parts.push(BrainTab.#Format.counted(fields.droppedTags, Noun.TagDropped));
      }
      if (fields.truncated) {
        parts.push(Text.CutOff);
      }
      return parts.join(Separator);
    },
  });

  static #Parts = Object.freeze({
    Count: BrainTab.#Count,
    Text: BrainTab.#Text,
    Noun: BrainTab.#Noun,
    Css: BrainTab.#Css,
    Ids: BrainTab.#Ids,
    Variant: BrainTab.#Variant,
    RowState: BrainTab.#RowState,
    Reason: BrainTab.#Reason,
    RoundEvent: BrainTab.#RoundEvent,
    Callback: BrainTab.#Callback,
    Errors: BrainTab.#Errors,
    Separator: BrainTab.#Separator,
    Action: BrainTab.#Action,
    HeadPrefix: BrainTab.#HeadPrefix,
    EntryState: BrainTab.#EntryState,
    ListKey: BrainTab.#ListKey,
    Lists: BrainTab.#Lists,
  });

  #documentRef;
  #callbacks;
  #requestRender;
  #campaignId = null;
  #turnsInFull = null;
  #status = null;
  #characters = BrainTab.#EmptyPage;
  #charactersBusy = false;
  #summaries = new Map();
  #running = null;
  #lines = [];
  #error = BrainTab.#Empty;
  #loadPending = false;
  #refreshing = false;
  #element = null;
  #lists = BrainTab.#blankLists();
  #edits = new Map();
  #report = null;
  #reportError = BrainTab.#Empty;
  #notConfiguredDismissed = false;

  /**
   * @param {{documentRef: Document | null, callbacks: Record<string, Function>, requestRender: (focusId?: string) => void}} options
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const { Errors } = BrainTab.#Parts;
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError(Errors.Options);
    }
    const { documentRef, callbacks, requestRender } = options;
    if (documentRef !== null && typeof documentRef !== 'object') {
      throw new TypeError(Errors.DocumentRef);
    }
    if (callbacks === null || typeof callbacks !== 'object') {
      throw new TypeError(Errors.Callbacks);
    }
    if (typeof requestRender !== 'function') {
      throw new TypeError(Errors.RequestRender);
    }
    this.#documentRef = documentRef;
    this.#callbacks = callbacks;
    this.#requestRender = requestRender;
  }

  /**
   * @param {string | null} campaignId
   * @returns {void}
   */
  setCampaign(campaignId) {
    if (campaignId === this.#campaignId) {
      return;
    }
    this.#campaignId = campaignId;
    this.#status = null;
    this.#characters = BrainTab.#EmptyPage;
    this.#charactersBusy = false;
    this.#summaries = new Map();
    this.#running = null;
    this.#lines = [];
    this.#error = BrainTab.#Empty;
    this.#loadPending = false;
    this.#refreshing = false;
    this.#lists = BrainTab.#blankLists();
    this.#edits = new Map();
    this.#report = null;
    this.#reportError = BrainTab.#Empty;
    this.#notConfiguredDismissed = false;
    this.#requestRender();
  }

  /**
   * @param {{pending: number, needsReview: number}} counts
   * @returns {void}
   */
  setWaitingCounts({ pending, needsReview }) {
    const { ListKey } = BrainTab.#Parts;
    this.#lists[ListKey.Proposals].waiting = pending;
    this.#lists[ListKey.Review].waiting = needsReview;
    this.#requestRender();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append: boolean}} options
   * @returns {void}
   */
  setProposalsPage(page, { append }) {
    this.#dropRefusedEdits(page);
    this.#setPage(BrainTab.#ListKey.Proposals, page, append);
  }

  /**
   * @param {{items: Array<object>, nextCursor: string | null}} page
   * @returns {void}
   */
  mergeProposalsRefresh(page) {
    this.#dropRefusedEdits(page);
    this.#mergeRefresh(BrainTab.#ListKey.Proposals, page);
  }

  /**
   * @param {{items: Array<object>, nextCursor: string | null}} page
   * @returns {void}
   */
  mergeReviewRefresh(page) {
    this.#mergeRefresh(BrainTab.#ListKey.Review, page);
  }

  /**
   * @param {boolean} isRefreshing
   * @returns {void}
   */
  setListsRefreshing(isRefreshing) {
    this.#refreshing = isRefreshing;
    this.#requestRender();
  }

  /**
   * @returns {{characters: number, proposals: {rows: number, complete: boolean}, review: {rows: number, complete: boolean}}}
   */
  getShownRows() {
    const { ListKey } = BrainTab.#Parts;
    return {
      characters: this.#characters.items.length,
      proposals: this.#shownRowsOf(ListKey.Proposals),
      review: this.#shownRowsOf(ListKey.Review),
    };
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append: boolean}} options
   * @returns {void}
   */
  setReviewPage(page, { append }) {
    this.#setPage(BrainTab.#ListKey.Review, page, append);
  }

  /**
   * @param {number} limit
   * @returns {void}
   */
  setTurnsInFull(limit) {
    this.#turnsInFull = limit;
  }

  /**
   * @param {object} status
   * @returns {void}
   */
  setStatus(status) {
    this.#status = status;
    this.#loadPending = false;
    this.#requestRender();
  }

  /**
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setCharactersPage(page, { append = false } = {}) {
    const { Count, Callback } = BrainTab.#Parts;
    const items = append ? [...this.#characters.items, ...page.items] : [...page.items];
    this.#characters = { items, total: page.total, nextCursor: page.nextCursor };
    this.#charactersBusy = false;
    const reopenedIds = [];
    if (!append) {
      const summaryCounts = new Map(items.map((character) => [character.characterId, character.summaryCount]));
      const keptEntries = new Map();
      for (const [characterId, entry] of this.#summaries) {
        if (entry.isOpen && summaryCounts.get(characterId) > Count.None) {
          keptEntries.set(characterId, { isOpen: true, page: entry.page, busy: true });
          reopenedIds.push(characterId);
        }
      }
      this.#summaries = keptEntries;
    }
    this.#requestRender();
    for (const characterId of reopenedIds) {
      this.#invoke(Callback.LoadSummaries, characterId, null);
    }
  }

  /**
   * @param {string} characterId
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {{append?: boolean}} [options]
   * @returns {void}
   */
  setSummariesPage(characterId, page, { append = false } = {}) {
    const entry = this.#summaries.get(characterId);
    if (entry === undefined) {
      return;
    }
    entry.busy = false;
    if (!entry.isOpen) {
      return;
    }
    const items = append && entry.page !== null ? [...entry.page.items, ...page.items] : [...page.items];
    entry.page = { items, total: page.total, nextCursor: page.nextCursor };
    this.#requestRender();
  }

  /**
   * @param {{stopping: boolean} | null} state
   * @returns {void}
   * @throws {TypeError}
   */
  setRunning(state) {
    const { Ids } = BrainTab.#Parts;
    if (state === null) {
      this.#running = null;
      this.#lines = [];
      this.#status = null;
      this.#characters = BrainTab.#EmptyPage;
      this.#charactersBusy = false;
      this.#summaries = new Map();
      this.#loadPending = true;
      this.#requestRender();
      return;
    }
    const wasRunning = this.#running !== null;
    const activeElement = this.#documentRef?.activeElement ?? null;
    const takesFocus = !wasRunning && activeElement !== null && activeElement.id.startsWith(Ids.RunPrefix);
    if (!wasRunning) {
      this.#lines = [];
    }
    this.#running = { stopping: state.stopping };
    this.#requestRender();
    if (takesFocus) {
      this.#element.querySelector(`#${Ids.Stop}`).focus();
    }
  }

  /**
   * @param {{event: string, data: object}} roundEvent
   * @returns {void}
   */
  applyRoundEvent({ event, data }) {
    const { Text, RoundEvent } = BrainTab.#Parts;
    if (this.#running === null) {
      return;
    }
    if (event === RoundEvent.RoundStarted) {
      this.#lines = data.characters.map(({ characterId, name }) => ({ characterId, name, step: Text.Waiting }));
      this.#requestRender();
      return;
    }
    const line = this.#lines.find((candidate) => candidate.characterId === data.characterId);
    if (line === undefined) {
      return;
    }
    switch (event) {
      case RoundEvent.CharacterStarted:
        line.step = Text.Thinking;
        break;
      case RoundEvent.SummaryDone:
        line.step = BrainTab.#Format.summarising(data.written);
        break;
      case RoundEvent.CharacterDone:
        line.step = BrainTab.#Format.done(data);
        break;
      case RoundEvent.CharacterFailed:
        line.step = BrainTab.#Format.failed(data.message);
        break;
      default:
        return;
    }
    this.#requestRender();
  }

  /**
   * @param {string} message
   * @returns {void}
   */
  setError(message) {
    this.#error = message;
    this.#loadPending = false;
    this.#charactersBusy = false;
    for (const entry of this.#summaries.values()) {
      entry.busy = false;
    }
    for (const list of Object.values(this.#lists)) {
      list.moreBusy = false;
    }
    this.#requestRender();
  }

  /**
   * @returns {HTMLElement}
   */
  build() {
    const { Text, Noun, Css, Ids, Variant, Count, Callback, RowState, Reason, Separator } = BrainTab.#Parts;
    const section = this.#documentRef.createElement('section');
    section.className = Css.Section;
    this.#element = section;
    const title = this.#documentRef.createElement('h3');
    title.className = Css.Title;
    title.textContent = Text.Title;
    section.append(title);
    if (this.#error.length > Count.None) {
      const canDismissError = this.#status !== null || this.#running !== null;
      section.append(
        this.#buildAlert(
          this.#error,
          Css.AlertDanger,
          true,
          canDismissError
            ? () => {
                this.#error = BrainTab.#Empty;
                this.#requestRender();
              }
            : null,
        ),
      );
    }

    if (this.#running !== null) {
      if (this.#lines.length === Count.None) {
        section.append(this.#buildMeta(Text.Starting));
      }
      for (const line of this.#lines) {
        const lineCard = this.#documentRef.createElement('div');
        lineCard.className = Css.Card;
        const lineName = this.#documentRef.createElement('div');
        lineName.className = Css.CardTitle;
        lineName.textContent = line.name;
        lineCard.append(lineName, this.#buildMeta(line.step));
        section.append(lineCard);
      }
      const stopRow = this.#documentRef.createElement('div');
      stopRow.className = Css.Actions;
      stopRow.append(
        this.#buildButton(Text.Stop, {
          id: Ids.Stop,
          busy: this.#running.stopping,
          busyLabel: Text.Stopping,
          onClick: () => {
            this.#invoke(Callback.Stop);
          },
        }),
      );
      section.append(stopRow);
      this.#appendLists(section);
      return section;
    }

    if (this.#status === null) {
      if (this.#error.length > Count.None && !this.#loadPending) {
        section.append(
          this.#buildButton(Text.Retry, {
            id: Ids.Retry,
            onClick: () => {
              this.#error = BrainTab.#Empty;
              this.#loadPending = true;
              this.#requestRender();
              this.#invoke(Callback.Load);
            },
          }),
        );
      } else {
        section.append(this.#buildMeta(Text.Loading));
      }
      this.#appendLists(section);
      return section;
    }

    const status = this.#status;
    const isUnconfigured = status.modelConfigured === false;
    if (isUnconfigured && !this.#notConfiguredDismissed) {
      section.append(
        this.#buildAlert(Text.NotConfigured, Css.AlertWarning, false, () => {
          this.#notConfiguredDismissed = true;
          this.#requestRender();
        }),
      );
    }

    if (this.#characters.total > Count.None) {
      const list = this.#documentRef.createElement('div');
      list.className = Css.List;
      for (const character of this.#characters.items) {
        const { characterId } = character;
        const card = this.#documentRef.createElement('div');
        card.id = `${Ids.CharacterPrefix}${characterId}`;
        card.className = Css.Card;
        const name = this.#documentRef.createElement('div');
        name.className = Css.CardTitle;
        name.textContent = character.name;
        let detailText;
        if (!character.covered) {
          detailText = character.reason === Reason.ProposalsWaiting
            ? BrainTab.#Format.counted(character.pendingProposals, Noun.ProposalWaiting)
            : Text.NothingNew;
        } else {
          const detailParts = [];
          if (character.newTurns > Count.None) {
            const newTurnsText = BrainTab.#Format.counted(character.newTurns, Noun.NewTurn);
            if (this.#turnsInFull === null || character.newTurns <= this.#turnsInFull) {
              detailParts.push(newTurnsText);
            } else if (character.firstRound) {
              detailParts.push(BrainTab.#Format.firstRoundSplit(newTurnsText, this.#turnsInFull));
            } else {
              const older = character.newTurns - this.#turnsInFull;
              const summaryTotal = Math.max(Math.ceil(older / this.#turnsInFull), character.storedSummaries);
              let splitText = BrainTab.#Format.olderSplit(
                newTurnsText,
                BrainTab.#Format.number(this.#turnsInFull),
                BrainTab.#Format.number(older),
                BrainTab.#Format.counted(summaryTotal, Noun.Summary),
              );
              if (character.storedSummaries > Count.None) {
                splitText = BrainTab.#Format.withAlreadyWritten(splitText, character.storedSummaries);
              }
              detailParts.push(splitText);
            }
          }
          if (character.draft) {
            detailParts.push(Text.DraftNote);
          }
          if (character.staleSummaries > Count.None) {
            detailParts.push(BrainTab.#Format.counted(character.staleSummaries, Noun.SummaryToRewrite));
          }
          detailText = detailParts.join(Separator);
        }
        card.append(name, this.#buildMeta(detailText));
        const { lastRow } = character;
        if (lastRow !== null) {
          let rowText;
          if (lastRow.state === RowState.Queued) {
            rowText = Text.Waiting;
          } else if (lastRow.state === RowState.Running) {
            rowText = Text.Thinking;
          } else if (lastRow.state === RowState.Done) {
            rowText = BrainTab.#Format.done(lastRow);
          } else if (lastRow.state === RowState.Failed) {
            rowText = BrainTab.#Format.failed(lastRow.message);
          } else {
            rowText = lastRow.message === null
              ? Text.Interrupted
              : BrainTab.#Format.interruptedWith(lastRow.message);
          }
          card.append(this.#buildMeta(BrainTab.#Format.lastRoundLine(rowText)));
        }

        const hasSummaries = character.summaryCount > Count.None;
        if (hasSummaries || character.covered) {
          const actions = this.#documentRef.createElement('div');
          actions.className = Css.Actions;
          if (hasSummaries) {
            const entry = this.#summaries.get(characterId);
            const isOpen = entry !== undefined && entry.isOpen;
            const isRefreshingRows = entry !== undefined && entry.busy && entry.page !== null;
            const toggle = this.#buildButton(BrainTab.#Format.summariesToggle(character.summaryCount), {
              id: `${Ids.SummariesPrefix}${characterId}`,
              compact: true,
              busy: isRefreshingRows,
              onClick: () => {
                let toggled = this.#summaries.get(characterId);
                if (toggled === undefined) {
                  toggled = { isOpen: false, page: null, busy: false };
                  this.#summaries.set(characterId, toggled);
                }
                this.#error = BrainTab.#Empty;
                toggled.isOpen = !toggled.isOpen;
                const shouldLoad = toggled.isOpen && toggled.page === null && !toggled.busy;
                if (shouldLoad) {
                  toggled.busy = true;
                }
                this.#requestRender();
                if (shouldLoad) {
                  this.#invoke(Callback.LoadSummaries, characterId, null);
                }
              },
            });
            toggle.setAttribute(BrainTab.#AriaExpanded, isOpen ? BrainTab.#AriaTrue : BrainTab.#AriaFalse);
            actions.append(toggle);
          }
          if (character.covered) {
            actions.append(
              this.#buildButton(Text.Run, {
                id: `${Ids.RunPrefix}${characterId}`,
                variant: Variant.Primary,
                compact: true,
                disabled: isUnconfigured,
                onClick: () => {
                  this.#error = BrainTab.#Empty;
                  this.#requestRender();
                  this.#invoke(Callback.Run, [characterId]);
                },
              }),
            );
          }
          card.append(actions);
        }

        const openEntry = this.#summaries.get(characterId);
        if (openEntry !== undefined && openEntry.isOpen) {
          const panel = this.#documentRef.createElement('div');
          panel.className = Css.List;
          if (openEntry.page === null) {
            if (openEntry.busy) {
              panel.append(this.#buildMeta(Text.LoadingSummaries));
            }
          } else {
            for (const summary of openEntry.page.items) {
              const summaryCard = this.#documentRef.createElement('div');
              summaryCard.className = Css.Summary;
              const summaryHead = this.#documentRef.createElement('div');
              summaryHead.className = Css.CardRow;
              const summaryTitle = this.#documentRef.createElement('span');
              summaryTitle.className = Css.CardTitle;
              summaryTitle.textContent = BrainTab.#Format.summaryTitle(summary.fromSeq, summary.toSeq);
              summaryHead.append(summaryTitle);
              if (summary.stale) {
                const pill = this.#documentRef.createElement('span');
                pill.className = Css.PillWarning;
                pill.textContent = Text.OutOfDate;
                summaryHead.append(pill);
              }
              const summaryText = this.#documentRef.createElement('div');
              summaryText.className = Css.SummaryText;
              summaryText.textContent = summary.text;
              summaryCard.append(summaryHead, summaryText);
              panel.append(summaryCard);
            }
            if (openEntry.page.total > Count.None) {
              panel.append(
                this.#buildPager({
                  shown: openEntry.page.items.length,
                  total: openEntry.page.total,
                  hasMore: openEntry.page.nextCursor !== null,
                  busy: openEntry.busy,
                  buttonId: `${Ids.SummariesMorePrefix}${characterId}`,
                  held: null,
                  onLoadMore: () => {
                    const liveEntry = this.#summaries.get(characterId);
                    if (liveEntry === undefined || liveEntry.busy) {
                      return;
                    }
                    liveEntry.busy = true;
                    this.#error = BrainTab.#Empty;
                    this.#requestRender();
                    this.#invoke(Callback.LoadSummaries, characterId, liveEntry.page.nextCursor);
                  },
                }),
              );
            }
          }
          card.append(panel);
        }
        list.append(card);
      }
      section.append(list);
      section.append(
        this.#buildPager({
          shown: this.#characters.items.length,
          total: this.#characters.total,
          hasMore: this.#characters.nextCursor !== null,
          busy: this.#charactersBusy,
          buttonId: Ids.CharactersMore,
          held: null,
          onLoadMore: () => {
            if (this.#charactersBusy) {
              return;
            }
            this.#charactersBusy = true;
            this.#error = BrainTab.#Empty;
            this.#requestRender();
            this.#invoke(Callback.LoadMoreCharacters, this.#characters.nextCursor);
          },
        }),
      );
    }

    if (status.covered === Count.None) {
      section.append(this.#buildMeta(Text.NothingForAny));
    } else {
      const runAllRow = this.#documentRef.createElement('div');
      runAllRow.className = Css.Actions;
      runAllRow.append(
        this.#buildButton(BrainTab.#Format.runAll(status.covered), {
          id: Ids.RunAll,
          variant: Variant.Primary,
          disabled: isUnconfigured,
          onClick: () => {
            this.#error = BrainTab.#Empty;
            this.#requestRender();
            this.#invoke(Callback.Run, null);
          },
        }),
      );
      section.append(runAllRow);
    }

    if (status.lastRound !== null) {
      const { lastRound } = status;
      const startedAt = new Date(lastRound.startedAt);
      const date = BrainTab.#Format.dateTime(
        startedAt.getDate(),
        BrainTab.#Months[startedAt.getMonth()],
        BrainTab.#Format.pad(startedAt.getHours()),
        BrainTab.#Format.pad(startedAt.getMinutes()),
      );
      let roundText = BrainTab.#Format.roundSummary(
        date,
        BrainTab.#Format.counted(lastRound.characters, Noun.Character),
        BrainTab.#Format.counted(lastRound.proposals, Noun.Proposal),
      );
      if (lastRound.costUsd !== null) {
        roundText = BrainTab.#Format.withCost(roundText, lastRound.costUsd.toFixed(BrainTab.#CostDigits));
      }
      section.append(this.#buildMeta(BrainTab.#Format.lastRoundLine(roundText)));
    }
    this.#appendLists(section);
    return section;
  }

  /**
   * @returns {Record<string, {items: Array<object>, nextCursor: string | null, held: {items: Array<object>, nextCursor: string | null} | null, loaded: boolean, moreBusy: boolean, waiting: number, rows: Map<string, {busyId: string | null, message: string}>}>}
   */
  static #blankLists() {
    return Object.fromEntries(
      Object.values(BrainTab.#ListKey).map((key) => [
        key,
        {
          items: [],
          nextCursor: null,
          held: null,
          loaded: false,
          moreBusy: false,
          waiting: BrainTab.#Count.None,
          rows: new Map(),
        },
      ]),
    );
  }

  /**
   * @param {string} key
   * @param {{items: Array<object>, total: number, nextCursor: string | null}} page
   * @param {boolean} append
   * @returns {void}
   */
  #setPage(key, page, append) {
    const list = this.#lists[key];
    list.items = append ? [...list.items, ...page.items] : [...page.items];
    list.nextCursor = page.nextCursor;
    list.held = null;
    list.loaded = true;
    list.moreBusy = false;
    BrainTab.#addMissingRows(list, page);
    this.#requestRender();
  }

  /**
   * @param {{rows: Map<string, {busyId: string | null, message: string}>}} list
   * @param {{items: Array<object>}} page
   * @returns {void}
   */
  static #addMissingRows(list, page) {
    for (const item of page.items) {
      if (!list.rows.has(item.id)) {
        list.rows.set(item.id, { busyId: null, message: BrainTab.#Empty });
      }
    }
  }

  /**
   * @param {{items: Array<object>}} page
   * @returns {void}
   */
  #dropRefusedEdits(page) {
    for (const item of page.items) {
      if (item.refusal !== null) {
        this.#edits.delete(item.id);
      }
    }
  }

  /**
   * @param {string} key
   * @param {{items: Array<object>, nextCursor: string | null}} page
   * @returns {void}
   */
  #mergeRefresh(key, page) {
    const list = this.#lists[key];
    if (!list.loaded) {
      this.#setPage(key, page, false);
      return;
    }
    BrainTab.#addMissingRows(list, page);
    const hasSameRows = page.items.length === list.items.length
      && page.items.every((item, index) => item.id === list.items[index].id);
    if (hasSameRows) {
      list.items = [...page.items];
      list.nextCursor = page.nextCursor;
      list.held = null;
    } else {
      const pageItems = new Map(page.items.map((item) => [item.id, item]));
      list.items = list.items.map((item) => pageItems.get(item.id) ?? item);
      list.held = { items: [...page.items], nextCursor: page.nextCursor };
    }
    list.moreBusy = false;
    this.#requestRender();
  }

  /**
   * @param {string} key
   * @returns {{rows: number, complete: boolean}}
   */
  #shownRowsOf(key) {
    const list = this.#lists[key];
    return { rows: list.items.length, complete: list.nextCursor === null };
  }

  /**
   * @param {{items: Array<object>, held: {items: Array<object>} | null, rows: Map<string, object>}} list
   * @param {string} rowId
   * @returns {void}
   */
  static #removeRow(list, rowId) {
    list.items = list.items.filter((item) => item.id !== rowId);
    if (list.held !== null) {
      list.held.items = list.held.items.filter((item) => item.id !== rowId);
    }
    list.rows.delete(rowId);
  }

  /**
   * @param {{action: string}} item
   * @returns {boolean}
   */
  static #replacesEntry(item) {
    return item.action === BrainTab.#Action.Replace || item.action === BrainTab.#Action.Retire;
  }

  /**
   * @param {string} callbackName
   * @param {...unknown} callbackArgs
   * @returns {unknown}
   */
  #invoke(callbackName, ...callbackArgs) {
    if (typeof this.#callbacks[callbackName] === 'function') {
      return this.#callbacks[callbackName](...callbackArgs);
    }
    return undefined;
  }

  /**
   * @returns {void}
   */
  #clearNotices() {
    this.#report = null;
    this.#reportError = BrainTab.#Empty;
    this.#error = BrainTab.#Empty;
  }

  /**
   * @param {HTMLElement} section
   * @returns {void}
   */
  #appendLists(section) {
    const { ListKey } = BrainTab.#Parts;
    section.append(this.#buildList(ListKey.Proposals), this.#buildList(ListKey.Review));
  }

  /**
   * @param {string} key
   * @param {string} focusId
   * @returns {void}
   */
  #loadMore(key, focusId) {
    const list = this.#lists[key];
    list.moreBusy = true;
    this.#requestRender(focusId);
    this.#invoke(BrainTab.#Lists[key].loadMoreCallback, list.nextCursor);
  }

  /**
   * @param {string} key
   * @param {Array<string>} rowIds
   * @param {string} buttonId
   * @param {string} callbackName
   * @param {...unknown} callbackArgs
   * @returns {Promise<{failure: string | null, result: unknown} | null>}
   */
  async #runRowAction(key, rowIds, buttonId, callbackName, ...callbackArgs) {
    const list = this.#lists[key];
    if (rowIds.some((rowId) => list.rows.get(rowId).busyId !== null)) {
      return null;
    }
    this.#clearNotices();
    for (const rowId of rowIds) {
      const row = list.rows.get(rowId);
      row.busyId = buttonId;
      row.message = BrainTab.#Empty;
    }
    this.#requestRender(BrainTab.#Empty);
    let failure = null;
    let result = null;
    try {
      result = await this.#invoke(callbackName, ...callbackArgs);
    } catch (rejection) {
      failure = rejection.message;
    }
    if (this.#lists[key] !== list) {
      return null;
    }
    for (const rowId of rowIds) {
      list.rows.get(rowId).busyId = null;
    }
    return { failure, result };
  }

  /**
   * @param {string} key
   * @param {string} itemId
   * @param {string} buttonId
   * @param {string} callbackName
   * @param {...unknown} callbackArgs
   * @returns {Promise<void>}
   */
  async #actOnRow(key, itemId, buttonId, callbackName, ...callbackArgs) {
    const { Count, Callback, ListKey } = BrainTab.#Parts;
    const config = BrainTab.#Lists[key];
    const list = this.#lists[key];
    const outcome = await this.#runRowAction(key, [itemId], buttonId, callbackName, ...callbackArgs);
    if (outcome === null) {
      return;
    }
    if (outcome.failure !== null) {
      list.rows.get(itemId).message = outcome.failure;
      this.#requestRender(BrainTab.#Empty);
      return;
    }
    const index = list.items.findIndex((item) => item.id === itemId);
    const rowElement = this.#element.querySelector(`#${config.rowPrefix}${itemId}`);
    const focused = this.#documentRef.activeElement;
    const focusFollows = focused === null
      || focused === this.#documentRef.body
      || (rowElement !== null && rowElement.contains(focused));
    const actedItem = list.items[index];
    if (callbackName === Callback.AcceptProposal && BrainTab.#replacesEntry(actedItem)) {
      BrainTab.#removeRow(this.#lists[ListKey.Review], actedItem.entryId);
    }
    BrainTab.#removeRow(list, itemId);
    this.#edits.delete(itemId);
    const target = list.items[index] ?? list.items[index - Count.One];
    let focusId = BrainTab.#Empty;
    if (focusFollows) {
      focusId = target === undefined ? config.headingId : config.mainButtonId(target);
    }
    const needsNextPage = list.items.length === Count.None && list.nextCursor !== null && !list.moreBusy;
    if (needsNextPage) {
      this.#loadMore(key, focusId);
    } else {
      this.#requestRender(focusId);
    }
  }

  /**
   * @param {string} key
   * @returns {HTMLElement}
   */
  #buildList(key) {
    const { Text, Css, Ids, Variant, Count, Callback, Action, HeadPrefix, EntryState, ListKey, Lists } = BrainTab.#Parts;
    const config = Lists[key];
    const list = this.#lists[key];
    const isProposals = key === ListKey.Proposals;
    const block = this.#documentRef.createElement('div');
    block.className = Css.ListBlock;
    const heading = this.#documentRef.createElement('h3');
    heading.id = config.headingId;
    heading.className = Css.Title;
    heading.setAttribute(BrainTab.#TabIndexAttribute, BrainTab.#TabIndexProgrammatic);
    heading.append(this.#documentRef.createTextNode(BrainTab.#Format.heading(config.title, list.waiting)));
    if (this.#refreshing) {
      const refreshingNote = this.#documentRef.createElement('span');
      refreshingNote.className = Css.ListRefreshing;
      refreshingNote.textContent = Text.Refreshing;
      heading.append(refreshingNote);
    }
    block.append(heading);
    if (isProposals && this.#report !== null) {
      block.append(
        this.#buildText(
          BrainTab.#Format.acceptAllReport(this.#report.accepted, this.#report.skipped),
          Css.ListLine,
        ),
      );
    }
    if (isProposals && this.#reportError.length > Count.None) {
      block.append(
        this.#buildAlert(this.#reportError, Css.AlertDanger, true, () => {
          this.#reportError = BrainTab.#Empty;
          this.#requestRender();
        }),
      );
    }
    if (!list.loaded) {
      block.append(this.#buildText(Text.Working, Css.ListLine));
      return block;
    }

    const groups = [];
    for (const item of list.items) {
      const lastGroup = groups.at(-Count.One);
      if (isProposals && lastGroup !== undefined && lastGroup.characterId === item.characterId) {
        lastGroup.items.push(item);
      } else {
        groups.push({ characterId: item.characterId, items: [item] });
      }
    }

    const cards = this.#documentRef.createElement('div');
    cards.className = Css.List;
    for (const group of groups) {
      if (isProposals) {
        const acceptAllId = `${Ids.AcceptAllPrefix}${group.characterId}`;
        const busyIds = group.items.map((item) => list.rows.get(item.id).busyId);
        const hasOpenEdit = group.items.some((item) => this.#edits.has(item.id));
        const groupHead = this.#documentRef.createElement('div');
        groupHead.className = Css.CardRow;
        const groupName = this.#documentRef.createElement('span');
        groupName.className = Css.CardTitle;
        groupName.textContent = group.items[Count.None].characterName;
        groupHead.append(groupName);
        if (group.items.some((item) => item.refusal === null)) {
          if (hasOpenEdit) {
            groupHead.append(this.#buildText(Text.FinishEdit, Css.ListLine));
          }
          groupHead.append(
            this.#buildButton(Text.AcceptAll, {
              id: acceptAllId,
              compact: true,
              busy: busyIds.includes(acceptAllId),
              disabled: hasOpenEdit || busyIds.some((busyId) => busyId !== null),
              onClick: async () => {
                const rowIds = group.items.filter((item) => item.refusal === null).map((item) => item.id);
                const outcome = await this.#runRowAction(
                  key,
                  rowIds,
                  acceptAllId,
                  Callback.AcceptAllProposals,
                  rowIds,
                );
                if (outcome === null) {
                  return;
                }
                if (outcome.failure === null) {
                  this.#report = outcome.result;
                } else {
                  this.#reportError = outcome.failure;
                }
                this.#requestRender(BrainTab.#Empty);
              },
            }),
          );
        }
        cards.append(groupHead);
      }
      const Tag = BrainTab.#Tag;
      const ValueType = BrainTab.#ValueType;
      for (const item of group.items) {
        const row = list.rows.get(item.id);
        const isRowBusy = row.busyId !== null;
        const card = this.#documentRef.createElement(Tag.Div);
        card.id = `${config.rowPrefix}${item.id}`;
        card.className = Css.Card;
        const actions = this.#documentRef.createElement(Tag.Div);
        actions.className = Css.Actions;
        if (isProposals) {
          const isRelProposal = BrainTab.#RelActions.has(item.action);
          const payload = item.payload !== null && typeof item.payload === ValueType.Object ? item.payload : {};
          const kindText = isRelProposal
            ? (item.aboutName ?? payload.toLabel ?? BrainTab.#Empty)
            : (item.action === Action.Field
              ? CharacterModal.fieldLabel(item.field)
              : LorebookSection.kindLabel(item.kind, item.aboutName));
          const head = this.#documentRef.createElement(Tag.Div);
          head.className = Css.CardTitle;
          head.textContent = `${HeadPrefix[item.action]}${kindText}`;
          card.append(head);

          if (isRelProposal) {
            const chips = this.#documentRef.createElement(Tag.Div);
            chips.className = Css.ChipRow;
            const facetKind = payload.facetKind ?? payload.kind ?? null;
            if (typeof facetKind === ValueType.String && facetKind.length > Count.None) {
              const kindChip = this.#documentRef.createElement(Tag.Span);
              kindChip.className = Css.PillStatus;
              kindChip.textContent = RelationshipsSection.EnumLabels.facetKind[facetKind] ?? facetKind;
              chips.append(kindChip);
            }
            if (typeof payload.strength === ValueType.String && payload.strength.length > Count.None) {
              const strengthChip = this.#documentRef.createElement(Tag.Span);
              strengthChip.className = Css.PillDefault;
              strengthChip.textContent = RelationshipsSection.EnumLabels.facetStrength[payload.strength] ?? payload.strength;
              chips.append(strengthChip);
            }
            if (typeof payload.weight === ValueType.String && payload.weight.length > Count.None) {
              const weightChip = this.#documentRef.createElement(Tag.Span);
              weightChip.className = Css.PillStatus;
              weightChip.textContent = RelationshipsSection.EnumLabels.milestoneWeight[payload.weight] ?? payload.weight;
              chips.append(weightChip);
            }
            if (Number.isInteger(payload.day)) {
              const dayChip = this.#documentRef.createElement(Tag.Span);
              dayChip.className = Css.PillDefault;
              dayChip.textContent = `${Text.DayPrefix}${payload.day}`;
              chips.append(dayChip);
            }
            if (Number.isInteger(payload.sceneNumber)) {
              const sceneChip = this.#documentRef.createElement(Tag.Span);
              sceneChip.className = Css.PillDefault;
              sceneChip.textContent = `${Text.ScenePrefix}${payload.sceneNumber}`;
              chips.append(sceneChip);
            }
            if (Number.isInteger(payload.turnSeq)) {
              const turnChip = this.#documentRef.createElement(Tag.Span);
              turnChip.className = Css.PillDefault;
              turnChip.textContent = `${Text.TurnPrefix}${payload.turnSeq}`;
              chips.append(turnChip);
            }
            if (typeof payload.visibility === ValueType.String && payload.visibility.length > Count.None) {
              const visChip = this.#documentRef.createElement(Tag.Span);
              visChip.className = payload.visibility === RelationshipsSection.Visibility.Hidden
                ? Css.PillWarning
                : Css.PillDefault;
              visChip.textContent = RelationshipsSection.EnumLabels.visibility[payload.visibility] ?? payload.visibility;
              chips.append(visChip);
            }
            if (chips.children.length > Count.None) {
              card.append(chips);
            }
          }

          const isEditing = this.#edits.has(item.id);
          const isReplace = item.action === Action.Replace;
          const isRelRoot = item.action === Action.RelRoot;
          const isRelFacetUpdate = item.action === Action.RelFacetUpdate;
          const isRelFacetFade = item.action === Action.RelFacetFade;
          const isEditable = item.action !== Action.Retire && !isRelFacetFade;
          const boxId = isRelRoot ? `${Ids.EditBondPrefix}${item.id}` : `${Ids.EditTextPrefix}${item.id}`;
          const hasCurrentText = typeof item.currentText === ValueType.String && item.currentText.length > Count.None;
          if (isReplace || ((isRelRoot || isRelFacetUpdate) && hasCurrentText)) {
            card.append(this.#buildText(BrainTab.#Format.was(item.currentText), Css.RowText));
          }
          if (isEditing && isRelRoot) {
            const editDraft = this.#edits.get(item.id);
            const stack = this.#documentRef.createElement(Tag.Div);
            stack.className = Css.EditStack;

            const bondField = this.#documentRef.createElement(Tag.Div);
            bondField.className = Css.EditBox;
            const bondLabel = this.#documentRef.createElement(Tag.Label);
            bondLabel.className = Css.FieldLabel;
            bondLabel.setAttribute(BrainTab.#ForAttribute, boxId);
            bondLabel.append(this.#documentRef.createTextNode(Text.BondLabel));
            const bondMarker = this.#documentRef.createElement(Tag.Span);
            bondMarker.className = Css.RequiredMarker;
            bondMarker.setAttribute(BrainTab.#AriaHidden, BrainTab.#AriaTrue);
            bondMarker.textContent = Text.RequiredMarker;
            bondLabel.append(bondMarker);
            const bondBox = this.#documentRef.createElement(Tag.Input);
            bondBox.id = boxId;
            bondBox.type = BrainTab.#TextType;
            bondBox.className = Css.FieldControl;
            bondBox.value = editDraft.bond;
            bondBox.disabled = isRowBusy;
            bondBox.setAttribute(BrainTab.#AriaRequired, BrainTab.#AriaTrue);
            bondBox.addEventListener(BrainTab.#InputEvent, () => {
              editDraft.bond = bondBox.value;
            });
            bondField.append(bondLabel, bondBox);

            const tempId = `${Ids.EditTemperaturePrefix}${item.id}`;
            const tempField = this.#documentRef.createElement(Tag.Div);
            tempField.className = Css.EditBox;
            const tempLabel = this.#documentRef.createElement(Tag.Label);
            tempLabel.className = Css.FieldLabel;
            tempLabel.setAttribute(BrainTab.#ForAttribute, tempId);
            tempLabel.textContent = Text.TemperatureLabel;
            const tempBox = this.#documentRef.createElement(Tag.Input);
            tempBox.id = tempId;
            tempBox.type = BrainTab.#TextType;
            tempBox.className = Css.FieldControl;
            tempBox.placeholder = Text.TemperaturePlaceholder;
            tempBox.value = editDraft.temperature;
            tempBox.disabled = isRowBusy;
            tempBox.addEventListener(BrainTab.#InputEvent, () => {
              editDraft.temperature = tempBox.value;
            });
            tempField.append(tempLabel, tempBox);

            stack.append(bondField, tempField);
            card.append(stack);
          } else if (isEditing) {
            const field = this.#documentRef.createElement(Tag.Div);
            field.className = Css.EditBox;
            const label = this.#documentRef.createElement(Tag.Label);
            label.className = Css.FieldLabel;
            label.setAttribute(BrainTab.#ForAttribute, boxId);
            label.append(this.#documentRef.createTextNode(Text.EditLabel));
            const marker = this.#documentRef.createElement(Tag.Span);
            marker.className = Css.RequiredMarker;
            marker.setAttribute(BrainTab.#AriaHidden, BrainTab.#AriaTrue);
            marker.textContent = Text.RequiredMarker;
            label.append(marker);
            const box = this.#documentRef.createElement(item.action === Action.Field ? Tag.Textarea : Tag.Input);
            box.id = boxId;
            box.className = Css.FieldControl;
            if (item.action !== Action.Field) {
              box.type = BrainTab.#TextType;
            }
            box.value = this.#edits.get(item.id);
            box.disabled = isRowBusy;
            box.setAttribute(BrainTab.#AriaRequired, BrainTab.#AriaTrue);
            box.addEventListener(BrainTab.#InputEvent, () => {
              this.#edits.set(item.id, box.value);
            });
            field.append(label, box);
            card.append(field);
          } else if (isRelRoot) {
            const proposedBond = typeof payload.bond === ValueType.String && payload.bond.length > Count.None
              ? payload.bond
              : BrainTab.#Empty;
            if (proposedBond.length > Count.None) {
              card.append(
                this.#buildText(
                  hasCurrentText ? BrainTab.#Format.now(proposedBond) : proposedBond,
                  Css.RowText,
                ),
              );
            }
            const hasStringTemp = typeof payload.temperature === ValueType.String;
            const trimmedTemp = hasStringTemp ? payload.temperature.trim() : BrainTab.#Empty;
            const hasEmptyProposedTemp = hasStringTemp && trimmedTemp.length === Count.None;
            const hasExistingTemp =
              typeof item.currentTemperature === ValueType.String &&
              item.currentTemperature.trim().length > Count.None;
            const isOrphanedTempClear =
              item.currentTemperature === null &&
              proposedBond.length === Count.None &&
              payload.visibility === undefined;
            if (trimmedTemp.length > Count.None) {
              card.append(this.#buildMeta(`${Text.TemperaturePrefix}${trimmedTemp}`));
            }
            if (hasEmptyProposedTemp && (hasExistingTemp || isOrphanedTempClear)) {
              card.append(this.#buildMeta(Text.ClearTemperature));
            }
          } else if (isReplace || (isRelFacetUpdate && hasCurrentText)) {
            const proposedText = item.text ?? payload.text ?? BrainTab.#Empty;
            card.append(this.#buildText(BrainTab.#Format.now(proposedText), Css.RowText));
          } else if (isRelFacetFade) {
            card.append(this.#buildText(item.currentText ?? item.text ?? BrainTab.#Empty, Css.RowText));
          } else if (isRelProposal) {
            const relBody = item.text ?? payload.text ?? payload.summary ?? BrainTab.#Empty;
            card.append(this.#buildText(relBody, Css.RowText));
          } else {
            card.append(
              this.#buildText(item.action === Action.Retire ? item.currentText : item.text, Css.RowText),
            );
          }
          if (item.basedOnChangedTurn) {
            card.append(this.#buildText(Text.ChangedTurn, Css.ListLine));
          }
          if (item.refusal !== null) {
            card.append(this.#buildText(item.refusal, Css.ListLine));
          } else if (isEditable) {
            const editId = `${Ids.EditPrefix}${item.id}`;
            actions.append(
              this.#buildButton(isEditing ? Text.Cancel : Text.Edit, {
                id: editId,
                compact: true,
                disabled: isRowBusy,
                onClick: () => {
                  this.#clearNotices();
                  if (isEditing) {
                    this.#edits.delete(item.id);
                    this.#requestRender(editId);
                  } else {
                    if (isRelRoot) {
                      const currentBond = typeof item.currentBond === ValueType.String
                        ? item.currentBond
                        : BrainTab.#Empty;
                      const currentTemperature = typeof item.currentTemperature === ValueType.String
                        ? item.currentTemperature
                        : BrainTab.#Empty;
                      this.#edits.set(item.id, {
                        bond: typeof payload.bond === ValueType.String && payload.bond.length > Count.None
                          ? payload.bond
                          : currentBond,
                        temperature: typeof payload.temperature === ValueType.String
                          ? payload.temperature
                          : currentTemperature,
                      });
                    } else if (isRelProposal) {
                      this.#edits.set(item.id, item.text ?? payload.text ?? payload.summary ?? BrainTab.#Empty);
                    } else {
                      this.#edits.set(item.id, item.text);
                    }
                    this.#requestRender(BrainTab.#Empty);
                    this.#element.querySelector(`#${boxId}`).focus();
                  }
                },
              }),
            );
          }
          const dropId = `${Ids.DropPrefix}${item.id}`;
          actions.append(
            this.#buildButton(Text.Drop, {
              id: dropId,
              compact: true,
              busy: row.busyId === dropId,
              disabled: isRowBusy,
              onClick: () => {
                this.#actOnRow(key, item.id, dropId, Callback.DropProposal, item.id);
              },
            }),
          );
          if (item.refusal === null) {
            const acceptId = `${Ids.AcceptPrefix}${item.id}`;
            actions.append(
              this.#buildButton(Text.Accept, {
                id: acceptId,
                variant: Variant.Primary,
                compact: true,
                busy: row.busyId === acceptId,
                disabled: isRowBusy,
                onClick: () => {
                  const takesReviewRow = BrainTab.#replacesEntry(item)
                    && this.#lists[ListKey.Review].items.some((entry) => entry.id === item.entryId);
                  let editPayload = null;
                  if (this.#edits.has(item.id)) {
                    const editedValue = this.#edits.get(item.id);
                    if (isRelRoot) {
                      editPayload = {
                        bond: editedValue.bond,
                        temperature: editedValue.temperature,
                      };
                    } else if (isRelProposal) {
                      editPayload = { text: editedValue };
                    } else {
                      editPayload = editedValue;
                    }
                  }
                  this.#actOnRow(
                    key,
                    item.id,
                    acceptId,
                    Callback.AcceptProposal,
                    item.id,
                    editPayload,
                    takesReviewRow,
                  );
                },
              }),
            );
          }
        } else {
          const kindText = LorebookSection.kindLabel(item.kind, item.aboutName);
          card.append(
            this.#buildText(BrainTab.#Format.reviewLine(item.characterName, kindText, item.text), Css.RowText),
          );
          card.append(this.#buildText(Text.ChangedTurn, Css.ListLine));
          const isCurrent = item.state === EntryState.Current;
          const secondId = `${isCurrent ? Ids.RemovePrefix : Ids.RestorePrefix}${item.id}`;
          const keepId = `${Ids.KeepPrefix}${item.id}`;
          actions.append(
            this.#buildButton(isCurrent ? Text.Remove : Text.Restore, {
              id: secondId,
              compact: true,
              busy: row.busyId === secondId,
              disabled: isRowBusy,
              onClick: () => {
                this.#actOnRow(
                  key,
                  item.id,
                  secondId,
                  isCurrent ? Callback.Remove : Callback.Restore,
                  item.characterId,
                  item.id,
                );
              },
            }),
            this.#buildButton(Text.Keep, {
              id: keepId,
              variant: Variant.Primary,
              compact: true,
              busy: row.busyId === keepId,
              disabled: isRowBusy,
              onClick: () => {
                this.#actOnRow(key, item.id, keepId, Callback.Keep, item.characterId, item.id);
              },
            }),
          );
        }
        card.append(actions);
        if (row.message.length > Count.None) {
          card.append(
            this.#buildAlert(row.message, Css.AlertDanger, true, () => {
              row.message = BrainTab.#Empty;
              this.#requestRender();
            }),
          );
        }
        cards.append(card);
      }
    }
    block.append(cards);

    if (list.items.length === Count.None && list.nextCursor === null && list.held === null) {
      block.append(this.#buildText(config.emptyText, Css.ListLine));
    } else {
      block.append(
        this.#buildPager({
          shown: list.items.length,
          total: list.waiting,
          hasMore: list.nextCursor !== null,
          busy: list.moreBusy,
          buttonId: config.moreId,
          held: list.held === null
            ? null
            : {
              showId: config.showId,
              onShow: () => {
                this.#clearNotices();
                this.#setPage(key, list.held, false);
                this.#requestRender(config.headingId);
              },
            },
          onLoadMore: () => {
            if (list.moreBusy) {
              return;
            }
            this.#clearNotices();
            this.#loadMore(key, BrainTab.#Empty);
          },
        }),
      );
    }
    return block;
  }

  /**
   * @param {string} text
   * @param {string} cssClass
   * @returns {HTMLElement}
   */
  #buildText(text, cssClass) {
    const line = this.#documentRef.createElement('div');
    line.className = cssClass;
    line.textContent = text;
    return line;
  }

  /**
   * @param {string} text
   * @returns {HTMLElement}
   */
  #buildMeta(text) {
    const meta = this.#documentRef.createElement('div');
    meta.className = BrainTab.#Css.Meta;
    meta.textContent = text;
    return meta;
  }

  /**
   * @param {string} message
   * @param {string} cssClass
   * @param {boolean} hasAlertRole
   * @param {(() => void) | null} [onDismiss]
   * @returns {HTMLElement}
   */
  #buildAlert(message, cssClass, hasAlertRole, onDismiss = null) {
    return AlertBanner.build({
      documentRef: this.#documentRef,
      message,
      className: cssClass,
      isAlertRole: hasAlertRole,
      onDismiss,
    });
  }

  /**
   * @param {{shown: number, total: number, hasMore: boolean, busy: boolean, buttonId: string, held: {showId: string, onShow: () => void} | null, onLoadMore: () => void}} options
   * @returns {HTMLElement}
   */
  #buildPager({ shown, total, hasMore, busy, buttonId, held, onLoadMore }) {
    const { Css, Text } = BrainTab.#Parts;
    const footer = this.#documentRef.createElement('div');
    footer.className = Css.Pager;
    if (held === null) {
      footer.append(this.#buildMeta(BrainTab.#Format.showing(shown, total)));
    } else {
      footer.append(
        this.#buildMeta(Text.ListChanged),
        this.#buildButton(Text.Show, { id: held.showId, compact: true, onClick: held.onShow }),
      );
    }
    if (hasMore) {
      footer.append(
        this.#buildButton(Text.LoadMore, {
          id: buttonId,
          compact: true,
          busy,
          busyLabel: Text.Working,
          onClick: onLoadMore,
        }),
      );
    }
    return footer;
  }

  /**
   * @param {string} text
   * @param {{id: string, variant?: string, compact?: boolean, busy?: boolean, busyLabel?: string, disabled?: boolean, onClick: () => void}} options
   * @returns {HTMLButtonElement}
   */
  #buildButton(
    text,
    {
      id,
      variant = BrainTab.#Variant.Secondary,
      compact = false,
      busy = false,
      busyLabel = BrainTab.#Text.Working,
      disabled = false,
      onClick,
    },
  ) {
    const { Css } = BrainTab.#Parts;
    const button = this.#documentRef.createElement('button');
    button.id = id;
    button.type = BrainTab.#ButtonType;
    const classes = [Css.Button, variant];
    if (compact) {
      classes.push(Css.Compact);
    }
    if (busy) {
      classes.push(Css.Loading);
    }
    button.className = classes.join(BrainTab.#ClassSeparator);
    button.disabled = busy || disabled;
    button.textContent = busy ? busyLabel : text;
    button.addEventListener(BrainTab.#ClickEvent, () => {
      onClick();
    });
    return button;
  }
}
