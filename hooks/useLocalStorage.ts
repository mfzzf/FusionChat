import { useEffect, useState } from 'react';

// 简单的 localStorage Hook，支持 SSR 安全访问
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? (JSON.parse(stored) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 静默失败：例如隐私模式或超出配额
    }
  }, [key, value]);

  return [value, setValue] as const;
}

