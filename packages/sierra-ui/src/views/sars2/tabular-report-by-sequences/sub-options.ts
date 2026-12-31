import seqSummary from './sars2-sequence-summary';
import suscSummary from '../tabular-report/sars2-susc-summary';
import mutComments from '../tabular-report/sars2-mutation-comments';
import unseqRegions from '../../../tabular-report/unseq-regions';
import mutationList from '../../../tabular-report/mutation-list';
import prettyAlignments from '../../../tabular-report/pretty-alignments';
import rawJSON from '../../../tabular-report/raw-json';
import type {
  SequenceResults, TabularReportArgs, TabularReportProcessor
} from '../../../tabular-report/types';

import type {
  TabularReportBySequences, TabularReportBySequencesRoot
} from './query.graphql.types';

/** What each processor receives */
export type ReportArgs = TabularReportArgs<
  TabularReportBySequencesRoot, SequenceResults<TabularReportBySequences>
>;

/**
 * List of available tabular report sub-options in display order.
 */
const subOptions = [
  'Sequence summary',
  'Mutation list',
  'Unsequenced regions',
  'Susceptibility summary',
  'Mutation comments',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

/**
 * Processor functions corresponding to {@link subOptions}.
 */
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqSummary,
  mutationList,
  unseqRegions,
  suscSummary,
  mutComments,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};
