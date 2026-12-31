import seqSummary from './hbv-sequence-summary';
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
 * Human readable names for available tabular report options.
 */
const subOptions = [
  'Sequence summary',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

/**
 * Processor functions corresponding to {@link subOptions} in the same order.
 */
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqSummary,
  mutationList,
  unseqRegions,
  prettyAlignments,
  rawJSON
];

export {subOptions, subOptionProcessors};

