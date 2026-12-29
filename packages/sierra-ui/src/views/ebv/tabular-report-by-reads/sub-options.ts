import seqReadsSummary from './ebv-seqreads-summary';
import unseqRegions from '@hivdb/ui/tabular-report/unseq-regions';
import mutationList from '@hivdb/ui/tabular-report/mutation-list';
import assembledConsensus from '@hivdb/ui/tabular-report/assembled-consensus';
import prettyAlignments from '@hivdb/ui/tabular-report/pretty-alignments';
import rawJSON from '@hivdb/ui/tabular-report/raw-json';

/** Available sub-options for sequence-read tabular reports. */
const subOptions: string[] = [
  'Sequence summary',
  'Consensus sequence (FASTA)',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

/** Processors corresponding to each sub-option. */
const subOptionProcessors: Array<(arg: any) => any> = [
  seqReadsSummary,
  assembledConsensus,
  mutationList,
  unseqRegions,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};
