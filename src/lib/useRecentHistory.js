import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'mediadown-recent';
const MAX_ITEMS = 6;

function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.url === 'string' && typeof item.title === 'string')
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function useRecentHistory() {
  const [items, setItems] = useState(readHistory);

  useEffect(() => {
    const sync = (event) => {
      if (event.key === STORAGE_KEY) setItems(readHistory());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const persist = useCallback((next) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The app remains fully usable when storage is unavailable.
    }
  }, []);

  const addItem = useCallback(
    (item) => {
      setItems((current) => {
        const next = [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            savedAt: new Date().toISOString(),
            ...item,
          },
          ...current.filter((entry) => entry.url !== item.url),
        ].slice(0, MAX_ITEMS);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage access restrictions.
        }
        return next;
      });
    },
    [],
  );

  const clear = useCallback(() => {
    persist([]);
  }, [persist]);

  const remove = useCallback(
    (id) => {
      setItems((current) => {
        const next = current.filter((item) => item.id !== id);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage access restrictions.
        }
        return next;
      });
    },
    [],
  );

  return { items, addItem, clear, remove };
}
