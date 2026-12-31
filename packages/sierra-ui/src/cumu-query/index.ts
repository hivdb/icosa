import {useQuery} from '@apollo/client/react';
import omit from 'lodash/omit';

import useFetchAnother from './use-fetch-another';
import useResultCache from './use-result-cache';
import useCursorAndVariables from './use-cursor-and-variables';
import {calcOffsetLimit, calcInitOffsetLimit} from './funcs';
import type {
  CumuData, KeyedItem, UseCumuQueryArgs, UseCumuQueryResult
} from './types';

export {calcOffsetLimit, calcInitOffsetLimit};
export type {UseCumuQueryArgs, UseCumuQueryResult};

/**
 * Hook that manages fetching data cumulatively with cursor state and cache.
 *
 * The types follow from the arguments: those of the data and variables from
 * the document given as `query`, and which field and variable are the lists
 * from `mainOutputName` and `mainInputName`.
 */
export default function useCumuQuery<
  TData extends CumuData<OutputName>,
  OutputName extends string,
  TVars extends object,
  InputName extends string,
  TInput extends KeyedItem
>(
  props: UseCumuQueryArgs<TData, OutputName, TVars, InputName, TInput>
): UseCumuQueryResult<TData, OutputName, TVars, InputName> {
  const {
    query,
    client,
    mainInputName
  } = props;

  const {cacheResults, restoreResults, isCached} = useResultCache<TData, OutputName>(props);

  const {
    cursor,
    setCursor,
    fetchedCount,
    fetchingCount,
    variables,
    isEmptyQuery,
    isCursorFulfilled
  } = useCursorAndVariables({isCached, ...props});

  const {
    loading,
    error,
    data: maybePartialData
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

  // Partial data are turned off, which the type does not tell
  const data = maybePartialData as TData | undefined;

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

  const extVariables = omit(variables, mainInputName);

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

