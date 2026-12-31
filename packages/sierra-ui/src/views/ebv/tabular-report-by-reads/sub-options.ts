import seqReadsSummary from './ebv-seqreads-summary';
import unseqRegions from '../../../tabular-report/unseq-regions';
import mutationList from '../../../tabular-report/mutation-list';
import assembledConsensus from '../../../tabular-report/assembled-consensus';
import prettyAlignments from '../../../tabular-report/pretty-alignments';
import rawJSON from '../../../tabular-report/raw-json';
import type {
  SeqReadsResults, TabularReportArgs, TabularReportProcessor
} from '../../../tabular-report/types';

import type {
  TabularReportBySeqReads, TabularReportBySeqReadsRoot
} from './query.graphql.types';

/** What each processor receives */
export type ReportArgs = TabularReportArgs<
  TabularReportBySeqReadsRoot, SeqReadsResults<TabularReportBySeqReads>
>;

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
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqReadsSummary,
  assembledConsensus,
  mutationList,
  unseqRegions,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};
