import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/**
 * Trigger tabular report downloads for EBV read analyses.
 *
 * @param props - {@link TabularReportsProps} forwarded to the hook.
 * @returns Placeholder fragment while downloading.
 */
function SeqReadsTabularReports(props: TabularReportsProps<ReportArgs>) {
  useTabularReports<ReportArgs>({
    ...props,
    subOptionProcessors,
    zipName: 'NGS-analysis-reports.zip'
  });
  return <>Await for PANGO lineages...</>;
}

export default SeqReadsTabularReports;
