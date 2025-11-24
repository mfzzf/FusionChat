// 简单的国际化系统
// 支持中文和英文

export type Locale = 'zh-CN' | 'en-US';

export interface Translations {
  // Common
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    reset: string;
    copy: string;
    copied: string;
    retry: string;
    search: string;
    loading: string;
    error: string;
    success: string;
    confirm: string;
    close: string;
  };
  
  // Chat
  chat: {
    inputPlaceholder: string;
    you: string;
    thinking: string;
    deepThinking: string;
    thinkingInProgress: string;
    thinkingCompleted: (seconds: number) => string;
    showSource: string;
    showRendered: string;
    regenerate: string;
    stopGenerating: string;
    disclaimer: string;
    sendFailed: string;
    sendMessageTo: string;
    configureProviderFirst: string;
  };
  
  // Provider
  provider: {
    title: string;
    description: string;
    addProvider: string;
    editProvider: string;
    newProvider: string;
    providerList: string;
    providerCount: string;
    noProviders: string;
    noProvidersHint: string;
    displayName: string;
    providerType: string;
    apiKey: string;
    apiKeyWarning: string;
    baseUrl: string;
    baseUrlPlaceholder: string;
    providerDescription: string;
    descriptionPlaceholder: string;
    setAsDefault: string;
    deleteProvider: string;
    editProviderConfig: string;
    configSavedLocally: string;
    modelList: string;
    manageModels: string;
    noModels: string;
    addModel: string;
    modelAdded: string;
    modelUpdated: string;
    customModelId: string;
    customModelPlaceholder: string;
    fetchOnlineModels: string;
    fetching: string;
    fetchSuccess: string;
    fetchError: string;
    modelCount: string;
    default: string;
    setAsDefaultModel: string;
  };
  
  // Parameters
  params: {
    title: string;
    reset: string;
    savedToSession: string;
  };
  
  // Quick Actions
  quickActions: {
    title: string;
    thinking: string;
    webSearch: string;
    addFiles: string;
  };
  
  // Sessions
  sessions: {
    newChat: string;
    deleteSession: string;
    renameSession: string;
    noSessions: string;
  };
}

const zhCN: Translations = {
  common: {
    save: '保存',
    cancel: '取消',
    delete: '删除',
    edit: '编辑',
    add: '添加',
    reset: '重置',
    copy: '复制',
    copied: '已复制',
    retry: '重试',
    search: '搜索',
    loading: '加载中',
    error: '错误',
    success: '成功',
    confirm: '确认',
    close: '关闭',
  },
  
  chat: {
    inputPlaceholder: '输入消息...',
    you: '你',
    thinking: '思考',
    deepThinking: '深度思考',
    thinkingInProgress: '深度思考中...',
    thinkingCompleted: (seconds: number) => `已深度思考（用时 ${seconds.toFixed(1)} 秒）`,
    showSource: '显示源码',
    showRendered: '显示渲染',
    regenerate: '重新生成',
    stopGenerating: '停止生成',
    disclaimer: 'FusionChat 也可能会犯错。请核查重要信息。',
    sendFailed: '发送失败',
    sendMessageTo: '给 %s 发送消息...',
    configureProviderFirst: '请先配置供应商',
  },
  
  provider: {
    title: '供应商管理',
    description: '配置 AI 模型供应商，支持为每个供应商添加多个模型',
    addProvider: '新增供应商',
    editProvider: '编辑供应商',
    newProvider: '新增供应商',
    providerList: '供应商列表',
    providerCount: '个配置',
    noProviders: '暂无供应商',
    noProvidersHint: '点击上方按钮添加第一个供应商',
    displayName: '显示名称',
    providerType: '供应商类型',
    apiKey: 'API Key',
    apiKeyWarning: '安全警告：API Key 将以明文形式存储在浏览器 localStorage 中。请勿在不受信任的设备上使用，建议使用受限权限的 API Key。',
    baseUrl: '自定义 Base URL（可选）',
    baseUrlPlaceholder: '留空使用默认地址',
    providerDescription: '备注（可选）',
    descriptionPlaceholder: '添加备注信息',
    setAsDefault: '设为默认供应商',
    deleteProvider: '删除供应商',
    editProviderConfig: '编辑供应商配置',
    configSavedLocally: '配置将保存在浏览器本地存储中',
    modelList: '模型列表',
    manageModels: '管理模型',
    noModels: '暂无模型',
    addModel: '添加',
    modelAdded: '已添加模型',
    modelUpdated: '模型更新成功',
    customModelId: '输入自定义模型 ID',
    customModelPlaceholder: '如 gpt-4-turbo',
    fetchOnlineModels: '获取在线模型',
    fetching: '获取中...',
    fetchSuccess: '成功获取',
    fetchError: '获取模型列表失败',
    modelCount: '个模型',
    default: '默认',
    setAsDefaultModel: '设为默认',
  },
  
  params: {
    title: '模型参数',
    reset: '重置',
    savedToSession: '参数会保存到当前会话，不影响其他会话',
  },
  
  quickActions: {
    title: '快捷操作',
    thinking: '思考',
    webSearch: '网页搜索',
    addFiles: '添加照片和文件',
  },
  
  sessions: {
    newChat: '新对话',
    deleteSession: '删除对话',
    renameSession: '重命名',
    noSessions: '暂无对话',
  },
};

const enUS: Translations = {
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    reset: 'Reset',
    copy: 'Copy',
    copied: 'Copied',
    retry: 'Retry',
    search: 'Search',
    loading: 'Loading',
    error: 'Error',
    success: 'Success',
    confirm: 'Confirm',
    close: 'Close',
  },
  
  chat: {
    inputPlaceholder: 'Type a message...',
    you: 'You',
    thinking: 'Thinking',
    deepThinking: 'Deep Thinking',
    thinkingInProgress: 'Thinking deeply...',
    thinkingCompleted: (seconds: number) => `Thought completed (${seconds.toFixed(1)}s)`,
    showSource: 'Show Source',
    showRendered: 'Show Rendered',
    regenerate: 'Regenerate',
    stopGenerating: 'Stop',
    disclaimer: 'FusionChat can make mistakes. Please verify important information.',
    sendFailed: 'Failed to send',
    sendMessageTo: 'Message %s...',
    configureProviderFirst: 'Please configure provider first',
  },
  
  provider: {
    title: 'Provider Management',
    description: 'Configure AI model providers and add multiple models per provider',
    addProvider: 'Add Provider',
    editProvider: 'Edit Provider',
    newProvider: 'New Provider',
    providerList: 'Provider List',
    providerCount: 'providers',
    noProviders: 'No providers',
    noProvidersHint: 'Click the button above to add your first provider',
    displayName: 'Display Name',
    providerType: 'Provider Type',
    apiKey: 'API Key',
    apiKeyWarning: 'Security Warning: API Key will be stored in plain text in browser localStorage. Do not use on untrusted devices. Use restricted API keys when possible.',
    baseUrl: 'Custom Base URL (Optional)',
    baseUrlPlaceholder: 'Leave empty to use default',
    providerDescription: 'Description (Optional)',
    descriptionPlaceholder: 'Add description',
    setAsDefault: 'Set as default provider',
    deleteProvider: 'Delete Provider',
    editProviderConfig: 'Edit Provider Config',
    configSavedLocally: 'Configuration will be saved in browser local storage',
    modelList: 'Model List',
    manageModels: 'Manage Models',
    noModels: 'No models',
    addModel: 'Add',
    modelAdded: 'Model added',
    modelUpdated: 'Model updated successfully',
    customModelId: 'Enter custom model ID',
    customModelPlaceholder: 'e.g. gpt-4-turbo',
    fetchOnlineModels: 'Fetch Online Models',
    fetching: 'Fetching...',
    fetchSuccess: 'Successfully fetched',
    fetchError: 'Failed to fetch models',
    modelCount: 'models',
    default: 'Default',
    setAsDefaultModel: 'Set as default',
  },
  
  params: {
    title: 'Model Parameters',
    reset: 'Reset',
    savedToSession: 'Parameters are saved to current session only',
  },
  
  quickActions: {
    title: 'Quick Actions',
    thinking: 'Thinking',
    webSearch: 'Web Search',
    addFiles: 'Add Photos & Files',
  },
  
  sessions: {
    newChat: 'New Chat',
    deleteSession: 'Delete Chat',
    renameSession: 'Rename',
    noSessions: 'No chats',
  },
};

const translations: Record<Locale, Translations> = {
  'zh-CN': zhCN,
  'en-US': enUS,
};

// 获取浏览器语言
function getBrowserLocale(): Locale {
  const lang = navigator.language;
  if (lang.startsWith('zh')) return 'zh-CN';
  return 'en-US';
}

// 当前语言（从 localStorage 读取，或使用浏览器语言）
let currentLocale: Locale = (localStorage.getItem('locale') as Locale) || getBrowserLocale();

// 获取翻译
export function t(): Translations {
  return translations[currentLocale];
}

// 设置语言
export function setLocale(locale: Locale) {
  currentLocale = locale;
  localStorage.setItem('locale', locale);
  // 触发重新渲染（通过自定义事件）
  window.dispatchEvent(new CustomEvent('localechange'));
}

// 获取当前语言
export function getLocale(): Locale {
  return currentLocale;
}

// Hook for React components
export function useTranslation() {
  const [, forceUpdate] = React.useState({});
  
  React.useEffect(() => {
    const handleLocaleChange = () => forceUpdate({});
    window.addEventListener('localechange', handleLocaleChange);
    return () => window.removeEventListener('localechange', handleLocaleChange);
  }, []);
  
  return { t: t(), locale: currentLocale, setLocale };
}

// 导入 React（用于 hook）
import React from 'react';
