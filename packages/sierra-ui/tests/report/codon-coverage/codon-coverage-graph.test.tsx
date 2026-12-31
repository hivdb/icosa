import React from 'react';
import '@testing-library/jest-dom';
import { vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CodonCoverageGraph from '../../../src/report/codon-coverage/codon-coverage-graph';

vi.mock('../../../src/report/codon-coverage/style.module.scss', () => ({ default: { instruction: 'instruction', 'left-axis': 'left-axis', 'main-graph-container': 'main-graph-container', footnote: 'footnote' } }));

describe('CodonCoverageGraph', () => {
  it('renders instruction and footnote', () => {
    const genes = [{ strain: { name: 'strain' }, name: 'G', length: 2 }];
    const coverage = [
      { gene: { name: 'G' }, position: 1, totalReads: 5, isTrimmed: false }
    ];
    render(
      <CodonCoverageGraph
        genes={genes}
        codonReadsCoverage={coverage}
        containerWidth={500}
        minPositionReads={1}
      />
    );
    expect(screen.getByText(/Scroll right for more/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Horizontal dashed line: minimal read depth/i)
    ).toBeInTheDocument();
  });
});

describe('CodonCoverageGraph with several genes', () => {
  const genes = [
    { strain: { name: 'HIV1' }, name: 'PR', length: 12 },
    { strain: { name: 'HIV1' }, name: 'RT', length: 11 }
  ];
  const codonReadsCoverage = [
    { gene: { name: 'PR' }, position: 1, totalReads: 5000, isTrimmed: false },
    { gene: { name: 'RT' }, position: 3, totalReads: 100, isTrimmed: true }
  ];

  it('shows the reads of a position', () => {
    const { container } = render(
      <CodonCoverageGraph
        {...{ genes, codonReadsCoverage }}
        containerWidth={500}
        minPositionReads={1}
      />
    );
    const bars = [...container.querySelectorAll('rect[stroke]')];
    expect(bars).toHaveLength(23);
    // Trimmed positions are gray
    expect(bars.map(bar => bar.getAttribute('fill')).indexOf('#bbbbbb'))
      .toBe(14);

    fireEvent.mouseMove(bars[14]);
    expect(screen.getByText(/Codon Position RT:3/).textContent)
      .toContain('(n=100)');
    fireEvent.mouseLeave(bars[14]);
    expect(screen.queryByText(/Codon Position/)).toBeNull();
  });

  it('labels the positions of each gene', () => {
    const { container } = render(
      <CodonCoverageGraph
        {...{ genes, codonReadsCoverage }}
        containerWidth={500}
        minPositionReads={1}
      />
    );
    for (const label of ['PR:1', 'PR:10', 'RT:1', 'RT:10', 'RT:11']) {
      expect(container.textContent).toContain(label);
    }
  });
});

// This never returned
it('draws the axis for a low read depth', () => {
  const {container} = render(
    <CodonCoverageGraph
     genes={[{strain: {name: 'HIV1'}, name: 'PR', length: 99}]}
     codonReadsCoverage={[
       {gene: {name: 'PR'}, position: 1, totalReads: 20, isTrimmed: false}
     ]}
     containerWidth={500}
     minPositionReads={1} />
  );
  expect(container.querySelector('svg')).toBeInTheDocument();
});
