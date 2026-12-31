import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ScribeAnswer } from './ScribeAnswer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeKnowledge } from './ScribeKnowledge.mjs';
import { ScribeLogCore } from './ScribeLogCore.mjs';
import { ScribeText } from './ScribeText.mjs';

export const ScribeReplay = Object.freeze({
  Inputs: new WeakMap(),

  Status: Object.freeze({
    InForce: 'InForce',
    Disputed: 'Disputed',
    Reported: 'Reported',
    Replaced: 'Replaced',
    Ended: 'Ended',
    Expired: 'Expired',
    Removed: 'Removed',
  }),

  Likeness: Object.freeze({
    Spelling: 'Spelling',
    SameName: 'SameName',
    Alias: 'Alias',
  }),

  Settings: Object.freeze({
    KindCategory: 'kind',
    TargetKey: 'target',
    TextKey: 'text',
    WordJoiner: ' ',
    Nothing: '',
    StringType: 'string',
    ObjectType: 'object',
    NumberType: 'number',
    Zero: 0,
    PinnedPosition: 0,
    ConditionRetainSceneCount: 2,
    SceneNumberKeyPrefix: 'scene:',
    SpanKeyPrefix: 'span:',
    AutoReplaceMovingCategories: Object.freeze(new Set(['location', 'status', 'role'])),
    MigratedRetireReason: 'migrated to structured world state',
  }),

  /**
   * @param {object} book
   * @param {string} id
   * @returns {string}
   */
  resolve(book, id) {
    const passed = [];
    let current = id;
    while (book.merged.has(current)) {
      passed.push(current);
      current = book.merged.get(current);
    }
    for (const step of passed) {
      book.merged.set(step, current);
    }
    return current;
  },

  /**
   * @param {object} book
   * @param {readonly string[]} ids
   * @returns {string[]}
   */
  resolveAll(book, ids) {
    const resolved = [];
    for (const id of ids) {
      const subject = ScribeReplay.resolve(book, id);
      if (!resolved.includes(subject)) {
        resolved.push(subject);
      }
    }
    return resolved;
  },

  /**
   * @param {object} book
   * @param {string} id
   * @param {string} subject
   * @returns {string}
   */
  owner(book, id, subject) {
    return ScribeReplay.resolve(book, book.split.get(id) ?? subject);
  },

  /**
   * @param {object} book
   * @param {string} first
   * @param {string} second
   * @returns {string}
   */
  pairKey(book, first, second) {
    return ScribeLogCore.pair(ScribeReplay.resolve(book, first), ScribeReplay.resolve(book, second));
  },

  /**
   * @param {{subject: string, category: string, target: string | null, targetText: string | null, text: string}} statement
   * @returns {string[]}
   * @throws {TypeError}
   */
  statementKeys(statement) {
    const settings = ScribeReplay.Settings;
    const wording = ScribeReplay.wording(statement.text);
    if (statement.category !== ScribeCategory.Settings.RelationCategory) {
      return [ScribeReplay.disputeKey(statement, wording)];
    }
    const keys = [];
    if (statement.target !== null) {
      keys.push(
        JSON.stringify([statement.subject, statement.category, settings.TargetKey, statement.target, wording]),
      );
    }
    const name = statement.targetText === null ? settings.Nothing : ScribeText.normaliseName(statement.targetText);
    if (name !== settings.Nothing) {
      keys.push(JSON.stringify([statement.subject, statement.category, settings.TextKey, name, wording]));
    }
    return keys;
  },

  /**
   * @param {object} book
   * @param {{subject: string, category: string, target: string | null, targetText: string | null, text: string}} mark
   * @returns {string[]}
   * @throws {TypeError}
   */
  markKeys(book, mark) {
    return ScribeReplay.statementKeys({
      subject: ScribeReplay.resolve(book, mark.subject),
      category: mark.category,
      ...ScribeCategory.scope(mark),
      target: mark.target === null ? null : ScribeReplay.resolve(book, mark.target),
      targetText: mark.targetText,
      text: mark.text,
    });
  },

  /**
   * @param {readonly object[]} facts
   * @param {object} issue
   * @returns {object | null}
   */
  supportedFact(facts, issue) {
    const candidates = facts.filter((fact) => {
      return (
        fact.subject === issue.subject &&
        fact.category === issue.category &&
        fact.target === issue.target &&
        fact.targetText === issue.targetText &&
        fact.cite === issue.cite &&
        ScribeCategory.same(fact.text, issue.book)
      );
    });
    const scope = ScribeCategory.scope({ ...issue, text: issue.book });
    const eligible = scope.form || scope.dimension
      ? candidates.filter((fact) => ScribeCategory.sameScope(fact, { ...issue, text: issue.book }))
      : candidates;
    return eligible.find((fact) => fact.id === issue.fact) ??
      (issue.cite !== null && eligible.length === 1 ? eligible[0] : null);
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @returns {boolean}
   * @throws {TypeError}
   */
  erase(book, fact) {
    const struck =
      book.removed.has(fact.id) ||
      (
        book.struck.size > 0 &&
        fact.origin !== ScribeLogCore.Origin.Operator &&
        !fact.made &&
        ScribeReplay.statementKeys(
          book.edits.has(fact.id) ? { ...fact, text: book.edits.get(fact.id).source.book } : fact,
        ).some((key) => book.struck.has(key))
      );
    if (struck) {
      fact.status = ScribeReplay.Status.Removed;
      book.facts.push(fact);
    }
    return struck;
  },

  /**
   * @param {object} book
   * @param {readonly object[]} rulings
   * @param {Object<string, Function>} handlers
   * @returns {void}
   * @throws {TypeError}
   */
  apply(book, rulings, handlers) {
    for (const [order, operation] of rulings.entries()) {
      if (Object.hasOwn(handlers, operation.type)) {
        handlers[operation.type](book, operation, order);
      }
    }
  },

  /**
   * @param {Map<string, {order: number}>} rulings
   * @param {string[]} keys
   * @param {{order: number} | undefined} found
   * @returns {{order: number} | undefined}
   */
  latest(rulings, keys, found) {
    let latest = found;
    for (const key of keys) {
      const candidate = rulings.get(key);
      if (candidate !== undefined && (latest === undefined || candidate.order > latest.order)) {
        latest = candidate;
      }
    }
    return latest;
  },

  /**
   * @param {object} book
   * @param {object} operation
   * @returns {string | null}
   */
  pinSlot(book, operation) {
    const fixed = ScribeLogCore.categoryKind(operation.category) === ScribeCategory.Kind.Fixed;
    if (!fixed || !book.subjects.has(operation.subject)) {
      return null;
    }
    let source = book.byId.get(operation.winner);
    if (!source && operation.category === ScribeCategory.Names.Build && operation.winner && operation.cite && !('form' in operation)) {
      const matching = book.facts.filter((fact) => {
        return (
          fact.cite === operation.cite &&
          fact.category === operation.category &&
          fact.subject === ScribeReplay.resolve(book, operation.subject) &&
          ScribeCategory.same(fact.text, operation.text)
        );
      });
      if (matching.length === 1) {
        [source] = matching;
      }
    }
    const scope = ScribeCategory.scope(source ?? operation);
    return ScribeReplay.keys(
      { ...operation, ...scope, subject: ScribeReplay.resolve(book, operation.subject) },
      ScribeCategory.Kind.Fixed,
    )[0];
  },

  /**
   * @param {{inheritedForms?: Readonly<Record<string, string>>}} book
   * @param {{id?: string, text?: string, form?: string | null, dimension?: string | null}} fact
   * @returns {string | null}
   */
  decisionForm(book, fact) {
    const forms = book.inheritedForms;
    return forms !== undefined && Object.hasOwn(forms, fact.id) ? forms[fact.id] : ScribeCategory.derive(fact).form;
  },

  /**
   * @param {{inheritedForms?: Readonly<Record<string, string>>}} book
   * @param {{id?: string, subject: string, category: string, text?: string, form?: string | null, dimension?: string | null, target?: string | null, targetText?: string | null}} fact
   * @param {string} [subject]
   * @returns {string}
   * @throws {TypeError}
   */
  decisionBase(book, fact, subject = fact.subject) {
    return fact.category === ScribeCategory.Names.Build
      ? JSON.stringify([subject, fact.category, ScribeReplay.decisionForm(book, fact)])
      : ScribeReplay.keys({ ...fact, subject }, ScribeCategory.Kind.Fixed)[0];
  },

  /**
   * @param {{inheritedForms?: Readonly<Record<string, string>>}} book
   * @param {{id?: string, subject: string, category: string, text?: string, evidence?: {attribute?: string}, form?: string | null, dimension?: string | null, target?: string | null, targetText?: string | null}} fact
   * @returns {string}
   * @throws {TypeError}
   */
  decisionField(book, fact) {
    return JSON.stringify([ScribeReplay.decisionBase(book, fact), fact.evidence?.attribute ?? fact.category]);
  },

  /**
   * @param {{inheritedForms: Record<string, string>, editForms: ReadonlyMap<string, string>}} book
   * @param {{id: string, category: string, text?: string, form?: string | null, dimension?: string | null}} fact
   * @param {{id?: string, category: string, text?: string, form?: string | null, dimension?: string | null}} named
   * @returns {void}
   */
  inherit(book, fact, named) {
    if (fact.category !== ScribeCategory.Names.Build || Object.hasOwn(book.inheritedForms, fact.id)) {
      return;
    }
    if (book.editForms.has(fact.id)) {
      book.inheritedForms[fact.id] = book.editForms.get(fact.id);
      return;
    }
    if (ScribeCategory.derive(fact).form !== null) {
      return;
    }
    const form = named.category === ScribeCategory.Names.Build ? ScribeReplay.decisionForm(book, named) : null;
    if (form !== null) {
      book.inheritedForms[fact.id] = form;
    }
  },

  /**
   * @param {object} book
   * @param {string} id
   * @returns {{id: string, subject: string, category: string, text: string, status: string, made: boolean, evidence?: {attribute?: string}, form?: string | null, dimension?: string | null, target: string | null, targetText: string | null}}
   * @throws {TypeError}
   */
  standing(book, id) {
    const fact = ScribeReplay.follow(book, id);
    if (fact === undefined) {
      throw new TypeError(`Fact not found: ${id}`);
    }
    return fact;
  },

  /**
   * @param {object} book
   * @param {{operation: object, position: number, origin: string}} item
   * @param {object | undefined} named
   * @returns {void}
   * @throws {TypeError}
   */
  refuse(book, item, named) {
    const fact = ScribeReplay.file(book, item, item.operation.becomes);
    if (fact !== null && named !== undefined) {
      ScribeReplay.inherit(book, fact, named);
    }
  },

  /**
   * @param {string} category
   * @returns {string | null}
   * @throws {TypeError}
   */
  kindOf(category) {
    if (category === ScribeCategory.Settings.RelationCategory) {
      return ScribeCategory.Kind.Moving;
    }
    const parsed = ScribeCategory.parse(category);
    return parsed === null ? null : parsed.kind;
  },

  /**
   * @param {string} text
   * @returns {string}
   * @throws {TypeError}
   */
  wording(text) {
    return ScribeText.words(text).join(ScribeReplay.Settings.WordJoiner);
  },

  /**
   * @param {object} fact
   * @returns {string}
   * @throws {TypeError}
   */
  filedValue(fact) {
    if (fact.evidence && Object.hasOwn(fact.evidence, 'valueSupplied')) {
      const original = fact.claims?.[0]?.text === fact.text;
      const explicit =
        original &&
        ScribeReplay.kindOf(fact.category) === ScribeCategory.Kind.Fixed &&
        fact.evidence.valueSupplied &&
        typeof fact.evidence.value === 'string';
      const value = explicit ? fact.evidence.value : fact.text;
      const wording = value.normalize('NFC').trim();
      return ScribeReplay.kindOf(fact.category) === ScribeCategory.Kind.Fixed
        ? JSON.stringify([fact.evidence.attribute ?? fact.category, wording])
        : wording;
    }
    return ScribeCategory.value(fact);
  },

  /**
   * @param {string} subject
   * @param {string} target
   * @returns {string}
   */
  targetKey(subject, target) {
    return JSON.stringify([
      subject,
      ScribeCategory.Settings.RelationCategory,
      ScribeReplay.Settings.TargetKey,
      target,
    ]);
  },

  /**
   * @param {object} fact
   * @returns {string | null}
   */
  textKey(fact) {
    const settings = ScribeReplay.Settings;
    const name = fact.targetText === null ? settings.Nothing : ScribeText.normaliseName(fact.targetText);
    if (name === settings.Nothing) {
      return null;
    }
    return JSON.stringify([fact.subject, fact.category, settings.TextKey, name]);
  },

  /**
   * @param {object} fact
   * @param {string} kind
   * @returns {string[]}
   * @throws {TypeError}
   */
  keys(fact, kind) {
    if (fact.category === ScribeCategory.Settings.RelationCategory) {
      if (fact.target !== null) {
        return [ScribeReplay.targetKey(fact.subject, fact.target)];
      }
      const text = ScribeReplay.textKey(fact);
      return text === null ? [] : [text];
    }
    if (kind === ScribeCategory.Kind.List) {
      return [JSON.stringify([fact.subject, fact.category, ScribeReplay.filedValue(fact)])];
    }
    const { form, dimension } = ScribeCategory.scope(fact);
    if (form || dimension) {
      return [JSON.stringify([fact.subject, fact.category, form, dimension])];
    }
    return [JSON.stringify([fact.subject, fact.category])];
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @param {string[]} keys
   * @returns {void}
   */
  enter(book, fact, keys) {
    for (const key of keys) {
      const holders = book.inForce.get(key) ?? new Set();
      holders.add(fact);
      book.inForce.set(key, holders);
    }
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @param {string[]} keys
   * @returns {void}
   */
  leave(book, fact, keys) {
    for (const key of keys) {
      book.inForce.get(key)?.delete(fact);
    }
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @param {string[]} keys
   * @returns {void}
   */
  supersedeMovingHolders(book, fact, keys) {
    const status = ScribeReplay.Status;
    if (
      fact.status !== status.InForce ||
      !ScribeReplay.Settings.AutoReplaceMovingCategories.has(fact.category)
    ) {
      return;
    }
    for (const key of keys) {
      const holders = [...(book.inForce.get(key) ?? [])];
      for (const holder of holders) {
        if (holder.id === fact.id || holder.pinned === true) {
          continue;
        }
        ScribeReplay.leave(book, holder, keys);
        holder.status = status.Replaced;
        holder.replacedBy = fact.id;
      }
    }
  },

  /**
   * @param {object | undefined} fact
   * @returns {boolean}
   */
  live(fact) {
    const status = ScribeReplay.Status;
    return fact !== undefined && (fact.status === status.InForce || fact.status === status.Disputed);
  },

  /**
   * @param {object} fact
   * @param {string} wording
   * @returns {string}
   */
  disputeKey(fact, wording) {
    const { form, dimension } = ScribeCategory.scope(fact);
    return form || dimension
      ? JSON.stringify([fact.subject, fact.category, form, dimension, wording])
      : JSON.stringify([fact.subject, fact.category, wording]);
  },

  /**
   * @param {object} book
   * @param {string | null | undefined} id
   * @returns {{id: string, subject: string, category: string, text: string, status: string, made: boolean, evidence?: {attribute?: string}, form?: string | null, dimension?: string | null, target: string | null, targetText: string | null} | undefined}
   */
  follow(book, id) {
    const passed = [];
    let current = id;
    while (book.fuller.has(current)) {
      passed.push(current);
      current = book.fuller.get(current);
    }
    for (const step of passed) {
      book.fuller.set(step, current);
    }
    return book.byId.get(current);
  },

  /**
   * @param {object} book
   * @param {string} subject
   * @param {string} text
   * @param {object | null} fact
   * @returns {void}
   */
  mention(book, subject, text, fact) {
    const mentions = book.mentions.get(subject) ?? [];
    mentions.push({ text, fact });
    book.mentions.set(subject, mentions);
  },

  /**
   * @param {object} book
   * @param {string} first
   * @param {string} second
   * @returns {void}
   */
  link(book, first, second) {
    for (const [one, two] of [
      [first, second],
      [second, first],
    ]) {
      const partners = book.pairs.get(one) ?? new Set();
      partners.add(two);
      book.pairs.set(one, partners);
    }
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @returns {void}
   */
  keep(book, fact) {
    book.facts.push(fact);
    book.byId.set(fact.id, fact);
    if (fact.category === ScribeLogCore.Settings.AkaCategory) {
      ScribeReplay.mention(book, fact.subject, fact.text, fact);
    }
  },

  /**
   * @param {object} book
   * @param {object} fact
   * @param {number} position
   * @returns {void}
   */
  mark(book, fact, position) {
    if (
      fact.category !== ScribeCategory.Settings.RelationCategory ||
      fact.target === null ||
      fact.target === fact.subject
    ) {
      return;
    }
    const forward = JSON.stringify([fact.subject, fact.target]);
    if (book.stale.has(forward)) {
      book.stale.delete(forward);
      return;
    }
    for (const back of book.inForce.get(ScribeReplay.targetKey(fact.target, fact.subject)) ?? []) {
      if (back.position < position) {
        book.stale.set(JSON.stringify([fact.target, fact.subject]), {
          subject: fact.target,
          target: fact.subject,
        });
      }
    }
  },

  /**
   * @param {object} operation
   * @param {string} id
   * @param {number} position
   * @returns {object}
   */
  claim(operation, id, position) {
    const scope = ScribeCategory.scope(operation);
    return {
      ...scope,
      ...(operation.ruledAttribute ? { ruledAttribute: operation.ruledAttribute } : {}),
      ...(operation.sourceStale ? { sourceStale: true } : {}),
      ...(operation.evidence ? { evidence: operation.evidence } : {}),
      ...(operation.evidence || scope.dimension
        ? {
            claims: [
              {
                id,
                text: operation.text,
                position,
                cite: operation.cite ?? null,
                evidence: operation.evidence ?? null,
              },
            ],
          }
        : {}),
    };
  },

  /**
   * @param {{scope?: unknown, hidden?: boolean, domains?: unknown}} operation
   * @returns {Readonly<{hidden: boolean, scope: string, domains: readonly string[]}>}
   */
  resolveFactScope(operation) {
    const scopes = ScribeAnswer.Scope;
    const validScopes = Object.values(scopes);
    const scope =
      typeof operation.scope === ScribeReplay.Settings.StringType && validScopes.includes(operation.scope)
        ? operation.scope
        : operation.hidden
          ? scopes.Hidden
          : scopes.Public;
    const domains =
      scope === scopes.Domain && Array.isArray(operation.domains)
        ? Object.freeze([...operation.domains])
        : Object.freeze([]);
    return Object.freeze({
      hidden: scope === scopes.Hidden,
      scope,
      domains,
    });
  },

  /**
   * @param {object} book
   * @param {{operation: object, position: number, origin: string}} item
   * @param {string} id
   * @returns {object | null}
   * @throws {TypeError}
   */
  file(book, item, id) {
    const operation = item.operation;
    const kind = ScribeReplay.kindOf(operation.category);
    if (kind === null) {
      return null;
    }
    const factScope = ScribeReplay.resolveFactScope(operation);
    const fact = {
      id,
      ...ScribeReplay.claim(operation, id, item.position),
      ...ScribeCategory.scope({ ...book.edits.get(id), category: operation.category }),
      subject: ScribeReplay.owner(book, id, operation.subject),
      category: operation.category,
      target: operation.target === null ? null : ScribeReplay.resolve(book, operation.target),
      targetText: operation.targetText,
      text: book.edits.get(id)?.text ?? operation.text,
      cite: operation.cite,
      position: item.position,
      origin: item.origin,
      hidden: factScope.hidden,
      scope: factScope.scope,
      domains: factScope.domains,
      told: [],
      widened: null,
      status: null,
      replacedBy: null,
      ended: null,
      pinned: false,
      made: false,
      ...(Array.isArray(operation.audience) ? { audience: ScribeReplay.resolveAll(book, operation.audience) } : {}),
    };
    book.sources?.push(fact);
    if (ScribeReplay.erase(book, fact)) {
      return null;
    }
    if (book.edits.has(id)) {
      ScribeReplay.inherit(book, fact, { category: fact.category, text: operation.text });
    }
    const keys = ScribeReplay.keys(fact, kind);
    if (
      (kind === ScribeCategory.Kind.Moving &&
        item.origin === ScribeLogCore.Origin.Story &&
        !book.decided.has(id) &&
        ['claimed', 'inferred', 'promised'].includes(fact.evidence?.attribution)) ||
      (operation.type === ScribeLogCore.Ruling.AddFact && operation.reported === true) ||
      (kind === ScribeCategory.Kind.Fixed &&
        item.origin === ScribeLogCore.Origin.Story &&
        !book.decided.has(id) &&
        keys.some((key) => {
          return [...(book.inForce.get(key) ?? [])].some((holder) => {
            return (
              !book.decided.has(holder.id) &&
              ScribeReplay.decisionField(book, holder) === ScribeReplay.decisionField(book, fact)
            );
          });
        }))
    ) {
      fact.status = ScribeReplay.Status.Reported;
      ScribeReplay.keep(book, fact);
      book.factSequences.set(fact.id, item.sequence ?? ScribeReplay.Settings.Zero);
      return fact;
    }
    fact.status = ScribeReplay.Status.InForce;
    ScribeReplay.supersedeMovingHolders(book, fact, keys);
    ScribeReplay.enter(book, fact, keys);
    ScribeReplay.keep(book, fact);
    book.factSequences.set(fact.id, item.sequence ?? ScribeReplay.Settings.Zero);
    if (typeof operation.other === 'string') {
      ScribeReplay.link(book, fact.subject, ScribeReplay.resolve(book, operation.other));
    }
    ScribeReplay.mark(book, fact, fact.position);
    return fact;
  },

  /**
   * @param {object} book
   * @param {object} operation
   * @param {object | undefined} named
   * @returns {boolean}
   */
  takes(book, operation, named) {
    return (
      named !== undefined &&
      (ScribeReplay.live(named) || named.status === ScribeReplay.Status.Reported) &&
      !book.decided.has(named.id) &&
      ScribeReplay.owner(book, operation.becomes, named.subject) === named.subject
    );
  },

  /**
   * @param {object} book
   * @param {{operation: object, position: number, origin: string}} item
   * @param {object} named
   * @returns {object | null}
   * @throws {TypeError}
   */
  succeed(book, item, named) {
    const status = ScribeReplay.Status;
    const operation = item.operation;
    const namedScope = ScribeReplay.resolveFactScope(named);
    const fact = {
      id: operation.becomes,
      ...ScribeReplay.claim({ ...ScribeCategory.scope(named), ...operation }, operation.becomes, item.position),
      ...ScribeCategory.scope({ ...book.edits.get(operation.becomes), category: operation.category }),
      subject: ScribeReplay.owner(book, operation.becomes, operation.changedSubject ? operation.subject : named.subject),
      category: operation.category,
      target: operation.target === null ? null : ScribeReplay.resolve(book, operation.target),
      targetText: operation.targetText,
      text: book.edits.get(operation.becomes)?.text ?? operation.text,
      cite: operation.cite,
      position: item.position,
      origin: item.origin,
      hidden: namedScope.hidden,
      scope: namedScope.scope,
      domains: namedScope.domains,
      told: [],
      widened: null,
      status: null,
      replacedBy: null,
      ended: null,
      pinned: false,
      made: false,
      ...(Array.isArray(named.audience) ? { audience: ScribeReplay.resolveAll(book, named.audience) } : {}),
    };
    book.sources?.push(fact);
    if (ScribeReplay.erase(book, fact)) {
      return null;
    }
    ScribeReplay.inherit(book, fact, named);
    fact.status = named.status;
    fact.replacedBy = named.replacedBy;
    const kind = ScribeReplay.kindOf(named.category);
    if (named.status === status.InForce) {
      ScribeReplay.leave(book, named, ScribeReplay.keys(named, kind));
      const factKeys = ScribeReplay.keys(fact, ScribeReplay.kindOf(fact.category));
      ScribeReplay.supersedeMovingHolders(book, fact, factKeys);
      ScribeReplay.enter(book, fact, factKeys);
    }
    named.status = status.Replaced;
    named.replacedBy = fact.id;
    ScribeReplay.keep(book, fact);
    book.factSequences.set(fact.id, item.sequence ?? ScribeReplay.Settings.Zero);
    if (operation.other !== null && operation.other !== undefined) {
      ScribeReplay.link(book, fact.subject, ScribeReplay.resolve(book, operation.other));
    }
    return fact;
  },

  Handlers: Object.freeze({
    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     * @throws {TypeError}
     */
    Fact(book, item) {
      ScribeReplay.file(book, item, item.operation.fact);
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     * @throws {TypeError}
     */
    Refine(book, item) {
      const operation = item.operation;
      const named = book.byId.get(operation.fact);
      if (!ScribeReplay.takes(book, operation, named)) {
        ScribeReplay.refuse(book, item, named);
        return;
      }
      const fact = ScribeReplay.succeed(book, item, named);
      if (fact === null) {
        return;
      }
      book.fuller.set(named.id, fact.id);
      book.refinements.push({ from: named.id, to: fact.id });
      if (named.category === ScribeCategory.Settings.RelationCategory && named.target !== null) {
        book.stale.delete(JSON.stringify([named.subject, named.target]));
      }
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     * @throws {TypeError}
     */
    Change(book, item) {
      const operation = item.operation;
      const named = ScribeReplay.follow(book, operation.fact);
      if (!ScribeReplay.takes(book, operation, named)) {
        ScribeReplay.refuse(book, item, named);
        return;
      }
      const fact = ScribeReplay.succeed(book, item, named);
      if (fact === null) {
        return;
      }
      ScribeReplay.mark(book, fact, fact.position);
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    End(book, item) {
      const status = ScribeReplay.Status;
      const operation = item.operation;
      const fact = ScribeReplay.follow(book, operation.fact);
      if (!fact || book.decided.has(fact.id) || fact.status === status.Removed) {
        return;
      }
      const kind = ScribeReplay.kindOf(fact.category);
      if (fact.status === status.InForce) {
        ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, kind));
      }
      if (fact.status !== status.Replaced) {
        fact.status = status.Ended;
      }
      fact.ended = {
        reason: operation.reason,
        cite: operation.cite,
        position: item.position,
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
      };
      ScribeReplay.mark(book, fact, item.position);
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Conceal(book, item) {
      const operation = item.operation;
      const fact = ScribeReplay.follow(book, operation.fact);
      if (fact === undefined || fact.status === ScribeReplay.Status.Removed) {
        return;
      }
      const validKnowers = Array.isArray(operation.knowers)
        ? operation.knowers.filter((id) => book.subjects.has(id))
        : [];
      fact.hidden = true;
      fact.scope = ScribeAnswer.Scope.Hidden;
      fact.domains = Object.freeze([]);
      fact.audience = ScribeReplay.resolveAll(book, [fact.subject, ...validKnowers]);
      fact.widened = null;
      fact.told = [];
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Told(book, item) {
      const operation = item.operation;
      const fact = ScribeReplay.follow(book, operation.fact);
      const subject = ScribeReplay.resolve(book, operation.subject);
      if (fact !== undefined && fact.status !== ScribeReplay.Status.Removed && !fact.told.includes(subject)) {
        fact.told.push(subject);
      }
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Night(book, item) {
      const operation = item.operation;
      book.nights.push({
        cite: operation.cite,
        position: item.position,
        marker: operation.marker,
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
      });
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Alias(book, item) {
      const operation = item.operation;
      const subject = ScribeReplay.resolve(book, operation.subject);
      const key = ScribeLogCore.aliasKey(subject, operation.name);
      if (book.unaliased.has(key)) {
        return;
      }
      if (typeof operation.other === 'string') {
        ScribeReplay.link(book, subject, ScribeReplay.resolve(book, operation.other));
      }
      ScribeReplay.mention(book, subject, operation.name, null);
      if (!book.aliased.has(key)) {
        book.aliased.add(key);
        book.aliases.push({
          subject,
          name: operation.name,
          cite: operation.cite,
          ...(operation.evidence ? { evidence: operation.evidence } : {}),
        });
      }
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     * @throws {TypeError}
     */
    AddFact(book, item) {
      const operation = item.operation;
      const target = operation.target;
      if (book.subjects.has(operation.subject) && (target === null || book.subjects.has(target))) {
        ScribeReplay.file(book, item, operation.fact);
      }
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    ThreadOpen(book, item) {
      const operation = item.operation;
      book.threads.set(operation.thread, {
        id: operation.thread,
        text: operation.text,
        cite: operation.cite,
        position: item.position,
        origin: item.origin,
        closed: null,
        ...(typeof operation.subject === 'string' ? { subject: operation.subject } : {}),
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
      });
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    ThreadClose(book, item) {
      book.closes.push(item.operation);
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Question(book, item) {
      const operation = item.operation;
      book.questions.push({
        id: operation.question,
        text: operation.text,
        cite: operation.cite,
        position: item.position,
        origin: item.origin,
        answer: null,
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
        dismissed: false,
      });
    },

    /**
     * @param {object} book
     * @param {{operation: object, position: number, origin: string}} item
     * @returns {void}
     */
    Contradiction(book, item) {
      const operation = item.operation;
      const id = JSON.stringify([operation.cite, operation.earlier, operation.said, operation.before]);
      if (book.contradictions.has(id)) {
        return;
      }
      book.contradictions.set(id, {
        id,
        cite: operation.cite,
        position: item.position,
        earlier: operation.earlier,
        earlierPosition: book.positions.get(operation.earlier) ?? operation.earlierPosition,
        said: operation.said,
        before: operation.before,
        why: operation.why,
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
        dismissed: false,
      });
    },
  }),

  Merging: Object.freeze({
    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    Merge(book, operation) {
      const known = book.subjects.has(operation.from) && book.subjects.has(operation.into);
      if (!known || book.merged.has(operation.from)) {
        return;
      }
      const into = ScribeReplay.resolve(book, operation.into);
      if (into !== operation.from) {
        book.merged.set(operation.from, into);
      }
    },
  }),

  Shaping: Object.freeze({
    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    Split(book, operation) {
      if (!book.subjects.has(operation.subject) || !book.subjects.has(operation.becomes)) {
        return;
      }
      for (const id of operation.facts) {
        book.split.set(id, operation.becomes);
      }
      book.distinct.add(ScribeReplay.pairKey(book, operation.subject, operation.becomes));
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     * @throws {TypeError}
     */
    RemoveFact(book, operation) {
      book.removed.add(operation.fact);
      if (operation.editedSource || operation.exact === true) {
        return;
      }
      for (const key of ScribeReplay.markKeys(book, operation.mark)) {
        book.struck.add(key);
      }
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    Unalias(book, operation) {
      if (book.subjects.has(operation.subject)) {
        const subject = ScribeReplay.resolve(book, operation.subject);
        book.unaliased.add(ScribeLogCore.aliasKey(subject, operation.name));
        book.unaliasings.push({ subject, name: operation.name });
      }
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    Distinct(book, operation) {
      if (book.subjects.has(operation.first) && book.subjects.has(operation.second)) {
        book.distinct.add(ScribeReplay.pairKey(book, operation.first, operation.second));
        book.distinctions.push({
          first: ScribeReplay.resolve(book, operation.first),
          second: ScribeReplay.resolve(book, operation.second),
        });
      }
    },
  }),

  Pinning: Object.freeze({
    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     * @throws {TypeError}
     */
    Pin(book, operation) {
      const status = ScribeReplay.Status;
      const slot = ScribeReplay.pinSlot(book, operation);
      if (slot === null || !book.actingPins.has(operation)) {
        return;
      }
      const decision = book.pinDecisions.get(operation);
      const losing =
        book.supersededPins.has(operation) ||
        (decision !== undefined && book.rulingSequences.get(operation) < decision.sequence);
      const slotHeld = book.held.get(slot) ?? [];
      const held = book.narrowedPins.has(operation)
        ? slotHeld.filter((fact) => {
            return ScribeReplay.decisionBase(book, ScribeReplay.standing(book, fact.id)) === book.pinBases.get(operation);
          })
        : slotHeld;
      const candidates = new Set();
      for (const fact of held) {
        const standing = ScribeReplay.standing(book, fact.id);
        const edit = book.edits.get(fact.id);
        const kept =
          (operation.winner === fact.id && operation.editedSource) ||
          (edit && (operation.winner === fact.id || operation.winner === edit.source.fact));
        const pinned = { ...operation, ...ScribeCategory.scope(fact) };
        const available =
          ScribeReplay.live(standing) ||
          (standing.status === status.Reported && (decision !== undefined || standing.made));
        if ((kept || ScribeCategory.value(fact) === ScribeCategory.value(pinned)) && available) {
          candidates.add(standing);
        }
      }
      const preferred = operation.winner === null ? undefined : ScribeReplay.follow(book, operation.winner);
      let winner = candidates.has(preferred) ? preferred : candidates.values().next().value;
      let won = !losing;
      if (losing && winner !== undefined) {
        won = false;
      } else if (winner === undefined) {
        const told = [];
        for (const id of operation.told) {
          const subject = ScribeReplay.resolve(book, id);
          if (!told.includes(subject)) {
            told.push(subject);
          }
        }
        const located = operation.origin !== undefined;
        const pinScope = ScribeReplay.resolveFactScope(operation);
        winner = {
          id: operation.fact,
          ...ScribeReplay.claim(operation, operation.fact, book.positions.get(operation.cite) ?? operation.position ?? 0),
          ...ScribeCategory.scope({ ...book.edits.get(operation.fact), category: operation.category }),
          subject: ScribeReplay.resolve(book, operation.subject),
          category: operation.category,
          target: null,
          targetText: null,
          text: book.edits.get(operation.fact)?.text ?? operation.text,
          cite: located ? operation.cite : null,
          position: located
            ? (book.positions.get(operation.cite) ?? operation.position)
            : ScribeReplay.Settings.PinnedPosition,
          origin: located ? operation.origin : ScribeLogCore.Origin.Operator,
          hidden: pinScope.hidden,
          scope: pinScope.scope,
          domains: pinScope.domains,
          told,
          widened: null,
          status: null,
          replacedBy: null,
          ended: null,
          pinned: false,
          made: true,
          ...(Array.isArray(operation.audience) ? { audience: ScribeReplay.resolveAll(book, operation.audience) } : {}),
        };
        book.sources?.push(winner);
        if (ScribeReplay.erase(book, winner)) {
          return;
        }
        ScribeReplay.keep(book, winner);
        book.factSequences.set(winner.id, book.rulingSequences.get(operation) ?? ScribeReplay.Settings.Zero);
        ScribeReplay.inherit(book, winner, operation);
        const [copySlot] = ScribeReplay.keys(winner, ScribeCategory.Kind.Fixed);
        book.held.set(copySlot, [...(book.held.get(copySlot) ?? []), winner]);
        if (losing) {
          winner.status = status.Reported;
        }
      }
      if (won) {
        const displaced = decision === undefined ? status.Disputed : status.Reported;
        for (const fact of held) {
          if (fact !== winner && fact.status === status.InForce) {
            ScribeReplay.leave(book, fact, [slot]);
            fact.status = displaced;
          }
        }
        if (
          decision !== undefined &&
          decision.decided !== winner &&
          ScribeReplay.live(decision.decided) &&
          !held.includes(decision.decided)
        ) {
          if (decision.decided.status === status.InForce) {
            ScribeReplay.leave(book, decision.decided, ScribeReplay.keys(decision.decided, ScribeCategory.Kind.Fixed));
          }
          decision.decided.status = status.Reported;
        }
        if (winner.status !== status.InForce) {
          winner.status = status.InForce;
          ScribeReplay.enter(book, winner, [slot]);
        }
        winner.pinned = true;
        book.pinned.add(slot);
      }
      const rulingSequence = book.rulingSequences.get(operation);
      const previousSequence = book.pinDecided.get(winner.id);
      if (previousSequence === undefined || rulingSequence < previousSequence) {
        book.pinDecided.set(winner.id, rulingSequence);
      }
    },
  }),

  Finishing: Object.freeze({
    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    Narrow(book, operation) {
      const scene = book.scenes.get(operation.scene);
      if (scene !== undefined) {
        scene.narrowed = true;
      }
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @param {number} order
     * @returns {void}
     */
    Answer(book, operation, order) {
      book.answers.set(operation.question, { order, text: operation.text });
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @param {number} order
     * @returns {void}
     */
    Dismiss(book, operation, order) {
      book.dismissals.set(operation.question, { order });
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     */
    DismissContradiction(book, operation) {
      const contradiction = book.contradictions.get(operation.contradiction);
      if (contradiction !== undefined) {
        contradiction.dismissed = true;
      }
    },

    /**
     * @param {object} book
     * @param {object} operation
     * @returns {void}
     * @throws {TypeError}
     */
    RetireMigratedFact(book, operation) {
      const status = ScribeReplay.Status;
      const settings = ScribeReplay.Settings;
      const fact = book.byId.get(operation.fact);
      if (fact === undefined || fact.status === status.Removed) {
        return;
      }
      if (fact.status === status.InForce) {
        const kind = ScribeReplay.kindOf(fact.category);
        if (kind !== null) {
          ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, kind));
        }
        if (fact.made === true) {
          ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, ScribeCategory.Kind.Fixed));
        }
      }
      if (fact.status !== status.Replaced) {
        fact.status = status.Ended;
      }
      const reason =
        typeof operation.reason === settings.StringType && operation.reason.trim().length > settings.Zero
          ? operation.reason.trim()
          : settings.MigratedRetireReason;
      fact.ended = { reason };
    },
  }),

  /**
   * @param {unknown} value
   * @returns {unknown}
   */
  seal(value) {
    if (value !== null && typeof value === 'object') {
      for (const child of Object.values(value)) {
        ScribeReplay.seal(child);
      }
      Object.freeze(value);
    }
    return value;
  },

  /**
   * @param {object} log
   * @param {Array<string | {id: string, position?: number, seq?: number}>} order
   * @param {ReadonlySet<string> | null} [pending]
   * @param {ReadonlyMap<string, string> | null} [fingerprints]
   * @param {ReadonlyMap<string, object> | null} [edits]
   * @param {Array<object> | null} [sources]
   * @param {readonly object[] | null} [messages]
   * @param {{characters?: ReadonlyArray<object>, encounterNpcs?: ReadonlyArray<object>} | null} [domainSources]
   * @returns {Readonly<{revision: number, subjects: readonly object[], subjectDomains: Readonly<Record<string, readonly string[]>>, facts: readonly object[], scenes: readonly object[], nights: readonly object[], threads: readonly object[], conflicts: readonly object[], lookAlikes: readonly object[], stale: readonly object[], refinements: readonly object[], aliases: readonly object[], questions: readonly object[], unaliased: readonly object[], distinct: readonly object[], contradictions: readonly object[], inheritedForms?: Readonly<Record<string, string>>, decidedFacts?: Readonly<Record<string, number>>}>}
   * @throws {TypeError}
   */
  run(
    log,
    order,
    pending = null,
    fingerprints = null,
    edits = null,
    sources = null,
    messages = null,
    domainSources = null,
  ) {
    const settings = ScribeReplay.Settings;
    const status = ScribeReplay.Status;
    const likeness = ScribeReplay.Likeness;
    const types = ScribeAnswer.Type;
    const rulingTypes = ScribeLogCore.Ruling;
    const targets = new Map();
    const decisionSequences = new Map();
    const editForms = new Map();
    if (edits === null) {
      edits = new Map();
      const corrections = log.entries
        .filter((entry) => entry.kind === ScribeLogCore.Kind.Operator && !entry.withdrawn)
        .flatMap((entry) => {
          return entry.operations
            .filter((operation) => {
              return !operation.revoked && (operation.type === rulingTypes.EditFact || operation.editedSource);
            })
            .map((operation) => ({ operation, sequence: entry.sequence }));
        });
      if (corrections.length > 0) {
        const originals = [];
        ScribeReplay.run(log, order, pending, fingerprints, edits, originals, messages);
        for (const { operation, sequence } of corrections) {
          const source = operation.editedSource ?? operation.source;
          if (source.sourcePrint !== null && fingerprints !== null && fingerprints.get(source.cite) !== source.sourcePrint) {
            continue;
          }
          const fact = ScribeReplay.supportedFact(originals, source);
          if (fact && (fact.id === source.fact || (source.sourcePrint !== null && fingerprints !== null))) {
            if (operation.type === rulingTypes.EditFact) {
              if (fact.category === ScribeCategory.Names.Build) {
                const named = ScribeCategory.derive({ category: fact.category, text: operation.text }).form;
                const earlier = editForms.get(fact.id) ?? ScribeCategory.derive(fact).form;
                if ((named ?? earlier) !== null) {
                  editForms.set(fact.id, named ?? earlier);
                }
              }
              edits.set(fact.id, operation);
              decisionSequences.set(fact.id, sequence);
            } else {
              targets.set(operation, fact.id);
            }
          }
        }
      }
    }
    const positions = new Map();
    for (const [index, entry] of order.entries()) {
      if (typeof entry === 'string') {
        positions.set(entry, index + 1);
      } else if (entry !== null && typeof entry === 'object' && typeof entry.id === 'string') {
        const resolvedPosition = Number.isInteger(entry.position)
          ? entry.position
          : Number.isInteger(entry.seq)
            ? entry.seq
            : index + 1;
        positions.set(entry.id, resolvedPosition);
      }
    }
    const decided = new Set(edits.keys());
    const playerMessageIds = new Set(
      (messages ?? []).filter((message) => message.role === TurnRole.User).map((message) => message.id),
    );
    const book = {
      decided,
      pinDecided: new Map(),
      edits,
      sources,
      positions,
      subjects: new Map(),
      facts: [],
      byId: new Map(),
      inForce: new Map(),
      fuller: new Map(),
      stale: new Map(),
      refinements: [],
      mentions: new Map(),
      aliases: [],
      aliased: new Set(),
      pairs: new Map(),
      threads: new Map(),
      closes: [],
      questions: [],
      nights: [],
      scenes: new Map(),
      merged: new Map(),
      split: new Map(),
      removed: new Set(),
      struck: new Set(),
      unaliased: new Set(),
      unaliasings: [],
      distinct: new Set(),
      distinctions: [],
      pins: new Map(),
      held: new Map(),
      pinned: new Set(),
      factSequences: new Map(),
      answers: new Map(),
      dismissals: new Map(),
      contradictions: new Map(),
      actingPins: new Set(),
      decisionBases: new Map(),
      editForms,
      inheritedForms: {},
      narrowedPins: new Set(),
      pinBases: new Map(),
      pinDecisions: new Map(),
      supersededPins: new Set(),
      rulingSequences: new Map(),
    };
    const counted = [];
    const showings = [];
    const rulings = [];
    const visibilityEvents = [];
    const decisions = [];
    const claims = [];
    const withdrawnQuestions = new Map();
    const previousQuestions = new Map();
    const questionKeys = new Map();
    const activeQuestionCounts = new Map();
    const ambiguousQuestions = new Set();

    for (const entry of log.entries) {
      const ruled = entry.kind === ScribeLogCore.Kind.Operator;
      const retired = new Set(entry.retired);
      for (const [index, operation] of entry.operations.entries()) {
        if (operation.revoked === true) {
          continue;
        }
        const evidence = operation.evidence;
        const withdrawn =
          entry.withdrawn ||
          retired.has(operation.cite) ||
          retired.has(evidence?.messageId) ||
          retired.has(operation.first) ||
          retired.has(operation.last) ||
          retired.has(operation.earlier);
        if (
          !ruled &&
          evidence &&
          (!positions.has(evidence.messageId) ||
            (fingerprints !== null && fingerprints.get(evidence.messageId) !== evidence.fingerprint))
        ) {
          continue;
        }
        if (
          pending &&
          (
            pending.has(operation.cite) ||
            (operation.type === types.Contradiction && pending.has(operation.earlier)) ||
            (operation.type === types.Scene && (pending.has(operation.first) || pending.has(operation.last)))
          )
        ) {
          continue;
        }
        if (operation.type === types.Subject) {
          const declared = book.subjects.get(operation.subject) ?? { label: operation.label, kind: null };
          if (operation.evidence && !withdrawn) {
            declared.evidence = operation.evidence;
            claims.push(operation);
          }
          if (!withdrawn) {
            if (ruled) {
              declared.label = operation.label;
              if (operation.kind !== null && operation.kind !== undefined) {
                declared.kind = operation.kind;
              }
            } else if (declared.kind === null) {
              declared.kind = operation.kind;
            }
          }
          book.subjects.set(operation.subject, declared);
          continue;
        }
        const ruling = Object.hasOwn(rulingTypes, operation.type);
        const splitting =
          ruled &&
          operation.type === rulingTypes.Split &&
          book.subjects.has(operation.subject) &&
          !book.subjects.has(operation.becomes);
        if (splitting) {
          book.subjects.set(operation.becomes, { label: operation.label, kind: operation.kind });
        }
        if (operation.type === types.Question && typeof operation.cite === 'string') {
          const key = JSON.stringify([entry.origin, operation.cite, ScribeReplay.wording(operation.text)]);
          const previous = withdrawnQuestions.get(key);
          if (withdrawn) {
            const ids = previous ?? [];
            if (ids.at(-1)?.sequence === entry.sequence) {
              ambiguousQuestions.add(key);
            }
            ids.push({ id: operation.question, sequence: entry.sequence });
            withdrawnQuestions.set(key, ids);
          } else if (previous) {
            activeQuestionCounts.set(key, (activeQuestionCounts.get(key) ?? 0) + 1);
            questionKeys.set(operation.question, key);
            previousQuestions.set(operation.question, previous.map((item) => item.id));
          }
        }
        if (withdrawn || (ruling && !ruled)) {
          continue;
        }
        if (
          operation.passages?.some((passage) => {
            return (
              !positions.has(passage.id) ||
              (fingerprints !== null && fingerprints.get(passage.id) !== passage.fingerprint)
            );
          })
        ) {
          continue;
        }
        if (operation.evidence && !ruled) {
          claims.push(operation);
        }
        if (ruled || entry.origin === ScribeLogCore.Origin.Notes) {
          for (const issue of operation.resolutions ?? []) {
            if (
              !positions.has(issue.message) ||
              (issue.cite !== null && !positions.has(issue.cite)) ||
              (
                fingerprints !== null &&
                (
                  fingerprints.get(issue.message) !== issue.fingerprint ||
                  (issue.cite !== null && fingerprints.get(issue.cite) !== issue.sourcePrint)
                )
              ) ||
              !ScribeLogCore.settles(operation, issue)
            ) {
              continue;
            }
            decisions.push({
              sequence: entry.sequence,
              ...issue,
              ...(operation.type === rulingTypes.EditFact ? { correctedBy: operation } : {}),
            });
          }
        }
        if (operation.type === rulingTypes.AddFact) {
          const position = positions.get(operation.cite) ?? operation.position;
          if (position !== undefined) {
            counted.push({ operation, position, ruled, sequence: entry.sequence, index, origin: entry.origin });
            if (operation.decided === true) {
              decided.add(operation.fact);
              if (!decisionSequences.has(operation.fact)) {
                decisionSequences.set(operation.fact, entry.sequence);
              }
            }
          }
          continue;
        }
        if (ruling) {
          if (!operation.editedSource || targets.has(operation) || sources !== null) {
            const address = operation.type === rulingTypes.Pin ? 'winner' : 'fact';
            const filed = targets.has(operation) ? { ...operation, [address]: targets.get(operation) } : operation;
            rulings.push(filed);
            book.rulingSequences.set(filed, entry.sequence);
            if (filed.type === rulingTypes.Widen || filed.type === rulingTypes.ConcealFact) {
              visibilityEvents.push({ type: filed.type, operation: filed, sequence: entry.sequence, index });
            }
          }
          continue;
        }
        if (operation.type === types.Scene) {
          const firstFound = positions.get(operation.first);
          const lastFound = positions.get(operation.last);
          const whole = firstFound !== undefined && lastFound !== undefined;
          const firstPosition = whole ? firstFound : operation.firstPosition;
          const lastPosition = whole ? lastFound : operation.lastPosition;
          if (firstPosition !== undefined && lastPosition !== undefined) {
            showings.push({ operation, firstPosition, lastPosition, sequence: entry.sequence, index });
          }
          continue;
        }
        if (!Object.hasOwn(ScribeReplay.Handlers, operation.type)) {
          continue;
        }
        let position = positions.get(operation.cite);
        if (
          position === undefined &&
          (entry.origin === ScribeLogCore.Origin.Notes || entry.origin === ScribeLogCore.Origin.Operator)
        ) {
          position = operation.position;
        }
        if (position !== undefined) {
          const countedItem = { operation, position, ruled, sequence: entry.sequence, index, origin: entry.origin };
          counted.push(countedItem);
          if (operation.type === types.Conceal || operation.type === types.Told) {
            visibilityEvents.push({
              type: operation.type,
              operation,
              item: countedItem,
              sequence: entry.sequence,
              index,
            });
          }
          if (
            entry.origin === ScribeLogCore.Origin.Story &&
            [types.Fact, types.Change, types.Refine].includes(operation.type) &&
            playerMessageIds.has(operation.cite) &&
            ScribeLogCore.categoryKind(operation.category) === ScribeCategory.Kind.Fixed
          ) {
            const stated = operation.becomes ?? operation.fact;
            decided.add(stated);
            if (!decisionSequences.has(stated)) {
              decisionSequences.set(stated, entry.sequence);
            }
          }
        }
      }
    }

    ScribeReplay.apply(book, rulings, ScribeReplay.Merging);
    ScribeReplay.apply(book, rulings, ScribeReplay.Shaping);
    counted.sort((first, second) => {
      return (
        first.position - second.position ||
        Number(first.ruled) - Number(second.ruled) ||
        first.sequence - second.sequence ||
        first.index - second.index
      );
    });

    const producers = new Map();
    for (const item of counted) {
      const operation = item.operation;
      const id = operation.becomes ?? ([types.Fact, rulingTypes.AddFact].includes(operation.type) ? operation.fact : null);
      if (id) {
        producers.set(id, item);
      }
    }
    const applied = new Set();
    for (const item of counted) {
      const chain = [];
      let next = item;
      while (next && !applied.has(next)) {
        applied.add(next);
        chain.push(next);
        next = [types.Change, types.Refine, types.End, types.Told, types.Conceal].includes(next.operation.type)
          ? producers.get(next.operation.fact)
          : null;
      }
      for (const dependent of chain.reverse()) {
        if (dependent.operation.type !== types.Told) {
          ScribeReplay.Handlers[dependent.operation.type](book, dependent);
        }
      }
    }

    const pinRulings = [];
    for (const operation of rulings) {
      const slot = operation.type === rulingTypes.Pin ? ScribeReplay.pinSlot(book, operation) : null;
      if (slot !== null) {
        book.pins.set(slot, operation);
        pinRulings.push({ operation, slot });
      }
    }
    const chosen = new Map();
    for (const fact of book.facts) {
      if (
        decided.has(fact.id) &&
        ScribeReplay.live(fact) &&
        ScribeReplay.kindOf(fact.category) === ScribeCategory.Kind.Fixed
      ) {
        const field = ScribeReplay.decisionField(book, fact);
        const held = chosen.get(field);
        const factSequence = decisionSequences.get(fact.id);
        const heldSequence = held === undefined ? 0 : decisionSequences.get(held.id);
        if (
          held === undefined ||
          factSequence > heldSequence ||
          (factSequence === heldSequence && fact.position > held.position)
        ) {
          chosen.set(field, fact);
        }
      }
    }
    for (const fact of chosen.values()) {
      const base = ScribeReplay.decisionBase(book, fact);
      const sequence = decisionSequences.get(fact.id);
      if (!book.decisionBases.has(base) || sequence > book.decisionBases.get(base).sequence) {
        book.decisionBases.set(base, { decided: fact, sequence });
      }
    }
    const slotFacts = new Map();
    const narrowedSlots = new Set();
    for (const fact of book.facts) {
      if (fact.status === status.Removed) {
        continue;
      }
      const [slot] = ScribeReplay.keys(fact, ScribeCategory.Kind.Fixed);
      slotFacts.set(slot, [...(slotFacts.get(slot) ?? []), fact]);
      if (book.decisionBases.has(ScribeReplay.decisionBase(book, fact))) {
        narrowedSlots.add(slot);
      }
    }
    const copies = [];
    for (const { operation, slot } of pinRulings) {
      const subject = ScribeReplay.resolve(book, operation.subject);
      let source = ScribeReplay.follow(book, operation.winner);
      if (source === undefined) {
        const pool = [
          ...(slotFacts.get(slot) ?? []).map((fact) => ({ fact, standing: ScribeReplay.standing(book, fact.id) })),
          ...copies
            .filter((copy) => copy.slot === slot)
            .map((copy) => ({ fact: copy.fact, standing: { ...copy.fact, form: copy.form, dimension: null } })),
        ];
        const standings = pool
          .filter(({ fact }) => {
            return ScribeCategory.value(fact) === ScribeCategory.value({ ...operation, ...ScribeCategory.scope(fact) });
          })
          .map(({ standing }) => standing);
        const bases = new Set(standings.map((fact) => ScribeReplay.decisionBase(book, fact, subject)));
        source = bases.size === 1 ? standings[0] : undefined;
      }
      const carried = source === undefined && book.editForms.has(operation.fact) ? book.editForms.get(operation.fact) : undefined;
      const base = ScribeReplay.decisionBase(
        book,
        carried === undefined ? (source ?? operation) : { ...operation, form: carried, dimension: null },
        subject,
      );
      if (source === undefined) {
        const copy = {
          id: operation.fact,
          subject,
          category: operation.category,
          text: book.edits.get(operation.fact)?.text ?? operation.text,
          ...ScribeCategory.scope(operation),
          ...ScribeCategory.scope({ ...book.edits.get(operation.fact), category: operation.category }),
        };
        copies.push({
          slot: ScribeReplay.keys(copy, ScribeCategory.Kind.Fixed)[0],
          fact: copy,
          form: carried === undefined ? ScribeReplay.decisionForm(book, operation) : carried,
        });
      }
      book.pinBases.set(operation, base);
      if (book.decisionBases.has(base)) {
        narrowedSlots.add(slot);
      }
    }
    for (const { operation, slot } of pinRulings) {
      if (narrowedSlots.has(slot)) {
        book.narrowedPins.add(operation);
      }
      if (book.narrowedPins.has(operation) || book.pins.get(slot) === operation) {
        book.actingPins.add(operation);
      }
    }
    const newestOfBase = new Map();
    for (const operation of book.actingPins) {
      const base = book.pinBases.get(operation);
      const newest = newestOfBase.get(base);
      if (newest === undefined || book.rulingSequences.get(operation) > book.rulingSequences.get(newest)) {
        newestOfBase.set(base, operation);
      }
    }
    for (const operation of book.actingPins) {
      const newest = newestOfBase.get(book.pinBases.get(operation));
      if (newest !== operation && (book.narrowedPins.has(operation) || book.narrowedPins.has(newest))) {
        book.supersededPins.add(operation);
      }
    }
    for (const operation of book.actingPins) {
      const decision = book.decisionBases.get(book.pinBases.get(operation));
      if (decision !== undefined) {
        decision.sequence = Math.max(decision.sequence, book.rulingSequences.get(operation));
        book.pinDecisions.set(operation, decision);
      }
    }
    if (chosen.size > 0) {
      for (const fact of book.facts) {
        if (!ScribeReplay.live(fact)) {
          continue;
        }
        if (ScribeReplay.kindOf(fact.category) !== ScribeCategory.Kind.Fixed) {
          continue;
        }
        const winner = chosen.get(ScribeReplay.decisionField(book, fact));
        if (winner !== undefined && winner !== fact) {
          if (fact.status === status.InForce) {
            ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, ScribeCategory.Kind.Fixed));
          }
          fact.status = status.Reported;
        }
      }
    }

    for (const operation of book.closes) {
      const thread = book.threads.get(operation.thread);
      if (thread !== undefined && thread.closed === null) {
        thread.closed = {
          how: operation.how,
          ...(operation.evidence ? { evidence: operation.evidence } : {}),
          cite: operation.cite,
          position: positions.get(operation.cite) ?? operation.position,
        };
      }
    }
    for (const fact of book.facts) {
      const [slot] = ScribeReplay.keys(fact, ScribeCategory.Kind.Fixed);
      if (book.pins.has(slot) && fact.status !== status.Removed) {
        const held = book.held.get(slot) ?? [];
        held.push(fact);
        book.held.set(slot, held);
      }
    }
    ScribeReplay.apply(book, rulings, ScribeReplay.Pinning);

    showings.sort((first, second) => {
      return (
        first.lastPosition - second.lastPosition ||
        first.sequence - second.sequence ||
        first.index - second.index
      );
    });
    for (const showing of showings) {
      const operation = showing.operation;
      const sceneId = operation.sceneId ?? operation.first;
      const replaced = book.scenes.get(sceneId);
      const present = [];
      for (const attendee of replaced === undefined ? [] : replaced.present) {
        present.push({
          subject: attendee.subject,
          from: attendee.from,
          until: Math.min(attendee.until ?? replaced.lastPosition, replaced.lastPosition),
        });
      }
      const kept = present.length;
      for (const attendee of operation.present) {
        const subject = ScribeReplay.resolve(book, attendee.subject);
        if (replaced === undefined) {
          present.push({ subject, from: attendee.from, until: attendee.until });
          continue;
        }
        const floor = replaced.lastPosition + 1;
        const from = Math.max(attendee.from ?? showing.firstPosition, floor);
        if (from > (attendee.until ?? showing.lastPosition)) {
          continue;
        }
        const joined =
          from === floor
            ? present.find((entry) => entry.subject === subject && entry.until === replaced.lastPosition)
            : undefined;
        if (joined === undefined) {
          present.push({ subject, from, until: attendee.until });
        } else {
          joined.until = attendee.until;
        }
      }
      for (const entry of present.slice(0, kept)) {
        if (entry.from === showing.firstPosition) {
          entry.from = null;
        }
        if (entry.until !== null && entry.until >= showing.lastPosition) {
          entry.until = null;
        }
      }
      const hasFlashbackMessage =
        Array.isArray(messages) &&
        messages.some((message) => {
          return (
            message !== null &&
            typeof message === settings.ObjectType &&
            typeof message.position === settings.NumberType &&
            message.position >= showing.firstPosition &&
            message.position <= showing.lastPosition &&
            typeof message.flashbackId === settings.StringType &&
            message.flashbackId.trim().length > settings.Zero
          );
        });
      const wasFlashback = replaced !== undefined && replaced.flashback === true;
      const isFlashback = wasFlashback || operation.flashback === true || hasFlashbackMessage;
      book.scenes.set(sceneId, {
        id: sceneId,
        day: operation.day,
        first: operation.first,
        last: operation.last,
        firstPosition: showing.firstPosition,
        lastPosition: showing.lastPosition,
        place: operation.place,
        reach: isFlashback ? ScribeAnswer.Reach.Private : operation.reach,
        flashback: isFlashback,
        narrowed: false,
        present,
        summary: operation.summary,
        ...(operation.evidence ? { evidence: operation.evidence } : {}),
      });
    }
    const scenes = [...book.scenes.values()].sort((first, second) => {
      return first.firstPosition - second.firstPosition || first.lastPosition - second.lastPosition;
    });
    ScribeReplay.apply(book, rulings, ScribeReplay.Finishing);

    if (sources === null) {
      const flashbackMessageIds = new Set();
      const sceneNumberByPosition = new Map();
      if (Array.isArray(messages)) {
        for (const message of messages) {
          if (message === null || typeof message !== settings.ObjectType) {
            continue;
          }
          const isFlashbackMessage =
            typeof message.flashbackId === settings.StringType &&
            message.flashbackId.trim().length > settings.Zero;
          if (isFlashbackMessage) {
            if (typeof message.id === settings.StringType) {
              flashbackMessageIds.add(message.id);
            }
            continue;
          }
          if (Number.isInteger(message.position) && Number.isInteger(message.sceneNumber)) {
            sceneNumberByPosition.set(message.position, message.sceneNumber);
          }
        }
      }
      const presentDayScenes = scenes.filter((scene) => scene.flashback !== true);
      const logicalFirstPositionByKey = new Map();
      for (const [sceneIndex, scene] of presentDayScenes.entries()) {
        const spanSceneStarts = new Map();
        for (const [messagePosition, sceneNumber] of sceneNumberByPosition.entries()) {
          if (messagePosition >= scene.firstPosition && messagePosition <= scene.lastPosition) {
            const existingStart = spanSceneStarts.get(sceneNumber);
            if (existingStart === undefined || messagePosition < existingStart) {
              spanSceneStarts.set(sceneNumber, messagePosition);
            }
          }
        }
        if (spanSceneStarts.size === settings.Zero) {
          logicalFirstPositionByKey.set(`${settings.SpanKeyPrefix}${sceneIndex}`, scene.firstPosition);
          continue;
        }
        let earliestSceneNumber = null;
        let earliestStartPosition = Number.POSITIVE_INFINITY;
        for (const [sceneNumber, startPosition] of spanSceneStarts.entries()) {
          if (startPosition < earliestStartPosition) {
            earliestStartPosition = startPosition;
            earliestSceneNumber = sceneNumber;
          }
        }
        for (const [sceneNumber, startPosition] of spanSceneStarts.entries()) {
          const logicalKey = `${settings.SceneNumberKeyPrefix}${sceneNumber}`;
          const effectiveStart = sceneNumber === earliestSceneNumber
            ? Math.min(scene.firstPosition, startPosition)
            : startPosition;
          const existingFirst = logicalFirstPositionByKey.get(logicalKey);
          if (existingFirst === undefined || effectiveStart < existingFirst) {
            logicalFirstPositionByKey.set(logicalKey, effectiveStart);
          }
        }
      }
      const logicalFirstPositions = [...logicalFirstPositionByKey.values()].sort((first, second) => first - second);
      if (logicalFirstPositions.length >= settings.ConditionRetainSceneCount) {
        const cutoffPosition =
          logicalFirstPositions[logicalFirstPositions.length - settings.ConditionRetainSceneCount];
        const flashbackSceneSpans = scenes.filter((scene) => scene.flashback === true);
        for (const fact of book.facts) {
          if (fact.status !== status.InForce) {
            continue;
          }
          if (ScribeCategory.parse(fact.category)?.kind !== ScribeCategory.Kind.Passing) {
            continue;
          }
          if (
            fact.pinned === true ||
            fact.made === true ||
            decided.has(fact.id) ||
            fact.origin === ScribeLogCore.Origin.Operator ||
            fact.origin === ScribeLogCore.Origin.Notes ||
            edits.has(fact.id)
          ) {
            continue;
          }
          if (
            (typeof fact.cite === settings.StringType && flashbackMessageIds.has(fact.cite)) ||
            flashbackSceneSpans.some((span) => fact.position >= span.firstPosition && fact.position <= span.lastPosition)
          ) {
            continue;
          }
          if (fact.position < cutoffPosition) {
            fact.status = status.Expired;
            ScribeReplay.leave(book, fact, ScribeReplay.keys(fact, ScribeCategory.Kind.Passing));
          }
        }
      }
    }

    const exactWidenedFacts = new Set();
    /**
     * @param {object} targetFact
     * @param {readonly string[]} knowers
     * @param {number} eventSequence
     * @returns {void}
     */
    const applyConcealment = (targetFact, knowers, eventSequence) => {
      const validKnowers = knowers.filter((id) => book.subjects.has(id));
      targetFact.hidden = true;
      targetFact.scope = ScribeAnswer.Scope.Hidden;
      targetFact.domains = Object.freeze([]);
      targetFact.audience = ScribeReplay.resolveAll(book, [targetFact.subject, ...validKnowers]);
      targetFact.widened = null;
      targetFact.told = [];
      exactWidenedFacts.delete(targetFact.id);
      let successorId = targetFact.replacedBy;
      const visited = new Set([targetFact.id]);
      while (successorId !== null && !visited.has(successorId)) {
        visited.add(successorId);
        const successor = book.byId.get(successorId);
        if (successor === undefined) {
          break;
        }
        if (
          successor.status !== status.Removed &&
          (book.factSequences.get(successor.id) ?? settings.Zero) > eventSequence
        ) {
          successor.hidden = true;
          successor.scope = ScribeAnswer.Scope.Hidden;
          successor.domains = Object.freeze([]);
          successor.audience = ScribeReplay.resolveAll(book, [successor.subject, ...validKnowers]);
          successor.widened = null;
          successor.told = [];
          exactWidenedFacts.delete(successor.id);
        }
        successorId = successor.replacedBy;
      }
    };

    /**
     * @param {string | string[] | null} existingWidened
     * @param {string | string[]} nextWidened
     * @param {boolean} isExact
     * @returns {string | string[]}
     */
    const mergeWidened = (existingWidened, nextWidened, isExact) => {
      if (
        nextWidened === ScribeLogCore.Settings.Everyone ||
        (isExact && existingWidened === ScribeLogCore.Settings.Everyone)
      ) {
        return ScribeLogCore.Settings.Everyone;
      }
      if (Array.isArray(nextWidened) && Array.isArray(existingWidened)) {
        return [...new Set([...existingWidened, ...nextWidened])];
      }
      return Array.isArray(nextWidened) ? [...nextWidened] : nextWidened;
    };

    for (const event of visibilityEvents) {
      const operation = event.operation;
      if (event.type === rulingTypes.Widen) {
        const known =
          operation.to === ScribeLogCore.Settings.Everyone ||
          operation.to.every((id) => book.subjects.has(id));
        if (!known) {
          continue;
        }
        const widenedValue =
          operation.to === ScribeLogCore.Settings.Everyone
            ? operation.to
            : ScribeReplay.resolveAll(book, operation.to);
        const directFact = book.byId.get(operation.fact);
        if (directFact !== undefined && directFact.status !== status.Removed) {
          directFact.widened = mergeWidened(directFact.widened, widenedValue, operation.exact === true);
          if (operation.exact === true) {
            exactWidenedFacts.add(directFact.id);
          } else {
            exactWidenedFacts.delete(directFact.id);
          }
        }
        if (operation.exact !== true) {
          let refinedId = book.fuller.get(operation.fact);
          const visitedRefined = new Set([operation.fact]);
          while (refinedId !== undefined && !visitedRefined.has(refinedId)) {
            visitedRefined.add(refinedId);
            const refinedFact = book.byId.get(refinedId);
            if (
              refinedFact !== undefined &&
              refinedFact.status !== status.Removed &&
              !exactWidenedFacts.has(refinedFact.id)
            ) {
              refinedFact.widened = mergeWidened(refinedFact.widened, widenedValue, false);
            }
            refinedId = book.fuller.get(refinedId);
          }
        }
        if (!operation.editedSource && operation.exact !== true) {
          const markKeySet = new Set(ScribeReplay.markKeys(book, operation.mark));
          for (const fact of book.facts) {
            if (fact.status === status.Removed || fact.id === operation.fact || exactWidenedFacts.has(fact.id)) {
              continue;
            }
            const edit = edits.get(fact.id);
            const factKeys = ScribeReplay.statementKeys(edit ? { ...fact, text: edit.source.book } : fact);
            if (factKeys.some((key) => markKeySet.has(key))) {
              fact.widened = mergeWidened(fact.widened, widenedValue, false);
            }
          }
        }
        continue;
      }
      if (event.type === rulingTypes.ConcealFact) {
        const known =
          Array.isArray(operation.knowers) &&
          operation.knowers.length > settings.Zero &&
          operation.knowers.every((id) => book.subjects.has(id));
        if (!known) {
          continue;
        }
        const targetFact = ScribeReplay.follow(book, operation.fact);
        if (targetFact !== undefined && targetFact.status !== status.Removed) {
          applyConcealment(targetFact, operation.knowers, event.sequence);
        }
        if (!operation.editedSource && operation.exact !== true && operation.mark) {
          const markKeySet = new Set(ScribeReplay.markKeys(book, operation.mark));
          for (const fact of book.facts) {
            if (fact.status === status.Removed || fact.id === targetFact?.id) {
              continue;
            }
            const edit = edits.get(fact.id);
            const factKeys = ScribeReplay.statementKeys(edit ? { ...fact, text: edit.source.book } : fact);
            if (factKeys.some((key) => markKeySet.has(key))) {
              applyConcealment(fact, operation.knowers, event.sequence);
            }
          }
        }
        continue;
      }
      if (event.type === types.Conceal) {
        const targetFact = ScribeReplay.follow(book, operation.fact);
        if (targetFact !== undefined && targetFact.status !== status.Removed && Array.isArray(operation.knowers)) {
          applyConcealment(targetFact, operation.knowers, event.sequence);
        }
        continue;
      }
      if (event.type === types.Told) {
        ScribeReplay.Handlers.Told(book, event.item);
        const targetFact = ScribeReplay.follow(book, operation.fact);
        const subject = ScribeReplay.resolve(book, operation.subject);
        if (targetFact !== undefined) {
          let successorId = targetFact.replacedBy;
          const visitedTold = new Set([targetFact.id]);
          while (successorId !== null && !visitedTold.has(successorId)) {
            visitedTold.add(successorId);
            const successor = book.byId.get(successorId);
            if (successor === undefined) {
              break;
            }
            if (
              successor.status !== status.Removed &&
              successor.hidden === true &&
              Array.isArray(successor.audience) &&
              !successor.told.includes(subject)
            ) {
              successor.told.push(subject);
            }
            successorId = successor.replacedBy;
          }
        }
      }
    }

    for (const question of book.questions) {
      const key = questionKeys.get(question.id);
      const previous =
        activeQuestionCounts.get(key) === 1 && !ambiguousQuestions.has(key)
          ? previousQuestions.get(question.id)
          : [];
      const answered = ScribeReplay.latest(book.answers, previous, book.answers.get(question.id));
      const dismissed = ScribeReplay.latest(book.dismissals, previous, book.dismissals.get(question.id));
      if (answered !== undefined) {
        question.answer = answered.text;
      }
      question.dismissed = dismissed !== undefined && (answered === undefined || dismissed.order > answered.order);
    }

    const members = new Map();
    for (const id of book.subjects.keys()) {
      const root = ScribeReplay.resolve(book, id);
      if (root !== id) {
        const merged = members.get(root) ?? [];
        merged.push(id);
        members.set(root, merged);
      }
    }
    const kinds = Object.values(ScribeCategory.SubjectKinds);
    const subjects = [];
    const survivors = [];
    for (const [id, declared] of book.subjects) {
      const name = ScribeLogCore.name(declared.label);
      const seen = new Set();
      for (const baseLabel of [declared.label, name]) {
        if (typeof baseLabel === settings.StringType) {
          const normalizedBase = ScribeText.normaliseName(baseLabel);
          if (normalizedBase.length > settings.Zero) {
            seen.add(normalizedBase);
          }
        }
      }
      const offered = [];
      for (const mention of book.mentions.get(id) ?? []) {
        const live = mention.fact === null || mention.fact.status === status.InForce;
        if (live) {
          offered.push(mention.text);
        }
      }
      for (const member of members.get(id) ?? []) {
        const label = book.subjects.get(member).label;
        offered.push(label, ScribeLogCore.name(label));
      }
      const aka = [];
      for (const text of offered) {
        const trimmed = typeof text === settings.StringType ? text.trim() : settings.Nothing;
        const normalized = trimmed.length > settings.Zero ? ScribeText.normaliseName(trimmed) : settings.Nothing;
        if (normalized.length > settings.Zero && !seen.has(normalized)) {
          seen.add(normalized);
          aka.push(trimmed);
        }
      }
      const assumed = declared.kind === null;
      let kind = assumed ? ScribeCategory.SubjectKinds.Character : declared.kind;
      for (const fact of book.inForce.get(JSON.stringify([id, settings.KindCategory])) ?? []) {
        const stated = fact.text.trim().toLowerCase();
        if (assumed && kinds.includes(stated)) {
          kind = stated;
        }
      }
      const root = ScribeReplay.resolve(book, id);
      const subject = {
        id,
        label: declared.label,
        ...(declared.evidence ? { evidence: declared.evidence } : {}),
        name,
        kind,
        assumed,
        aka,
        mergedInto: root === id ? null : root,
      };
      subjects.push(subject);
      if (root === id) {
        survivors.push(subject);
      }
    }

    const lookAlikes = [];
    const previous = new Set();
    for (const subject of survivors) {
      for (const partner of book.pairs.get(subject.id) ?? []) {
        if (previous.has(partner) && !book.distinct.has(ScribeReplay.pairKey(book, partner, subject.id))) {
          lookAlikes.push({ first: partner, second: subject.id, reason: likeness.Alias });
        }
      }
      previous.add(subject.id);
    }

    const stale = [];
    for (const mark of book.stale.values()) {
      const holders = book.inForce.get(ScribeReplay.targetKey(mark.subject, mark.target));
      if (holders !== undefined && holders.size > 0) {
        stale.push(mark);
      }
    }

    const conflicts = new Map();
    for (const fact of book.facts) {
      if (fact.status !== status.Disputed) {
        continue;
      }
      const [slot] = ScribeReplay.keys(fact, ScribeCategory.Kind.Fixed);
      const dispute = book.pins.get(slot)?.dispute;
      if (
        book.pinned.has(slot) &&
        (
          !dispute ||
          dispute.some((item) => {
            return (
              item.id === fact.id ||
              (item.cite === fact.cite && ScribeCategory.same(item.text, fact.text))
            );
          })
        )
      ) {
        continue;
      }
      if (!conflicts.has(slot)) {
        const [holder] = book.inForce.get(slot) ?? [];
        conflicts.set(slot, {
          subject: fact.subject,
          category: fact.category,
          ...ScribeCategory.scope(fact),
          target: null,
          established: holder === undefined ? null : holder.id,
          others: [],
        });
      }
      conflicts.get(slot).others.push(fact.id);
    }

    const resolved = [];
    for (const issue of decisions) {
      const { correctedBy, ...evidence } = issue;
      const fact = correctedBy
        ? book.facts.find((row) => edits.get(row.id) === correctedBy && row.text === correctedBy.text)
        : ScribeReplay.supportedFact(book.facts, issue);
      const told =
        fact &&
        (
          fact.widened === ScribeLogCore.Settings.Everyone ||
          fact.widened?.includes(issue.speaker) ||
          fact.told.includes(issue.speaker)
        );
      if (fact && (issue.kind !== 'Leak' || told)) {
        resolved.push({ ...evidence, activeFact: fact.id });
      }
    }
    for (const issue of resolved) {
      if (issue.contradiction !== null && book.contradictions.has(issue.contradiction)) {
        book.contradictions.get(issue.contradiction).dismissed = true;
      }
      const [slot] = ScribeReplay.keys(
        book.byId.get(issue.activeFact) ?? { ...issue, text: issue.book },
        ScribeCategory.Kind.Fixed,
      );
      const conflict = conflicts.get(slot);
      if (issue.kind !== 'Contradiction' || !conflict) {
        continue;
      }
      conflict.others = conflict.others.filter((id) => {
        const other = book.byId.get(id);
        const holder = book.byId.get(conflict.established);
        return !(
          (
            conflict.established === issue.activeFact &&
            issue.alternatives.includes(id) &&
            ScribeCategory.same(other.text, issue.said)
          ) ||
          (
            id === issue.activeFact &&
            holder &&
            issue.alternatives.includes(holder.id) &&
            ScribeCategory.same(holder.text, issue.said)
          )
        );
      });
      if (conflict.others.length === 0) {
        conflicts.delete(slot);
      }
    }

    const contradictions = [...book.contradictions.values()].sort((first, second) => {
      return first.position - second.position || first.earlierPosition - second.earlierPosition;
    });

    const allDecidedIds = new Set([...decided, ...book.pinDecided.keys()]);
    const decidedEntries = [...allDecidedIds]
      .filter((factId) => book.byId.has(factId))
      .map((factId) => {
        const hasDecision = decisionSequences.has(factId);
        const hasPin = book.pinDecided.has(factId);
        const sequence = hasDecision && hasPin
          ? Math.min(decisionSequences.get(factId), book.pinDecided.get(factId))
          : hasDecision
            ? decisionSequences.get(factId)
            : book.pinDecided.get(factId);
        return [factId, sequence];
      });

    const subjectDomains = ScribeKnowledge.buildSubjectDomains(subjects, domainSources);

    const state = ScribeReplay.seal({
      revision: log.revision,
      ...(log.editRun?.through === log.revision ? { editedSince: log.editRun.from } : {}),
      ...(Object.keys(book.inheritedForms).length > 0 ? { inheritedForms: { ...book.inheritedForms } } : {}),
      ...(edits.size > 0
        ? { editOrigins: Object.fromEntries([...edits].map(([id, operation]) => [id, { ...operation.source }])) }
        : {}),
      ...(decidedEntries.length > 0 ? { decidedFacts: Object.fromEntries(decidedEntries) } : {}),
      subjects,
      subjectDomains,
      facts: book.facts,
      ...(log.entries.some((entry) => !entry.withdrawn && entry.operatorText)
        ? {
            operatorStatements: log.entries
              .filter((entry) => !entry.withdrawn && entry.operatorText)
              .map((entry) => entry.operatorText),
          }
        : {}),
      ...(claims.length > 0 ? { claims: JSON.parse(JSON.stringify(claims)) } : {}),
      scenes,
      nights: book.nights,
      threads: [...book.threads.values()],
      conflicts: [...conflicts.values()],
      lookAlikes,
      stale,
      refinements: book.refinements,
      aliases: book.aliases,
      questions: book.questions,
      unaliased: book.unaliasings,
      distinct: book.distinctions,
      contradictions,
      resolutions: resolved,
    });
    ScribeReplay.Inputs.set(state, { order, pending, fingerprints, messages });
    return state;
  },
});
