import React from 'react';
import memoize from 'lodash/memoize';
import camelCase from 'lodash/camelCase';

import createWorker from './create-worker';
import type {
  BindParams,
  ExecResponse,
  OpenResponse,
  QueryExecResult,
  SqlValue,
  WorkerRequest
} from './messages';

export type {BindParams, SqlValue};

/** Rows of a query by column name */
export type QueryRow = Record<string, SqlValue>;

declare global {
  interface Navigator {
    /** Memory in GiB. Only Chromium has it. */
    readonly deviceMemory?: number;
  }
}

/** Send a request to a worker */
function postRequest(worker: Worker, request: WorkerRequest): void {
  worker.postMessage(request);
}

const BASE_URI = 's3-us-west-2.amazonaws.com/cms.hivdb.org';


/** Downloads of the databases by address. See {@link loadBinary}. */
const _loadBinary = memoize(async function _loadBinary(dbURI: string) {
  const resp = await fetch(dbURI, {cache: 'default'});
  if (resp.status === 403 || resp.status === 404) {
    throw new Error(`Resource not found: ${dbURI}`);
  }
  if (!resp.ok) {
    throw new Error(`Cannot download ${dbURI}: HTTP ${resp.status}`);
  }

  const payload = await resp.arrayBuffer();
  return {
    payload,
    resPath: dbURI
  };
});

/**
 * Fetch a SQLite database binary file and cache the result. A failure is not
 * cached: the next call downloads the file again.
 *
 * @param dbURI - URI to the database file.
 * @returns Promise resolving to the binary payload and resource path.
 */
export async function loadBinary(dbURI: string): Promise<{payload: ArrayBuffer; resPath: string}> {
  try {
    return await _loadBinary(dbURI);
  }
  catch (error) {
    _loadBinary.cache.delete(dbURI);
    throw error;
  }
}


/**
 * How many queries can run at once on a database. Every worker holds a copy of
 * the whole database, hence the limit. One core is left to the page.
 */
const MAX_WORKERS = Math.min(
  4,
  Math.max(1, (window.navigator.hardwareConcurrency || 2) - 1),
  // two for each GiB, which only matters to computers with less than 2 GiB
  Math.ceil((window.navigator.deviceMemory || 2) * 2)
);

/** The workers of a database */
interface WorkerPool {
  /** The workers that have the database open and run no query */
  idle: Worker[];
  /** Number of workers, including those in use or being started */
  total: number;
  /** Wakes up the queries that wait for a worker, the oldest first */
  waiting: (() => void)[];
}

/** Pools by the address of the database */
const WORKER_POOL: Record<string, WorkerPool> = {};

/**
 * Send a request to a worker and wait for the answer. The worker must not have
 * another request at the same time.
 *
 * @param worker - The worker.
 * @param request - The request.
 * @returns Promise resolving to the answer. Rejected if the worker crashes.
 */
function ask<Response extends OpenResponse | ExecResponse>(
  worker: Worker,
  request: WorkerRequest
): Promise<Response> {
  return new Promise((resolve, reject) => {
    function handleMessage({data}: MessageEvent<Response>) {
      if (data.id === request.id) {
        stopListening();
        resolve(data);
      }
    }

    function handleError(event: ErrorEvent) {
      stopListening();
      reject(new Error(`SQLite worker crashed: ${event.message}`));
    }

    function stopListening() {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    }

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    postRequest(worker, request);
  });
}

/**
 * Start a worker and open the database in it.
 *
 * @param dbURI - URI to the database file.
 * @returns Promise resolving to the worker, ready for queries.
 */
async function openWorker(dbURI: string): Promise<Worker> {
  const {payload} = await loadBinary(dbURI);
  const worker = createWorker();
  try {
    const {error} = await ask<OpenResponse>(
      worker, {id: 1, action: 'open', buffer: payload}
    );
    if (error !== undefined) {
      throw new Error(error);
    }
  }
  catch (error) {
    worker.terminate();
    throw error;
  }
  return worker;
}

/**
 * Run a function with a worker of the pool: an idle one, a new one if there
 * are fewer than MAX_WORKERS, or else the next one that becomes idle.
 *
 * @param dbURI - URI to the database file.
 * @param callback - Uses the worker, which is free again once this settles. If
 *   it rejects, the worker is considered broken and replaced.
 * @returns Promise resolving to the result of the callback.
 */
async function withWorker<Result>(
  dbURI: string,
  callback: (worker: Worker) => Promise<Result>
): Promise<Result> {
  const pool = WORKER_POOL[dbURI] ??= {idle: [], total: 0, waiting: []};
  while (pool.idle.length === 0 && pool.total >= MAX_WORKERS) {
    await new Promise<void>(resolve => pool.waiting.push(resolve));
  }

  let worker = pool.idle.pop();
  if (!worker) {
    pool.total ++;
  }
  try {
    worker ??= await openWorker(dbURI);
    const result = await callback(worker);
    pool.idle.push(worker);
    return result;
  }
  catch (error) {
    worker?.terminate();
    pool.total --;
    throw error;
  }
  finally {
    pool.waiting.shift()?.();
  }
}


/** A query, and where to find the database */
interface ExecSQLArgs {
  sql: string;
  params?: BindParams;
  dbVersion: string;
  dbName: string;
  baseURI?: string;
}


/** Results of the queries, by the JSON of their arguments */
const _execSQL = memoize(
  async function _execSQL(queryString: string) {
    const {sql, params, dbVersion, dbName, baseURI = BASE_URI} =
      JSON.parse(queryString) as ExecSQLArgs;
    const start = new Date().getTime();
    const {results, error} = await withWorker(
      `https://${baseURI}/${dbName}/${dbName}-${dbVersion}.db`,
      worker => ask<ExecResponse>(worker, {
        id: Math.floor(Math.random() * (Number.MAX_SAFE_INTEGER - 1)) + 1,
        action: 'exec',
        sql,
        params
      })
    );
    if (error !== undefined) {
      console.error(sql, params, error);
      throw new Error(error);
    }
    if (process.env.NODE_ENV !== 'production') {
      const end = new Date().getTime();
      // eslint-disable-next-line no-console
      console.debug(
        `${results.length > 0
          ? `${results[0].values.length} returned`
          : 'SQL was executed'} in ${end - start}ms:`,
        sql,
        params,
        results
      );
    }
    return results;
  }
);

/**
 * Run a query and cache its results. A failure is not cached: the next call
 * runs the query again.
 *
 * @param queryString - JSON of an ExecSQLArgs.
 * @returns Promise resolving to one result for each statement with rows.
 */
async function execSQL(queryString: string): Promise<QueryExecResult[]> {
  try {
    return await _execSQL(queryString);
  }
  catch (error) {
    _execSQL.cache.delete(queryString);
    throw error;
  }
}


/**
 * Options of {@link useQuery}. The first three are required unless `skip` is
 * set.
 */
interface UseQueryArgs {
  sql?: string;
  params?: BindParams;
  dbVersion?: string;
  dbName?: string;
  baseURI?: string;
  skip?: boolean;
  camel?: boolean;
}

/** What {@link useQuery} returns */
export interface QueryState<Row> {
  /** The rows. Not available while pending, skipped or after an error. */
  payload?: Row[];
  isPending: boolean;
  /** Why the download of the database or the query failed */
  error?: Error;
}

/** What came out of the query `queryString` */
interface Outcome {
  queryString: string;
  results?: QueryExecResult[];
  error?: Error;
}

/**
 * React hook to execute a SQLite query via a web worker pool.
 *
 * @typeParam Row - What a row looks like. The names of its columns are in
 *   camel case unless `camel` is false. This is not checked.
 * @param args - Query string and connection options.
 * @returns Query result payload, pending flag, and the error if it failed.
 */
export function useQuery<Row extends object = QueryRow>({
  sql,
  params,
  dbVersion,
  dbName,
  baseURI = BASE_URI,
  skip = false,
  camel = true
}: UseQueryArgs): QueryState<Row> {
  if (!skip && !sql) {
    throw new Error('Required parameter "sql" is empty');
  }
  if (!skip && !dbVersion) {
    throw new Error('Required parameter "dbVersion" is empty');
  }
  if (!skip && !dbName) {
    throw new Error('Required parameter "dbName" is empty');
  }
  if (!skip && !baseURI) {
    throw new Error('Required parameter "baseURI" is empty');
  }
  const [outcome, setOutcome] = React.useState<Outcome | null>(null);
  const queryString = React.useMemo(
    () => JSON.stringify({sql, params, dbVersion, dbName, baseURI}),
    [sql, params, dbVersion, dbName, baseURI]
  );

  React.useEffect(
    () => {
      if (skip) {
        return;
      }
      let mounted = true;
      const finish = (newOutcome: Outcome) => {
        if (mounted) {
          setOutcome(newOutcome);
        }
      };
      setOutcome(null);
      execSQL(queryString).then(
        results => finish({queryString, results}),
        (error: Error) => finish({queryString, error})
      );
      return () => {
        mounted = false;
      };
    },
    [queryString, skip]
  );

  return React.useMemo(
    () => {
      if (skip) {
        return {
          isPending: false
        };
      }
      if (outcome?.queryString !== queryString) {
        return {
          isPending: true
        };
      }
      const {results, error} = outcome;
      if (!results) {
        return {
          isPending: false,
          error
        };
      }
      if (results.length === 0) {
        return {
          payload: [],
          isPending: false
        };
      }
      const [{columns: origColumns, values}] = results;
      const columns = camel ?
        origColumns.map(col => camelCase(col)) : origColumns;

      return {
        payload: values.map(record => {
          const row: QueryRow = {};
          columns.forEach((col, idx) => {
            row[col] = record[idx];
          });
          return row as Row;
        }),
        isPending: false
      };
    },
    [outcome, queryString, skip, camel]
  );

}
