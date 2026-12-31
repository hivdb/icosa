import React from 'react';
import {useRouter} from 'found';

import type {
  SequenceReads as ParsedSequenceReads
} from '@hivdb/bio/sequence-reads';

import type {SeqReadsParams} from '../sierra-config';

/**
 * Get a threshold from the URL.
 *
 * @param text - Value in the URL, undefined if there is none
 * @param parse - `parseFloat`, or a function for whole numbers
 * @param defaultValue - Used if the URL has no valid number
 */
function getNumber<Default extends number | undefined>(
  text: string | undefined,
  parse: (text: string) => number,
  defaultValue: Default
): number | Default {
  const value = parse(text ?? '');
  return isNaN(value) ? defaultValue : value;
}

/** Parse a whole number */
function parseInteger(text: string): number {
  return parseInt(text, 10);
}

/** Arguments of {@link useAddParams} */
interface UseAddParamsOptions<SeqReads extends ParsedSequenceReads> {
  allSequenceReads: SeqReads[];
  /**
   * Thresholds of the configuration, for those which are not in the URL.
   * Undefined until it is loaded.
   */
  defaultParams: SeqReadsParams | undefined;
  /** True while the sequence reads or the thresholds are not known yet */
  skip: boolean;
}

/**
 * Add the strain and the thresholds to all sequence reads.
 *
 * @returns Copies of the sequence reads, and whether they are not ready yet
 */
export default function useAddParams<SeqReads extends ParsedSequenceReads>({
  allSequenceReads,
  defaultParams,
  skip
}: UseAddParamsOptions<SeqReads>):
  | [seqReads: undefined, isPending: true]
  | [seqReads: (SeqReads & SeqReadsParams)[], isPending: false] {
  const {match: {location}} = useRouter();
  const {
    mixrate,
    cutoff,
    cdreads,
    posreads
  }: Record<string, string | undefined> = location?.query ?? {};

  // useMemo to ensure the returning array uses the same ref
  return React.useMemo(
    () => {
      if (skip || !defaultParams) {
        return [undefined, true];
      }
      const params: SeqReadsParams = {
        strain: defaultParams.strain,
        maxMixtureRate: getNumber(
          mixrate, parseFloat, defaultParams.maxMixtureRate
        ),
        minPrevalence: getNumber(
          cutoff, parseFloat, defaultParams.minPrevalence
        ),
        minCodonReads: getNumber(
          cdreads, parseInteger, defaultParams.minCodonReads
        ),
        minPositionReads: getNumber(
          posreads, parseInteger, defaultParams.minPositionReads
        )
      };
      // copies, to leave the cached ones alone
      return [allSequenceReads.map(sr => ({...sr, ...params})), false];
    },
    [
      allSequenceReads,
      defaultParams,
      mixrate,
      cutoff,
      cdreads,
      posreads,
      skip
    ]
  );
}
