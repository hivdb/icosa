import type {Location} from 'farce';

import type {Pattern} from './pattern-loader/types';

/**
 * What the input forms leave in the browser history for the reports, and for
 * themselves when the user comes back. Large values are stored elsewhere (see
 * `@hivdb/hooks/big-data`) with only their key in here.
 */
export interface SierraLocationState {
  patterns?: (Omit<Pattern, 'uuid'> & Partial<Pattern>)[];
  /** Big data key of the sequences */
  sequences?: string;
  /** Big data key of the sequence reads */
  allSequenceReads?: string;
  /** Algorithm of the SARS-CoV-2 and HIV reports */
  algorithm?: string;
  algorithms?: string[];
  /** Big data key of `CustomAlgorithm[]` */
  customAlgorithms?: string;
  disabledDrugs?: string[];
  /** How to show the results: `default` or `printable` */
  outputOption?: string;
}

/** The history state of a location, empty if it has none. */
export function getLocationState(
  location: Pick<Location, 'state'> | undefined
): SierraLocationState {
  return (location?.state ?? {}) as SierraLocationState;
}
