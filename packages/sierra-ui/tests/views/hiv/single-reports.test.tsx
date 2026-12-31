import {render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {ReactNode} from 'react';

const {rendered} = vi.hoisted(() => ({
  rendered: [] as {name: string; props: Record<string, unknown>}[]
}));

/** Every part of the report is replaced by its name. */
vi.mock('../../../src/report', () => {
  const part = (name: string) => (
    ({children, ...props}: {children?: ReactNode}) => {
      rendered.push({name, props});
      return <div data-testid="part" data-name={name}>{children}</div>;
    }
  );
  const summary = ['DownloadConsensus', 'MultilineGeneRange', 'MedianReadDepth',
    'Subtype', 'Genotype', 'PrettyPairwise', 'MinPositionReads',
    'MaxMixtureRate', 'MinPrevalence', 'ThresholdNomogram', 'SDRMs'];
  return {
    ReportHeader: part('ReportHeader'),
    ValidationReport: part('ValidationReport'),
    MutationViewer: part('MutationViewer'),
    DRInterpretation: part('DRInterpretation'),
    DRMutationScores: part('DRMutationScores'),
    SeqMutationPrevalence: part('SeqMutationPrevalence'),
    AlgComparison: part('AlgComparison'),
    SeqSummary: Object.assign(
      part('SeqSummary'),
      Object.fromEntries(summary.map(name => [name, part(name)]))
    )
  };
});
vi.mock('../../../src/views/hiv/use-disabled-drugs', () => ({
  default: () => []
}));

import PatternReport from
  '../../../src/views/hiv/report-by-patterns/single-report';
import ReadsReport from '../../../src/views/hiv/report-by-reads/single-report';
import SequenceReport from
  '../../../src/views/hiv/report-by-sequences/single-report';

const result = {
  strain: {name: 'HIV1', display: 'HIV-1'},
  validationResults: [{level: 'WARNING'}],
  drugResistance: [{gene: {name: 'PR'}}, {gene: {name: 'RT'}}],
  readDepthStats: {p95: null},
  alignedGeneSequences: [],
  allGeneSequenceReads: [],
  allGeneMutations: []
};
const critical = {...result, validationResults: [{level: 'CRITICAL'}]};
const everything = {
  displayMutationPrevalence: true,
  displayAlgComparison: true,
  displayMutationScores: ['RT']
};

const parts = () => (
  screen.queryAllByTestId('part').map(({dataset}) => dataset.name)
);
const common = {
  output: 'default', index: 0, includeGenes: ['PR', 'RT'],
  onObserve: vi.fn(), onDisconnect: vi.fn()
};

const inputSequenceReads = {allReads: []};
const reports = {
  patterns: (result: object | undefined, config: object, more = {}) => (
    <PatternReport {...{
      ...common, name: 'a', patternResult: result, config, ...more
    } as unknown as React.ComponentProps<typeof PatternReport>} />
  ),
  sequences: (result: object | undefined, config: object, more = {}) => (
    <SequenceReport {...{
      ...common, header: 'a', sequenceResult: result, config, ...more
    } as unknown as React.ComponentProps<typeof SequenceReport>} />
  ),
  reads: (result: object | undefined, config: object, more = {}) => (
    <ReadsReport {...{
      ...common, name: 'a', inputSequenceReads, sequenceReadsResult: result,
      config, ...more
    } as unknown as React.ComponentProps<typeof ReadsReport>} />
  )
};

describe.each(Object.entries(reports))('report of %s', (kind, report) => {
  beforeEach(() => { rendered.length = 0; });

  it('only has a header until the result is there', () => {
    render(report(undefined, {}));
    expect(parts()).toEqual(['ReportHeader']);
    expect(screen.getByRole('article').dataset.loaded).toBe('false');
  });

  it('has only the interpretation by default', () => {
    render(report(result, {}));
    expect(parts().filter(name => name === 'DRInterpretation'))
      .toHaveLength(2);
    expect(parts()).not.toContain('DRMutationScores');
    expect(parts()).not.toContain('SeqMutationPrevalence');
    expect(parts()).not.toContain('AlgComparison');
  });

  it('has the parts which the configuration turns on', () => {
    render(report(result, everything));
    expect(parts().slice(-5)).toEqual([
      'DRInterpretation', 'DRInterpretation', 'DRMutationScores',
      'SeqMutationPrevalence', 'AlgComparison'
    ]);
    const scores = rendered.find(({name}) => name === 'DRMutationScores')!;
    expect(scores.props.geneDR).toBe(result.drugResistance[1]);
    const prevalence =
      rendered.find(({name}) => name === 'SeqMutationPrevalence')!;
    expect(prevalence.props.subtypeStats).toEqual([]);
  });

  it('passes on the statistics of the subtypes', () => {
    const subtypeStats = [{name: 'B', stats: []}];
    render(report(result, everything, {subtypeStats}));
    expect(
      rendered.find(({name}) => name === 'SeqMutationPrevalence')!
        .props.subtypeStats
    ).toBe(subtypeStats);
  });

  it('leaves out what the configuration turns off', () => {
    render(report(
      result, {displaySubtype: false, displayDRInterpretation: false}
    ));
    expect(parts()).not.toContain('DRInterpretation');
    expect(parts()).not.toContain('Subtype');
    expect(parts()).not.toContain('Genotype');
    expect(parts()).toContain('ValidationReport');
  });

  it('does not interpret a result with a critical problem', () => {
    render(report(critical, everything));
    expect(parts()).not.toContain('DRInterpretation');
    expect(parts()).toContain('ValidationReport');
  });

  it('is drawn again with a new result', () => {
    const {rerender} = render(report(undefined, {}));
    rendered.length = 0;
    rerender(report(undefined, {}));
    if (kind !== 'patterns') {
      expect(rendered).toEqual([]);
    }
    rerender(report(result, {}));
    expect(parts()).toContain('DRInterpretation');
    for (const change of [
      {output: 'printable'}, {index: 1}, {onObserve: vi.fn()}
    ]) {
      rendered.length = 0;
      rerender(report(result, {}, change));
      expect(rendered).not.toEqual([]);
    }
  });
});
