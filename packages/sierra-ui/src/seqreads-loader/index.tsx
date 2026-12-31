import React from 'react';

import Loader from '@hivdb/ui/loader';

import type {CurrentSelected} from '../analysis-types';
import ConfigContext from '../config-context';
import type {SequenceReads} from '../seqreads-analysis-layout/types';
import type {SeqReadsParams} from '../sierra-config';
import useCurrentSelected from '../use-current-selected';

import useAllSeqReads, {useWhenNoSeqReads} from './use-all-seq-reads';

export {useWhenNoSeqReads};

/** Get what identifies the sequence reads of a sample. */
function getSeqReadsName({name}: SequenceReads): string {
  return name;
}

/** Props of {@link SeqReadsLoader} */
interface SeqReadsLoaderProps {
  lazyLoad: boolean;
  defaultParams: SeqReadsParams;
  children: (args: {
    allSequenceReads: SequenceReads[];
    currentSelected: CurrentSelected;
  }) => React.ReactElement;
}

/**
 * Load sequence reads and pass them to a render prop child.
 */
function SeqReadsLoader({
  lazyLoad,
  defaultParams,
  children
}: SeqReadsLoaderProps) {
  const [allSequenceReads, isPending] = useAllSeqReads({
    defaultParams
  });
  const currentSelected = useCurrentSelected(
    allSequenceReads, getSeqReadsName, lazyLoad
  );
  if (isPending) {
    return <Loader modal />;
  }
  else {
    return children({
      allSequenceReads,
      currentSelected
    });
  }
}

/** Props of {@link SeqReadsLoaderWrapper} */
type SeqReadsLoaderWrapperProps =
  Omit<SeqReadsLoaderProps, 'defaultParams'>;

/**
 * Wrapper that reads configuration before loading sequence reads.
 */
function SeqReadsLoaderWrapper(
  props: SeqReadsLoaderWrapperProps
) {
  const [config, isPending] = ConfigContext.use();

  if (isPending || !config) {
    return <Loader modal />;
  }

  const {seqReadsDefaultParams: defaultParams} = config;

  return (
    <SeqReadsLoader
     {...props}
     defaultParams={defaultParams}
    />
  );
}

export default SeqReadsLoaderWrapper;
