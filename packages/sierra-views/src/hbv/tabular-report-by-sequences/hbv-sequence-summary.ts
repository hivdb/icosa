import type {RootFields} from '@hivdb/sierra-ui/analysis-types';
import {
  getGeneMutationsCells, getGeneMutationsHeader, getMutations,
  getPermanentLink, joinCols
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {
  SequenceResults, TableRow, TabularReport, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';

import type {
  TabularReportBySequences
} from './query.graphql.types';

/** Results and settings which this report needs */
export type SequenceSummaryArgs = Pick<
  TabularReportArgs<RootFields, SequenceResults<TabularReportBySequences>>,
  'sequenceAnalysis' | 'config' | 'patternsTo'
>;

/** Build sequence summary tables for tabular reports. */
export default function sequenceSummary({
  sequenceAnalysis,
  config: {allGenes, geneDisplay},
  patternsTo
}: SequenceSummaryArgs): TabularReport[] {
  const rows: TableRow[] = [];
  const header = [
    'Sequence Name',
    'Genes',
    'Genotype',
    ...getGeneMutationsHeader(allGenes),
    'Permanent Link'
  ];

  for (const seqResult of sequenceAnalysis) {
    const {
      inputSequence: {header: seqName},
      availableGenes: genes,
      bestMatchingSubtype,
      alignedGeneSequences: geneSeqs
    } = seqResult;
    rows.push(joinCols({
      'Sequence Name': seqName,
      'Genes': genes.map(({name}) => geneDisplay[name] || name),
      'Genotype': bestMatchingSubtype?.display,
      ...getGeneMutationsCells(allGenes, geneSeqs),
      'Permanent Link': getPermanentLink(
        seqName, getMutations({geneSeqs}), patternsTo
      )
    }));
  }
  return [{tableName: 'sequenceSummaries', header, rows}];
}
