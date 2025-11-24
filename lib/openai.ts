import OpenAI from 'openai';
import type { ProviderConfig, ChatMessage, ModelParameters, OpenAIParameters, MessageContent } from '@/types';
import { DEFAULT_MODEL_PARAMS } from '@/types';
import { getOpenAIProxyConfig, createCustomFetch } from './proxy';
import { buildOpenAIRequestParams, buildOpenAIResponsesParams } from './requestBuilder';

// 格式化消息内容为 OpenAI Chat Completions 格式（支持多模态）
function formatMessageContent(
  content: MessageContent
): string | Array<OpenAI.Chat.Completions.ChatCompletionContentPart> {
  // 如果是纯文本
  if (typeof content === 'string') {
    return content;
  }

  // 如果是多模态内容
  const parts: Array<OpenAI.Chat.Completions.ChatCompletionContentPart> = [];

  // 添加文本部分
  if (content.text) {
    parts.push({ type: 'text', text: content.text });
  }

  // 添加图片部分
  if (content.images && content.images.length > 0) {
    content.images.forEach((image) => {
      parts.push({
        type: 'image_url',
        image_url: {
          url: `data:${image.mimeType};base64,${image.base64}`,
        },
      });
    });
  }

  // 如果没有任何内容，返回空字符串
  if (parts.length === 0) return '';

  // 如果只有一个文本部分，直接返回文本
  if (parts.length === 1 && parts[0].type === 'text') {
    return parts[0].text || '';
  }

  return parts;
}

// 格式化消息内容为 OpenAI Responses API 格式（支持多模态）
function formatMessageContentForResponses(content: MessageContent): string | Array<
  | { type: 'input_text'; text: string }
  | { type: 'input_image'; detail: 'low' | 'high' | 'auto'; image_url?: string | null; file_id?: string | null }
> {
  if (typeof content === 'string') {
    return content;
  }

  // 如果是多模态内容
  const parts: Array<
    | { type: 'input_text'; text: string }
    | { type: 'input_image'; detail: 'low' | 'high' | 'auto'; image_url?: string | null; file_id?: string | null }
  > = [];

  // 添加文本部分
  if (content.text) {
    parts.push({ type: 'input_text', text: content.text });
  }

  // 添加图片部分（Responses API 使用 input_image 格式）
  if (content.images && content.images.length > 0) {
    content.images.forEach((image) => {
      parts.push({
        type: 'input_image',
        detail: 'auto',
        image_url: `data:${image.mimeType};base64,${image.base64}`,
      });
    });
  }

  // 如果没有任何内容，返回空字符串
  if (parts.length === 0) return '';

  // 如果只有一个文本部分，直接返回文本
  if (parts.length === 1 && parts[0].type === 'input_text') {
    return parts[0].text;
  }

  return parts;
}

export interface OpenAIOptions {
  apiKey: string;
  baseUrl?: string;
}

// 创建 OpenAI 客户端
export function createOpenAIClient(options: OpenAIOptions): OpenAI {
  const proxyConfig = getOpenAIProxyConfig(options.baseUrl);

  return new OpenAI({
    apiKey: options.apiKey,
    baseURL: proxyConfig.baseURL,
    dangerouslyAllowBrowser: true,
    // 如果有自定义目标，使用自定义 fetch 注入 header
    ...(proxyConfig.customTarget && {
      fetch: createCustomFetch({ targetUrl: proxyConfig.customTarget }),
    }),
  });
}

// 使用 Chat Completions API 生成响应
export async function generateWithChatCompletions(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  const client = createOpenAIClient({
    apiKey: provider.apiKey,
    baseUrl: provider.baseUrl,
  });

  const formattedMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = messages.map((m) => {
    const role = m.role as 'user' | 'assistant' | 'system';
    const content = formatMessageContent(m.content);
    
    if (role === 'system') {
      return { role: 'system', content: typeof content === 'string' ? content : '' };
    } else if (role === 'assistant') {
      return { role: 'assistant', content: typeof content === 'string' ? content : '' };
    } else {
      return { role: 'user', content };
    }
  });

  // 如果有系统提示词，添加到消息开头
  if (systemPrompt && systemPrompt.trim()) {
    formattedMessages.unshift({
      role: 'system',
      content: systemPrompt.trim(),
    });
  }

  // 合并参数：优先使用传入的 params，否则使用默认值
  const finalParams = { ...DEFAULT_MODEL_PARAMS, ...params } as OpenAIParameters;
  const finalModelId = modelId || provider.models?.[0]?.modelId || 'gpt-4o';

  // Transform response_format from string to object if needed
  const transformedResponseFormat = finalParams.response_format !== undefined
    ? (typeof finalParams.response_format === 'string'
        ? { type: finalParams.response_format as 'text' | 'json_object' }
        : finalParams.response_format)
    : undefined;

  // 使用流式输出
  if (finalParams.stream !== false) {
    const requestBody: OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming = {
      model: finalModelId,
      messages: formattedMessages,
      stream: true,
      ...buildOpenAIRequestParams(finalParams, transformedResponseFormat),
    };

    const stream = await client.chat.completions.create(requestBody, { signal }) as AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;

    let fullContent = '';
    let isInReasoningMode = false;

    for await (const chunk of stream) {
      const choice = chunk.choices[0];
      if (!choice?.delta) continue;

      // Handle reasoning_content (thinking)
      const reasoningContent = (choice.delta as { reasoning_content?: string }).reasoning_content;
      if (reasoningContent) {
        // Start thinking block if not already started
        if (!isInReasoningMode) {
          onChunk('<思考>');
          isInReasoningMode = true;
        }
        onChunk(reasoningContent);
      }

      // Handle regular content
      const delta = choice.delta.content || '';
      if (delta) {
        // Close thinking block if we were in reasoning mode
        if (isInReasoningMode) {
          onChunk('</思考>');
          isInReasoningMode = false;
        }
        fullContent += delta;
        onChunk(delta);
      }
    }

    // Close thinking block if stream ends while in reasoning mode
    if (isInReasoningMode) {
      onChunk('</思考>');
    }

    return fullContent;
  }

  // 非流式输出
  const requestBody: OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming = {
    model: finalModelId,
    messages: formattedMessages,
    stream: false,
    ...buildOpenAIRequestParams(finalParams, transformedResponseFormat),
  };

  const completion = await client.chat.completions.create(requestBody, { signal });

  const content = completion.choices[0]?.message?.content || '';
  onChunk(content);
  return content;
}

// Responses API Input Message Type
interface ResponsesApiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | Array<
    | { type: 'input_text'; text: string }
    | { type: 'input_image'; detail: 'low' | 'high' | 'auto'; image_url?: string | null; file_id?: string | null }
  >;
}

// Responses API Request Body Type
interface ResponsesApiRequestBody {
  model: string;
  input: ResponsesApiMessage[];
  stream?: boolean;
  [key: string]: unknown; // Allow additional parameters
}

// 使用 Responses API 生成响应
export async function generateWithResponsesAPI(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  const client = createOpenAIClient({
    apiKey: provider.apiKey,
    baseUrl: provider.baseUrl,
  });

  // 将消息格式化为 Responses API 的格式
  const input: ResponsesApiMessage[] = messages.map((m) => {
    const role = m.role as 'user' | 'assistant' | 'system';
    const content = formatMessageContentForResponses(m.content);
    return { role, content };
  });

  // 如果有系统提示词，添加到输入开头
  if (systemPrompt && systemPrompt.trim()) {
    input.unshift({
      role: 'system',
      content: systemPrompt.trim(),
    });
  }

  // 合并参数：优先使用传入的 params，否则使用默认值
  const finalParams = { ...DEFAULT_MODEL_PARAMS, ...params } as OpenAIParameters;
  const finalModelId = modelId || provider.models?.[0]?.modelId || 'gpt-4o';

  // 使用流式输出
  if (finalParams.stream !== false) {
    const requestBody: ResponsesApiRequestBody = {
      model: finalModelId,
      input,
      stream: true,
      ...buildOpenAIResponsesParams(finalParams),
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = await (client as any).responses.create(requestBody, { signal }) as unknown as AsyncIterable<any>;

    let fullContent = '';

    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') {
        const delta = (event as { delta?: string }).delta || '';
        if (delta) {
          fullContent += delta;
          onChunk(delta);
        }
      }
    }

    return fullContent;
  }

  // 非流式输出
  const requestBody: ResponsesApiRequestBody = {
    model: finalModelId,
    input,
    ...buildOpenAIResponsesParams(finalParams),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (client as any).responses.create(requestBody, { signal });

  const content = response.output_text || '';
  onChunk(content);
  return content;
}

// 获取模型列表
export async function fetchOpenAIModels(provider: ProviderConfig): Promise<string[]> {
  const client = createOpenAIClient({
    apiKey: provider.apiKey,
    baseUrl: provider.baseUrl,
  });

  try {
    const list = await client.models.list();
    return list.data.map((m) => m.id);
  } catch (error) {
    console.error('Failed to fetch models:', error);
    throw error;
  }
}
