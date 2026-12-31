import seqSummary from '../tabular-report/hiv-seq-summary';
import resistanceSummary from '../tabular-report/hiv-resistance-summary';
import mutationList from '@hivdb/sierra-ui/tabular-report/mutation-list';
import unseqRegions from '@hivdb/sierra-ui/tabular-report/unseq-regions';
import assembledConsensus from '@hivdb/sierra-ui/tabular-report/assembled-consensus';
import prettyAlignments from '@hivdb/sierra-ui/tabular-report/pretty-alignments';
import rawJSON from '@hivdb/sierra-ui/tabular-report/raw-json';
import algComparison from '../tabular-report/hiv-alg-comparison';
import type {
  SeqReadsResults, TabularReportArgs, TabularReportProcessor
} from '@hivdb/sierra-ui/tabular-report/types';

import type {
  TabularReportBySeqReads, TabularReportBySeqReadsRoot
} from './query.graphql.types';

/** What each processor receives */
export type ReportArgs = TabularReportArgs<
  TabularReportBySeqReadsRoot, SeqReadsResults<TabularReportBySeqReads>
>;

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
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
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
