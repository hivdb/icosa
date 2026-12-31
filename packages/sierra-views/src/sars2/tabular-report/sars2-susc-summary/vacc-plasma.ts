import {
  buildPayload
} from '../../susc-summary/vp-susc-summary';
import type {VpSuscSummaryInput} from '../../susc-summary/types';
import {
  getFileName, getResults, getSeqName
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {GroupedItems, SuscSummaryArgs} from './helpers';
import {
  formatFold, formatPercent, joinMutations, joinReferences
} from './helpers';

/** Arguments of {@link buildVPTable} */
interface VPTableOptions {
  seqName: string;
  itemsByVariantOrMutations: VpSuscSummaryInput[];
  drdbLastUpdate: string;
}

/** Make the rows of a sequence. */
function buildVPTable({
  seqName,
  itemsByVariantOrMutations,
  drdbLastUpdate
}: VPTableOptions): TableRow[] {
  const rows: TableRow[] = [];
  for (const {
    mutations,
    vaccineName,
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
      'Vaccine': vaccineName,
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

/**
 * Make the CSV file about the susceptibility to the plasma of vaccinated
 * persons.
 */
export default function vpSuscSummary({
  drdbLastUpdate,
  sequenceReadsAnalysis,
  sequenceAnalysis
}: SuscSummaryArgs<{
  vaccPlasmaSuscSummary: GroupedItems<VpSuscSummaryInput>;
}>): TabularReport[] {
  const header = [
    'Sequence Name',
    'Gene',
    'Mutations',
    'Variant',
    'Vaccine',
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
    const {vaccPlasmaSuscSummary} = seqResult;
    const seqName = getSeqName(seqResult);
    const itemsByVariantOrMutations = vaccPlasmaSuscSummary
      .itemsByVariantOrMutations
      .filter(({itemsByVaccine}) => itemsByVaccine.length > 0);
    const rows = buildVPTable({
      seqName,
      itemsByVariantOrMutations,
      drdbLastUpdate
    });
    tables.push({
      folder: 'susc-vacc-plasma',
      tableName:
        'VPSuscSummary_' + getFileName(seqName),
      header,
      rows
    });
  }
  return tables;
}
