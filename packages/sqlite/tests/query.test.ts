import {renderHook, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

// The real worker code and the real SQLite, but in the thread of the test
vi.mock('sql.js', async importOriginal => {
  const {default: initSqlJs} = await importOriginal<{default: any}>();
  return {default: () => initSqlJs()};
});

type Listener = (event: {data: any}) => void;

const listeners = new Set<Listener>();
const createWorker = vi.fn(() => ({
  addEventListener: (_: string, listener: Listener) => listeners.add(listener),
  removeEventListener: (_: string, listener: Listener) => (
    listeners.delete(listener)
  ),
  postMessage: (data: unknown) => self.onmessage!({data} as MessageEvent)
}));
vi.mock('../src/create-worker', () => ({default: createWorker}));

const DATABASE = {dbName: 'covid-drdb', dbVersion: '1'};

async function makeDatabase(): Promise<ArrayBuffer> {
  const {default: initSqlJs} = await import('sql.js');
  const db = new (await initSqlJs()).Database();
  db.run(`
    CREATE TABLE variants (var_name TEXT, as_wildtype INTEGER);
    INSERT INTO variants VALUES ('Alpha', 0), ('Beta', 0), ('B', 1);
  `);
  return db.export().buffer as ArrayBuffer;
}

/** Sends a message to the worker and returns its answers. */
async function send(message: object, answers = 1): Promise<any[]> {
  const received: any[] = [];
  const listener: Listener = ({data}) => received.push(data);
  listeners.add(listener);
  self.onmessage!({data: message} as MessageEvent);
  await waitFor(() => expect(received).toHaveLength(answers));
  listeners.delete(listener);
  return received;
}

beforeEach(async () => {
  vi.resetModules();
  listeners.clear();
  createWorker.mockClear();
  // leaves two workers for the queries
  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(6);
  vi.stubGlobal('importScripts', () => null);
  vi.stubGlobal('postMessage', (data: unknown) => (
    [...listeners].forEach(listener => listener({data}))
  ));
  const database = await makeDatabase();
  vi.stubGlobal('fetch', vi.fn(async () => new Response(database)));
  await import('../src/worker');
});

afterEach(() => {
  self.onmessage = null;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useQuery', () => {
  it('returns the records of a query', async () => {
    const {useQuery} = await import('../src');
    const {result, rerender} = renderHook(
      props => useQuery({...DATABASE, ...props}),
      {initialProps: {
        sql: 'SELECT * FROM variants WHERE as_wildtype = $wild ORDER BY 1',
        params: {$wild: 0},
        camel: true
      }}
    );
    expect(result.current).toEqual({isPending: true});
    await waitFor(() => expect(result.current).toEqual({
      payload: [
        {varName: 'Alpha', asWildtype: 0}, {varName: 'Beta', asWildtype: 0}
      ],
      isPending: false
    }));
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/' +
      'covid-drdb/covid-drdb-1.db',
      {cache: 'default'}
    );

    rerender({
      sql: 'SELECT * FROM variants WHERE as_wildtype = $wild',
      params: {$wild: 1},
      camel: false
    });
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.payload).toEqual([
      {var_name: 'B', as_wildtype: 1}
    ]));

    rerender({
      sql: 'SELECT * FROM variants WHERE as_wildtype = $wild',
      params: {$wild: 2},
      camel: false
    });
    await waitFor(() => expect(result.current.payload).toEqual([]));
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('shares the workers between many queries', async () => {
    const {useQuery} = await import('../src');
    const hooks = [1, 2, 3, 4, 5].map(number => renderHook(() => useQuery({
      ...DATABASE, sql: `SELECT ${number} AS number`
    })));
    await waitFor(() => expect(
      hooks.map(({result}) => result.current.payload)
    ).toEqual([1, 2, 3, 4, 5].map(number => [{number}])));
    expect(createWorker).toHaveBeenCalledTimes(2);
  });

  it('logs the error of a query', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => null);
    const {useQuery} = await import('../src');
    renderHook(() => useQuery({...DATABASE, sql: 'SELECT * FROM missing'}));
    await waitFor(() => expect(log).toHaveBeenCalledWith(
      'SELECT * FROM missing', undefined, 'no such table: missing'
    ));
  });

  it.each(['sql', 'dbVersion', 'dbName', 'baseURI'])(
    'requires %s', async name => {
      vi.spyOn(console, 'error').mockImplementation(() => null);
      const {useQuery} = await import('../src');
      const options = {...DATABASE, sql: 'SELECT 1', [name]: ''};
      expect(() => renderHook(() => useQuery(options)))
        .toThrow(`Required parameter "${name}" is empty`);
    }
  );
});

it('loadBinary fails if there is no such version', async () => {
  vi.stubGlobal('fetch', async () => new Response('', {status: 403}));
  const {loadBinary} = await import('../src');
  await expect(loadBinary('https://test/2.db'))
    .rejects.toThrow('Resource not found: https://test/2.db');
});

describe('worker', () => {
  it('returns the rows one by one', async () => {
    await send({id: 1, action: 'open', buffer: await makeDatabase()});
    expect(await send({
      id: 2,
      action: 'each',
      sql: 'SELECT var_name FROM variants WHERE as_wildtype = 0'
    }, 3)).toEqual([
      {id: 2, row: {var_name: 'Alpha'}, finished: false},
      {id: 2, row: {var_name: 'Beta'}, finished: false},
      {id: 2, finished: true}
    ]);
  });

  it('exports and closes a database', async () => {
    await send({id: 1, action: 'exec', sql: 'CREATE TABLE a (b)'});
    const [{buffer}] = await send({id: 2, action: 'export'});
    expect(new TextDecoder().decode(buffer.slice(0, 15)))
      .toBe('SQLite format 3');
    expect(await send({id: 3, action: 'close'})).toEqual([{id: 3}]);
  });

  it('reports errors', async () => {
    expect(await send({id: 1, action: 'exec'})).toEqual([
      {id: 1, error: 'exec: Missing query string'}
    ]);
    expect(await send({id: 2, action: 'unknown'})).toEqual([
      {id: 2, error: 'Invalid action : unknown'}
    ]);
  });
});
