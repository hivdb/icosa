import {getResults, getSeqName} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {HIVResults} from './types';

/**
 * Build a table comparing resistance interpretation algorithms.
 *
 * @param args - Sequence analysis results.
 * @returns Table definition for export.
 */
export default function algorithmComparison({
  sequenceReadsAnalysis,
  sequenceAnalysis
}: HIVResults): TabularReport[] {
  const header = ['Sequence Name', 'Drug Class', 'Drug Name'];
  const algorithms = new Set<string>();
  const rowMap: Record<string, TableRow> = {};

  for (const seqResult of getResults({
    sequenceAnalysis, sequenceReadsAnalysis
  })) {
    const seqName = getSeqName(seqResult);
    for (const {drugClass, drugScores} of seqResult.algorithmComparison) {
      for (const {drug, algorithm, SIR} of drugScores) {
        const row = rowMap[`${seqName}${drug.name}`] ??= {
          'Sequence Name': seqName,
          'Drug Class': drugClass.name,
          'Drug Name': drug.displayAbbr
        };
        row[`${algorithm} Level`] = SIR;
        algorithms.add(`${algorithm} Level`);
      }
    }
  }

  return [
    {
      tableName: 'algorithmComparison',
      header: [...header, ...Array.from(algorithms)],
      rows: Object.values(rowMap),
      missing: '-'
    }
  ];
}
