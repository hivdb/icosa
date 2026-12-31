import createPersistedState from './use-persisted-state';

/**
 * Create a hook like `useReducer` whose state is kept in the local storage of
 * the browser. See {@link createPersistedState}.
 *
 * @typeParam S - The state
 * @typeParam A - What is dispatched; `void` if nothing is, as for a toggle
 */
export default function createPersistedReducer<S, A = void>(key: string) {
  const usePersistedState = createPersistedState<S>(key);

  return function usePersistedReducer(
    reducer: (state: S, action: A) => S,
    initArg: S,
    init: (arg: S) => S = val => val
  ): [S, (action: A) => void] {
    const [state, setPersistedState] = usePersistedState(init(initArg));
    return [state, action => (
      // The state can have changed since this was rendered
      setPersistedState(current => reducer(current, action))
    )];
  };
}
