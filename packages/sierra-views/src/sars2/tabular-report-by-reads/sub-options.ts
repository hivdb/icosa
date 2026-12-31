import seqReadsSummary from './sars2-seqreads-summary';
import suscSummary from '../tabular-report/sars2-susc-summary';
import mutComments from '../tabular-report/sars2-mutation-comments';
import unseqRegions from '@hivdb/sierra-ui/tabular-report/unseq-regions';
import mutationList from '@hivdb/sierra-ui/tabular-report/mutation-list';
import assembledConsensus from '@hivdb/sierra-ui/tabular-report/assembled-consensus';
import prettyAlignments from '@hivdb/sierra-ui/tabular-report/pretty-alignments';
import rawJSON from '@hivdb/sierra-ui/tabular-report/raw-json';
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

/**
 * Display titles for available tabular report sub-options.
 */
const subOptions = [
  'Sequence summary',
  'Consensus sequence (FASTA)',
  'Mutation list',
  'Unsequenced regions',
  'Susceptibility summary',
  'Mutation comments',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

/**
 * Processor functions generating sub-option reports.
 */
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqReadsSummary,
  assembledConsensus,
  mutationList,
  unseqRegions,
  suscSummary,
  mutComments,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};
