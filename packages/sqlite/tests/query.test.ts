import {renderHook, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

// The real worker code and the real SQLite, but in the thread of the test
vi.mock('sql.js', async importOriginal => {
  const {default: initSqlJs} = await importOriginal<{default: any}>();
  return {default: () => initSqlJs()};
});

type Listener = (event: {data: any}) => void;

const listeners = new Set<Listener>();
/** The last import of worker.ts, as the workers are loaded one by one */
let loading: Promise<unknown> = Promise.resolve();
let lastId = 0;

/** Loads its own copy of worker.ts, so that each worker has its own database */
class FakeWorker {
  static busy = 0;
  static mostBusy = 0;

  terminate = vi.fn();
  #listeners: Record<string, Set<Listener>> = {
    message: new Set(), error: new Set()
  };
  #handler = loading = loading.then(async () => {
    vi.resetModules();
    await import('../src/worker');
    return self.onmessage as unknown as Listener;
  });

  addEventListener(type: string, listener: Listener) {
    this.#listeners[type].add(listener);
  }

  removeEventListener(type: string, listener: Listener) {
    this.#listeners[type].delete(listener);
  }

  emit(type: string, event: object) {
    [...this.#listeners[type]].forEach(listener => listener(event as any));
  }

  postMessage(message: {id: number; action: string}) {
    const data = structuredClone(message);
    // All workers answer through the same postMessage
    const id = data.id = --lastId;
    const isQuery = data.action === 'exec';
    if (isQuery) {
      FakeWorker.busy ++;
      FakeWorker.mostBusy = Math.max(FakeWorker.mostBusy, FakeWorker.busy);
    }
    const answer: Listener = event => {
      if (event.data.id === id) {
        listeners.delete(answer);
        if (isQuery) {
          FakeWorker.busy --;
        }
        this.emit('message', {data: {...event.data, id: message.id}});
      }
    };
    listeners.add(answer);
    this.#handler.then(async handler => {
      if (isQuery) {
        // all workers are ready before the first query ends, so they overlap
        await loading;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      (handler as Listener)({data});
    });
  }
}

const createWorker = vi.fn(() => new FakeWorker());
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
  createWorker.mockReset().mockImplementation(() => new FakeWorker());
  FakeWorker.busy = FakeWorker.mostBusy = 0;
  // leaves two workers for the queries
  vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(3);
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

  it.each([
    {cores: 1, workers: 1},
    {cores: 2, workers: 1},
    {cores: 4, workers: 3},
    {cores: 5, workers: 4},
    {cores: 16, workers: 4}
  ])('runs $workers queries at once with $cores cores', async (
    {cores, workers}
  ) => {
    vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(cores);
    const {useQuery} = await import('../src');
    const numbers = [1, 2, 3, 4, 5, 6, 7];
    const hooks = numbers.map(number => renderHook(() => useQuery({
      ...DATABASE, sql: `SELECT ${number} AS number`
    })));
    await waitFor(() => expect(
      hooks.map(({result}) => result.current.payload)
    ).toEqual(numbers.map(number => [{number}])));
    expect(createWorker).toHaveBeenCalledTimes(workers);
    expect(FakeWorker.mostBusy).toBe(workers);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('uses an idle worker again instead of starting another', async () => {
    const {useQuery} = await import('../src');
    const {result, rerender} = renderHook(
      ({number}) => useQuery({
        ...DATABASE, sql: `SELECT ${number} AS number`
      }),
      {initialProps: {number: 1}}
    );
    for (const number of [1, 2, 3]) {
      rerender({number});
      await waitFor(() => expect(result.current.payload).toEqual([{number}]));
    }
    expect(createWorker).toHaveBeenCalledOnce();
  });

  it('returns the error of a query and keeps the worker', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => null);
    const {useQuery} = await import('../src');
    const {result, rerender} = renderHook(
      ({sql}) => useQuery({...DATABASE, sql}),
      {initialProps: {sql: 'SELECT * FROM missing'}}
    );
    await waitFor(() => expect(result.current).toEqual({
      isPending: false, error: new Error('no such table: missing')
    }));
    expect(log).toHaveBeenCalledWith(
      'SELECT * FROM missing', undefined, 'no such table: missing'
    );
    rerender({sql: 'SELECT 1 AS number'});
    await waitFor(() => expect(result.current).toEqual({
      isPending: false, payload: [{number: 1}]
    }));
    expect(createWorker).toHaveBeenCalledOnce();
  });

  it('downloads the database again after a failure', async () => {
    const download = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const {useQuery} = await import('../src');
    const options = {...DATABASE, sql: 'SELECT 1 AS number'};
    // more queries than workers: those that wait must not get stuck
    const failed = [1, 2, 3, 4].map(() => renderHook(() => useQuery(options)));
    await waitFor(() => failed.forEach(({result}) => (
      expect(result.current.error?.message).toBe('Failed to fetch')
    )));

    vi.mocked(fetch).mockImplementation(download);
    const {result} = renderHook(() => useQuery(options));
    await waitFor(() => (
      expect(result.current.payload).toEqual([{number: 1}])
    ));
  });

  it('replaces a worker that cannot open the database', async () => {
    const {useQuery} = await import('../src');
    const broken = new FakeWorker();
    vi.spyOn(broken, 'postMessage').mockImplementation(({id}) => {
      broken.emit('message', {data: {id, error: 'out of memory'}});
    });
    createWorker.mockReturnValueOnce(broken);
    const {result} = renderHook(() => useQuery({
      ...DATABASE, sql: 'SELECT 1 AS number'
    }));
    await waitFor(() => (
      expect(result.current.error?.message).toBe('out of memory')
    ));
    expect(broken.terminate).toHaveBeenCalledOnce();
  });

  it('replaces a worker that crashes', async () => {
    vi.spyOn(navigator, 'hardwareConcurrency', 'get').mockReturnValue(1);
    const {useQuery} = await import('../src');
    const broken = new FakeWorker();
    vi.spyOn(broken, 'postMessage').mockImplementation(() => {
      broken.emit('error', {message: 'crash'});
    });
    createWorker.mockReturnValueOnce(broken);
    const hooks = [1, 2].map(number => renderHook(() => useQuery({
      ...DATABASE, sql: `SELECT ${number} AS number`
    })));
    await waitFor(() => {
      expect(hooks[0].result.current.error?.message)
        .toBe('SQLite worker crashed: crash');
      // it had to wait for the only worker
      expect(hooks[1].result.current.payload).toEqual([{number: 2}]);
    });
    expect(broken.terminate).toHaveBeenCalledOnce();
    expect(createWorker).toHaveBeenCalledTimes(2);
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

  vi.stubGlobal('fetch', async () => new Response('', {status: 500}));
  await expect(loadBinary('https://test/2.db'))
    .rejects.toThrow('Cannot download https://test/2.db: HTTP 500');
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
    // The next one starts with a new database
    expect(await send({id: 4, action: 'exec', sql: 'SELECT 1 AS one'}))
      .toEqual([{id: 4, results: [{columns: ['one'], values: [[1]]}]}]);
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
