import React from 'react';
import {useRouter} from 'found';

import type {SeqReadsParams} from '../sierra-config';

/**
 * Get a threshold from the URL.
 *
 * @param text - Value in the URL, undefined if there is none
 * @param parse - `parseFloat`, or a function for whole numbers
 * @param defaultValue - Used if the URL has no valid number
 */
function getNumber(
  text: string | undefined,
  parse: (text: string) => number,
  defaultValue: number | undefined
): number | undefined {
  const value = parse(text ?? '');
  return isNaN(value) ? defaultValue : value;
}

/** Parse a whole number */
function parseInteger(text: string): number {
  return parseInt(text, 10);
}

interface UseAddParamsOptions<SeqReads extends object> {
  allSequenceReads: SeqReads[];
  /** Thresholds of the configuration, for those which are not in the URL */
  defaultParams: Partial<SeqReadsParams>;
  /** True while the sequence reads or the thresholds are not known yet */
  skip: boolean;
}

/**
 * Add the strain and the thresholds to all sequence reads.
 *
 * @returns Copies of the sequence reads, and whether they are not ready yet
 */
export default function useAddParams<SeqReads extends object>({
  allSequenceReads,
  defaultParams,
  skip
}: UseAddParamsOptions<SeqReads>):
  | [seqReads: undefined, isPending: true]
  | [seqReads: (SeqReads & Partial<SeqReadsParams>)[], isPending: false] {
  const {match: {location}} = useRouter();
  const {
    mixrate,
    cutoff,
    cdreads,
    posreads
  }: Partial<Record<string, string>> = location?.query ?? {};

  const {strain} = defaultParams;
  const maxMixtureRate = getNumber(
    mixrate, parseFloat, defaultParams.maxMixtureRate
  );
  const minPrevalence = getNumber(
    cutoff, parseFloat, defaultParams.minPrevalence
  );
  const minCodonReads = getNumber(
    cdreads, parseInteger, defaultParams.minCodonReads
  );
  const minPositionReads = getNumber(
    posreads, parseInteger, defaultParams.minPositionReads
  );

  // useMemo to ensure the returning array uses the same ref
  return React.useMemo(
    () => {
      if (skip) {
        return [undefined, true];
      }
      else {
        return [
          allSequenceReads.map(sr => ({
            ...sr, // deep-copy to avoid cache
            strain,
            maxMixtureRate,
            minPrevalence,
            minCodonReads,
            minPositionReads
          })),
          false
        ];
      }
    },
    [
      allSequenceReads,
      strain,
      maxMixtureRate,
      minPrevalence,
      minCodonReads,
      minPositionReads,
      skip
    ]
  );
}
