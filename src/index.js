export const toolLinks = Object.freeze([
  {
    "id": "photo-enhancer",
    "name": "Photo Enhancer",
    "url": "https://enhancerfree.com/"
  },
  {
    "id": "image-upscaler",
    "name": "Image Upscaler",
    "url": "https://enhancerfree.com/image-upscaler"
  },
  {
    "id": "unblur-image",
    "name": "Unblur Image",
    "url": "https://enhancerfree.com/unblur-image"
  },
  {
    "id": "unblur-text",
    "name": "Unblur Text",
    "url": "https://enhancerfree.com/unblur-text"
  },
  {
    "id": "photo-restoration",
    "name": "Photo Restoration",
    "url": "https://enhancerfree.com/photo-restoration"
  },
  {
    "id": "photo-colorizer",
    "name": "Photo Colorizer",
    "url": "https://enhancerfree.com/photo-colorizer"
  },
  {
    "id": "sharpen-image",
    "name": "Sharpen Image",
    "url": "https://enhancerfree.com/sharpen-image"
  },
  {
    "id": "denoise-photo",
    "name": "Denoise Photo",
    "url": "https://enhancerfree.com/denoise-photo"
  },
  {
    "id": "remove-image-glare",
    "name": "Remove Image Glare",
    "url": "https://enhancerfree.com/remove-image-glare"
  },
  {
    "id": "background-remover",
    "name": "Background Remover",
    "url": "https://enhancerfree.com/background-remover"
  },
  {
    "id": "developers",
    "name": "Developers & API",
    "url": "https://enhancerfree.com/developers"
  }
].map(Object.freeze));
const endpoints = [
  {
    "id": "account",
    "url": "https://enhancerfree.com/api/v1/account",
    "method": "GET",
    "auth": true
  },
  {
    "id": "credits",
    "url": "https://enhancerfree.com/api/v1/credits",
    "method": "GET",
    "auth": true
  },
  {
    "id": "generativeFillCapabilities",
    "url": "https://enhancerfree.com/api/generative-fill/capabilities",
    "method": "GET",
    "auth": false
  },
  {
    "id": "generativeFillQuote",
    "url": "https://enhancerfree.com/api/generative-fill/quote",
    "method": "POST",
    "auth": false
  },
  {
    "id": "pricingCatalog",
    "url": "https://enhancerfree.com/api/pricing/catalog",
    "method": "GET",
    "auth": false
  },
  {
    "id": "publicConfig",
    "url": "https://enhancerfree.com/api/config/public",
    "method": "GET",
    "auth": false
  },
  {
    "id": "tasks",
    "url": "https://enhancerfree.com/api/v1/tasks",
    "method": "GET",
    "auth": true
  }
];
export const endpointIds = Object.freeze(endpoints.map(({ id }) => id));

export function buildWorkbenchLink(toolId) {
  const tool = toolLinks.find(tool => tool.id === toolId);
  if (!tool) throw new Error('Unknown tool ID');
  return tool.url;
}

export function createClient({ apiKey = process.env.SITE_API_KEY, fetch: fetchImpl = globalThis.fetch } = {}) {
  return {
    async callEndpoint(endpointId, { query, body, signal } = {}) {
      const endpoint = endpoints.find(endpoint => endpoint.id === endpointId);
      if (!endpoint) throw new Error('Unknown endpoint ID');
      const { method, auth } = endpoint;
      const url = new URL(endpoint.url);
      if (query !== undefined) {
        if (!query || typeof query !== 'object' || Array.isArray(query)) throw new Error('Query must be an object');
        for (const [key, value] of Object.entries(query)) {
          if (typeof value !== 'string') throw new Error('Query values must be strings');
          url.searchParams.set(key, value);
        }
      }
      const headers = { accept: 'application/json' };
      if (auth) {
        if (!apiKey) throw new Error('Set SITE_API_KEY before calling this endpoint');
        headers.authorization = 'Bearer ' + apiKey;
      }
      if (body !== undefined) {
        if (method === 'GET' || method === 'HEAD') throw new Error(method + ' does not accept a request body');
        headers['content-type'] = 'application/json';
      }
      const response = await fetchImpl(url, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        signal: signal ?? AbortSignal.timeout(30000), redirect: 'error',
      });
      if (!response.ok) throw new Error('API request failed with HTTP ' + response.status);
      if (method === 'HEAD' || [204, 205].includes(response.status)) return null;
      const contentType = response.headers.get('content-type') ?? '';
      return contentType.includes('/json') || contentType.includes('+json') ? response.json() : response.text();
    },
  };
}
