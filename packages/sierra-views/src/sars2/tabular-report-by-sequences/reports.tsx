import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import {subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/**
 * Trigger tabular report downloads for sequence analyses.
 *
 * @param props - {@link TabularReportsProps} forwarded to the underlying hook.
 * @returns A placeholder React fragment while the download happens.
 */
function SequenceTabularReports(props: TabularReportsProps<ReportArgs>) {
  useTabularReports<ReportArgs>({...props, subOptionProcessors});
  return <>Await for PANGO lineages...</>;
}

export default SequenceTabularReports;
