// OpenAI API Response Types
export interface OpenAIChatCompletionChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: 'assistant' | 'user' | 'system';
      content?: string;
      reasoning_content?: string;
    };
    finish_reason: string | null;
    content_filter_results?: {
      hate?: { filtered: boolean };
      self_harm?: { filtered: boolean };
      sexual?: { filtered: boolean };
      violence?: { filtered: boolean };
      jailbreak?: { filtered: boolean; detected?: boolean };
      profanity?: { filtered: boolean; detected?: boolean };
    };
  }>;
  system_fingerprint?: string;
}

export interface OpenAIChatCompletion {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: 'assistant' | 'user' | 'system';
      content: string | null;
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Gemini API Response Types
export interface GeminiCandidate {
  content: {
    parts: Array<{
      text?: string;
      thought?: boolean;
    }>;
    role: string;
  };
  finishReason?: string;
  index: number;
}

export interface GeminiGenerateContentResponse {
  candidates?: GeminiCandidate[];
  text?: string;
  promptFeedback?: {
    blockReason?: string;
    safetyRatings?: Array<{
      category: string;
      probability: string;
    }>;
  };
}

export interface GeminiStreamChunk {
  candidates?: GeminiCandidate[];
  text?: string;
}

// Anthropic API Response Types
export interface AnthropicMessage {
  id: string;
  type: 'message';
  role: 'assistant';
  content: Array<{
    type: 'text';
    text: string;
  }>;
  model: string;
  stop_reason: string | null;
  stop_sequence: string | null;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

export interface AnthropicStreamEvent {
  type: 'message_start' | 'content_block_start' | 'content_block_delta' | 'content_block_stop' | 'message_delta' | 'message_stop';
  message?: Partial<AnthropicMessage>;
  content_block?: {
    type: 'text';
    text: string;
  };
  delta?: {
    type: 'text_delta';
    text: string;
  };
  index?: number;
}
