import { ModelCatalog } from '../../src/openrouter/ModelCatalog.mjs';

const FakeCatalogSettings = Object.freeze({
  ListUrl: 'http://fake-openrouter.example/models',
  ImagesListUrl: 'http://fake-openrouter.example/images/models',
  Slash: '/',
  EndpointsSuffix: '/endpoints',
  DefaultCacheTtlMs: 14_400_000,
  DefaultTimeoutMs: 10_000,
  StatusOk: 200,
  Zero: 0,
  One: 1,
  ContextLength: 32768,
  PromptPrice: '0.0000003',
  CompletionPrice: '0.0000005',
  SupportedParamTemperature: 'temperature',
  ProviderName: 'fake-provider',
  ProviderSlug: 'fake',
  NamePrefix: 'Name of ',
  FunctionType: 'function',
  UnexpectedUrlPrefix: 'Fake catalog received an unexpected URL: ',
  EmptyArray: Object.freeze([]),
});

/**
 * @param {{modelIds?: string[], imageModels?: object[], answerProvider?: ((modelId: string, init: object) => Promise<Response | undefined> | Response | undefined) | null, answerList?: ((init: object) => Promise<Response | undefined> | Response | undefined) | null, answerImageList?: ((init: object) => Promise<Response | undefined> | Response | undefined) | null, answerImageProvider?: ((modelId: string, init: object) => Promise<Response | undefined> | Response | undefined) | null, configuredIds?: string[] | (() => string[]), cachePath?: string | null, nowProvider?: () => number, cacheTtlMs?: number, timeoutMs?: number}} [options]
 * @returns {{catalog: ModelCatalog, listRequests: number, imageListRequests: number, providerRequests: string[], imageProviderRequests: string[]}}
 * @throws {TypeError | RangeError | Error}
 */
export function createFakeModelCatalog({
  modelIds = [],
  imageModels = [],
  answerProvider = null,
  answerList = null,
  answerImageList = null,
  answerImageProvider = null,
  configuredIds = [],
  cachePath = null,
  nowProvider = Date.now,
  cacheTtlMs = FakeCatalogSettings.DefaultCacheTtlMs,
  timeoutMs = FakeCatalogSettings.DefaultTimeoutMs,
} = {}) {
  const settings = FakeCatalogSettings;
  const listUrl = settings.ListUrl;
  const imagesListUrl = settings.ImagesListUrl;
  const endpointsPrefix = `${listUrl}${settings.Slash}`;
  const imageEndpointsPrefix = `${imagesListUrl}${settings.Slash}`;
  const endpointsSuffix = settings.EndpointsSuffix;
  const record = {
    catalog: null,
    listRequests: settings.Zero,
    imageListRequests: settings.Zero,
    providerRequests: [],
    imageProviderRequests: [],
  };

  /**
   * @returns {string[]}
   * @throws {Error}
   */
  const configuredIdsProvider = () => (typeof configuredIds === settings.FunctionType ? configuredIds() : configuredIds);

  record.catalog = new ModelCatalog({
    cachePath,
    nowProvider,
    cacheTtlMs,
    timeoutMs,
    apiUrl: listUrl,
    imagesApiUrl: imagesListUrl,
    /**
     * @param {string} modelId
     * @returns {string}
     */
    endpointsUrlFor: (modelId) => `${endpointsPrefix}${modelId}${endpointsSuffix}`,
    /**
     * @param {string} modelId
     * @returns {string}
     */
    imageEndpointsUrlFor: (modelId) => `${imageEndpointsPrefix}${modelId}${endpointsSuffix}`,
    configuredIdsProvider,
    /**
     * @param {string} url
     * @param {{signal: AbortSignal}} init
     * @returns {Promise<Response | object>}
     * @throws {Error}
     */
    fetchImpl: async (url, init) => {
      if (url === listUrl) {
        record.listRequests += settings.One;
        const customList = answerList === null ? undefined : await answerList(init);
        if (customList !== undefined) {
          return customList;
        }
        return new Response(
          JSON.stringify({
            data: modelIds.map((modelId) => ({
              id: modelId,
              name: `${settings.NamePrefix}${modelId}`,
              context_length: settings.ContextLength,
              pricing: { prompt: settings.PromptPrice, completion: settings.CompletionPrice },
              top_provider: { is_moderated: false },
              supported_parameters: [settings.SupportedParamTemperature],
            })),
          }),
          { status: settings.StatusOk },
        );
      }
      if (url === imagesListUrl) {
        record.imageListRequests += settings.One;
        const customImageList = answerImageList === null ? undefined : await answerImageList(init);
        if (customImageList !== undefined) {
          return customImageList;
        }
        return new Response(
          JSON.stringify({ data: imageModels }),
          { status: settings.StatusOk },
        );
      }
      if (url.startsWith(endpointsPrefix) && url.endsWith(endpointsSuffix)) {
        const modelId = url.slice(endpointsPrefix.length, -endpointsSuffix.length);
        record.providerRequests.push(modelId);
        const customAnswer = answerProvider === null ? undefined : await answerProvider(modelId, init);
        if (customAnswer !== undefined) {
          return customAnswer;
        }
        return new Response(
          JSON.stringify({ data: { endpoints: [{ name: settings.ProviderName }] } }),
          { status: settings.StatusOk },
        );
      }
      if (url.startsWith(imageEndpointsPrefix) && url.endsWith(endpointsSuffix)) {
        const modelId = url.slice(imageEndpointsPrefix.length, -endpointsSuffix.length);
        record.imageProviderRequests.push(modelId);
        const customImageAnswer = answerImageProvider === null ? undefined : await answerImageProvider(modelId, init);
        if (customImageAnswer !== undefined) {
          return customImageAnswer;
        }
        return new Response(
          JSON.stringify({
            id: modelId,
            endpoints: [{
              provider_slug: settings.ProviderSlug,
              provider_tag: settings.ProviderSlug,
              allowed_passthrough_parameters: settings.EmptyArray,
            }],
          }),
          { status: settings.StatusOk },
        );
      }
      throw new Error(`${settings.UnexpectedUrlPrefix}${String(url)}`);
    },
  });
  return record;
}
