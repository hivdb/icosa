import {afterEach, describe, expect, it, vi} from 'vitest';

import fetchText from '../src/fetch-text';

describe('fetchText', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the content of a file', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('>a\nACGT')));
    expect(await fetchText('/a.fasta')).toBe('>a\nACGT');
  });

  it('does not take an error page for the file', async () => {
    vi.stubGlobal('fetch', vi.fn(
      async () => new Response('<html>', {status: 404})
    ));
    await expect(fetchText('/a.fasta'))
      .rejects.toThrow('Unable to load /a.fasta (HTTP 404)');
  });
});
