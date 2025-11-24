import { useState, useCallback, useMemo } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { ChatMessage, ChatSessionWithMessages, ModelParameters, MessageContent } from '@/types';
import { DEFAULT_MODEL_PARAMS } from '@/types';
import { useTranslation } from '@/lib/i18n';
import { extractTextFromContent } from '@/lib/messageUtils';

const STORAGE_KEY = 'asg.sessions';

export function useSessions() {
  const { t } = useTranslation();
  const [sessions, setSessions] = useLocalStorage<ChatSessionWithMessages[]>(STORAGE_KEY, []);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(
    () => sessions[0]?.id
  );

  // 当前活跃会话
  const activeSession = useMemo(() => {
    return sessions.find((s) => s.id === activeSessionId);
  }, [sessions, activeSessionId]);

  // 获取当前会话的参数（如果没有设置则使用默认值）
  const activeSessionParams = useMemo(() => {
    const params = activeSession?.params || DEFAULT_MODEL_PARAMS;

    // Migration: Fix thinkingConfig for Gemini
    if ('thinkingConfig' in params && params.thinkingConfig &&
        typeof params.thinkingConfig === 'object') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tc = params.thinkingConfig as any;

      // 如果是空对象，移除它
      if (Object.keys(tc).length === 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { thinkingConfig: _thinkingConfig, ...rest } = params as any;
        return rest;
      }

      // 补全缺失的字段（数据迁移）
      // 注意：SDK v1.30.0+ 使用大写枚举值
      let thinkingLevel = tc.thinkingLevel ?? 'LOW';
      // 迁移旧的小写值到新的大写值
      if (thinkingLevel === 'low') thinkingLevel = 'LOW';
      if (thinkingLevel === 'high') thinkingLevel = 'HIGH';

      const completeThinkingConfig = {
        includeThoughts: tc.includeThoughts ?? false,
        thinkingLevel,
        thinkingBudget: tc.thinkingBudget ?? -1,
      };

      return {
        ...params,
        thinkingConfig: completeThinkingConfig,
      };
    }

    return params;
  }, [activeSession]);

  // 创建新会话
  const createSession = useCallback(
    (providerId?: string, modelId?: string, params?: ModelParameters): ChatSessionWithMessages => {
      const now = new Date().toISOString();
      const newSession: ChatSessionWithMessages = {
        id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: t.sessions.newChat,
        messages: [],
        providerId,
        modelId,
        params: params || { ...DEFAULT_MODEL_PARAMS },
        createdAt: now,
        updatedAt: now,
      };

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      return newSession;
    },
    [setSessions, t]
  );

  // 删除会话
  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id));

      // 如果删除的是当前会话，切换到第一个会话
      if (activeSessionId === id) {
        const remaining = sessions.filter((s) => s.id !== id);
        setActiveSessionId(remaining[0]?.id);
      }
    },
    [setSessions, activeSessionId, sessions]
  );

  // 重命名会话
  const renameSession = useCallback(
    (id: string, title: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, title, updatedAt: new Date().toISOString() }
            : s
        )
      );
    },
    [setSessions]
  );

  // 添加消息到会话
  const addMessage = useCallback(
    (sessionId: string, message: Omit<ChatMessage, 'id' | 'createdAt'>) => {
      const newMessage: ChatMessage = {
        ...message,
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            const updatedSession = {
              ...s,
              messages: [...s.messages, newMessage],
              updatedAt: new Date().toISOString(),
            };

            // 如果是第一条用户消息，自动生成标题
            if (
              s.messages.length === 0 &&
              newMessage.role === 'user' &&
              s.title === t.sessions.newChat
            ) {
              updatedSession.title = generateTitle(newMessage.content);
            }

            return updatedSession;
          }
          return s;
        })
      );

      return newMessage;
    },
    [setSessions, t]
  );

  // 更新消息内容（用于流式响应）
  const updateMessage = useCallback(
    (sessionId: string, messageId: string, content: string, thinkingStartedAt?: number, thinkingEndedAt?: number) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              messages: s.messages.map((m) =>
                m.id === messageId ? {
                  ...m,
                  content,
                  ...(thinkingStartedAt !== undefined && { thinkingStartedAt }),
                  ...(thinkingEndedAt !== undefined && { thinkingEndedAt }),
                } : m
              ),
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions]
  );

  // 删除消息
  const deleteMessage = useCallback(
    (sessionId: string, messageId: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              messages: s.messages.filter((m) => m.id !== messageId),
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions]
  );

  // 清空会话消息
  const clearMessages = useCallback(
    (sessionId: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              messages: [],
              title: t.sessions.newChat,
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions, t]
  );

  // 更新会话的供应商和模型配置
  const updateSessionProvider = useCallback(
    (sessionId: string, providerId: string, modelId?: string) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, providerId, modelId, updatedAt: new Date().toISOString() }
            : s
        )
      );
    },
    [setSessions]
  );

  // 更新会话的模型参数
  const updateSessionParams = useCallback(
    (sessionId: string, params: Partial<ModelParameters>) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              params: {
                ...s.params,
                ...params,
              },
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions]
  );

  // 重置会话参数为默认值
  const resetSessionParams = useCallback(
    (sessionId: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              params: { ...DEFAULT_MODEL_PARAMS },
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions]
  );

  // 更新会话的系统提示词
  const updateSessionSystemPrompt = useCallback(
    (sessionId: string, systemPrompt: string) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === sessionId) {
            return {
              ...s,
              systemPrompt: systemPrompt || undefined,
              updatedAt: new Date().toISOString(),
            };
          }
          return s;
        })
      );
    },
    [setSessions]
  );

  return {
    sessions,
    activeSession,
    activeSessionId,
    activeSessionParams,
    setActiveSessionId,
    createSession,
    deleteSession,
    renameSession,
    addMessage,
    updateMessage,
    deleteMessage,
    clearMessages,
    updateSessionProvider,
    updateSessionParams,
    resetSessionParams,
    updateSessionSystemPrompt,
  };
}

// 根据消息内容生成标题
function generateTitle(content: MessageContent): string {
  // 提取文本内容
  const text = extractTextFromContent(content);

  // 移除多余空白
  const cleaned = text.trim().replace(/\s+/g, ' ');

  // 如果内容较短，直接使用
  if (cleaned.length <= 30) {
    return cleaned || '新对话';
  }

  // 否则截取前 30 个字符
  return cleaned.slice(0, 30) + '...';
}
