import React from 'react';

import type {ExtendVariablesFn} from '@hivdb/sierra-ui/analysis-types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

/** Arguments of {@link useExtendVariables} */
interface UseExtendVariablesArgs {
  /** Not used, the other viruses need it. */
  config?: Pick<SierraConfig, 'allGenes'> | null;
}

/**
 * Hook returning a memoized identity function for GraphQL variables.
 *
 * The EBV implementation does not need to extend variables but keeps the
 * same call signature as other pathogens for consistency.
 *
 * @param _args - Configuration and routing context, ignored.
 * @returns A callback that returns its input variables unchanged.
 */
export default function useExtendVariables(
  _args?: UseExtendVariablesArgs
): ExtendVariablesFn {
  return React.useCallback(variables => variables, []);
}
