import axios, {type AxiosResponse} from 'axios';
import sleep from 'sleep-promise';

import {makeDownload} from '@hivdb/files/download';

import type {NGSOptions} from './options-form/types';
import type {
  CodFreq, FastqPair, NGSRunner, StepProgress, TaskProgress
} from './types';

const API_SERVER = 'https://codfreq-api.hivdb.org';

/** Upload links expire after an hour, older ones than this are replaced. */
const MAX_LINK_AGE = 30 * 60 * 1000;

/**
 * Shape of the server response when a new task is created.
 */
interface CreateTaskResponse {
  taskKey: string;
  lastUpdatedAt: string;
  status: string;
}

/**
 * Metadata returned for uploading a file directly to the server.
 */
interface PresignedPost {
  url: string;
  fields: Record<string, string>;
}

/**
 * Representation of a FASTQ file pair.
 */
type FilePair = Pick<FastqPair, 'name' | 'pair' | 'n'>;

/**
 * Tuple used internally to track upload progress.
 */
type UploadProgressTuple = [number, Promise<UploadProgressTuple> | null];

/** The settings of the steps that the task shall run */
type RequestOptions = Pick<
  NGSOptions, 'fastpConfig' | 'cutadaptConfig' | 'ivarConfig'
>;

/** Why the server refused a request */
interface ServerError {
  error: string;
  status?: string;
}

/** A page of the files that a task created */
interface AllFilesResponse {
  isTruncated: boolean;
  nextToken?: string;
  files: {fileName: string; url: string}[];
}

/** What a task runner reports in its log */
type RunnerEvent = {timestamp: number} & (
  | {op: 'preprocess'; status: string; query: string}
  | {op: 'trim'; status: string; query: string; command: string}
  | {op: 'alignment'; status: string; query: string; target: string}
  | {op: 'progress'; count: number; total: number; fastqs: (string | null)[]}
  | {op: 'warning'; message: string}
);

/**
 * A batch of log events emitted by the runner.
 */
interface RunnerLogEntry {
  ecsTaskId: string;
  events: RunnerEvent[];
}

/** The logs of all runners of a task */
interface RunnerLogsResponse {
  status: string;
  taskEvents: RunnerLogEntry[];
}

/**
 * Normalize server errors to a standard {@link Error} instance.
 *
 * @param e - Axios error object thrown by the request.
 * @throws Error wrapping the server response.
 */
function handleResponseError(e: unknown): never {
  const {response} = e as {response?: {data?: ServerError}};
  if (!response?.data) {
    throw e;
  }
  const {error, status} = response.data;
  if (status === 'failed') {
    // the runner explains what is wrong with the files
    throw new Error(error);
  }
  throw new Error(`Server rejected our request: ${error}`);
}

/**
 * Send a request whose answer is too large for a single JSON string.
 *
 * @param path - Path of the endpoint.
 * @param body - Content of the request.
 * @returns The answer, whose content is not read yet.
 * @throws Error with the message of the server if it refused the request.
 */
async function fetchAPI(path: string, body: object): Promise<Response> {
  const resp = await fetch(`${API_SERVER}${path}`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    let data: ServerError | undefined;
    try {
      data = await resp.json() as ServerError;
    }
    catch {
      // not an answer of the service itself
    }
    if (data?.error) {
      handleResponseError({response: {data}});
    }
    throw new Error(`Server rejected our request: HTTP ${resp.status}`);
  }
  return resp;
}

/**
 * Create a new asynchronous processing task on the server.
 *
 * @param options - Task configuration to send to the server.
 * @returns The task key and initial metadata.
 */
async function createTask(
  options: RequestOptions
): Promise<CreateTaskResponse> {
  let resp: AxiosResponse<CreateTaskResponse> | undefined;
  try {
    resp = await axios.post<CreateTaskResponse>(`${API_SERVER}/create-task`, {
      options
    });
  } catch (e) {
    handleResponseError(e);
  }
  if (!resp) {
    throw new Error('No response received from create-task endpoint');
  }
  const {taskKey, lastUpdatedAt, status} = resp.data;
  return {taskKey, lastUpdatedAt, status};
}


/**
 * Upload a single file to the server while yielding progress updates.
 *
 * @param file - File object to upload.
 * @param url - Presigned POST URL.
 * @param fields - Form fields required by the presigned POST.
 * @yields Progress information for the upload.
 */
async function* uploadFile(
  file: File,
  url: string,
  fields: Record<string, string>
): AsyncGenerator<StepProgress> {
  const formData = new FormData();
  for (const name in fields) {
    formData.append(name, fields[name]);
  }
  formData.append('file', file);
  const fileSize = file.size;
  let progress: Promise<UploadProgressTuple> | null = new Promise((resolve, reject) => axios
    .post(url, formData, {
      onUploadProgress: evt => {
        let nextProgress: Promise<UploadProgressTuple>;
        nextProgress = new Promise<UploadProgressTuple>((nextResolve, nextReject) => {
          if (evt.loaded >= fileSize) {
            return;
          }
          setTimeout(() => {
            resolve([
              evt.loaded,
              nextProgress
            ]);
            resolve = nextResolve;
            reject = nextReject;
          }, 0);
        });
      }
    })
    .then(() => resolve([fileSize, null]))
    .catch(e => reject(e)));
  let prevCount = 0;
    while (progress !== null) {
      const [count, nextProgress]: UploadProgressTuple = await progress;
      progress = nextProgress;
    if (count < fileSize && count > prevCount) {
      yield {
        step: `upload:${file.name}`,
        description: `Uploading ${file.name}...`,
        count,
        total: fileSize
      };
      prevCount = count;
    }
  }
  yield {
    step: `upload:${file.name}`,
    description: `Uploaded ${file.name}`,
    count: fileSize,
    total: fileSize
  };
}


/**
 * Ask the server for links to upload files.
 *
 * @param taskKey - Identifier of the server-side task.
 * @param fileNames - Names of the files.
 * @returns One link per file, in the same order.
 */
async function createUploadLinks(
  taskKey: string,
  fileNames: string[]
): Promise<PresignedPost[]> {
  let resp: AxiosResponse<{presignedPosts: PresignedPost[]}> | undefined;
  try {
    resp = await axios.post<{presignedPosts: PresignedPost[]}>(
      `${API_SERVER}/direct-upload`,
      {taskKey, fileNames}
    );
  } catch (e) {
    handleResponseError(e);
  }
  if (!resp) {
    throw new Error('No response received from direct-upload endpoint');
  }
  return resp.data.presignedPosts;
}


/**
 * Upload all FASTQ files for the task, yielding progress events for each.
 *
 * @param taskKey - Identifier of the server-side task.
 * @param filePairs - Collection of FASTQ file pairs to upload.
 */
async function* uploadFiles(
  taskKey: string,
  filePairs: FilePair[]
): AsyncGenerator<StepProgress> {
  const files = filePairs.reduce<File[]>(
    (acc, {pair}) => [
      ...acc,
      ...pair.filter((f): f is File => Boolean(f))
    ],
    []
  );
  const fileNames = files.map(({name}) => name);
  let createdAt = Date.now();
  const links = await createUploadLinks(taskKey, fileNames);
  yield {
    step: 'upload-credential',
    description: 'Retrieving uploading credential...',
    count: 1,
    total: 1
  };
  for (let i = 0; i < files.length; i ++) {
    const file = files[i];
    if (Date.now() - createdAt > MAX_LINK_AGE) {
      const now = Date.now();
      try {
        links.splice(
          i, files.length, ...await createUploadLinks(taskKey, fileNames.slice(i))
        );
        createdAt = now;
      }
      catch {
        // an older server gives links only once, these may still be valid
      }
    }
    const {url, fields} = links[i];
    for await (const progress of uploadFile(file, url, fields)) {
      yield progress;
    }
  }
}


/**
 * Ask the server to start processing the uploaded files.
 *
 * @param taskKey - Task identifier returned by {@link createTask}.
 * @param filePairs - Files that have been uploaded for the task.
 * @param runners - Runner configuration object passed through to the API.
 */
async function triggerRunner(
  taskKey: string,
  filePairs: FilePair[],
  runners: NGSRunner[] | undefined
): Promise<void> {
  const pairInfo = filePairs.map(
    ({name, pair, n}) => ({
      name,
      pair: pair.map(f => (f ? f.name : null)),
      n
    })
  );

  try {
    await axios.post(
      `${API_SERVER}/trigger-runner`,
      {
        taskKey,
        runners, //: [{
        //  profile: 'SARS2.json'
        //}],
        pairInfo
      }
    );
  } catch (e) {
    handleResponseError(e);
  }
}


/**
 * Gets the name of a file without the folders it is in.
 *
 * @param path - Path with slashes
 */
function getFileName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1];
}

/**
 * Stream progress events emitted by the server while processing files.
 *
 * @param taskKey - Identifier of the task whose progress is being tracked.
 */
async function* fetchRunnerProgress(
  taskKey: string
): AsyncGenerator<StepProgress> {
  let prevCounts: Record<string, number> = {};
  for await (const event of fetchRunnerLogs(taskKey)) {
    const {numTasks, ecsTaskId} = event;
    switch (event.op) {
      case 'preprocess': {
        const {status, query} = event;
        const qname = getFileName(query);
        yield {
          step: `preprocess-${ecsTaskId}-${qname}`,
          description: `Pre-processing ${qname} using fastp...`,
          count: status === 'working' ? 0 : 1,
          total: 1
        };
        break;
      }
      case 'trim': {
        const {status, command, query} = event;
        const qname = getFileName(query);
        yield {
          step: `trim-${ecsTaskId}-${qname}`,
          description: `Trimming primer(s) of ${qname} using ${command}...`,
          count: status === 'working' ? 0 : 1,
          total: 1
        };
        break;
      }
      case 'alignment': {
        const {status, query, target} = event;
        const qname = getFileName(query);
        yield {
          step: `align-${ecsTaskId}-${qname}`,
          description: (
            `Aligning ${qname} with ${target} using Minimap2, ` +
            'this may take 1-2 minutes...'
          ),
          count: status === 'working' ? 0 : 1,
          total: 1
        };
        break;
      }
      case 'progress': {
        const {count, total, fastqs} = event;
        const fnames = fastqs
          .filter((fn): fn is string => Boolean(fn))
          .map(getFileName);
        const fnamesText = fnames.join(', ');
        if (count > (prevCounts[fnamesText] || 0)) {
          yield {
            step: `process-${ecsTaskId}-${fnamesText}`,
            description: `Processing file(s) ${fnamesText}...`,
            numParallels: numTasks,
            parallelTaskId: ecsTaskId,
            count,
            total
          };
          prevCounts[fnamesText] = count;
        }
        break;
      }
      case 'warning': {
        const {message} = event;
        yield {
          // parallel tasks can have the same warning
          step: `warning-${message}`,
          description: message,
          isWarning: true,
          count: 1,
          total: 1
        };
        break;
      }
      default:
        continue;
    }
  }
}


/**
 * Fetch log events from the server, yielding them as they arrive.
 *
 * @param taskKey - Identifier of the task.
 */
async function* fetchRunnerLogs(
  taskKey: string
): AsyncGenerator<RunnerEvent & {ecsTaskId: string; numTasks: number}> {
  let startTime: number[] | undefined;
  while (true) {
    let resp: AxiosResponse<RunnerLogsResponse> | undefined;
    try {
      resp = await axios.post<RunnerLogsResponse>(`${API_SERVER}/fetch-runner-logs`, {
        taskKey,
        ...(startTime ? {startTime: startTime.join(',')} : {})
      });
    } catch (e) {
      handleResponseError(e);
    }
    if (!resp) {
      throw new Error('No response received from fetch-runner-logs endpoint');
    }
    const {status, taskEvents} = resp.data;
    const numTasks = taskEvents.length;
    const newStartTime: number[] = [];
    for (let i = 0; i < numTasks; i ++) {
      const curStartTs: number = startTime?.[i] ?? 1;
      const {ecsTaskId, events}: RunnerLogEntry = taskEvents[i];
      for (const event of events) {
        if (event.timestamp < curStartTs) {
          continue;
        }
        yield {
          ecsTaskId,
          numTasks,
          ...event
        };
      }
      newStartTime.push(Math.max(
        curStartTs,
        events.length > 0 ?
          events[events.length - 1].timestamp + 1 : 1
      ));
    }
    if (status === 'success') {
      break;
    }
    startTime = newStartTime;
    await sleep(5000);
  }
}


/**
 * Download all files associated with a task and forward them to callbacks.
 *
 * @param taskKey - Identifier of the task to download files from.
 * @param handlers - Callback hooks for each file and completion.
 */
export async function saveAllFiles(
  taskKey: string,
  {onAddFile, onFinish}: {
    onAddFile: (args: {fileName: string; data: Blob; isBlob: boolean}) => Promise<void> | void;
    onFinish: () => Promise<void> | void;
  }
): Promise<void> {
  let nextToken: string | undefined;
  let isTruncated: boolean | undefined;
  do {
    const resp = await fetchAPI('/fetch-allfiles', {taskKey, nextToken});
    const payload = await resp.json() as AllFilesResponse;
    isTruncated = payload.isTruncated;
    nextToken = payload.nextToken;
    for (const {fileName, url} of payload.files) {
      const fileResp = await fetch(url);
      if (!fileResp.ok) {
        throw new Error(
          `Unable to download ${fileName}: HTTP ${fileResp.status}`
        );
      }
      await onAddFile({
        fileName,
        data: await fileResp.blob(),
        isBlob: true
      });
    }
  } while (isTruncated);

  await onFinish();
}

/**
 * Trigger download of codfreq results as a ZIP archive.
 *
 * @param taskKey - Identifier of the task whose results to download.
 */
export async function downloadCodfreqs(taskKey: string): Promise<void> {
  const resp = await fetchAPI('/fetch-codfreqs-zip', {taskKey});
  await makeDownload(
    'codfreqs.zip',
    'application/zip',
    await resp.blob(),
    true
  );
}

/**
 * Fetch the results of a finished task.
 *
 * @param taskKey - Identifier of the task.
 */
async function fetchCodfreqs(taskKey: string): Promise<CodFreq[]> {
  const resp = await fetchAPI('/fetch-codfreqs', {taskKey});
  if (!resp.body) {
    throw new Error('Invalid codfreqs response');
  }
  // The response can be larger than the longest string that a browser allows,
  // so every codfreq is cut out and parsed on its own.
  const beginMarker = '"codfreqs": [';
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  const codfreqs: CodFreq[] = [];
  let text = '';
  let begin = false;
  let start = 0;
  let offset = 0;
  let depth = 0;
  let inString = false;

  while (true) {
    const {done, value} = await reader.read();
    if (done) {
      break;
    }
    // drop what is parsed already
    text = text.slice(start) + decoder.decode(value, {stream: true});
    offset -= start;
    start = 0;
    if (!begin) {
      const idx = text.indexOf(beginMarker);
      if (idx < 0) {
        continue;
      }
      offset = idx + beginMarker.length;
      begin = true;
    }
    for (; offset < text.length; offset ++) {
      const char = text[offset];
      if (inString) {
        if (char === '\\') {
          offset ++;
        }
        else if (char === '"') {
          inString = false;
        }
      }
      else if (char === '"') {
        inString = true;
      }
      else if (char === '{') {
        if (depth === 0) {
          start = offset;
        }
        depth ++;
      }
      else if (char === '}') {
        depth --;
        if (depth === 0) {
          codfreqs.push(
            JSON.parse(text.slice(start, offset + 1)) as CodFreq
          );
          start = offset + 1;
        }
      }
      else if (char === ']' && depth === 0) {
        return codfreqs;
      }
    }
  }
  // the end of the list was not reached
  throw new Error('Network Error: the results are incomplete');
}


/**
 * Restore a previously created task and stream progress events.
 *
 * @param taskKey - Unique identifier of the task.
 */
export async function * restoreTask(
  taskKey: string
): AsyncGenerator<TaskProgress> {
  const loaded = false;
  yield {
    loaded,
    taskKey,
    step: 'create-task',
    description: 'Creating task...',
    count: 1,
    total: 1
  };
  yield {
    loaded,
    taskKey,
    step: 'trigger-runner',
    description: (
      'Triggering parallel task runners, this may take 1-2 minutes...'
    ),
    count: 1,
    total: 1
  };
  try {
    for await (const progress of fetchRunnerProgress(taskKey)) {
      yield {
        loaded,
        taskKey,
        ...progress
      };
    }
  }
  catch (e) {
    if (
      e instanceof Error &&
      /this task is not triggered yet/.test(e.message)
    ) {
      yield {
        loaded,
        taskKey,
        step: 'trigger-runner',
        description: 'Try fetching task results...',
        count: 1,
        total: 1
      };
    }
    else {
      throw e;
    }
  }
  const codfreqs = await fetchCodfreqs(taskKey);
  yield {
    loaded: true,
    taskKey,
    step: 'finish-task',
    description: 'Task finished.',
    count: 1,
    total: 1,
    codfreqs
  };
}


/**
 * Upload FASTQ pairs, trigger codfreq generation and stream progress.
 *
 * @param filePairs - Array of file pair descriptors.
 * @param runners - Runner configuration.
 * @param options - Task options sent to the API.
 */
export default async function * fastq2codfreq(
  filePairs: FilePair[],
  runners: NGSRunner[] | undefined,
  options: RequestOptions
): AsyncGenerator<TaskProgress> {
  const {taskKey} = await createTask(options);
  const loaded = false;
  yield {
    loaded,
    taskKey,
    step: 'create-task',
    description: 'Creating task...',
    count: 1,
    total: 1
  };
  for await (const progress of uploadFiles(taskKey, filePairs)) {
    yield {
      loaded,
      taskKey,
      ...progress
    };
  }
  await triggerRunner(taskKey, filePairs, runners);
  yield {
    loaded,
    taskKey,
    step: 'trigger-runner',
    description: (
      'Triggering parallel task runners, this may take 1-2 minutes...'
    ),
    count: 1,
    total: 1
  };
  for await (const progress of fetchRunnerProgress(taskKey)) {
    yield {
      loaded,
      taskKey,
      ...progress
    };
  }
  const codfreqs = await fetchCodfreqs(taskKey);
  yield {
    loaded: true,
    taskKey,
    step: 'finish-task',
    description: 'Task finished.',
    count: 1,
    total: 1,
    codfreqs
  };
}
