import {
  buildPayload
} from '../../susc-summary/cp-susc-summary';
import type {CpSuscSummaryInput} from '../../susc-summary/types';
import {
  getFileName, getResults, getSeqName
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {GroupedItems, SuscSummaryArgs} from './helpers';
import {
  formatFold, formatPercent, joinMutations, joinReferences
} from './helpers';

/** Arguments of {@link buildCPTable} */
interface CPTableOptions {
  seqName: string;
  itemsByVariantOrMutations: CpSuscSummaryInput[];
  drdbLastUpdate: string;
}

/** Make the rows of a sequence. */
function buildCPTable({
  seqName,
  itemsByVariantOrMutations,
  drdbLastUpdate
}: CPTableOptions): TableRow[] {
  const rows: TableRow[] = [];
  for (const {
    mutations,
    numRefs,
    numSamples,
    medianFold,
    references,
    variant,
    levels
  } of buildPayload(itemsByVariantOrMutations)) {
    const row: TableRow = {
      'Sequence Name': seqName,
      'Gene': 'Spike',
      'Mutations': joinMutations(mutations),
      'Variant': variant ? variant.name : 'NA',
      '# Studies': numRefs,
      '# Samples': numSamples,
      '<3-Fold': formatPercent(levels.susceptible),
      '3-9-Fold': formatPercent(levels['partial-resistance']),
      '≥10-Fold': formatPercent(levels.resistant),
      'Median Fold': formatFold(medianFold),
      'References': joinReferences(references),
      'Version': drdbLastUpdate
    };
    rows.push(row);
  }
  return rows;
}

/** Make the CSV file about the susceptibility to convalescent plasma. */
export default function cpSuscSummary({
  drdbLastUpdate,
  sequenceReadsAnalysis,
  sequenceAnalysis
}: SuscSummaryArgs<{
  convPlasmaSuscSummary: GroupedItems<CpSuscSummaryInput>;
}>): TabularReport[] {
  const header = [
    'Sequence Name',
    'Gene',
    'Mutations',
    'Variant',
    '# Studies',
    '# Samples',
    '<3-Fold',
    '3-9-Fold',
    '≥10-Fold',
    'Median Fold',
    'References',
    'Version'
  ];
  const tables: TabularReport[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const {convPlasmaSuscSummary} = seqResult;
    const seqName = getSeqName(seqResult);
    const itemsByVariantOrMutations = convPlasmaSuscSummary
      .itemsByVariantOrMutations
      .filter(({itemsByResistLevel}) => itemsByResistLevel.length > 0);
    const rows = buildCPTable({
      seqName,
      itemsByVariantOrMutations,
      drdbLastUpdate
    });
    tables.push({
      folder: 'susc-conv-plasma',
      tableName:
        'CPSuscSummary_' + getFileName(seqName),
      header,
      rows
    });
  }
  return tables;
}
