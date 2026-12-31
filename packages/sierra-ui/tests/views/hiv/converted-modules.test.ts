import { describe, it, expect } from 'vitest';

import { subOptions as readSubOptions } from '../../../src/views/hiv/tabular-report-by-reads/sub-options';
import { subOptions as seqSubOptions } from '../../../src/views/hiv/tabular-report-by-sequences/sub-options';
import {print} from 'graphql';
import {
  subOptions as readsSubOptions
} from '../../../src/views/hiv/tabular-report-by-reads/sub-options';
import getReadQuery from '../../../src/views/hiv/tabular-report-by-reads/query.graphql';
import getSeqQuery from '../../../src/views/hiv/tabular-report-by-sequences/query.graphql';
import seqSummary from '../../../src/views/hiv/tabular-report/hiv-seq-summary';
import resistanceSummary from '../../../src/views/hiv/tabular-report/hiv-resistance-summary';
import algorithmComparison from '../../../src/views/hiv/tabular-report/hiv-alg-comparison';

// Minimal smoke tests for converted modules

describe('converted hiv modules', () => {
  it('exports sub options arrays', () => {
    expect(readSubOptions.length).toBeGreaterThan(0);
    expect(seqSubOptions.length).toBeGreaterThan(0);
  });

  it('graphql queries build', () => {
    expect(getReadQuery([]).kind).toBe('Document');
    expect(getSeqQuery([]).kind).toBe('Document');
  });

  it('asks for the consensus sequences if a reads report shows them', () => {
    const getText = (label: string) => print(getReadQuery([label]));
    for (const label of readsSubOptions) {
      if (/Raw JSON|Consensus/.test(label)) {
        expect(getText(label)).toContain('assembledConsensus');
      }
      else {
        expect(getText(label)).not.toContain('assembledConsensus');
      }
    }
  });

  it('utility functions exist', () => {
    expect(typeof seqSummary).toBe('function');
    expect(typeof resistanceSummary).toBe('function');
    expect(typeof algorithmComparison).toBe('function');
  });
});
