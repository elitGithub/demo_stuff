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
  static #RoleAttribute = 'role';
  static #RoleAlert = 'alert';
  static #ClickEvent = 'click';
  static #ButtonType = 'button';
  static #ClassSeparator = ' ';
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
    PillWarning: 'tag-pill is-warning',
    Button: 'btn',
    Compact: 'btn-compact',
    Loading: 'is-loading',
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
  });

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
  #element = null;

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
    this.#requestRender();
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
          keptEntries.set(characterId, { isOpen: true, page: null, busy: true });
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
      section.append(this.#buildAlert(this.#error, Css.AlertDanger, true));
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
      return section;
    }

    const status = this.#status;
    const isUnconfigured = status.modelConfigured === false;
    if (isUnconfigured) {
      section.append(this.#buildAlert(Text.NotConfigured, Css.AlertWarning, false));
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
            const toggle = this.#buildButton(BrainTab.#Format.summariesToggle(character.summaryCount), {
              id: `${Ids.SummariesPrefix}${characterId}`,
              compact: true,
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
    return section;
  }

  /**
   * @param {string} callbackName
   * @param {...unknown} callbackArgs
   * @returns {void}
   */
  #invoke(callbackName, ...callbackArgs) {
    if (typeof this.#callbacks[callbackName] === 'function') {
      void this.#callbacks[callbackName](...callbackArgs);
    }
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
   * @returns {HTMLElement}
   */
  #buildAlert(message, cssClass, hasAlertRole) {
    const alertBox = this.#documentRef.createElement('div');
    alertBox.className = cssClass;
    if (hasAlertRole) {
      alertBox.setAttribute(BrainTab.#RoleAttribute, BrainTab.#RoleAlert);
    }
    alertBox.textContent = message;
    return alertBox;
  }

  /**
   * @param {{shown: number, total: number, hasMore: boolean, busy: boolean, buttonId: string, onLoadMore: () => void}} options
   * @returns {HTMLElement}
   */
  #buildPager({ shown, total, hasMore, busy, buttonId, onLoadMore }) {
    const { Css, Text } = BrainTab.#Parts;
    const footer = this.#documentRef.createElement('div');
    footer.className = Css.Pager;
    footer.append(this.#buildMeta(BrainTab.#Format.showing(shown, total)));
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
