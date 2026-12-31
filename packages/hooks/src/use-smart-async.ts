import React from 'react';
import isEqual from 'lodash/isEqual';

/** Loads data for `props`. The signal is aborted when it is not needed. */
export type PromiseFn<T, P extends object> = (
  props: P,
  signal: AbortSignal
) => Promise<T>;

/** A call of `promiseFn` */
interface Request<T, P extends object> {
  promiseFn: PromiseFn<T, P>;
  props: P;
}

/** What came out of a call */
interface Result<T, P extends object> {
  request: Request<T, P>;
  data?: T;
  error?: Error;
}

/** The function to call and, next to it, the options it gets */
export type SmartAsyncOptions<T, P extends object> = P & {
  promiseFn: PromiseFn<T, P>;
};

/** What {@link useSmartAsync} returns. `data` is undefined while pending. */
export interface SmartAsyncState<T> {
  data: T | undefined;
  isPending: boolean;
}

/** Promises may also be rejected with something that is not an error */
function toError(reason: Error | string): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

/**
 * Call `promiseFn` with the other options, and call it again when any of them
 * changes. Options are compared by content, except for functions.
 *
 * @returns The data once it is loaded. An error is thrown while rendering, for
 *   the closest error boundary.
 */
export default function useSmartAsync<T, P extends object>(
  {promiseFn, ...rest}: SmartAsyncOptions<T, P>
): SmartAsyncState<T> {
  // TypeScript can't tell that P is what is left without `promiseFn`
  const props = rest as object as P;
  const [request, setRequest] = React.useState<Request<T, P>>(
    {promiseFn, props}
  );
  const [result, setResult] = React.useState<Result<T, P>>();

  if (request.promiseFn !== promiseFn || !isEqual(request.props, props)) {
    setRequest({promiseFn, props});
  }

  React.useEffect(() => {
    const controller = new AbortController();
    const finish = (outcome: Omit<Result<T, P>, 'request'>) => {
      if (!controller.signal.aborted) {
        setResult({request, ...outcome});
      }
    };
    request.promiseFn(request.props, controller.signal).then(
      data => finish({data}),
      (error: Error | string | null | undefined) => finish({
        error: toError(error ?? 'Unable to load data')
      })
    );
    return () => controller.abort();
  }, [request]);

  if (result?.request !== request) {
    return {data: undefined, isPending: true};
  }
  if (result.error) {
    throw result.error;
  }
  return {data: result.data, isPending: false};
}
