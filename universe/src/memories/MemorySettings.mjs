const magic = 'CLAUDEMEM';
const formatBytes = 1;
const saltBytes = 16;
const ivBytes = 12;
const sendCommand = 'send';
const getCommand = 'get';
const localFolder = 'local';
const landingFolder = 'remote-machine';
const slotSuffix = '.locked';
const manifestFile = 'MANIFEST.json';

export const MemorySettings = Object.freeze({
  Magic: magic,
  FormatVersion: 1,
  ManifestVersion: 1,
  SaltBytes: saltBytes,
  IvBytes: ivBytes,
  TagBytes: 16,
  KeyBytes: 32,
  HeaderBytes: magic.length + formatBytes + saltBytes + ivBytes,
  Cipher: 'aes-256-gcm',
  Scrypt: Object.freeze({ N: 131072, r: 8, p: 1, maxmem: 268435456 }),
  FolderMode: 0o700,
  FileMode: 0o600,
  BytesPerMegabyte: 1048576,
  MegabyteDigits: 1,
  MillisecondsPerSecond: 1000,
  MinPathSegments: 2,
  MinExtraPathSegments: 3,
  EveryKey: '',
  MinPasswordLength: 12,
  CommonPasswordsFile: 'common-passwords.txt',
  CommonPasswordsSeparator: /\r?\n/,
  ReaddirOptions: Object.freeze({ withFileTypes: true, encoding: 'buffer' }),
  ManifestIndent: 2,
  ExitFailure: 1,
  ExitInterrupted: 130,
  MachinePattern: /^[a-z0-9][a-z0-9-]*$/,
  AccountPattern: /^[a-z0-9-]+$/i,
  BucketPattern: /^[a-z0-9][a-z0-9-]*$/,
  AccessKeyPattern: /^[a-z0-9]+$/i,
  SecretPattern: /^\S+$/,
  Sha256Pattern: /^[0-9a-f]{64}$/,
  DigitsPattern: /^\d+$/,
  ErrorCodePattern: /<Code>([A-Za-z0-9]+)<\/Code>/,
  NullBytePattern: /\0/,
  SlotSuffix: slotSuffix,
  SettingsFile: 'claude-memories.json',
  LocalFolder: localFolder,
  ParentFolder: '..',
  CurrentFolder: '.',
  LandingFolder: landingFolder,
  LandingLabel: `${localFolder}/${landingFolder}/`,
  IncomingSuffix: '.incoming',
  PreviousSuffix: '.previous',
  ManifestFile: manifestFile,
  PathSeparator: '/',
  RemotePrefix: 'REMOTE-',
  InstructionFiles: Object.freeze(['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', 'GEMINI.md']),
  PackFolder: Object.freeze({
    Memory: 'memory',
    SharedMemory: 'shared-memory',
    Settings: 'settings',
    Ledgers: 'ledgers',
    Extra: 'extra',
  }),
  Field: Object.freeze({
    Machine: 'machine',
    Account: 'account',
    Bucket: 'bucket',
    Memory: 'memory',
    SharedMemory: 'sharedMemory',
    Settings: 'settings',
    LedgerRoot: 'ledgerRoot',
    Ledgers: 'ledgers',
    ExtraFolders: 'extraFolders',
  }),
  Encoding: Object.freeze({ Utf8: 'utf8', Ascii: 'ascii', Base64: 'base64' }),
  Http: Object.freeze({ Get: 'GET', Put: 'PUT' }),
  Command: Object.freeze({ Send: sendCommand, Get: getCommand }),
  Prompt: Object.freeze({
    Suffix: ': ',
    AccessKey: 'R2 access key id',
    Secret: 'R2 secret access key',
    Password: 'Password',
    PasswordAgain: 'Password again',
  }),
  Key: Object.freeze({
    Interrupt: '\u0003',
    EndOfInput: '\u0004',
    Return: '\r',
    Newline: '\n',
    Delete: '\u007f',
    Backspace: '\b',
  }),
  Event: Object.freeze({ Data: 'data' }),
  Text: Object.freeze({
    Usage: `Usage: node scripts/claude-memories.mjs ${sendCommand}|${getCommand}`,
    NotTerminal: 'Run this in your own terminal.',
    CredentialInvalid: 'The R2 access key id or the R2 secret access key is empty or malformed.',
    PasswordMismatch: 'The two passwords differ.',
    PasswordRepeated: 'The password is one character repeated.',
    PasswordCommon: 'The password is on the list of the most-used passwords.',
    NothingToGet: 'Nothing to get: no other machine has sent yet.',
    ManifestMissing: `Pack check failed: ${manifestFile} is missing.`,
    ManifestInvalid: `Pack check failed: ${manifestFile} is not valid.`,
    PackUnreadable: 'Pack check failed: the pack cannot be read.',
    ActionList: 'Listing the bucket',

    /**
     * @param {number} minimum
     * @returns {string}
     */
    PasswordShort(minimum) {
      return `The password must be at least ${minimum} characters.`;
    },

    /**
     * @param {string} file
     * @returns {string}
     */
    ConfigMissing(file) {
      return `Settings file not found: ${file}`;
    },

    /**
     * @param {string} file
     * @returns {string}
     */
    ConfigMalformed(file) {
      return `Settings file is not valid JSON: ${file}`;
    },

    /**
     * @param {string} file
     * @param {string} field
     * @returns {string}
     */
    ConfigField(file, field) {
      return `Settings file ${file}: "${field}" is missing or not valid.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    SourceMissing(path) {
      return `Source not found: ${path}`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    SourceLink(path) {
      return `Source is a symbolic link: ${path}`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    SourceKind(path) {
      return `Source is not the kind of path the settings file names (folder or file): ${path}`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    PackClash(path) {
      return `Cannot pack: ${path} already exists in that folder.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    PackFolderClash(path) {
      return `Cannot pack: ${path} would be both a file and a folder.`;
    },

    /**
     * @param {string} folder
     * @returns {string}
     */
    NameNotUtf8(folder) {
      return `Cannot pack ${folder}: it holds a name that is not valid UTF-8.`;
    },

    /**
     * @param {unknown} version
     * @returns {string}
     */
    VersionUnsupported(version) {
      return `Pack check failed: unsupported version ${JSON.stringify(version)}.`;
    },

    /**
     * @param {string} slotMachine
     * @param {unknown} claimed
     * @returns {string}
     */
    MachineMismatch(slotMachine, claimed) {
      return `Pack check failed: the slot is ${slotMachine}${slotSuffix}, but the pack says it is from ${JSON.stringify(claimed)}.`;
    },

    /**
     * @param {unknown} path
     * @returns {string}
     */
    UnsafePath(path) {
      return `Pack check failed: unsafe path ${JSON.stringify(path)}.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    DuplicatePath(path) {
      return `Pack check failed: ${JSON.stringify(path)} is listed twice.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    PathConflict(path) {
      return `Pack check failed: ${JSON.stringify(path)} is both a file and a folder.`;
    },

    /**
     * @param {unknown} path
     * @returns {string}
     */
    ExtraFile(path) {
      return `Pack check failed: ${JSON.stringify(path)} is in the pack but not in ${manifestFile}.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    MissingFile(path) {
      return `Pack check failed: ${JSON.stringify(path)} is in ${manifestFile} but not in the pack.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    SizeMismatch(path) {
      return `Pack check failed: ${JSON.stringify(path)} has a different size than ${manifestFile} says.`;
    },

    /**
     * @param {string} path
     * @returns {string}
     */
    HashMismatch(path) {
      return `Pack check failed: ${JSON.stringify(path)} has a different sha256 than ${manifestFile} says.`;
    },

    /**
     * @param {string[]} names
     * @returns {string}
     */
    MoreThanOne(names) {
      return `More than one other machine has sent: ${names.join(', ')}. Only one other machine is supported.`;
    },

    /**
     * @param {string[]} names
     * @returns {string}
     */
    BadSlotName(names) {
      return `Not a valid machine name in the bucket: ${names.map((name) => JSON.stringify(name)).join(', ')}.`;
    },

    /**
     * @param {string} slotKey
     * @returns {string}
     */
    CouldNotOpen(slotKey) {
      return `Could not open ${slotKey}: wrong password, or the file was changed.`;
    },

    /**
     * @param {string} key
     * @returns {string}
     */
    ActionUpload(key) {
      return `Upload of ${key}`;
    },

    /**
     * @param {string} key
     * @returns {string}
     */
    ActionDownload(key) {
      return `Download of ${key}`;
    },

    /**
     * @param {string} action
     * @param {number} status
     * @param {?string} code
     * @returns {string}
     */
    R2Failure(action, status, code) {
      return code === null ? `${action} failed (HTTP ${status}).` : `${action} failed (HTTP ${status}, ${code}).`;
    },

    /**
     * @param {number} count
     * @param {string} plainMegabytes
     * @param {string} lockedMegabytes
     * @param {string} slotKey
     * @returns {string}
     */
    Sent(count, plainMegabytes, lockedMegabytes, slotKey) {
      return `Sent ${count} files (${plainMegabytes} MB, ${lockedMegabytes} MB locked) as ${slotKey}.`;
    },

    /**
     * @param {number} count
     * @returns {string}
     */
    SkippedLinks(count) {
      return `${count} symbolic links were not sent.`;
    },

    /**
     * @param {number} count
     * @param {string} machine
     * @param {string} sentAt
     * @param {string} folder
     * @returns {string}
     */
    Got(count, machine, sentAt, folder) {
      return `Got ${count} files from ${machine}, sent ${sentAt}, into ${folder}.`;
    },
  }),
});
