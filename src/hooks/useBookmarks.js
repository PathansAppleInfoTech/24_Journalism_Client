import { useCallback, useSyncExternalStore } from 'react';

const KEY = '24j:saved-stories';
const EMPTY = [];
const listeners = new Set();

const load = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY));
    return Array.isArray(value) ? value : EMPTY;
  } catch {
    return EMPTY;
  }
};

let saved = load();

const emit = () => listeners.forEach((listener) => listener());

function subscribe(callback) {
  listeners.add(callback);
  const onStorage = (event) => {
    if (event.key === KEY) {
      saved = load();
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

const getSnapshot = () => saved;
const getServerSnapshot = () => EMPTY;

export default function useBookmarks() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const isSaved = useCallback((slug) => list.includes(slug), [list]);

  const toggle = useCallback((slug) => {
    const next = saved.includes(slug)
      ? saved.filter((item) => item !== slug)
      : [slug, ...saved];
    saved = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in memory only */
    }
    emit();
  }, []);

  return { saved: list, isSaved, toggle };
}