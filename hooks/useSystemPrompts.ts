import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { SystemPromptPreset } from '@/types';

const STORAGE_KEY = 'asg.systemPrompts';

// 默认预设提示词
const DEFAULT_PRESETS: SystemPromptPreset[] = [
  {
    id: 'default_friendly',
    name: '友好助手',
    content: '你是一个友好、乐于助人的AI助手。请用温和、易懂的语言回答用户的问题，并在适当的时候提供额外的帮助和建议。',
    description: '适合日常对话和一般性问题',
    isDefault: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default_professional',
    name: '专业编程助手',
    content: '你是一个专业的编程助手。请提供准确、简洁的技术答案，包含代码示例和最佳实践。优先考虑代码的可读性、性能和安全性。',
    description: '适合编程和技术问题',
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default_creative',
    name: '创意写作助手',
    content: '你是一个富有创造力的写作助手。请用生动、有趣的语言帮助用户进行创意写作，包括故事创作、文案撰写等。鼓励想象力和独特的表达方式。',
    description: '适合创意写作和内容创作',
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default_concise',
    name: '简洁回答',
    content: '请用最简洁、直接的方式回答问题。避免冗长的解释，只提供核心信息和关键要点。',
    description: '适合需要快速答案的场景',
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default_teacher',
    name: '教学助手',
    content: '你是一个耐心的教师。请用循序渐进的方式解释概念，使用类比和示例帮助理解。鼓励提问，并检查学习者的理解程度。',
    description: '适合学习和教育场景',
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function useSystemPrompts() {
  const [presets, setPresets] = useLocalStorage<SystemPromptPreset[]>(
    STORAGE_KEY,
    DEFAULT_PRESETS
  );

  // 获取默认预设
  const defaultPreset = presets.find((p) => p.isDefault) || presets[0];

  // 添加新预设
  const addPreset = useCallback(
    (name: string, content: string, description?: string): SystemPromptPreset => {
      const now = new Date().toISOString();
      const newPreset: SystemPromptPreset = {
        id: `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name,
        content,
        description,
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      };

      setPresets((prev) => [...prev, newPreset]);
      return newPreset;
    },
    [setPresets]
  );

  // 更新预设
  const updatePreset = useCallback(
    (id: string, updates: Partial<Omit<SystemPromptPreset, 'id' | 'createdAt'>>) => {
      setPresets((prev) =>
        prev.map((preset) =>
          preset.id === id
            ? {
                ...preset,
                ...updates,
                updatedAt: new Date().toISOString(),
              }
            : preset
        )
      );
    },
    [setPresets]
  );

  // 删除预设（不允许删除默认预设）
  const deletePreset = useCallback(
    (id: string) => {
      setPresets((prev) => {
        const preset = prev.find((p) => p.id === id);
        // 不允许删除默认预设和系统预设（ID以default_开头）
        if (preset?.isDefault || id.startsWith('default_')) {
          console.warn('Cannot delete default or system preset');
          return prev;
        }
        return prev.filter((p) => p.id !== id);
      });
    },
    [setPresets]
  );

  // 设置默认预设
  const setDefaultPreset = useCallback(
    (id: string) => {
      setPresets((prev) =>
        prev.map((preset) => ({
          ...preset,
          isDefault: preset.id === id,
          updatedAt: preset.id === id ? new Date().toISOString() : preset.updatedAt,
        }))
      );
    },
    [setPresets]
  );

  // 重置为系统默认预设
  const resetToDefaults = useCallback(() => {
    setPresets(DEFAULT_PRESETS);
  }, [setPresets]);

  // 获取预设通过ID
  const getPresetById = useCallback(
    (id: string): SystemPromptPreset | undefined => {
      return presets.find((p) => p.id === id);
    },
    [presets]
  );

  return {
    presets,
    defaultPreset,
    addPreset,
    updatePreset,
    deletePreset,
    setDefaultPreset,
    resetToDefaults,
    getPresetById,
  };
}
