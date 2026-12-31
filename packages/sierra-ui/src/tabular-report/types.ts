/** Types shared by the spreadsheet reports of all viruses */
import type {CSVCell} from '@hivdb/csv';

import type {AnalysisVersions, RootFields} from '../analysis-types';
import type {SierraConfig} from '../sierra-config';

/** Row of a spreadsheet by the names of its columns */
export type TableRow = Record<string, CSVCell>;

/** A file to download: either a table or, with `payload`, a finished text */
export interface TabularReport {
  /** Folder in the zip file, by default its root */
  folder?: string;
  /** File name without extension */
  tableName: string;
  header?: string[];
  rows?: TableRow[];
  payload?: string;
  /** By default `.csv` */
  fileExt?: string;
  mimeType?: string;
  /**
   * Text for cells without a value (null or undefined), by default `NA`, such as
   * for a gene which the sequence does not cover. A count of 0 is a value.
   */
  missing?: string;
}

/** Turns the results into files */
export type TabularReportProcessor<Props extends object> = (
  props: Props
) => Promise<TabularReport[]> | TabularReport[];

/**
 * Either `A` or `B`, where the fields of the other one can be read too: they
 * are undefined.
 */
export type Either<A extends object, B extends object> =
  | (A & {[K in Exclude<keyof B, keyof A>]?: undefined})
  | (B & {[K in Exclude<keyof A, keyof B>]?: undefined});

/** Results of sequences or of sequence reads */
export interface AnalysisResults<
  FromSequence extends SeqResult = SeqResult,
  FromReads extends SeqResult = FromSequence
> {
  sequenceAnalysis?: FromSequence[];
  sequenceReadsAnalysis?: FromReads[];
}

/** Results of sequences */
export interface SequenceResults<Result extends SeqResult> {
  sequenceAnalysis: Result[];
}

/** Results of sequence reads */
export interface SeqReadsResults<Result extends SeqResult> {
  sequenceReadsAnalysis: Result[];
}

/**
 * What a processor of a virus receives: the fields of `Root` in the query,
 * the results of one kind (or either) and the settings.
 */
export type TabularReportArgs<
  Root extends RootFields,
  Results extends AnalysisResults
> =
  AnalysisVersions & Root & Results & {
    config: Readonly<SierraConfig>;
    /** Path of the report by mutations, for permanent links */
    patternsTo: string;
  };

/** Result of a gene */
export interface GeneResult {
  gene: {name: string};
}

/**
 * The part of a result which is the same for every virus. Sequences have the
 * fields `inputSequence` and `alignedGeneSequences`, sequence reads `name` and
 * `allGeneSequenceReads`.
 */
export interface SeqResult<GeneSeq extends GeneResult = GeneResult> {
  inputSequence?: {header: string};
  name?: string;
  alignedGeneSequences?: GeneSeq[];
  allGeneSequenceReads?: GeneSeq[];
}
