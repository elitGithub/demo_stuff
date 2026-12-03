import fs from 'node:fs';
import path from 'node:path';

export class ReplyLog {
  static #RecordStart = '=== ';
  static #FieldSeparator = ' | ';
  static #StageLabel = 'stage=';
  static #CampaignLabel = 'campaign=';
  static #ModelLabel = 'model=';
  static #StatusLabel = 'status=';
  static #FinishLabel = 'finish=';
  static #TokensLabel = 'tokens=';
  static #NoneValue = 'none';
  static #TokensSeparator = '/';
  static #ErrorLabel = 'error: ';
  static #PartialLabel = 'partial text:';
  static #RequestMarkerStart = '--- request: ';
  static #MarkerEnd = ' ---';
  static #ReplyMarker = '--- reply ---';

  #filePath;

  /**
   * @param {string} filePath
   * @throws {TypeError}
   */
  constructor(filePath) {
    if (typeof filePath !== 'string' || filePath.trim().length === 0) {
      throw new TypeError('ReplyLog filePath must be a non-empty string.');
    }
    this.#filePath = filePath;
  }

  /**
   * @param {{stage: string, campaignId: string | null, model: string, status: string, finishReason: string | null, usage: {promptTokens: number, completionTokens: number} | null, text: string, errorMessage?: string | null, requestMessages?: readonly {role: string, content: string}[] | null}} record
   * @returns {void}
   * @throws {Error}
   */
  append({ stage, campaignId, model, status, finishReason, usage, text, errorMessage = null, requestMessages = null }) {
    const tokens = usage === null
      ? ReplyLog.#NoneValue
      : `${usage.promptTokens}${ReplyLog.#TokensSeparator}${usage.completionTokens}`;
    const header = [
      `${ReplyLog.#RecordStart}${new Date().toISOString()}`,
      `${ReplyLog.#StageLabel}${stage}`,
      `${ReplyLog.#CampaignLabel}${campaignId ?? ReplyLog.#NoneValue}`,
      `${ReplyLog.#ModelLabel}${model}`,
      `${ReplyLog.#StatusLabel}${status}`,
      `${ReplyLog.#FinishLabel}${finishReason ?? ReplyLog.#NoneValue}`,
      `${ReplyLog.#TokensLabel}${tokens}`,
    ].join(ReplyLog.#FieldSeparator);
    const replyBody = errorMessage === null
      ? text
      : `${ReplyLog.#ErrorLabel}${errorMessage}\n${ReplyLog.#PartialLabel}\n${text}`;
    let body = replyBody;
    if (requestMessages !== null) {
      const requestBlocks = requestMessages.map((message) => {
        return `${ReplyLog.#RequestMarkerStart}${message.role}${ReplyLog.#MarkerEnd}\n${message.content}\n`;
      });
      body = `${requestBlocks.join('')}${ReplyLog.#ReplyMarker}\n${replyBody}`;
    }
    fs.mkdirSync(path.dirname(this.#filePath), { recursive: true });
    fs.appendFileSync(this.#filePath, `${header}\n${body}\n\n`, 'utf8');
  }
}
