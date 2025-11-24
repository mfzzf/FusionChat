import React, { useRef, useEffect, useState } from 'react';
import { Send, Plus, Square, X, Lightbulb, Globe } from 'lucide-react';
import { ImageAttachment, ModelParameters, ProviderType } from '../../types/providers';
import {
  fileToImageAttachment,
  getImageFromClipboard,
  formatFileSize,
} from '../../lib/imageUtils';
import { useTranslation } from '../../lib/i18n';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  disabled?: boolean;
  isGenerating?: boolean;
  placeholder?: string;
  images?: ImageAttachment[];
  onImagesChange?: (images: ImageAttachment[]) => void;
  params?: ModelParameters;
  onParamsChange?: (params: Partial<ModelParameters>) => void;
  providerType?: ProviderType;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  disabled = false,
  isGenerating = false,
  placeholder,
  images = [],
  onImagesChange,
  params,
  onParamsChange,
  providerType = 'openai',
}: ChatInputProps) {
  const { t } = useTranslation();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const quickActionsRef = useRef<HTMLDivElement>(null);
  
  const finalPlaceholder = placeholder || t.chat.inputPlaceholder;

  // Auto-adjust height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  // 点击外部关闭快捷操作菜单
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (quickActionsRef.current && !quickActionsRef.current.contains(event.target as Node)) {
        setShowQuickActions(false);
      }
    }

    if (showQuickActions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showQuickActions]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim() && !isGenerating) {
        onSend();
      }
    }
  };

  const handleSendClick = () => {
    if (isGenerating && onStop) {
      onStop();
    } else if (!disabled && (value.trim() || images.length > 0)) {
      onSend();
    }
  };

  // 处理文件选择
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !onImagesChange) return;

    try {
      const newImages: ImageAttachment[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const imageAttachment = await fileToImageAttachment(file);
        newImages.push(imageAttachment);
      }
      onImagesChange([...images, ...newImages]);
    } catch (error) {
      alert(error instanceof Error ? error.message : '图片处理失败');
    }

    // 清空 input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 处理粘贴事件
  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onImagesChange) return;

    const imageFile = await getImageFromClipboard(e.nativeEvent);
    if (imageFile) {
      try {
        const imageAttachment = await fileToImageAttachment(imageFile);
        onImagesChange([...images, imageAttachment]);
      } catch (error) {
        alert(error instanceof Error ? error.message : '图片处理失败');
      }
    }
  };

  // 删除图片
  const handleRemoveImage = (id: string) => {
    if (onImagesChange) {
      onImagesChange(images.filter((img) => img.id !== id));
    }
  };

  const canSend = !disabled && (value.trim() || images.length > 0) && !isGenerating;

  // 临时接口，用于访问特定模型的扩展参数
  interface ExtendedParams {
    thinkingConfig?: unknown;
    reasoning_effort?: unknown;
    web_search_options?: unknown;
  }

  // 检查功能是否已启用（根据不同协议）
  const extParams = params as ExtendedParams | undefined;
  const isThinkingEnabled = providerType === 'gemini'
    ? extParams?.thinkingConfig !== undefined
    : extParams?.reasoning_effort !== undefined;
  const isWebSearchEnabled = extParams?.web_search_options !== undefined;

  // 快捷操作处理
  const handleQuickAction = (action: string) => {
    setShowQuickActions(false);

    if (!onParamsChange) return;

    switch (action) {
      case 'image':
        // 添加照片和文件（触发文件选择）
        fileInputRef.current?.click();
        break;
      case 'thinking':
        // Toggle 思考模式
        if (providerType === 'gemini') {
          // Gemini 使用 thinkingConfig
          if (isThinkingEnabled) {
            onParamsChange({ thinkingConfig: undefined } as Partial<ModelParameters>);
          } else {
            onParamsChange({
              thinkingConfig: {
                includeThoughts: true,
                thinkingLevel: 'HIGH'
              }
            } as Partial<ModelParameters>);
          }
        } else {
          // OpenAI 使用 reasoning_effort
          if (isThinkingEnabled) {
            onParamsChange({ reasoning_effort: undefined } as Partial<ModelParameters>);
          } else {
            onParamsChange({ reasoning_effort: 'high' } as Partial<ModelParameters>);
          }
        }
        break;
      case 'web_search':
        // Toggle 网页搜索
        if (isWebSearchEnabled) {
          onParamsChange({ web_search_options: undefined } as Partial<ModelParameters>);
        } else {
          onParamsChange({
            web_search_options: {
              search_context_size: 'medium'
            }
          } as Partial<ModelParameters>);
        }
        break;
    }
  };

  return (
    <div className="flex-none w-full absolute bottom-0 bg-white pt-2 pb-6">
      <div className="max-w-3xl mx-auto px-4">
        {/* 图片预览区域 */}
        {images.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {images.map((image) => (
              <div
                key={image.id}
                className="relative group w-24 h-24 rounded-lg overflow-hidden border border-gray-300"
              >
                <img
                  src={`data:${image.mimeType};base64,${image.base64}`}
                  alt={image.fileName || 'attachment'}
                  className="w-full h-full object-cover"
                />
                {/* 删除按钮 */}
                <button
                  onClick={() => handleRemoveImage(image.id)}
                  className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-black/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  disabled={disabled}
                >
                  <X size={14} />
                </button>
                {/* 文件大小 */}
                {image.size && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-1 py-0.5 text-center">
                    {formatFileSize(image.size)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div
          className={`
            relative flex items-end w-full p-3
            bg-[#f4f4f4] rounded-[26px]
            border border-transparent focus-within:border-gray-300
            transition-all duration-200
            ${disabled ? 'opacity-60' : ''}
          `}
        >
          {/* Hidden file input - accessible via keyboard through Quick Actions menu */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="sr-only"
            aria-label={t.quickActions.addFiles}
            tabIndex={-1}
          />

          {/* Quick Actions button */}
          <div className="relative" ref={quickActionsRef}>
            <button
              onClick={() => setShowQuickActions(!showQuickActions)}
              className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-200 rounded-full transition-all duration-200 disabled:opacity-50"
              disabled={disabled}
              aria-label={t.quickActions.title}
              aria-expanded={showQuickActions}
              aria-haspopup="true"
            >
              <Plus size={20} />
            </button>

            {/* Quick Actions Menu */}
            {showQuickActions && (
              <div 
                className="absolute bottom-full left-0 mb-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50 animate-slide-up"
                role="menu"
                aria-label={t.quickActions.title}
              >
                <button
                  onClick={() => handleQuickAction('thinking')}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  role="menuitem"
                  aria-label={`${isThinkingEnabled ? t.common.close : t.common.add}${t.quickActions.thinking}`}
                >
                  <div className="flex items-center gap-3">
                    <Lightbulb className="w-5 h-5" />
                    <span>{t.quickActions.thinking}</span>
                  </div>
                  {isThinkingEnabled && (
                    <svg className="w-5 h-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>

                <button
                  onClick={() => handleQuickAction('web_search')}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  role="menuitem"
                  aria-label={`${isWebSearchEnabled ? t.common.close : t.common.add}${t.quickActions.webSearch}`}
                >
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5" />
                    <span>{t.quickActions.webSearch}</span>
                  </div>
                  {isWebSearchEnabled && (
                    <svg className="w-5 h-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>

                <div className="border-t border-gray-100 my-1"></div>

                <button
                  onClick={() => handleQuickAction('image')}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  role="menuitem"
                  aria-label={t.quickActions.addFiles}
                >
                  <div className="w-5 h-5 flex items-center justify-center">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                  </div>
                  <span>{t.quickActions.addFiles}</span>
                </button>
              </div>
            )}
          </div>

          {/* Input */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={finalPlaceholder}
            disabled={disabled}
            className="flex-1 max-h-[200px] py-2 px-2 bg-transparent text-gray-900
                       placeholder-gray-500 focus:outline-none resize-none
                       overflow-y-auto custom-scrollbar text-[16px] leading-6"
            rows={1}
            style={{ minHeight: '24px' }}
          />

          {/* Send/Stop button */}
          <button
            onClick={handleSendClick}
            disabled={!canSend && !isGenerating}
            className={`
              p-2 ml-2 rounded-full transition-all duration-200
              ${
                isGenerating
                  ? 'bg-black text-white hover:opacity-80'
                  : canSend
                  ? 'bg-black text-white hover:opacity-80'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            {isGenerating ? (
              <Square size={16} fill="currentColor" />
            ) : (
              <Send size={18} className={canSend ? '' : 'opacity-50'} />
            )}
          </button>
        </div>

        {/* Hint text */}
        <div className="text-center text-xs text-gray-400 mt-2">
          {t.chat.disclaimer}
        </div>
      </div>
    </div>
  );
}
