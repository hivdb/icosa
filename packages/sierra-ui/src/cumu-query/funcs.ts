/**
 * Functions for calculating cursor offsets and limits when fetching
 * paginated data in a "cumulative" fashion.
 */

import nestGet from 'lodash/get';

import type {
  KeyedItem,
  OffsetLimitOptions,
  OffsetLimitResult,
  InitOffsetLimitOptions,
  InitOffsetLimitResult
} from './types';

/** How many items are loaded at once in lazy-loading mode */
export const DEFAULT_QUICKLOAD_LIMIT = 2;
export type {OffsetLimitOptions, OffsetLimitResult, InitOffsetLimitOptions, InitOffsetLimitResult};

/**
 * Calculate the next offset and limit for fetching data.
 */
export function calcOffsetLimit({
  size,
  offset,
  lazyLoad,
  quickLoadLimit = DEFAULT_QUICKLOAD_LIMIT
}: OffsetLimitOptions): OffsetLimitResult {
  let limit: number;
  const loadFirstIndex = offset;

  if (lazyLoad) {
    limit = quickLoadLimit;
    if (limit >= 3) {
      offset = Math.max(0, offset - Math.floor((limit - 1) / 2));
    }
  }
  else {
    limit = size;
    offset = 0;
  }
  limit = Math.min(limit, size - offset);

  return {loadFirstIndex, offset, limit};
}

/**
 * Calculate the initial offset and limit for loading data based on the
 * current selected index.
 */
export function calcInitOffsetLimit({
  size,
  curIndex,
  lazyLoad,
  quickLoadLimit = DEFAULT_QUICKLOAD_LIMIT
}: InitOffsetLimitOptions): InitOffsetLimitResult {
  if (curIndex === null || curIndex === undefined) {
    // don't load anything in lazy-loading mode if curIndex is not specified
    let initOffset = 0, initLimit = 0;
    if (!lazyLoad) {
      initLimit = size;
    }
    return {initOffset, initLimit};
  }
  else {
    const {offset, limit} = calcOffsetLimit({
      size,
      offset: curIndex,
      lazyLoad,
      quickLoadLimit
    });
    return {
      initOffset: offset,
      initLimit: limit
    };
  }
}

/**
 * Get what identifies an input or result.
 *
 * @param obj - The input or result
 * @param path - Path to its key, such as `inputSequence.header`
 */
export function getUniqKey(obj: KeyedItem, path: string): string {
  return nestGet(obj, path) as string;
}
