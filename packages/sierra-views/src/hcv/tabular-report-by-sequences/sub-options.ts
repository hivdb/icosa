import sequenceSummary from './sequence-summary';
import mutationList from './mutation-list';
import unseqRegions from '@hivdb/sierra-ui/tabular-report/unseq-regions';
import prettyAlignments
  from '@hivdb/sierra-ui/tabular-report/pretty-alignments';
import type {
  TabularReportProcessor
} from '@hivdb/sierra-ui/tabular-report/types';

import jsonReport from './json-report';
import type {ReportArgs} from './types';

const subOptions = [
  'Sequence summary',
  'Mutation list',
  'Unsequenced regions',
  'Pretty amino acid alignments',
  'Raw JSON report'
];

const subOptionProcessors: TabularReportProcessor<ReportArgs>[] = [
  sequenceSummary,
  mutationList,
  unseqRegions,
  prettyAlignments,
  jsonReport
];

export {subOptions, subOptionProcessors};
