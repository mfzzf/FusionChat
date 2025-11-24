import { useRef, useEffect } from 'react';
import { MessageItem } from './MessageItem';
import { TypingIndicator } from './TypingIndicator';
import type { ChatMessage, ProviderConfig, ModelConfig } from '@/types';

interface MessageListProps {
  messages: ChatMessage[];
  isTyping: boolean;
  provider?: ProviderConfig;
  model?: ModelConfig;
  providers?: ProviderConfig[];
  onCopy?: (content: string) => void;
  onRetry?: (messageId: string) => void;
}

export function MessageList({
  messages,
  isTyping,
  provider,
  model,
  providers = [],
  onCopy,
  onRetry,
}: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar">
      <div className="flex flex-col pb-32 pt-4">
        {messages.map((msg, index) => {
          const isLast = index === messages.length - 1;
          const showTyping = isLast && isTyping && msg.role === 'assistant' && !msg.content;

          if (showTyping) {
            return (
              <div key={msg.id} className="animate-fade-in">
                <TypingIndicator 
                  providerName={msg.modelName || model?.name || provider?.name}
                  providerType={provider?.type}
                />
              </div>
            );
          }

          // 根据消息的 providerId 查找对应的提供商
          const messageProvider = msg.providerId 
            ? providers.find(p => p.id === msg.providerId) || provider
            : provider;

          return (
            <div key={msg.id} className="animate-fade-in">
              <MessageItem
                message={msg}
                provider={messageProvider}
                model={model}
                onCopy={onCopy}
                onRetry={msg.role === 'assistant' ? onRetry : undefined}
              />
            </div>
          );
        })}

        <div ref={endRef} />
      </div>
    </div>
  );
}
