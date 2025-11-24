import React, { useState, useEffect } from 'react';
import { X, Star, MessageSquare, Settings, Database, Server, MessageCircle, Brain } from 'lucide-react';
import type { SystemPromptPreset } from '@/types';

interface PromptSettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentPrompt: string;
    onPromptChange: (prompt: string) => void;
    presets: SystemPromptPreset[];
    selectedPresetId?: string;
    onPresetSelect: (presetId: string) => void;
    onPresetAdd: (name: string, content: string, description?: string) => SystemPromptPreset;
    onPresetUpdate: (id: string, updates: Partial<SystemPromptPreset>) => void;
}

type TabId = 'prompt' | 'model' | 'knowledge' | 'mcp' | 'phrases' | 'memory';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'prompt', label: '提示词设置', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'model', label: '模型设置', icon: <Settings className="w-4 h-4" /> },
    { id: 'knowledge', label: '知识库设置', icon: <Database className="w-4 h-4" /> },
    { id: 'mcp', label: 'MCP 服务器', icon: <Server className="w-4 h-4" /> },
    { id: 'phrases', label: '常用短语', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'memory', label: '全局记忆', icon: <Brain className="w-4 h-4" /> },
];

export function PromptSettingsModal({
    isOpen,
    onClose,
    currentPrompt,
    onPromptChange,
    presets,
    selectedPresetId,
    onPresetSelect: _onPresetSelect,
    onPresetAdd: _onPresetAdd,
    onPresetUpdate: _onPresetUpdate,
}: PromptSettingsModalProps) {
    const [activeTab, setActiveTab] = useState<TabId>('prompt');
    const [localPrompt, setLocalPrompt] = useState(currentPrompt);
    const [name, setName] = useState('默认助手');

    useEffect(() => {
        setLocalPrompt(currentPrompt);
    }, [currentPrompt]);

    useEffect(() => {
        const preset = presets.find(p => p.id === selectedPresetId);
        if (preset) {
            setName(preset.name);
        }
    }, [selectedPresetId, presets]);

    if (!isOpen) return null;

    const handleSave = () => {
        onPromptChange(localPrompt);
        // If it's a preset, update it? For now just update the prompt.
        // In a real app we might want to save the name too if it's a custom preset.
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[80vh] flex overflow-hidden animate-scale-in">
                {/* Sidebar */}
                <div className="w-64 bg-gray-50 border-r border-gray-200 flex-shrink-0 flex flex-col">
                    <div className="p-4 border-b border-gray-200">
                        <h2 className="text-lg font-semibold text-gray-900">默认助手</h2>
                    </div>
                    <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
                        {TABS.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${activeTab === tab.id
                                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                    }
                `}
                            >
                                {/* {tab.icon} */}
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </nav>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col min-w-0 bg-white">
                    {/* Header */}
                    <div className="h-14 flex items-center justify-between px-6 border-b border-gray-200 flex-shrink-0">
                        <h3 className="text-lg font-medium text-gray-900">
                            {TABS.find(t => t.id === activeTab)?.label}
                        </h3>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {activeTab === 'prompt' && (
                            <div className="space-y-6 max-w-3xl">
                                {/* Name Input */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-700">名称</label>
                                    <div className="flex gap-2">
                                        <div className="flex-none p-2 bg-yellow-50 rounded-lg border border-yellow-200">
                                            <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                                        </div>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="助手名称"
                                        />
                                    </div>
                                </div>

                                {/* Prompt Input */}
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <label className="block text-sm font-medium text-gray-700">提示词</label>
                                        <span className="text-gray-400 cursor-help" title="提示词说明">?</span>
                                    </div>
                                    <div className="relative">
                                        <textarea
                                            value={localPrompt}
                                            onChange={(e) => setLocalPrompt(e.target.value)}
                                            className="w-full h-[400px] px-4 py-3 text-sm font-mono bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                            placeholder="输入系统提示词..."
                                        />
                                        {/* Scrollbar styling would be in CSS/Tailwind */}
                                    </div>
                                    <div className="flex justify-between text-xs text-gray-500">
                                        <span>Tokens: {localPrompt.length} (approx)</span> {/* Placeholder for token count */}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab !== 'prompt' && (
                            <div className="flex items-center justify-center h-full text-gray-400">
                                功能开发中...
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50">
                        {/* Only show save button for prompt tab for now */}
                        {activeTab === 'prompt' && (
                            <button
                                onClick={handleSave}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors font-medium"
                            >
                                <Settings className="w-4 h-4" />
                                <span>编辑</span> {/* The image shows "编辑" (Edit) but it seems to be a save/confirm action or maybe it toggles edit mode? The image shows it green. Let's assume it saves/applies. */}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
