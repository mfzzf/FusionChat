export * from './providers';

// Toast 类型
export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

// 应用状态
export interface AppState {
  activeTab: 'chat' | 'providers';
  isSidebarOpen: boolean;
  isLoading: boolean;
}

// 聊天会话扩展
export interface ChatSessionWithMessages {
  id: string;
  title: string;
  messages: import('./providers').ChatMessage[];
  providerId?: string;
  modelId?: string;
  systemPrompt?: string;
  // 会话级别的模型参数
  params?: import('./providers').ModelParameters;
  createdAt: string;
  updatedAt: string;
}

// 流式响应事件
export interface StreamEvent {
  type: 'start' | 'delta' | 'done' | 'error';
  content?: string;
  error?: string;
}

// SDK 响应类型
export interface SDKResponse {
  content: string;
  model?: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
}
