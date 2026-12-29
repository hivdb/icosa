import seqSummary from '../tabular-report/hiv-seq-summary';
import resistanceSummary from '../tabular-report/hiv-resistance-summary';
import mutationList from '@hivdb/ui/tabular-report/mutation-list';
import unseqRegions from '@hivdb/ui/tabular-report/unseq-regions';
import assembledConsensus from '@hivdb/ui/tabular-report/assembled-consensus';
import prettyAlignments from '@hivdb/ui/tabular-report/pretty-alignments';
import rawJSON from '@hivdb/ui/tabular-report/raw-json';
import algComparison from '../tabular-report/hiv-alg-comparison';

/** Human readable labels for available sub reports. */
const subOptions: string[] = [
  'Sequence summary',
  'Resistance summary',
  'Consensus sequence (FASTA)',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Algorithm comparison',
  'Raw JSON report'
];

/**
 * Functions that generate content for each sub report option.
 */
const subOptionProcessors = [
  seqSummary,
  resistanceSummary,
  assembledConsensus,
  mutationList,
  unseqRegions,
  prettyAlignments,
  algComparison,
  rawJSON
];

export { subOptions, subOptionProcessors };
