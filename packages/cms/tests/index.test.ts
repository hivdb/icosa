import React from 'react';
import {renderHook, waitFor} from '@testing-library/react';
import {createCMS, getFullLink, useCMS} from '../src';

const STAGES = {'example.com': 'stage', '*': 'default'};

const setHostname = (hostname: string) => {
  Object.defineProperty(
    window, 'location', {value: {hostname}, writable: true}
  );
};

const respond = (body: any, status = 200) => ({
  status,
  text: async () => body,
  json: async () => body,
  arrayBuffer: async () => body
});

describe('@hivdb/cms', () => {
  const fetch = vi.fn();

  beforeEach(() => {
    fetch.mockReset();
    vi.stubGlobal('fetch', fetch);
    setHostname('example.com');
  });

  afterEach(() => {
    delete (window as any).__SERVER_RENDERING;
    vi.unstubAllGlobals();
  });

  describe('getFullLink', () => {
    const config = {cmsStages: {...STAGES, 'hivdb.stanford.edu': 'prod'}};

    it('uses the stage of the host name', () => {
      expect(getFullLink('path', config)).toBe('https://stage/path');
      setHostname('localhost');
      expect(getFullLink('path', config)).toBe('https://default/path');
    });

    it('uses the stage of production without a browser', () => {
      (window as any).__SERVER_RENDERING = true;
      expect(getFullLink('path', config)).toBe('https://prod/path');
    });
  });

  describe('useCMS', () => {
    it('loads a text file', async () => {
      fetch.mockResolvedValue(respond('payload'));
      const config = {cmsStages: STAGES};
      const {result} = renderHook(() => useCMS('res', config));
      expect(result.current).toEqual([null, true, false]);
      await waitFor(
        () => expect(result.current).toEqual(['payload', false, false])
      );
      expect(fetch).toHaveBeenCalledWith('https://stage/res');
    });

    it('reports a missing file', async () => {
      fetch.mockResolvedValue(respond('', 403));
      const config = {cmsStages: STAGES};
      const {result} = renderHook(() => useCMS('missing', config));
      await waitFor(() => expect(result.current[2]).toBe(true));
      expect(result.current[0]).toEqual(new Error('Page not found: missing'));
    });

    it('loads nothing without a path', () => {
      const config = {cmsStages: STAGES};
      const {result} = renderHook(() => useCMS(undefined, config));
      expect(result.current).toEqual([null, false, false]);
      expect(fetch).not.toHaveBeenCalled();
    });

    it('waits for the stages', () => {
      const {result} = renderHook(() => useCMS('later', {} as any));
      expect(result.current).toEqual([null, true, false]);
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('createCMS', () => {
    it('loads a page once', async () => {
      fetch.mockResolvedValue(respond({content: 'Hi'}));
      const {loadPage} = createCMS(STAGES);
      const page = {
        content: 'Hi',
        pageName: 'home',
        imagePrefix: 'https://stage/images/',
        cmsPrefix: 'https://stage/'
      };
      expect(await loadPage('home')).toEqual(page);
      expect(await loadPage('home', {toc: true})).toEqual({...page, toc: true});
      expect(fetch.mock.calls).toEqual([['https://stage/pages/home.json']]);
    });

    it('tries again after a failure', async () => {
      const {loadPage} = createCMS(STAGES);
      fetch.mockRejectedValueOnce(new TypeError('offline'));
      await expect(loadPage('home')).rejects.toThrow('offline');
      fetch.mockResolvedValueOnce(respond({content: 'Hi'}));
      expect((await loadPage('home')).content).toBe('Hi');
    });

    it('does not take an error of the server for a page', async () => {
      const {loadPage} = createCMS(STAGES);
      fetch.mockResolvedValueOnce(respond({content: 'Bad gateway'}, 502));
      await expect(loadPage('home')).rejects.toThrow('HTTP 502');
      fetch.mockResolvedValueOnce(respond({content: 'Hi'}));
      expect((await loadPage('home')).content).toBe('Hi');
    });

    it('returns a page from the hook', async () => {
      fetch.mockResolvedValue(respond({content: 'Hi'}));
      const {usePage} = createCMS(STAGES);
      const {result, rerender} = renderHook(
        ({skip}) => usePage('home', skip), {initialProps: {skip: true}}
      );
      expect(result.current).toEqual([null, true, null]);
      expect(fetch).not.toHaveBeenCalled();
      rerender({skip: false});
      await waitFor(() => expect(result.current[1]).toBe(false));
      expect(result.current[0]).toMatchObject({content: 'Hi'});
      expect(result.current[2]).toBe(false);
    });

    it('returns an error from the hook', async () => {
      fetch.mockResolvedValue(respond('', 404));
      const {usePage} = createCMS(STAGES);
      const {result} = renderHook(() => usePage('nowhere'));
      await waitFor(() => expect(result.current[2]).toBe(true));
      expect(result.current[0]).toEqual(new Error('Page not found: nowhere'));
    });

    it('returns the page or null, and throws an error', async () => {
      const {useLoadedPage} = createCMS(STAGES);
      fetch.mockResolvedValueOnce(respond({content: 'Hi'}));
      const {result} = renderHook(() => useLoadedPage('home'));
      expect(result.current).toBeNull();
      await waitFor(() => expect(result.current).toMatchObject({content: 'Hi'}));

      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const onUncaught = vi.fn();
      class Boundary extends React.Component<React.PropsWithChildren> {
        override state = {failed: false};
        static getDerivedStateFromError = () => ({failed: true});
        override componentDidCatch = onUncaught;
        override render = () => this.state.failed ? null : this.props.children;
      }
      fetch.mockResolvedValueOnce(respond('', 404));
      renderHook(() => useLoadedPage('nowhere'), {wrapper: Boundary});
      await waitFor(() => expect(onUncaught).toHaveBeenCalled());
      expect(onUncaught.mock.calls[0][0])
        .toEqual(new Error('Page not found: nowhere'));
      log.mockRestore();
    });

    it('loads a binary file', async () => {
      const payload = new ArrayBuffer(2);
      fetch.mockResolvedValue(respond(payload));
      const {loadBinary} = createCMS(STAGES);
      expect(await loadBinary('a.db')).toEqual({payload, resPath: 'a.db'});
    });

    it('returns the stage with a response', async () => {
      const resp = respond('');
      fetch.mockResolvedValue(resp);
      expect(await createCMS(STAGES).fetchCMS('a')).toEqual([resp, 'stage']);
    });

    it('takes the host name to use without a browser', () => {
      (window as any).__SERVER_RENDERING = true;
      const stages = {...STAGES, 'covdb.stanford.edu': 'chiro-prod'};
      const cms = createCMS(stages, {serverHostname: 'covdb.stanford.edu'});
      expect(cms.getFullLink('a')).toBe('https://chiro-prod/a');
    });
  });
});
