import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';
import type {ReportArgs} from './types';

/** Trigger tabular report downloads for HCV sequence analyses. */
function HCVTabularReports(props: TabularReportsProps<ReportArgs>) {
  useTabularReports<ReportArgs>({
    ...props,
    subOptionProcessors
  });
  return null;
}


export default HCVTabularReports;
