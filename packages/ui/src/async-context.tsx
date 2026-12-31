import React, {useContext, useState, useEffect} from 'react';
import Loader from './loader';

/** Stands for a value that is not loaded yet */
const EMPTY = {_emptyObject: 1} as const;

/** Props of the provider of {@link AsyncContext} */
export interface AsyncProviderProps<T> {
  /** The value, a promise of it, or a function that loads it */
  value: T | (() => Promise<T> | T) | Promise<T>;
  children?: React.ReactNode;
}

/** Props of the consumer of {@link AsyncContext} */
export interface AsyncConsumerProps<T> {
  /** Called with the value once it is loaded. A loader is shown until then. */
  children: (value: T) => React.ReactNode;
}

/**
 * Create a context whose value can be asynchronously loaded.
 *
 * @param defaultValue - The value without a provider.
 * @returns An object containing Provider, Consumer and `use` hook helpers.
 */
export default function AsyncContext<T>(defaultValue: T) {
  interface ContextValue {
    loading: boolean;
    value: T | typeof EMPTY;
  }

  const Context = React.createContext<ContextValue>({
    loading: false,
    value: defaultValue
  });

  function AsyncProvider({value, children}: AsyncProviderProps<T>) {
    const [data, setData] = useState<T | typeof EMPTY>(EMPTY);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      // Set when `value` has changed, so that a slow load can't replace it
      let outdated = false;
      const load = async () => {
        setLoading(true);
        const loadedValue = await (value instanceof Function ? value() : value);
        if (!outdated) {
          setData(loadedValue as T);
          setLoading(false);
        }
      };
      void load();
      return () => {
        outdated = true;
      };
    }, [value]);

    return <Context.Provider value={{loading, value: data}}>
      {children}
    </Context.Provider>;
  }

  function AsyncConsumer({children}: AsyncConsumerProps<T>) {
    const {loading, value} = useContext(Context);
    if (loading && value === EMPTY) {
      return <Loader />;
    }

    return <>{children(value as T)}</>;
  }

  /** The value, null until it is loaded for the first time */
  function useContextWithLoadingStatus():
    | [value: null, loading: true]
    | [value: T, loading: boolean] {
    const {loading, value} = useContext(Context);
    if (loading && value === EMPTY) {
      return [null, loading];
    }

    return [value as T, loading];
  }

  return {
    Provider: AsyncProvider,
    Consumer: AsyncConsumer,
    use: useContextWithLoadingStatus
  };
}
