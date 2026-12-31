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
  if (!isBigData(useSeqReadsKey())) {
    callback();
  }
}

/**
 * Get the sequence reads of the input form.
 *
 * @param defaultParams - Thresholds used unless the URL has others
 * @returns The sequence reads, and whether they are still being loaded
 */
export default function useAllSeqReads({
  defaultParams
}: {defaultParams: Partial<SeqReadsParams>}) {
  const key = useSeqReadsKey();
  let allOrigSeqReads: ParsedSequenceReads[] = [];
  let isPending = true;
  try {
    // An undefined key throws, like an empty one
    const [seqs, pending] = BigData.use<ParsedSequenceReads[]>(key ?? '');
    allOrigSeqReads = seqs ?? [];
    isPending = pending;
  }
  catch {
    // skip
  }
  return useAddParams({
    defaultParams,
    allSequenceReads: allOrigSeqReads,
    skip: isPending
  });
}
