import { MemorySettings } from './MemorySettings.mjs';

export const HiddenPrompt = Object.freeze({
  /**
   * @param {string} label
   * @returns {Promise<string>}
   */
  ask(label) {
    const { Prompt, Key, Event, Encoding, ExitInterrupted } = MemorySettings;
    return new Promise((resolve) => {
      let value = '';
      /**
       * @returns {void}
       */
      const finish = () => {
        process.stdin.off(Event.Data, onData);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write(Key.Newline);
      };
      /**
       * @param {string} chunk
       * @returns {void}
       */
      const onData = (chunk) => {
        for (const character of chunk) {
          if (character === Key.Interrupt) {
            finish();
            process.exit(ExitInterrupted);
          } else if (character === Key.Return || character === Key.Newline || character === Key.EndOfInput) {
            finish();
            resolve(value);
            return;
          } else if (character === Key.Delete || character === Key.Backspace) {
            value = [...value].slice(0, -1).join('');
          } else {
            value += character;
          }
        }
      };
      process.stdout.write(`${label}${Prompt.Suffix}`);
      process.stdin.setEncoding(Encoding.Utf8);
      process.stdin.setRawMode(true);
      process.stdin.on(Event.Data, onData);
      process.stdin.resume();
    });
  },
});
