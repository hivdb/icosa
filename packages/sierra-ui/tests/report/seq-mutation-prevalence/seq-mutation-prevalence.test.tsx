import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

import SeqMutationPrevalence from '../../../src/report/seq-mutation-prevalence';

const SUBTYPES = ['All', 'B', 'CRF01_AE'];

const subtypeStats = SUBTYPES.map((name, idx) => ({
  name,
  stats: [
    {gene: {name: 'PR'}, totalNaive: 10 + idx, totalTreated: 20 + idx},
    {gene: {name: 'RT'}, totalNaive: 1000 + idx, totalTreated: 2000 + idx}
  ]
}));

const prevalence = (AA: string, naive: number, treated: number) => ({
  AA,
  subtypes: SUBTYPES.map((name, idx) => ({
    subtype: {name},
    percentageNaive: naive * idx,
    percentageTreated: treated * idx
  }))
});

const mutation = (
  gene: string, reference: string, position: number, aas: string
) => ({
  gene: {name: gene},
  position,
  reference,
  text: `${reference}${position}${aas}`,
  triplet: 'NNN'
});

const mutationPrevalences = [
  {
    boundMutation: mutation('RT', 'M', 184, 'V'),
    matched: [prevalence('V', 0.2, 60.4)],
    others: [prevalence('T', 0, 1.1), prevalence('I', 0.1, 2.6)]
  },
  {
    boundMutation: mutation('RT', 'T', 215, 'TFY'),
    matched: [prevalence('Y', 0, 30), prevalence('F', 0, 12)],
    others: []
  },
  {
    boundMutation: mutation('RT', 'T', 69, 'Insertion'),
    matched: [prevalence('Insertion', 0, 1)],
    others: [prevalence('Deletion', 0, 3)]
  },
  {
    boundMutation: mutation('PR', 'L', 90, 'M'),
    matched: [prevalence('M', 0, 5)],
    others: []
  }
];

const drugResistance = ['PR', 'RT'].map(name => ({
  gene: {name}, commentsByTypes: []
}));

const cells = (row: HTMLElement) => (
  [...row.children].map(cell => cell.textContent!.replace(/\s+/g, ' ').trim())
);

describe('SeqMutationPrevalence', () => {
  let rtTable: HTMLElement;
  const rows = () => (
    [...rtTable.querySelectorAll('tbody tr')] as HTMLElement[]
  );

  beforeEach(() => {
    render(<SeqMutationPrevalence {...{
      subtypeStats, mutationPrevalences, drugResistance
    }} />);
    [rtTable] = screen.getAllByRole('table');
  });

  it('has a table for each gene', () => {
    expect(screen.getAllByRole('table')).toHaveLength(2);
    expect(screen.getByText(
      'Mutation percentage according to subtype and RTI treatment'
    )).toBeInTheDocument();
    expect(screen.getByText(
      'Mutation percentage according to subtype and PI treatment'
    )).toBeInTheDocument();
    expect([...rtTable.querySelectorAll('th')].slice(2, 6).map(
      th => th.textContent
    )).toEqual(['BN=1001', 'AEN=1002', 'BN=2001', 'AEN=2002']);
  });

  it('shows the percentages of the mutations', () => {
    expect(rows().map(cells)).toEqual([
      ['M184V', 'NNN', '', '', '60', '121'],
      ['T215TF Y', 'NNN', '', '', '1230', '2460'],
      ['T69ins', 'NNN', '', '', '1', '2']
    ]);
    expect(screen.getByRole('link', {name: '121'})).toHaveAttribute(
      'href',
      '/cgi-bin/GetIsolateDataResiSubtype.cgi?class=RTI&subtype=CRF01_AE' +
      '&rx=RTI&includeMixtures=No&&pos=184&cons=M&aa=V'
    );
  });

  it('shows the other mutations of a position on click', () => {
    fireEvent.click(screen.getByRole('link', {name: '121'}));
    expect(rows()).toHaveLength(3);

    fireEvent.click(rows()[0]);
    expect(rows().map(row => cells(row)[0])).toEqual(
      ['M184V', 'I', 'T', 'T215TF Y', 'T69ins']
    );
    expect(cells(rows()[1])).toEqual(['I', '', '', '', '3', '5']);
    fireEvent.click(rows()[4]);
    expect(rows().map(row => cells(row)[0]).at(-1)).toBe('del');
    fireEvent.click(rows()[0]);
    expect(rows().map(row => cells(row)[0])).toEqual(
      ['M184V', 'T215TF Y', 'T69ins', 'del']
    );
  });
});
