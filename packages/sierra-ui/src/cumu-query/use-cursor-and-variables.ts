import React from 'react';

import {getUniqKey} from './funcs';
import type {
  Cursor,
  InputVariables,
  KeyedItem,
  UseCursorAndVariablesArgs,
  CursorVariables,
  UseCursorAndVariablesResult
} from './types';

export type {Cursor, UseCursorAndVariablesArgs, CursorVariables, UseCursorAndVariablesResult};

/**
 * Manage the query cursor and derive query variables for batched requests.
 */
export default function useCursorAndVariables<
  InputName extends string,
  TInput extends KeyedItem,
  TVars extends object
>({
  initOffset,
  initLimit,
  isCached,
  inputObjs,
  currentSelected: {index: loadFirstIndex},
  inputUniqKeyName,
  mainInputName,
  maxPerRequest,
  onExtendVariables
}: UseCursorAndVariablesArgs<
  InputName, TInput, TVars
>): UseCursorAndVariablesResult<TVars> {
  const [cursor, setCursor] = React.useState<Cursor>({
    loadFirstIndex,
    offset: initOffset,
    limit: initLimit
  });

  const getVariables = React.useCallback(
    ({
      loadFirstIndex,
      offset,
      limit
    }: Cursor): CursorVariables<TVars> => {
      const end = offset + limit;
      const queryObjs: TInput[] = [];
      let fetchedCount = 0;
      let fetchingCount = 0;

      let idxStart = offset;
      if (loadFirstIndex !== undefined) {
        const loadFirstObj = inputObjs[loadFirstIndex];
        if (!loadFirstObj) {
          throw new Error(
            `InputObjs index out of bound: loadFirstIndex=${loadFirstIndex}`
          );
        }
        if (!isCached(getUniqKey(loadFirstObj, inputUniqKeyName))) {
          // the loadFirstObj is not cached, load it first
          idxStart = loadFirstIndex;
        }
      }

      for (let idx = idxStart; idx < end; idx++) {
        const inputObj = inputObjs[idx];
        if (!inputObj) {
          break;
        }
        if (isCached(getUniqKey(inputObj, inputUniqKeyName))) {
          fetchedCount++;
        }
        else if (fetchingCount < maxPerRequest) {
          fetchingCount++;
          queryObjs.push(inputObj);
        }
      }
      const variables = {
        [mainInputName]: queryObjs
      } as InputVariables<InputName, TInput>;

      return {
        variables: onExtendVariables(variables),
        isEmptyQuery: queryObjs.length === 0,
        fetchedCount,
        fetchingCount
      };
    },
    [
      isCached,
      inputObjs,
      inputUniqKeyName,
      mainInputName,
      maxPerRequest,
      onExtendVariables
    ]
  );

  const isCursorFulfilled = React.useCallback(
    () => {
      const {offset, limit} = cursor;
      const end = offset + limit;
      return inputObjs.slice(offset, end).every(
        inputObj => isCached(getUniqKey(inputObj, inputUniqKeyName))
      );
    },
    [
      cursor.offset,
      cursor.limit,
      inputObjs,
      isCached,
      inputUniqKeyName
    ]
  );

  const {
    variables,
    isEmptyQuery,
    fetchedCount,
    fetchingCount
  } = getVariables(cursor);

  return {
    variables,
    isEmptyQuery,
    fetchedCount,
    fetchingCount,
    isCursorFulfilled,
    getVariables,
    cursor,
    setCursor
  };
}

