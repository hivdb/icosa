/**
 * Type definitions for the cumulative query system.
 *
 * This module provides a hook for fetching data cumulatively with cursor-based
 * pagination, caching, and lazy loading support.
 */

import type {
  ApolloClient, ErrorLike, TypedDocumentNode
} from '@apollo/client';

/**
 * Cursor state for tracking current position in paginated data.
 */
export interface Cursor {
  /** Index of the first item to load in this batch. */
  loadFirstIndex?: number;
  /** Starting offset in the input array. */
  offset: number;
  /** Number of items to load. */
  limit: number;
}

/**
 * Progress information for the current query operation.
 */
export interface ProgressObj {
  /** Number of items already fetched and cached. */
  progress: number;
  /** Number of items that will be fetched after current operation. */
  nextProgress: number;
  /** Total number of items to fetch. */
  total: number;
}

/**
 * Function to fetch another item by its unique key.
 *
 * @param curName - Unique identifier of the item to fetch
 * @param updateCurrentSelected - Whether to update URL state (default: true)
 * @returns Promise that resolves when the item is loaded
 */
export type FetchAnotherFn = (
  curName: string,
  updateCurrentSelected?: boolean
) => Promise<void> | undefined;

/**
 * An input or a result. What identifies it is at one of these places, which
 * is given as the path `inputUniqKeyName` or `outputUniqKeyName`.
 */
export type KeyedItem =
  | {name: string}
  | {header: string}
  | {inputSequence: {header: string}};

/**
 * Data of a query: the list with a result for each input, under the name
 * `OutputName`, and any other fields.
 */
export type CumuData<OutputName extends string> =
  Record<OutputName, KeyedItem[]>;

/**
 * Results so far. Only the list is there from the beginning; it is empty until
 * the first request is done.
 */
export type MergedData<
  TData extends CumuData<OutputName>,
  OutputName extends string
> = Pick<TData, OutputName> & Partial<Omit<TData, OutputName>>;

/** Variables of a query before they are extended: only the list of inputs */
export type InputVariables<InputName extends string, TInput extends KeyedItem> =
  Record<InputName, TInput[]>;

/** What useCumuQuery returns in any case */
interface CumuQueryState<TVars extends object, InputName extends string> {
  /** Query variables excluding the main input array. */
  extVariables: Omit<TVars, InputName>;
  /** Progress information for the current operation. */
  progressObj: ProgressObj;
  /** Function to fetch another item. */
  fetchAnother: FetchAnotherFn;
}

/** What useCumuQuery returns after a failed request */
export interface CumuQueryFailure<
  TData extends object,
  TVars extends object,
  InputName extends string
> extends CumuQueryState<TVars, InputName> {
  loaded: false;
  error: ErrorLike;
  /** What came with the error, if anything */
  data?: TData;
  cursor?: undefined;
}

/** What useCumuQuery returns while there is no error */
export interface CumuQuerySuccess<
  TData extends CumuData<OutputName>,
  OutputName extends string,
  TVars extends object,
  InputName extends string
> extends CumuQueryState<TVars, InputName> {
  /** Whether all requested data has been loaded. */
  loaded: boolean;
  error: null;
  /** Merged data from all fetched batches. */
  data: MergedData<TData, OutputName>;
  /** Current cursor state. */
  cursor: Cursor;
}

/**
 * Result returned by useCumuQuery hook.
 */
export type UseCumuQueryResult<
  TData extends CumuData<OutputName>,
  OutputName extends string,
  TVars extends object,
  InputName extends string
> =
  | CumuQueryFailure<TData, TVars, InputName>
  | CumuQuerySuccess<TData, OutputName, TVars, InputName>;

/**
 * Arguments for useResultCache hook.
 */
export interface ResultCacheArgs<OutputName extends string> {
  /** Array of input objects. */
  inputObjs: KeyedItem[];
  /** Name of the main output field. */
  mainOutputName: OutputName;
  /** Path to unique key in output objects. */
  outputUniqKeyName: string;
}

/**
 * Arguments for useCursorAndVariables hook.
 */
export interface UseCursorAndVariablesArgs<
  InputName extends string,
  TInput extends KeyedItem,
  TVars extends object
> {
  /** Initial offset. */
  initOffset: number;
  /** Initial limit. */
  initLimit: number;
  /** Function to check if item is cached. */
  isCached: (key: string) => boolean;
  /** Array of input objects. */
  inputObjs: TInput[];
  /** Currently selected item. */
  currentSelected: {index: number};
  /** Path to unique key in input objects. */
  inputUniqKeyName: string;
  /** Name of main input variable. */
  mainInputName: InputName;
  /** Max items per request. */
  maxPerRequest: number;
  /** Function to extend query variables with additional fields. */
  onExtendVariables: (vars: InputVariables<InputName, TInput>) => TVars;
}

/**
 * Arguments for useCumuQuery hook.
 */
export interface UseCumuQueryArgs<
  TData extends CumuData<OutputName>,
  OutputName extends string,
  TVars extends object,
  InputName extends string,
  TInput extends KeyedItem
> extends
    ResultCacheArgs<OutputName>,
    Omit<UseCursorAndVariablesArgs<InputName, TInput, TVars>, 'isCached'> {
  /** GraphQL query document. */
  query: TypedDocumentNode<TData, TVars>;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Array of input objects to query. */
  inputObjs: TInput[];
  /** Whether to enable lazy loading (fetch on demand). */
  lazyLoad: boolean;
  /** Number of items to load quickly when lazy loading (default: 2). */
  quickLoadLimit?: number;
}

/**
 * Cache for storing fetched results.
 */
export interface ResultCache<
  TData extends CumuData<OutputName>,
  OutputName extends string
> {
  /** Original input objects array. */
  inputObjs: KeyedItem[];
  /** Lookup table mapping unique keys to output objects. */
  lookup: Record<string, TData[OutputName][number]>;
  /** Miscellaneous data from query responses. */
  misc: Partial<Omit<TData, OutputName>>;
}

/**
 * Result from useResultCache hook.
 */
export interface UseResultCacheResult<
  TData extends CumuData<OutputName>,
  OutputName extends string
> {
  /** Function to cache query results. */
  cacheResults: (data: TData) => ResultCache<TData, OutputName>;
  /** Function to restore all cached results. */
  restoreResults: () => MergedData<TData, OutputName>;
  /** Function to check if an item is cached. */
  isCached: (uniqKeyVal: string) => boolean;
}

/**
 * Variables derived from cursor state.
 */
export interface CursorVariables<TVars extends object> {
  /** Query variables. */
  variables: TVars;
  /** Whether the query would be empty. */
  isEmptyQuery: boolean;
  /** Number of items already fetched. */
  fetchedCount: number;
  /** Number of items currently being fetched. */
  fetchingCount: number;
}

/**
 * Result from useCursorAndVariables hook.
 */
export interface UseCursorAndVariablesResult<TVars extends object>
  extends CursorVariables<TVars> {
  /** Function to check if cursor is fulfilled. */
  isCursorFulfilled: () => boolean;
  /** Function to get variables for a cursor. */
  getVariables: (cursor: Cursor) => CursorVariables<TVars>;
  /** Current cursor state. */
  cursor: Cursor;
  /** Function to update cursor. */
  setCursor: (cursor: Cursor) => void;
}

/**
 * Arguments for useFetchAnother hook.
 */
export interface UseFetchAnotherArgs {
  /** Array of input objects. */
  inputObjs: KeyedItem[];
  /** Whether data is loaded. */
  loaded: boolean;
  /** Function to check if cached. */
  isCached: (name: string) => boolean;
  /** Function to update cursor. */
  setCursor: (cursor: Cursor) => void;
  /** Whether lazy loading is enabled. */
  lazyLoad: boolean;
  /** Quick load limit. */
  quickLoadLimit?: number;
  /** Path to unique key in input objects. */
  inputUniqKeyName: string;
}

/**
 * Options for calculating offset and limit.
 */
export interface OffsetLimitOptions {
  /** Total size of the dataset. */
  size: number;
  /** Current offset position. */
  offset: number;
  /** Whether lazy loading is enabled. */
  lazyLoad: boolean;
  /** Quick load limit for lazy loading. */
  quickLoadLimit?: number;
}

/**
 * Result from offset/limit calculation.
 */
export interface OffsetLimitResult {
  /** Index of first item to load. */
  loadFirstIndex: number;
  /** Starting offset. */
  offset: number;
  /** Number of items to load. */
  limit: number;
}

/**
 * Options for calculating initial offset and limit.
 */
export interface InitOffsetLimitOptions {
  /** Total size of dataset. */
  size: number;
  /** Current selected index. */
  curIndex?: number | null;
  /** Whether lazy loading is enabled. */
  lazyLoad: boolean;
  /** Quick load limit. */
  quickLoadLimit?: number;
}

/**
 * Result from initial offset/limit calculation.
 */
export interface InitOffsetLimitResult {
  /** Initial offset. */
  initOffset: number;
  /** Initial limit. */
  initLimit: number;
}
