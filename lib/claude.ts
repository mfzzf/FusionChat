import Anthropic from '@anthropic-ai/sdk';
import type { ProviderConfig, ChatMessage, ModelParameters, ClaudeParameters, MessageContent } from '@/types';
import { DEFAULT_MODEL_PARAMS } from '@/types';
import { getAnthropicProxyConfig, createCustomFetch } from './proxy';

// 格式化消息内容为 Claude 格式
function formatContentForClaude(content: MessageContent): string | Array<
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string } }
> {
  // 如果是纯文本
  if (typeof content === 'string') {
    return content;
  }

  // 如果是多模态内容
  const parts: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; data: string } }
  > = [];

  // 添加文本部分
  if (content.text) {
    parts.push({ type: 'text', text: content.text });
  }

  // 添加图片部分（Claude 使用 image blocks）
  if (content.images && content.images.length > 0) {
    content.images.forEach((image) => {
      parts.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: image.mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
          data: image.base64,
        },
      });
    });
  }

  // 如果没有任何内容，返回空字符串
  if (parts.length === 0) return '';

  // 如果只有一个文本部分，直接返回文本
  if (parts.length === 1 && parts[0].type === 'text') {
    return parts[0].text;
  }

  return parts;
}

export interface ClaudeOptions {
  apiKey: string;
  baseUrl?: string;
}

// 创建 Anthropic 客户端
export function createClaudeClient(options: ClaudeOptions): Anthropic {
  const proxyConfig = getAnthropicProxyConfig(options.baseUrl);

  return new Anthropic({
    apiKey: options.apiKey,
    baseURL: proxyConfig.baseURL,
    dangerouslyAllowBrowser: true,
    // 如果有自定义目标，使用自定义 fetch 注入 header
    ...(proxyConfig.customTarget && {
      fetch: createCustomFetch({ targetUrl: proxyConfig.customTarget }),
    }),
  });
}

// 使用 Messages API 生成响应
export async function generateWithClaude(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  const client = createClaudeClient({
    apiKey: provider.apiKey,
    baseUrl: provider.baseUrl,
  });

  // 分离系统消息和对话消息
  const systemMessages = messages.filter((m) => m.role === 'system');
  const conversationMessages = messages.filter((m) => m.role !== 'system');

  // 合并自定义系统提示词和现有系统消息
  const systemParts = [
    systemPrompt?.trim(),
    ...systemMessages.map((m) => {
      // 从消息内容中提取文本
      if (typeof m.content === 'string') {
        return m.content;
      }
      return m.content.text || '';
    }),
  ].filter(Boolean);

  const system = systemParts.length > 0 ? systemParts.join('\n\n') : undefined;

  const formattedMessages = conversationMessages.map((m) => ({
    role: m.role as 'user' | 'assistant',
    content: formatContentForClaude(m.content),
  }));

  // 合并参数：优先使用传入的 params，否则使用默认值
  const finalParams = { ...DEFAULT_MODEL_PARAMS, ...params } as ClaudeParameters;
  const finalModelId = modelId || provider.models?.[0]?.modelId || 'claude-sonnet-4-20250514';

  // 构建请求参数
  const requestParams: Record<string, unknown> = {
    model: finalModelId,
    messages: formattedMessages,
  };

  // max_tokens 在 Claude API 中是必需的
  requestParams.max_tokens = finalParams.max_tokens ?? 2048;

  if (finalParams.temperature !== undefined) {
    requestParams.temperature = finalParams.temperature;
  }
  if (finalParams.top_p !== undefined) {
    requestParams.top_p = finalParams.top_p;
  }
  if (finalParams.top_k !== undefined) {
    requestParams.top_k = finalParams.top_k;
  }
  if (finalParams.stop_sequences !== undefined && finalParams.stop_sequences.length > 0) {
    requestParams.stop_sequences = finalParams.stop_sequences;
  }
  if (system) {
    requestParams.system = system;
  }

  // 使用流式输出
  if (finalParams.stream !== false) {
    const stream = client.messages.stream(
      requestParams as unknown as Parameters<typeof client.messages.stream>[0],
      { signal }
    );

    let fullContent = '';

    stream.on('text', (text) => {
      fullContent += text;
      onChunk(text);
    });

    // 等待流结束
    await stream.finalMessage();

    return fullContent;
  }

  // 非流式输出
  const message = await client.messages.create(
    requestParams as unknown as Parameters<typeof client.messages.create>[0],
    { signal }
  ) as Anthropic.Message;

  // 提取文本内容
  let content = '';
  for (const block of message.content) {
    if (block.type === 'text') {
      content += block.text;
    }
  }

  onChunk(content);
  return content;
}
