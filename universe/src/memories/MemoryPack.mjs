import { lstat, readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { digest } from '../r2.mjs';
import { FileErrors } from '../sync/FileErrors.mjs';
import { MemorySettings } from './MemorySettings.mjs';

/**
 * @param {string} path
 * @param {boolean} wantsFolder
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function inspect(path, wantsFolder) {
  const found = await FileErrors.missing(lstat(path));
  if (found === null) {
    throw new Error(MemorySettings.Text.SourceMissing(path));
  }
  if (found.isSymbolicLink()) {
    throw new Error(MemorySettings.Text.SourceLink(path));
  }
  if (wantsFolder ? !found.isDirectory() : !found.isFile()) {
    throw new Error(MemorySettings.Text.SourceKind(path));
  }
}

/**
 * @param {{entries: Map<string, Buffer>, skippedLinks: number}} state
 * @param {string} packFolder
 * @param {string} name
 * @param {Buffer} bytes
 * @returns {void}
 * @throws {Error}
 */
function add(state, packFolder, name, bytes) {
  const { InstructionFiles, RemotePrefix, PathSeparator, Text } = MemorySettings;
  const packName = InstructionFiles.includes(name) ? `${RemotePrefix}${name}` : name;
  const path = `${packFolder}${PathSeparator}${packName}`;
  if (state.entries.has(path)) {
    throw new Error(Text.PackClash(path));
  }
  state.entries.set(path, bytes);
}

/**
 * @param {string} folder
 * @param {string} packFolder
 * @param {{entries: Map<string, Buffer>, skippedLinks: number}} state
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function walk(folder, packFolder, state) {
  const children = await readdir(folder, MemorySettings.ReaddirOptions);
  for (const child of children) {
    if (child.isSymbolicLink()) {
      state.skippedLinks += 1;
      continue;
    }
    const name = child.name.toString(MemorySettings.Encoding.Utf8);
    if (!Buffer.from(name, MemorySettings.Encoding.Utf8).equals(child.name)) {
      throw new Error(MemorySettings.Text.NameNotUtf8(folder));
    }
    const path = join(folder, name);
    if (child.isDirectory()) {
      await walk(path, `${packFolder}${MemorySettings.PathSeparator}${name}`, state);
    } else if (child.isFile()) {
      add(state, packFolder, name, await readFile(path));
    }
  }
}

/**
 * @param {string[]} paths
 * @returns {?string}
 */
function findFolderClash(paths) {
  const known = new Set(paths);
  for (const path of paths) {
    const segments = path.split(MemorySettings.PathSeparator);
    for (let depth = 1; depth < segments.length; depth += 1) {
      if (known.has(segments.slice(0, depth).join(MemorySettings.PathSeparator))) {
        return path;
      }
    }
  }
  return null;
}

export const MemoryPack = Object.freeze({
  /**
   * @param {{memory: string, sharedMemory: string, settings: readonly string[], ledgerRoot: string, ledgers: readonly string[], extraFolders?: Readonly<Record<string, string>>}} config
   * @returns {Promise<{entries: Array<{path: string, bytes: Buffer}>, skippedLinks: number}>}
   * @throws {Error}
   */
  async collect(config) {
    const { PackFolder, PathSeparator } = MemorySettings;
    const state = { entries: new Map(), skippedLinks: 0 };
    const extraEntries = config.extraFolders !== undefined ? Object.entries(config.extraFolders) : [];
    const folders = [
      { source: config.memory, packFolder: PackFolder.Memory },
      { source: config.sharedMemory, packFolder: PackFolder.SharedMemory },
      ...config.ledgers.map((name) => ({
        source: join(config.ledgerRoot, name),
        packFolder: `${PackFolder.Ledgers}${PathSeparator}${name}`,
      })),
      ...extraEntries.map(([name, source]) => ({
        source,
        packFolder: `${PackFolder.Extra}${PathSeparator}${name}`,
      })),
    ];
    for (const folder of folders) {
      await inspect(folder.source, true);
      await walk(folder.source, folder.packFolder, state);
    }
    for (const file of config.settings) {
      await inspect(file, false);
      add(state, PackFolder.Settings, basename(file), await readFile(file));
    }
    const clash = findFolderClash([...state.entries.keys()]);
    if (clash !== null) {
      throw new Error(MemorySettings.Text.PackFolderClash(clash));
    }
    return {
      entries: [...state.entries].map(([path, bytes]) => ({ path, bytes })),
      skippedLinks: state.skippedLinks,
    };
  },

  /**
   * @param {string} machine
   * @param {Array<{path: string, bytes: Buffer}>} entries
   * @param {Date} sentAt
   * @returns {Buffer}
   * @throws {Error}
   */
  pack(machine, entries, sentAt) {
    const { ManifestVersion, Encoding } = MemorySettings;
    const document = {
      manifest: {
        version: ManifestVersion,
        machine,
        sentAt: sentAt.toISOString(),
        files: entries.map((entry) => ({ path: entry.path, size: entry.bytes.length, sha256: digest(entry.bytes) })),
      },
      files: entries.map((entry) => ({ path: entry.path, data: entry.bytes.toString(Encoding.Base64) })),
    };
    return gzipSync(Buffer.from(JSON.stringify(document), Encoding.Utf8));
  },

  /**
   * @param {Buffer} plain
   * @param {string} slotMachine
   * @returns {{manifest: {version: number, machine: string, sentAt: string, files: Array<{path: string, size: number, sha256: string}>}, entries: Array<{path: string, bytes: Buffer}>}}
   * @throws {Error}
   */
  unpack(plain, slotMachine) {
    const {
      Text, Encoding, ManifestVersion, PathSeparator, CurrentFolder, ParentFolder, PackFolder,
      InstructionFiles, NullBytePattern, Sha256Pattern, MinPathSegments, MinExtraPathSegments, MachinePattern,
    } = MemorySettings;
    let document;
    try {
      document = JSON.parse(gunzipSync(plain).toString(Encoding.Utf8));
    } catch (error) {
      throw new Error(Text.PackUnreadable, { cause: error });
    }
    const manifest = document?.manifest;
    if (typeof manifest !== 'object' || manifest === null) {
      throw new Error(Text.ManifestMissing);
    }
    if (!Array.isArray(document.files)) {
      throw new Error(Text.PackUnreadable);
    }
    if (manifest.version !== ManifestVersion) {
      throw new Error(Text.VersionUnsupported(manifest.version));
    }
    if (manifest.machine !== slotMachine) {
      throw new Error(Text.MachineMismatch(slotMachine, manifest.machine));
    }
    if (typeof manifest.sentAt !== 'string' || !Number.isFinite(Date.parse(manifest.sentAt)) || !Array.isArray(manifest.files)) {
      throw new Error(Text.ManifestInvalid);
    }
    const listed = new Map();
    for (const entry of manifest.files) {
      if (typeof entry !== 'object' || entry === null || typeof entry.path !== 'string') {
        throw new Error(Text.ManifestInvalid);
      }
      const segments = entry.path.split(PathSeparator);
      if (NullBytePattern.test(entry.path) || segments.length < MinPathSegments ||
          segments.some((segment) => segment.length === 0 || segment === CurrentFolder || segment === ParentFolder) ||
          !Object.values(PackFolder).includes(segments[0]) || InstructionFiles.includes(segments.at(-1)) ||
          (segments[0] === PackFolder.Extra && (segments.length < MinExtraPathSegments || !MachinePattern.test(segments[1])))) {
        throw new Error(Text.UnsafePath(entry.path));
      }
      if (listed.has(entry.path)) {
        throw new Error(Text.DuplicatePath(entry.path));
      }
      if (!Number.isSafeInteger(entry.size) || entry.size < 0 || typeof entry.sha256 !== 'string' ||
          !Sha256Pattern.test(entry.sha256)) {
        throw new Error(Text.ManifestInvalid);
      }
      listed.set(entry.path, entry);
    }
    const clash = findFolderClash([...listed.keys()]);
    if (clash !== null) {
      throw new Error(Text.PathConflict(clash));
    }
    const entries = [];
    const seen = new Set();
    for (const file of document.files) {
      const record = listed.get(file?.path);
      if (record === undefined) {
        throw new Error(Text.ExtraFile(file?.path));
      }
      if (seen.has(record.path)) {
        throw new Error(Text.DuplicatePath(record.path));
      }
      seen.add(record.path);
      if (typeof file.data !== 'string') {
        throw new Error(Text.PackUnreadable);
      }
      const bytes = Buffer.from(file.data, Encoding.Base64);
      if (bytes.length !== record.size) {
        throw new Error(Text.SizeMismatch(record.path));
      }
      if (digest(bytes) !== record.sha256) {
        throw new Error(Text.HashMismatch(record.path));
      }
      entries.push({ path: record.path, bytes });
    }
    for (const path of listed.keys()) {
      if (!seen.has(path)) {
        throw new Error(Text.MissingFile(path));
      }
    }
    return {
      manifest: {
        version: manifest.version,
        machine: manifest.machine,
        sentAt: manifest.sentAt,
        files: [...listed.values()].map((record) => ({ path: record.path, size: record.size, sha256: record.sha256 })),
      },
      entries,
    };
  },
});
