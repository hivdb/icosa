import type {Match} from 'found';

import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import useTabularReports from '@hivdb/sierra-ui/tabular-report/reports';
import type {TabularReportsProps} from '@hivdb/sierra-ui/tabular-report/reports';
import useProcessors from '../tabular-report/use-processors';
import {subOptions, subOptionProcessors} from './sub-options';
import type {ReportArgs} from './sub-options';

/** Props of {@link SequenceTabularReports} */
type SequenceTabularReportsProps = TabularReportsProps<ReportArgs> & {
  /** configuration object */
  config: Readonly<SierraConfig>;
  /** routing match information */
  match: Pick<Match, 'location'>;
};

/**
 * Trigger tabular report downloads for HIV sequence analyses.
 *
 * @param props - {@link SequenceTabularReportsProps} with routing and config data.
 * @returns Placeholder fragment while downloading.
 */
function SequenceTabularReports({
  match,
  ...props
}: SequenceTabularReportsProps) {
  const processors = useProcessors({
    config: props.config,
    match,
    subOptions,
    subOptionProcessors
  });

  useTabularReports<ReportArgs>({
    ...props,
    subOptionProcessors: processors
  });
  return <>Downloading...</>;
}

export default SequenceTabularReports;
