import {renderHook, act} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import useDownloadCodFreqs from '../../src/report/download-codfreqs';
import * as download from '@hivdb/files/download';

describe('useDownloadCodFreqs', () => {
  it('downloads single file', async () => {
    const makeDownload = vi.spyOn(download, 'makeDownload').mockResolvedValue(undefined);
    const data = [
      {
        name: 'sample.codfreq',
        allReads: [
          {
            gene: 'g',
            position: 1,
            totalReads: 10,
            allCodonReads: [{codon: 'ATG', reads: 10}]
          }
        ]
      }
    ];
    const {result} = renderHook(() => useDownloadCodFreqs(data));
    await act(async () => {
      await result.current.onDownload();
    });
    expect(makeDownload).toHaveBeenCalled();
  });

  it('zips multiple files', async () => {
    const makeZip = vi.spyOn(download, 'makeZip').mockResolvedValue(undefined);
    const data = [
      {
        name: 'a.codfreq',
        allReads: [
          {
            gene: 'g',
            position: 1,
            totalReads: 10,
            allCodonReads: [{codon: 'ATG', reads: 10}]
          }
        ]
      },
      {
        name: 'b.codfreq',
        allReads: [
          {
            gene: 'g',
            position: 1,
            totalReads: 10,
            allCodonReads: [{codon: 'ATG', reads: 10}]
          }
        ]
      }
    ];
    const {result} = renderHook(() => useDownloadCodFreqs(data));
    await act(async () => {
      await result.current.onDownload();
    });
    expect(makeZip).toHaveBeenCalled();
  });

  it('writes the amino acids and the untranslated regions', async () => {
    const makeDownload = vi.spyOn(download, 'makeDownload')
      .mockResolvedValue(undefined);
    const codons = ['ATG', '---', 'ATGGCA', 'A--', 'AT-G'];
    const {result} = renderHook(() => useDownloadCodFreqs([{
      name: 'sample',
      allReads: [{
        gene: 'RT',
        position: 184,
        totalReads: 10,
        allCodonReads: codons.map(codon => ({codon, reads: 2}))
      }],
      untranslatedRegions: [
        {name: '5NCR', refStart: 1, refEnd: 3, consensus: 'ACG'}
      ]
    }]));
    const preventDefault = vi.fn();
    await act(async () => {
      await result.current.onDownload(
        {preventDefault} as unknown as React.SyntheticEvent
      );
    });
    expect(preventDefault).toHaveBeenCalled();
    const [fileName, , data] = makeDownload.mock.lastCall!;
    expect(fileName).toBe('sample.codfreq.txt');
    expect(data).toBe([
      '# --- untranslated regions begin ---',
      '# 5NCR 1..3: ACG',
      '# --- untranslated regions end ---',
      'gene\tposition\ttotalReads\tcodon\treads\taminoAcid\tpercent',
      'RT\t184\t10\tATG\t2\tM\t0.200',
      'RT\t184\t10\t---\t2\tdel\t0.200',
      'RT\t184\t10\tATGGCA\t2\tins\t0.200',
      'RT\t184\t10\tA--\t2\tX\t0.200',
      'RT\t184\t10\tAT-G\t2\tM\t0.200'
    ].join('\n'));
  });
});
