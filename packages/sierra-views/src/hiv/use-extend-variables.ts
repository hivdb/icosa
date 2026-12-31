import {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'found';
import BigData from '@hivdb/hooks/big-data';

import type {
  CustomAlgorithm, ExtendVariablesFn, ExtVariables
} from '@hivdb/sierra-ui/analysis-types';
import type {FormSubmitState} from '@hivdb/sierra-ui/analyze-forms/types';
import {getLocationState} from '@hivdb/sierra-ui/location-state';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';

/** The part of the form input which is sent with the queries */
type AlgorithmVariables = Pick<
  ExtVariables, 'algorithm' | 'algorithms' | 'customAlgorithms'
>;

/** Arguments of {@link useExtendVariables} */
interface UseExtendVariablesArgs {
  /** Optional function for obtaining the submit state */
  getSubmitState?: () => Promise<FormSubmitState>;
  /** Runtime configuration object, null while it is loading */
  config: Pick<SierraConfig, 'allGenes'> | null;
}

/** Take the algorithms from the form input, only those which it has. */
async function loadAlgorithms(
  state: FormSubmitState
): Promise<AlgorithmVariables> {
  const variables: AlgorithmVariables = {};
  if ('algorithm' in state) {
    variables.algorithm = state.algorithm;
  }
  if ('algorithms' in state) {
    variables.algorithms = state.algorithms;
  }
  if (state.customAlgorithms) {
    variables.customAlgorithms = (
      await BigData.load<CustomAlgorithm[]>(state.customAlgorithms) || []
    ) as CustomAlgorithm[];
  }
  return variables;
}

/**
 * Extend variables supplied to GraphQL queries with additional state derived
 * from the current router location or a custom submit-state handler.
 *
 * @param args - {@link UseExtendVariablesArgs}
 * @returns A tuple containing the extender function and pending state.
 */
export default function useExtendVariables({
  getSubmitState,
  config
}: UseExtendVariablesArgs): [
  extendVariables: ExtendVariablesFn, isPending: boolean
] {
  const allGenes = config?.allGenes;
  const [algorithms, setAlgorithms] =
    useState<AlgorithmVariables | null>(null);
  const {match: {location}} = useRouter();
  const locationState = location?.state as FormSubmitState | undefined;

  useEffect(
    () => {
      let mounted = true;
      setAlgorithms(null);
      void (async () => {
        const loaded = await loadAlgorithms(
          getSubmitState ? await getSubmitState() :
            getLocationState({state: locationState})
        );
        if (mounted) {
          setAlgorithms(loaded);
        }
      })();
      return () => { mounted = false; };
    },
    [locationState, getSubmitState]
  );

  return [
    useCallback(
      variables => {
        Object.assign(variables, algorithms);
        variables.includeGenes = allGenes;
        return variables;
      },
      [algorithms, allGenes]
    ),
    !algorithms
  ];
}
