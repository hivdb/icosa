import type {CSVCell} from '@hivdb/csv';

import type {
  AnalysisResults, Either, GeneResult, SeqResult, TableRow
} from './types';

/**
 * The results of sequences or, if there are none, those of sequence reads.
 *
 * @param results - results of either kind
 * @returns The results, where the fields of both kinds can be read
 */
export function getResults<S extends SeqResult, R extends SeqResult>({
  sequenceAnalysis,
  sequenceReadsAnalysis
}: AnalysisResults<S, R>): Either<S, R>[] {
  return (sequenceAnalysis || sequenceReadsAnalysis || []) as Either<S, R>[];
}

/** Name of a sequence or of a file of sequence reads. */
export function getSeqName({inputSequence, name}: SeqResult): string {
  return inputSequence?.header || name || '';
}

/** The gene sequences of a sequence or of sequence reads. */
export function getGeneSeqs<GeneSeq extends GeneResult>({
  alignedGeneSequences,
  allGeneSequenceReads
}: SeqResult<GeneSeq>): GeneSeq[] {
  return alignedGeneSequences || allGeneSequenceReads || [];
}

/** Name of a sequence as part of a file name. */
export function getFileName(seqName: string): string {
  return seqName.replace(/[<>:"/\\|?*]/g, '_').slice(0, 200);
}

/** A cell which may have several values, see {@link joinCols} */
export type MultiValueRow = Record<string, CSVCell | readonly string[]>;

/**
 * Join the cells with several values by commas, `None` if there is no value.
 *
 * @param row - row of a table
 * @returns New row with a single value in each cell
 */
export function joinCols(row: MultiValueRow): TableRow {
  const joined: TableRow = {};
  for (const [col, value] of Object.entries(row)) {
    joined[col] = isList(value) ?
      (value.length > 0 ? value.join(',') : 'None') : value;
  }
  return joined;
}

/** Whether a cell has several values */
function isList(value: CSVCell | readonly string[]): value is readonly string[] {
  return Array.isArray(value);
}

/** Mutation as far as {@link getMutations} needs it */
interface MutationText {
  text: string;
  isUnsequenced: boolean;
}

/** Gene sequence as far as {@link getMutations} needs it */
export interface GeneMutations<Mutation extends MutationText = MutationText> {
  gene: {name: string};
  mutations: Mutation[];
}

/** Arguments of {@link getMutations} */
interface GetMutationsOptions<Mutation extends MutationText> {
  geneSeqs: GeneMutations<Mutation>[];
  /** Only list the mutations of these genes. */
  geneFilter?: (gene: string) => boolean;
  /** Only list these mutations. */
  mutFilter?: (mutation: Mutation) => boolean;
  /** Put the name of the gene before each mutation, by default true. */
  mutWithGene?: boolean;
}

/**
 * List the mutations of gene sequences, without unsequenced positions.
 *
 * @returns Texts such as `RT:M184V`, or `M184V` without the gene
 */
export function getMutations<Mutation extends MutationText>({
  geneSeqs,
  geneFilter = () => true,
  mutFilter = () => true,
  mutWithGene = true
}: GetMutationsOptions<Mutation>): string[] {
  return geneSeqs
    .filter(({gene: {name}}) => geneFilter(name))
    .flatMap(({gene: {name}, mutations}) => mutations
      .filter(mut => !mut.isUnsequenced && mutFilter(mut))
      .map(({text}) => (
        mutWithGene ? `${name.replace(/^_/, '')}:${text}` : text
      )));
}

/** Arguments of {@link getGeneMutations} */
interface GetGeneMutationsOptions<Mutation extends MutationText> {
  geneSeqs: GeneMutations<Mutation>[];
  gene: string;
  /** Only list these mutations. */
  mutFilter?: (mutation: Mutation) => boolean;
}

/**
 * List the mutations of one gene for a cell of a report.
 *
 * @returns An empty list ("None") if the gene has no mutations, but null ("NA")
 *   if the sequence does not cover the gene
 */
export function getGeneMutations<Mutation extends MutationText>({
  geneSeqs, gene, mutFilter
}: GetGeneMutationsOptions<Mutation>): string[] | null {
  return geneSeqs.some(({gene: {name}}) => name === gene) ?
    getMutations({
      geneSeqs,
      geneFilter: name => name === gene,
      mutFilter,
      mutWithGene: false
    }) : null;
}

/**
 * Link to the report by mutations.
 *
 * @param seqName - shown as the name of the mutation list
 * @param mutations - mutations with their genes
 * @param patternsTo - path of the report
 */
export function getPermanentLink(
  seqName: string,
  mutations: string[],
  patternsTo: string
): string {
  const link = new URL(patternsTo, window.location.href);
  const query = new URLSearchParams();
  query.set('name', seqName);
  query.set('mutations', mutations.join(','));
  link.search = query.toString();
  return link.toString();
}

/** Columns with the mutations of a gene and their number */
export function getGeneMutationsHeader(genes: string[]): string[] {
  return genes.flatMap(
    gene => [`${gene} Mutations`, `# ${gene} Mutations`]
  );
}

/**
 * Cells for {@link getGeneMutationsHeader}. They are null ("NA") if the sequence
 * does not cover the gene.
 */
export function getGeneMutationsCells(
  genes: string[],
  geneSeqs: (GeneMutations & {mutationCount: number})[]
): MultiValueRow {
  const cells: MultiValueRow = {};
  for (const gene of genes) {
    cells[`${gene} Mutations`] = getGeneMutations({geneSeqs, gene});
    const geneSeq = geneSeqs.find(({gene: {name}}) => name === gene);
    cells[`# ${gene} Mutations`] = geneSeq ?
      `${geneSeq.mutationCount}` : null;
  }
  return cells;
}

/**
 * Write a ratio as a percentage, such as 0.07 as "7%". The product itself may
 * have a rounding error (7.000000000000001).
 */
export function formatPercent(ratio: number): string {
  return `${Number((ratio * 100).toPrecision(12))}%`;
}

/** Sequence reads as far as {@link getThresholdCells} needs them */
interface ReadsThresholds {
  maxMixtureRate: number;
  minPrevalence: number;
  mixtureRate: number;
  actualMinPrevalence: number;
  minPositionReads: number;
}

/** Cells about how the sequence reads were filtered. */
export function getThresholdCells({
  maxMixtureRate,
  minPrevalence,
  mixtureRate,
  actualMinPrevalence,
  minPositionReads
}: ReadsThresholds): TableRow {
  return {
    'NA Mixture Threshold': `≤${formatPercent(maxMixtureRate)}`,
    'Mut Detection Threshold': `≥${formatPercent(minPrevalence)}`,
    'NA Mixture - Actual': `${(mixtureRate * 100).toFixed(3)}%`,
    'Mut Detection - Actual': `${(actualMinPrevalence * 100).toFixed(1)}%`,
    'Minimum Read Depth': minPositionReads
  };
}
