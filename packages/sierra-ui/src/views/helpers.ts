import {useMemo} from 'react';
import type {SequenceReads} from '@hivdb/bio/sequence-reads';

/** Read depth of a position */
export interface Coverage {
  gene: string;
  position: number;
  coverage: number;
}

/**
 * Whether a result has problems so bad that it can't be interpreted.
 *
 * @param result - Result of a sequence, sequence reads or a mutation list,
 *   undefined while it is loading
 */
export function hasCriticalProblem(
  result: {validationResults: {level: string}[]} | undefined
): boolean {
  return !!result?.validationResults.some(({level}) => level === 'CRITICAL');
}

/** Get the read depths of all positions of a sample. */
export function useCoverages(
  {allReads}: Pick<SequenceReads, 'allReads'>
): Coverage[] {
  return useMemo(
    () => allReads.map(({gene, position, totalReads}) => ({
      gene, position, coverage: totalReads
    })),
    [allReads]
  );
}
