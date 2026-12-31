import React from 'react';
import type {Match} from 'found';

import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

export interface UseProcessorsParams<Processor> {
  /** configuration object */
  config: Pick<SierraConfig, 'formEnableTabularReportOptions'>;
  /** routing match info */
  match: Pick<Match, 'location'>;
  /** available option labels */
  subOptions: string[];
  /** processors corresponding to options */
  subOptionProcessors: Processor[];
}

/**
 * Determine which report processors should be executed based on the
 * current configuration and routing information.
 *
 * @param params - {@link UseProcessorsParams} controlling selection logic.
 * @returns An array of processors to be invoked.
 */
export default function useProcessors<Processor>({
  config,
  match,
  subOptions,
  subOptionProcessors
}: UseProcessorsParams<Processor>): Processor[] {
  return React.useMemo(
    () => {
      const processors: Processor[] = [];
      const options = [...(config.formEnableTabularReportOptions || [])];
      if (
        options.length > 0 &&
        match.location.query?.legacyXML !== undefined
      ) {
          options.push('Raw XML report (deprecated)');
      }
      for (const opt of options) {
        const idx = subOptions.indexOf(opt);
        if (idx > -1) {
          processors.push(subOptionProcessors[idx]);
        }
      }
      return processors;
    },
    [
      config.formEnableTabularReportOptions,
      match.location.query?.legacyXML,
      subOptionProcessors,
      subOptions
    ]
  );
}
