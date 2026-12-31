import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import gql from 'graphql-tag';

import SeqReadsAnalysisQuery from '../../src/seqreads-analysis-layout/query';
import { SequenceReads } from '../../src/seqreads-analysis-layout/types';

vi.mock('../../src/cumu-query', () => ({
  default: vi.fn(() => ({
    loaded: true,
    error: null,
    data: {
      currentVersion: { text: 'v1' },
      currentProgramVersion: { text: 'pv1' },
      sequenceReadsAnalysis: [{ name: 'r1' }],
    },
    extVariables: {},
    progressObj: { progress: 1, nextProgress: 1, total: 1 },
    fetchAnother: vi.fn(),
  })),
}));

vi.mock('@hivdb/ui/loader', () => ({ default: () => <div data-testid="loader" /> }));
vi.mock('@hivdb/ui/smooth-progress-bar', () => ({ default: () => <div data-testid="progress" /> }));

describe('SeqReadsAnalysisQuery', () => {
  it('renders children when loaded', () => {
    const child = vi.fn(() => <div data-testid="child">child</div>);
    const fragment = gql`fragment Dummy on Root { __typename }`;
    const seqReads: SequenceReads[] = [
      { name: 'r1', strain: 's1', allReads: [] },
    ];
    render(
      <SeqReadsAnalysisQuery
        renderPartialResults
        query={fragment}
        lazyLoad
        extraParams=""
        allSequenceReads={seqReads}
        initOffset={0}
        initLimit={1}
        children={child}
        client={{}}
        progressText={() => ''}
        showProgressBar
        onExtendVariables={(v) => v}
      />
    );
    expect(child).toHaveBeenCalled();
    expect(screen.getByTestId('child')).toBeTruthy();
    expect(screen.getByTestId('progress')).toBeTruthy();
  });
});

