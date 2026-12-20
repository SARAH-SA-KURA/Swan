import { useState, useCallback, useEffect } from 'react';

const SYNC_EVENT = 'taskflow:local-storage';

// State saved in localStorage. Every component using the same key stays in sync,
// so a page and the shared AppContext never hold different copies of the same data.
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    setStoredValue(prev => {
      const newValue = typeof value === 'function' ? value(prev) : value;
      localStorage.setItem(key, JSON.stringify(newValue));
      // Notify other hook instances after this render finishes
      queueMicrotask(() => window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key, value: newValue } })));
      return newValue;
    });
  }, [key]);

  useEffect(() => {
    const onLocal = (e) => { if (e.detail.key === key) setStoredValue(e.detail.value); };
    // Changes from another window (e.g. a second Electron window or browser tab)
    const onStorage = (e) => {
      if (e.key !== key) return;
      try { setStoredValue(e.newValue ? JSON.parse(e.newValue) : initialValue); } catch { /* ignore malformed value */ }
    };
    window.addEventListener(SYNC_EVENT, onLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onLocal);
      window.removeEventListener('storage', onStorage);
    };
    // initialValue is only a fallback; ignoring its identity avoids re-subscribing every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [storedValue, setValue];
}
