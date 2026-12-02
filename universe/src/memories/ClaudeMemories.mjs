import { readFile } from 'node:fs/promises';
import { CloudStore } from '../sync/CloudStore.mjs';
import { SyncSettings } from '../sync/SyncSettings.mjs';
import { MemoryLanding } from './MemoryLanding.mjs';
import { MemoryLock } from './MemoryLock.mjs';
import { MemoryPack } from './MemoryPack.mjs';
import { MemorySettings } from './MemorySettings.mjs';

export class ClaudeMemories {
  #transport;
  #config;
  #now;

  /**
   * @param {{transport: Function, config: {machine: string, memory: string, sharedMemory: string, settings: readonly string[], ledgerRoot: string, ledgers: readonly string[], extraFolders?: Readonly<Record<string, string>>}, now: () => Date}} options
   */
  constructor({ transport, config, now }) {
    this.#transport = transport;
    this.#config = config;
    this.#now = now;
  }

  /**
   * @param {string} password
   * @param {string} again
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async checkNewPassword(password, again) {
    const { Text, MinPasswordLength, CommonPasswordsFile, CommonPasswordsSeparator, Encoding } = MemorySettings;
    if (password !== again) {
      throw new Error(Text.PasswordMismatch);
    }
    const characters = [...password];
    if (characters.length < MinPasswordLength) {
      throw new Error(Text.PasswordShort(MinPasswordLength));
    }
    if (characters.every((character) => character === characters[0])) {
      throw new Error(Text.PasswordRepeated);
    }
    const common = await readFile(new URL(CommonPasswordsFile, import.meta.url), Encoding.Utf8);
    if (common.split(CommonPasswordsSeparator).includes(password.toLowerCase())) {
      throw new Error(Text.PasswordCommon);
    }
  }

  /**
   * @param {string} password
   * @returns {Promise<{slotKey: string, fileCount: number, plainBytes: number, lockedBytes: number, skippedLinks: number}>}
   * @throws {Error}
   */
  async send(password) {
    const { entries, skippedLinks } = await MemoryPack.collect(this.#config);
    const locked = await MemoryLock.lock(MemoryPack.pack(this.#config.machine, entries, this.#now()), password);
    const slotKey = `${this.#config.machine}${MemorySettings.SlotSuffix}`;
    await this.#request(MemorySettings.Http.Put, slotKey, { body: locked, timeoutMs: this.#timeoutMs(locked.length) });
    return {
      slotKey,
      fileCount: entries.length,
      plainBytes: entries.reduce((sum, entry) => sum + entry.bytes.length, 0),
      lockedBytes: locked.length,
      skippedLinks,
    };
  }

  /**
   * @param {string} password
   * @param {string} localRoot
   * @returns {Promise<{machine: string, sentAt: Date, fileCount: number}>}
   * @throws {Error}
   */
  async get(password, localRoot) {
    const { SlotSuffix, MachinePattern, DigitsPattern, Http, Text } = MemorySettings;
    const ownSlot = `${this.#config.machine}${SlotSuffix}`;
    const listed = await new CloudStore(this.#request.bind(this)).listObjects(MemorySettings.EveryKey);
    const slotKeys = listed.map((object) => object.key).filter((key) => key.endsWith(SlotSuffix) && key !== ownSlot);
    const names = slotKeys.map((key) => key.slice(0, key.length - SlotSuffix.length));
    const badNames = names.filter((name) => !MachinePattern.test(name));
    if (badNames.length > 0) {
      throw new Error(Text.BadSlotName(badNames));
    }
    if (names.length === 0) {
      throw new Error(Text.NothingToGet);
    }
    if (names.length > 1) {
      throw new Error(Text.MoreThanOne(names));
    }
    const response = await this.#request(Http.Get, slotKeys[0], {
      timeoutMs: SyncSettings.ObjectTimeoutMs,
      /**
       * @param {?string} contentLength
       * @returns {number}
       */
      bodyTimeoutMs: (contentLength) => (DigitsPattern.test(String(contentLength)) ?
        this.#timeoutMs(Number(contentLength)) : SyncSettings.UnknownSizeTimeoutMs),
    });
    const plain = await MemoryLock.unlock(Buffer.from(await response.arrayBuffer()), password, slotKeys[0]);
    const { manifest, entries } = MemoryPack.unpack(plain, names[0]);
    await MemoryLanding.land(localRoot, manifest, entries);
    return { machine: manifest.machine, sentAt: new Date(manifest.sentAt), fileCount: entries.length };
  }

  /**
   * @param {number} bytes
   * @returns {number}
   */
  #timeoutMs(bytes) {
    return Math.min(
      SyncSettings.ObjectTimeoutMs + Math.ceil(bytes / SyncSettings.ObjectBytesPerSecond) * MemorySettings.MillisecondsPerSecond,
      SyncSettings.MaxTimerMs,
    );
  }

  /**
   * @param {string} method
   * @param {string} key
   * @param {{body?: Buffer, list?: boolean, prefix?: string, token?: string, timeoutMs: number, bodyTimeoutMs?: Function, signal?: AbortSignal}} options
   * @returns {Promise<Response>}
   * @throws {Error}
   */
  async #request(method, key, options) {
    const { Http, Text, ErrorCodePattern } = MemorySettings;
    const response = await this.#transport(method, key, options);
    if (response.ok) {
      return response;
    }
    let action = Text.ActionDownload(key);
    if (options.list === true) {
      action = Text.ActionList;
    } else if (method === Http.Put) {
      action = Text.ActionUpload(key);
    }
    const code = ErrorCodePattern.exec(await response.text());
    throw new Error(Text.R2Failure(action, response.status, code === null ? null : code[1]));
  }
}
