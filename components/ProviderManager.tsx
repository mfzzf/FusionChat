import { useState } from 'react';
import { Plus, MoreHorizontal, Star, KeyRound, Cpu, Trash2, RefreshCw, Search, Check, Edit2 } from 'lucide-react';
import type { ProviderConfig, ProviderType, ModelConfig } from '@/types';
import { PRESET_MODELS } from '@/hooks/useProviders';
import { fetchOpenAIModels } from '@/lib/openai';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import anthropicIcon from '@/assets/anthropic.svg';
import geminiIcon from '@/assets/gemini-color.svg';
import openaiIcon from '@/assets/openai.svg';
import { useTranslation } from '@/lib/i18n';

const PROVIDER_TYPE_OPTIONS: { value: ProviderType; label: string; desc: string; icon: React.ReactNode; color: string }[] = [
  { value: 'openai', label: 'OpenAI', desc: '使用 chat.completions 接口', icon: <img src={openaiIcon} className="w-4 h-4" alt="OpenAI" />, color: 'text-emerald-400' },
  { value: 'openai-responses', label: 'OpenAI Responses', desc: '使用 responses.create 接口', icon: <img src={openaiIcon} className="w-4 h-4" alt="OpenAI" />, color: 'text-emerald-400' },
  { value: 'claude', label: 'Anthropic Claude', desc: '使用 @anthropic-ai/sdk 的 messages API', icon: <img src={anthropicIcon} className="w-4 h-4" alt="Anthropic" />, color: 'text-orange-400' },
  { value: 'gemini', label: 'Google Gemini', desc: '使用 @google/genai 的 models API', icon: <img src={geminiIcon} className="w-4 h-4" alt="Gemini" />, color: 'text-blue-400' },
];

interface ProviderManagerProps {
  providers: ProviderConfig[];
  onAddProvider: (provider: Omit<ProviderConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateProvider: (id: string, updates: Partial<Omit<ProviderConfig, 'id' | 'createdAt'>>) => void;
  onRemoveProvider: (id: string) => void;
  onSetDefaultProvider: (id: string) => void;
  onAddModel: (providerId: string, model: Omit<ModelConfig, 'id'>) => void;
  onUpdateModel: (providerId: string, modelId: string, updates: Partial<Omit<ModelConfig, 'id'>>) => void;
  onRemoveModel: (providerId: string, modelId: string) => void;
  onSetDefaultModel: (providerId: string, modelId: string) => void;
  activeProviderId?: string;
  onActiveProviderChange?: (id?: string) => void;
}

interface DraftProvider {
  name: string;
  type: ProviderType;
  apiKey: string;
  baseUrl: string;
  description: string;
  isDefault: boolean;
  models: ModelConfig[];
}

export function ProviderManager(props: ProviderManagerProps) {
  const {
    providers,
    onAddProvider,
    onUpdateProvider,
    onRemoveProvider,
    onAddModel,
    onUpdateModel,
    onRemoveModel,
    onSetDefaultModel,
    activeProviderId,
    onActiveProviderChange,
  } = props;

  const { t } = useTranslation();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftProvider | null>(null);
  const [showModelManager, setShowModelManager] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [editingModel, setEditingModel] = useState<ModelConfig | null>(null);

  // 如果没有选中任何供应商，且有供应商列表，默认选中第一个
  const selectedProviderId = activeProviderId || (providers.length > 0 ? providers[0].id : undefined);
  const selectedProvider = providers.find((p) => p.id === selectedProviderId);

  const isEditingNew = editingId === '__new__';

  const startCreate = () => {
    setEditingId('__new__');
    setDraft({
      name: '',
      type: 'openai',
      apiKey: '',
      baseUrl: '',
      description: '',
      isDefault: providers.length === 0,
      models: PRESET_MODELS['openai'].map(m => ({ ...m })),
    });
  };

  const startEdit = (provider: ProviderConfig) => {
    setEditingId(provider.id);
    setDraft({
      name: provider.name,
      type: provider.type,
      apiKey: provider.apiKey,
      baseUrl: provider.baseUrl || '',
      description: provider.description || '',
      isDefault: provider.isDefault || false,
      models: provider.models || [],
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveDraft = () => {
    if (!draft || !draft.name || !draft.type || !draft.apiKey) return;

    if (isEditingNew) {
      onAddProvider({
        name: draft.name,
        type: draft.type,
        apiKey: draft.apiKey,
        baseUrl: draft.baseUrl || undefined,
        description: draft.description || undefined,
        isDefault: draft.isDefault,
        models: draft.models,
      });
    } else if (editingId) {
      onUpdateProvider(editingId, {
        name: draft.name,
        type: draft.type,
        apiKey: draft.apiKey,
        baseUrl: draft.baseUrl || undefined,
        description: draft.description || undefined,
        isDefault: draft.isDefault,
        models: draft.models,
      });
    }
    cancelEdit();
  };

  const handleTypeChange = (type: ProviderType) => {
    setDraft((d) => ({
      ...(d ?? {
        name: '',
        type: 'openai',
        apiKey: '',
        baseUrl: '',
        description: '',
        isDefault: false,
        models: [],
      }),
      type,
      models: PRESET_MODELS[type].map(m => ({ ...m })),
    }));
  };

  const fetchModels = async () => {
    if (!selectedProvider) return;
    if (selectedProvider.type !== 'openai' && selectedProvider.type !== 'openai-responses') {
      toast.error(t.provider.fetchError);
      return;
    }

    setIsFetching(true);
    try {
      const models = await fetchOpenAIModels(selectedProvider);
      setFetchedModels(models);
      toast.success(`${t.provider.fetchSuccess} ${models.length} ${t.provider.modelCount}`);
    } catch (error) {
      toast.error(t.provider.fetchError, error instanceof Error ? error.message : t.common.error);
    } finally {
      setIsFetching(false);
    }
  };

  const handleAddModel = (modelId: string) => {
    if (!selectedProvider) return;
    onAddModel(selectedProvider.id, {
      name: modelId,
      modelId: modelId,
      isDefault: false,
    });
    toast.success(`${t.provider.modelAdded} ${modelId}`);
  };

  const disabledSave = !draft || !draft.name || !draft.type || !draft.apiKey;

  // 渲染编辑表单
  if (editingId || isEditingNew) {
    return (
      <div className="h-full flex flex-col p-6 max-w-3xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {isEditingNew ? t.provider.newProvider : t.provider.editProvider}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              {t.provider.configSavedLocally}
            </p>
          </div>
          <button
            className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors"
            onClick={cancelEdit}
          >
            {t.common.cancel}
          </button>
        </div>

        <form
          className="space-y-5 overflow-y-auto custom-scrollbar pr-2 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!disabledSave) saveDraft();
          }}
        >
          {/* 基本信息 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 text-sm text-gray-700">{t.provider.displayName}</label>
              <input
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                placeholder="例如：OpenAI 主账号"
                value={draft?.name || ''}
                onChange={(e) => setDraft((d) => ({ ...d!, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block mb-2 text-sm text-gray-700">{t.provider.providerType}</label>
              <select
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                value={draft?.type || 'openai'}
                onChange={(e) => handleTypeChange(e.target.value as ProviderType)}
              >
                {PROVIDER_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* API Key */}
          <div>
            <label className="block mb-2 text-sm text-gray-700 flex items-center gap-2">
              <KeyRound size={14} />
              {t.provider.apiKey}
            </label>
            <input
              type="password"
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
              placeholder={t.provider.apiKey}
              value={draft?.apiKey || ''}
              onChange={(e) => setDraft((d) => ({ ...d!, apiKey: e.target.value }))}
            />
            <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs text-amber-800 flex items-start gap-2">
                <span className="text-amber-600 font-bold">⚠️</span>
                <span>
                  <strong>{t.provider.apiKeyWarning.split('：')[0]}：</strong>{t.provider.apiKeyWarning.split('：')[1]}
                </span>
              </p>
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="block mb-2 text-sm text-gray-700">{t.provider.baseUrl}</label>
            <input
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
              placeholder={t.provider.baseUrlPlaceholder}
              value={draft?.baseUrl || ''}
              onChange={(e) => setDraft((d) => ({ ...d!, baseUrl: e.target.value }))}
            />
          </div>

          {/* 备注 */}
          <div>
            <label className="block mb-2 text-sm text-gray-700">{t.provider.providerDescription}</label>
            <textarea
              rows={2}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all resize-none"
              placeholder={t.provider.descriptionPlaceholder}
              value={draft?.description || ''}
              onChange={(e) => setDraft((d) => ({ ...d!, description: e.target.value }))}
            />
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border border-gray-300 bg-white text-violet-500 focus:ring-violet-500"
                checked={draft?.isDefault || false}
                onChange={(e) => setDraft((d) => ({ ...d!, isDefault: e.target.checked }))}
              />
              {t.provider.setAsDefault}
            </label>
            <button
              type="submit"
              disabled={disabledSave}
              className={`px-6 py-2 text-sm rounded-xl font-medium transition-all duration-200 ${disabledSave
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-violet-500 to-purple-500 text-white hover:from-violet-600 hover:to-purple-600 shadow-lg shadow-violet-500/25'
                }`}
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 h-full p-6">
      {/* 顶部标题区 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{t.provider.title}</h2>
          <p className="text-sm text-gray-500 mt-1">
            {t.provider.description}
          </p>
          <p className="text-xs text-amber-600 mt-1 bg-amber-50 px-2 py-1 rounded inline-block">
            ⚠️ API Key 仅存储在您的浏览器本地，请勿在公共设备上使用
          </p>
        </div>
        <button
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl bg-gradient-to-r from-violet-500 to-purple-500 text-white hover:from-violet-600 hover:to-purple-600 transition-all duration-200 shadow-lg shadow-violet-500/25"
        >
          <Plus size={16} />
          {t.provider.addProvider}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 flex-1 min-h-0">
        {/* 左侧列表 */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-4 flex flex-col min-h-0 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-gray-700">{t.provider.providerList}</span>
            <span className="text-xs text-gray-500">{providers.length} {t.provider.providerCount}</span>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
            {providers.length === 0 ? (
              <div className="text-sm text-gray-500 py-12 text-center">
                <Cpu className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <p>{t.provider.noProviders}</p>
                <p className="text-xs mt-1">{t.provider.noProvidersHint}</p>
              </div>
            ) : (
              providers.map((p) => {
                const typeMeta = PROVIDER_TYPE_OPTIONS.find((t) => t.value === p.type);
                const isActive = selectedProviderId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`group flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all duration-200 ${isActive
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500/30'
                      : 'border-gray-200 bg-white hover:bg-gray-50 hover:border-gray-300'
                      }`}
                    onClick={() => onActiveProviderChange?.(p.id)}
                  >
                    {/* 图标 */}
                    <div className={`p-2 rounded-lg bg-white border border-gray-100 ${typeMeta?.color}`}>
                      {typeMeta?.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 truncate">{p.name}</span>
                        {p.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-yellow-300 px-1.5 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/30">
                            <Star size={10} className="fill-yellow-300" />
                            {t.provider.default}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-gray-500 flex items-center gap-2">
                        <span>{typeMeta?.label}</span>
                        <span className="text-gray-600">|</span>
                        <span>{p.models?.length || 0} {t.provider.modelCount}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 右侧详情 */}
        <div className="lg:col-span-3 bg-white border border-gray-200 rounded-2xl p-6 flex flex-col overflow-hidden shadow-sm">
          {selectedProvider ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedProvider.name}
                  </h3>
                  <button
                    onClick={() => startEdit(selectedProvider)}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-xs text-gray-500">API Key</span>
                    <span className="text-xs font-mono text-gray-900">
                      {selectedProvider.apiKey.slice(0, 8)}...{selectedProvider.apiKey.slice(-4)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="text-xs text-gray-500">Base URL</span>
                    <span className="text-xs font-mono text-gray-900 truncate max-w-[150px]">
                      {selectedProvider.baseUrl || t.provider.default}
                    </span>
                  </div>
                </div>
              </div>

              {/* 模型列表 */}
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-700">{t.provider.modelList}</span>
                  <button
                    onClick={() => setShowModelManager(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors"
                  >
                    <Search size={12} />
                    {t.provider.manageModels}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                  {selectedProvider.models.map((model) => (
                    <div
                      key={model.id}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${model.isDefault
                        ? 'border-violet-500/30 bg-violet-50'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                    >
                      <Cpu className={`w-4 h-4 ${model.isDefault ? 'text-violet-500' : 'text-gray-500'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{model.name}</span>
                          {model.isDefault && (
                            <span className="text-[10px] text-violet-600 px-1.5 py-0.5 rounded bg-violet-100">
                              {t.provider.default}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">{model.modelId}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        {!model.isDefault && (
                          <button
                            onClick={() => onSetDefaultModel(selectedProvider.id, model.id)}
                            className="px-2 py-1 text-xs text-gray-500 hover:text-violet-600 hover:bg-violet-50 rounded transition-colors"
                          >
                            {t.provider.setAsDefaultModel}
                          </button>
                        )}
                        <button
                          onClick={() => setEditingModel(model)}
                          className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => onRemoveModel(selectedProvider.id, model.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 底部操作栏 */}
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => startEdit(selectedProvider)}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  {t.provider.editProviderConfig}
                </button>
                <button
                  onClick={() => onRemoveProvider(selectedProvider.id)}
                  className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                >
                  {t.provider.deleteProvider}
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
              <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                <Cpu className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-sm">{t.provider.noProviders}</p>
              <p className="text-xs mt-1">{t.provider.noProvidersHint}</p>
            </div>
          )}
        </div>
      </div>

      {/* 模型管理弹窗 */}
      <Modal
        isOpen={showModelManager}
        onClose={() => setShowModelManager(false)}
        title={t.provider.manageModels}
        description={`${t.provider.manageModels} ${selectedProvider?.name}`}
        size="2xl"
      >
        <div className="flex flex-col h-[600px]">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">
              {t.provider.noModels}
            </p>
            <button
              onClick={fetchModels}
              disabled={isFetching}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
              {isFetching ? t.provider.fetching : t.provider.fetchOnlineModels}
            </button>
          </div>

          {/* 自定义模型添加 */}
          <div className="flex items-center gap-2 mb-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <input
              className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 outline-none focus:border-violet-500 transition-all"
              placeholder={t.provider.customModelPlaceholder}
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && modelSearch) {
                  handleAddModel(modelSearch);
                  setModelSearch('');
                }
              }}
            />
            <button
              onClick={() => {
                if (modelSearch) {
                  handleAddModel(modelSearch);
                  setModelSearch('');
                }
              }}
              disabled={!modelSearch}
              className="px-4 py-2 text-sm font-medium text-white bg-violet-500 hover:bg-violet-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t.provider.addModel}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar border border-gray-200 rounded-xl p-2 space-y-1">
            {fetchedModels.length > 0 ? (
              fetchedModels.map((modelId) => {
                const isAdded = selectedProvider?.models.some(m => m.modelId === modelId);
                return (
                  <div key={modelId} className="flex items-center justify-between px-3 py-2 hover:bg-gray-50 rounded-lg group">
                    <span className="text-sm text-gray-900">{modelId}</span>
                    {isAdded ? (
                      <span className="text-xs text-green-600 flex items-center gap-1">
                        <Check size={12} />
                        {t.provider.modelAdded}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleAddModel(modelId)}
                        className="px-3 py-1 text-xs bg-violet-50 text-violet-600 rounded-lg hover:bg-violet-100 transition-all"
                      >
                        {t.provider.addModel}
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 text-gray-500 text-sm">
                <Cpu className="w-8 h-8 mx-auto mb-3 text-gray-400" />
                <p>{t.provider.noModels}</p>
                <p className="text-xs mt-1">{t.provider.fetchOnlineModels}</p>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* 编辑模型弹窗 */}
      {editingModel && (
        <Modal
          isOpen={!!editingModel}
          onClose={() => setEditingModel(null)}
          title={t.common.edit}
          size="sm"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (selectedProvider && editingModel) {
                onUpdateModel(selectedProvider.id, editingModel.id, {
                  name: editingModel.name,
                  modelId: editingModel.modelId,
                });
                setEditingModel(null);
                toast.success(t.provider.modelUpdated);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block mb-2 text-sm text-gray-700">{t.provider.displayName}</label>
              <input
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                value={editingModel.name}
                onChange={(e) => setEditingModel({ ...editingModel, name: e.target.value })}
                placeholder="GPT-4o"
                autoFocus
              />
            </div>
            <div>
              <label className="block mb-2 text-sm text-gray-700">{t.provider.customModelId}</label>
              <input
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
                value={editingModel.modelId}
                onChange={(e) => setEditingModel({ ...editingModel, modelId: e.target.value })}
                placeholder="gpt-4o"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingModel(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-violet-500 hover:bg-violet-600 rounded-xl transition-colors"
              >
                {t.common.save}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
