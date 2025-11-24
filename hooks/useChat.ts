import { useState, useCallback, useRef } from 'react';
import type { ProviderConfig, ChatMessage, ModelParameters, MessageContent, ImageAttachment } from '@/types';

interface UseChatOptions {
  onAddMessage: (sessionId: string, message: Omit<ChatMessage, 'id' | 'createdAt'>) => ChatMessage;
  onUpdateMessage: (sessionId: string, messageId: string, content: string, thinkingStartedAt?: number, thinkingEndedAt?: number) => void;
  generateResponse: (
    provider: ProviderConfig,
    messages: ChatMessage[],
    onChunk: (chunk: string) => void,
    signal: AbortSignal,
    modelId?: string,
    params?: ModelParameters,
    systemPrompt?: string
  ) => Promise<string>;
}

export function useChat({ onAddMessage, onUpdateMessage, generateResponse }: UseChatOptions) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 发送消息
  const sendMessage = useCallback(
    async (
      sessionId: string,
      content: string,
      provider: ProviderConfig,
      existingMessages: ChatMessage[],
      modelId?: string,
      modelName?: string,
      params?: ModelParameters,
      systemPrompt?: string,
      images?: ImageAttachment[]
    ) => {
      // 必须有文本内容或图片
      if ((!content.trim() && (!images || images.length === 0)) || !provider) {
        return;
      }

      setError(null);
      setIsGenerating(true);

      // 创建 AbortController 用于取消请求
      abortControllerRef.current = new AbortController();

      try {
        // 构建消息内容
        let messageContent: MessageContent;
        if (images && images.length > 0) {
          // 多模态消息
          messageContent = {
            text: content.trim(),
            images: images,
          };
        } else {
          // 纯文本消息
          messageContent = content.trim();
        }

        // 添加用户消息
        const userMessage = onAddMessage(sessionId, {
          role: 'user',
          content: messageContent,
          providerId: provider.id,
          modelId: modelId,
          modelName: modelName,
        });

        // 添加空的 AI 消息（用于流式更新）
        const aiMessage = onAddMessage(sessionId, {
          role: 'assistant',
          content: '',
          providerId: provider.id,
          modelId: modelId,
          modelName: modelName,
        });

        // 构建消息历史
        const messagesForAPI = [...existingMessages, userMessage];

        // 流式更新内容
        let fullContent = '';
        let thinkingStartTime: number | undefined;
        let thinkingEndTime: number | undefined;
        let hasThinkingTag = false;

        const onChunk = (chunk: string) => {
          fullContent += chunk;

          // 检测思考标签的开始
          const thinkingStartPatterns = [/<思考>/, /<thinking>/, /<think>/i];
          const thinkingEndPatterns = [/<\/思考>/, /<\/thinking>/, /<\/think>/i];

          const hasStartTag = thinkingStartPatterns.some(pattern => pattern.test(fullContent));
          const hasEndTag = thinkingEndPatterns.some(pattern => pattern.test(fullContent));

          // 如果首次检测到思考标签开始,记录开始时间
          if (hasStartTag && !hasThinkingTag) {
            hasThinkingTag = true;
            thinkingStartTime = Date.now();
          }

          // 如果检测到思考标签结束,记录结束时间
          if (hasEndTag && thinkingStartTime && !thinkingEndTime) {
            thinkingEndTime = Date.now();
          }

          onUpdateMessage(sessionId, aiMessage.id, fullContent, thinkingStartTime, thinkingEndTime);
        };

        // 调用 SDK 生成响应（包含系统提示词）
        await generateResponse(
          provider,
          messagesForAPI,
          onChunk,
          abortControllerRef.current.signal,
          modelId,
          params,
          systemPrompt
        );
      } catch (err) {
        if (err instanceof Error) {
          if (err.name === 'AbortError') {
            // 用户主动取消，不显示错误
            return;
          }
          setError(err.message);
        } else {
          setError('发生未知错误');
        }
      } finally {
        setIsGenerating(false);
        abortControllerRef.current = null;
      }
    },
    [onAddMessage, onUpdateMessage, generateResponse]
  );

  // 停止生成
  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  }, []);

  // 重新生成最后一条 AI 回复
  const regenerate = useCallback(
    async (
      sessionId: string,
      messages: ChatMessage[],
      provider: ProviderConfig,
      onDeleteMessage: (sessionId: string, messageId: string) => void,
      modelId?: string,
      modelName?: string,
      params?: ModelParameters,
      systemPrompt?: string
    ) => {
      // 找到最后一条 AI 消息
      const lastAiMessageIndex = messages.findLastIndex((m) => m.role === 'assistant');
      if (lastAiMessageIndex === -1) return;

      const lastAiMessage = messages[lastAiMessageIndex];

      // 删除最后一条 AI 消息
      onDeleteMessage(sessionId, lastAiMessage.id);

      // 获取对应的用户消息
      const messagesBeforeAi = messages.slice(0, lastAiMessageIndex);
      const lastUserMessage = messagesBeforeAi.findLast((m) => m.role === 'user');

      if (!lastUserMessage) return;

      // 重新发送
      setIsGenerating(true);
      abortControllerRef.current = new AbortController();

      try {
        // 添加新的 AI 消息
        const aiMessage = onAddMessage(sessionId, {
          role: 'assistant',
          content: '',
          providerId: provider.id,
          modelId: modelId,
          modelName: modelName,
        });

        let fullContent = '';
        let thinkingStartTime: number | undefined;
        let thinkingEndTime: number | undefined;
        let hasThinkingTag = false;

        const onChunk = (chunk: string) => {
          fullContent += chunk;

          // 检测思考标签的开始
          const thinkingStartPatterns = [/<思考>/, /<thinking>/, /<think>/i];
          const thinkingEndPatterns = [/<\/思考>/, /<\/thinking>/, /<\/think>/i];

          const hasStartTag = thinkingStartPatterns.some(pattern => pattern.test(fullContent));
          const hasEndTag = thinkingEndPatterns.some(pattern => pattern.test(fullContent));

          // 如果首次检测到思考标签开始,记录开始时间
          if (hasStartTag && !hasThinkingTag) {
            hasThinkingTag = true;
            thinkingStartTime = Date.now();
          }

          // 如果检测到思考标签结束,记录结束时间
          if (hasEndTag && thinkingStartTime && !thinkingEndTime) {
            thinkingEndTime = Date.now();
          }

          onUpdateMessage(sessionId, aiMessage.id, fullContent, thinkingStartTime, thinkingEndTime);
        };

        await generateResponse(
          provider,
          messagesBeforeAi,
          onChunk,
          abortControllerRef.current.signal,
          modelId,
          params,
          systemPrompt
        );
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        setIsGenerating(false);
        abortControllerRef.current = null;
      }
    },
    [onAddMessage, onUpdateMessage, generateResponse]
  );

  // 清除错误
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    isGenerating,
    error,
    sendMessage,
    stopGeneration,
    regenerate,
    clearError,
  };
}
