import { readFile } from 'node:fs/promises';
import { basename, isAbsolute } from 'node:path';
import { FileErrors } from '../sync/FileErrors.mjs';
import { MemorySettings } from './MemorySettings.mjs';

/**
 * @param {string} file
 * @param {string} field
 * @returns {Error}
 */
function invalid(file, field) {
  return new Error(MemorySettings.Text.ConfigField(file, field));
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isAbsolutePath(value) {
  return typeof value === 'string' && isAbsolute(value);
}

export const MemoryConfig = Object.freeze({
  /**
   * @param {string} path
   * @returns {Promise<Readonly<{machine: string, account: string, bucket: string, memory: string, sharedMemory: string, settings: readonly string[], ledgerRoot: string, ledgers: readonly string[], extraFolders: Readonly<Record<string, string>>}>>}
   * @throws {Error}
   */
  async read(path) {
    const { Text, Field, Encoding, PathSeparator, ParentFolder, CurrentFolder } = MemorySettings;
    const raw = await FileErrors.missing(readFile(path, Encoding.Utf8));
    if (raw === null) {
      throw new Error(Text.ConfigMissing(path));
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(Text.ConfigMalformed(path), { cause: error });
    }
    if (!isRecord(parsed)) {
      throw new Error(Text.ConfigMalformed(path));
    }
    const { machine, account, bucket, memory, sharedMemory, settings, ledgerRoot, ledgers, extraFolders } = parsed;
    if (typeof machine !== 'string' || !MemorySettings.MachinePattern.test(machine)) {
      throw invalid(path, Field.Machine);
    }
    if (typeof account !== 'string' || !MemorySettings.AccountPattern.test(account)) {
      throw invalid(path, Field.Account);
    }
    if (typeof bucket !== 'string' || !MemorySettings.BucketPattern.test(bucket)) {
      throw invalid(path, Field.Bucket);
    }
    const folders = [[Field.Memory, memory], [Field.SharedMemory, sharedMemory], [Field.LedgerRoot, ledgerRoot]];
    for (const [field, value] of folders) {
      if (!isAbsolutePath(value)) {
        throw invalid(path, field);
      }
    }
    if (!Array.isArray(settings) || settings.some((file) => !isAbsolutePath(file)) ||
        new Set(settings.map((file) => basename(file))).size !== settings.length) {
      throw invalid(path, Field.Settings);
    }
    if (!Array.isArray(ledgers) || new Set(ledgers).size !== ledgers.length || ledgers.some((name) => typeof name !== 'string' ||
        name.length === 0 || name === CurrentFolder || name === ParentFolder || name.includes(PathSeparator))) {
      throw invalid(path, Field.Ledgers);
    }
    const safeExtraFolders = Object.create(null);
    if (extraFolders !== undefined) {
      if (!isRecord(extraFolders)) {
        throw invalid(path, Field.ExtraFolders);
      }
      for (const [name, folderPath] of Object.entries(extraFolders)) {
        if (!MemorySettings.MachinePattern.test(name) || !isAbsolutePath(folderPath)) {
          throw invalid(path, Field.ExtraFolders);
        }
        safeExtraFolders[name] = folderPath;
      }
    }
    Object.freeze(safeExtraFolders);
    return Object.freeze({
      machine,
      account,
      bucket,
      memory,
      sharedMemory,
      settings: Object.freeze([...settings]),
      ledgerRoot,
      ledgers: Object.freeze([...ledgers]),
      extraFolders: safeExtraFolders,
    });
  },
});
