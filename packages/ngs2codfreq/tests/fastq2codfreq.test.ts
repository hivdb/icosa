import axios from 'axios';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {makeDownload} from '@hivdb/files/download';
import fastq2codfreq, {
  downloadCodfreqs, restoreTask, saveAllFiles
} from '../src/fastq2codfreq';

vi.mock('axios');
vi.mock('@hivdb/files/download', () => ({makeDownload: vi.fn()}));
vi.mock('sleep-promise', () => ({default: async () => null}));

const API = 'https://codfreq-api.hivdb.org';
const S3 = 'https://s3.test/';

/** Answers of the service by path, the last one is repeated */
let answers: Record<string, any[]>;
/** Stops every upload in the middle */
let uploadError: Error | null;
let requests: [path: string, body: any][];

const nextAnswer = (path: string) => {
  const queue = answers[path];
  const answer = queue.length > 1 ? queue.shift() : queue[0];
  if (answer instanceof Error) {
    throw answer;
  }
  return answer;
};

const rejection = (error: string) => (
  Object.assign(new Error('400'), {response: {data: {error}}})
);

/** The parts in which the network delivers a text */
const stream = (...chunks: string[]) => new Response(new ReadableStream({
  start(controller) {
    const encoder = new TextEncoder();
    chunks.forEach(chunk => controller.enqueue(encoder.encode(chunk)));
    controller.close();
  }
}));

async function collect<T>(steps: AsyncIterable<T>): Promise<T[]> {
  const result: T[] = [];
  for await (const step of steps) {
    result.push(step);
  }
  return result;
}

const CODFREQS = [
  {name: 'a', gene: {name: 'PR'}, reads: [{codon: 'CCT'}]},
  {name: 'b} \\"é', gene: {name: 'RT'}, reads: []}
];
const codfreqsJSON = (codfreqs: unknown[]) => (
  `{"taskKey": "key", "codfreqs": [${
    codfreqs.map(codfreq => JSON.stringify(codfreq)).join(', ')
  }]}`
);

const log = (ecsTaskId: string, ...events: object[]) => ({
  ecsTaskId, events
});

beforeEach(() => {
  requests = [];
  uploadError = null;
  answers = {
    '/create-task': [{
      taskKey: 'key', lastUpdatedAt: '2026-01-02', status: 'created'
    }],
    '/direct-upload': [{presignedPosts: [
      {url: `${S3}1`, fields: {key: 'k1'}}, {url: `${S3}2`, fields: {}}
    ]}],
    '/trigger-runner': [{}],
    '/fetch-runner-logs': [{status: 'success', taskEvents: []}],
    '/fetch-codfreqs': [() => stream(codfreqsJSON(CODFREQS))]
  };
  vi.mocked(axios.post).mockImplementation(async (url, body, config) => {
    if (url.startsWith(S3)) {
      const size = ((body as FormData).get('file') as File).size;
      requests.push([url, Object.fromEntries(body as FormData)]);
      config!.onUploadProgress!({loaded: size / 2} as any);
      await new Promise(resolve => setTimeout(resolve, 5));
      if (uploadError) {
        throw uploadError;
      }
      config!.onUploadProgress!({loaded: size} as any);
      return {};
    }
    const path = url.replace(API, '');
    requests.push([path, body]);
    return {data: nextAnswer(path)};
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const path = url.replace(API, '');
    requests.push([path, init && JSON.parse(String(init.body))]);
    return nextAnswer(path)();
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('fastq2codfreq', () => {
  const FILES = [
    new File(['1234'], 'a_1.fastq'), new File(['123456'], 'a_2.fastq')
  ];
  const PAIRS = [{name: 'a', pair: FILES, n: 2}];
  const RUNNERS = [{profile: 'HIV1.json'}];

  it('uploads the files, runs the task and returns its result', async () => {
    const steps = await collect(fastq2codfreq(PAIRS, RUNNERS, {trim: true}));
    expect(steps.map(({step, count, total}) => [step, count, total]))
      .toEqual([
        ['create-task', 1, 1],
        ['upload-credential', 1, 1],
        ['upload:a_1.fastq', 2, 4],
        ['upload:a_1.fastq', 4, 4],
        ['upload:a_2.fastq', 3, 6],
        ['upload:a_2.fastq', 6, 6],
        ['trigger-runner', 1, 1],
        ['finish-task', 1, 1]
      ]);
    expect(steps.every(({taskKey}) => taskKey === 'key')).toBe(true);
    expect(steps.map(({loaded}) => loaded)).toEqual(
      [false, false, false, false, false, false, false, true]
    );
    expect(steps.at(-1)).toHaveProperty('codfreqs', CODFREQS);
    expect(requests).toEqual([
      ['/create-task', {options: {trim: true}}],
      [
        '/direct-upload',
        {taskKey: 'key', fileNames: ['a_1.fastq', 'a_2.fastq']}
      ],
      [`${S3}1`, {key: 'k1', file: FILES[0]}],
      [`${S3}2`, {file: FILES[1]}],
      ['/trigger-runner', {
        taskKey: 'key',
        runners: RUNNERS,
        pairInfo: [{name: 'a', pair: ['a_1.fastq', 'a_2.fastq'], n: 2}]
      }],
      ['/fetch-runner-logs', {taskKey: 'key'}],
      ['/fetch-codfreqs', {taskKey: 'key'}]
    ]);
  });

  it('uploads a file that has no pair', async () => {
    const pair = [FILES[0], null];
    await collect(fastq2codfreq([{name: 'a', pair, n: 1}], RUNNERS, {}));
    expect(requests[1][1].fileNames).toEqual(['a_1.fastq']);
    expect(requests.find(([path]) => path === '/trigger-runner')![1].pairInfo)
      .toEqual([{name: 'a', pair: ['a_1.fastq', null], n: 1}]);
  });

  describe('during a long upload', () => {
    /** Every upload takes some minutes */
    const uploadSlowly = async (minutes: number) => {
      let now = 0;
      const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
      const post = vi.mocked(axios.post).getMockImplementation()!;
      vi.mocked(axios.post).mockImplementation(async (url, ...args) => {
        now += url.startsWith(S3) ? minutes * 60000 : 0;
        return post(url, ...args);
      });
      const files = ['a', 'b', 'c'].map(name => new File(['12'], name));
      const pairs = files.map(file => ({name: file.name, pair: [file], n: 1}));
      await collect(fastq2codfreq(pairs, RUNNERS, {}));
      clock.mockRestore();
      return requests.filter(([path]) => /direct-upload|s3/.test(path))
        .map(([path, body]) => body.fileNames?.join() ?? path.replace(S3, ''));
    };
    const links = (...names: string[]) => ({
      presignedPosts: names.map(name => ({url: S3 + name, fields: {}}))
    });

    it('asks for new links before they expire', async () => {
      answers['/direct-upload'] = [
        links('1', '2', '3'), links('new2', 'new3'), links('newer3')
      ];
      expect(await uploadSlowly(40)).toEqual(
        ['a,b,c', '1', 'b,c', 'new2', 'c', 'newer3']
      );
    });

    it('keeps links that are still new', async () => {
      answers['/direct-upload'] = [links('1', '2', '3')];
      expect(await uploadSlowly(10)).toEqual(['a,b,c', '1', '2', '3']);
    });

    it('goes on if the server gives links only once', async () => {
      answers['/direct-upload'] = [
        links('1', '2', '3'),
        rejection('this task is no longer accept new files')
      ];
      expect(await uploadSlowly(40)).toEqual(
        ['a,b,c', '1', 'b,c', '2', 'c', '3']
      );
    });
  });

  it.each(['/create-task', '/direct-upload', '/trigger-runner'])(
    'reports that the service refused %s', async path => {
      answers[path] = [rejection('no space')];
      await expect(collect(fastq2codfreq(PAIRS, RUNNERS, {})))
        .rejects.toThrow('Server rejected our request: no space');
    }
  );

  it('reports that the network failed', async () => {
    answers['/create-task'] = [new Error('Network Error')];
    await expect(collect(fastq2codfreq(PAIRS, RUNNERS, {})))
      .rejects.toThrow('Network Error');
  });

  it('reports that an upload was interrupted', async () => {
    uploadError = new Error('Network Error');
    await expect(collect(fastq2codfreq(PAIRS, RUNNERS, {})))
      .rejects.toThrow('Network Error');
  });
});

describe('restoreTask', () => {
  it('shows the progress of the task', async () => {
    const first = {
      timestamp: 10, op: 'preprocess', status: 'working', query: 'x/a.fastq'
    };
    const progress = {
      timestamp: 30, op: 'progress', total: 9, fastqs: ['x/a_1', 'x/a_2']
    };
    answers['/fetch-runner-logs'] = [
      {status: 'working', taskEvents: [log('t1', first), log('t2')]},
      {status: 'success', taskEvents: [
        // the first event is sent again
        log(
          't1', first, {...first, timestamp: 20, status: 'done'},
          {...progress, count: 3}, {...progress, count: 3},
          {...progress, count: 9}
        ),
        log(
          't2',
          {
            timestamp: 5, op: 'trim', status: 'done', command: 'cutadapt',
            query: 'x/b.fastq'
          },
          {
            timestamp: 6, op: 'alignment', status: 'working',
            query: 'x/b.fastq', target: 'HXB2'
          },
          {timestamp: 7, op: 'unknown'},
          {timestamp: 8, op: 'warning', message: 'b: trimming was skipped'}
        )
      ]}
    ];
    const steps = await collect(restoreTask('key'));
    expect(
      steps.map(({step, description, count, total}) => (
        `${step} | ${description} | ${count}/${total}`
      ))
    ).toEqual([
      'create-task | Creating task... | 1/1',
      'trigger-runner | Triggering parallel task runners, this may take 1-2 ' +
        'minutes... | 1/1',
      'preprocess-t1-a.fastq | Pre-processing a.fastq using fastp... | 0/1',
      'preprocess-t1-a.fastq | Pre-processing a.fastq using fastp... | 1/1',
      'process-t1-a_1, a_2 | Processing file(s) a_1, a_2... | 3/9',
      'process-t1-a_1, a_2 | Processing file(s) a_1, a_2... | 9/9',
      'trim-t2-b.fastq | Trimming primer(s) of b.fastq using cutadapt... | ' +
        '1/1',
      'align-t2-b.fastq | Aligning b.fastq with HXB2 using Minimap2, this ' +
        'may take 1-2 minutes... | 0/1',
      'warning-b: trimming was skipped | b: trimming was skipped | 1/1',
      'finish-task | Task finished. | 1/1'
    ]);
    expect(steps.filter(step => (step as any).isWarning)).toHaveLength(1);
    expect(requests[1]).toEqual(
      ['/fetch-runner-logs', {taskKey: 'key', startTime: '11,1'}]
    );
  });

  it('fetches the result of a task without a log', async () => {
    answers['/fetch-runner-logs'] = [
      rejection('this task is not triggered yet')
    ];
    const steps = await collect(restoreTask('key'));
    expect(steps.at(-2)).toHaveProperty(
      'description', 'Try fetching task results...'
    );
    expect(steps.at(-1)).toHaveProperty('codfreqs', CODFREQS);
  });

  it('shows the reason of a failed task as it is', async () => {
    answers['/fetch-runner-logs'] = [Object.assign(new Error('400'), {
      response: {data: {status: 'failed', error: 'Damaged FASTQ file.'}}
    })];
    await expect(collect(restoreTask('key'))).rejects.toThrow(
      /^Damaged FASTQ file\.$/
    );
  });

  it('reports other errors', async () => {
    answers['/fetch-runner-logs'] = [rejection('task not found')];
    await expect(collect(restoreTask('key')))
      .rejects.toThrow('task not found');
  });

  const fetchResult = async (...chunks: string[]) => {
    answers['/fetch-codfreqs'] = [() => stream(...chunks)];
    return (await collect(restoreTask('key'))).at(-1);
  };

  it('puts together a result that comes in parts', async () => {
    const text = codfreqsJSON(CODFREQS);
    for (const size of [1, 7, 30, 64]) {
      expect(await fetchResult(...text.match(
        new RegExp(`.{1,${size}}`, 'g')
      )!)).toHaveProperty('codfreqs', CODFREQS);
    }
  });

  it('puts together a letter that comes in parts', async () => {
    const bytes = new TextEncoder().encode(codfreqsJSON(CODFREQS));
    answers['/fetch-codfreqs'] = [() => new Response(new ReadableStream({
      start(controller) {
        bytes.forEach(byte => controller.enqueue(new Uint8Array([byte])));
        controller.close();
      }
    }))];
    expect((await collect(restoreTask('key'))).at(-1))
      .toHaveProperty('codfreqs', CODFREQS);
  });

  it('reports a result that was cut off', async () => {
    await expect(fetchResult(codfreqsJSON(CODFREQS).slice(0, -5)))
      .rejects.toThrow('results are incomplete');
  });

  it('reports why the server refused to send the result', async () => {
    answers['/fetch-codfreqs'] = [() => Response.json(
      {error: 'this task is expired'}, {status: 400}
    )];
    await expect(collect(restoreTask('key')))
      .rejects.toThrow('Server rejected our request: this task is expired');
    answers['/fetch-codfreqs'] = [() => new Response('oops', {status: 502})];
    await expect(collect(restoreTask('key'))).rejects.toThrow('HTTP 502');
  });

  it('returns nothing if the task has no result', async () => {
    expect(await fetchResult(codfreqsJSON([])))
      .toHaveProperty('codfreqs', []);
  });

  it('returns all results that come in one part', async () => {
    const codfreqs = ['a', 'b', 'c', 'd'].map(name => ({name}));
    expect(await fetchResult(codfreqsJSON(codfreqs)))
      .toHaveProperty('codfreqs', codfreqs);
  });
});

describe('saveAllFiles', () => {
  it('fetches the files of all pages of the list', async () => {
    const page = (name: string, rest: object) => () => Response.json({
      files: [{fileName: name, url: `${S3}${name}`}], ...rest
    });
    answers['/fetch-allfiles'] = [
      page('a.txt', {isTruncated: true, nextToken: 'next'}),
      page('b.txt', {isTruncated: false})
    ];
    answers[`${S3}a.txt`] = [() => new Response('A')];
    answers[`${S3}b.txt`] = [() => new Response('B')];
    const files: string[] = [];
    const onFinish = vi.fn(() => files.push('finished'));
    await saveAllFiles('key', {
      onAddFile: async ({fileName, data, isBlob}) => {
        expect(isBlob).toBe(true);
        files.push(`${fileName}: ${await new Response(data).text()}`);
      },
      onFinish
    });
    expect(files).toEqual(['a.txt: A', 'b.txt: B', 'finished']);
    expect(requests.filter(([path]) => path === '/fetch-allfiles')).toEqual([
      ['/fetch-allfiles', {taskKey: 'key'}],
      ['/fetch-allfiles', {taskKey: 'key', nextToken: 'next'}]
    ]);
  });

  it('does not save an error as a file', async () => {
    answers['/fetch-allfiles'] = [() => Response.json({
      files: [{fileName: 'a.txt', url: `${S3}a.txt`}]
    })];
    answers[`${S3}a.txt`] = [() => new Response('no', {status: 403})];
    const onAddFile = vi.fn();
    await expect(saveAllFiles('key', {onAddFile, onFinish: () => {}}))
      .rejects.toThrow('Unable to download a.txt: HTTP 403');
    expect(onAddFile).not.toHaveBeenCalled();
  });

  it('reports that the network failed', async () => {
    answers['/fetch-allfiles'] = [new Error('Failed to fetch')];
    await expect(saveAllFiles('key', {
      onAddFile: () => {}, onFinish: () => {}
    })).rejects.toThrow('Failed to fetch');
  });
});

describe('downloadCodfreqs', () => {
  it('saves the ZIP file of the service', async () => {
    answers['/fetch-codfreqs-zip'] = [() => new Response('zip')];
    await downloadCodfreqs('key');
    expect(makeDownload).toHaveBeenCalledWith(
      'codfreqs.zip', 'application/zip', expect.objectContaining({size: 3}),
      true
    );
    expect(requests).toEqual([['/fetch-codfreqs-zip', {taskKey: 'key'}]]);
  });

  it('reports that the network failed', async () => {
    answers['/fetch-codfreqs-zip'] = [new Error('Failed to fetch')];
    await expect(downloadCodfreqs('key')).rejects.toThrow('Failed to fetch');
    expect(makeDownload).not.toHaveBeenCalled();
  });
});
