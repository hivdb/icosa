import type {ReactElement} from 'react';
import {
  act, configure, fireEvent, render, screen, waitFor
} from '@testing-library/react';
import {MemoryProtocol, queryMiddleware} from 'farce';
import {
  createFarceRouter,
  createRender,
  makeRouteConfig,
  resolver,
  Route
} from 'found';
import {afterEach, beforeEach, expect, vi} from 'vitest';
import JSZip from 'jszip';

import {replay, unrecorded} from './replay';

export {readData} from './replay';

/** Every file that was saved, with the time stamp taken out of its name */
export const saved: Array<{name: string; blob: Blob}> = [];

configure({asyncUtilTimeout: 8000});

// Nothing scrolls into view, so only the first report of a page is loaded
vi.stubGlobal('IntersectionObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

beforeEach(() => {
  saved.length = 0;
  unrecorded.length = 0;
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(replay));
  vi.stubGlobal('scrollTo', vi.fn());
  const blobs = new Map<string, Blob>();
  URL.createObjectURL = blob => {
    const url = `blob:${blobs.size}`;
    blobs.set(url, blob as Blob);
    return url;
  };
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    function (this: HTMLAnchorElement) {
      saved.push({
        name: this.download.replace(/_\d{13}(?=\.|$)/, ''),
        blob: blobs.get(this.href) as Blob
      });
    }
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  expect(unrecorded).toEqual([]);
});

const readBlob = (blob: Blob) => new Promise<ArrayBuffer>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as ArrayBuffer);
  reader.onerror = reject;
  reader.readAsArrayBuffer(blob);
});

/** The text of the files in a saved ZIP file, by name */
export async function unzip(blob: Blob): Promise<Record<string, string>> {
  const {files} = await JSZip.loadAsync(await readBlob(blob));
  const texts: Record<string, string> = {};
  for (const file of Object.values(files)) {
    if (!file.dir) {
      texts[file.name.replace(/^.*\//, '')] = await file.async('string');
    }
  }
  return texts;
}

/** Opens a page of a site that only has `routes`. */
export function openPage(routes: ReactElement, url: string) {
  const protocol = new MemoryProtocol(url);
  const Router = createFarceRouter({
    historyProtocol: protocol,
    historyMiddlewares: [queryMiddleware],
    routeConfig: makeRouteConfig(<Route path="/">{routes}</Route>),
    render: createRender({})
  });
  return {
    ...render(<Router resolver={resolver} />),
    location: () => protocol.init(),
    /** Like a click on the back button of the browser */
    goBack: () => act(() => protocol.go(-1))
  };
}

/** The text of an element, one line for every piece */
export function lines(element: Element | null): string {
  const walker = document.createTreeWalker(element!, NodeFilter.SHOW_TEXT);
  const result: string[] = [];
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement!.closest('style, script')) {
      result.push(walker.currentNode.textContent!.replace(/\s+/g, ' ').trim());
    }
  }
  return result.filter(line => line).join('\n');
}

export async function analyze() {
  const button = await screen.findByRole('button', {name: 'Analyze'});
  await waitFor(() => expect(button).toHaveProperty('disabled', false));
  fireEvent.click(button);
}

export async function enterMutations(mutations: string[]) {
  const input = await waitFor(
    () => screen.getAllByPlaceholderText('Enter/paste mutations')[0]
  );
  for (const mutation of mutations) {
    fireEvent.change(input, {target: {value: mutation}});
    fireEvent.keyDown(input, {key: 'Enter', keyCode: 13});
  }
}

export async function enterSequences(fasta: string) {
  await screen.findByRole('button', {name: 'Analyze'});
  fireEvent.change(document.querySelector('textarea')!, {
    target: {value: fasta}
  });
}

export async function uploadReads(name: string, content: Buffer) {
  await screen.findByRole('button', {name: 'Analyze'});
  fireEvent.change(document.querySelector('input[name=reads-file]')!, {
    target: {files: [new File([new Uint8Array(content)], name)]}
  });
}

/** Waits for the report, parts of it are drawn after the data arrived. */
export async function reportText(container: Element): Promise<string> {
  await waitFor(() => expect(
    container.querySelector('article[data-loaded=true]')
  ).toBeTruthy());
  let text = '';
  let same = 0;
  while (same < 6) {
    await act(() => new Promise(resolve => {
      setTimeout(resolve, 50);
    }));
    const before = text;
    text = lines(container);
    same = text === before ? same + 1 : 0;
  }
  return text;
}

/** Checks the ZIP file of an analysis with machine-readable output. */
export async function matchSavedReports() {
  await waitFor(() => expect(saved).toHaveLength(1));
  expect(saved[0].name).toMatchSnapshot('file');
  const files = saved[0].name.endsWith('.zip') ?
    await unzip(saved[0].blob) :
    {'': new TextDecoder().decode(await readBlob(saved[0].blob))};
  for (const [name, text] of Object.entries(files)) {
    // The raw report is the answer itself, which has megabytes
    const report = name.endsWith('.json') ? rawOutline(JSON.parse(text)) : text;
    expect(report).toMatchSnapshot(name);
  }
}

/** The names in a JSON report, without the values */
const outline = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return [`${value.length} items`, ...value.slice(0, 1).map(outline)];
  }
  return value && typeof value === 'object' ?
    Object.keys(value).join(' ') : typeof value;
};

const rawOutline = (report: object) => Object.fromEntries(
  Object.entries(report).map(([key, value]) => [key, outline(value)])
);
