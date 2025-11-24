import { GoogleGenAI } from '@google/genai';
import type { ProviderConfig, ChatMessage, ModelParameters, GeminiParameters, MessageContent } from '@/types';
import type { GeminiStreamChunk } from '@/types/api-responses';
import { DEFAULT_MODEL_PARAMS } from '@/types';
import { getGeminiProxyConfig } from './proxy';

export interface GeminiOptions {
  apiKey: string;
  baseUrl?: string;
  modelId?: string;
}

// 创建 Gemini 客户端
export function createGeminiClient(options: GeminiOptions): GoogleGenAI {
  const proxyConfig = getGeminiProxyConfig(options.baseUrl);

  // 构建自定义 headers
  const headers: Record<string, string> = {};
  if (proxyConfig.customTarget) {
    headers['X-Target-URL'] = proxyConfig.customTarget;
  }
  if (options.modelId) {
    headers['X-Model-ID'] = options.modelId;
  }

  return new GoogleGenAI({
    apiKey: options.apiKey,
    httpOptions: {
      baseUrl: proxyConfig.baseURL,
      headers,
    },
  });
}

// 格式化消息内容为 Gemini 格式
function formatContentForGemini(content: MessageContent): Array<
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }
> {
  // 如果是纯文本
  if (typeof content === 'string') {
    return [{ text: content }];
  }

  // 如果是多模态内容
  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  // 添加文本部分
  if (content.text) {
    parts.push({ text: content.text });
  }

  // 添加图片部分（Gemini 使用 inlineData 格式）
  if (content.images && content.images.length > 0) {
    content.images.forEach((image) => {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.base64,
        },
      });
    });
  }

  // 如果没有任何内容，返回空文本
  return parts.length > 0 ? parts : [{ text: '' }];
}

// 将消息转换为 Gemini 格式
function formatMessagesForGemini(messages: ChatMessage[]) {
  return messages
    .filter((m) => m.role !== 'system') // Gemini 不支持 system role，需要单独处理
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: formatContentForGemini(m.content),
    }));
}

// 获取系统提示，可选地添加自定义系统提示词
function getSystemInstruction(
  messages: ChatMessage[],
  customPrompt?: string
): string | undefined {
  const systemMessages = messages.filter((m) => m.role === 'system');
  const systemParts = [
    customPrompt?.trim(),
    ...systemMessages.map((m) => {
      // 从消息内容中提取文本
      if (typeof m.content === 'string') {
        return m.content;
      }
      return m.content.text || '';
    }),
  ].filter(Boolean);

  return systemParts.length > 0 ? systemParts.join('\n\n') : undefined;
}

// 使用 Gemini 生成响应
export async function generateWithGemini(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  // 合并参数：优先使用传入的 params，否则使用默认值
  const finalParams = { ...DEFAULT_MODEL_PARAMS, ...params } as GeminiParameters;

  // 确保 modelId 有效（非空字符串），防止空字符串被当作有效值
  const providerModelId = provider.models?.[0]?.modelId;
  const finalModelId = (modelId?.trim())
    || (providerModelId?.trim())
    || 'gemini-2.0-flash';

  if (!finalModelId) {
    throw new Error('Gemini model ID is invalid. Please check provider configuration.');
  }

  // 创建客户端，传入 modelId 以便通过 HTTP Header 发送给后端网关
  const client = createGeminiClient({
    apiKey: provider.apiKey,
    baseUrl: provider.baseUrl,
    modelId: finalModelId,
  });

  const contents = formatMessagesForGemini(messages);
  const systemInstruction = getSystemInstruction(messages, systemPrompt);

  // 构建配置对象
  const config: Record<string, unknown> = {};

  // 基础参数
  if (finalParams.temperature !== undefined) {
    config.temperature = finalParams.temperature;
  }
  if (finalParams.topP !== undefined) {
    config.topP = finalParams.topP;
  }
  if (finalParams.topK !== undefined) {
    config.topK = finalParams.topK;
  }
  if (finalParams.candidateCount !== undefined) {
    config.candidateCount = finalParams.candidateCount;
  }
  if (finalParams.maxOutputTokens !== undefined) {
    config.maxOutputTokens = finalParams.maxOutputTokens;
  }
  if (finalParams.stopSequences !== undefined && finalParams.stopSequences.length > 0) {
    config.stopSequences = finalParams.stopSequences;
  }

  // Response format
  if (finalParams.responseMimeType !== undefined) {
    config.responseMimeType = finalParams.responseMimeType;
  }
  if (finalParams.responseSchema !== undefined) {
    config.responseSchema = finalParams.responseSchema;
  }

  // Log probabilities
  if (finalParams.responseLogprobs !== undefined) {
    config.responseLogprobs = finalParams.responseLogprobs;
  }
  if (finalParams.logprobs !== undefined) {
    config.logprobs = finalParams.logprobs;
  }

  // Penalties
  if (finalParams.presencePenalty !== undefined) {
    config.presencePenalty = finalParams.presencePenalty;
  }
  if (finalParams.frequencyPenalty !== undefined) {
    config.frequencyPenalty = finalParams.frequencyPenalty;
  }

  // Seed for reproducibility
  if (finalParams.seed !== undefined) {
    config.seed = finalParams.seed;
  }

  // thinkingConfig 支持
  if (finalParams.thinkingConfig) {
    const thinkingConfig: Record<string, unknown> = {};

    if (finalParams.thinkingConfig.includeThoughts !== undefined) {
      thinkingConfig.includeThoughts = finalParams.thinkingConfig.includeThoughts;
    }
    if (finalParams.thinkingConfig.thinkingLevel !== undefined) {
      thinkingConfig.thinkingLevel = finalParams.thinkingConfig.thinkingLevel;
    }
    if (finalParams.thinkingConfig.thinkingBudget !== undefined) {
      thinkingConfig.thinkingBudget = finalParams.thinkingConfig.thinkingBudget;
    }

    if (Object.keys(thinkingConfig).length > 0) {
      config.thinkingConfig = thinkingConfig;
    }
  }

  // Tools
  if (finalParams.tools !== undefined) {
    config.tools = finalParams.tools;
  }
  if (finalParams.toolConfig !== undefined) {
    config.toolConfig = finalParams.toolConfig;
  }

  // Safety and caching
  if (finalParams.safetySettings !== undefined) {
    config.safetySettings = finalParams.safetySettings;
  }
  if (finalParams.cachedContent !== undefined) {
    config.cachedContent = finalParams.cachedContent;
  }

  // Media and audio
  if (finalParams.responseModalities !== undefined) {
    config.responseModalities = finalParams.responseModalities;
  }
  if (finalParams.mediaResolution !== undefined) {
    config.mediaResolution = finalParams.mediaResolution;
  }
  if (finalParams.speechConfig !== undefined) {
    config.speechConfig = finalParams.speechConfig;
  }
  if (finalParams.audioTimestamp !== undefined) {
    config.audioTimestamp = finalParams.audioTimestamp;
  }

  // Other
  if (finalParams.labels !== undefined) {
    config.labels = finalParams.labels;
  }

  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }

  // 使用流式输出
  if (finalParams.stream !== false) {
    const response = await client.models.generateContentStream({
      model: finalModelId,
      contents,
      config,
    });

    let fullContent = '';

    // 监听中断信号
    signal.addEventListener('abort', () => {
      // AbortSignal will cause the for-await loop to throw
    });

    try {
      // 使用 Promise.race 来处理中断
      for await (const chunk of response) {
        // 检查是否已中断
        if (signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        const streamChunk = chunk as unknown as GeminiStreamChunk;

        // 检查是否有 candidates 和 parts
        if (streamChunk.candidates && streamChunk.candidates.length > 0) {
          const parts = streamChunk.candidates[0]?.content?.parts;
          if (parts && Array.isArray(parts)) {
            for (const part of parts) {
              const text = part.text || '';
              if (text) {
                // 检查是否是思考内容
                if (part.thought === true) {
                  // 思考内容，用特殊格式包装
                  onChunk(`<思考>${text}</思考>`);
                } else {
                  // 正常内容
                  fullContent += text;
                  onChunk(text);
                }
              }
            }
          }
        } else {
          // 兼容旧格式
          const text = streamChunk.text || '';
          if (text) {
            fullContent += text;
            onChunk(text);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw err;
      }
      throw err;
    }

    return fullContent;
  }

  // 非流式输出
  const response = await client.models.generateContent({
    model: finalModelId,
    contents,
    config,
  });

  const content = response.text || '';
  onChunk(content);
  return content;
}
