import type {SierraConfig} from '../sierra-config';

import {getGeneSeqs, getResults, getSeqName} from './helpers';
import type {
  AnalysisResults, SeqResult, TableRow, TabularReport
} from './types';

/** Gene sequence as far as this report needs it */
interface AlignedGeneSeq {
  gene: {name: string};
  mutations: {
    position: number;
    displayAAs: string;
    isUnsequenced: boolean;
  }[];
  unsequencedRegions: {regions: {posStart: number; posEnd: number}[]};
}

/** Arguments of {@link prettyAlignments} */
export interface PrettyAlignmentsParams
  extends AnalysisResults<SeqResult<AlignedGeneSeq>> {
  /** collection of gene definitions */
  allGenes: {name: string; refSequence: string; length: number}[];
  /** configuration object containing gene display names */
  config: Pick<SierraConfig, 'geneDisplay'>;
}

/**
 * Generate "pretty" amino-acid alignment tables for each gene.
 *
 * @param params - {@link PrettyAlignmentsParams} including analysis results and gene metadata.
 * @returns Array of {@link TabularReport} objects describing alignments.
 */
export default function prettyAlignments({
  allGenes,
  sequenceAnalysis,
  sequenceReadsAnalysis,
  config
}: PrettyAlignmentsParams): TabularReport[] {
  const {geneDisplay} = config;
  const tables: TabularReport[] = [];
  for (const geneObj of allGenes) {
    const {
      name: geneKey,
      refSequence,
      length: geneSize
    } = geneObj;
    const refAAs = Array.from(refSequence);
    const header = [
      'Sequence Name',
      ...refAAs.map((_, pos0) => `${pos0 + 1}`)
    ];
    const rows: TableRow[] = [
        {
          'Sequence Name': 'Ref Sequence',
          ...refAAs.reduce<Record<string, string>>((acc, aa, pos0) => {
            acc[`${pos0 + 1}`] = aa;
            return acc;
          }, {})
        }
    ];
    const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
    for (const seqResult of seqResults) {
      const seqName = getSeqName(seqResult);
      const row: Record<string, string> = {
        'Sequence Name': seqName
      };
      const geneSeq = getGeneSeqs(seqResult).find(
        ({gene}) => gene.name === geneKey
      );
      if (geneSeq) {
        const {mutations, unsequencedRegions: unseqs} = geneSeq;
        for (const {posStart, posEnd} of unseqs.regions) {
          for (let pos = posStart; pos <= posEnd; pos ++) {
            row[`${pos}`] = '.';
          }
        }
        for (const mut of mutations) {
          let {position, displayAAs, isUnsequenced} = mut;
          if (isUnsequenced) {
            continue;
          }
          if (displayAAs.includes('-')) {
            displayAAs = (
              [displayAAs.replace('-', ''), 'del']
                .filter(n => n)
                .join('/')
            );
          }
          row[`${position}`] = displayAAs;
        }
      }
      else {
        for (let pos0 = 0; pos0 < geneSize; pos0 ++) {
          row[`${pos0 + 1}`] = '.';
        }
      }
      rows.push(row);
    }
    tables.push({
      folder: 'PrettyAA',
      tableName: `PrettyAA_${geneDisplay[geneKey] || geneKey}`,
      header,
      rows,
      missing: '-'
    });
  }
  return tables;
}
