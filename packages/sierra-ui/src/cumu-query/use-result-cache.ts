import React from 'react';
import omit from 'lodash/omit';

import {getUniqKey} from './funcs';
import type {
  CumuData, ResultCacheArgs, ResultCache, UseResultCacheResult
} from './types';

export type {ResultCacheArgs, UseResultCacheResult};

/**
 * Cache results returned from batched queries so that subsequent fetches
 * can reuse already loaded data.
 */
export default function useResultCache<
  TData extends CumuData<OutputName>,
  OutputName extends string
>({
  inputObjs,
  mainOutputName,
  outputUniqKeyName
}: ResultCacheArgs<OutputName>): UseResultCacheResult<TData, OutputName> {
  const cache: ResultCache<TData, OutputName> = React.useMemo(
    () => ({
      inputObjs,
      // Without the names every object has, such as "constructor"
      lookup: Object.create(null) as ResultCache<TData, OutputName>['lookup'],
      misc: {}
    }),
    [inputObjs]
  );

  const cacheResults = React.useCallback(
    (data: TData) => {
      for (const outputObj of data[mainOutputName]) {
        const uniqKeyVal = getUniqKey(outputObj, outputUniqKeyName);
        cache.lookup[uniqKeyVal] = outputObj;
      }
      cache.misc = {...cache.misc, ...omit(data, mainOutputName)};
      return cache;
    },
    [cache, mainOutputName, outputUniqKeyName]
  );

  const restoreResults = React.useCallback(
    () => {
      const mainOutputs = {
        [mainOutputName]: Object.values(cache.lookup)
      } as Pick<TData, OutputName>;

      return {
        currentVersion: {},
        currentProgramVersion: {},
        ...cache.misc,
        ...mainOutputs
      };
    },
    [cache, mainOutputName]
  );

  const isCached = React.useCallback(
    (uniqKeyVal: string) => uniqKeyVal in cache.lookup,
    [cache]
  );

  return {
    cacheResults,
    restoreResults,
    isCached
  };
}

