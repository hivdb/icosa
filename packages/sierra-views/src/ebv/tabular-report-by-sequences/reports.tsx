import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/**
 * Trigger tabular report downloads for EBV sequence analyses.
 *
 * @param props - {@link TabularReportsProps} passed to the hook.
 * @returns Placeholder fragment during download.
 */
function SequenceTabularReports(props: TabularReportsProps<ReportArgs>) {
  useTabularReports<ReportArgs>({...props, subOptionProcessors});
  return <>Await for PANGO lineages...</>;
}

export default SequenceTabularReports;
