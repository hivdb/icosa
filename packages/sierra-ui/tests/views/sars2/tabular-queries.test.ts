import {print} from 'graphql';
import {describe, expect, it} from 'vitest';

import getReadsQuery, {getExtraParams as getReadsParams} from
  '../../../src/views/sars2/tabular-report-by-reads/query.graphql';
import getSequencesQuery, {getExtraParams as getSequencesParams} from
  '../../../src/views/sars2/tabular-report-by-sequences/query.graphql';
import {
  formatFold, formatPercent, joinMutations, joinReferences
} from '../../../src/views/sars2/tabular-report/sars2-susc-summary/helpers';

const COMMENTS = 'Mutation comments';
const SUSC = 'Susceptibility summary';
const CONSENSUS = 'Consensus sequence (FASTA)';
const RAW = 'Raw JSON report';

describe.each([
  ['sequences', getSequencesQuery, getSequencesParams],
  ['reads', getReadsQuery, getReadsParams]
] as const)('query for tables of %s', (kind, getQuery, getParams) => {
  const queried = (options: string[]) => {
    const query = print(getQuery(options));
    return [
      [COMMENTS, /mutationComments/], [SUSC, /SuscSummary/],
      [CONSENSUS, /assembledConsensus/]
    ].filter(([, field]) => (field as RegExp).test(query))
      .map(([option]) => option);
  };

  it('only asks for what the selected tables need', () => {
    expect(queried([])).toEqual([]);
    expect(queried([COMMENTS])).toEqual([COMMENTS]);
    expect(queried([SUSC])).toEqual([SUSC]);
  });

  it('asks for everything if the raw report is wanted', () => {
    expect(queried([RAW])).toEqual(
      kind === 'reads' ? [COMMENTS, SUSC, CONSENSUS] : [COMMENTS, SUSC]
    );
  });

  it('declares the variables of the comments', () => {
    expect(getParams([SUSC])).toBe('$drdbVersion: String!');
    for (const option of [COMMENTS, RAW]) {
      expect(getParams([option]))
        .toBe('$drdbVersion: String!, $cmtVersion: String!');
    }
  });
});

it('only asks for the consensus of reads if it is wanted', () => {
  expect(print(getReadsQuery([CONSENSUS]))).toContain('assembledConsensus');
});

describe('cells of the susceptibility tables', () => {
  it('formatFold', () => {
    expect([null, 0.04, 12.34, 999.9, 1000, 5000].map(formatFold))
      .toEqual([null, '0.0', '12.3', '999.9', '≥1000', '≥1000']);
  });

  it('formatPercent', () => {
    expect([undefined, NaN, 0, 0.25, 1].map(formatPercent))
      .toEqual([null, null, '0%', '25%', '100%']);
  });

  it('lists', () => {
    expect(joinMutations([])).toBe('None');
    expect(joinMutations([{text: 'N501Y'}, {text: 'E484K'}]))
      .toBe('N501Y, E484K');
    expect(joinReferences([
      {DOI: '10.1/x', URL: null}, {DOI: null, URL: 'https://example.com'}
    ] as unknown as Parameters<typeof joinReferences>[0]))
      .toBe('10.1/x ; https://example.com');
  });
});
