import { MessageSquare, Sparkles, Zap, Shield, ArrowRight } from 'lucide-react';

interface EmptyStateProps {
  hasProvider: boolean;
  onNavigateToProviders?: () => void;
}

export function EmptyState({ hasProvider, onNavigateToProviders }: EmptyStateProps) {
  if (!hasProvider) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-4">
        <div className="w-20 h-20 bg-gradient-to-br from-violet-500/20 to-purple-500/20 rounded-3xl flex items-center justify-center mb-6 border border-violet-500/20">
          <Shield size={36} className="text-violet-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">开始配置</h2>
        <p className="text-gray-400 text-sm max-w-md mb-8 leading-relaxed">
          在开始对话前，请先配置至少一个 AI 供应商。
          <br />
          支持 OpenAI、Claude、Gemini 等主流服务。
        </p>
        <button
          onClick={onNavigateToProviders}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-500 text-white rounded-xl font-medium
                     hover:from-violet-600 hover:to-purple-600 transition-all duration-200 shadow-lg shadow-violet-500/25"
        >
          配置供应商
          <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4 pb-32">
      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm">
        <MessageSquare size={32} className="text-gray-800" />
      </div>
      <h2 className="text-2xl font-semibold text-gray-900 mb-6">你好！有什么可以帮你的吗？</h2>
      
      {/* Action suggestions (Visual only for now) */}
      <div className="flex gap-4 mt-4">
        <button className="p-3 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 transition-all">
          <Sparkles size={20} />
        </button>
        <button className="p-3 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 transition-all">
          <Zap size={20} />
        </button>
        <button className="p-3 rounded-2xl bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 transition-all">
          <Shield size={20} />
        </button>
      </div>
    </div>
  );
}

