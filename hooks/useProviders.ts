import { useCallback, useMemo, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { ProviderConfig, ProviderType, ModelConfig } from '@/types';

const STORAGE_KEY = 'asg.providers';

// 预设的常用模型列表
export const PRESET_MODELS: Record<ProviderType, ModelConfig[]> = {
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o', modelId: 'gpt-4o', isDefault: true },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', modelId: 'gpt-4o-mini' },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', modelId: 'gpt-4-turbo' },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', modelId: 'gpt-3.5-turbo' },
  ],
  'openai-responses': [
    { id: 'gpt-4o', name: 'GPT-4o', modelId: 'gpt-4o', isDefault: true },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', modelId: 'gpt-4o-mini' },
  ],
  claude: [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', modelId: 'claude-sonnet-4-20250514', isDefault: true },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', modelId: 'claude-3-5-sonnet-20241022' },
    { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', modelId: 'claude-3-5-haiku-20241022' },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', modelId: 'claude-3-opus-20240229' },
  ],
  gemini: [
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', modelId: 'gemini-2.0-flash', isDefault: true },
    { id: 'gemini-2.0-flash-lite', name: 'Gemini 2.0 Flash Lite', modelId: 'gemini-2.0-flash-lite' },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', modelId: 'gemini-1.5-pro' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', modelId: 'gemini-1.5-flash' },
  ],
};

// 数据迁移：将旧格式的 provider 转换为新格式
function migrateProvider(provider: ProviderConfig & { defaultModel?: string; params?: unknown }): ProviderConfig {
  // 如果已经有 models 字段，说明已经是新格式
  if (provider.models && Array.isArray(provider.models) && provider.models.length > 0) {
    return provider;
  }

  // 旧格式迁移：使用 defaultModel 创建一个模型
  const defaultModelId = provider.defaultModel || PRESET_MODELS[provider.type]?.[0]?.modelId;
  const presetModels = PRESET_MODELS[provider.type] || [];

  // 尝试匹配预设模型或创建自定义模型
  let models: ModelConfig[] = [];
  if (defaultModelId) {
    const preset = presetModels.find(m => m.modelId === defaultModelId);
    if (preset) {
      models = [{ ...preset, isDefault: true }];
    } else {
      models = [{
        id: defaultModelId,
        name: defaultModelId,
        modelId: defaultModelId,
        isDefault: true,
      }];
    }
  } else {
    // 使用第一个预设模型
    models = presetModels.length > 0 ? [{ ...presetModels[0], isDefault: true }] : [];
  }

  // 删除旧字段，添加新字段
  const { defaultModel: _, params: __, ...rest } = provider;
  return {
    ...rest,
    models,
  };
}

export function useProviders() {
  const [providers, setProviders] = useLocalStorage<ProviderConfig[]>(STORAGE_KEY, []);
  const [activeProviderId, setActiveProviderId] = useLocalStorage<string | undefined>('asg.activeProviderId', undefined);
  const [activeModelId, setActiveModelId] = useLocalStorage<string | undefined>('asg.activeModelId', undefined);

  // 数据迁移
  useEffect(() => {
    if (providers.length > 0) {
      const needsMigration = providers.some(
        (p) => !p.models || !Array.isArray(p.models) || p.models.length === 0
      );
      if (needsMigration) {
        const migratedProviders = providers.map(migrateProvider);
        setProviders(migratedProviders);
      }
    }
  }, [providers, setProviders]);

  // 获取当前活跃的供应商
  const activeProvider = useMemo(() => {
    if (!providers.length) return undefined;
    return (
      providers.find((p) => p.id === activeProviderId) ||
      providers.find((p) => p.isDefault) ||
      providers[0]
    );
  }, [providers, activeProviderId]);

  // 获取当前活跃的模型
  const activeModel = useMemo(() => {
    if (!activeProvider?.models?.length) return undefined;
    return (
      activeProvider.models.find((m) => m.id === activeModelId) ||
      activeProvider.models.find((m) => m.isDefault) ||
      activeProvider.models[0]
    );
  }, [activeProvider, activeModelId]);

  // 初始化时设置默认活跃供应商和模型
  useEffect(() => {
    if (!providers.length) return;
    if (!activeProviderId) {
      const defaultProvider = providers.find((p) => p.isDefault) || providers[0];
      setActiveProviderId(defaultProvider.id);

      // 设置默认模型
      const defaultModel = defaultProvider.models?.find((m) => m.isDefault) || defaultProvider.models?.[0];
      if (defaultModel) {
        setActiveModelId(defaultModel.id);
      }
    }
  }, [providers, activeProviderId, setActiveProviderId, setActiveModelId]);

  // 当供应商改变时，自动选择该供应商的默认模型
  useEffect(() => {
    if (activeProvider) {
      const currentModelBelongsToProvider = activeProvider.models?.some((m) => m.id === activeModelId);
      if (!currentModelBelongsToProvider) {
        const defaultModel = activeProvider.models?.find((m) => m.isDefault) || activeProvider.models?.[0];
        setActiveModelId(defaultModel?.id);
      }
    }
  }, [activeProvider, activeModelId, setActiveModelId]);

  // 添加供应商
  const addProvider = useCallback(
    (provider: Omit<ProviderConfig, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newProvider: ProviderConfig = {
        ...provider,
        id: `prov_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        models: provider.models || PRESET_MODELS[provider.type] || [],
        createdAt: now,
        updatedAt: now,
      };

      setProviders((prev) => {
        let next = [...prev, newProvider];
        // 如果是第一个供应商，设为默认
        if (next.length === 1) {
          next[0].isDefault = true;
        }
        // 如果新供应商设为默认，取消其他供应商的默认状态
        if (newProvider.isDefault) {
          next = next.map((p) =>
            p.id === newProvider.id ? p : { ...p, isDefault: false }
          );
        }
        return next;
      });

      // 设置为活跃供应商
      setActiveProviderId(newProvider.id);
      const defaultModel = newProvider.models?.find((m) => m.isDefault) || newProvider.models?.[0];
      if (defaultModel) {
        setActiveModelId(defaultModel.id);
      }
      return newProvider;
    },
    [setProviders, setActiveModelId, setActiveProviderId]
  );

  // 更新供应商
  const updateProvider = useCallback(
    (id: string, updates: Partial<Omit<ProviderConfig, 'id' | 'createdAt'>>) => {
      setProviders((prev) => {
        let next = prev.map((p) => {
          if (p.id === id) {
            return {
              ...p,
              ...updates,
              updatedAt: new Date().toISOString(),
            };
          }
          return p;
        });

        // 如果更新的供应商设为默认，取消其他供应商的默认状态
        if (updates.isDefault) {
          next = next.map((p) => (p.id === id ? p : { ...p, isDefault: false }));
        }

        return next;
      });
    },
    [setProviders]
  );

  // 删除供应商
  const removeProvider = useCallback(
    (id: string) => {
      setProviders((prev) => {
        const next = prev.filter((p) => p.id !== id);
        // 如果删除的是默认供应商，将第一个设为默认
        const deletedProvider = prev.find((p) => p.id === id);
        if (deletedProvider?.isDefault && next.length > 0) {
          next[0].isDefault = true;
        }
        return next;
      });

      // 如果删除的是当前活跃供应商，切换到其他供应商
      if (activeProviderId === id) {
        const remaining = providers.filter((p) => p.id !== id);
        setActiveProviderId(remaining[0]?.id);
      }
    },
    [setProviders, activeProviderId, providers, setActiveProviderId]
  );

  // 设置默认供应商
  const setDefaultProvider = useCallback(
    (id: string) => {
      setProviders((prev) =>
        prev.map((p) => ({ ...p, isDefault: p.id === id }))
      );
    },
    [setProviders]
  );

  // 添加模型到供应商
  const addModelToProvider = useCallback(
    (providerId: string, model: Omit<ModelConfig, 'id'>) => {
      const newModel: ModelConfig = {
        ...model,
        id: `model_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };

      setProviders((prev) =>
        prev.map((p) => {
          if (p.id === providerId) {
            const models = [...(p.models || []), newModel];
            // 如果是第一个模型或设为默认，更新默认状态
            if (models.length === 1 || newModel.isDefault) {
              return {
                ...p,
                models: models.map((m) => ({
                  ...m,
                  isDefault: newModel.isDefault ? m.id === newModel.id : m.isDefault,
                })),
                updatedAt: new Date().toISOString(),
              };
            }
            return { ...p, models, updatedAt: new Date().toISOString() };
          }
          return p;
        })
      );

      return newModel;
    },
    [setProviders]
  );

  // 更新模型
  const updateModel = useCallback(
    (providerId: string, modelId: string, updates: Partial<Omit<ModelConfig, 'id'>>) => {
      setProviders((prev) =>
        prev.map((p) => {
          if (p.id === providerId) {
            let models = p.models.map((m) => {
              if (m.id === modelId) {
                return { ...m, ...updates };
              }
              return m;
            });
            // 如果设为默认，取消其他模型的默认状态
            if (updates.isDefault) {
              models = models.map((m) => ({
                ...m,
                isDefault: m.id === modelId,
              }));
            }
            return { ...p, models, updatedAt: new Date().toISOString() };
          }
          return p;
        })
      );
    },
    [setProviders]
  );

  // 删除模型
  const removeModel = useCallback(
    (providerId: string, modelId: string) => {
      setProviders((prev) =>
        prev.map((p) => {
          if (p.id === providerId) {
            const models = p.models.filter((m) => m.id !== modelId);
            // 如果删除的是默认模型，将第一个设为默认
            const deletedModel = p.models.find((m) => m.id === modelId);
            if (deletedModel?.isDefault && models.length > 0) {
              models[0].isDefault = true;
            }
            return { ...p, models, updatedAt: new Date().toISOString() };
          }
          return p;
        })
      );

      // 如果删除的是当前活跃模型，切换到其他模型
      if (activeModelId === modelId && activeProvider) {
        const remaining = activeProvider.models.filter((m) => m.id !== modelId);
        setActiveModelId(remaining[0]?.id);
      }
    },
    [setProviders, activeModelId, activeProvider, setActiveModelId]
  );

  // 设置默认模型
  const setDefaultModel = useCallback(
    (providerId: string, modelId: string) => {
      setProviders((prev) =>
        prev.map((p) => {
          if (p.id === providerId) {
            return {
              ...p,
              models: p.models.map((m) => ({
                ...m,
                isDefault: m.id === modelId,
              })),
              updatedAt: new Date().toISOString(),
            };
          }
          return p;
        })
      );
    },
    [setProviders]
  );

  // 获取按类型分组的供应商
  const providersByType = useMemo(() => {
    const grouped: Record<ProviderType, ProviderConfig[]> = {
      openai: [],
      'openai-responses': [],
      claude: [],
      gemini: [],
    };

    providers.forEach((p) => {
      grouped[p.type].push(p);
    });

    return grouped;
  }, [providers]);

  // 测试供应商连接（暂时只做基本验证）
  const testConnection = useCallback(
    async (id: string): Promise<{ success: boolean; message: string }> => {
      const provider = providers.find((p) => p.id === id);
      if (!provider) {
        return { success: false, message: '供应商不存在' };
      }

      if (!provider.apiKey) {
        return { success: false, message: 'API Key 未配置' };
      }

      // TODO: 实际测试连接
      return { success: true, message: '配置有效（未进行实际连接测试）' };
    },
    [providers]
  );

  return {
    providers,
    setProviders,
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
    providersByType,
    testConnection,
    hasProviders: providers.length > 0,
    presetModels: PRESET_MODELS,
  };
}
