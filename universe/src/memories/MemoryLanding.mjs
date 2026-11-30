import { chmod, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { FileErrors } from '../sync/FileErrors.mjs';
import { MemorySettings } from './MemorySettings.mjs';

const removal = Object.freeze({ recursive: true, force: true });

/**
 * @param {string} folder
 * @param {string} root
 * @param {Set<string>} made
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function ensureFolder(folder, root, made) {
  if (folder === root || made.has(folder)) {
    return;
  }
  await ensureFolder(dirname(folder), root, made);
  await mkdir(folder, { mode: MemorySettings.FolderMode });
  await chmod(folder, MemorySettings.FolderMode);
  made.add(folder);
}

export const MemoryLanding = Object.freeze({
  /**
   * @param {string} localRoot
   * @param {{version: number, machine: string, sentAt: string, files: Array<{path: string, size: number, sha256: string}>}} manifest
   * @param {Array<{path: string, bytes: Buffer}>} entries
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async land(localRoot, manifest, entries) {
    const { LandingFolder, IncomingSuffix, PreviousSuffix, ManifestFile, ManifestIndent, FileMode, Encoding } = MemorySettings;
    const root = resolve(localRoot);
    const landing = join(root, LandingFolder);
    const incoming = `${landing}${IncomingSuffix}`;
    const previous = `${landing}${PreviousSuffix}`;
    await rm(incoming, removal);
    const manifestEntry = {
      path: ManifestFile,
      bytes: Buffer.from(JSON.stringify(manifest, null, ManifestIndent), Encoding.Utf8),
    };
    try {
      const made = new Set();
      await ensureFolder(incoming, root, made);
      for (const entry of [...entries, manifestEntry]) {
        const target = join(incoming, entry.path);
        await ensureFolder(dirname(target), root, made);
        await writeFile(target, entry.bytes, { mode: FileMode });
        await chmod(target, FileMode);
      }
    } catch (error) {
      await rm(incoming, removal);
      throw error;
    }
    await rm(previous, removal);
    await FileErrors.missing(rename(landing, previous));
    await rename(incoming, landing);
    await rm(previous, removal);
  },
});
