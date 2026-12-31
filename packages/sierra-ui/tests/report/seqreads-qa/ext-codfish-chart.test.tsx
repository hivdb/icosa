import {act, fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

const {makeDownload} = vi.hoisted(() => ({makeDownload: vi.fn()}));
vi.mock('@hivdb/files/download', () => ({makeDownload}));

import ExtCodfish, {
  prepareData, prepareOutput
} from '../../../src/report/seqreads-qa/ext-codfish';

const flags = {
  isDRM: false, isUnusual: false, isApobecMutation: false, isApobecDRM: false
};
const codon = {
  refAminoAcid: 'L', aminoAcid: 'M', codon: 'ATG', reads: 10,
  proportion: 0.1, aaPercent: 0.5, codonPercent: 0.25
};
const reads = [{
  gene: {name: 'PR'},
  internalJsonAllPositionCodonReads: JSON.stringify([{
    position: 90, totalReads: 100,
    codonReads: [
      {...codon, ...flags},
      {
        ...codon, codon: 'TAG', proportion: 0.2, codonPercent: 0,
        isDRM: true, isUnusual: true, isApobecMutation: true, isApobecDRM: true
      }
    ]
  }])
}];

describe('low abundance mutations', () => {
  it('sums the scores up, with a fixed one for unknown codons', () => {
    const rows = prepareData(reads);
    expect(rows.map(({cd}) => cd)).toEqual(['TAG', 'ATG']);
    expect(rows[0].accumScore).toBe(-4);
    expect(rows[1].accumScore).toBeCloseTo(-4 + Math.log10(25));
  });

  it('writes the flags to the CSV file', () => {
    const [, first, second] = prepareOutput(prepareData(reads))
      .split(/\r?\n/);
    expect(first).toBe('PR,90,100,TAG,10,M,20%,50%,0%,Yes,Yes,Yes,Yes');
    expect(second).toBe('PR,90,100,ATG,10,M,10%,50%,25%,,,,');
  });

  it('marks the DRMs and unusual mutations in the chart', () => {
    const {container} = render(
      <ExtCodfish name="sample" allGeneSequenceReads={reads} />
    );
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    const colors = [...container.querySelectorAll('rect[fill]')]
      .map(bar => bar.getAttribute('fill'));
    expect(new Set(colors).size).toBe(2);
  });

  it('shows or hides the chart', () => {
    const {container} = render(
      <ExtCodfish name="sample" allGeneSequenceReads={reads} />
    );
    const hidden = () =>
      container.querySelector('[data-hide]')!.getAttribute('data-hide');
    const before = hidden();
    fireEvent.click(screen.getByText('Graph'));
    expect(hidden()).not.toBe(before);
    fireEvent.click(screen.getByText('Graph'));
    expect(hidden()).toBe(before);
  });

  it('downloads the CSV file once', () => {
    vi.useFakeTimers();
    try {
      render(<ExtCodfish name="sample" allGeneSequenceReads={reads} />);
      const button = screen.getByText('Spreadsheet').closest('button')!;
      fireEvent.click(button);
      expect(button).toHaveProperty('disabled', true);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(makeDownload).toHaveBeenCalledExactlyOnceWith(
        'sample.ext.csv', 'text/csv', prepareOutput(prepareData(reads))
      );
      expect(button).toHaveProperty('disabled', false);
    }
    finally {
      vi.useRealTimers();
    }
  });
});
