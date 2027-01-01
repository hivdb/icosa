import {useRouter} from 'found';

import BigData from '@hivdb/hooks/big-data';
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
