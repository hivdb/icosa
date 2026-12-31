import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/**
 * Trigger tabular report downloads for HBV sequence analyses.
 *
 * @param props - {@link TabularReportsProps} forwarded to the hook.
 * @returns A placeholder fragment.
 */
function SequenceTabularReports(props: TabularReportsProps<ReportArgs>) {
  useTabularReports<ReportArgs>({...props, subOptionProcessors});
  return <>Await for PANGO lineages...</>;
}

export default SequenceTabularReports;
