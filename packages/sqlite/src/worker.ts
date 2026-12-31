/// <reference lib="WebWorker" />

import initSqlJs from 'sql.js';
import type {
  BindParams,
  Database,
  ParamsCallback,
  QueryExecResult,
  SqlJsStatic
} from 'sql.js';
import type {QueryConfig, WorkerRequest, WorkerResponse} from './messages';

/* eslint no-restricted-globals: ["error"] */

/** `@types/sql.js` lacks the last parameter of these methods */
interface ConfigurableDatabase extends Omit<Database, 'exec' | 'each'> {
  exec(
    sql: string,
    params: BindParams | undefined,
    config: QueryConfig
  ): QueryExecResult[];
  each(
    sql: string,
    params: BindParams | undefined,
    callback: ParamsCallback,
    done: () => void,
    config: QueryConfig
  ): Database;
}

/** The open database, one for each worker */
let db: ConfigurableDatabase | null;

/** Send a message to the page */
function respond(response: WorkerResponse, transfer: Transferable[] = []) {
  self.postMessage(response, transfer);
}

/**
 * Handle messages sent to the worker by executing SQLite operations.
 *
 * @param SQL - Initialized sql.js module.
 * @param data - The message.
 */
function handleRequest(SQL: SqlJsStatic, data: WorkerRequest): void {
  function createDb(content?: Uint8Array): ConfigurableDatabase {
    if (db !== null) {
      db.close();
    }
    db = new SQL.Database(content);
    return db;
  }

  function getDb(): ConfigurableDatabase {
    return db ?? createDb();
  }

  const {id} = data;
  switch (data.action) {
    case 'open':
      // sql.js makes its own copy, and an ArrayBuffer needs none for the view
      createDb(data.buffer && (
        data.buffer instanceof Uint8Array ?
          data.buffer : new Uint8Array(data.buffer)
      ));
      return respond({id, ready: true});
    case 'exec':
      if (!data.sql) {
        throw new Error('exec: Missing query string');
      }
      return respond({
        id,
        results: getDb().exec(data.sql, data.params, data.config ?? {})
      });
    case 'each':
      getDb().each(
        data.sql,
        data.params,
        row => respond({id, row, finished: false}),
        () => respond({id, finished: true}),
        data.config ?? {}
      );
      return;
    case 'export': {
      const buffer = getDb().export();
      return respond({id, buffer}, [buffer.buffer]);
    }
    case 'close':
      if (db !== null) {
        db.close();
        db = null;
      }
      return respond({id});
    default:
      throw new Error(
        `Invalid action : ${(data as {action?: string}).action}`
      );
  }
}

// Both Vite and webpack 5 copy the file because of this pattern
const sqlWASM = new URL(
  'sql.js/dist/sql-wasm-browser.wasm', import.meta.url
).href;

if (typeof importScripts === "function") {
  db = null;
  const sqlModuleReady = initSqlJs({locateFile: () => sqlWASM});
  self.onmessage = function onmessage({data}: MessageEvent<WorkerRequest>) {
    return sqlModuleReady
      .then(SQL => handleRequest(SQL, data))
      .catch((error: Error) => (
        respond({id: data.id, error: error.message})
      ));
  };
}
