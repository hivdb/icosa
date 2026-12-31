import type {RootFields} from '@hivdb/sierra-ui/analysis-types';
import {joinCols} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {
  SequenceResults, TableRow, TabularReport, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';
import getSummaryCells from '../tabular-report/sars2-summary-cells';

import type {TabularReportBySequences} from './query.graphql.types';

/** Results and settings which this report needs */
export type SequenceSummaryArgs = Pick<
  TabularReportArgs<RootFields, SequenceResults<TabularReportBySequences>>,
  'sequenceAnalysis' | 'config' | 'patternsTo'
>;

/** Build sequence summary tables for tabular reports. */
export default async function sequenceSummary({
  sequenceAnalysis,
  config: {geneDisplay},
  patternsTo
}: SequenceSummaryArgs): Promise<TabularReport[]> {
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
    'PANGO Lineage',
    'PANGO Version',
    'Spike Variant',
    'Permanent Link (Spike Only)',
    'Permanent Link'
  ];

  for (const seqResult of sequenceAnalysis) {
    const {
      inputSequence: {header: seqName},
      alignedGeneSequences: geneSeqs
    } = seqResult;
    rows.push(joinCols(await getSummaryCells({
      seqName, seqResult, geneSeqs, geneDisplay, patternsTo
    })));
  }
  return [{tableName: 'sequenceSummaries', header, rows}];
}
