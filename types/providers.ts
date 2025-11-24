export type ProviderType = 'openai' | 'openai-responses' | 'claude' | 'gemini';

// OpenAI 协议参数
export interface OpenAIParameters {
  // Basic parameters
  temperature?: number;
  top_p?: number;
  max_tokens?: number;
  max_completion_tokens?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stop?: string[];
  seed?: number;
  n?: number;
  stream?: boolean;
  // Response format
  response_format?: { type: 'text' | 'json_object' | 'json_schema'; json_schema?: unknown };
  // Log probabilities
  logprobs?: boolean;
  top_logprobs?: number;
  logit_bias?: Record<string, number>;
  // User identification
  user?: string;
  // Tools and function calling
  tools?: unknown[];
  tool_choice?: unknown;
  parallel_tool_calls?: boolean;
  // Deprecated function calling (still supported)
  function_call?: 'none' | 'auto' | { name: string };
  functions?: Array<{ name: string; description?: string; parameters?: unknown }>;
  // Advanced parameters
  reasoning_effort?: 'low' | 'medium' | 'high';
  modalities?: Array<'text' | 'audio'>;
  audio?: unknown;
  prediction?: unknown;
  service_tier?: 'auto' | 'default' | 'flex';
  stream_options?: { include_usage?: boolean };
  store?: boolean;
  metadata?: Record<string, string>;
  // Web search options (Chat Completions API)
  web_search_options?: {
    search_context_size?: 'low' | 'medium' | 'high';
    user_location?: {
      type: 'approximate';
      city?: string;
      country?: string;
      region?: string;
      timezone?: string;
    } | null;
  };
  // Responses API specific parameters
  background?: boolean | null;
  include?: Array<string> | null;
  truncation?: 'auto' | 'disabled' | null;
  instructions?: string | null;
  max_output_tokens?: number | null;
  previous_response_id?: string | null;
  text?: {
    format?: { type: 'text' | 'json_object' | 'json_schema'; name?: string; schema?: unknown; description?: string; strict?: boolean | null };
  };
}

// Gemini 协议参数
export interface GeminiThinkingConfig {
  includeThoughts?: boolean;
  thinkingLevel?: 'LOW' | 'HIGH'; // For Gemini 3+ models (SDK v1.30.0+)
  thinkingBudget?: number; // For Gemini 2.5 series (-1 for dynamic, 0 for disabled)
}

export interface GeminiParameters {
  // Basic parameters
  temperature?: number;
  topP?: number;
  topK?: number;
  candidateCount?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
  // Response format
  responseMimeType?: string;
  responseSchema?: Record<string, unknown>;
  // Log probabilities
  responseLogprobs?: boolean;
  logprobs?: number;
  // Penalties
  presencePenalty?: number;
  frequencyPenalty?: number;
  // Seed for reproducibility
  seed?: number;
  // Thinking configuration
  thinkingConfig?: GeminiThinkingConfig;
  // Tools
  tools?: unknown[];
  toolConfig?: unknown;
  // Safety and caching
  safetySettings?: unknown[];
  cachedContent?: string;
  // Media and audio
  responseModalities?: string[];
  mediaResolution?: string;
  speechConfig?: unknown;
  audioTimestamp?: boolean;
  // Other
  labels?: Record<string, string>;
  stream?: boolean;
}

// Claude 协议参数
export interface ClaudeParameters {
  temperature?: number;
  top_p?: number;
  top_k?: number;
  max_tokens?: number;
  stop_sequences?: string[];
  stream?: boolean;
}

// 统一的参数类型（用于存储）
export type ModelParameters = OpenAIParameters | GeminiParameters | ClaudeParameters;

// 默认模型参数 - 不包含任何参数默认值
export const DEFAULT_MODEL_PARAMS: ModelParameters = {
  stream: true,
};

// 模型配置 - 一个供应商可以有多个模型
export interface ModelConfig {
  id: string;
  name: string;
  modelId: string; // 实际的模型 ID，如 gpt-4o、claude-3-5-sonnet
  isDefault?: boolean;
}

export interface ProviderConfig {
  id: string;
  name: string;
  type: ProviderType;
  apiKey: string;
  // 某些场景会通过代理或自建网关访问，这里预留
  baseUrl?: string;
  // 该供应商下的模型列表
  models: ModelConfig[];
  // 是否为默认供应商
  isDefault?: boolean;
  // 备注说明，方便区分不同 key / 环境
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// 图片附件类型
export interface ImageAttachment {
  id: string;
  mimeType: string;
  base64: string;
  fileName?: string;
  size?: number;
}

// 消息内容类型
export type MessageContent =
  | string
  | { text?: string; images?: ImageAttachment[] };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: MessageContent;
  providerId?: string;
  modelId?: string;
  modelName?: string;
  createdAt: string;
  // 思考时间追踪
  thinkingStartedAt?: number; // 思考开始的时间戳（毫秒）
  thinkingEndedAt?: number;   // 思考结束的时间戳（毫秒）
}

export interface ChatSession {
  id: string;
  title: string;
  providerId?: string;
  modelId?: string;
  // 会话级别的模型参数
  params: ModelParameters;
  createdAt: string;
  updatedAt: string;
}

// 系统提示词预设
export interface SystemPromptPreset {
  id: string;
  name: string;
  content: string;
  description?: string;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

