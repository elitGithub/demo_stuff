import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ClaudeMemories } from '../src/memories/ClaudeMemories.mjs';
import { HiddenPrompt } from '../src/memories/HiddenPrompt.mjs';
import { MemoryConfig } from '../src/memories/MemoryConfig.mjs';
import { MemorySettings } from '../src/memories/MemorySettings.mjs';
import { createTransport } from '../src/r2.mjs';

/**
 * @param {number} bytes
 * @returns {string}
 */
function megabytes(bytes) {
  return (bytes / MemorySettings.BytesPerMegabyte).toFixed(MemorySettings.MegabyteDigits);
}

const { Command, Prompt, Text } = MemorySettings;

try {
  const command = process.argv[2];
  if (!Object.values(Command).includes(command)) {
    throw new Error(Text.Usage);
  }
  if (process.stdin.isTTY !== true || process.stdout.isTTY !== true) {
    throw new Error(Text.NotTerminal);
  }
  const localRoot = resolve(dirname(fileURLToPath(import.meta.url)), MemorySettings.ParentFolder, MemorySettings.LocalFolder);
  const config = await MemoryConfig.read(join(localRoot, MemorySettings.SettingsFile));
  const accessKey = await HiddenPrompt.ask(Prompt.AccessKey);
  const secret = await HiddenPrompt.ask(Prompt.Secret);
  const password = await HiddenPrompt.ask(Prompt.Password);
  if (command === Command.Send) {
    await ClaudeMemories.checkNewPassword(password, await HiddenPrompt.ask(Prompt.PasswordAgain));
  }
  if (!MemorySettings.AccessKeyPattern.test(accessKey) || !MemorySettings.SecretPattern.test(secret)) {
    throw new Error(Text.CredentialInvalid);
  }
  const memories = new ClaudeMemories({
    transport: createTransport({ account: config.account, accessKey, secret, bucket: config.bucket }),
    config,
    /**
     * @returns {Date}
     */
    now: () => new Date(),
  });
  if (command === Command.Send) {
    const sent = await memories.send(password);
    console.log(Text.Sent(sent.fileCount, megabytes(sent.plainBytes), megabytes(sent.lockedBytes), sent.slotKey));
    if (sent.skippedLinks > 0) {
      console.log(Text.SkippedLinks(sent.skippedLinks));
    }
  } else {
    const got = await memories.get(password, localRoot);
    console.log(Text.Got(got.fileCount, got.machine, got.sentAt.toLocaleString(), MemorySettings.LandingLabel));
  }
} catch (error) {
  process.stderr.write(`${error.message}${MemorySettings.Key.Newline}`);
  process.exitCode = MemorySettings.ExitFailure;
}
