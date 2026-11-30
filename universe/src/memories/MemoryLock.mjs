import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { MemorySettings } from './MemorySettings.mjs';

const deriveScrypt = promisify(scrypt);

/**
 * @param {string} password
 * @param {Buffer} salt
 * @returns {Promise<Buffer>}
 * @throws {Error}
 */
function deriveKey(password, salt) {
  return deriveScrypt(password, salt, MemorySettings.KeyBytes, MemorySettings.Scrypt);
}

export const MemoryLock = Object.freeze({
  /**
   * @param {Buffer} plain
   * @param {string} password
   * @returns {Promise<Buffer>}
   * @throws {Error}
   */
  async lock(plain, password) {
    const { Magic, Encoding, FormatVersion, SaltBytes, IvBytes, TagBytes, Cipher } = MemorySettings;
    const salt = randomBytes(SaltBytes);
    const iv = randomBytes(IvBytes);
    const header = Buffer.concat([Buffer.from(Magic, Encoding.Ascii), Buffer.from([FormatVersion]), salt, iv]);
    const cipher = createCipheriv(Cipher, await deriveKey(password, salt), iv, { authTagLength: TagBytes });
    cipher.setAAD(header);
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([header, body, cipher.getAuthTag()]);
  },

  /**
   * @param {Buffer} locked
   * @param {string} password
   * @param {string} slotKey
   * @returns {Promise<Buffer>}
   * @throws {Error}
   */
  async unlock(locked, password, slotKey) {
    const { Magic, Encoding, FormatVersion, SaltBytes, IvBytes, TagBytes, HeaderBytes, Cipher, Text } = MemorySettings;
    const message = Text.CouldNotOpen(slotKey);
    const magic = Buffer.from(Magic, Encoding.Ascii);
    if (locked.length < HeaderBytes + TagBytes || !locked.subarray(0, magic.length).equals(magic) ||
        locked[magic.length] !== FormatVersion) {
      throw new Error(message);
    }
    const header = locked.subarray(0, HeaderBytes);
    const salt = header.subarray(HeaderBytes - SaltBytes - IvBytes, HeaderBytes - IvBytes);
    const iv = header.subarray(HeaderBytes - IvBytes);
    const key = await deriveKey(password, salt);
    try {
      const decipher = createDecipheriv(Cipher, key, iv, { authTagLength: TagBytes });
      decipher.setAAD(header);
      decipher.setAuthTag(locked.subarray(locked.length - TagBytes));
      return Buffer.concat([decipher.update(locked.subarray(HeaderBytes, locked.length - TagBytes)), decipher.final()]);
    } catch (error) {
      throw new Error(message, { cause: error });
    }
  },
});
