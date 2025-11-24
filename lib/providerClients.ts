import type { ProviderConfig, ChatMessage, ModelParameters } from '@/types';
import { generateWithChatCompletions, generateWithResponsesAPI } from './openai';
import { generateWithClaude } from './claude';
import { generateWithGemini } from './gemini';

// 统一的聊天上下文定义
export interface ChatCompletionContext {
  messages: ChatMessage[];
  systemPrompt?: string;
}

// 根据供应商类型，调用不同 SDK 生成回复
export async function generateResponseForProvider(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  switch (provider.type) {
    case 'openai':
      return generateWithChatCompletions(provider, messages, onChunk, signal, modelId, params, systemPrompt);

    case 'openai-responses':
      return generateWithResponsesAPI(provider, messages, onChunk, signal, modelId, params, systemPrompt);

    case 'claude':
      return generateWithClaude(provider, messages, onChunk, signal, modelId, params, systemPrompt);

    case 'gemini':
      return generateWithGemini(provider, messages, onChunk, signal, modelId, params, systemPrompt);

    default:
      throw new Error(`不支持的供应商类型: ${provider.type}`);
  }
}

// 模拟响应（用于测试或无 API Key 时）
export async function generateMockResponse(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal
): Promise<string> {
  const lastUserMessage = messages.findLast((m) => m.role === 'user');
  const input = lastUserMessage?.content ?? '';

  const responses = [
    `这是一个关于「${input}」的回答。作为 ${provider.name}，我会从多个维度来分析这个问题。`,
    `有趣的问题！围绕「${input}」，我们可以这样思考：\n\n1. 首先明确目标\n2. 分解关键步骤\n3. 逐步实现`,
    `关于「${input}」，让我为你详细解答：\n\n这是一个很好的问题，涉及到多个方面...`,
    `我来帮你处理「${input}」这个问题。\n\n根据我的理解，这个问题的核心在于...`,
  ];

  const response = responses[Math.floor(Math.random() * responses.length)];
  const fullResponse = `${response}\n\n---\n*此回复由 ${provider.name} (${provider.type}) 模拟生成*`;

  // 模拟流式输出
  const chars = fullResponse.split('');
  let result = '';

  for (const char of chars) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    await new Promise((resolve) => setTimeout(resolve, 15));
    result += char;
    onChunk(char);
  }

  return result;
}

// 智能选择：有 API Key 用真实 SDK，否则用模拟
export async function generateResponse(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal: AbortSignal,
  modelId?: string,
  params?: ModelParameters,
  systemPrompt?: string
): Promise<string> {
  // 如果没有 API Key，使用模拟响应
  if (!provider.apiKey || provider.apiKey.trim() === '') {
    console.warn(`供应商 ${provider.name} 未配置 API Key，使用模拟响应`);
    return generateMockResponse(provider, messages, onChunk, signal);
  }

  try {
    return await generateResponseForProvider(provider, messages, onChunk, signal, modelId, params, systemPrompt);
  } catch (error) {
    // 如果是用户取消，直接抛出
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }

    // 其他错误，尝试提供有用的错误信息
    const message = error instanceof Error ? error.message : '未知错误';
    throw new Error(`调用 ${provider.name} 失败: ${message}`);
  }
}
