import {getFileName, getGeneSeqs, getResults, getSeqName} from './helpers';
import type {
  AnalysisResults, SeqResult, TableRow, TabularReport
} from './types';

const AA_DISPLAYS: Record<string, string> = {
  '-': 'del',
  '_': 'ins',
  '*': 'stop'
};


/** Amino acid mutation as far as this report needs it */
interface ListedMutation {
  reference: string;
  AAs: string;
  unusualAAs: string;
  position: number;
  triplet: string;
  isUnsequenced: boolean;
  totalReads: number | null;
  allAAReads: {
    aminoAcid: string;
    numReads: number;
    percent: number;
  }[] | null;
}

/** Arguments of {@link mutationList} */
export type MutationListParams = AnalysisResults<
  SeqResult<{gene: {name: string}; mutations: ListedMutation[]}>
>;

/**
 * Build mutation list tables for either sequence analyses or read analyses.
 *
 * @param params - {@link MutationListParams} containing analysis results.
 * @returns Array of {@link TabularReport} objects ready for export.
 */
export default function mutationList({
  sequenceReadsAnalysis,
  sequenceAnalysis
}: MutationListParams): TabularReport[] {
  let header: string[] = [
    'Sequence Name',
    'Gene',
    'Position',
    'Codon',
    'RefAA',
    'MutAA',
    'Mutation',
    'Is Unusual'
  ];
  if (sequenceReadsAnalysis) {
    header = [
      ...header,
      'Count',
      'Total',
      'Percent'
    ];
  }
  const tables: TabularReport[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const rows: TableRow[] = [];
    const seqName = getSeqName(seqResult);
    for (const geneSeq of getGeneSeqs(seqResult)) {
      const gene = geneSeq.gene.name.replace(/^_/, '');
      for (let {
        reference,
        AAs,
        unusualAAs,
        position,
        triplet,
        isUnsequenced,
        totalReads,
        allAAReads
      } of geneSeq.mutations) {
        if (isUnsequenced) {
          continue;
        }
        const row = {
          'Sequence Name': seqName,
          'Gene': gene,
          'Position': position,
          'Codon': triplet === '' ? '---' : triplet,
          'RefAA': reference
        };
        if (allAAReads) {
          for (const {aminoAcid, numReads, percent} of allAAReads) {
            const aaDisplay = AA_DISPLAYS[aminoAcid] || aminoAcid;
            rows.push({
              ...row,
              'MutAA': aaDisplay,
              'Mutation': `${gene}:${reference}${position}${aaDisplay}`,
              'Is Unusual': unusualAAs.includes(aminoAcid) ? 'Yes' : 'No',
              'Count': numReads,
              'Total': totalReads,
              'Percent': percent
            });
          }
        }
        else {
          if (/_/.test(AAs)) {
            AAs = '_';
          }
          for (const aa of AAs) {
            const aaDisplay = AA_DISPLAYS[aa] || aa;
            rows.push({
              ...row,
              'MutAA': aaDisplay,
              'Is Unusual': unusualAAs.includes(aa) ? 'Yes' : 'No',
              'Mutation': `${gene}:${reference}${position}${aaDisplay}`
            });
          }
        }
      }
    }
    tables.push({
      folder: 'mutation-list',
      tableName:
        'MutationList_' + getFileName(seqName),
      header,
      rows
    });
  }
  return tables;
}
