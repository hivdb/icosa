import {
  formatPercent as formatRatio
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {Mutation, Reference, SuscSummary} from '../../susc-summary/types';
import type {
  AnalysisResults, SeqResult
} from '@hivdb/sierra-ui/tabular-report/types';

/** A kind of susceptibility data, grouped by variant or mutations */
export interface GroupedItems<Item extends SuscSummary> {
  itemsByVariantOrMutations: Item[];
}

/** What the susceptibility reports need, `Result` is the data they show */
export type SuscSummaryArgs<
  Result extends {
    [K in `${string}SuscSummary`]: GroupedItems<SuscSummary>
  }
> =
  AnalysisResults<SeqResult & Result> & {
    /** Date of the susceptibility data */
    drdbLastUpdate: string;
  };

/** Format a median fold, null without any fold. */
export function formatFold(fold: number | null): string | null {
  if (fold === null) {
    return null;
  }
  return fold >= 1000 ? '≥1000' : `${fold.toFixed(1)}`;
}

/** Format the part of the samples with a level of susceptibility. */
export function formatPercent(part: number | undefined): string | null {
  return part === undefined || isNaN(part) ? null : formatRatio(part);
}

/**
 * Join mutation texts with commas.
 *
 * @param mutations - list of mutation objects.
 * @returns Joined mutation string or 'None' when empty.
 */
export function joinMutations(mutations: Pick<Mutation, 'text'>[]): string {
  return mutations.map(({text}) => text).join(', ') || 'None';
}

/** Join the links to the references. */
export function joinReferences(references: Reference[]): string {
  return references.map(({DOI, URL}) => DOI || URL).join(' ; ');
}
