import {renderHook, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

vi.mock('@hivdb/files/download', () => ({
  makeZip: vi.fn(),
  makeDownload: vi.fn()
}));

import {makeZip, makeDownload} from '@hivdb/files/download';
import useTabularReports from '../../src/tabular-report/reports';
import type {TabularReport} from '../../src/tabular-report/reports';

/** Run the hook for processors which return these reports. */
function runReports(...reports: TabularReport[][]) {
  const onFinish = vi.fn();
  const processors = reports.map(result => vi.fn(async () => result));
  const {rerender} = renderHook(({loaded}) => useTabularReports({
    loaded,
    subOptionProcessors: processors,
    children: processors.keys(),
    onFinish
  }), {initialProps: {loaded: false}});
  return {onFinish, processors, rerender};
}

describe('useTabularReports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('downloads a single file directly, once it is loaded', async () => {
    const {onFinish, processors: [processor], rerender} = runReports([{
      folder: 'f',
      tableName: 't',
      payload: 'data',
      fileExt: '.txt',
      mimeType: 'text/plain'
    }]);
    expect(processor).not.toHaveBeenCalled();
    rerender({loaded: true});
    // the page is rendered again while the reports are created
    rerender({loaded: true});
    await waitFor(() => expect(onFinish).toHaveBeenCalledOnce());
    expect(processor).toHaveBeenCalledOnce();
    expect(vi.mocked(makeDownload).mock.calls)
      .toEqual([['t.txt', 'text/plain', 'data']]);
  });

  it('zips multiple files', async () => {
    const {onFinish, rerender} = runReports(
      [{folder: 'f', tableName: 't', payload: ''}],
      [{folder: 'f', tableName: 't2', header: ['A'], rows: [{A: 0}, {}]}]
    );
    rerender({loaded: true});
    await waitFor(() => expect(onFinish).toHaveBeenCalledOnce());
    expect(makeZip).toHaveBeenCalledWith('analysis-reports.zip', [
      {folder: 'f', fileName: 't.csv', mimeType: 'text/csv', data: ''},
      {
        folder: 'f', fileName: 't2.csv', mimeType: 'text/csv',
        data: '\ufeffA\n0\nNA'
      }
    ]);
  });

  it('tells the user about an error and finishes', async () => {
    const alert = vi.spyOn(window, 'alert').mockReturnValue();
    const log = vi.spyOn(console, 'error').mockReturnValue();
    const {onFinish, processors: [processor], rerender} = runReports([]);
    processor.mockRejectedValue(new Error('no gene'));
    rerender({loaded: true});
    await waitFor(() => expect(onFinish).toHaveBeenCalledOnce());
    expect(alert)
      .toHaveBeenCalledWith('Unable to create the reports: no gene');
    alert.mockRestore();
    log.mockRestore();
  });
});
