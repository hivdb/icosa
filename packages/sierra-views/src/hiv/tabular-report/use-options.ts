import React from 'react';
import type {Match} from 'found';

import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

/** Where the options come from */
export interface UseTabularReportOptionsArgs {
  config?: Pick<SierraConfig, 'formEnableTabularReportOptions'> | null;
  match: Pick<Match, 'location'>;
  /** Labels of the reports which exist */
  allSubOptions: string[];
}

/**
 * Get the reports that a form offers. The configuration decides about these and
 * their order, so the numbers of the selected reports refer to this list.
 *
 * @returns Labels of the reports
 */
export default function useTabularReportOptions({
  config,
  match,
  allSubOptions
}: UseTabularReportOptionsArgs): string[] {
  const enabledOptions = config?.formEnableTabularReportOptions;
  const legacyXML = match.location.query?.legacyXML;
  return React.useMemo(
    () => {
      const options = [...(enabledOptions || [])];
      if (options.length > 0 && legacyXML !== undefined) {
        options.push('Raw XML report (deprecated)');
      }
      return options.filter(opt => allSubOptions.includes(opt));
    },
    [legacyXML, enabledOptions, allSubOptions]
  );
}
