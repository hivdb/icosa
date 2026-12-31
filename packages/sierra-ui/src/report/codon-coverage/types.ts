/** A gene that has a place on the axis */
export interface GeneItem {
  strain: { name: string };
  name: string;
  length: number;
}

/** The read depth of a position */
export interface CodonReadsCoverageItem {
  gene: { name: string };
  position: number;
  totalReads: number;
  isTrimmed: boolean;
}

/** All genes, in the order of the genome */
export type Genes = GeneItem[];
/** The read depths of all positions */
export type CodonReadsCoverage = CodonReadsCoverageItem[];
