import React from 'react';
import Loader from './loader';
import sleep from 'sleep-promise';

interface CommonProps<T> {
  /**
   * A promise-like value or plain result to resolve before rendering.
   */
  promise: Promise<T> | T;
  /**
   * Fallback content displayed while waiting for the promise to settle.
   */
  children?: React.ReactNode;
}

/**
 * Properties for {@link PromiseComponent} without `component`.
 *
 * @template T Result type of the provided promise.
 */
export interface PromiseNodeProps<T> extends CommonProps<T> {
  /**
   * Get what to render from the resolved value. Default: the value itself.
   */
  then?: (value: T) => React.ReactNode;
  /**
   * Get what to render from the error if the promise rejects. Default: the
   * error itself, which React can't render.
   */
  error?: (err: Error) => React.ReactNode;
  component?: undefined;
}

/**
 * Properties for {@link PromiseComponent} with `component`.
 *
 * @template T Result type of the provided promise.
 * @template P Props of `component`.
 */
export interface PromiseComponentProps<T, P extends object>
  extends CommonProps<T> {
  /**
   * Get the props of `component` from the resolved value. Default: the value
   * itself.
   */
  then?: (value: T) => P;
  /**
   * Get the props of `component` from the error if the promise rejects.
   */
  error?: (err: Error) => P;
  /**
   * Component to render with props returned from `then`/`error`.
   */
  component: React.ComponentType<P>;
}

function isPromiseOf<T>(value: Promise<T> | T): value is Promise<T> {
  return typeof (value as Promise<T> | null)?.then === 'function';
}

/**
 * Render asynchronous content resolved from a promise.
 *
 * While the promise is pending, the `children` placeholder is displayed
 * (defaulting to {@link Loader}).  Once the promise settles, the resolved
 * value is passed through `then` or `error` and rendered either directly or
 * via the optional `component` prop.
 *
 * @returns A React element representing the resolved content.
 */
export default function PromiseComponent<T, P extends object = object>({
  promise,
  // Without these, the promise provides what is rendered
  then = value => value as React.ReactNode & P,
  error = err => err as Error & React.ReactNode & P,
  component,
  children = <Loader />
}: PromiseNodeProps<T> | PromiseComponentProps<T, P>): React.ReactElement {
  const [childProps, setChildProps] = React.useState<P | null>(null);
  const [rendered, setRendered] = React.useState<React.ReactNode>(children);
  const loadedRef = React.useRef<Promise<T> | T | false>(false);

  React.useEffect(() => {
    const show = (processed: React.ReactNode | P) => {
      if (component) {
        setChildProps(processed as P);
      }
      else {
        setRendered(processed as React.ReactNode);
      }
      loadedRef.current = promise;
    };

    if (promise === loadedRef.current) {
      return undefined;
    }
    if (isPromiseOf(promise)) {
      loadedRef.current = false;
      // Set when there is another promise, whose result must not be replaced
      let outdated = false;
      const load = async () => {
        let processed: React.ReactNode | P;
        try {
          const value = await promise;
          if (outdated) {
            return;
          }
          processed = then(value);
        }
        catch (e) {
          processed = error(e as Error);
        }
        if (!outdated) {
          show(processed);
        }
      };
      void load();
      return () => {
        outdated = true;
      };
    }
    show(then(promise));
    return undefined;
  }, [promise, then, error, component]);

  if (component && childProps) {
    const Component = component;
    return <Component {...childProps} />;
  }

  return <>{rendered}</>;
}

/**
 * Props for {@link AsyncComponent}.
 */
export interface AsyncComponentProps {
  /**
    * Renderable child generated after the artificial delay.
    */
  children: () => React.ReactElement;
  /**
    * Duration in milliseconds to wait before rendering `children`.
    */
  duration?: number;
}

/**
 * Convenience wrapper around {@link PromiseComponent} which resolves after a
 * specified timeout and then renders its children.
 *
 * @returns A React element that appears once the delay has elapsed.
 */
export function AsyncComponent({
  children,
  duration = 0
}: AsyncComponentProps): React.ReactElement {
  const thenRender = React.useCallback(() => children(), [children]);
  const promise = React.useMemo(() => sleep(duration), [duration]);
  return <PromiseComponent promise={promise} then={thenRender} />;
}

