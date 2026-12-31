// Ported from https://github.com/donavon/use-persisted-state/blob/develop/src/createGlobalState.js

/** A value and those who want to know when it changes */
interface GlobalState<T> {
  value: T;
  callbacks: ((value: T) => void)[];
}

/** One listener of a global state */
export interface GlobalStateHandle<T> {
  /** Stop listening */
  deregister(): void;
  /** Change the value, and tell all other listeners */
  emit(value: T): void;
}

/** The states by key. Their values have the type that the key stands for. */
const globalStates = new Map<string, object>();

/** The state of a key, which is created if necessary */
function getGlobalState<T>(key: string, initialValue: T): GlobalState<T> {
  const existing = globalStates.get(key) as GlobalState<T> | undefined;
  if (existing) {
    return existing;
  }
  const created: GlobalState<T> = {callbacks: [], value: initialValue};
  globalStates.set(key, created);
  return created;
}

/**
 * Share a value between components.
 *
 * @param key - Name of the value. Always use a key with the same type `T`.
 * @param thisCallback - Called when another listener changes the value.
 * @param initialValue - The value, if the key is not in use yet.
 */
export default function createGlobalState<T>(
  key: string,
  thisCallback: (value: T) => void,
  initialValue: T
): GlobalStateHandle<T> {
  const state = getGlobalState(key, initialValue);
  state.callbacks.push(thisCallback);
  return {
    deregister() {
      const index = state.callbacks.indexOf(thisCallback);
      if (index > -1) {
        state.callbacks.splice(index, 1);
      }
    },
    emit(value: T) {
      if (state.value !== value) {
        state.value = value;
        state.callbacks.forEach(callback => {
          if (thisCallback !== callback) {
            callback(value);
          }
        });
      }
    }
  };
}
