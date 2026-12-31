import React from 'react';
import {useRouter} from 'found';

import {
  calcOffsetLimit, getUniqKey, DEFAULT_QUICKLOAD_LIMIT
} from './funcs';
import type {UseFetchAnotherArgs, FetchAnotherFn} from './types';

export type {UseFetchAnotherArgs, FetchAnotherFn};

/**
 * Generate a function that fetches another item and updates URL state if
 * necessary.
 */
export default function useFetchAnother({
  inputObjs,
  loaded,
  isCached,
  setCursor,
  lazyLoad,
  quickLoadLimit = DEFAULT_QUICKLOAD_LIMIT,
  inputUniqKeyName
}: UseFetchAnotherArgs): FetchAnotherFn {
  const {match, router} = useRouter();
  const pendingResolve = React.useRef<(() => void) | null>(null);

  const fetchAnother = React.useCallback(
    (curName: string, updateCurrentSelected = true) => {
      const curIdx = inputObjs.findIndex(
        obj => getUniqKey(obj, inputUniqKeyName) === curName
      );
      if (curIdx < 0) {
        console.error(
          `Given item ${JSON.stringify(curName)} not found, this is no doubt a bug`
        );
        return;
      }
      if (updateCurrentSelected) {
        const loc = {
          ...match.location,
          query: {
            ...match.location.query,
            name: curName
          }
        };
        router.replace(loc);
      }
      let shouldWaitLoaded = false;
      const {
        offset,
        limit,
        loadFirstIndex
      } = calcOffsetLimit({
        size: inputObjs.length,
        offset: curIdx,
        lazyLoad,
        quickLoadLimit
      });
      for (let idx = offset; idx < offset + limit; idx++) {
        const name = getUniqKey(inputObjs[idx], inputUniqKeyName);
        if (!isCached(name)) {
          shouldWaitLoaded = true;
          break;
        }
      }
      setCursor({
        offset,
        limit,
        loadFirstIndex
      });
      const promise = new Promise<void>(resolve => {
        // Don't leave the caller of an earlier request waiting for ever
        const resolveEarlier = pendingResolve.current;
        pendingResolve.current = () => {
          resolveEarlier?.();
          resolve();
        };
      });
      if (!shouldWaitLoaded) {
        pendingResolve.current?.();
        pendingResolve.current = null;
      }
      return promise;
    },
    [
      match,
      router,
      isCached,
      inputObjs,
      setCursor,
      lazyLoad,
      quickLoadLimit,
      pendingResolve,
      inputUniqKeyName
    ]
  );

  const {current: resolve} = pendingResolve;

  React.useEffect(
    () => {
      if (loaded && resolve) {
        resolve();
        pendingResolve.current = null;
      }
    },
    [loaded, resolve]
  );

  return fetchAnother;
}

