import type {RootFields} from '@hivdb/sierra-ui/analysis-types';
import {getThresholdCells, joinCols} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {
  SeqReadsResults, TableRow, TabularReport, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';
import getSummaryCells from '../tabular-report/sars2-summary-cells';

import type {TabularReportBySeqReads} from './query.graphql.types';

/** Results and settings which this report needs */
export type SeqReadsSummaryArgs = Pick<
  TabularReportArgs<RootFields, SeqReadsResults<TabularReportBySeqReads>>,
  'sequenceReadsAnalysis' | 'config' | 'patternsTo'
>;

/** Build sequence reads summary tables for tabular reports. */
export default async function seqReadsSummary({
  sequenceReadsAnalysis,
  config: {geneDisplay},
  patternsTo
}: SeqReadsSummaryArgs): Promise<TabularReport[]> {
  const rows: TableRow[] = [];
  const header = [
    'Sequence Name',
    'Genes',
    'Spike Mutations',
    'Spike mAb-RMs',
    '3CLpro Mutations',
    '3CL-PI DRMs',
    'RdRP Mutations',
    'RdRPI DRMs',
    'Other Mutations',
    '# Mutations',
    '# Unusual Mutations',
    '# Spike Mutations',
    '# Spike Unusual Mutations',
    'Median Read Depth',
    'PANGO Lineage',
    'PANGO Version',
    'Spike Variant',
    'Permanent Link (Spike Only)',
    'Permanent Link',
    'Minimum Read Depth',
    'NA Mixture Threshold',
    'Mut Detection Threshold',
    'NA Mixture - Actual',
    'Mut Detection - Actual'
  ];

  for (const seqResult of sequenceReadsAnalysis) {
    const {name: seqName, allGeneSequenceReads: geneSeqs} = seqResult;
    rows.push(joinCols({
      ...await getSummaryCells({
        seqName, seqResult, geneSeqs, geneDisplay, patternsTo
      }),
      'Median Read Depth': seqResult.readDepthStats.median,
      ...getThresholdCells(seqResult)
    }));
  }
  return [{tableName: 'sequenceSummaries', header, rows}];
}
