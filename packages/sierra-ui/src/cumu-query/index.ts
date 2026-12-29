import {useQuery} from '@apollo/client/react';

import useFetchAnother from './use-fetch-another';
import useResultCache from './use-result-cache';
import useCursorAndVariables from './use-cursor-and-variables';
import {calcOffsetLimit, calcInitOffsetLimit} from './funcs';
import type {UseCumuQueryArgs, UseCumuQueryResult} from './types';

export {calcOffsetLimit, calcInitOffsetLimit};
export type {UseCumuQueryArgs, UseCumuQueryResult};

/**
 * Hook that manages fetching data cumulatively with cursor state and cache.
 */
export default function useCumuQuery(props: UseCumuQueryArgs): UseCumuQueryResult {
  const {
    query,
    client,
    mainInputName
  } = props;

  const {cacheResults, restoreResults, isCached} = useResultCache(props);

  const {
    cursor,
    setCursor,
    fetchedCount,
    fetchingCount,
    variables,
    isEmptyQuery,
    isCursorFulfilled
  } = useCursorAndVariables({isCached, ...props});

  let {
    loading,
    error,
    data
  } = useQuery(
    query,
    {
      variables,
      skip: isEmptyQuery,
      fetchPolicy: 'no-cache',
      client,
      returnPartialData: false
    }
  );

  if (data && !error) {
    cacheResults(data);
  }

  const fulfilled = isCursorFulfilled();
  const loaded = !loading && fulfilled;

  if (!loading && !fulfilled && !error) {
    // An error is shown to the user. Trying again here would never end, and
    // React stops that by removing the whole page.
    // not loading and cursor not fulfilled, trigger reload
    setCursor({...cursor});
  }

  const progressObj = {
    progress: fetchedCount,
    nextProgress: fetchedCount + fetchingCount,
    total: cursor.limit
  };

  const fetchAnother = useFetchAnother({loaded, setCursor, isCached, ...props});

  const extVariables = {...variables};
  delete extVariables[mainInputName];

  if (error) {
    return {
      loaded: false,
      error,
      extVariables,
      data,
      progressObj,
      fetchAnother
    };
  }

  else {
      const mergedData = restoreResults();

    return {
      loaded,
      error: null,
      extVariables,
      data: mergedData,
      cursor,
      progressObj,
      fetchAnother
    };
  }
}

