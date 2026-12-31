import React from 'react';

import type {ExtendVariablesFn} from '../../analysis-types';
import type {SierraConfig} from '../../sierra-config';

interface UseExtendVariablesArgs {
  /** Configuration with the genes to include, null while it is loading */
  config: Pick<SierraConfig, 'allGenes'> | null;
}

/**
 * Hook extending GraphQL variables with all gene names.
 *
 * @param args - {@link UseExtendVariablesArgs} including configuration.
 * @returns Callback that appends `includeGenes` to variables.
 */
export default function useExtendVariables({
  config
}: UseExtendVariablesArgs): ExtendVariablesFn {
  const allGenes = config?.allGenes;
  return React.useCallback(
    variables => {
      variables.includeGenes = allGenes;
      return variables;
    },
    [allGenes]
  );
}
