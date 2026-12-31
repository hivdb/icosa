import React from 'react';

import useTabularReportOptions from './use-options';
import type {UseTabularReportOptionsArgs} from './use-options';

/** Arguments of {@link useProcessors} */
export interface UseProcessorsParams<Processor>
  extends Omit<UseTabularReportOptionsArgs, 'allSubOptions'> {
  /** available option labels */
  subOptions: string[];
  /** processors corresponding to options */
  subOptionProcessors: Processor[];
}

/**
 * Get the report processors in the order of the options that the form offers.
 *
 * @param params - {@link UseProcessorsParams} controlling selection logic.
 * @returns The processor of each option.
 */
export default function useProcessors<Processor>({
  config,
  match,
  subOptions,
  subOptionProcessors
}: UseProcessorsParams<Processor>): Processor[] {
  const options = useTabularReportOptions({
    config, match, allSubOptions: subOptions
  });
  return React.useMemo(
    () => options.map(opt => subOptionProcessors[subOptions.indexOf(opt)]),
    [options, subOptionProcessors, subOptions]
  );
}
