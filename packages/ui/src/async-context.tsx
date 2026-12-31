import React, {useContext, useState, useEffect} from 'react';
import Loader from './loader';

const EMPTY = {_emptyObject: 1} as const;

export interface AsyncProviderProps<T> {
  value: T | (() => Promise<T> | T) | Promise<T>;
  children?: React.ReactNode;
}

export interface AsyncConsumerProps<T> {
  children: (value: T) => React.ReactNode;
}

/**
 * Create a context whose value can be asynchronously loaded.
 *
 * @param defaultValue - Initial value used before loading completes.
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
      (async () => {
        setLoading(true);
        const loadedValue = await (value instanceof Function ? value() : value);
        setData(loadedValue as T);
        setLoading(false);
      })();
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
