import {getGeneSeqs, getResults, getSeqName} from './helpers';
import type {
  AnalysisResults, SeqResult, TableRow, TabularReport
} from './types';

/** Arguments of {@link unseqRegions} */
export type UnseqRegionsParams = AnalysisResults<SeqResult<{
  gene: {name: string};
  unsequencedRegions: {regions: {posStart: number; posEnd: number}[]};
}>>;

/**
 * Build a table summarising unsequenced genome regions for each sequence.
 *
 * @param params - {@link UnseqRegionsParams} containing sequence analysis data.
 * @returns Array with a single {@link TabularReport} describing unsequenced regions.
 */
export default function unseqRegions({
  sequenceReadsAnalysis,
  sequenceAnalysis
}: UnseqRegionsParams): TabularReport[] {
  const header = [
    'Sequence Name',
    'Gene',
    'Position Start',
    'Position End'
  ];
  const rows: TableRow[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const seqName = getSeqName(seqResult);
    for (const geneSeq of getGeneSeqs(seqResult)) {
      const gene = geneSeq.gene.name;
      for (const {posStart, posEnd} of geneSeq.unsequencedRegions.regions) {
        rows.push({
          'Sequence Name': seqName,
          'Gene': gene,
          'Position Start': posStart,
          'Position End': posEnd
        });
      }
    }
  }
  return [{tableName: 'unsequencedRegions', header, rows}];
}
