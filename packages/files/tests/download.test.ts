import {act, renderHook} from '@testing-library/react';
import JSZip from 'jszip';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {
  makeDownload, makeZip, showFilePicker, useDownload
} from '../src/download';

const NOW = 1767312000000;

/** Files that the browser put into its folder for downloads */
let downloads: Array<[name: string | null, content: Blob]>;

const readBlob = (blob: Blob) => new Promise<ArrayBuffer>(resolve => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as ArrayBuffer);
  reader.readAsArrayBuffer(blob);
});

const text = async (blob: Blob) => (
  new TextDecoder().decode(await readBlob(blob))
);

/** The files in a ZIP file */
async function unzip(blob: Blob) {
  const {files} = await JSZip.loadAsync(await readBlob(blob));
  return Object.fromEntries(await Promise.all(
    Object.values(files).filter(({dir}) => !dir).map(
      async file => [file.name, await file.async('string')]
    )
  ));
}

/** A file on the disk that the user has chosen */
function makeFileHandle() {
  const written: Blob[] = [];
  const close = vi.fn();
  return {
    written,
    close,
    createWritable: async () => ({
      write: async (data: Blob) => {
        written.push(data);
      },
      close
    })
  };
}

/** A folder on the disk that the user has chosen */
function makeDirectoryHandle() {
  const files: Record<string, ReturnType<typeof makeFileHandle>> = {};
  const makeHandle = (path: string): any => ({
    getDirectoryHandle: async (name: string) => makeHandle(`${path}${name}/`),
    getFileHandle: async (name: string) => (
      files[path + name] = makeFileHandle()
    )
  });
  return {files, ...makeHandle('')};
}

beforeEach(() => {
  downloads = [];
  URL.revokeObjectURL = () => undefined;
  const blobs: Blob[] = [];
  vi.spyOn(Date.prototype, 'getTime').mockReturnValue(NOW);
  URL.createObjectURL = blob => `blob:${blobs.push(blob as Blob) - 1}`;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    function (this: HTMLAnchorElement) {
      downloads.push([
        this.getAttribute('download'),
        blobs[Number(this.getAttribute('href')!.slice(5))]
      ]);
    }
  );
});

afterEach(() => {
  delete window.showSaveFilePicker;
  delete window.showDirectoryPicker;
  vi.restoreAllMocks();
});

describe('showFilePicker', () => {
  it('suggests the name of the file', async () => {
    window.showSaveFilePicker = vi.fn(async () => 'handle');
    expect(await showFilePicker('a.csv')).toBe('handle');
    expect(window.showSaveFilePicker)
      .toHaveBeenCalledWith({suggestedName: 'a.csv'});
  });

  it('returns nothing if the browser has no picker', async () => {
    expect(await showFilePicker('a.csv')).toBeUndefined();
  });
});

describe('makeDownload', () => {
  it('puts the time into the name of the file', async () => {
    await makeDownload('table.v1.csv', 'text/csv', 'é');
    const [[name, blob]] = downloads;
    expect(name).toBe(`table.v1_${NOW}.csv`);
    expect(blob.type).toBe('text/csv');
    expect(await text(blob)).toBe('é');
  });

  it('saves a file without an extension', async () => {
    const blob = new Blob(['a']);
    await makeDownload('table', null, blob, true);
    expect(downloads).toEqual([[`table_${NOW}`, blob]]);
  });

  it('removes its link from the page', async () => {
    await makeDownload('a.csv', 'text/csv', 'a');
    await new Promise(resolve => setTimeout(resolve));
    expect(document.querySelector('a')).toBeNull();
  });

  it('takes a blob without being told', async () => {
    const blob = new Blob(['a']);
    await makeDownload('a.txt', null, blob);
    expect(downloads[0][1]).toBe(blob);
  });

  it('frees the memory after a while', async () => {
    vi.useFakeTimers();
    URL.revokeObjectURL = vi.fn();
    await makeDownload('a.csv', 'text/csv', 'a');
    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:0');
    vi.useRealTimers();
  });

  it('writes to the file that the user chooses', async () => {
    const handle = makeFileHandle();
    window.showSaveFilePicker = async () => handle;
    await makeDownload('a.csv', 'text/csv', 'content');
    expect(await text(handle.written[0])).toBe('content');
    expect(handle.close).toHaveBeenCalledOnce();
    expect(downloads).toEqual([]);
  });

  it('saves nothing if the user cancels', async () => {
    window.showSaveFilePicker = async () => {
      throw new DOMException('cancelled', 'AbortError');
    };
    await makeDownload('a.csv', 'text/csv', 'content');
    expect(downloads).toEqual([]);
  });

  it('downloads the file if the picker is not allowed', async () => {
    window.showSaveFilePicker = async () => {
      throw new DOMException('too late', 'SecurityError');
    };
    await makeDownload('a.csv', 'text/csv', 'content');
    expect(downloads).toHaveLength(1);
  });
});

it('makeZip puts all files in one folder', async () => {
  await makeZip('report.zip', [
    {fileName: 'a.txt', data: 'one'},
    {folder: 'more', fileName: 'b.txt', data: 'two'}
  ]);
  const [[name, blob]] = downloads;
  expect(name).toBe(`report_${NOW}.zip`);
  expect(await unzip(blob)).toEqual({
    'report/a.txt': 'one', 'report/more/b.txt': 'two'
  });
});

describe('useDownload', () => {
  const TYPES = [{accept: {'text/plain': ['.txt']}}];
  const setup = (multiple?: boolean, name = 'reads') => renderHook(
    () => useDownload({name, suffix: '.txt', types: TYPES, multiple})
  ).result;

  it('downloads many files as a ZIP file', async () => {
    const result = setup();
    expect(result.current.isDownloading).toBe(false);
    await act(() => result.current.onAddFile({
      fileName: 'a.txt', data: 'one', isBlob: false
    }));
    await act(() => result.current.onAddFile({
      folder: 'more', fileName: 'b.txt', data: new Blob(['two'])
    }));
    expect(result.current.isDownloading).toBe(true);
    expect(result.current.loadedFiles).toEqual(['a.txt', 'more/b.txt']);
    expect(downloads).toEqual([]);

    await act(() => result.current.onFinish());
    expect(result.current.isDownloading).toBe(false);
    expect(result.current.loadedFiles).toEqual([]);
    const [[name, blob]] = downloads;
    expect(name).toBe(`reads_${NOW}.zip`);
    expect(await unzip(blob)).toEqual({
      'reads/a.txt': 'one', 'reads/more/b.txt': 'two'
    });
  });

  it('replaces characters that a file name can\'t have', async () => {
    const result = setup();
    await act(() => result.current.onAddFile({
      fileName: 'a/b\\c:d*e?f"g<h>i|j.txt', data: '', isBlob: false
    }));
    expect(result.current.loadedFiles).toEqual(['a.b.c.d.e.f.g.h.i.j.txt']);
  });

  it('writes a ZIP file to the file that the user chooses', async () => {
    const handle = makeFileHandle();
    window.showSaveFilePicker = vi.fn(async () => handle);
    const result = setup(true, 'run 1/2');
    await act(() => result.current.onInit());
    expect(window.showSaveFilePicker).toHaveBeenCalledWith({
      suggestedName: 'run 1.2.zip',
      types: [{
        description: 'ZIP file', accept: {'application/zip': ['.zip']}
      }]
    });
    await act(() => result.current.onAddFile({
      fileName: 'a.txt', data: 'one', isBlob: false
    }));
    await act(() => result.current.onFinish());
    expect(await unzip(handle.written[0]))
      .toEqual({'run 1/2/a.txt': 'one'});
    expect(downloads).toEqual([]);
  });

  it('writes the files to the folder that the user chooses', async () => {
    const folder = makeDirectoryHandle();
    window.showDirectoryPicker = vi.fn(async () => folder);
    const result = setup();
    await act(() => result.current.onAddFile({
      fileName: 'a.txt', data: 'one', isBlob: false
    }));
    await act(() => result.current.onAddFile({
      folder: 'x/y', fileName: 'b:c.txt', data: 'two', isBlob: false
    }));
    await act(() => result.current.onFinish());
    expect(window.showDirectoryPicker).toHaveBeenCalledExactlyOnceWith({
      startIn: 'downloads', mode: 'readwrite', id: 'reads'
    });
    expect(Object.keys(folder.files)).toEqual(['a.txt', 'x/y/b.c.txt']);
    expect(await text(folder.files['x/y/b.c.txt'].written[0])).toBe('two');
    expect(downloads).toEqual([]);
  });

  it('downloads a single file', async () => {
    const result = setup(false);
    await act(() => result.current.onAddFile({
      fileName: 'a.txt', data: 'one', isBlob: false
    }));
    await act(() => result.current.onAddFile({
      fileName: '', data: 'two', isBlob: false
    }));
    expect(downloads.map(([name]) => name))
      .toEqual([`a_${NOW}.txt`, `reads_${NOW}.txt`]);
  });

  it('writes a single file to the file that the user chooses', async () => {
    const handle = makeFileHandle();
    window.showSaveFilePicker = vi.fn(async () => handle);
    const result = setup(false);
    await act(() => result.current.onAddFile({
      fileName: 'a.txt', data: 'one', isBlob: false
    }));
    expect(window.showSaveFilePicker).toHaveBeenCalledWith({
      suggestedName: 'reads.txt', types: TYPES
    });
    expect(await text(handle.written[0])).toBe('one');
  });

  it('reports wrong use', async () => {
    const result = setup();
    await expect(result.current.onFinish()).rejects.toThrow('must be called');
    await act(() => expect(result.current.onAddFile({
      folder: 'a/', fileName: 'b', data: ''
    })).rejects.toThrow('must not end with slash'));
  });
});

it('keeps files with the same name in a ZIP file', async () => {
  const written = makeFileHandle();
  await makeZip('a.zip', [
    {fileName: 't.csv', data: '1'},
    {fileName: 't.csv', data: '2'},
    {fileName: 't.csv', data: '3'},
    {folder: 'f', fileName: 't.csv', data: '4'},
    {folder: 'f', fileName: 't', data: '5'},
    {folder: 'f', fileName: 't', data: '6'}
  ], written as any);
  expect(await unzip(written.written[0])).toEqual({
    'a/t.csv': '1', 'a/t_2.csv': '2', 'a/t_3.csv': '3',
    'a/f/t.csv': '4', 'a/f/t': '5', 'a/f/t_2': '6'
  });
});
