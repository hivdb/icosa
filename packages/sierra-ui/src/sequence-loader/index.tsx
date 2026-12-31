import React from 'react';
import {useRouter} from 'found';

import Loader from '@hivdb/ui/loader';
import BigData, {isBigData} from '@hivdb/hooks/big-data';

import type {CurrentSelected, Sequence} from '../analysis-types';
import {getLocationState} from '../location-state';
import useCurrentSelected from '../use-current-selected';

/** Get what identifies a sequence. */
function getSequenceName({header}: Sequence): string {
  return header;
}

/** Where the input form stored the sequences. */
function useSequencesKey(): string | undefined {
  const {match: {location}} = useRouter();
  return getLocationState(location).sequences;
}

/**
 * Call a function when the page was opened without sequences.
 *
 * @param callback - Usually goes back to the input form
 */
export function useWhenNoSequence(callback: () => void) {
  if (!isBigData(useSequencesKey())) {
    callback();
  }
}

/**
 * Get the sequences of the input form.
 *
 * @returns The sequences, and whether they are still being loaded
 */
function useSequences():
  | [sequences: undefined, isPending: true]
  | [sequences: Sequence[], isPending: false] {
  const key = useSequencesKey();
  let sequences: Sequence[] | undefined;
  let isPending = true;
  try {
    // An undefined key throws, like an empty one
    [sequences, isPending] = BigData.use<Sequence[]>(key ?? '');
  }
  catch {
    // skip
  }
  return React.useMemo(() => {
    if (isPending) {
      return [undefined, true];
    }
    else {
      return [
        // Sierra does not accept `size`
        (sequences || []).map(({size, ...seq}) => seq),
        false
      ];
    }
  }, [sequences, isPending]);
}

export interface SequenceLoaderProps {
  children: (props: {
    sequences: Sequence[];
    currentSelected: CurrentSelected;
  }) => React.ReactNode;
  lazyLoad: boolean;
}

export default function SequenceLoader({
  children,
  lazyLoad
}: SequenceLoaderProps) {
  const [sequences, isPending] = useSequences();
  const currentSelected = useCurrentSelected(
    sequences, getSequenceName, lazyLoad
  );

  if (isPending || !sequences) {
    return <Loader modal />;
  }

  return <>{children({
    sequences,
    currentSelected
  })}</>;
}
