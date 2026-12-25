export class HeldModelClient {
  static #ReleasedMessage = 'The held model client was released.';

  static #ClaimedMessage = 'A held model client serves one hold; start another held server for a second hold.';

  #claimed = false;

  #signalStarted;

  #openRelease;

  started = new Promise((resolve) => {
    this.#signalStarted = resolve;
  });

  #released = new Promise((resolve) => {
    this.#openRelease = resolve;
  });

  /**
   * @returns {void}
   * @throws {Error}
   */
  claimHold() {
    if (this.#claimed) {
      throw new Error(HeldModelClient.#ClaimedMessage);
    }
    this.#claimed = true;
  }

  /**
   * @returns {Promise<never>}
   * @throws {Error}
   */
  async complete() {
    return await this.#holdUntilReleased();
  }

  /**
   * @returns {Promise<never>}
   * @throws {Error}
   */
  async stream() {
    return await this.#holdUntilReleased();
  }

  /**
   * @returns {Promise<never>}
   * @throws {Error}
   */
  async generateImage() {
    return await this.#holdUntilReleased();
  }

  /**
   * @returns {void}
   */
  release() {
    this.#openRelease();
  }

  /**
   * @returns {Promise<never>}
   * @throws {Error}
   */
  async #holdUntilReleased() {
    this.#signalStarted();
    await this.#released;
    throw new Error(HeldModelClient.#ReleasedMessage);
  }
}
