import React from 'react';
import {useRouter} from 'found';

import BigData, {isBigData} from '@hivdb/hooks/big-data';
import type {SequenceReads as ParsedSequenceReads} from '@hivdb/bio/sequence-reads';

import {getLocationState} from '../location-state';
import type {SeqReadsParams} from '../sierra-config';
import useAddParams from './use-add-params';

/** Where the input form stored the sequence reads. */
function useSeqReadsKey(): string | undefined {
  const {match: {location}} = useRouter();
  return getLocationState(location).allSequenceReads;
}

/**
 * Call a function when the page was opened without sequence reads.
 *
 * @param callback - Usually goes back to the input form
 */
export function useWhenNoSeqReads(callback: () => void) {
  const isMissing = !isBigData(useSeqReadsKey());
  React.useEffect(
    () => {
      if (isMissing) {
        callback();
      }
    },
    // The callback is a new function at every render
    [isMissing] // eslint-disable-line react-hooks/exhaustive-deps
  );
}

/**
 * Get the sequence reads of the input form.
 *
 * @param defaultParams - Thresholds used unless the URL has others
 * @returns The sequence reads, and whether they are still being loaded
 */
export default function useAllSeqReads({
  defaultParams
}: {defaultParams: SeqReadsParams}) {
  const key = useSeqReadsKey();
  const [allOrigSeqReads, isPending] = BigData.use<ParsedSequenceReads[]>(key);
  return useAddParams({
    defaultParams,
    allSequenceReads: allOrigSeqReads ?? [],
    skip: isPending
  });
}
