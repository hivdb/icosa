import {describe, it, expect} from 'vitest';
import ebvSequences from '../../src/views/ebv/tabular-report-by-sequences/ebv-sequence-summary';
import ebvReads from '../../src/views/ebv/tabular-report-by-reads/ebv-seqreads-summary';
import hbvSequences from '../../src/views/hbv/tabular-report-by-sequences/hbv-sequence-summary';
import hbvReads from '../../src/views/hbv/tabular-report-by-reads/hbv-seqreads-summary';

const config = {allGenes: ['A', 'B'], geneDisplay: {}};
const geneSeqs = [{
  gene: {name: 'A'}, mutationCount: 1, mutations: [{text: 'K1R'}]
}];
const result = {
  name: 'partial',
  inputSequence: {header: 'partial'},
  availableGenes: [{name: 'A'}],
  bestMatchingSubtype: {display: 'X'},
  readDepthStats: {median: 1},
  alignedGeneSequences: geneSeqs,
  allGeneSequenceReads: geneSeqs
};

describe('summary of a sequence without all genes', () => {
  it.each([
    ['EBV sequences', ebvSequences],
    ['EBV sequence reads', ebvReads],
    ['HBV sequences', hbvSequences],
    ['HBV sequence reads', hbvReads]
  ])('%s', async (_, summary) => {
    const [{rows: [row]}] = await (summary as any)({
      sequenceAnalysis: [result],
      sequenceReadsAnalysis: [result],
      config,
      patternsTo: '/by-patterns/'
    });
    expect(row['A Mutations']).toBe('K1R');
    expect(row['# A Mutations']).toBe('1');
    expect(row['B Mutations']).toBe('None');
    expect(row['# B Mutations']).toBeNull();
  });
});
