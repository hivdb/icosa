import {describe, expect, it} from 'vitest';
import {gzip} from 'pako';
import readFile from '../src/read-file';

describe('readFile', () => {
  it('reads text files', async () => {
    const file = new File(['hello'], 't.txt', {type: 'text/plain'});
    await expect(readFile(file)).resolves.toBe('hello');
  });
  it('reads gzip files', async () => {
    const g = gzip('hi');
    const file = new File([g.buffer as ArrayBuffer], 't.gz', {
      type: 'application/x-gzip'
    });
    await expect(readFile(file)).resolves.toBe('hi');
  });
  it.each(['application/gzip', ''])('reads gzip files of type "%s"', async type => {
    const file = new File([gzip('hi').buffer as ArrayBuffer], 't.gz', {type});
    await expect(readFile(file)).resolves.toBe('hi');
  });
  it('fails if a gzip file is damaged', async () => {
    const damaged = gzip('hi'.repeat(100)).slice(0, 12);
    const file = new File([damaged], 't.gz', {type: 'application/gzip'});
    await expect(readFile(file)).rejects.toThrow('Unable to unzip t.gz');
  });
});
