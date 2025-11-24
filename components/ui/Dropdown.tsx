import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  divider?: boolean;
}

export interface DropdownProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  onSelect: (id: string) => void;
  selectedId?: string;
  align?: 'left' | 'right';
  width?: string;
}

export function Dropdown({
  trigger,
  items,
  onSelect,
  selectedId,
  align = 'left',
  width = 'w-64',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>

      {isOpen && (
        <div
          className={`
            absolute top-full mt-2 ${width} bg-[#2f2f2f] border border-white/10
            rounded-xl shadow-xl z-50 overflow-hidden animate-slide-down
            ${align === 'right' ? 'right-0' : 'left-0'}
          `}
        >
          <div className="p-1.5 max-h-80 overflow-y-auto custom-scrollbar">
            {items.map((item, index) => {
              if (item.divider) {
                return <div key={index} className="h-px bg-white/10 my-1" />;
              }

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (!item.disabled) {
                      onSelect(item.id);
                      setIsOpen(false);
                    }
                  }}
                  disabled={item.disabled}
                  className={`
                    w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-colors
                    ${item.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/10'}
                    ${selectedId === item.id ? 'bg-white/10' : ''}
                  `}
                >
                  {item.icon && <div className="flex-shrink-0 mt-0.5">{item.icon}</div>}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">{item.label}</div>
                    {item.description && (
                      <div className="text-xs text-gray-400 mt-0.5 truncate">{item.description}</div>
                    )}
                  </div>
                  {selectedId === item.id && (
                    <div className="w-2 h-2 rounded-full bg-white mt-2 flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// 简单的触发按钮组件
export interface DropdownTriggerProps {
  label: string;
  sublabel?: string;
  isOpen?: boolean;
  className?: string;
}

export function DropdownTrigger({ label, sublabel, isOpen, className = '' }: DropdownTriggerProps) {
  return (
    <button
      className={`
        flex items-center gap-2 text-sm font-medium text-gray-200
        hover:bg-[#2f2f2f] px-3 py-1.5 rounded-lg transition-colors
        ${className}
      `}
    >
      <span className="flex items-center gap-2">
        {label}
        {sublabel && (
          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-gray-300 font-normal">
            {sublabel}
          </span>
        )}
      </span>
      <ChevronDown
        size={14}
        className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
      />
    </button>
  );
}
