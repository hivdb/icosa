import type {RowRecord} from '@hivdb/simple-table/types';

/** How many persons with a subtype were counted */
export interface SubtypeStat {
  name: string;
  stats: {
    gene: {name: string};
    totalNaive: number;
    totalTreated: number;
  }[];
}

/** How frequent an amino acid is in each subtype */
export interface SubtypeForAA {
  AA: string;
  subtypes: {
    subtype: {name: string};
    percentageNaive: number;
    percentageTreated: number;
  }[];
}

/**
 * A mutation of the sequence, with the amino acids it has and the other ones at
 * the same position
 */
export interface PrevalenceEntry {
  boundMutation: {
    gene: {name: string};
    position: number;
    reference: string;
    text: string;
    triplet: string;
  };
  matched: SubtypeForAA[];
  others: SubtypeForAA[];
}

/**
 * A row with a cell for each subtype and treatment, such as `naiveB`. A cell
 * lists amino acids with their percentages.
 */
export interface FlatPrevalenceEntry extends RowRecord {
  mutation: string;
  triplet: string;
  [key: `naive${string}` | `treated${string}`]: [string, number][];
}

/**
 * A row of the table. The `children` are rows for the other amino acids at the
 * same position.
 */
export interface PrevalenceRow extends FlatPrevalenceEntry {
  rowId?: number;
  parentRowId?: number;
  children?: PrevalenceRow[];
  showChildren?: boolean;
}
