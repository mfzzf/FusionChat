import React, { useState, useEffect, useRef } from 'react';
import { Search, Cpu, Globe, Wrench, Eye, Zap } from 'lucide-react';
import type { ProviderConfig, ModelConfig, ProviderType } from '@/types';
import anthropicIcon from '@/assets/anthropic.svg';
import geminiIcon from '@/assets/gemini-color.svg';
import openaiIcon from '@/assets/openai.svg';

interface ModelSwitcherModalProps {
    isOpen: boolean;
    onClose: () => void;
    providers: ProviderConfig[];
    activeProvider?: ProviderConfig;
    activeModel?: ModelConfig;
    onProviderChange: (providerId: string) => void;
    onModelChange: (modelId: string) => void;
    triggerRef?: React.RefObject<HTMLElement>;
}

// 供应商类型图标和颜色
const providerStyles: Record<ProviderType, { icon: React.ReactNode; color: string; label: string }> = {
    openai: {
        icon: <img src={openaiIcon} className="w-4 h-4" alt="OpenAI" />,
        color: 'text-emerald-400',
        label: 'OpenAI',
    },
    'openai-responses': {
        icon: <img src={openaiIcon} className="w-4 h-4" alt="OpenAI" />,
        color: 'text-emerald-400',
        label: 'OpenAI Responses',
    },
    claude: {
        icon: <img src={anthropicIcon} className="w-4 h-4" alt="Anthropic" />,
        color: 'text-orange-400',
        label: 'Claude',
    },
    gemini: {
        icon: <img src={geminiIcon} className="w-4 h-4" alt="Gemini" />,
        color: 'text-blue-400',
        label: 'Gemini',
    },
};

const TAGS = [
    { id: 'visual', label: '视觉', icon: <Eye className="w-3 h-3" /> },
    { id: 'reasoning', label: '推理', icon: <Zap className="w-3 h-3" /> },
    { id: 'tools', label: '工具', icon: <Wrench className="w-3 h-3" /> },
    { id: 'web', label: '联网', icon: <Globe className="w-3 h-3" /> },
    { id: 'free', label: '免费', icon: null },
];

export function ModelSwitcherModal({
    isOpen,
    onClose,
    providers,
    activeProvider: _activeProvider,
    activeModel,
    onProviderChange,
    onModelChange,
    triggerRef,
}: ModelSwitcherModalProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const modalRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                // Check if click is on trigger
                if (triggerRef?.current && triggerRef.current.contains(event.target as Node)) {
                    return;
                }
                onClose();
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [isOpen, onClose, triggerRef]);

    if (!isOpen) return null;

    // Filter logic (simplified for now as we don't have tags in ModelConfig yet, but I'll add the UI)
    const filteredProviders = providers.map(provider => {
        const filteredModels = provider.models?.filter(model => {
            const matchesSearch = model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                model.modelId.toLowerCase().includes(searchQuery.toLowerCase());
            // Tag filtering would go here
            return matchesSearch;
        });
        return { ...provider, models: filteredModels };
    }).filter(p => p.models && p.models.length > 0);

    return (
        <div
            ref={modalRef}
            className="absolute top-full left-0 mt-2 w-[600px] bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden animate-scale-in origin-top-left"
        >
            {/* Search Header */}
            <div className="p-4 border-b border-gray-100 space-y-3">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="搜索模型..."
                        className="w-full pl-9 pr-4 py-2 bg-gray-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all"
                        autoFocus
                    />
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2">
                    <span className="text-xs text-gray-400 py-1">按标签筛选</span>
                    {TAGS.map(tag => (
                        <button
                            key={tag.id}
                            onClick={() => {
                                setSelectedTags(prev =>
                                    prev.includes(tag.id)
                                        ? prev.filter(t => t !== tag.id)
                                        : [...prev, tag.id]
                                );
                            }}
                            className={`
                flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors
                ${selectedTags.includes(tag.id)
                                    ? 'bg-blue-50 text-blue-600 font-medium'
                                    : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                                }
              `}
                        >
                            {tag.icon}
                            <span>{tag.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Model List */}
            <div className="max-h-[400px] overflow-y-auto custom-scrollbar p-2">
                {filteredProviders.map(provider => (
                    <div key={provider.id} className="mb-4 last:mb-0">
                        <div className="px-3 py-1.5 text-xs font-medium text-gray-400 uppercase tracking-wider">
                            {provider.name}
                        </div>
                        <div className="space-y-1">
                            {provider.models?.map(model => (
                                <button
                                    key={model.id}
                                    onClick={() => {
                                        onProviderChange(provider.id);
                                        onModelChange(model.id);
                                        onClose();
                                    }}
                                    className={`
                    w-full flex items-center justify-between px-3 py-2 rounded-lg group transition-colors
                    ${activeModel?.id === model.id
                                            ? 'bg-blue-50/50'
                                            : 'hover:bg-gray-50'
                                        }
                  `}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`
                      p-1.5 rounded-lg 
                      ${activeModel?.id === model.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500 group-hover:bg-white group-hover:shadow-sm'}
                    `}>
                                            {/* Try to use provider icon or fallback */}
                                            {providerStyles[provider.type as ProviderType]?.icon || <Cpu className="w-4 h-4" />}
                                        </div>
                                        <div className="flex flex-col items-start">
                                            <span className={`text-sm font-medium ${activeModel?.id === model.id ? 'text-blue-900' : 'text-gray-900'}`}>
                                                {model.name}
                                            </span>
                                            {/* Optional description or model ID */}
                                            {/* <span className="text-xs text-gray-400">{model.modelId}</span> */}
                                        </div>
                                    </div>

                                    {/* Right side icons (capabilities) - Mocked for now based on image */}
                                    <div className="flex items-center gap-2">
                                        {/* Just showing some random icons to match the look */}
                                        <div className="flex gap-1">
                                            <div className="w-6 h-6 rounded-full bg-green-50 flex items-center justify-center text-green-600" title="Visual">
                                                <Eye className="w-3 h-3" />
                                            </div>
                                            <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-blue-600" title="Reasoning">
                                                <Zap className="w-3 h-3" />
                                            </div>
                                            <div className="w-6 h-6 rounded-full bg-orange-50 flex items-center justify-center text-orange-600" title="Tools">
                                                <Wrench className="w-3 h-3" />
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                ))}

                {filteredProviders.length === 0 && (
                    <div className="p-8 text-center text-gray-500">
                        未找到匹配的模型
                    </div>
                )}
            </div>
        </div>
    );
}
