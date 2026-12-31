import React from 'react';
import type {Match} from 'found';

import type {ExtendVariablesFn} from '@hivdb/sierra-ui/analysis-types';
import {getLocationState} from '@hivdb/sierra-ui/location-state';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

/** Arguments of the hook */
interface ExtendVariableArgs {
  /** Versions of the data to use, null while the settings are loading */
  config?: Pick<SierraConfig, 'drdbVersion' | 'cmtVersion'> | null;
  /** Router match object holding the current location state. */
  match: Pick<Match, 'location'>;
}

/**
 * Hook returning a function that enriches GraphQL variables with additional
 * context information such as algorithm and version identifiers.
 *
 * @param args Configuration and routing match information.
 * @returns Callback that augments the provided variables object.
 */
export default function useExtendVariables({
  config,
  match
}: ExtendVariableArgs): ExtendVariablesFn {
  return React.useCallback(
    variables => {
      variables.algorithm = getLocationState(match.location).algorithm;
      // propagate version fields when available
      variables.drdbVersion = config?.drdbVersion;
      variables.cmtVersion = config?.cmtVersion;
      return variables;
    },
    [config, match]
  );
}
