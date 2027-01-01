import React from 'react';
import omit from 'lodash/omit';
import {useRouter} from 'found';

import Loader from '@hivdb/ui/loader';
import BigData from '@hivdb/hooks/big-data';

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
 * Get the sequences of the input form.
 *
 * @returns The sequences, and whether they are still being loaded
 */
function useSequences():
  | [sequences: undefined, isPending: true]
  | [sequences: Sequence[], isPending: false] {
  const key = useSequencesKey();
  const [sequences, isPending] = BigData.use<Sequence[]>(key);

  return React.useMemo(() => {
    if (isPending) {
      return [undefined, true];
    }
    else {
      return [
        // Sierra does not accept `size`
        (sequences || []).map(seq => omit(seq, 'size')),
        false
      ];
    }
  }, [sequences, isPending]);
}

/** Props of {@link SequenceLoader} */
export interface SequenceLoaderProps {
  children: (props: {
    sequences: Sequence[];
    currentSelected: CurrentSelected;
  }) => React.ReactNode;
  /** Only one sequence is analyzed at a time */
  lazyLoad: boolean;
}

/** Pass the sequences of the input form to `children` once they are loaded. */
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
