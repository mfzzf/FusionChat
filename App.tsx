import { useState, useCallback, useEffect, useMemo } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ChatArea } from './components/chat/ChatArea';
import { ProviderManager } from './components/ProviderManager';
import { ToastContainer, useToast } from './components/ui/Toast';
import { SettingsButton } from './components/layout/SettingsButton';
import { SettingsModal } from './components/modals/SettingsModal';
import { useProviders } from './hooks/useProviders';
import { useSessions } from './hooks/useSessions';
import { useSystemPrompts } from './hooks/useSystemPrompts';
import { useChat } from './hooks/useChat';
import { generateResponse } from './lib/providerClients';
import type { ImageAttachment } from './types/providers';
import { ChatProvider } from './contexts/ChatContext';
import { useTranslation } from './lib/i18n';

export default function App() {
  const { t } = useTranslation();
  // State management
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [images, setImages] = useState<ImageAttachment[]>([]);

  // Toast notifications
  const { toasts, toast, removeToast } = useToast();

  // Provider management
  const {
    providers,
    activeProvider,
    activeProviderId,
    setActiveProviderId,
    activeModel,
    activeModelId,
    setActiveModelId,
    addProvider,
    updateProvider,
    removeProvider,
    setDefaultProvider,
    addModelToProvider,
    updateModel,
    removeModel,
    setDefaultModel,
    hasProviders,
  } = useProviders();

  // Session management
  const {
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
    updateSessionParams,
    resetSessionParams,
    updateSessionSystemPrompt,
  } = useSessions();

  // System prompts management
  const {
    presets: systemPromptPresets,
    defaultPreset,
    addPreset,
    updatePreset,
    deletePreset,
    setDefaultPreset,
  } = useSystemPrompts();

  // Track selected preset ID per session
  const [selectedPresetId, setSelectedPresetId] = useState<string | undefined>(
    defaultPreset?.id
  );

  // 初始化：如果当前会话没有系统提示词，设置默认值
  useEffect(() => {
    if (activeSession && !activeSession.systemPrompt && defaultPreset) {
      updateSessionSystemPrompt(activeSession.id, defaultPreset.content);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedPresetId(defaultPreset.id);
    }
  }, [activeSession, defaultPreset, updateSessionSystemPrompt]); // 只在会话切换时检查

  // Chat logic
  const { isGenerating, error, sendMessage, stopGeneration, clearError } = useChat({
    onAddMessage: addMessage,
    onUpdateMessage: updateMessage,
    generateResponse,
  });

  // Error handling
  useEffect(() => {
    if (error) {
      toast.error(t.chat.sendFailed, error);
      clearError();
    }
  }, [error, toast, clearError, t]);

  // Responsive: collapse sidebar on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Create new session
  const handleNewSession = useCallback(() => {
    const newSession = createSession(activeProviderId, activeModelId, { stream: true });
    // 设置默认系统提示词
    if (defaultPreset) {
      updateSessionSystemPrompt(newSession.id, defaultPreset.content);
      setSelectedPresetId(defaultPreset.id);
    }
    setInputValue('');
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [createSession, activeProviderId, activeModelId, defaultPreset, updateSessionSystemPrompt]);

  // Select session
  const handleSelectSession = useCallback(
    (id: string) => {
      setActiveSessionId(id);
      if (window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    },
    [setActiveSessionId]
  );

  // Handle system prompt change
  const handleSystemPromptChange = useCallback(
    (prompt: string) => {
      if (activeSessionId) {
        updateSessionSystemPrompt(activeSessionId, prompt);
      }
    },
    [activeSessionId, updateSessionSystemPrompt]
  );

  // Handle preset selection
  const handlePresetSelect = useCallback(
    (presetId: string) => {
      setSelectedPresetId(presetId);
      const preset = systemPromptPresets.find((p) => p.id === presetId);
      if (preset && activeSessionId) {
        updateSessionSystemPrompt(activeSessionId, preset.content);
      }
    },
    [systemPromptPresets, activeSessionId, updateSessionSystemPrompt]
  );

  // Send message
  const handleSend = useCallback(() => {
    // 必须有文本内容或图片
    if ((!inputValue.trim() && images.length === 0) || !activeProvider || !activeModelId || isGenerating) {
      return;
    }

    // If no active session, create a new one
    let sessionId = activeSessionId;
    if (!sessionId) {
      const newSession = createSession(activeProviderId, activeModelId, { stream: true });
      sessionId = newSession.id;
      // 设置默认系统提示词
      if (defaultPreset) {
        updateSessionSystemPrompt(newSession.id, defaultPreset.content);
        setSelectedPresetId(defaultPreset.id);
      }
    }

    // Send message with current session params and system prompt
    sendMessage(
      sessionId,
      inputValue,
      activeProvider,
      activeSession?.messages || [],
      activeModel?.modelId,
      activeModel?.name,
      activeSessionParams,
      activeSession?.systemPrompt,
      images
    );

    setInputValue('');
    setImages([]);
  }, [
    inputValue,
    images,
    activeProvider,
    isGenerating,
    activeSessionId,
    createSession,
    activeProviderId,
    activeModelId,
    sendMessage,
    activeSession?.messages,
    activeSession?.systemPrompt,
    activeModel?.modelId,
    activeModel?.name,
    activeSessionParams,
    defaultPreset,
    updateSessionSystemPrompt
  ]);

  // Retry message
  const handleRetry = useCallback(
    (messageId: string) => {
      if (!activeSession || !activeProvider) return;

      // Find the message to regenerate and delete it
      const messageIndex = activeSession.messages.findIndex((m) => m.id === messageId);
      if (messageIndex === -1) return;

      // Delete the message
      deleteMessage(activeSession.id, messageId);

      // Get the last user message
      const messagesBeforeDelete = activeSession.messages.slice(0, messageIndex);
      const lastUserMessage = messagesBeforeDelete.findLast((m) => m.role === 'user');

      if (lastUserMessage) {
        // 提取文本和图片
        const messageContent = lastUserMessage.content;
        let text = '';
        let retryImages: ImageAttachment[] = [];

        if (typeof messageContent === 'string') {
          text = messageContent;
        } else {
          text = messageContent.text || '';
          retryImages = messageContent.images || [];
        }

        // Resend with system prompt
        sendMessage(
          activeSession.id,
          text,
          activeProvider,
          messagesBeforeDelete.filter((m) => m.id !== lastUserMessage.id),
          activeModel?.modelId,
          activeModel?.name,
          activeSessionParams,
          activeSession.systemPrompt,
          retryImages
        );
      }
    },
    [
      activeSession,
      activeProvider,
      deleteMessage,
      sendMessage,
      activeModel?.modelId,
      activeModel?.name,
      activeSessionParams,
    ]
  );

  // Copy message
  const handleCopy = useCallback(
    (content: string) => {
      navigator.clipboard.writeText(content);
      toast.success(t.common.copied);
    },
    [toast, t]
  );

  // Open settings modal
  const navigateToProviders = useCallback(() => {
    setIsSettingsOpen(true);
  }, []);

  // Handle params change
  const handleParamsChange = useCallback(
    (params: Parameters<typeof updateSessionParams>[1]) => {
      if (activeSessionId) {
        updateSessionParams(activeSessionId, params);
      }
    },
    [activeSessionId, updateSessionParams]
  );

  // Handle params reset
  const handleParamsReset = useCallback(() => {
    if (activeSessionId) {
      resetSessionParams(activeSessionId);
    }
  }, [activeSessionId, resetSessionParams]);

  // Memoize chat context value to prevent unnecessary re-renders
  const chatContextValue = useMemo(() => ({
    messages: activeSession?.messages || [],
    inputValue,
    setInputValue,
    onSend: handleSend,
    onStop: stopGeneration,
    isTyping: isGenerating,
    provider: activeProvider,
    model: activeModel,
    providers,
    hasProvider: hasProviders,
    onNavigateToProviders: navigateToProviders,
    onCopy: handleCopy,
    onRetry: handleRetry,
    systemPrompt: activeSession?.systemPrompt,
    systemPromptPresets,
    selectedPresetId,
    onSystemPromptChange: handleSystemPromptChange,
    onPresetSelect: handlePresetSelect,
    onPresetAdd: addPreset,
    onPresetUpdate: updatePreset,
    onPresetDelete: deletePreset,
    onSetDefaultPreset: setDefaultPreset,
    images,
    setImages: setImages,
    params: activeSessionParams,
    onParamsChange: handleParamsChange,
  }), [
    activeSession?.messages,
    activeSession?.systemPrompt,
    inputValue,
    handleSend,
    stopGeneration,
    isGenerating,
    activeProvider,
    activeModel,
    providers,
    hasProviders,
    navigateToProviders,
    handleCopy,
    handleRetry,
    systemPromptPresets,
    selectedPresetId,
    handleSystemPromptChange,
    handlePresetSelect,
    addPreset,
    updatePreset,
    deletePreset,
    setDefaultPreset,
    images,
    activeSessionParams,
    handleParamsChange
  ]);

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden selection:bg-violet-500/30">
      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewSession={handleNewSession}
        onSelectSession={handleSelectSession}
        onDeleteSession={deleteSession}
        onRenameSession={renameSession}
        onClose={() => setIsSidebarOpen(false)}
      >
        {/* Settings button at bottom of sidebar */}
        <div className="p-3 border-t border-gray-200">
          <SettingsButton onClick={() => setIsSettingsOpen(true)} />
        </div>
      </Sidebar>

      {/* Main area */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        {/* Top navigation */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          providers={providers}
          activeProvider={activeProvider}
          activeModel={activeModel}
          onProviderChange={setActiveProviderId}
          onModelChange={setActiveModelId}
          onNavigateToProviders={navigateToProviders}
          sessionParams={activeSessionParams}
          onParamsChange={handleParamsChange}
          onParamsReset={handleParamsReset}
          isGenerating={isGenerating}
        />

        {/* Main content area - always show chat */}
        <ChatProvider value={chatContextValue}>
          <ChatArea />
        </ChatProvider>
      </div>

      {/* Settings Modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)}>
        <ProviderManager
          providers={providers}
          onAddProvider={addProvider}
          onUpdateProvider={updateProvider}
          onRemoveProvider={removeProvider}
          onSetDefaultProvider={setDefaultProvider}
          onAddModel={addModelToProvider}
          onUpdateModel={updateModel}
          onRemoveModel={removeModel}
          onSetDefaultModel={setDefaultModel}
          activeProviderId={activeProviderId}
          onActiveProviderChange={setActiveProviderId}
        />
      </SettingsModal>

      {/* Toast notifications */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
