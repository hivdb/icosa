import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom';
import {describe, it, expect} from 'vitest';
import React from 'react';

import SimpleTable, {ColumnDef} from '../src';

describe('SimpleTable', () => {
  it('renders table with data', () => {
    const columnDefs = [
      new ColumnDef({name: 'name', label: 'Name'}),
      new ColumnDef({name: 'val', label: 'Val'})
    ];
    const data = [
      {name: 'Alice', val: 1},
      {name: 'Bob', val: 2}
    ];
    render(<SimpleTable data={data} columnDefs={columnDefs} cacheKey="1" />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });

  it('keeps new rows that arrive while it is sorting', async () => {
    const columnDefs = [new ColumnDef<any, any>({name: 'name', label: 'Name'})];
    const names = () => screen.getAllByRole('cell').map(td => td.textContent);
    const {container, rerender} = render(
      <SimpleTable data={[{name: 'B'}, {name: 'A'}]} columnDefs={columnDefs} />
    );
    const table = container.querySelector('[data-sorting]')!;
    fireEvent.click(screen.getByText('Name'));
    expect(table).toHaveAttribute('data-sorting', 'true');
    rerender(
      <SimpleTable data={[{name: 'D'}, {name: 'C'}]} columnDefs={columnDefs} />
    );
    await waitFor(() => expect(table).toHaveAttribute('data-sorting', 'false'));
    expect(names()).toEqual(['D', 'C']);
  });
});
