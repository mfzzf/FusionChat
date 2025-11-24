import { useState, useRef } from 'react';
import { Menu, LogOut, Settings2, ChevronsUpDown } from 'lucide-react';
import type { ProviderConfig, ModelConfig, ModelParameters } from '@/types';
import { ModelSwitcherModal } from '@/components/ui/ModelSwitcherModal';
import { ParamsPanel } from '@/components/chat/ParamsPanel';

interface HeaderProps {
  onToggleSidebar: () => void;
  providers: ProviderConfig[];
  activeProvider?: ProviderConfig;
  activeModel?: ModelConfig;
  onProviderChange: (id: string) => void;
  onModelChange: (id: string) => void;
  onNavigateToProviders: () => void;
  // 参数面板相关
  sessionParams: ModelParameters;
  onParamsChange: (params: Partial<ModelParameters>) => void;
  onParamsReset: () => void;
  isGenerating?: boolean;
}

export function Header({
  onToggleSidebar,
  providers,
  activeProvider,
  activeModel,
  onProviderChange,
  onModelChange,
  onNavigateToProviders,
  sessionParams,
  onParamsChange,
  onParamsReset,
  isGenerating,
}: HeaderProps) {
  const [isModelSwitcherOpen, setIsModelSwitcherOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <header className="h-14 flex items-center justify-between px-4 flex-none bg-white w-full z-10 border-b border-gray-100">
      <div className="flex items-center gap-3">
        {/* 侧边栏切换按钮 */}
        <button
          onClick={onToggleSidebar}
          className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
        >
          <Menu size={20} />
        </button>

        {/* 模型切换器 */}
        <div className="relative">
          {providers.length > 0 ? (
            <>
              <button
                ref={triggerRef}
                onClick={() => setIsModelSwitcherOpen(!isModelSwitcherOpen)}
                disabled={isGenerating}
                className={`
                  flex items-center gap-2 px-3 py-1.5 rounded-lg
                  hover:bg-gray-100 transition-all duration-200
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {/* Model Icon (Optional, using a generic one or provider specific) */}
                {/* <div className="w-6 h-6 rounded bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                  {activeModel?.name?.[0] || 'A'}
                </div> */}

                <div className="flex flex-col items-start">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <span>{activeModel?.name || '选择模型'}</span>
                    <span className="text-gray-300">|</span>
                    <span className="text-gray-500 font-normal">{activeProvider?.name || '未选择'}</span>
                    <ChevronsUpDown className="w-3 h-3 text-gray-400" />
                  </div>
                </div>
              </button>

              <ModelSwitcherModal
                isOpen={isModelSwitcherOpen}
                onClose={() => setIsModelSwitcherOpen(false)}
                providers={providers}
                activeProvider={activeProvider}
                activeModel={activeModel}
                onProviderChange={onProviderChange}
                onModelChange={onModelChange}
                triggerRef={triggerRef}
              />
            </>
          ) : (
            <button
              onClick={onNavigateToProviders}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 text-sm hover:bg-blue-100 transition-colors"
            >
              <Settings2 size={16} />
              <span>配置供应商</span>
            </button>
          )}
        </div>
      </div>

      {/* 右侧操作区 */}
      <div className="flex items-center gap-2">
        {/* 参数面板 */}
        {activeProvider && (
          <ParamsPanel
            params={sessionParams}
            providerType={activeProvider.type}
            onChange={onParamsChange}
            onReset={onParamsReset}
            disabled={isGenerating}
          />
        )}

        <button className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-200">
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
