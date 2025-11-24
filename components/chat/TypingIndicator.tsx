import anthropicIcon from '@/assets/anthropic.svg';
import geminiIcon from '@/assets/gemini-color.svg';
import openaiIcon from '@/assets/openai.svg';

interface TypingIndicatorProps {
  providerName?: string;
  providerType?: 'openai' | 'openai-responses' | 'claude' | 'gemini';
}

export function TypingIndicator({ providerName, providerType }: TypingIndicatorProps) {
  const getProviderIcon = () => {
    if (!providerType) return null;
    const iconMap: Record<string, string> = {
      'openai': openaiIcon,
      'openai-responses': openaiIcon,
      'claude': anthropicIcon,
      'gemini': geminiIcon,
    };
    return iconMap[providerType];
  };

  const providerIcon = getProviderIcon();

  return (
    <div className="w-full bg-transparent">
      <div className="max-w-3xl px-4 py-6 flex gap-4 md:gap-5">
        <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shadow-sm">
          {providerIcon ? (
            <img src={providerIcon} className="w-5 h-5" alt={providerName} />
          ) : (
            <span className="text-gray-600 text-xs font-bold">
              {(providerName?.[0] || 'A').toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-sm text-gray-900">{providerName || 'AI Assistant'}</span>

          </div>
          <div className="flex items-center gap-1.5 pt-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot" />
          </div>
        </div>
      </div>
    </div>
  );
}
