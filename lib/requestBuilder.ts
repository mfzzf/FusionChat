// 通用请求参数构建器
// 用于减少代码重复，统一参数处理逻辑

import type { OpenAIParameters } from '@/types';

/**
 * 构建 OpenAI 请求参数
 * 避免流式和非流式请求中的重复代码
 */
export function buildOpenAIRequestParams(
  finalParams: OpenAIParameters,
  transformedResponseFormat?: { type: 'text' | 'json_object' } | Record<string, unknown>
): Record<string, unknown> {
  const requestBody: Record<string, unknown> = {};

  // Basic parameters
  if (finalParams.temperature !== undefined) requestBody.temperature = finalParams.temperature;
  if (finalParams.max_tokens !== undefined) requestBody.max_tokens = finalParams.max_tokens;
  if (finalParams.max_completion_tokens !== undefined) requestBody.max_completion_tokens = finalParams.max_completion_tokens;
  if (finalParams.top_p !== undefined) requestBody.top_p = finalParams.top_p;
  if (finalParams.frequency_penalty !== undefined) requestBody.frequency_penalty = finalParams.frequency_penalty;
  if (finalParams.presence_penalty !== undefined) requestBody.presence_penalty = finalParams.presence_penalty;
  if (finalParams.stop !== undefined && finalParams.stop.length > 0) requestBody.stop = finalParams.stop;
  if (finalParams.seed !== undefined) requestBody.seed = finalParams.seed;
  if (finalParams.n !== undefined) requestBody.n = finalParams.n;

  // Response format
  if (transformedResponseFormat !== undefined) requestBody.response_format = transformedResponseFormat;

  // Log probabilities
  if (finalParams.logprobs !== undefined) requestBody.logprobs = finalParams.logprobs;
  if (finalParams.top_logprobs !== undefined) requestBody.top_logprobs = finalParams.top_logprobs;
  if (finalParams.logit_bias !== undefined) requestBody.logit_bias = finalParams.logit_bias;

  // User identification
  if (finalParams.user !== undefined) requestBody.user = finalParams.user;

  // Tools and function calling
  if (finalParams.tools !== undefined) requestBody.tools = finalParams.tools;
  if (finalParams.tool_choice !== undefined) requestBody.tool_choice = finalParams.tool_choice;
  if (finalParams.parallel_tool_calls !== undefined) requestBody.parallel_tool_calls = finalParams.parallel_tool_calls;

  // Deprecated function calling (still supported)
  if (finalParams.function_call !== undefined) requestBody.function_call = finalParams.function_call;
  if (finalParams.functions !== undefined) requestBody.functions = finalParams.functions;

  // Advanced parameters
  if (finalParams.reasoning_effort !== undefined) requestBody.reasoning_effort = finalParams.reasoning_effort;
  if (finalParams.modalities !== undefined) requestBody.modalities = finalParams.modalities;
  if (finalParams.audio !== undefined) requestBody.audio = finalParams.audio;
  if (finalParams.prediction !== undefined) requestBody.prediction = finalParams.prediction;
  if (finalParams.service_tier !== undefined) requestBody.service_tier = finalParams.service_tier;
  if (finalParams.stream_options !== undefined) requestBody.stream_options = finalParams.stream_options;
  if (finalParams.store !== undefined) requestBody.store = finalParams.store;
  if (finalParams.metadata !== undefined) requestBody.metadata = finalParams.metadata;

  // Web search options
  if (finalParams.web_search_options !== undefined) requestBody.web_search_options = finalParams.web_search_options;

  return requestBody;
}

/**
 * 构建 OpenAI Responses API 请求参数
 */
export function buildOpenAIResponsesParams(
  finalParams: OpenAIParameters
): Record<string, unknown> {
  const requestBody: Record<string, unknown> = {};

  // Basic parameters
  if (finalParams.temperature !== undefined) requestBody.temperature = finalParams.temperature;
  if (finalParams.max_tokens !== undefined) requestBody.max_output_tokens = finalParams.max_tokens;
  if (finalParams.max_output_tokens !== undefined) requestBody.max_output_tokens = finalParams.max_output_tokens;
  if (finalParams.top_p !== undefined) requestBody.top_p = finalParams.top_p;
  if (finalParams.frequency_penalty !== undefined) requestBody.frequency_penalty = finalParams.frequency_penalty;
  if (finalParams.presence_penalty !== undefined) requestBody.presence_penalty = finalParams.presence_penalty;
  if (finalParams.stop !== undefined && finalParams.stop.length > 0) requestBody.stop = finalParams.stop;
  if (finalParams.seed !== undefined) requestBody.seed = finalParams.seed;

  // User identification
  if (finalParams.user !== undefined) requestBody.user = finalParams.user;

  // Tools and function calling
  if (finalParams.tools !== undefined) requestBody.tools = finalParams.tools;
  if (finalParams.tool_choice !== undefined) requestBody.tool_choice = finalParams.tool_choice;
  if (finalParams.parallel_tool_calls !== undefined) requestBody.parallel_tool_calls = finalParams.parallel_tool_calls;

  // Advanced parameters
  if (finalParams.service_tier !== undefined) requestBody.service_tier = finalParams.service_tier;
  if (finalParams.store !== undefined) requestBody.store = finalParams.store;
  if (finalParams.metadata !== undefined) requestBody.metadata = finalParams.metadata;

  // Responses API specific parameters
  if (finalParams.background !== undefined) requestBody.background = finalParams.background;
  if (finalParams.include !== undefined) requestBody.include = finalParams.include;
  if (finalParams.truncation !== undefined) requestBody.truncation = finalParams.truncation;
  if (finalParams.instructions !== undefined) requestBody.instructions = finalParams.instructions;
  if (finalParams.previous_response_id !== undefined) requestBody.previous_response_id = finalParams.previous_response_id;
  if (finalParams.text !== undefined) requestBody.text = finalParams.text;

  // Reasoning configuration
  if (finalParams.reasoning_effort !== undefined) {
    requestBody.reasoning = { effort: finalParams.reasoning_effort };
  }

  return requestBody;
}
