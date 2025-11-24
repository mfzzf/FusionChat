import { createContext, useContext } from 'react';
import type { ChatMessage, ProviderConfig, ModelConfig, SystemPromptPreset, ImageAttachment, ModelParameters } from '@/types';

interface ChatContextValue {
  // Chat State
  messages: ChatMessage[];
  inputValue: string;
  setInputValue: (value: string) => void;
  isTyping: boolean;
  images: ImageAttachment[];
  setImages: (images: ImageAttachment[]) => void;

  // Actions
  onSend: () => void;
  onStop?: () => void;
  onCopy?: (content: string) => void;
  onRetry?: (messageId: string) => void;

  // Provider State
  provider?: ProviderConfig;
  model?: ModelConfig;
  providers?: ProviderConfig[];
  hasProvider: boolean;
  onNavigateToProviders: () => void;

  // System Prompt State
  systemPrompt?: string;
  systemPromptPresets: SystemPromptPreset[];
  selectedPresetId?: string;
  onSystemPromptChange: (prompt: string) => void;
  onPresetSelect: (presetId: string) => void;
  onPresetAdd: (name: string, content: string, description?: string) => SystemPromptPreset;
  onPresetUpdate: (id: string, updates: Partial<SystemPromptPreset>) => void;
  onPresetDelete: (id: string) => void;
  onSetDefaultPreset: (id: string) => void;

  // Params State
  params?: ModelParameters;
  onParamsChange?: (params: Partial<ModelParameters>) => void;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
}

const ChatProvider = ChatContext.Provider;

// eslint-disable-next-line react-refresh/only-export-components
export { useChatContext, ChatProvider };
export type { ChatContextValue };
