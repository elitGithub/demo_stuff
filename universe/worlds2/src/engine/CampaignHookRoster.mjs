import { HookStatus } from '../store/enums/HookStatus.mjs';
import { RequestBudget } from './RequestBudget.mjs';

export class CampaignHookRoster {
  static Settings = Object.freeze({
    MaxActiveHooksInPrompt: 5,
    MaxUnusedHooksInPrompt: 15,
    MaxConsequenceLength: 600,
    Zero: 0,
    One: 1,
    EmptyText: '',
    LineSeparator: '\n',
    BlockSeparator: '\n\n',
    BulletPrefix: '- [',
    CodeCloseBracket: '] ',
    UnusedOpenTag: '<unused_hooks>',
    UnusedCloseTag: '</unused_hooks>',
    ActiveOpenTag: '<active_hooks>',
    ActiveCloseTag: '</active_hooks>',
    CrLfPattern: /\r\n?/g,
    MultilineForbiddenPattern: /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029<>]/gu,
    HookRejectionKind: 'hook',
    HookRejectionReason: Object.freeze({
      UnknownCode: 'unknown_hook_code',
      InvalidTransition: 'invalid_hook_transition',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {{hooks: ReadonlyArray<object>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, usedTokens?: number}} [options]
   * @returns {Readonly<{text: string, tokens: number, unusedCodes: ReadonlyArray<string>, activeCodes: ReadonlyArray<string>}>}
   * @throws {TypeError | RangeError}
   */
  static formatDirectorBlocks(options = {}) {
    if (!CampaignHookRoster.#isPlainObject(options)) {
      throw new TypeError('formatDirectorBlocks options must be a plain object.');
    }
    const settings = CampaignHookRoster.Settings;
    const {
      hooks,
      budget,
      usedTokens = settings.Zero,
    } = options;
    if (!Array.isArray(hooks)) {
      throw new TypeError('hooks must be an array.');
    }
    RequestBudget.validateUsage(budget, usedTokens);

    const unusedEntries = [];
    const activeEntries = [];
    for (let index = settings.Zero; index < hooks.length; index += settings.One) {
      const hook = hooks[index];
      if (!CampaignHookRoster.#isPlainObject(hook)) {
        throw new TypeError('Each hook entry must be a plain object.');
      }
      if (typeof hook.code !== 'string' || hook.code.trim().length === settings.Zero) {
        throw new RangeError('Each hook entry must have a non-empty string code.');
      }
      if (typeof hook.text !== 'string' || hook.text.trim().length === settings.Zero) {
        throw new RangeError('Each hook entry must have a non-empty string text.');
      }
      HookStatus.label(hook.status);
      if (hook.status === HookStatus.Resolved) {
        continue;
      }
      const code = hook.code.trim();
      const line = `${settings.BulletPrefix}${code}${settings.CodeCloseBracket}${hook.text.trim()}`;
      const record = {
        code,
        line,
        position: Number.isInteger(hook.position) ? hook.position : index + settings.One,
        inputIndex: index,
      };
      if (hook.status === HookStatus.Active) {
        activeEntries.push(record);
      } else {
        unusedEntries.push(record);
      }
    }

    /**
     * @param {{position: number, inputIndex: number}} leftHook
     * @param {{position: number, inputIndex: number}} rightHook
     * @returns {number}
     */
    const sortByPosition = (leftHook, rightHook) => {
      if (leftHook.position !== rightHook.position) {
        return leftHook.position - rightHook.position;
      }
      return leftHook.inputIndex - rightHook.inputIndex;
    };

    const cappedActive = activeEntries.sort(sortByPosition).slice(settings.Zero, settings.MaxActiveHooksInPrompt);
    const cappedUnused = unusedEntries.sort(sortByPosition).slice(settings.Zero, settings.MaxUnusedHooksInPrompt);

    /**
     * @param {ReadonlyArray<string>} unusedLines
     * @param {ReadonlyArray<string>} activeLines
     * @returns {string}
     */
    const buildText = (unusedLines, activeLines) => {
      const sections = [];
      if (unusedLines.length > settings.Zero) {
        sections.push([settings.UnusedOpenTag, ...unusedLines, settings.UnusedCloseTag].join(settings.LineSeparator));
      }
      if (activeLines.length > settings.Zero) {
        sections.push([settings.ActiveOpenTag, ...activeLines, settings.ActiveCloseTag].join(settings.LineSeparator));
      }
      return sections.join(settings.BlockSeparator);
    };

    const acceptedActiveLines = [];
    const activeCodes = [];
    for (const entry of cappedActive) {
      const candidateText = buildText([], [...acceptedActiveLines, entry.line]);
      if (!budget.fits(usedTokens, candidateText)) {
        break;
      }
      acceptedActiveLines.push(entry.line);
      activeCodes.push(entry.code);
    }

    const acceptedUnusedLines = [];
    const unusedCodes = [];
    for (const entry of cappedUnused) {
      const candidateText = buildText([...acceptedUnusedLines, entry.line], acceptedActiveLines);
      if (!budget.fits(usedTokens, candidateText)) {
        break;
      }
      acceptedUnusedLines.push(entry.line);
      unusedCodes.push(entry.code);
    }

    const text = buildText(acceptedUnusedLines, acceptedActiveLines);
    return Object.freeze({
      text,
      tokens: budget.estimate(text),
      unusedCodes: Object.freeze(unusedCodes),
      activeCodes: Object.freeze(activeCodes),
    });
  }

  /**
   * @param {{preHooks: ReadonlyArray<object>, plan: {hookStarts?: ReadonlyArray<string>, hookResolves?: ReadonlyArray<{code: string, consequence?: string | null}>}, turnSeq: number, nowIso?: string}} [options]
   * @returns {Readonly<{nextHooks: ReadonlyArray<Readonly<object>>, startedHooks: ReadonlyArray<Readonly<object>>, resolvedHooks: ReadonlyArray<Readonly<object>>, rejectedChanges: ReadonlyArray<Readonly<object>>}>}
   * @throws {TypeError | RangeError}
   */
  static applyPlan(options = {}) {
    if (!CampaignHookRoster.#isPlainObject(options)) {
      throw new TypeError('applyPlan options must be a plain object.');
    }
    const settings = CampaignHookRoster.Settings;
    const {
      preHooks,
      plan,
      turnSeq,
      nowIso = new Date().toISOString(),
    } = options;

    if (!Array.isArray(preHooks)) {
      throw new TypeError('preHooks must be an array.');
    }
    if (!CampaignHookRoster.#isPlainObject(plan)) {
      throw new TypeError('plan must be a plain object.');
    }
    if (!Number.isInteger(turnSeq) || turnSeq < settings.Zero) {
      throw new RangeError(`turnSeq must be a non-negative integer: ${String(turnSeq)}`);
    }
    if (typeof nowIso !== 'string' || nowIso.trim().length === settings.Zero) {
      throw new RangeError('nowIso must be a non-empty string.');
    }

    const hookStarts = plan.hookStarts === undefined ? [] : plan.hookStarts;
    const hookResolves = plan.hookResolves === undefined ? [] : plan.hookResolves;
    if (!Array.isArray(hookStarts)) {
      throw new TypeError('plan.hookStarts must be an array.');
    }
    if (!Array.isArray(hookResolves)) {
      throw new TypeError('plan.hookResolves must be an array.');
    }

    const workingHooks = [];
    const hookByUpperCode = new Map();
    for (const rawHook of preHooks) {
      if (!CampaignHookRoster.#isPlainObject(rawHook)) {
        throw new TypeError('Each entry in preHooks must be a plain object.');
      }
      if (typeof rawHook.code !== 'string' || rawHook.code.trim().length === settings.Zero) {
        throw new RangeError('Each hook in preHooks must have a non-empty string code.');
      }
      HookStatus.label(rawHook.status);
      const clonedHook = {
        id: rawHook.id,
        code: rawHook.code.trim(),
        text: rawHook.text,
        status: rawHook.status,
        consequence: typeof rawHook.consequence === 'string' ? rawHook.consequence : settings.EmptyText,
        startedTurnSeq: rawHook.startedTurnSeq,
        resolvedTurnSeq: rawHook.resolvedTurnSeq,
        position: rawHook.position,
        createdAt: rawHook.createdAt,
        updatedAt: rawHook.updatedAt,
      };
      if (rawHook.campaignId !== undefined) {
        clonedHook.campaignId = rawHook.campaignId;
      }
      workingHooks.push(clonedHook);
      hookByUpperCode.set(clonedHook.code.toUpperCase(), clonedHook);
    }

    const startedHooks = [];
    const resolvedHooks = [];
    const rejectedChanges = [];

    for (const rawStartCode of hookStarts) {
      if (typeof rawStartCode !== 'string') {
        throw new TypeError('Each entry in plan.hookStarts must be a string.');
      }
      const trimmedCode = rawStartCode.trim();
      if (trimmedCode.length === settings.Zero) {
        continue;
      }
      const upperCode = trimmedCode.toUpperCase();
      const targetHook = hookByUpperCode.get(upperCode);
      if (targetHook === undefined) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.HookRejectionKind,
            reason: settings.HookRejectionReason.UnknownCode,
            code: upperCode,
          }),
        );
        continue;
      }
      if (targetHook.status !== HookStatus.Unused) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.HookRejectionKind,
            reason: settings.HookRejectionReason.InvalidTransition,
            code: targetHook.code,
          }),
        );
        continue;
      }
      targetHook.status = HookStatus.Active;
      targetHook.startedTurnSeq = turnSeq;
      targetHook.resolvedTurnSeq = null;
      targetHook.updatedAt = nowIso;
      startedHooks.push(Object.freeze({ ...targetHook }));
    }

    for (const rawResolve of hookResolves) {
      if (!CampaignHookRoster.#isPlainObject(rawResolve)) {
        throw new TypeError('Each entry in plan.hookResolves must be a plain object.');
      }
      if (typeof rawResolve.code !== 'string') {
        throw new TypeError('Each resolve entry code must be a string.');
      }
      const trimmedCode = rawResolve.code.trim();
      if (trimmedCode.length === settings.Zero) {
        continue;
      }
      const upperCode = trimmedCode.toUpperCase();
      const targetHook = hookByUpperCode.get(upperCode);
      if (targetHook === undefined) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.HookRejectionKind,
            reason: settings.HookRejectionReason.UnknownCode,
            code: upperCode,
          }),
        );
        continue;
      }
      if (targetHook.status !== HookStatus.Active) {
        rejectedChanges.push(
          Object.freeze({
            kind: settings.HookRejectionKind,
            reason: settings.HookRejectionReason.InvalidTransition,
            code: targetHook.code,
          }),
        );
        continue;
      }

      let cleanConsequence = settings.EmptyText;
      if (rawResolve.consequence !== undefined && rawResolve.consequence !== null) {
        if (typeof rawResolve.consequence !== 'string') {
          throw new TypeError('Hook resolve consequence must be a string, null, or undefined.');
        }
        const sanitized = rawResolve.consequence
          .toWellFormed()
          .replace(settings.CrLfPattern, settings.LineSeparator)
          .replace(settings.MultilineForbiddenPattern, settings.EmptyText)
          .trim();
        cleanConsequence = sanitized.length === settings.Zero
          ? settings.EmptyText
          : Array.from(sanitized)
              .slice(settings.Zero, settings.MaxConsequenceLength)
              .join(settings.EmptyText)
              .trim();
      }

      targetHook.status = HookStatus.Resolved;
      targetHook.resolvedTurnSeq = turnSeq;
      targetHook.consequence = cleanConsequence;
      targetHook.updatedAt = nowIso;
      resolvedHooks.push(Object.freeze({ ...targetHook }));
    }

    return Object.freeze({
      nextHooks: Object.freeze(workingHooks.map((hook) => Object.freeze({ ...hook }))),
      startedHooks: Object.freeze(startedHooks),
      resolvedHooks: Object.freeze(resolvedHooks),
      rejectedChanges: Object.freeze(rejectedChanges),
    });
  }

  static {
    Object.freeze(this);
  }
}
