import type { ProviderType } from '@/types';

// 参数字段定义
export type ParameterFieldType = 'slider' | 'toggle' | 'select' | 'text' | 'json' | 'array';

export interface ParameterField {
    key: string;
    label: string;
    type: ParameterFieldType;
    description: string;
    min?: number;
    max?: number;
    step?: number;
    defaultValue?: unknown;
    options?: Array<{ value: string | number; label: string }>;
    // For nested objects like thinkingConfig
    subFields?: ParameterField[];
}

// OpenAI 参数定义
export const OPENAI_PARAMETERS: ParameterField[] = [
    {
        key: 'reasoning_effort',
        label: '思考程度',
        type: 'select',
        description: 'o 系列模型的推理强度（仅支持 o 系列模型）',
        options: [
            { value: 'low', label: 'Low - 快速响应' },
            { value: 'medium', label: 'Medium - 平衡' },
            { value: 'high', label: 'High - 深度推理' },
        ],
        defaultValue: 'medium',
    },
    {
        key: 'web_search_options',
        label: '网页搜索',
        type: 'toggle',
        description: '启用网页搜索工具（需要在 tools 中配置 web_search）',
        defaultValue: {},
        subFields: [
            {
                key: 'search_context_size',
                label: 'Search Context Size',
                type: 'select',
                description: '搜索上下文大小',
                options: [
                    { value: 'low', label: 'Low - 少量结果' },
                    { value: 'medium', label: 'Medium - 中等结果' },
                    { value: 'high', label: 'High - 大量结果' },
                ],
                defaultValue: 'medium',
            },
        ],
    },
    {
        key: 'temperature',
        label: 'Temperature',
        type: 'slider',
        description: '控制输出的随机性，值越高越有创意',
        min: 0,
        max: 2,
        step: 0.1,
        defaultValue: 1,
    },
    {
        key: 'top_p',
        label: 'Top P',
        type: 'slider',
        description: '核采样阈值，控制候选词的范围',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 1,
    },
    {
        key: 'max_tokens',
        label: 'Max Tokens',
        type: 'slider',
        description: '最大输出长度限制',
        min: 256,
        max: 16384,
        step: 256,
        defaultValue: 2048,
    },
    {
        key: 'frequency_penalty',
        label: 'Frequency Penalty',
        type: 'slider',
        description: '降低重复词汇的出现频率',
        min: -2,
        max: 2,
        step: 0.1,
        defaultValue: 0,
    },
    {
        key: 'presence_penalty',
        label: 'Presence Penalty',
        type: 'slider',
        description: '鼓励模型谈论新话题',
        min: -2,
        max: 2,
        step: 0.1,
        defaultValue: 0,
    },
    {
        key: 'stop',
        label: 'Stop Sequences',
        type: 'array',
        description: '停止生成的序列（多个值用逗号分隔）',
        defaultValue: [],
    },
    {
        key: 'seed',
        label: 'Seed',
        type: 'slider',
        description: '随机种子，用于复现结果',
        min: 0,
        max: 999999,
        step: 1,
        defaultValue: 0,
    },
    {
        key: 'response_format',
        label: 'Response Format',
        type: 'select',
        description: '输出格式',
        options: [
            { value: 'text', label: 'Text' },
            { value: 'json_object', label: 'JSON Object' },
        ],
        defaultValue: 'text',
    },
];

// Gemini 参数定义
export const GEMINI_PARAMETERS: ParameterField[] = [
    {
        key: 'temperature',
        label: 'Temperature',
        type: 'slider',
        description: '控制输出的随机性，值越高越有创意',
        min: 0,
        max: 2,
        step: 0.1,
        defaultValue: 1,
    },
    {
        key: 'topP',
        label: 'Top P',
        type: 'slider',
        description: '核采样阈值，控制候选词的范围',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.95,
    },
    {
        key: 'maxOutputTokens',
        label: 'Max Output Tokens',
        type: 'slider',
        description: '最大输出长度限制',
        min: 256,
        max: 16384,
        step: 256,
        defaultValue: 2048,
    },
    {
        key: 'stopSequences',
        label: 'Stop Sequences',
        type: 'array',
        description: '停止生成的序列（多个值用逗号分隔）',
        defaultValue: [],
    },
    {
        key: 'responseMimeType',
        label: 'Response MIME Type',
        type: 'select',
        description: '输出的 MIME 类型',
        options: [
            { value: 'text/plain', label: 'Text' },
            { value: 'application/json', label: 'JSON' },
        ],
        defaultValue: 'text/plain',
    },
    {
        key: 'thinkingConfig',
        label: 'Thinking Config',
        type: 'toggle',
        description: '思考配置（控制模型内部推理过程）',
        defaultValue: {},
        subFields: [
            {
                key: 'includeThoughts',
                label: 'Include Thoughts',
                type: 'toggle',
                description: '返回模型的思考过程摘要',
                defaultValue: false,
            },
            {
                key: 'thinkingLevel',
                label: 'Thinking Level',
                type: 'select',
                description: '思考深度（Gemini 3+ 模型）',
                options: [
                    { value: 'LOW', label: 'Low - 低延迟' },
                    { value: 'HIGH', label: 'High - 深度推理' },
                ],
                defaultValue: 'LOW',
            },
            {
                key: 'thinkingBudget',
                label: 'Thinking Budget',
                type: 'slider',
                description: '思考 token 预算（Gemini 2.5 系列，-1 为动态）',
                min: -1,
                max: 10000,
                step: 100,
                defaultValue: -1,
            },
        ],
    },
];

// Claude 参数定义
export const CLAUDE_PARAMETERS: ParameterField[] = [
    {
        key: 'temperature',
        label: 'Temperature',
        type: 'slider',
        description: '控制输出的随机性，值越高越有创意',
        min: 0,
        max: 1,
        step: 0.1,
        defaultValue: 1,
    },
    {
        key: 'top_p',
        label: 'Top P',
        type: 'slider',
        description: '核采样阈值，控制候选词的范围',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 1,
    },
    {
        key: 'top_k',
        label: 'Top K',
        type: 'slider',
        description: '仅从前 K 个最可能的 token 中采样',
        min: 0,
        max: 500,
        step: 1,
        defaultValue: 40,
    },
    {
        key: 'max_tokens',
        label: 'Max Tokens',
        type: 'slider',
        description: '最大输出长度限制',
        min: 256,
        max: 16384,
        step: 256,
        defaultValue: 2048,
    },
    {
        key: 'stop_sequences',
        label: 'Stop Sequences',
        type: 'array',
        description: '停止生成的序列（多个值用逗号分隔）',
        defaultValue: [],
    },
];

// 根据协议类型获取参数定义
export function getParameterFields(providerType: ProviderType): ParameterField[] {
    switch (providerType) {
        case 'openai':
        case 'openai-responses':
            return OPENAI_PARAMETERS;
        case 'gemini':
            return GEMINI_PARAMETERS;
        case 'claude':
            return CLAUDE_PARAMETERS;
        default:
            return OPENAI_PARAMETERS;
    }
}

// 检查参数是否已修改（与默认值不同）
export function isParameterModified(value: unknown, field: ParameterField): boolean {
    if (value === undefined) return false;
    if (field.defaultValue === undefined) return true;
    return value !== field.defaultValue;
}
