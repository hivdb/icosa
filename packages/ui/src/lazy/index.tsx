import React from 'react';
import Loader from '../loader';

/** Options of {@link lazy} */
export interface LazyOptions {
  /** Shown while the component is being loaded. Default: a `Loader`. */
  fallback?: React.ReactNode;
}

/**
 * Loads a component when it is rendered for the first time.
 *
 * Works like `React.lazy`, but doesn't need `Suspense` around it. Since
 * version 19, React keeps the fallback of a `Suspense` for at least 0.3
 * seconds. This component is shown as soon as it is loaded. Beside being
 * faster, it lets the browser restore the scroll position of a page that is
 * visited again.
 *
 * @param load - A function that does the dynamic import.
 * @param options - {@link LazyOptions}
 */
export default function lazy<P extends object>(
  load: () => Promise<{default: React.ComponentType<P>}>,
  {fallback = <Loader />}: LazyOptions = {}
): React.FunctionComponent<P> {
  let Component: React.ComponentType<P> | undefined;
  let error: Error | undefined;
  let promise: Promise<void> | undefined;

  const start = () => promise ??= load().then(
    module => { Component = module.default; },
    (reason?: Error) => { error = reason ?? new Error('Failed to load a component'); }
  );

  return function Lazy(props: P) {
    const [, update] = React.useReducer((count: number) => count + 1, 0);
    const waiting = !Component && !error;
    if (waiting) {
      void start();
    }

    React.useEffect(() => {
      if (!waiting) {
        return;
      }
      let mounted = true;
      void start().then(() => mounted && update());
      return () => {
        mounted = false;
      };
    }, [waiting]);

    if (error) {
      throw error;
    }
    return Component ? <Component {...props} /> : <>{fallback}</>;
  };
}
