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

function postRequest(worker: Worker, request: WorkerRequest): void {
  worker.postMessage(request);
}

const BASE_URI = 's3-us-west-2.amazonaws.com/cms.hivdb.org';


const _loadBinary = memoize(async function _loadBinary(dbURI: string) {
  const resp = await fetch(dbURI, {cache: 'default'});
  if (resp.status === 403 || resp.status === 404) {
    throw new Error(`Resource not found: ${dbURI}`);
  }

  const payload = await resp.arrayBuffer();
  return {
    payload,
    resPath: dbURI
  };
});

/**
 * Fetch a SQLite database binary file and cache the result.
 *
 * @param dbURI - URI to the database file.
 * @returns Promise resolving to the binary payload and resource path.
 */
export async function loadBinary(dbURI: string): Promise<{payload: ArrayBuffer; resPath: string}> {
  return await _loadBinary(dbURI);
}


const MAX_WORKERS = (() => {
  let workers = (window.navigator.hardwareConcurrency || 5) - 4;
  if (workers < 1) {
    workers = 1;
  }
  const ram = window.navigator.deviceMemory;
  if (ram) {
    workers = Math.min(workers, Math.ceil(ram / 0.5));
  }
  return workers;
})();

// eslint-disable-next-line no-console
console.debug(`SQLite pool: ${MAX_WORKERS} threads allowed`);

interface WorkerPool {
  /** The free workers. Those in use are null. */
  pool: (Worker | null)[];
  totalWorkers: number;
  /** Resolved with the index of a worker when it is free */
  locks: (Promise<number> | null)[];
}

/** Pools by the address of the database */
const WORKER_POOL: Record<string, WorkerPool> = {};

async function createClient(
  dbVersion: string,
  dbName: string,
  baseURI = BASE_URI
): Promise<[Worker, () => void]> {
  let worker: Worker | null = null,
    onRelease: (idx: number) => void,
    curIdx: number;
  const dbURI = `https://${baseURI}/${dbName}/${dbName}-${dbVersion}.db`;
  WORKER_POOL[dbURI] = WORKER_POOL[dbURI] || {
    pool: new Array<Worker|null>(MAX_WORKERS).fill(null),
    totalWorkers: 0,
    locks: new Array<Promise<number> | null>(MAX_WORKERS).fill(null)
  };
  const {pool, totalWorkers, locks} = WORKER_POOL[dbURI];
  while (!worker) {
    curIdx = locks.findIndex(lock => lock === null);
    if (curIdx > -1 && pool[curIdx] !== null) {
      worker = pool[curIdx];
      pool[curIdx] = null;
      updateLocks(curIdx);
      // eslint-disable-next-line no-console
      console.debug(
        'SQLite pool: Retrieve worker from pool' +
        ` (${curIdx + 1}/${MAX_WORKERS})`
      );
    }
    else if (totalWorkers < MAX_WORKERS) {
      const newWorker = createWorker();
      curIdx = totalWorkers;
      updateLocks(curIdx);
      // eslint-disable-next-line no-console
      console.debug(
        'SQLite pool: New SQLite worker created' +
        ` (${curIdx + 1}/${MAX_WORKERS}, a)`
      );

      WORKER_POOL[dbURI].totalWorkers ++;

      const {payload} = await loadBinary(dbURI);

        const promise = new Promise<Worker>(resolve => {
          newWorker.addEventListener('message', handleMessage);

          function handleMessage({data}: MessageEvent<OpenResponse>) {
            if (data.id === 1 && data.ready) {
              newWorker.removeEventListener('message', handleMessage);
              resolve(newWorker);
            }
          }
        });

      postRequest(newWorker, {
        id: 1,
        action: 'open',
        buffer: new Uint8Array(payload)
      });
      worker = await promise;
    }
    else {
      // eslint-disable-next-line no-console
      console.debug('SQLite pool: Await for free SQLite worker...');
      curIdx = await Promise.any(locks as Promise<number>[]);
      if (pool[curIdx] === null) {
        // eslint-disable-next-line no-console
        console.debug(
          'SQLite pool: worker is already locked by another coroutine, ' +
          'trying again...'
        );
        continue;
      }
      worker = pool[curIdx];
      pool[curIdx] = null;
      updateLocks(curIdx);
      // eslint-disable-next-line no-console
      console.debug(
        'SQLite pool: Retrieve worker from pool' +
        ` (${curIdx + 1}/${MAX_WORKERS}, b)`
      );
    }
    break;
  }

  return [worker!, () => {
      pool[curIdx] = worker;
      onRelease(curIdx);
    // eslint-disable-next-line no-console
    console.debug(
      'SQLite pool: Put worker back' +
      ` (${curIdx + 1}/${MAX_WORKERS})`
    );
  }];

  function updateLocks(idx: number) {
    locks[idx] = new Promise(resolve => {
      onRelease = resolve;
    });
  }

}


interface ExecSQLArgs {
  sql: string;
  params?: BindParams;
  dbVersion: string;
  dbName: string;
  baseURI?: string;
}


const execSQL = memoize(
  async function execSQL(
    {sql, params, dbVersion, dbName, baseURI}: ExecSQLArgs
  ) {
    const start = new Date().getTime();
    const [
      worker,
      releaseWorker
    ] = await createClient(dbVersion, dbName, baseURI);

    const myId =
      Math.floor(Math.random() * (Number.MAX_SAFE_INTEGER - 1)) + 1;

    const promise = new Promise<QueryExecResult[] | undefined>(resolve => {
      worker.addEventListener('message', handleMessage);

      function handleMessage(
        {data: {id, results, error}}: MessageEvent<ExecResponse>
      ) {
        if (id === myId) {
          if (error) {
            console.error(sql, params, error);
          }
          worker.removeEventListener('message', handleMessage);
          releaseWorker();
          const end = new Date().getTime();
          if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.debug(
              `${results && results.length > 0
                ? `${results[0].values.length} returned`
                : 'SQL was executed'} in ${end - start}ms:`,
              sql,
              params,
              results
            );
          }
          resolve(results);
        }
      }
    });

    postRequest(worker, {
      id: myId,
      action: 'exec',
      sql,
      params
    });

    return await promise;
  },
  args => JSON.stringify(args)
);


interface UseQueryArgs {
  sql?: string;
  params?: BindParams;
  dbVersion?: string;
  dbName?: string;
  baseURI?: string;
  skip?: boolean;
  camel?: boolean;
}

export interface QueryState<Row> {
  /** The rows. Not available while pending, skipped or after an error. */
  payload?: Row[];
  isPending: boolean;
}

/**
 * React hook to execute a SQLite query via a web worker pool.
 *
 * @typeParam Row - What a row looks like. The names of its columns are in
 *   camel case unless `camel` is false. This is not checked.
 * @param args - Query string and connection options.
 * @returns Query result payload and pending flag.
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
  const [[resQueryString, res], setRes] = React.useState<
    [string | null, QueryExecResult[] | null | undefined]
  >([null, null]);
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
      setRes([null, null]);
        execSQL(JSON.parse(queryString) as ExecSQLArgs).then(res => {
          if (mounted) {
            setRes([queryString, res]);
          }
        });
        return () => {
          mounted = false;
        };
      },
      [
        setRes,
        queryString,
        skip
    ]
  );

  return React.useMemo(
    () => {
      if (skip) {
        return {
          isPending: false
        };
      }
      if (res && resQueryString === queryString) {
        if (res.length === 0) {
          return {
            payload: [],
            isPending: false
          };
        }
        const [{columns: origColumns, values}] = res;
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
      }
      else {
        return {
          isPending: true
        };
      }
    },
    [res, resQueryString, queryString, skip, camel]
  );

}
