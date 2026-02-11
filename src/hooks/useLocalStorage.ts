import { useState, useEffect, useRef } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  // Track the last value we wrote to prevent infinite loops
  const lastWrittenValueRef = useRef<string | null>(null);

  // Write to localStorage whenever state changes
  useEffect(() => {
    try {
      const serialized = JSON.stringify(storedValue);
      lastWrittenValueRef.current = serialized;
      window.localStorage.setItem(key, serialized);
      // Dispatch custom event to sync across hook instances in same window
      window.dispatchEvent(new CustomEvent('local-storage-sync', { detail: { key, value: serialized } }));
    } catch {
      // localStorage full or unavailable
    }
  }, [key, storedValue]);

  // Sync state when localStorage changes (from other tabs or same-window updates)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent | CustomEvent) => {
      let newValueStr: string | null = null;

      // Handle native storage event (cross-tab)
      if (e instanceof StorageEvent) {
        if (e.key === key && e.newValue !== null) {
          newValueStr = e.newValue;
        }
      }
      // Handle custom event (same-window sync)
      else if ('detail' in e && e.detail.key === key) {
        newValueStr = e.detail.value;
      }

      // Only update if the value actually changed and it's not our own write
      if (newValueStr && newValueStr !== lastWrittenValueRef.current) {
        try {
          const newValue = JSON.parse(newValueStr);
          lastWrittenValueRef.current = newValueStr;
          setStoredValue(newValue);
        } catch {
          // Invalid JSON
        }
      }
    };

    // Listen for changes from other tabs
    window.addEventListener('storage', handleStorageChange as EventListener);
    // Listen for changes from same window
    window.addEventListener('local-storage-sync', handleStorageChange as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorageChange as EventListener);
      window.removeEventListener('local-storage-sync', handleStorageChange as EventListener);
    };
  }, [key]);

  return [storedValue, setStoredValue];
}
