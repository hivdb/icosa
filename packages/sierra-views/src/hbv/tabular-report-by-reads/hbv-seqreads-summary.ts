import type {RootFields} from '@hivdb/sierra-ui/analysis-types';
import {
  getGeneMutationsCells, getGeneMutationsHeader, getMutations,
  getPermanentLink, getThresholdCells, joinCols
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {
  SeqReadsResults, TableRow, TabularReport, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';

import type {TabularReportBySeqReads} from './query.graphql.types';

/** Results and settings which this report needs */
export type SeqReadsSummaryArgs = Pick<
  TabularReportArgs<RootFields, SeqReadsResults<TabularReportBySeqReads>>,
  'sequenceReadsAnalysis' | 'config' | 'patternsTo'
>;

/** Build sequence reads summary tables for tabular reports. */
export default function seqReadsSummary({
  sequenceReadsAnalysis,
  config: {allGenes, geneDisplay},
  patternsTo
}: SeqReadsSummaryArgs): TabularReport[] {
  const rows: TableRow[] = [];
  const header = [
    'Sequence Name',
    'Genes',
    'Genotype',
    ...getGeneMutationsHeader(allGenes),
    'Median Read Depth',
    'Permanent Link',
    'Minimum Read Depth',
    'NA Mixture Threshold',
    'Mut Detection Threshold',
    'NA Mixture - Actual',
    'Mut Detection - Actual'
  ];

  for (const seqResult of sequenceReadsAnalysis) {
    const {
      name: seqName,
      readDepthStats,
      availableGenes: genes,
      bestMatchingSubtype,
      allGeneSequenceReads: geneSeqs
    } = seqResult;
    rows.push(joinCols({
      'Sequence Name': seqName,
      'Genes': genes.map(({name}) => geneDisplay[name] || name),
      'Genotype': bestMatchingSubtype?.display,
      ...getGeneMutationsCells(allGenes, geneSeqs),
      'Median Read Depth': readDepthStats.median,
      ...getThresholdCells(seqResult),
      'Permanent Link': getPermanentLink(
        seqName, getMutations({geneSeqs}), patternsTo
      )
    }));
  }
  return [{tableName: 'sequenceSummaries', header, rows}];
}
