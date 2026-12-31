import React from 'react';

import type {ExtendVariablesFn} from '@hivdb/sierra-ui/analysis-types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

/** Arguments of {@link useExtendVariables} */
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
