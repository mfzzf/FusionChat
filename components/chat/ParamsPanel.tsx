import { useState, useRef, useEffect, useMemo } from 'react';
import { Settings, RotateCcw, ChevronDown, X } from 'lucide-react';
import type { ModelParameters, ProviderType } from '@/types';
import { getParameterFields, type ParameterField } from '@/lib/parameterSchemas';
import { useTranslation } from '@/lib/i18n';

interface ParamsPanelProps {
  params: ModelParameters;
  providerType: ProviderType;
  onChange: (params: Partial<ModelParameters>) => void;
  onReset: () => void;
  disabled?: boolean;
}

export function ParamsPanel({ params, providerType, onChange, onReset, disabled }: ParamsPanelProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭面板
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // 获取当前协议的参数定义
  const parameterFields = getParameterFields(providerType);

  // 检查参数是否与默认值不同（是否启用了任何参数）
  const hasChanges = Object.keys(params).some((key) => key !== 'stream' && params[key as keyof ModelParameters] !== undefined);

  return (
    <div className="relative" ref={panelRef}>
      {/* 触发按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
          transition-all duration-200
          ${isOpen
            ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-200'
            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
          }
          ${hasChanges ? 'ring-1 ring-blue-500/50' : ''}
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
      >
        <Settings className="w-4 h-4" />
        <span className="hidden sm:inline">{t.params.title}</span>
        {hasChanges && (
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
        )}
        <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* 下拉面板 */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-full sm:w-96 max-w-[calc(100vw-2rem)] z-50 animate-slide-down">
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xl overflow-hidden">
            {/* 头部 */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-medium text-gray-900">{t.params.title}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={onReset}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                  title={t.params.reset}
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.params.reset}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 参数列表 */}
            <div className="p-4 space-y-5 max-h-[500px] overflow-y-auto custom-scrollbar">
              {parameterFields.map((field) => (
                <ParameterControl
                  key={field.key}
                  field={field}
                  value={params[field.key as keyof ModelParameters]}
                  onChange={(value) => onChange({ [field.key]: value } as Partial<ModelParameters>)}
                />
              ))}
            </div>

            {/* 底部提示 */}
            <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                {t.params.savedToSession}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 参数控制组件
interface ParameterControlProps {
  field: ParameterField;
  value: unknown;
  onChange: (value: unknown) => void;
}

function ParameterControl({ field, value, onChange }: ParameterControlProps) {
  const isEnabled = value !== undefined;
  const effectiveValue = value ?? field.defaultValue;

  const handleToggle = (enabled: boolean) => {
    if (enabled) {
      // For nested objects with subFields, initialize with default values for all subFields
      if (field.type === 'toggle' && field.subFields) {
        const initialValue: Record<string, unknown> = {};
        field.subFields.forEach((subField) => {
          if (subField.defaultValue !== undefined) {
            initialValue[subField.key] = subField.defaultValue;
          }
        });
        onChange(initialValue);
      } else {
        onChange(field.defaultValue);
      }
    } else {
      onChange(undefined);
    }
  };

  if (field.type === 'slider') {
    return (
      <ParamSlider
        label={field.label}
        value={typeof effectiveValue === 'number' ? effectiveValue : (field.defaultValue as number) ?? 0}
        enabled={isEnabled}
        onToggle={handleToggle}
        min={field.min ?? 0}
        max={field.max ?? 1}
        step={field.step ?? 0.1}
        defaultValue={(field.defaultValue as number) ?? 0}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  if (field.type === 'select') {
    return (
      <ParamSelect
        label={field.label}
        value={effectiveValue as string}
        enabled={isEnabled}
        onToggle={handleToggle}
        options={field.options ?? []}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  if (field.type === 'array') {
    return (
      <ParamArray
        label={field.label}
        value={(effectiveValue as string[]) ?? []}
        enabled={isEnabled}
        onToggle={handleToggle}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  if (field.type === 'toggle' && field.subFields) {
    // Nested object like thinkingConfig
    return (
      <ParamNestedObject
        label={field.label}
        value={effectiveValue as Record<string, unknown>}
        enabled={isEnabled}
        onToggle={handleToggle}
        subFields={field.subFields}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  if (field.type === 'toggle' && !field.subFields) {
    // Simple boolean toggle like includeThoughts
    return (
      <ParamToggle
        label={field.label}
        value={effectiveValue as boolean}
        enabled={isEnabled}
        onToggle={handleToggle}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  return null;
}

// ParameterControlNested - 用于嵌套子字段（不显示启用/禁用开关）
interface ParameterControlNestedProps {
  field: ParameterField;
  value: unknown;
  onChange: (value: unknown) => void;
}

function ParameterControlNested({ field, value, onChange }: ParameterControlNestedProps) {
  const effectiveValue = value ?? field.defaultValue;
  const noop = () => {}; // No-op function for nested fields

  if (field.type === 'slider') {
    return (
      <ParamSlider
        label={field.label}
        value={typeof effectiveValue === 'number' ? effectiveValue : (field.defaultValue as number) ?? 0}
        enabled={true}
        onToggle={noop}
        min={field.min ?? 0}
        max={field.max ?? 1}
        step={field.step ?? 0.1}
        defaultValue={(field.defaultValue as number) ?? 0}
        onChange={onChange}
        description={field.description}
        alwaysEnabled={true}
      />
    );
  }

  if (field.type === 'select') {
    return (
      <ParamSelect
        label={field.label}
        value={effectiveValue as string}
        enabled={true}
        onToggle={noop}
        options={field.options ?? []}
        onChange={onChange}
        description={field.description}
        alwaysEnabled={true}
      />
    );
  }

  if (field.type === 'toggle' && !field.subFields) {
    return (
      <ParamToggle
        label={field.label}
        value={effectiveValue as boolean}
        enabled={true}
        onToggle={noop}
        onChange={onChange}
        description={field.description}
      />
    );
  }

  return null;
}

// 滑块参数组件
interface ParamSliderProps {
  label: string;
  value: number;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  onChange: (value: number) => void;
  description?: string;
  alwaysEnabled?: boolean; // 用于嵌套子字段，不显示启用开关
}

function ParamSlider({
  label,
  value,
  enabled,
  onToggle,
  min,
  max,
  step,
  defaultValue,
  onChange,
  description,
  alwaysEnabled = false,
}: ParamSliderProps) {
  const isModified = enabled && value !== defaultValue;
  const percentage = ((value - min) / (max - min)) * 100;
  const shouldShowControls = alwaysEnabled || enabled;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Toggle Switch - only show for top-level params */}
          {!alwaysEnabled && (
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => onToggle(!enabled)}
              className={`
                relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                ${enabled ? 'bg-blue-600' : 'bg-gray-200'}
              `}
            >
              <span
                aria-hidden="true"
                className={`
                  pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                  ${enabled ? 'translate-x-4' : 'translate-x-0'}
                `}
              />
            </button>
          )}
          <label className="text-sm text-gray-700 flex items-center gap-2">
            {label}
            {isModified && (
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            )}
          </label>
        </div>
        {shouldShowControls && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={value}
              min={min}
              max={max}
              step={step}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!isNaN(v) && v >= min && v <= max) {
                  onChange(v);
                }
              }}
              className="w-20 px-2 py-1 text-sm text-right bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* 滑块 */}
      {shouldShowControls && (
        <div className="relative">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer slider-thumb"
            style={{
              background: `linear-gradient(to right, rgb(59 130 246) 0%, rgb(59 130 246) ${percentage}%, rgb(229 231 235) ${percentage}%, rgb(229 231 235) 100%)`,
            }}
          />
        </div>
      )}

      {/* 描述 */}
      {description && (
        <p className="text-xs text-gray-500">{description}</p>
      )}
    </div>
  );
}

// 选择器参数组件
interface ParamSelectProps {
  label: string;
  value: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  options: Array<{ value: string | number; label: string }>;
  onChange: (value: string) => void;
  description?: string;
  alwaysEnabled?: boolean; // 用于嵌套子字段，不显示启用开关
}

function ParamSelect({ label, value, enabled, onToggle, options, onChange, description, alwaysEnabled = false }: ParamSelectProps) {
  const shouldShowControls = alwaysEnabled || enabled;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Toggle Switch - only show for top-level params */}
          {!alwaysEnabled && (
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => onToggle(!enabled)}
              className={`
                relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                ${enabled ? 'bg-blue-600' : 'bg-gray-200'}
              `}
            >
              <span
                aria-hidden="true"
                className={`
                  pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                  ${enabled ? 'translate-x-4' : 'translate-x-0'}
                `}
              />
            </button>
          )}
          <label className="text-sm text-gray-700">{label}</label>
        </div>
        {shouldShowControls && (
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </div>
      {description && <p className="text-xs text-gray-500">{description}</p>}
    </div>
  );
}

// 数组参数组件（如 stop sequences）
interface ParamArrayProps {
  label: string;
  value: string[];
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  onChange: (value: string[]) => void;
  description?: string;
}

function ParamArray({ label, value, enabled, onToggle, onChange, description }: ParamArrayProps) {
  const [inputValue, setInputValue] = useState(value.join(', '));

  useEffect(() => {
    setInputValue(value.join(', '));
  }, [value]);

  const handleChange = (text: string) => {
    setInputValue(text);
    const values = text.split(',').map((s) => s.trim()).filter(Boolean);
    onChange(values);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onToggle(!enabled)}
          className={`
            relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            ${enabled ? 'bg-blue-600' : 'bg-gray-200'}
          `}
        >
          <span
            aria-hidden="true"
            className={`
              pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
              ${enabled ? 'translate-x-4' : 'translate-x-0'}
            `}
          />
        </button>
        <label className="text-sm text-gray-700">{label}</label>
      </div>
      {enabled && (
        <input
          type="text"
          value={inputValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="word1, word2, word3"
          className="w-full px-3 py-1.5 text-sm bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      )}
      {description && <p className="text-xs text-gray-500">{description}</p>}
    </div>
  );
}

// 简单布尔开关参数组件（如 includeThoughts）
interface ParamToggleProps {
  label: string;
  value: boolean;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  onChange: (value: boolean) => void;
  description?: string;
}

function ParamToggle({ label, value, enabled: _enabled, onToggle: _onToggle, onChange, description }: ParamToggleProps) {
  // For boolean toggles, we directly toggle the boolean value (true/false)
  // No need for separate enable/disable since the boolean value itself represents the state
  const handleToggle = () => {
    const currentValue = typeof value === 'boolean' ? value : false;
    onChange(!currentValue);
  };

  const boolValue = typeof value === 'boolean' ? value : false;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-700">{label}</label>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={boolValue}
          onClick={handleToggle}
          className={`
            relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            ${boolValue ? 'bg-blue-600' : 'bg-gray-200'}
          `}
        >
          <span
            aria-hidden="true"
            className={`
              pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
              ${boolValue ? 'translate-x-4' : 'translate-x-0'}
            `}
          />
        </button>
      </div>
      {description && <p className="text-xs text-gray-500">{description}</p>}
    </div>
  );
}

// 嵌套对象参数组件（如 Gemini 的 thinkingConfig）
interface ParamNestedObjectProps {
  label: string;
  value: Record<string, unknown>;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  subFields: ParameterField[];
  onChange: (value: Record<string, unknown>) => void;
  description?: string;
}

function ParamNestedObject({
  label,
  value,
  enabled,
  onToggle,
  subFields,
  onChange,
  description,
}: ParamNestedObjectProps) {
  // 确保 value 包含所有子字段的默认值
  const completeValue = useMemo(() => {
    const complete: Record<string, unknown> = {};
    subFields.forEach((subField) => {
      complete[subField.key] = value?.[subField.key] ?? subField.defaultValue;
    });
    return complete;
  }, [value, subFields]);

  // 如果 completeValue 与 value 不同，自动更新状态以补全缺失的字段
  useEffect(() => {
    if (enabled && JSON.stringify(completeValue) !== JSON.stringify(value)) {
      onChange(completeValue);
    }
  }, [enabled, completeValue, value, onChange]);

  const handleSubFieldChange = (key: string, fieldValue: unknown) => {
    onChange({ ...completeValue, [key]: fieldValue });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onToggle(!enabled)}
          className={`
            relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            ${enabled ? 'bg-blue-600' : 'bg-gray-200'}
          `}
        >
          <span
            aria-hidden="true"
            className={`
              pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
              ${enabled ? 'translate-x-4' : 'translate-x-0'}
            `}
          />
        </button>
        <label className="text-sm font-medium text-gray-700">{label}</label>
      </div>
      {description && <p className="text-xs text-gray-500">{description}</p>}

      {enabled && (
        <div className="pl-6 space-y-3 border-l-2 border-gray-200">
          {subFields.map((subField) => {
            // 使用 completeValue 确保所有字段都有值
            const subFieldValue = completeValue[subField.key];

            return (
              <ParameterControlNested
                key={subField.key}
                field={subField}
                value={subFieldValue}
                onChange={(v) => handleSubFieldChange(subField.key, v)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
