import useLocation from 'found/useLocation';

import {getLocationState} from '@hivdb/sierra-ui/location-state';

/**
 * Hook returning a list of drugs that were marked as disabled in the router
 * location state.
 *
 * @returns Array of disabled drug identifiers.
 */
export default function useDisabledDrugs(): string[] {
  const {disabledDrugs = []} = getLocationState(useLocation());
  return disabledDrugs;
}
