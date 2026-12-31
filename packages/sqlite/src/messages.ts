import type {BindParams, QueryExecResult, SqlValue} from 'sql.js';

export type {BindParams, QueryExecResult, SqlValue};

/** Options of `Database.exec()` and `Database.each()` */
export interface QueryConfig {
  /** Return integers as `BigInt` */
  useBigInt?: boolean;
}

/** A query for the open database */
interface QueryRequest {
  id: number;
  sql: string;
  params?: BindParams;
  config?: QueryConfig;
}

/** What the worker can be asked to do. The answer has the same `id`. */
export type WorkerRequest =
  | {id: number; action: 'open'; buffer?: Uint8Array | ArrayBuffer}
  | QueryRequest & {action: 'exec'}
  | QueryRequest & {action: 'each'}
  | {id: number; action: 'export'}
  | {id: number; action: 'close'};

/** The answer to "open" */
export type OpenResponse =
  | {id: number; ready: true; error?: undefined}
  | {id: number; ready?: undefined; error: string};

/** The answer to "exec", with one result for each statement of the query */
export type ExecResponse =
  | {id: number; results: QueryExecResult[]; error?: undefined}
  | {id: number; results?: undefined; error: string};

/** The answers to "each": one for each row, and one at the end */
export type EachResponse =
  | {id: number; row: Record<string, SqlValue>; finished: false}
  | {id: number; finished: true};

/** The answer to "export" */
export interface ExportResponse {
  id: number;
  buffer: Uint8Array;
}

/** The answer to "close" */
export interface CloseResponse {
  id: number;
}

/** Anything that a worker can answer */
export type WorkerResponse =
  | OpenResponse
  | ExecResponse
  | EachResponse
  | ExportResponse
  | CloseResponse;
