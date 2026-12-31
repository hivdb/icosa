import seqSummary from '../tabular-report/hiv-seq-summary';
import resistanceSummary from '../tabular-report/hiv-resistance-summary';
import mutationList from '@hivdb/sierra-ui/tabular-report/mutation-list';
import unseqRegions from '@hivdb/sierra-ui/tabular-report/unseq-regions';
import prettyAlignments from '@hivdb/sierra-ui/tabular-report/pretty-alignments';
import rawJSON from '@hivdb/sierra-ui/tabular-report/raw-json';
import xmlResistance from './hiv-xml-resistance';
import algComparison from '../tabular-report/hiv-alg-comparison';
import type {
  SequenceResults, TabularReportArgs, TabularReportProcessor
} from '@hivdb/sierra-ui/tabular-report/types';

import type {
  TabularReportBySequences, TabularReportBySequencesRoot
} from './query.graphql.types';

/** What each processor receives */
export type ReportArgs = TabularReportArgs<
  TabularReportBySequencesRoot, SequenceResults<TabularReportBySequences>
>;

/** Human readable labels for available sub reports. */
const subOptions: string[] = [
  'Sequence summary',
  'Resistance summary',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Algorithm comparison',
  'Raw JSON report',
  'Raw XML report (deprecated)'
];

/** Functions that generate output for each sub report option. */
const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  seqSummary,
  resistanceSummary,
  mutationList,
  unseqRegions,
  prettyAlignments,
  algComparison,
  rawJSON,
  xmlResistance
];

export { subOptions, subOptionProcessors };
