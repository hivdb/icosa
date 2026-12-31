import {
  getAntibodyColumns, buildPayload
} from '../../susc-summary/ab-susc-summary';
import type {
  AbSuscSummaryInput, Antibody, CumFold
} from '../../susc-summary/types';
import {
  getFileName, getResults, getSeqName
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {GroupedItems, SuscSummaryArgs} from './helpers';
import {formatFold, joinMutations, joinReferences} from './helpers';

/**
 * Format fold values for display.
 *
 * @param item - fold object from DRDB.
 * @returns Formatted fold string or `null` when missing.
 */
function extractFold(item: CumFold | undefined): string | null {
  return item ? formatFold(item.cumulativeFold.median) : null;
}

/**
 * Extract cumulative count from a fold entry.
 *
 * @param item - fold object from DRDB.
 * @returns Cumulative count or `null` when unavailable.
 */
function extractCumuCount(item: CumFold | undefined): number | null {
  if (!item) {
    return null;
  }
  return item.cumulativeCount;
}

/** Name of an antibody or a combination of antibodies */
function getAntibodyText(antibodies: Antibody[]): string {
  return antibodies.map(({name, abbrName}) => abbrName || name).join('+');
}

/** Arguments of {@link buildAbTable} */
interface AbTableOptions {
  seqName: string;
  itemsByVariantOrMutations: AbSuscSummaryInput[];
  drdbLastUpdate: string;
  /** Antibodies of each column, more than one for a combination */
  antibodyColumns: Antibody[][];
}

/**
 * Build antibody susceptibility table rows.
 *
 * @param seqName - sequence name.
 * @param itemsByVariantOrMutations - grouped susceptibility items.
 * @param drdbLastUpdate - DRDB version string.
 * @param antibodyColumns - antibodies used to generate columns.
 * @returns Array of row objects for CSV generation.
 */
function buildAbTable({
  seqName,
  itemsByVariantOrMutations,
  drdbLastUpdate,
  antibodyColumns
}: AbTableOptions): TableRow[] {
  const rows: TableRow[] = [];
  for (const {
    mutations,
    references,
    variant,
    variantExtraMutations,
    variantMissingMutations,
    displayOrder,
    fold
  } of buildPayload(itemsByVariantOrMutations)) {
    const row: TableRow = {
      'Sequence Name': seqName,
      'Gene': 'Spike',
      'Mutations': joinMutations(mutations),
      'Variant': variant ? variant.name : 'NA',
      'Additional Mutations':
        variant ? joinMutations(variantMissingMutations ?? []) : 'NA',
      'Missing Mutations':
        variant ? joinMutations(variantExtraMutations ?? []) : 'NA',
      'References': joinReferences(references),
      'Version': drdbLastUpdate,
      'Top Match': displayOrder === 0 ? 'Yes' : 'No'
    };
    for (const abs of antibodyColumns) {
      const abText = getAntibodyText(abs);
      const item = fold[abs.map(({name}) => name).join('+')];
      row[`Median Fold: ${abText}`] = extractFold(item);
      row[`# Results: ${abText}`] = extractCumuCount(item);
    }
    rows.push(row);
  }
  return rows;
}

/** What the antibody report needs, as in the query */
export type AbSuscSummaryArgs = SuscSummaryArgs<{
  antibodySuscSummary: GroupedItems<AbSuscSummaryInput>;
}> & {antibodies: Antibody[]};

/**
 * Generate antibody susceptibility summary tables.
 *
 * @param drdbLastUpdate - DRDB version string.
 * @param antibodies - antibody definitions.
 * @param sequenceReadsAnalysis - analysis results from reads.
 * @param sequenceAnalysis - analysis results from sequences.
 * @returns Array of tabular report objects for antibodies.
 */
export default function abSuscSummary({
  drdbLastUpdate,
  antibodies,
  sequenceReadsAnalysis,
  sequenceAnalysis
}: AbSuscSummaryArgs): TabularReport[] {
  const commonHeader = [
    'Sequence Name',
    'Gene',
    'Mutations',
    'Variant'
  ];
  const commonHeaderEnd = [
    'References',
    'Version',
    'Additional Mutations',
    'Missing Mutations',
    'Top Match'
  ];
  const tables: TabularReport[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const {antibodySuscSummary} = seqResult;
    const seqName = getSeqName(seqResult);
    const itemsByVariantOrMutations = antibodySuscSummary
      .itemsByVariantOrMutations
      .filter(({itemsByAntibody}) => itemsByAntibody.length > 0);
    const antibodyColumns = getAntibodyColumns(
      antibodies,
      itemsByVariantOrMutations
    );
    const header = [
      ...commonHeader,
      ...antibodyColumns.map(getAntibodyText).flatMap(abText => [
        `Median Fold: ${abText}`,
        `# Results: ${abText}`
      ]),
      ...commonHeaderEnd
    ];
    const rows = buildAbTable({
      seqName,
      itemsByVariantOrMutations,
      drdbLastUpdate,
      antibodyColumns
    });
    tables.push({
      folder: 'susc-mab',
      tableName:
        'MAbSuscSummary_' + getFileName(seqName),
      header,
      rows
    });
  }
  return tables;
}
