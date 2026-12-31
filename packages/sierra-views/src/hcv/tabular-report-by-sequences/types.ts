import type {
  SequenceResults, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';

import type {
  HCVTabularReport, HCVTabularReportRoot
} from './query.graphql.types';

/** What each processor receives */
export type ReportArgs = TabularReportArgs<
  HCVTabularReportRoot, SequenceResults<HCVTabularReport>
>;
