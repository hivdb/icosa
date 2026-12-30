import React from 'react';
import {render, fireEvent, waitFor} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';
import type {RowRecord} from '../src/types';

vi.mock('sleep-promise', () => ({default: () => Promise.resolve()}));

import SimpleTableCellTh from '../src/cell-th';

describe('SimpleTableCellTh', () => {
  it('calls onSort when clicked', async () => {
    const onBeforeSort = vi.fn();
    const onSort = vi.fn();
    const columnDef = {
      name: 'a',
      label: 'A',
      sort: rows => rows.sort((x, y) => (x.a > y.a ? 1 : -1)),
      sortable: true,
      nullsLast: false,
      headCellStyle: {}
    };
    const data = [{a: 2}, {a: 1}];
    const sortState = {columns: [], sortedData: data};
    const {getByText} = render(
      <table><thead><tr>
        <SimpleTableCellTh
         data={data}
         columnDef={columnDef as any}
         sortState={sortState}
         onBeforeSort={onBeforeSort}
         onSort={onSort} />
      </tr></thead></table>
    );
    fireEvent.click(getByText('A').closest('th')!);
    await waitFor(() => expect(onSort).toHaveBeenCalled());
  });

  describe('several columns', () => {
    const DATA = [
      {id: 1, a: 'x', b: 2}, {id: 2, a: 'y', b: null}, {id: 3, a: 'x', b: 1},
      {id: 4, a: null, b: 3}, {id: 5, a: 'y', b: 4}
    ];
    const byName = (rows: RowRecord[], name: string) => (
      rows.sort((x, y) => (
        x[name] === y[name] ? 0 : (x[name] ?? '') > (y[name] ?? '') ? 1 : -1
      ))
    );

    function Table() {
      const [sortState, setSortState] = React.useState<any>(
        {columns: [], sortedData: DATA}
      );
      return <table>
        <thead><tr>
          {['a', 'b'].map(name => (
            <SimpleTableCellTh
             key={name}
             data={DATA}
             columnDef={{
               name, label: name, sort: byName, sortable: true, nullsLast: true
             } as any}
             sortState={sortState}
             onSort={setSortState} />
          ))}
        </tr></thead>
        <tbody><tr><td>
          {sortState.sortedData.map(({id}: {id: number}) => id).join()}
        </td></tr></tbody>
      </table>;
    }

    const header = (name: string) => (
      document.querySelector(`[data-colname="${name}"]`)!
    );

    async function click(name: string, expected: string) {
      fireEvent.click(header(name));
      await waitFor(() => (
        expect(document.querySelector('td')).toHaveTextContent(expected)
      ));
    }

    it('sorts by all of them, empty values last', async () => {
      render(<Table />);
      await click('a', '1,3,2,5,4');
      expect(header('a')).toHaveAttribute('data-sorted', 'ascending');
      await click('b', '3,1,5,2,4');
      expect(header('b')).toHaveTextContent('b2');
      // within "y", the empty value of column "b" comes first here
      await click('a', '2,5,3,1,4');
      expect(header('a')).toHaveAttribute('data-sorted', 'descending');
      // the third click removes the column
      await click('a', '3,1,4,5,2');
      expect(header('a')).not.toHaveAttribute('data-sorted');
      fireEvent.doubleClick(header('b'));
      await waitFor(() => (
        expect(document.querySelector('td')).toHaveTextContent('1,2,3,4,5')
      ));
    });
  });
});
