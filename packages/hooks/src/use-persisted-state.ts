import React from 'react';

/** Listeners of all hooks of this page, by storage key. */
const listeners = new Map<string, Set<() => void>>();

/** Values that could not be stored, e.g. because the storage is full. */
const unsaved = new Map<string, string>();

/** The stored text of a key, null if there is none */
function readItem(key: string): string | null {
  const value = unsaved.get(key);
  if (value !== undefined) {
    return value;
  }
  try {
    return window.localStorage.getItem(key);
  }
  catch {
    return null;
  }
}

/** Store the text of a key and tell all hooks that use it */
function writeItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
    unsaved.delete(key);
  }
  catch {
    unsaved.set(key, value);
  }
  listeners.get(key)?.forEach(listener => listener());
}

/** The value of a stored text, or `initialValue` if it can't be read */
function parseItem<T>(item: string | null, initialValue: T): T {
  if (item === null) {
    return initialValue;
  }
  try {
    return JSON.parse(item) as T;
  }
  catch {
    return initialValue;
  }
}

/**
 * Create a hook like `useState` whose value is kept in the local storage of
 * the browser, as JSON under `key`. All components and browser tabs that use
 * the same key share the value.
 *
 * @example
 * const useCounter = createPersistedState<number>('counter');
 * const [count, setCount] = useCounter(0);
 */
export default function createPersistedState<T>(key: string) {
  const subscribe = (listener: () => void) => {
    const handleStorage = (event: StorageEvent) => {
      // the key is null when the whole storage was cleared
      if (event.key === key || event.key === null) {
        listener();
      }
    };
    const keyListeners = listeners.get(key) ?? new Set();
    listeners.set(key, keyListeners.add(listener));
    window.addEventListener('storage', handleStorage);
    return () => {
      keyListeners.delete(listener);
      window.removeEventListener('storage', handleStorage);
    };
  };

  return function usePersistedState(
    initialValue: T
  ): [T, (value: T | ((prev: T) => T)) => void] {
    const item = React.useSyncExternalStore(subscribe, () => readItem(key));
    const initialRef = React.useRef(initialValue);
    const state = React.useMemo(
      () => parseItem(item, initialRef.current),
      [item]
    );

    const setState = React.useCallback(
      (value: T | ((prev: T) => T)) => {
        const newValue = value instanceof Function ?
          value(parseItem(readItem(key), initialRef.current)) : value;
        writeItem(key, JSON.stringify(newValue));
      },
      []
    );
    return [state, setState];
  };
}
