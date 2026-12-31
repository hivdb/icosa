import seqReadsSummary from './hbv-seqreads-summary';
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

/**
 * Tabular report sub-options presented to the user in order.
 */
const subOptions = [
  'Sequence summary',
  'Consensus sequence (FASTA)',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

/**
 * Processor functions corresponding to {@link subOptions}.
 */
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqReadsSummary,
  assembledConsensus,
  mutationList,
  unseqRegions,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};

