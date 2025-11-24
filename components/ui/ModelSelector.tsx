import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Cpu, Cloud, Sparkles, Bot } from 'lucide-react';
import type { ProviderConfig, ProviderType, ModelConfig } from '@/types';

interface ModelSelectorProps {
  providers: ProviderConfig[];
  activeProvider?: ProviderConfig;
  activeModel?: ModelConfig;
  onProviderChange: (providerId: string) => void;
  onModelChange: (modelId: string) => void;
  disabled?: boolean;
}

// 供应商类型图标和颜色
const providerStyles: Record<ProviderType, { icon: React.ReactNode; color: string; label: string }> = {
  openai: {
    icon: <Sparkles className="w-4 h-4" />,
    color: 'text-emerald-400',
    label: 'OpenAI',
  },
  'openai-responses': {
    icon: <Sparkles className="w-4 h-4" />,
    color: 'text-emerald-400',
    label: 'OpenAI Responses',
  },
  claude: {
    icon: <Bot className="w-4 h-4" />,
    color: 'text-orange-400',
    label: 'Claude',
  },
  gemini: {
    icon: <Cloud className="w-4 h-4" />,
    color: 'text-blue-400',
    label: 'Gemini',
  },
};

export function ModelSelector({
  providers,
  activeProvider,
  activeModel,
  onProviderChange,
  onModelChange,
  disabled,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const style = activeProvider ? providerStyles[activeProvider.type] : null;

  // 按类型分组供应商
  const groupedProviders = providers.reduce((acc, provider) => {
    if (!acc[provider.type]) {
      acc[provider.type] = [];
    }
    acc[provider.type].push(provider);
    return acc;
  }, {} as Record<ProviderType, ProviderConfig[]>);

  if (!providers.length) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-xl text-gray-500 text-sm">
        <Cpu className="w-4 h-4" />
        <span>请先配置供应商</span>
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* 触发按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          group flex items-center justify-between gap-3 px-3 py-2 rounded-lg
          hover:bg-gray-100
          transition-all duration-200
          disabled:opacity-50 disabled:cursor-not-allowed
          min-w-[260px]
        `}
      >
        <div className="flex items-center gap-2 text-left overflow-hidden">
          <span className="text-base font-semibold text-gray-900 group-hover:text-black truncate">
            {activeModel?.name || '选择模型'}
          </span>
          {activeProvider && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-gray-300">/</span>
              {style && <span className={`${style.color} opacity-75`}>{style.icon}</span>}
              <span className="text-xs text-gray-500 font-medium">
                {activeProvider.name}
              </span>
            </div>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* 下拉面板 */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-80 z-50 animate-slide-down">
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xl overflow-hidden max-h-96 overflow-y-auto custom-scrollbar">
            {Object.entries(groupedProviders).map(([type, typeProviders]) => {
              const typeStyle = providerStyles[type as ProviderType];
              return (
                <div key={type}>
                  {/* 类型标题 */}
                  <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 sticky top-0">
                    <div className="flex items-center gap-2">
                      <span className={typeStyle.color}>{typeStyle.icon}</span>
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {typeStyle.label}
                      </span>
                    </div>
                  </div>

                  {/* 该类型下的供应商 */}
                  {typeProviders.map((provider) => (
                    <div key={provider.id}>
                      {/* 供应商标题 */}
                      <button
                        onClick={() => {
                          onProviderChange(provider.id);
                          // 自动选择第一个模型
                          const defaultModel = provider.models?.find(m => m.isDefault) || provider.models?.[0];
                          if (defaultModel) {
                            onModelChange(defaultModel.id);
                          }
                        }}
                        className={`
                          w-full flex items-center gap-3 px-4 py-2.5
                          hover:bg-gray-50 transition-colors
                          ${activeProvider?.id === provider.id ? 'bg-gray-50' : ''}
                        `}
                      >
                        <span className="text-sm text-gray-700 font-medium flex-1 text-left">
                          {provider.name}
                        </span>
                        {activeProvider?.id === provider.id && (
                          <Check className="w-4 h-4 text-green-500" />
                        )}
                      </button>

                      {/* 该供应商下的模型列表 */}
                      {activeProvider?.id === provider.id && provider.models?.length > 0 && (
                        <div className="bg-gray-50/50 border-t border-gray-100">
                          {provider.models.map((model) => (
                            <button
                              key={model.id}
                              onClick={() => {
                                onModelChange(model.id);
                                setIsOpen(false);
                              }}
                              className={`
                                w-full flex items-center gap-3 pl-8 pr-4 py-2
                                hover:bg-gray-100 transition-colors
                                ${activeModel?.id === model.id ? 'bg-blue-50' : ''}
                              `}
                            >
                              <Cpu className={`w-3.5 h-3.5 ${activeModel?.id === model.id ? 'text-blue-500' : 'text-gray-400'}`} />
                              <span className={`text-sm flex-1 text-left ${activeModel?.id === model.id ? 'text-blue-600' : 'text-gray-600'}`}>
                                {model.name}
                              </span>
                              {model.isDefault && (
                                <span className="text-xs px-1.5 py-0.5 rounded bg-gray-200 text-gray-500">
                                  默认
                                </span>
                              )}
                              {activeModel?.id === model.id && (
                                <Check className="w-3.5 h-3.5 text-blue-500" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
