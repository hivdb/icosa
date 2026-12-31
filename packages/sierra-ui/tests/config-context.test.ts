import {renderHook} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {useConfigLoader} from '../src/config-context';

describe('useConfigLoader', () => {
  afterEach(() => vi.unstubAllGlobals());

  const load = (config: any) => (
    renderHook(() => useConfigLoader(config)).result.current()
  );

  it('loads remote config and freezes fields', async () => {
    vi.stubGlobal('fetch', async () => Response.json({remote: 2}));
    const loaded: any = await load({configFromURL: '/cfg', local: 1});
    expect(loaded).toMatchObject({local: 1, remote: 2});
    expect(Object.isFrozen(loaded)).toBe(true);
  });

  it('tries again after a failure', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response('{}', {status: 503}))
      .mockImplementation(async () => Response.json({remote: 2}));
    vi.stubGlobal('fetch', fetch);
    const config = {configFromURL: '/retry'};
    await expect(load(config)).rejects.toThrow('HTTP 503');
    expect(await load(config)).toMatchObject({remote: 2});
    // after a success, it is not loaded again
    await load(config);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
