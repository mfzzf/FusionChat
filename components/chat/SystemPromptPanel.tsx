import { useState } from 'react';
import { PromptSettingsModal } from './PromptSettingsModal';
import type { SystemPromptPreset } from '@/types';

interface SystemPromptPanelProps {
  currentPrompt?: string;
  presets: SystemPromptPreset[];
  selectedPresetId?: string;
  onPromptChange: (prompt: string) => void;
  onPresetSelect: (presetId: string) => void;
  onPresetAdd: (name: string, content: string, description?: string) => SystemPromptPreset;
  onPresetUpdate: (id: string, updates: Partial<SystemPromptPreset>) => void;
  onPresetDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
  disabled?: boolean;
}

export function SystemPromptPanel({
  currentPrompt = '',
  presets,
  selectedPresetId,
  onPromptChange,
  onPresetSelect,
  onPresetAdd,
  onPresetUpdate,
  // onPresetDelete, // Not used in the simplified view for now
  // onSetDefault,   // Not used in the simplified view for now
  disabled,
}: SystemPromptPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="px-4 py-2">
        <div
          onClick={() => !disabled && setIsModalOpen(true)}
          className={`
            bg-gray-50 text-gray-600 text-xs leading-relaxed p-3 rounded-lg border border-gray-100 
            cursor-pointer hover:bg-gray-100 transition-colors
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {currentPrompt || '点击设置系统提示词...'}
        </div>
      </div>

      <PromptSettingsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentPrompt={currentPrompt}
        onPromptChange={onPromptChange}
        presets={presets}
        selectedPresetId={selectedPresetId}
        onPresetSelect={onPresetSelect}
        onPresetAdd={onPresetAdd}
        onPresetUpdate={onPresetUpdate}
      />
    </>
  );
}
