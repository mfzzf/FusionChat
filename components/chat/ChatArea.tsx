import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { EmptyState } from './EmptyState';
import { SystemPromptPanel } from './SystemPromptPanel';
import { useChatContext } from '@/contexts/ChatContext';
import { useTranslation } from '@/lib/i18n';

export function ChatArea() {

  const { t } = useTranslation();

  const {

    messages,

    inputValue,

    setInputValue,

    onSend,

    onStop,

    isTyping,

    provider,

    model,

    providers,

    hasProvider,

    onNavigateToProviders,

    onCopy,

    onRetry,

    systemPrompt,

    systemPromptPresets,

    selectedPresetId,

    onSystemPromptChange,

    onPresetSelect,

    onPresetAdd,

    onPresetUpdate,

    onPresetDelete,

    onSetDefaultPreset,

    images,

    setImages,

    params,

    onParamsChange,

  } = useChatContext();



  const isEmpty = messages.length === 0;



  return (

    <div className="flex-1 flex flex-col h-full relative bg-white min-h-0">

      {/* 系统提示词面板 */}

      <SystemPromptPanel

        currentPrompt={systemPrompt}

        presets={systemPromptPresets}

        selectedPresetId={selectedPresetId}

        onPromptChange={onSystemPromptChange}

        onPresetSelect={onPresetSelect}

        onPresetAdd={onPresetAdd}

        onPresetUpdate={onPresetUpdate}

        onPresetDelete={onPresetDelete}

        onSetDefault={onSetDefaultPreset}

        disabled={isTyping}

      />



      {isEmpty ? (

        <EmptyState

          hasProvider={hasProvider}

          onNavigateToProviders={onNavigateToProviders}

        />

      ) : (

        <MessageList

          messages={messages}

          isTyping={isTyping}

          provider={provider}

          model={model}

          providers={providers}

          onCopy={onCopy}

          onRetry={onRetry}

        />

      )}



      <ChatInput

        value={inputValue}

        onChange={setInputValue}

        onSend={onSend}

        onStop={onStop}

        disabled={!hasProvider}

        isGenerating={isTyping}

        placeholder={

          hasProvider

            ? t.chat.sendMessageTo.replace('%s', model?.name || provider?.name || 'AI')

            : t.chat.configureProviderFirst

        }

        images={images}

        onImagesChange={setImages}

        params={params}

        onParamsChange={onParamsChange}

        providerType={provider?.type}

      />

    </div>

  );

}
