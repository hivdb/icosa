import type {TabularReport} from './types';

/** The result of a sample as far as its consensus sequences need it */
export interface SequenceReadsResult {
  /** name of the sequence sample */
  name: string;
  /** consensus sequence allowing ambiguous nucleotides */
  assembledConsensus: string;
  /** consensus sequence containing only unambiguous bases */
  assembledUnambiguousConsensus: string;
  /** maximum mixture rate applied when calling consensus */
  maxMixtureRate: number;
  /** minimum prevalence threshold for reporting a base */
  minPrevalence: number;
  /** minimum number of reads covering a position */
  minPositionReads: number;
}

/** Arguments of {@link assembledConsensus} */
export interface AssembledConsensusParams {
  /** collection of sequence read analyses to transform */
  sequenceReadsAnalysis: SequenceReadsResult[];
}

/**
 * Convert read-based consensus information into FASTA formatted text files.
 *
 * @param params - {@link AssembledConsensusParams} describing the analyses to export.
 * @returns Array of {@link TabularReport} objects for ambiguous and unambiguous consensus sequences.
 */
export default function assembledConsensus({
  sequenceReadsAnalysis
}: AssembledConsensusParams): TabularReport[] {
  const fasta: string[] = [];
  const unambiFasta: string[] = [];
  for (const seqResult of sequenceReadsAnalysis) {
    const {
      name,
      assembledConsensus: seq,
      assembledUnambiguousConsensus: unambiSeq,
      maxMixtureRate,
      minPrevalence,
      minPositionReads
    } = seqResult;
    fasta.push(
      `>${name} posreads: ${minPositionReads}; cutoff: ${minPrevalence}; mixrate: ${maxMixtureRate}`
    );
    fasta.push(seq);
    unambiFasta.push(
      `>${name} unambiguous NA only; posreads: ${minPositionReads}`
    );
    unambiFasta.push(unambiSeq);
  }
  return [
    {
      tableName: 'consensusSequences-AmbiguousNA',
      fileExt: '.fas',
      mimeType: 'application/fasta',
      payload: fasta.join('\n')
    },
    {
      tableName: 'consensusSequences-UnambiguousNA',
      fileExt: '.fas',
      mimeType: 'application/fasta',
      payload: unambiFasta.join('\n')
    }
  ];
}
