/**
 * 代理工具函数
 * 用于解决浏览器端调用 AI API 的 CORS 问题
 */

// 获取当前 origin
function getOrigin(): string {
  if (typeof window !== 'undefined' && window.location) {
    return window.location.origin;
  }
  return 'http://localhost:3000';
}

// 代理路径常量（相对路径）
const PROXY_PATHS = {
  openai: '/api/openai',
  anthropic: '/api/anthropic',
  gemini: '/api/gemini',
  custom: '/api/custom',
} as const;

// 获取完整的代理 URL
export function getProxyPath(key: keyof typeof PROXY_PATHS): string {
  return `${getOrigin()}${PROXY_PATHS[key]}`;
}

// 自定义 header 名称
export const CUSTOM_TARGET_HEADER = 'X-Target-URL';
export const MODEL_ID_HEADER = 'X-Model-ID';

/**
 * 代理配置返回类型
 */
export interface ProxyConfig {
  baseURL: string;
  customTarget?: string;
}

/**
 * 获取 OpenAI 代理配置
 * @param customBaseUrl - 用户自定义的 baseUrl（可选）
 */
export function getOpenAIProxyConfig(customBaseUrl?: string): ProxyConfig {
  if (customBaseUrl) {
    return {
      baseURL: getProxyPath('custom'),
      customTarget: customBaseUrl,
    };
  }
  return {
    baseURL: `${getProxyPath('openai')}/v1`,
  };
}

/**
 * 获取 Anthropic 代理配置
 * @param customBaseUrl - 用户自定义的 baseUrl（可选）
 */
export function getAnthropicProxyConfig(customBaseUrl?: string): ProxyConfig {
  if (customBaseUrl) {
    return {
      baseURL: getProxyPath('custom'),
      customTarget: customBaseUrl,
    };
  }
  return {
    baseURL: getProxyPath('anthropic'),
  };
}

// Gemini 官方 API 地址
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com';

/**
 * 获取 Gemini 代理配置
 * @param customBaseUrl - 用户自定义的 baseUrl（可选）
 */
export function getGeminiProxyConfig(customBaseUrl?: string): ProxyConfig {
  // Gemini 统一走 /api/custom 代理，避免后端添加 /v1 前缀导致路径错误
  let targetUrl = customBaseUrl || GEMINI_API_BASE_URL;
  
  // 自动去除末尾的 /v1 或 /v1/，避免路径重复
  targetUrl = targetUrl.replace(/\/v1\/?$/, '');
  
  return {
    baseURL: getProxyPath('custom'),
    customTarget: targetUrl,
  };
}

/**
 * 创建带有自定义 header 的 fetch 函数
 * @param options.targetUrl - 自定义目标 URL（可选）
 * @param options.modelId - 模型 ID（可选）
 */
export function createCustomFetch(options: {
  targetUrl?: string;
  modelId?: string;
}): typeof fetch {
  return (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (options.targetUrl) {
      headers.set(CUSTOM_TARGET_HEADER, options.targetUrl);
    }
    if (options.modelId) {
      headers.set(MODEL_ID_HEADER, options.modelId);
    }
    return fetch(input, {
      ...init,
      headers,
    });
  };
}
