import type {Match} from 'found';

import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import useProcessors from '../tabular-report/use-processors';
import {subOptions, subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/** Props of {@link SeqReadsTabularReports} */
type SeqReadsTabularReportsProps = TabularReportsProps<ReportArgs> & {
  /** configuration object */
  config: Readonly<SierraConfig>;
  /** routing match information */
  match: Pick<Match, 'location'>;
};

/**
 * Trigger tabular report downloads for HIV read analyses.
 *
 * @param props - {@link SeqReadsTabularReportsProps} containing routing and config data.
 * @returns Placeholder fragment while downloading.
 */
function SeqReadsTabularReports({
  match,
  ...props
}: SeqReadsTabularReportsProps) {
  const processors = useProcessors({
    config: props.config,
    match,
    subOptions,
    subOptionProcessors
  });

  useTabularReports<ReportArgs>({
    ...props,
    subOptionProcessors: processors,
    zipName: 'NGS-analysis-reports.zip'
  });
  return <>Downloading...</>;
}

export default SeqReadsTabularReports;
