import React from 'react';
import isEqual from 'lodash/isEqual';

/** Loads data for `props`. The signal is aborted when it is not needed. */
export type PromiseFn<T> = (props: any, signal: AbortSignal) => Promise<T>;

interface Request<T> {
  promiseFn: PromiseFn<T>;
  props: Record<string, unknown>;
}

interface Result<T> {
  request: Request<T>;
  data?: T;
  error?: unknown;
}

export interface SmartAsyncState<T> {
  data: T | undefined;
  isPending: boolean;
}

/**
 * Call `promiseFn` with the other options, and call it again when any of them
 * changes. Options are compared by content, except for functions.
 *
 * @returns The data once it is loaded. An error is thrown while rendering, for
 *   the closest error boundary.
 */
export default function useSmartAsync<T>(
  {promiseFn, ...props}: {promiseFn: PromiseFn<T>; [key: string]: unknown}
): SmartAsyncState<T> {
  const [request, setRequest] = React.useState<Request<T>>({promiseFn, props});
  const [result, setResult] = React.useState<Result<T>>();

  if (request.promiseFn !== promiseFn || !isEqual(request.props, props)) {
    setRequest({promiseFn, props});
  }

  React.useEffect(() => {
    const controller = new AbortController();
    const finish = (outcome: Omit<Result<T>, 'request'>) => {
      if (!controller.signal.aborted) {
        setResult({request, ...outcome});
      }
    };
    request.promiseFn(request.props, controller.signal).then(
      data => finish({data}),
      error => finish({error: error ?? new Error('Unable to load data')})
    );
    return () => controller.abort();
  }, [request]);

  if (result?.request !== request) {
    return {data: undefined, isPending: true};
  }
  if (result.error) {
    throw result.error instanceof Error ?
      result.error : new Error(String(result.error));
  }
  return {data: result.data, isPending: false};
}
