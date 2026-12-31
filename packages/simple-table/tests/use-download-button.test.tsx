import {useRef} from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {read, utils} from 'xlsx';

import {makeDownload} from '@hivdb/files/download';
import useDownloadButton from '../src/use-download-button';
import ColumnDef from '../src/column-def';

vi.mock('@hivdb/files/download', () => ({makeDownload: vi.fn()}));
vi.mock('sleep-promise', () => ({default: async () => null}));

const writeText = vi.fn();

interface Row {
  drug: string;
  fold: number | null;
  refs: {name: string; year: number}[];
  counts: Record<string, number>;
  note: string;
  study: {tags: string[]; failures: number};
}

const ROWS: Row[] = [
  {
    drug: 'DTG', fold: 1.25, refs: [{name: 'Smith', year: 2020}],
    counts: {'': 3, total: 5}, note: '',
    study: {tags: ['a', 'b'], failures: 0}
  },
  {
    drug: 'BIC', fold: null, refs: [], counts: {total: 4}, note: '',
    study: {tags: [], failures: 0}
  }
];

const COLUMNS = [
  new ColumnDef<any, any>({name: 'drug', label: 'Drug'}),
  new ColumnDef<any, any>({
    name: 'fold',
    label: 'Fold',
    exportLabel: 'Median fold',
    exportCell: (fold: number | null) => fold
  }),
  new ColumnDef<any, any>({
    name: 'refs', label: 'Refs', exportCell: (refs: Row['refs']) => refs
  }),
  new ColumnDef<any, any>({
    name: 'counts', label: 'Counts', exportCell: (counts: any) => counts
  }),
  new ColumnDef<any, any>({name: 'note', label: 'Note'}),
  new ColumnDef<any, any>({
    name: 'study.tags', label: 'Tags', exportRaw: true
  }),
  new ColumnDef<any, any>({
    name: 'study.failures', label: 'Failures', exportRaw: true
  })
];

/** What the user gets: without the row to skip and the column without values */
const EXPECTED = [
  ['Drug', 'Median fold', 'Refs: name', 'Refs: year', 'Counts',
    'Counts: total', 'Study.tags', 'Study.failures'],
  ['DTG', '1.25', 'Smith', '2020', '3', '5', 'a, b', '0'],
  ['BIC', '', '', '', '', '4', '', '0']
];

function Table() {
  const tableRef = useRef<HTMLDivElement>(null);
  const {element, copying} = useDownloadButton({
    columnDefs: COLUMNS, sheetName: 'Drugs', tableRef
  });
  return <div ref={tableRef}>
    <table>
      <thead>
        <tr>{COLUMNS.map(({name}) => (
          <th key={name}>{name[0].toUpperCase() + name.slice(1)}</th>
        ))}</tr>
      </thead>
      <tbody>
        {ROWS.map(row => (
          <tr key={row.drug} data-payload={JSON.stringify(row)}>
            <td>{row.drug}</td><td /><td /><td /><td>{row.note}</td>
          </tr>
        ))}
        <tr data-skip-copy="true"><td>skipped</td></tr>
      </tbody>
    </table>
    {copying ? 'copying' : null}
    {element}
  </div>;
}

const labels = () => (
  [...screen.queryAllByRole('button'), ...screen.queryAllByRole('link')]
    .map(({textContent}) => textContent).filter(label => label)
);

beforeAll(() => {
  // jsdom has no innerText
  Object.defineProperty(HTMLElement.prototype, 'innerText', {
    configurable: true,
    get(this: HTMLElement) {
      return this.textContent;
    }
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: {writeText}
  });
});

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('useDownloadButton', () => {
  it('copies the table', async () => {
    render(<Table />);
    fireEvent.click(screen.getByText('Copy to clipboard'));
    expect(screen.getByText('copying')).toBeTruthy();
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(
      writeText.mock.calls[0][0].trim().split(/\r?\n/)
        .map((line: string) => line.split('\t'))
    ).toEqual(EXPECTED);
    expect(screen.queryByText('copying')).toBeNull();
  });

  it('downloads the table as a CSV file', async () => {
    render(<Table />);
    fireEvent.click(screen.getByLabelText('More options'));
    fireEvent.click(screen.getByText('Download CSV'));
    await waitFor(() => expect(makeDownload).toHaveBeenCalledOnce());
    expect(makeDownload).toHaveBeenCalledWith(
      'datasheet.csv',
      'text/csv;charset=utf-8',
      '\ufeff' + EXPECTED.map(
        row => row.map(v => v.includes(',') ? `"${v}"` : v).join(',')
      ).join('\n')
    );
  });

  it('downloads the table as an Excel file', async () => {
    render(<Table />);
    fireEvent.click(screen.getByLabelText('More options'));
    fireEvent.click(screen.getByText('Download Excel'));
    await waitFor(() => expect(makeDownload).toHaveBeenCalledOnce());
    const [name, type, blob, isBlob] = vi.mocked(makeDownload).mock.calls[0];
    expect([name, type, isBlob]).toEqual(['datasheet.xlsx', null, true]);
    const content = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsArrayBuffer(blob as Blob);
    });
    const book = read(content, {type: 'array'});
    expect(book.SheetNames).toEqual(['Drugs']);
    expect(utils.sheet_to_json(book.Sheets.Drugs, {header: 1, defval: ''}))
      .toEqual(EXPECTED);
  });

  it('remembers the last choice for all tables', async () => {
    render(<><Table /><Table /></>);
    expect(labels()).toEqual(['Copy to clipboard', 'Copy to clipboard']);
    fireEvent.click(screen.getAllByLabelText('More options')[0]);
    expect(labels()).toEqual([
      'Copy to clipboard', 'Copy to clipboard', 'Download CSV',
      'Download Excel'
    ]);
    fireEvent.click(screen.getByText('Download CSV'));
    await waitFor(
      () => expect(labels()).toEqual(['Download CSV', 'Download CSV'])
    );
    fireEvent.click(screen.getAllByLabelText('More options')[1]);
    fireEvent.click(screen.getByText('Download Excel'));
    await waitFor(
      () => expect(labels()).toEqual(['Download Excel', 'Download Excel'])
    );
  });

  it('starts with the stored choice, if there is such a one', () => {
    localStorage.setItem(
      '--simple-table-default-download-opt', 'download-excel'
    );
    const {unmount} = render(<Table />);
    expect(labels()).toEqual(['Download Excel']);
    unmount();
    localStorage.setItem('--simple-table-default-download-opt', 'print');
    render(<Table />);
    expect(labels()).toEqual(['Copy to clipboard']);
  });

  it('closes the menu on a click elsewhere', () => {
    render(<Table />);
    fireEvent.click(screen.getByLabelText('More options'));
    expect(labels()).toHaveLength(3);
    fireEvent.click(document.body);
    expect(labels()).toHaveLength(1);
  });
});
