import React, { useEffect, useRef } from 'react';
import { User, Copy, Check, RotateCcw, Code, FileText } from 'lucide-react';
import type { ChatMessage, ProviderConfig, ModelConfig, MessageContent } from '@/types';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark.css';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { ImageAttachment } from './ImageAttachment';
import anthropicIcon from '@/assets/anthropic.svg';
import geminiIcon from '@/assets/gemini-color.svg';
import openaiIcon from '@/assets/openai.svg';
import { useTranslation } from '@/lib/i18n';
import { extractTextFromContent } from '@/lib/messageUtils';

// Configure marked renderer
const renderer = new marked.Renderer();

renderer.code = function ({ text, lang }: { text: string; lang?: string }) {
  const validLang = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlightedCode = hljs.highlight(text, { language: validLang }).value;
  return `<div class="relative group my-4 rounded-lg overflow-hidden border border-gray-200 bg-gray-900">
    <div class="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700 text-xs text-gray-400">
      <span>${validLang}</span>
      <button class="copy-code-btn hover:text-white transition-colors flex items-center gap-1" data-code="${encodeURIComponent(text)}">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
        复制
      </button>
    </div>
    <pre class="m-0 p-4 overflow-x-auto"><code class="hljs ${validLang} bg-transparent p-0 text-sm font-mono leading-relaxed text-gray-100">${highlightedCode}</code></pre>
  </div>`;
};

// Use hooks to style tables
marked.use({
  hooks: {
    postprocess(html) {
      return html.replace(
        /<table>/g,
        '<div class="overflow-x-auto my-4 border border-gray-200 rounded-lg"><table class="min-w-full divide-y divide-gray-200">'
      ).replace(
        /<\/table>/g,
        '</table></div>'
      ).replace(
        /<thead>/g,
        '<thead class="bg-gray-50">'
      ).replace(
        /<tbody>/g,
        '<tbody class="divide-y divide-gray-200 bg-white">'
      );
    }
  }
});

// Configure katex extensions
const katexInline = {
  name: 'katexInline',
  level: 'inline' as const,
  start(src: string) { return src.indexOf('$'); },
  tokenizer(src: string) {
    const match = src.match(/^\$+([^$\n]+?)\$+/);
    if (match) {
      return {
        type: 'katexInline',
        raw: match[0],
        text: match[1].trim(),
      };
    }
  },
  renderer(token: { text: string }) {
    return katex.renderToString(token.text, { throwOnError: false });
  },
};

const katexBlock = {
  name: 'katexBlock',
  level: 'block' as const,
  start(src: string) { return src.indexOf('\n$$'); },
  tokenizer(src: string) {
    const match = src.match(/^\$\$+\n([^$]+?)\n\$\$+\n/);
    if (match) {
      return {
        type: 'katexBlock',
        raw: match[0],
        text: match[1].trim(),
      };
    }
  },
  renderer(token: { text: string }) {
    return `<div class="my-4 text-center overflow-x-auto">${katex.renderToString(token.text, { throwOnError: false, displayMode: true })}</div>`;
  },
};

marked.use({ extensions: [katexInline, katexBlock] });
marked.setOptions({ renderer });

interface MessageItemProps {
  message: ChatMessage;
  provider?: ProviderConfig;
  model?: ModelConfig;
  onCopy?: (content: string) => void;
  onRetry?: (messageId: string) => void;
}

export function MessageItem({ message, provider, model, onCopy, onRetry }: MessageItemProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = React.useState(false);
  const [showSource, setShowSource] = React.useState(false);
  const [thinkingExpanded, setThinkingExpanded] = React.useState(true);
  const [, forceUpdate] = React.useState({});
  const contentRef = useRef<HTMLDivElement>(null);
  const isUser = message.role === 'user';
  const intervalRef = useRef<number | null>(null);

  // 获取图片
  const getImages = (content: MessageContent) => {
    if (typeof content === 'string') return [];
    return content.images || [];
  };

  const textContent = extractTextFromContent(message.content);
  const images = getImages(message.content);

  // 计算思考时间（秒）
  const getThinkingDuration = () => {
    if (!message.thinkingStartedAt) return 0;
    const endTime = message.thinkingEndedAt || Date.now();
    return (endTime - message.thinkingStartedAt) / 1000;
  };

  // 如果正在思考（有开始时间但没有结束时间），定时刷新显示
  useEffect(() => {
    if (message.thinkingStartedAt && !message.thinkingEndedAt) {
      intervalRef.current = window.setInterval(() => {
        forceUpdate({});
      }, 100); // 每 100ms 更新一次显示

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [message.thinkingStartedAt, message.thinkingEndedAt]);

  const handleCopy = () => {
    if (onCopy) {
      onCopy(textContent);
    } else {
      navigator.clipboard.writeText(textContent);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const handleCodeCopy = (e: Event) => {
      const button = (e.target as HTMLElement).closest('.copy-code-btn');
      if (button) {
        const code = decodeURIComponent(button.getAttribute('data-code') || '');
        navigator.clipboard.writeText(code);

        // Visual feedback
        const originalContent = button.innerHTML;
        button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> ${t.common.copied}`;
        setTimeout(() => {
          button.innerHTML = originalContent;
        }, 2000);
      }
    };

    container.addEventListener('click', handleCodeCopy);
    return () => container.removeEventListener('click', handleCodeCopy);
  }, [textContent, showSource, t.common.copied]);

  // 处理思考内容 - 提取所有思考内容和正常内容
  const processThinkingContent = (text: string) => {
    // 支持多种思考标记格式
    const thinkingPatterns = [
      /<思考>([\s\S]*?)<\/思考>/gi,
      /<thinking>([\s\S]*?)<\/thinking>/gi,
      /<think>([\s\S]*?)<\/think>/gi,
    ];

    let thinkingContent = '';
    let normalContent = text;
    let hasOpenTag = false;
    let hasCloseTag = false;

    // 检查是否有未闭合的标签
    for (const pattern of thinkingPatterns) {
      const openTagPattern = pattern.source.split('>')[0] + '>';
      if (new RegExp(openTagPattern, 'i').test(text)) {
        hasOpenTag = true;
      }
      if (new RegExp(openTagPattern.replace('<', '</'), 'i').test(text)) {
        hasCloseTag = true;
      }
    }

    // 提取所有思考内容
    for (const pattern of thinkingPatterns) {
      let match;
      const regex = new RegExp(pattern);
      while ((match = regex.exec(text)) !== null) {
        thinkingContent += match[1] + '\n';
      }
      // 移除思考标记
      normalContent = normalContent.replace(regex, '');
    }

    return {
      hasThinking: thinkingContent.trim().length > 0,
      thinkingContent: thinkingContent.trim(),
      normalContent: normalContent.trim(),
      isThinking: hasOpenTag && !hasCloseTag, // 检查是否正在思考中（有开始标签但没有结束标签）
    };
  };

  // Parse markdown content
  const contentData = React.useMemo(() => {
    if (isUser || showSource) return null;
    return processThinkingContent(textContent);
  }, [textContent, isUser, showSource]);

  const htmlContent = React.useMemo(() => {
    if (isUser || showSource) return '';
    try {
      const rawHtml = marked.parse(textContent);
      return DOMPurify.sanitize(rawHtml as string);
    } catch (e) {
      console.error('Markdown parsing error:', e);
      return DOMPurify.sanitize(textContent);
    }
  }, [textContent, isUser, showSource]);

  // 获取提供商图标
  const getProviderIcon = () => {
    if (!provider) return null;
    const iconMap: Record<string, string> = {
      'openai': openaiIcon,
      'openai-responses': openaiIcon,
      'claude': anthropicIcon,
      'gemini': geminiIcon,
    };
    return iconMap[provider.type];
  };

  const providerIcon = getProviderIcon();

  return (
    <div className={`w-full group ${isUser ? 'flex justify-end' : ''}`}>
      <div className={`w-full px-4 py-6 flex gap-4 md:gap-5 ${isUser ? 'flex-row-reverse' : ''}`}>
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${isUser
              ? 'bg-gray-200'
              : 'bg-white border border-gray-200 shadow-sm'
              }`}
          >
            {isUser ? (
              <User size={16} className="text-gray-600" />
            ) : providerIcon ? (
              <img src={providerIcon} className="w-5 h-5" alt={provider?.name} />
            ) : (
              <span className="text-gray-600 text-xs font-bold">
                {(message.modelName?.[0] || model?.name?.[0] || 'A').toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className={`flex-1 min-w-0 ${isUser ? 'text-right' : ''}`}>
          {/* Role name */}
          <div className={`flex items-center gap-2 mb-1 ${isUser ? 'justify-end' : ''}`}>
            <span className="font-bold text-sm text-gray-900">
              {isUser ? t.chat.you : (message.modelName || model?.name || provider?.name || 'AI Assistant')}
            </span>
            {!isUser && (
              <>
                <span className="text-gray-300">|</span>
                <span className="text-sm font-medium text-gray-500">
                  {provider?.name || 'Unknown Provider'}
                </span>
              </>
            )}
            <span className="text-xs text-gray-400 ml-1">
              {new Date(message.createdAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          {/* Message content */}
          <div className="space-y-2">
            {/* 图片附件 */}
            {images.length > 0 && (
              <ImageAttachment
                images={images}
                className={isUser ? 'justify-end' : ''}
              />
            )}

            {/* 文本内容 */}
            {textContent && (
              <div
                ref={contentRef}
                className={`
                  max-w-none text-[16px] leading-7 text-gray-900 break-words
                  ${isUser ? 'bg-[#f4f4f4] px-5 py-3 rounded-3xl inline-block text-left whitespace-pre-wrap' : ''}
                `}
              >
                {isUser ? (
                  textContent
                ) : showSource ? (
                  <div className="whitespace-pre-wrap font-mono text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 overflow-x-auto">
                    {textContent}
                  </div>
                ) : contentData && contentData.hasThinking ? (
                  <div className="space-y-3">
                    {/* 思考框 */}
                    <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setThinkingExpanded(!thinkingExpanded)}
                        className="w-full flex items-center justify-between p-4 hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                          </svg>
                          <span className="text-sm font-medium text-gray-700">
                            {contentData.isThinking ? t.chat.thinkingInProgress : t.chat.thinkingCompleted(getThinkingDuration())}
                          </span>
                        </div>
                        <svg
                          className={`w-4 h-4 text-gray-600 transition-transform ${thinkingExpanded ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {thinkingExpanded && (
                        <div className="px-4 pb-4 text-sm text-gray-600 whitespace-pre-wrap max-h-64 overflow-y-auto custom-scrollbar">
                          {contentData.thinkingContent}
                        </div>
                      )}
                    </div>

                    {/* 正常内容 */}
                    {contentData.normalContent && (
                      <div
                        className="prose prose-slate max-w-none text-gray-900 prose-headings:text-gray-900 prose-p:text-gray-900 prose-li:text-gray-900 prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-pre:my-0 prose-pre:bg-transparent prose-pre:p-0 prose-code:text-pink-700 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:p-0"
                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(marked.parse(contentData.normalContent) as string) }}
                      />
                    )}
                  </div>
                ) : (
                  <div
                    className="prose prose-slate max-w-none text-gray-900 prose-headings:text-gray-900 prose-p:text-gray-900 prose-li:text-gray-900 prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-pre:my-0 prose-pre:bg-transparent prose-pre:p-0 prose-code:text-pink-700 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none [&_pre_code]:bg-transparent [&_pre_code]:text-inherit [&_pre_code]:p-0"
                    dangerouslySetInnerHTML={{ __html: htmlContent as string }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Action buttons */}
          {!isUser && textContent && (
            <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
              <button
                onClick={handleCopy}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-200"
                title={t.common.copy}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
              <button
                onClick={() => setShowSource(!showSource)}
                className={`p-1.5 hover:bg-gray-100 rounded-lg transition-all duration-200 ${showSource ? 'text-blue-600 bg-blue-50' : 'text-gray-400 hover:text-gray-700'}`}
                title={showSource ? t.chat.showRendered : t.chat.showSource}
              >
                {showSource ? <FileText size={14} /> : <Code size={14} />}
              </button>
              {onRetry && (
                <button
                  onClick={() => onRetry(message.id)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-200"
                  title={t.chat.regenerate}
                >
                  <RotateCcw size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
