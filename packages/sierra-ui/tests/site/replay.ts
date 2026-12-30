import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const E2E = path.join(import.meta.dirname, '../../../../e2e');
const FOLDER = path.join(import.meta.dirname, 'recordings');

/** The public services in place of the ones the development site uses */
const LIVE: Array<[RegExp, string]> = [
  [/\/cms\.hivdb\.org\/chiro-dev2?\//, '/cms.hivdb.org/chiro-prod/'],
  [/^http:\/\/localhost:8111\/sierra\/rest/, 'https://hivdb.stanford.edu'],
  [/^http:\/\/localhost:\d+\/Sierra-EBV/, 'https://hivdb.stanford.edu/ebv'],
  [/^http:\/\/localhost:\d+\/Sierra-HBV/, 'https://hivdb.stanford.edu/hbv'],
  [/^http:\/\/localhost:\d+\/Sierra-HCV/, 'https://hivdb.stanford.edu/hcv']
];

/** Reads a file of e2e/data, which the browser tests use too. */
export const readData = (name: string): Buffer => {
  const content = fs.readFileSync(path.join(E2E, 'data', name));
  return name.endsWith('.gz') ? zlib.gunzipSync(content) : content;
};

// White space in a query has no meaning
function normalize(body: string): string {
  try {
    const {operationName, query, variables} = JSON.parse(body);
    return JSON.stringify([
      operationName, query.replace(/\s+/g, ' ').trim(), variables
    ]);
  }
  catch {
    return body;
  }
}

// A lineage that the page has to fetch on its own, see e2e/replay.js
const PANGOLIN_URL = 'http://pangolin.test/pangolin-result.json';
const PANGOLIN = {
  version: null,
  latestVersion: null,
  loaded: false,
  asyncResultsURI: PANGOLIN_URL,
  taxon: null,
  lineage: null,
  probability: null,
  status: null,
  note: null,
  __typename: 'Pangolin'
};
const PANGOLIN_RESULT = {
  reportTimestamp: '2026-01-15T20:00:00Z',
  version: 'PANGO-v1.0',
  reports: [
    {taxon: 'sample', lineage: 'B.1.351', probability: 1, status: 'pass_qc'}
  ]
};

function fetchLive(url: string, body: string): Buffer | string {
  // Sierra-SARS2 needs an AWS account for PANGO lineages
  const query = body.replace(/pangolin\(\w+: \w+\) \{[^}]*\}/g, '');
  const response = curl(url, query);
  if (query === body) {
    return response;
  }
  const {data, ...rest} = JSON.parse(response.toString());
  for (const result of data.sequenceAnalysis ?? data.sequenceReadsAnalysis) {
    result.pangolin = PANGOLIN;
  }
  return JSON.stringify({...rest, data});
}

// curl honors the proxy settings of the environment
const curl = (url: string, body: string) => execFileSync('curl', [
  '-sS', '--fail-with-body', '--compressed',
  LIVE.reduce((result, [from, to]) => result.replace(from, to), url),
  ...(body ?
    ['-H', 'Content-Type: application/json', '--data-binary', '@-'] : [])
], {input: body, maxBuffer: 1 << 30});

/** The requests that nothing was recorded for */
export const unrecorded: string[] = [];

/**
 * Stands in for `fetch`. The answers are those of the real services, stored in
 * recordings/ or by the browser tests, which name them alike. A changed query has no recording, run the test once with
 * RECORD=1 to add it, and delete the file of the old one.
 */
export async function replay(
  input: string | URL | Request,
  init?: RequestInit
): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  const body = String(init?.body ?? '');
  if (url === PANGOLIN_URL) {
    return Response.json(PANGOLIN_RESULT);
  }
  const digest = createHash('sha256')
    .update(init?.method ?? 'GET')
    .update(url)
    .update(normalize(body))
    .digest('hex')
    .slice(0, 12);
  const name = path.basename(url.split(/[?#]/)[0]).replace(/[^\w.-]/g, '_');
  const shared = path.join(E2E, 'recordings', `${name}-${digest}.gz`);
  const file = fs.existsSync(shared) ?
    shared : path.join(FOLDER, path.basename(shared));
  if (!fs.existsSync(file) && process.env.RECORD) {
    fs.mkdirSync(FOLDER, {recursive: true});
    fs.writeFileSync(file, zlib.gzipSync(fetchLive(url, body), {level: 9}));
  }
  if (!fs.existsSync(file)) {
    unrecorded.push(`${url} ${body.slice(0, 200)}`);
    return new Response('Not recorded', {status: 404});
  }
  return new Response(new Uint8Array(zlib.gunzipSync(fs.readFileSync(file))), {
    headers: {'content-type': body ? 'application/json' : 'text/plain'}
  });
}
