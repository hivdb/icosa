import React, {useMemo} from 'react';
import type {Match, Router} from 'found';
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

/**
 * Go back to the input form when a report was opened without any input.
 *
 * @param isMissing - Whether there is nothing to report about
 */
export function useBackToForm(
  isMissing: boolean,
  {match: {location: {pathname}}, router}: {
    match: Pick<Match, 'location'>;
    router: Pick<Router, 'replace'>;
  }
): void {
  React.useEffect(
    () => {
      if (isMissing) {
        router.replace({pathname: pathname.replace(/report\/*$/, '')});
      }
    },
    [isMissing, pathname, router]
  );
}

/**
 * Copy the address of the page. For ten seconds, the icon of the button has
 * `data-onclick`, which changes it to a check mark.
 *
 * @returns The ref for the icon, and the function for the button
 */
export function useCopyLink() {
  const iconRef = React.useRef<HTMLSpanElement>(null);
  const onCopy = React.useCallback(
    async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
      }
      catch (error) {
        alert(`Unable to copy the link: ${(error as Error).message}`);
        return;
      }
      const icon = iconRef.current;
      if (icon) {
        icon.dataset.onclick = '';
        setTimeout(() => delete icon.dataset.onclick, 10000);
      }
    },
    []
  );
  return {iconRef, onCopy};
}
